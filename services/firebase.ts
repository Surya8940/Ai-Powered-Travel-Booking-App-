import { initializeApp, getApps } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyBxwqTLIWGhawidaueL0eNpPB1w1jivO6k",
  authDomain: "ai-travel-app-327b5.firebaseapp.com",
  projectId: "ai-travel-app-327b5",
  storageBucket: "ai-travel-app-327b5.firebasestorage.app",
  messagingSenderId: "135565707039",
  appId: "1:135565707039:web:cf8c03cd3a5902fc42d22a",
};

// ✅ Prevent duplicate initialization
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// ✅ Auth with AsyncStorage persistence — stays logged in after app restart
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);