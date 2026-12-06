/* global __dirname:readonly */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

// Load the app's pure TypeScript modules without introducing a test framework.
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function(request, ...args) {
  if (request.startsWith('@/')) request = path.resolve(__dirname, '../src', request.slice(2));
  return originalResolve.call(this, request, ...args);
};
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const result = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
require.extensions['.jpg'] = (module, filename) => { module.exports = filename; };
require.extensions['.png'] = (module, filename) => { module.exports = filename; };

test('profile mapping preserves branch, level and schedule', () => {
  const {toPartnerMember}=require('../src/logic/partner-profile.ts');
  const {mockUser}=require('../src/data/mock-user.ts');
  const mapped=toPartnerMember({...mockUser,homeBranchId:'branch-002',fitnessLevel:'Advanced',scheduleFrom:'08:00',scheduleDays:['Mon']});
  assert.equal(mapped.branchId,'branch-002');assert.equal(mapped.fitnessLevel,'Advanced');assert.deepEqual(mapped.schedule.days,['Monday']);assert.equal(mapped.schedule.preferredTime,'Morning');
});

test('session repositories support successive updates and unsubscribe correctly', () => {
  const { createSessionStore } = require('../src/services/session-store.ts');
  let initializations = 0;
  const store = createSessionStore(() => { initializations++; return []; });
  assert.equal(store.getSnapshot(), store.getSnapshot());
  let notifications = 0;
  const unsubscribe = store.subscribe(() => notifications++);
  store.update(items => [...items, 'first']);
  store.update(items => [...items, 'second']);
  assert.deepEqual(store.getSnapshot(), ['first', 'second']);
  assert.equal(initializations, 1);
  assert.equal(notifications, 2);
  unsubscribe();
  store.update([]);
  assert.equal(notifications, 2);
});

test('spotting requires restored attendance and expires only pending requests', () => {
  const { canUseSpotting, expireSpottingRequests } = require('../src/logic/spotting.ts');
  assert.equal(canUseSpotting(false, 'branch-001'), false);
  assert.equal(canUseSpotting(true, undefined), false);
  assert.equal(canUseSpotting(true, 'branch-001'), true);
  const requests = [
    { id: 'pending', status: 'pending', expiresAt: 120000 },
    { id: 'accepted', status: 'accepted', expiresAt: 120000 },
  ];
  assert.equal(expireSpottingRequests(requests, 119999), requests);
  const expired = expireSpottingRequests(requests, 120000);
  assert.equal(expired[0].status, 'expired');
  assert.equal(expired[1].status, 'accepted');
  assert.equal(requests[0].status, 'pending');
});

test('partner compatibility changes with saved preferences', () => {
  const { toPartnerMember } = require('../src/logic/partner-profile.ts');
  const { calculateCompatibility } = require('../src/logic/partner-matching.ts');
  const { mockUser } = require('../src/data/mock-user.ts');
  const current = toPartnerMember(mockUser);
  assert.equal(calculateCompatibility(current, current), 100);
  const changed = { ...current, trainingStyles: ['Cardio'], fitnessLevel: 'Beginner', schedule: { days: [], preferredTime: 'Morning' } };
  assert.ok(calculateCompatibility(current, changed) < 100);
});

test('equipment ownership prevents other members from releasing a claimed machine', () => {
 const {applyEquipmentUsageAction,getAllowedEquipmentActions}=require('../src/logic/equipment-usage.ts');
 const item={id:'m',branchId:'branch-001',status:'Available'};
 const claimed=applyEquipmentUsageAction(item,'member-a','start',new Date('2026-12-02T10:00:00Z'));
 assert.equal(claimed.status,'Occupied');assert.equal(claimed.occupiedBy,'member-a');
 assert.deepEqual(getAllowedEquipmentActions(claimed,'member-b'),[]);
 assert.throws(()=>applyEquipmentUsageAction(claimed,'member-b','finish'));
 const released=applyEquipmentUsageAction(claimed,'member-a','finish');assert.equal(released.status,'Available');assert.equal(released.occupiedBy,undefined);
});

// A small synchronous hook harness exercises the actual Equipment ViewModel with
// mocked React/Expo lifecycle and Firestore listeners; no device or database needed.
test('equipment availability waits for both listeners, filters live data, isolates accounts and retries failures', () => {
  const cells = [];
  let cursor = 0;
  let focus;
  let queued;
  let cleanup;
  const equalDeps = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const react = {
    useState(initial) {
      const i = cursor++;
      if (!(i in cells)) cells[i] = {value: typeof initial === 'function' ? initial() : initial};
      return [cells[i].value, next => {
        cells[i].value = typeof next === 'function' ? next(cells[i].value) : next;
      }];
    },
    useCallback(fn, deps) {
      const i = cursor++;
      if (!equalDeps(cells[i]?.deps, deps)) cells[i] = {value: fn, deps};
      return cells[i].value;
    },
    useMemo(fn, deps) {
      const i = cursor++;
      if (!equalDeps(cells[i]?.deps, deps)) cells[i] = {value: fn(), deps};
      return cells[i].value;
    },
  };
  const names = [];
  const inventories = [];
  const listener = list => (branch, next, fail) => {
    const entry = {branch, next, fail, stopped: false};
    list.push(entry);
    return () => { entry.stopped = true; };
  };
  const originalLoad = Module._load;
  Module._load = function(request, ...args) {
    if (request === 'react') return react;
    if (request === 'expo-router') return {useFocusEffect(fn) {
      if (fn !== focus) { focus = fn; queued = fn; }
    }};
    if (request === '@/services/branch-service') return {watchBranchName: listener(names)};
    if (request === '@/services/equipment-service') return {watchEquipment: listener(inventories)};
    return originalLoad.call(this, request, ...args);
  };
  const file = require.resolve('../src/logic/use-member-equipment.ts');
  try {
    const {useMemberEquipment: runEquipmentHook} = require(file);
    function render(branch = 'branch-001', member = 'member-a') {
      cursor = 0;
      const view = runEquipmentHook(branch, member);
      if (queued) {
        cleanup?.();
        const run = queued; queued = undefined;
        cleanup = run();
        cursor = 0;
        return runEquipmentHook(branch, member);
      }
      return view;
    }
    const bench = {id:'bench',branchId:'branch-001',name:'Bench Press',station:'Rack 1',zone:'Strength',muscleGroup:'Chest',status:'Available',units:1};
    const bike = {id:'bike',branchId:'branch-001',name:'Spin Bike',station:'Row A',zone:'Cardio',muscleGroup:'Legs',status:'Occupied',units:1};
    let view = render();
    assert.equal(view.loading, true);
    names[0].next('New Cairo Branch');
    assert.equal(render().loading, true, 'branch metadata must not end inventory loading');
    inventories[0].next([bench, bike]);
    view = render();
    assert.equal(view.loading, false);
    assert.equal(view.visibleEquipmentCount, 2);
    view.setSearchQuery('chest');
    assert.equal(render().visibleEquipmentCount, 1);
    render().setSelectedZone('Cardio');
    assert.equal(render().visibleEquipmentCount, 0);
    view = render(); view.setSearchQuery(''); view.setSelectedZone('All');
    assert.equal(render().visibleEquipmentCount, 2);
    inventories[0].next([{...bench,status:'Occupied'},bike]);
    assert.equal(render().equipment[0].status, 'Occupied');
    render().setSearchQuery('bench');
    view = render('branch-002', 'member-b');
    assert.equal(view.searchQuery, ''); assert.equal(view.equipment.length, 0);
    assert.equal(names[0].stopped, true); assert.equal(inventories[0].stopped, true);
    inventories[0].next([bench]);
    assert.equal(render('branch-002','member-b').equipment.length, 0);
    inventories[1].fail(new Error('unavailable'));
    view = render('branch-002','member-b');
    assert.equal(view.loading, false); assert.match(view.error, /Could not load branch equipment/);
    view.retry();
    view = render('branch-002','member-b');
    assert.equal(view.loading, true); assert.equal(view.error, null);
    assert.equal(names[1].stopped, true); assert.equal(inventories[1].stopped, true);
    inventories[1].next([bench]);
    assert.deepEqual(render('branch-002','member-b').equipment, []);
    names[2].next('Nasr City Branch'); inventories[2].next([]);
    view = render('branch-002','member-b');
    assert.equal(view.loading, false); assert.equal(view.error, null);
    assert.deepEqual(view.equipment, []);
    // No branch means no extra Firestore listener.
    view = render(null,'member-b');
    assert.equal(view.loading, false); assert.equal(inventories.length,3);
    assert.equal(inventories[2].stopped,true);
  } finally {
    cleanup?.();
    delete require.cache[file];
    Module._load = originalLoad;
  }
});

test('equipment floor layout uses saved positions and keeps unplaced equipment visible', () => {
  const {createEquipmentFloorLayout} = require('../src/logic/equipment-floor.ts');
  const placed = {id:'one',floorPlacement:{row:1,column:1}};
  const overlap = {id:'two',floorPlacement:{row:1,column:1}};
  const unplaced = {id:'three'};
  const layout = createEquipmentFloorLayout([placed, overlap, unplaced]);
  assert.equal(layout.placed[0].equipment.id,'one');
  assert.deepEqual(layout.unplaced.map(e=>e.id),['two','three']);
});

test('equipment and branch services subscribe to Firestore paths and map cloud data', () => {
  const subscriptions = [];
  const database = {};
  const fakeFirestore = {
    collection: (db, name) => ({db,name}),
    doc: (db, name, id) => ({db,name,id}),
    where: (field, op, value) => ({field,op,value}),
    query: (collection, condition) => ({collection,condition}),
    onSnapshot: (ref, next, fail) => {
      const item = {ref,next,fail,stopped:false}; subscriptions.push(item);
      return () => {item.stopped=true;};
    },
  };
  const originalLoad = Module._load;
  Module._load = function(request,...args) {
    if (request === 'firebase/firestore') return fakeFirestore;
    if (request === '@/config/firebase') return {db:database};
    if (request === '@/services/auth-service') return {requireUid:()=> 'member-a'};
    return originalLoad.call(this,request,...args);
  };
  const equipmentFile = require.resolve('../src/services/equipment-service.ts');
  const branchFile = require.resolve('../src/services/branch-service.ts');
  try {
    const {watchEquipment} = require(equipmentFile);
    const {watchBranchName} = require(branchFile);
    let inventory;
    let branchName;
    const stop = watchEquipment('branch-002', data=>{inventory=data;}, assert.fail);
    const stopName = watchBranchName('branch-002', name=>{branchName=name;}, assert.fail);
    assert.deepEqual(subscriptions[0].ref,{collection:{db:database,name:'equipment'},condition:{field:'branchId',op:'==',value:'branch-002'}});
    assert.deepEqual(subscriptions[1].ref,{db:database,name:'branches',id:'branch-002'});
    const data={branchId:'branch-002',name:'Bench Press',zone:'Strength',station:'Rack 1',muscleGroup:'Chest',units:1,status:'Available',floorPlacement:{row:1,column:2}};
    subscriptions[0].next({docs:[{id:'bench-002',data:()=>data}]});
    assert.equal(inventory[0].id,'bench-002'); assert.equal(inventory[0].status,'Available');
    assert.deepEqual(inventory[0].floorPlacement,{row:1,column:2});
    subscriptions[0].next({docs:[{id:'bench-002',data:()=>({...data,status:'Occupied'})}]});
    assert.equal(inventory[0].status,'Occupied');
    subscriptions[1].next({data:()=>({name:'Actual Cloud Branch Name'})});
    assert.equal(branchName,'Actual Cloud Branch Name');
    subscriptions[1].next({data:()=>undefined}); assert.equal(branchName,null);
    stop(); stopName(); assert.ok(subscriptions.every(s=>s.stopped));
  } finally {
    delete require.cache[equipmentFile]; delete require.cache[branchFile];
    Module._load=originalLoad;
  }
});

test('equipment floor illustrations match every bundled machine type without replacing detail photos', () => {
  const { equipmentImages, equipmentTileImages } = require('../src/data/equipment-images.ts');
  const { equipmentImage, equipmentTileImage } = require('../src/logic/equipment.ts');
  assert.deepEqual(Object.keys(equipmentTileImages).sort(), Object.keys(equipmentImages).sort());
  for (const name of Object.keys(equipmentImages)) {
    const item = { name: name.toUpperCase() };
    assert.equal(equipmentImage(item), equipmentImages[name]);
    assert.equal(equipmentTileImage(item), equipmentTileImages[name]);
    assert.notEqual(equipmentImage(item), equipmentTileImage(item));
    assert.ok(fs.existsSync(equipmentTileImages[name]));
  }
  const custom = { name: 'Bench Press', imageUrl: 'https://example.com/admin-photo.jpg' };
  assert.equal(equipmentTileImage(custom), custom.imageUrl);
  assert.equal(equipmentTileImage({ name: 'Unknown machine' }), undefined);
});

test('wger response normalizes English exercise data and rejects malformed records', () => {
  const { normalizeExercise } = require('../src/services/exercise-api-service.ts');
  const raw = {id:42, category:{name:'Chest'}, muscles:[{name:'Pectoralis major'}], equipment:[{name:'Dumbbell'}], translations:[{language:1,name:'German'},{language:2,name:'Dumbbell fly',description:'<p>Move slowly &amp; carefully.</p>',license:2,license_author:'Example author'}],images:[{image:'https://wger.de/media/image.png',license:2,license_author:'Image author'}]};
  const result = normalizeExercise(raw);
  assert.equal(result.name,'Dumbbell fly'); assert.equal(result.description,'Move slowly & carefully.');
  assert.deepEqual(result.requirements,['Dumbbell']); assert.equal(result.image.credit.author,'Image author');
  assert.equal(normalizeExercise({...raw, equipment:[{id:3}]}),null);
  assert.equal(normalizeExercise({...raw, translations:[{language:1,name:'German'}]}),null);
  assert.equal(normalizeExercise({...raw, images:[{image:'https://other.example/image.png',license:2,license_author:'Image author'}]}).image,undefined);
});

test('external alternatives require available matching equipment in the same branch, all requirements, and relevant category', () => {
  const { matchExternalExercises } = require('../src/logic/equipment-alternatives.ts');
  const selected = {id:'bench',name:'Bench Press',branchId:'b1',status:'Occupied',muscleGroup:'Chest',zone:'Strength'};
  const make = (id,name,status='Available',branchId='b1')=>({id,name,status,branchId});
  const inventory = [selected,make('d','Dumbbell Set'),make('i','Incline Bench','Occupied'),make('i2','Incline Bench','Available','b2'),make('c','Cable Machine','Maintenance')];
  const exercise = (id,name,requirements,category='Chest')=>({id,name,requirements,category,muscles:[],description:'',credit:{author:'fixture'}});
  const exercises = [exercise(1,'Dumbbell floor press',['Dumbbell']),exercise(2,'Incline dumbbell press',['Dumbbell','Incline bench']),exercise(3,'Cable fly',['Cable machine']),exercise(4,'Push-ups',['none (bodyweight exercise)']),exercise(5,'Bicep curls',['Dumbbell'],'Arms'),exercise(6,'Unknown requirements',[]),exercise(7,'Bench Press',['Barbell']),exercise(8,'Bench dips',['none (bodyweight exercise)']),exercise(9,'Weighted fly',['Unmapped apparatus'])];
  const result = matchExternalExercises(selected,inventory,exercises);
  assert.deepEqual(result.map(a=>a.exercise.id),[1,4]);
  assert.deepEqual(result[0].equipment.map(e=>e.id),['d']); assert.deepEqual(result[1].equipment,[]);
  const updated = inventory.map(e=>e.id==='d'?{...e,status:'Occupied'}:e);
  assert.deepEqual(matchExternalExercises(selected,updated,exercises).map(a=>a.exercise.id),[4]);
  const free = inventory.map(e=>e.id==='i'?{...e,status:'Available'}:e);
  assert.deepEqual(matchExternalExercises(selected,free,exercises).find(a=>a.exercise.id===2).equipment.map(e=>e.id),['d','i']);
});

test('wger service requests public exercise data, paginates, and deduplicates results', async () => {
  const { fetchAlternativeExercises } = require('../src/services/exercise-api-service.ts');
  const old = global.fetch; const urls=[];
  const raw = id=>({id,category:{name:'Chest'},muscles:[],equipment:[{name:'Dumbbell'}],translations:[{language:2,name:`Exercise ${id}`} ]});
  try {
    global.fetch = async (url, options)=>{urls.push(url); assert.equal(options.headers.Accept,'application/json'); assert.equal(options.headers.Authorization,undefined);return {ok:true,json:async()=>urls.length===1?{results:[raw(1)],next:'next'}:{results:[raw(1),raw(2)],next:null}};};
    const result=await fetchAlternativeExercises({muscleGroup:'Chest',zone:'Strength'});
    assert.deepEqual(result.map(e=>e.id),[1,2]); assert.ok(urls[0].startsWith('https://wger.de/api/v2/exerciseinfo/')); assert.match(urls[0],/category=11/); assert.match(urls[1],/offset=1/);
  } finally {global.fetch=old;}
});

test('wger rejects HTTP errors and malformed responses instead of inventing results', async () => {
  const { fetchAlternativeExercises } = require('../src/services/exercise-api-service.ts');
  const old=global.fetch;
  try {
    global.fetch=async()=>({ok:false,status:429});
    await assert.rejects(fetchAlternativeExercises({muscleGroup:'Chest',zone:'Strength'}),/429/);
    global.fetch=async()=>({ok:true,json:async()=>({error:'bad'})});
    await assert.rejects(fetchAlternativeExercises({muscleGroup:'Chest',zone:'Strength'}),/Unexpected/);
    global.fetch=async(_url,{signal})=>{assert.equal(signal.aborted,true);throw new Error('aborted');};
    const controller=new AbortController(); controller.abort();
    await assert.rejects(fetchAlternativeExercises({muscleGroup:'Chest',zone:'Strength'},controller.signal),/aborted/);
  } finally {global.fetch=old;}
});

test('alternative inventory ignores cached and pending Firestore data and unsubscribes', () => {
  const originalLoad=Module._load; let callback; let stopped=false;
  Module._load=function(request,...args){
    if(request==='firebase/firestore')return {collection:()=>({}),where:()=>({}),query:()=>({}),onSnapshot:(_ref,opts,next)=>{assert.equal(opts.includeMetadataChanges,true);callback=next;return()=>{stopped=true;};}};
    if(request==='@/config/firebase')return {db:{}};
    if(request==='@/services/auth-service')return {requireUid:()=> 'member'};
    return originalLoad.call(this,request,...args);
  };
  const file=require.resolve('../src/services/equipment-service.ts');
  try {
    const {watchConfirmedEquipment}=require(file); const values=[];
    const stop=watchConfirmedEquipment('b1',v=>values.push(v),assert.fail);
    const docs=[{id:'d',data:()=>({name:'Dumbbell Set',status:'Available',branchId:'b1'})}];
    callback({metadata:{fromCache:true,hasPendingWrites:false},docs});
    callback({metadata:{fromCache:false,hasPendingWrites:true},docs});
    callback({metadata:{fromCache:false,hasPendingWrites:false},docs});
    assert.equal(values[0],null);assert.equal(values[1],null);assert.equal(values[2][0].id,'d');stop();assert.equal(stopped,true);
  } finally {delete require.cache[file];Module._load=originalLoad;}
});
