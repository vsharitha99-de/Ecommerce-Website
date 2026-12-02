
import { initializeApp } from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import { getAuth } from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import { getFirestore } from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { getStorage } from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyDQPAvS0cCj5sNDoLBgPpc6JIunQf-o2dY",
  authDomain: "ecommerce-a1afb.firebaseapp.com",
  projectId: "ecommerce-a1afb",
  storageBucket: "ecommerce-a1afb.firebasestorage.app",
  messagingSenderId: "130669915481",
  appId: "1:130669915481:web:382b353ee835c9209eb048",
  measurementId: "G-BNZKFEFFMT"
};
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
