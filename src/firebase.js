// src/firebase.js
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBGpEHLZG9XXMegh8Verv6I4aDso0hk2ic",
  authDomain: "coachboard-app-1.firebaseapp.com",
  projectId: "coachboard-app-1",
  storageBucket: "coachboard-app-1.firebasestorage.app",
  messagingSenderId: "747922709539",
  appId: "1:747922709539:web:7d1272e77bc503c4576596",
  measurementId: "G-NP4EEMBG2P"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
