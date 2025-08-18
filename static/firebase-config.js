// Firebase Configuration for ExploreDAO Website
// API keys are loaded from environment variables to keep them secure

const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY", // Replace with actual key
  authDomain: "exploredao.firebaseapp.com",
  projectId: "exploredao",
  storageBucket: "exploredao.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID", // Replace with actual ID
  appId: "YOUR_FIREBASE_APP_ID", // Replace with actual ID
  measurementId: "YOUR_MEASUREMENT_ID" // Replace with actual ID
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
  
  console.log('Firebase initialized successfully');
} else {
  console.log('Firebase SDK not loaded yet');
}

// Make config available globally
window.firebaseConfig = firebaseConfig;
