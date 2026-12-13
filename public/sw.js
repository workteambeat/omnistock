const CACHE_NAME = "omnistock-v1";
const STATIC_ASSETS = [
  "/",
  "/dashboard",
  "/products",
  "/movements",
  "/alerts",
  "/reports",
  "/settings",
];

const API_CACHE_NAME = "omnistock-api-v1";
const API_CACHE_DURATION = 5 * 60 * 1000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME && name !== API_CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (url.pathname.startsWith("/api/")) {
    event.respondWith(networkFirstApiStrategy(request));
    return;
  }

  if (request.method !== "GET") {
    return;
  }

  event.respondWith(staleWhileRevalidateStrategy(request));
});

async function networkFirstApiStrategy(request) {
  const cache = await caches.open(API_CACHE_NAME);
  
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const clonedResponse = networkResponse.clone();
      cache.put(request, clonedResponse);
      return networkResponse;
    }
    
    throw new Error("Network response not ok");
  } catch {
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      const cachedClone = cachedResponse.clone();
      const cachedTime = cachedClone.headers.get("sw-cached-time");
      if (cachedTime && Date.now() - parseInt(cachedTime) < 5 * 60 * 1000) {
        return cachedClone;
      }
    }
    return new Response(JSON.stringify({ error: "Offline", message: "No cached data available" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
}

async function staleWhileRevalidateStrategy(request) {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(request);

  const networkResponsePromise = fetch(request).then((networkResponse) => {
    if (networkResponse.ok) {
      const clonedResponse = networkResponse.clone();
      clonedResponse.headers.set("sw-cached-time", Date.now().toString());
      cache.put(request, clonedResponse);
    }
    return networkResponse;
  }).catch(() => cachedResponse);

  return cachedResponse || networkResponsePromise;
}

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

let syncInProgress = false;

self.addEventListener("sync", (event) => {
  if (event.tag === "offline-mutations") {
    event.waitUntil(processOfflineQueue());
  }
});

async function processOfflineQueue() {
  if (syncInProgress) return;
  syncInProgress = true;

  try {
    const db = await openOfflineDB();
    const mutations = await db.getAll("mutations");
    
    for (const mutation of mutations) {
      try {
        const url = `/api/${mutation.entity}${mutation.entityId ? `/${mutation.entityId}` : ""}`;
        const method = mutation.type === "delete" ? "DELETE" : mutation.type === "create" ? "POST" : "PATCH";
        
        const response = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: mutation.type !== "delete" ? JSON.stringify(mutation.payload) : undefined,
        });

        if (response.ok) {
          await db.delete("mutations", mutation.id);
        }
      } catch {
        console.error("Sync failed for mutation:", mutation.id);
      }
    }
  } finally {
    syncInProgress = false;
  }
}

function openOfflineDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("omnistock-offline", 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}