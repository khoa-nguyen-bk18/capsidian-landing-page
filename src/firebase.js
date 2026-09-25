import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore/lite';

const firebaseConfig = {
  projectId: "keepsidian",
  appId: "1:930753968628:web:3b239d69a0198964e461a1",
  storageBucket: "keepsidian.firebasestorage.app",
  apiKey: "AIzaSyANQw6RbbOeg3uN72xzNv6nY0vj5c9Guy8",
  authDomain: "keepsidian.firebaseapp.com",
  messagingSenderId: "930753968628",
  measurementId: "G-0H1YXBPJ8L"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
