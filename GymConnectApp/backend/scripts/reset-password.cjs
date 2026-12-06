
const {
  initializeApp,
  applicationDefault,
} = require('firebase-admin/app');

const { getAuth } = require('firebase-admin/auth');

const app = initializeApp({
  credential: applicationDefault(),
  projectId: 'gym-connect-f2bad',
});

const auth = getAuth(app);

async function resetPassword() {
  const email = process.argv[2];
  const newPassword = process.env.RESET_PASSWORD;

  if (!email || !newPassword || newPassword.length < 10) {
    throw new Error(
      'Provide an email and a strong password of at least 10 characters.'
    );
  }

  const user = await auth.getUserByEmail(email);

  await auth.updateUser(user.uid, {
    password: newPassword,
  });

  console.log('Password updated successfully!');
  console.log('Email:', email);
  console.log('UID:', user.uid);
}

resetPassword().catch((error) => {
  console.error('Password reset failed:', error.message);
  process.exitCode = 1;
});

