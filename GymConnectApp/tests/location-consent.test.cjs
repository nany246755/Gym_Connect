const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
function load(relative, mocks = {}) {
  const file = path.resolve(__dirname, relative);
  const mod = new Module(file, module);
  mod.require = name => {
    if (Object.prototype.hasOwnProperty.call(mocks, name)) return mocks[name];
    throw new Error(`Unexpected dependency: ${name}`);
  };
  mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText, file);
  return mod.exports;
}
const { createLocationConsentSession } = load('../src/logic/location-consent.ts');
const position = { latitude: 30, longitude: 31 };
function setup() {
  const session = createLocationConsentSession();
  const calls = { native: 0, gps: 0 };
  const state = { permission: { granted: true, canAskAgain: true }, nativeGrant: true, canAskAfterDenial: false };
  const deps = {
    getPermission: async () => state.permission,
    requestPermission: async () => {
      calls.native++;
      state.permission = { granted: state.nativeGrant, canAskAgain: state.nativeGrant || state.canAskAfterDenial };
      return state.permission;
    },
    getPosition: async () => { calls.gps++; return position; },
  };
  return { session, calls, state, deps, request: (uid = 'member-a') => session.request(uid, deps, () => true) };
}
test('existing OS permission permits GPS without a second dialog', async () => {
  const { calls, request } = setup();
  assert.deepEqual(await request(), { status: 'success', position });
  await request(); assert.deepEqual(calls, { native: 0, gps: 2 });
});
test('undetermined OS permission requests the genuine native prompt', async () => {
  const { calls, state, request } = setup(); state.permission = { granted: false, canAskAgain: true };
  assert.equal((await request()).status, 'success'); assert.deepEqual(calls, { native: 1, gps: 1 });
});
test('blocked permission never reads GPS or opens another dialog', async () => {
  const { calls, state, request } = setup(); state.permission = { granted: false, canAskAgain: false };
  assert.equal((await request()).status, 'blocked'); assert.deepEqual(calls, { native: 0, gps: 0 });
});
test('denial prevents GPS, and retry requests native permission only when allowed', async () => {
  const { calls, state, request } = setup(); state.permission = { granted: false, canAskAgain: true }; state.nativeGrant = false; state.canAskAfterDenial = true;
  assert.equal((await request()).status, 'denied'); state.nativeGrant = true;
  assert.equal((await request()).status, 'success'); assert.deepEqual(calls, { native: 2, gps: 1 });
});
test('OS settings changes are honored on the next button press', async () => {
  const { calls, state, request } = setup(); state.permission = { granted: false, canAskAgain: false };
  assert.equal((await request()).status, 'blocked'); state.permission = { granted: true, canAskAgain: true };
  assert.equal((await request()).status, 'success'); assert.deepEqual(calls, { native: 0, gps: 1 });
});
test('switching accounts rechecks OS permission, rather than caching member consent', async () => {
  const { calls, state, request } = setup(); await request(); state.permission = { granted: false, canAskAgain: false };
  assert.equal((await request('member-b')).status, 'blocked'); assert.equal(calls.gps, 1);
});
test('logout during native permission request prevents GPS', async () => {
  const { session, deps, state, calls, request } = setup(); state.permission = { granted: false, canAskAgain: true };
  let finish; deps.requestPermission = () => new Promise(resolve => { finish = resolve; });
  const pending = request(); await Promise.resolve(); session.reset(); finish({ granted: true, canAskAgain: true });
  assert.equal((await pending).status, 'cancelled'); assert.equal(calls.gps, 0);
});
test('logout discards a GPS result already in flight', async () => {
  const { session, deps, request } = setup(); let finish;
  deps.getPosition = () => new Promise(resolve => { finish = resolve; });
  const pending = request(); await Promise.resolve(); session.reset(); finish(position);
  assert.equal((await pending).status, 'cancelled');
});
test('existing auth service still invalidates location on login and logout', async () => {
  const { session } = setup(); let resets = 0; session.subscribe(() => resets++);
  const auth = { currentUser: { uid: 'member-a' } };
  const svc = load('../src/services/auth-service.ts', {
    'firebase/auth': {
      signInWithEmailAndPassword: async () => { auth.currentUser = { uid: 'member-a' }; return { user: auth.currentUser }; },
      signOut: async () => { auth.currentUser = null; }, onAuthStateChanged: () => () => {},
    },
    'firebase/firestore': { doc: () => ({}), getDoc: async () => ({ data: () => ({ role: 'member' }) }) },
    '@/config/firebase': { auth, db: {} }, '@/logic/location-consent': { locationConsent: session },
  });
  session.syncIdentity('member-a'); const before = resets;
  await svc.logout(); assert.ok(resets > before); const after = resets;
  await svc.login('member@example.com', 'test-password'); assert.ok(resets > after);
});
test('device service does not start GPS after session invalidation', async () => {
  let active = true, gpsCalls = 0, finish;
  const svc = load('../src/services/branch-location-service.ts', {
    'expo-location': { getForegroundPermissionsAsync: async () => ({ granted: true, canAskAgain: true }), hasServicesEnabledAsync: () => new Promise(resolve => { finish = resolve; }), getCurrentPositionAsync: async () => { gpsCalls++; return { coords: position }; }, Accuracy: { Balanced: 3 } },
    'react-native': { Platform: { OS: 'ios' }, Linking: {} },
  });
  const pending = svc.getDeviceLocation(() => active); await Promise.resolve(); active = false; finish(true);
  await assert.rejects(pending, /cancelled/); assert.equal(gpsCalls, 0);
});
