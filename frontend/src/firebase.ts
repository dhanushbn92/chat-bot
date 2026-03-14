import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCnpJHX9V4h2FhQGOGFXZkyU5lDRn3vWPc",
  authDomain: "chat-bot-d4564.firebaseapp.com",
  projectId: "chat-bot-d4564",
  storageBucket: "chat-bot-d4564.firebasestorage.app",
  messagingSenderId: "520672348739",
  appId: "1:520672348739:web:abc9992bb85a6a4526a2f6",
  measurementId: "G-1TTGSRVSDP"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
