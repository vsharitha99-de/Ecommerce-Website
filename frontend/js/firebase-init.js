// 1) Firebase Console -> Project settings -> General -> Your apps -> Web app
// 2) Copy the Firebase config object and replace the placeholder values below.
// This is the Firebase Web App config (not a service-account/private key).
const firebaseConfig = {
  apiKey: "AIzaSyDQPAvS0cCj5sNDoLBgPpc6JIunQf-o2dY",
  authDomain: "ecommerce-a1afb.firebaseapp.com",
  projectId: "ecommerce-a1afb",
  storageBucket: "ecommerce-a1afb.firebasestorage.app",
  messagingSenderId: "130669915481",
  appId: "1:130669915481:web:382b353ee835c9209eb048",
  measurementId: "G-BNZKFEFFMT"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();
