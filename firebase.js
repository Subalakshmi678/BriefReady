
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBJP4yikLvjb2c2Uhy5AJPKl__yCkV2M7Q",
    authDomain: "briefready-2bee8.firebaseapp.com",
    projectId: "briefready-2bee8",
    storageBucket: "briefready-2bee8.firebasestorage.app",
    messagingSenderId: "945101514608",
    appId: "1:945101514608:web:a9c31d24f20aaef0ff11b5"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
