importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "AIzaSyA4EGIkrW7FQ6v5ZROuTa3d269NVCfhvMI",
  authDomain: "command-center-f8c26.firebaseapp.com",
  projectId: "command-center-f8c26",
  storageBucket: "command-center-f8c26.firebasestorage.app",
  messagingSenderId: "671831173483",
  appId: "1:671831173483:web:e7fec47238b1e88b16842e"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/icon-192x192.png'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
