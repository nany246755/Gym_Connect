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
