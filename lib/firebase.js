import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyC9_PFoP8sQQ-xQ-zAWHdFOv4WZSpuMIqI",
  authDomain: "fashion-fire-pos.firebaseapp.com",
  projectId: "fashion-fire-pos",
  storageBucket: "fashion-fire-pos.firebasestorage.app",
  messagingSenderId: "32760964935",
  appId: "1:32760964935:web:26409940d2eaa53ed44e62",
  measurementId: "G-F8W5SCZXGZ",
};

// Prevent re-initializing during Next.js hot reloads
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const initAnalytics = async () => {
  if (typeof window !== "undefined" && (await isSupported())) {
    return getAnalytics(app);
  }
  return null;
};

export { app };