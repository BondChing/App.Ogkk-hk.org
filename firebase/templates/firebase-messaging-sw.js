// Template: Web Push Service Worker for FCM (dojo-app-816e4)
// Copy to public/dojo/firebase-messaging-sw.js (or merge with /dojo/sw.js)
// AFTER enabling Web Push certificates (VAPID key) in Firebase Console.
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'REPLACE_WITH_PUBLIC_WEB_API_KEY',
  authDomain: 'dojo-app-816e4.firebaseapp.com',
  databaseURL: 'https://dojo-app-816e4-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'dojo-app-816e4',
  storageBucket: 'dojo-app-816e4.firebasestorage.app',
  messagingSenderId: '744079980760',
  appId: '1:744079980760:web:7522851181f1b79269ffad',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'OGKK 榮心館通知';
  const options = {
    body: payload.notification?.body || '',
    icon: '/dojo/logo.png',
    badge: '/dojo/logo.png',
    data: payload.data || {},
  };
  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/dojo/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(targetUrl) && 'focus' in client) {
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});
