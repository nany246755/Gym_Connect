// Usage: node scripts/set-branch-coordinates.cjs branch-001 LATITUDE LONGITUDE
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
async function main() {
  const [id, rawLat, rawLng] = process.argv.slice(2);
  const lat = Number(rawLat), lng = Number(rawLng);
  if (!/^branch-00[1-4]$/.test(id || '') || !rawLat?.trim() || !rawLng?.trim() || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180) throw new Error('Provide an existing branch ID and valid latitude/longitude.');
  const app = initializeApp({credential: applicationDefault(), projectId:'gym-connect-f2bad'});
  const ref = getFirestore(app).collection('branches').doc(id);
  await ref.update({latitude:lat,longitude:lng});
  console.log(`Updated ${id}: ${lat}, ${lng}`);
}
main().catch(e=>{ console.error(e.message); process.exitCode=1; });
