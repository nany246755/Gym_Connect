/* global __dirname:readonly */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
function load(relative,mocks={}) {
  const file=path.resolve(__dirname,relative), mod=new Module(file,module);
  mod.require=name=>{if(Object.hasOwn(mocks,name))return mocks[name];throw new Error('Unexpected dependency: '+name);};
  mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
  return mod.exports;
}
const validation=load('../src/logic/auth-form.ts');
test('login accepts existing credentials without requiring a new password length',()=>{
  assert.equal(validation.validateLogin('  member@example.com ','123456'),null);
  assert.ok(validation.validateLogin('bad','password'));
  assert.ok(validation.validateLogin('member@example.com',''));
});
test('registration checks name, email, password length and confirmation',()=>{
  assert.equal(validation.validateRegistration('Member','member@example.com','TenLetters!','TenLetters!'),null);
  assert.ok(validation.validateRegistration(' ','member@example.com','TenLetters!','TenLetters!'));
  assert.ok(validation.validateRegistration('Member','bad','TenLetters!','TenLetters!'));
  assert.ok(validation.validateRegistration('Member','member@example.com','short','short'));
  assert.ok(validation.validateRegistration('Member','member@example.com','TenLetters!','different!!'));
});
function setup({role='member', fail=false, uncertain=false, hold=false}={}) {
  const auth={currentUser:null}; const writes=new Map(); const listeners=new Set(); const calls={deleted:0,reset:[],persistence:[],gps:0};
  const notify=()=>listeners.forEach(fn=>fn(auth.currentUser));
  let release, started;
  const gate=new Promise(r=>{release=r;}); const writing=new Promise(r=>{started=r;});
  const svc=load('../src/services/auth-service.ts',{
    'firebase/auth':{
      createUserWithEmailAndPassword:async(_a,email)=>{auth.currentUser={uid:'new',email};notify();return{user:auth.currentUser};},
      signInWithEmailAndPassword:async(_a,email)=>{auth.currentUser={uid:'existing',email};notify();return{user:auth.currentUser};},
      deleteUser:async()=>{calls.deleted++;auth.currentUser=null;notify();},
      signOut:async()=>{auth.currentUser=null;notify();},
      onAuthStateChanged:(_a,fn)=>{listeners.add(fn);return()=>listeners.delete(fn);},
      sendPasswordResetEmail:async(_a,email)=>{calls.reset.push(email);},
    },
    'firebase/firestore':{
      doc:(_db,col,id)=>`${col}/${id}`,
      getDoc:async ref=>({data:()=>ref==='users/existing'?{role}:writes.get(ref)}),
      getDocFromServer:async ref=>{if(uncertain)throw Error('offline');return{exists:()=>writes.has(ref)};},
      serverTimestamp:()=> 'server-time',
      runTransaction:async(_db,fn)=>{
        const staged=new Map();await fn({get:async ref=>({exists:()=>writes.has(ref)}),set:(ref,data)=>staged.set(ref,data)});
        started();if(hold)await gate;
        if(fail)throw Object.assign(Error('denied'),{code:'permission-denied'});
        staged.forEach((v,k)=>writes.set(k,v));
      },
    },
    '@/config/firebase':{auth,db:{},setSessionPersistence:async value=>{calls.persistence.push(value);}},
    '@/logic/location-consent':{locationConsent:{reset:()=>calls.gps++,syncIdentity:()=>{}}},
  });
  return {svc,auth,writes,calls,release,writing};
}
test('sign-in routes from stored role and uses the selected persistence',async()=>{
  for(const role of ['member','admin']){
    const {svc,calls}=setup({role});assert.equal(await svc.login(' member@example.com ','pass',true),role);assert.deepEqual(calls.persistence,[true]);
  }
  const {svc,auth}=setup({role:'unknown'});await assert.rejects(svc.login('member@example.com','pass',false),/not configured/);assert.equal(auth.currentUser,null);
});
test('registration holds identity until both matching member records are saved',async()=>{
  const {svc,writes,calls,release,writing}=setup({hold:true});const events=[];const stop=svc.observeIdentity(uid=>events.push(uid));
  const result=svc.registerMember(' New Member ','new@example.com','TenLetters!');await writing;
  assert.deepEqual(events,[]);assert.equal(writes.size,0);release();await result;await Promise.resolve();
  assert.deepEqual(events,['new']);const user=writes.get('users/new'),profile=writes.get('memberProfiles/new');
  assert.equal(user.role,'member');assert.equal(user.fullName,'New Member');assert.equal(user.email,'new@example.com');assert.equal(user.activeCheckInId,null);assert.equal(user.visibleInSearch,false);assert.equal(user.homeBranchId,profile.branchId);assert.equal(profile.name,user.fullName);assert.equal(profile.discoverable,false);assert.equal(Object.hasOwn(user,'password'),false);assert.deepEqual(calls.persistence,[false]);stop();
});
test('failed registration cleans up only a confirmed unprovisioned account',async()=>{
  const {svc,auth,calls,writes}=setup({fail:true});const events=[];svc.observeIdentity(uid=>events.push(uid));
  await assert.rejects(svc.registerMember('Member','new@example.com','TenLetters!'),/denied/);await Promise.resolve();
  assert.equal(auth.currentUser,null);assert.equal(calls.deleted,1);assert.equal(writes.size,0);assert.ok(events.every(v=>v===null));
});
test('uncertain registration outcome never deletes a possibly provisioned account',async()=>{
  const {svc,auth,calls}=setup({fail:true,uncertain:true});await assert.rejects(svc.registerMember('Member','new@example.com','TenLetters!'),/could not be confirmed/);assert.equal(calls.deleted,0);assert.equal(auth.currentUser,null);
});
test('password reset uses Firebase and trims email',async()=>{
  const {svc,calls}=setup();await svc.requestPasswordReset(' member@example.com ');assert.deepEqual(calls.reset,['member@example.com']);
});
