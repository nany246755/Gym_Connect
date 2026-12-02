
const {
  initializeApp,
  applicationDefault,
} = require("firebase-admin/app");

const { getAuth } = require("firebase-admin/auth");

const {
  getFirestore,
  FieldValue,
} = require("firebase-admin/firestore");

const app = initializeApp({
  credential: applicationDefault(),
  projectId: "gym-connect-f2bad",
});

const auth = getAuth(app);
const db = getFirestore(app);

const accounts = [
  {
    email: "andro@example.com",
    fullName: "Andro Wageh",
    role: "member",
  },
  {
    email: "omar@example.com",
    fullName: "Omar Hassan",
    role: "member",
  },
  {
    email: "admin@example.com",
    fullName: "Gym Administrator",
    role: "admin",
  },
];

async function seedUsers() {
  for (const account of accounts) {
    const authUser = await auth.getUserByEmail(account.email);
    const uid = authUser.uid;

    const userRef = db.collection("users").doc(uid);
    const profileRef = db.collection("memberProfiles").doc(uid);

    await db.runTransaction(async (transaction) => {
      const existingUser = await transaction.get(userRef);

      const existingProfile =
        account.role === "member"
          ? await transaction.get(profileRef)
          : null;

      if (!existingUser.exists) {
        transaction.create(userRef, {
          fullName: account.fullName,
          email: account.email,
          role: account.role,
          avatarUrl: null,
          homeBranchId: "branch-001",
          fitnessLevel: "Intermediate",
          trainingStyles: [],
          scheduleDays: [],
          scheduleFrom: "",
          scheduleTo: "",
          visibleInSearch: false,
          activeCheckInId: null,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      } else if (existingUser.data().role !== account.role) {
        throw new Error(
          `Existing role mismatch for ${account.email}`
        );
      }

      if (
        account.role === "member" &&
        !existingProfile.exists
      ) {
        transaction.create(profileRef, {
          name: account.fullName,
          photoUrl: null,
          branchId: "branch-001",
          fitnessLevel: "Intermediate",
          trainingStyles: [],
          scheduleDays: [],
          scheduleFrom: "",
          scheduleTo: "",
          bio: "",
          discoverable: false,
        });
      }
    });

    console.log(
      `Verified: ${account.email} | Role: ${account.role}`
    );
    console.log(`UID: ${uid}`);
  }

  console.log("User initialization completed successfully!");
}

seedUsers().catch((error) => {
  console.error("User initialization failed:", error.message);
  process.exitCode = 1;
});
