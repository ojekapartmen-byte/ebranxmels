import { initializeApp } from "firebase/app";
import { getMessaging } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyA4EGIkrW7FQ6v5ZROuTa3d269NVCfhvMI",
  authDomain: "command-center-f8c26.firebaseapp.com",
  projectId: "command-center-f8c26",
  storageBucket: "command-center-f8c26.firebasestorage.app",
  messagingSenderId: "671831173483",
  appId: "1:671831173483:web:e7fec47238b1e88b16842e"
};

export const app = initializeApp(firebaseConfig);
export const messaging = getMessaging(app);
