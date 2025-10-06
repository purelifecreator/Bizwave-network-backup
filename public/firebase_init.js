// firebase_init.js

// Import all necessary functions from the Firebase SDKs using CDN paths
// We're using Firebase SDK version 12.0.0 as indicated in your previous code.
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-analytics.js";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  getDocs,
  limit,
  addDoc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";
import {
  getStorage,
  ref as storageRef, // Renamed 'ref' to 'storageRef' to avoid conflict with Firestore's 'doc'
  uploadBytes,
  getDownloadURL,
  deleteObject
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-storage.js";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDA8A19cX4F9LQHGR38lTct4txKRydh-7Y",
  authDomain: "bizwave-network.firebaseapp.com",
  projectId: "bizwave-network",
  storageBucket: "bizwave-network.firebasestorage.app",
  messagingSenderId: "988685686480",
  appId: "1:988685686480:web:47073f4c1c7ff1420430d5",
  measurementId: "G-FMG1CD2ZZG"
};
// Initialize Firebase App only once. This check ensures that if the script is run multiple times
// (e.g., in a development environment with hot reloading), Firebase is not initialized repeatedly.
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize core Firebase services, passing the 'app' instance to each.
// This is the modular V9+ way to get service instances.
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Set session persistence for Firebase Authentication.
// This tells Firebase Auth to keep the user signed in even after the browser is closed.
// The .catch(console.warn) is good for handling potential errors, though rare for this.
setPersistence(auth, browserLocalPersistence).catch(console.warn);

// Export all the initialized services and commonly used functions.
// This allows you to import them into other JavaScript modules in your application
// (e.g., your authentication handling module, your Firestore data management module).
export {
  app, // The initialized Firebase app instance itself
  analytics, // The Google Analytics service instance
  auth, // The Authentication service instance
  db, // The Cloud Firestore service instance
  storage, // The Cloud Storage for Firebase service instance

  // Authentication related functions
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  setPersistence,
  browserLocalPersistence,

  // Cloud Firestore related functions
  doc,
  getDoc,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  getDocs,
  limit,
  addDoc,
  updateDoc,
  deleteDoc,

  // Cloud Storage for Firebase related functions
  storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject
};
