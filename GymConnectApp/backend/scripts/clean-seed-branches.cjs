const {initializeApp,applicationDefault}=require('firebase-admin/app');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const db=getFirestore(initializeApp({credential:applicationDefault(),projectId:'gym-connect-f2bad'}));
(async()=>{for(const snap of (await db.collection('branches').get()).docs){const update={};for(const key of Object.keys(snap.data()))if(/^\d+$/.test(key))update[key]=FieldValue.delete();if(Object.keys(update).length){await snap.ref.update(update);console.log('Removed stray numeric fields:',snap.id);}}})().catch(e=>{console.error(e.message);process.exitCode=1;});
