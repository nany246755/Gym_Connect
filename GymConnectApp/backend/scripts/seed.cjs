// Run from GymConnectApp/backend: node scripts/seed.cjs
// Uses local Application Default Credentials; never bundle in the mobile app.
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const projectId = 'gym-connect-f2bad';
const app = initializeApp({ credential: applicationDefault(), projectId });
const db = getFirestore(app);

// Prototype branch and equipment records, with demo attendance and occupancy reset.
const branches = [
  {
    "id": "branch-001",
    "name": "New Cairo Branch",
    "location": "Fifth Settlement, New Cairo",
    "address": "90th Street, Fifth Settlement, New Cairo",
    "operatingHours": "6:00 AM – 12:00 AM",
    "openingTime": "06:00",
    "closingTime": "00:00",
    "6": 0,
    "12": 0,
    "06": 0,
    "00": 0,
    "checkedInCount": 0,
    "memberCount": 0,
    "zones": [
      "Strength",
      "Cardio",
      "Free weights"
    ],
    "imageKey": "branch-001",
    "latitude": null,
    "longitude": null,
    "isActive": true
  },
  {
    "id": "branch-002",
    "name": "Nasr City Branch",
    "location": "Nasr City, Cairo",
    "address": "Abbas El Akkad St, Nasr City, Cairo",
    "operatingHours": "6:00 AM – 11:00 PM",
    "openingTime": "06:00",
    "closingTime": "23:00",
    "6": 0,
    "11": 0,
    "06": 0,
    "23": 0,
    "checkedInCount": 0,
    "memberCount": 0,
    "zones": [
      "Strength",
      "Cardio",
      "Free weights"
    ],
    "imageKey": "branch-002",
    "latitude": null,
    "longitude": null,
    "isActive": true
  },
  {
    "id": "branch-003",
    "name": "Sheikh Zayed Branch",
    "location": "Sheikh Zayed, Giza",
    "address": "Central Axis, Sheikh Zayed, Giza",
    "operatingHours": "7:00 AM – 10:00 PM",
    "openingTime": "07:00",
    "closingTime": "22:00",
    "7": 0,
    "10": 0,
    "07": 0,
    "22": 0,
    "checkedInCount": 0,
    "memberCount": 0,
    "zones": [
      "Strength",
      "Cardio",
      "Functional"
    ],
    "imageKey": "branch-003",
    "latitude": null,
    "longitude": null,
    "isActive": true
  },
  {
    "id": "branch-004",
    "name": "Maadi Branch",
    "location": "Maadi, Cairo",
    "address": "Road 9, Maadi, Cairo",
    "operatingHours": "6:00 AM – 11:00 PM",
    "openingTime": "06:00",
    "closingTime": "23:00",
    "6": 0,
    "11": 0,
    "06": 0,
    "23": 0,
    "checkedInCount": 0,
    "memberCount": 0,
    "zones": [
      "Strength",
      "Cardio"
    ],
    "imageKey": "branch-004",
    "latitude": null,
    "longitude": null,
    "isActive": true
  }
];
const equipment = [
  {
    "id": "nc-bench-1",
    "branchId": "branch-001",
    "name": "Bench Press",
    "zone": "Strength",
    "station": "Rack 02",
    "muscleGroup": "Chest",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "bench press",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "nc-lat-1",
    "branchId": "branch-001",
    "name": "Lat Pulldown",
    "zone": "Strength",
    "station": "Station 05",
    "muscleGroup": "Back",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "lat pulldown",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "nc-squat-1",
    "branchId": "branch-001",
    "name": "Squat Rack",
    "zone": "Strength",
    "station": "Rack 01",
    "muscleGroup": "Legs",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "squat rack",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "nc-cable-1",
    "branchId": "branch-001",
    "name": "Cable Machine",
    "zone": "Strength",
    "station": "Cable 01",
    "muscleGroup": "Back",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "cable machine",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "nc-legpress-1",
    "branchId": "branch-001",
    "name": "Leg Press",
    "zone": "Strength",
    "station": "Station 04",
    "muscleGroup": "Legs",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "leg press",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "nc-smith-1",
    "branchId": "branch-001",
    "name": "Smith Machine",
    "zone": "Strength",
    "station": "Rack 05",
    "muscleGroup": "FullBody",
    "status": "Maintenance",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "smith machine",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "nc-db-1",
    "branchId": "branch-001",
    "name": "Dumbbell Set",
    "zone": "Free weights",
    "station": "Rack 08",
    "muscleGroup": "Arms",
    "status": "Available",
    "units": 2,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "dumbbell set",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "nc-shoulder-1",
    "branchId": "branch-001",
    "name": "Shoulder Press",
    "zone": "Strength",
    "station": "Station 07",
    "muscleGroup": "Shoulders",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "shoulder press",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "nc-tread-1",
    "branchId": "branch-001",
    "name": "Treadmill",
    "zone": "Cardio",
    "station": "Row A · 3",
    "muscleGroup": "FullBody",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "treadmill",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "nc-bike-1",
    "branchId": "branch-001",
    "name": "Spin Bike",
    "zone": "Cardio",
    "station": "Row B · 1",
    "muscleGroup": "Legs",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "spin bike",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "ns-bench-1",
    "branchId": "branch-002",
    "name": "Bench Press",
    "zone": "Strength",
    "station": "Rack 01",
    "muscleGroup": "Chest",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "bench press",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "ns-row-1",
    "branchId": "branch-002",
    "name": "Seated Row",
    "zone": "Strength",
    "station": "Station 03",
    "muscleGroup": "Back",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "seated row",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "ns-db-1",
    "branchId": "branch-002",
    "name": "Dumbbell Set",
    "zone": "Free weights",
    "station": "Rack 04",
    "muscleGroup": "Arms",
    "status": "Available",
    "units": 2,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "dumbbell set",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "ns-tread-1",
    "branchId": "branch-002",
    "name": "Treadmill",
    "zone": "Cardio",
    "station": "Row A · 1",
    "muscleGroup": "FullBody",
    "status": "Maintenance",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "treadmill",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "sz-squat-1",
    "branchId": "branch-003",
    "name": "Squat Rack",
    "zone": "Strength",
    "station": "Rack 02",
    "muscleGroup": "Legs",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "squat rack",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "sz-kettle-1",
    "branchId": "branch-003",
    "name": "Kettlebells",
    "zone": "Functional",
    "station": "Area 1",
    "muscleGroup": "FullBody",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "kettlebells",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "sz-cable-1",
    "branchId": "branch-003",
    "name": "Cable Crossover",
    "zone": "Strength",
    "station": "Cable 02",
    "muscleGroup": "Chest",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "cable crossover",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "sz-rower-1",
    "branchId": "branch-003",
    "name": "Rowing Machine",
    "zone": "Cardio",
    "station": "Row C · 2",
    "muscleGroup": "Back",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "rowing machine",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "ma-bench-1",
    "branchId": "branch-004",
    "name": "Incline Bench",
    "zone": "Strength",
    "station": "Rack 03",
    "muscleGroup": "Chest",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "incline bench",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "ma-curl-1",
    "branchId": "branch-004",
    "name": "Preacher Curl",
    "zone": "Strength",
    "station": "Station 02",
    "muscleGroup": "Arms",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "preacher curl",
    "imageUrl": null,
    "floorPlacement": null
  },
  {
    "id": "ma-bike-1",
    "branchId": "branch-004",
    "name": "Spin Bike",
    "zone": "Cardio",
    "station": "Row A · 2",
    "muscleGroup": "Legs",
    "status": "Available",
    "units": 1,
    "occupiedBy": null,
    "occupiedAt": null,
    "estimatedFreeAt": null,
    "imageKey": "spin bike",
    "imageUrl": null,
    "floorPlacement": null
  }
];

async function seed() {
  if (process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Emulator configured; refusing to seed the live project.');
  const records = [
    ...branches.map(data => ({ collection: 'branches', data })),
    ...equipment.map(data => ({ collection: 'equipment', data })),
  ];
  const result = await db.runTransaction(async tx => {
    const refs = records.map(r => db.collection(r.collection).doc(r.data.id));
    const snapshots = await tx.getAll(...refs);
    let created = 0;
    records.forEach((r, i) => {
      if (!snapshots[i].exists) {
        tx.create(refs[i], { ...r.data, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
        created++;
      }
    });
    return { created, skipped: records.length - created };
  });
  console.log(`Seed complete: ${result.created} created, ${result.skipped} skipped.`);
  console.log('Project:', projectId);
  console.log('Seed targets: 4 branches and 21 equipment documents.');
}
seed().catch(error => { console.error('Seed failed:', error.message); process.exitCode = 1; });
