// Firebase Configuration for ExploreDAO Website
// API keys are loaded from environment variables to keep them secure

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "YOUR_FIREBASE_API_KEY",
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || "exploredao.firebaseapp.com",
  projectId: "exploredao",
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "exploredao.appspot.com",
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "YOUR_MESSAGING_SENDER_ID",
  appId: process.env.FIREBASE_APP_ID || "YOUR_FIREBASE_APP_ID",
  measurementId: process.env.FIREBASE_MEASUREMENT_ID || "YOUR_MEASUREMENT_ID"
};

// Initialize Firebase
if (typeof firebase !== 'undefined') {
  firebase.initializeApp(firebaseConfig);
  
  // Initialize services
  const auth = firebase.auth();
  const db = firebase.firestore();
  const storage = firebase.storage();
  const analytics = firebase.analytics();
  
  // Export for use in other modules
  window.firebaseServices = {
    auth,
    db,
    storage,
    analytics
  };
}

export default firebaseConfig;
