
const admin = require("firebase-admin");
const path = require("path");

// Load the Firebase service account JSON file
const serviceAccount = require(
  path.resolve(
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH
  )
);

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// Connect to Firestore
const db = admin.firestore();

// Firebase Authentication
const auth = admin.auth();

console.log("Firebase Admin connected successfully!");

module.exports = {
  admin,
  db,
  auth
};
