// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: "AIzaSyBLfEAkpWFDp6N1tx7QL2sEYJRggTOTycI",
  authDomain: "despachocontable-75659.firebaseapp.com",
  projectId: "despachocontable-75659",
  storageBucket: "despachocontable-75659.firebasestorage.com",
  messagingSenderId: "326712763098",
  appId: "1:326712763098:web:4027a21873a8750b5e3be3",
  measurementId: "G-6858N2V2HG"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);  // 👈 Firestore listo
export const functions = getFunctions(app);
const analytics = getAnalytics(app);