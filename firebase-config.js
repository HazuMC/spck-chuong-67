// File: firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

// Bộ Key lấy ở Firebase Console (Project settings > General > Your apps > Config):
const firebaseConfig = {
  apiKey: "AIzaSyBEkr9KIgDBrp_Zm0TbyVXWyldZqMHDZiQ",
  authDomain: "cineverse-jsa.firebaseapp.com",
  projectId: "cineverse-jsa",
  storageBucket: "cineverse-jsa.firebasestorage.app",
  messagingSenderId: "831584428838",
  appId: "1:831584428838:web:fc3adfccbbe4882bec97e7"
};

// Chưa dán key thì auth = null, trang vẫn chạy và auth.js sẽ báo cho người dùng biết.
export const auth = firebaseConfig.apiKey ? getAuth(initializeApp(firebaseConfig)) : null;
