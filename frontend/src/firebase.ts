import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyC9FGoc967xjgqQ4KnEXDgi4iv0Ih1Tigs",
  authDomain: "dhanush-chat-bot.firebaseapp.com",
  projectId: "dhanush-chat-bot",
  storageBucket: "dhanush-chat-bot.firebasestorage.app",
  messagingSenderId: "485790448852",
  appId: "1:485790448852:web:e7af65a89bbe34dfab4f41",
  measurementId: "G-QS77CLN0ZN"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
// Request Google Calendar access so the AI assistant can create events/alarms
googleProvider.addScope('https://www.googleapis.com/auth/calendar');
