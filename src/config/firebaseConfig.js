import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCzirQY_V6SzKvc1CwFX-wZuhGaH0iAawA",
  authDomain: "midterm-fd9dc.firebaseapp.com",
  projectId: "midterm-fd9dc",
  storageBucket: "midterm-fd9dc.appspot.com",
  messagingSenderId: "214518843955",
  appId: "1:214518843955:web:8b86a0a3794364587ef146",
};

// Khởi tạo app
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Khởi tạo Auth với AsyncStorage persistence
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// Các dịch vụ khác
const db = getFirestore(app);
const storage = getStorage(app);

export { auth, db, storage };
