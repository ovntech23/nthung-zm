// Service Worker for Nthungulu.com PWA
const CACHE_NAME = 'nthungulu-v2';
const urlsToCache = [
  '/index.html',
  '/styles.css',
  '/app.js',
  '/album-1.jpg',
  '/album-2.jpg',
  '/album-3.jpg',
  '/album-4.jpg',
  '/logo.png',
  '/favicon.ico',
  '/placeholder.svg',
  '/manifest.json',
  '/sw.js'
];

// Add cache warming for critical assets
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CACHE_URLS') {
    const urls = event.data.payload;
    caches.open(CACHE_NAME).then((cache) => {
      cache.addAll(urls);
    });
  }
});

// Install event - cache resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Service Worker: Caching files');
        return cache.addAll(urlsToCache);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Clearing old cache');
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Cache hit - return response
        if (response) {
          return response;
        }
        
        // Clone the request
        const fetchRequest = event.request.clone();
        
        return fetch(fetchRequest).then((response) => {
          // Check if valid response
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }
          
          // Clone the response
          const responseToCache = response.clone();
          
          // Cache the new resource
          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(event.request, responseToCache);
            });
          
          return response;
        });
      })
      .catch(() => {
        // Return offline page or default response
        return caches.match('/index.html');
      })
  );
});

// Push notification event
self.addEventListener('push', (event) => {
  let data = {
    title: 'Nthungulu.com',
    body: 'New music available!',
    icon: '/logo.png',
    badge: '/favicon.ico',
    vibrate: [200, 100, 200]
  };
  
  // Try to parse the push message data
  if (event.data) {
    try {
      const messageData = event.data.json();
      data = {
        title: messageData.title || 'Nthungulu.com',
        body: messageData.body || 'New music available!',
        icon: messageData.icon || '/logo.png',
        badge: messageData.badge || '/favicon.ico',
        vibrate: messageData.vibrate || [200, 100, 200],
        data: messageData.url ? { url: messageData.url } : undefined
      };
    } catch (e) {
      // If parsing fails, use the raw data as body text
      data.body = event.data.text();
    }
  }
  
  event.waitUntil(
    self.registration.showNotification(data.title, data)
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  // Try to open the URL if provided in the notification data
  let promise = Promise.resolve();
  if (event.notification.data && event.notification.data.url) {
    promise = clients.openWindow(event.notification.data.url);
  }
  
  event.waitUntil(promise);
});
