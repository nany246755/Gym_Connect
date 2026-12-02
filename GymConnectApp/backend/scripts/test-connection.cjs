
const {
  initializeApp,
  applicationDefault,
} = require("firebase-admin/app");

const {
  getFirestore,
} = require("firebase-admin/firestore");

// Initialize Firebase Admin SDK
const app = initializeApp({
  credential: applicationDefault(),
  projectId: "gym-connect-f2bad",
});

// Connect to Firestore
const db = getFirestore(app);

// Test database connection
async function testConnection() {
  try {
    console.log("Connecting to Gym Connect Firestore...");

    const collections = await db.listCollections();

    console.log("Firebase connection successful!");
    console.log("Project: gym-connect-f2bad");
    console.log("Collections found:", collections.length);

    collections.forEach((collection) => {
      console.log("-", collection.id);
    });
  } catch (error) {
    console.error("Firebase connection failed:");
    console.error(error.message);
    process.exitCode = 1;
  }
}

testConnection();
