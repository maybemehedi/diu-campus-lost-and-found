/**
 * Firebase Initialization & Configuration
 * Vanilla ES Module loading from Google CDN
 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  updateDoc, 
  serverTimestamp,
  deleteDoc 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// Firebase credentials storage in localStorage for easy plug & play configuration in browser
const DEFAULT_CONFIG = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Retrieve user-provided config from localStorage or use defaults
function getStoredConfig() {
  const custom = localStorage.getItem("diu_firebase_config");
  if (custom) {
    try {
      return JSON.parse(custom);
    } catch (e) {
      console.warn("Invalid stored firebase config, using default", e);
    }
  }
  return DEFAULT_CONFIG;
}

export function saveFirebaseConfig(cfg) {
  localStorage.setItem("diu_firebase_config", JSON.stringify(cfg));
  window.location.reload();
}

export function isConfigured() {
  const cfg = getStoredConfig();
  return cfg && cfg.apiKey && cfg.apiKey !== "YOUR_API_KEY";
}

const firebaseConfig = getStoredConfig();
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  updateDoc,
  serverTimestamp,
  deleteDoc
};
