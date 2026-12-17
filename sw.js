/* 网剧人生模拟器 · 公开测试版 Service Worker（仅缓存同源静态文件）。 */
'use strict';
const CACHE = 'wangju-life-public-v0.9.0-r2';
const PRECACHE = [
  "./",
  "./index.html",
  "./about.html",
  "./privacy.html",
  "./manifest.webmanifest",
  "./assets/styles.css",
  "./assets/public-mode.css",
  "./assets/analytics.js",
  "./assets/landing.js",
  "./assets/about.js",
  "./assets/public-mode.js"
];
self.addEventListener('install', event => { event.waitUntil((async () => { const cache = await caches.open(CACHE); await cache.addAll(PRECACHE); await self.skipWaiting(); })()); });
self.addEventListener('activate', event => { event.waitUntil((async () => { const keys = await caches.keys(); await Promise.all(keys.filter(k => k.startsWith('wangju-life-public-') && k !== CACHE).map(k => caches.delete(k))); await self.clients.claim(); })()); });
self.addEventListener('fetch', event => { const request = event.request; if (request.method !== 'GET') return; const url = new URL(request.url); if (url.origin !== self.location.origin) return; event.respondWith((async () => { const cache = await caches.open(CACHE); const hit = await cache.match(request, { ignoreSearch: true }); if (hit) return hit; try { const res = await fetch(request); if (res && res.ok) cache.put(request, res.clone()).catch(() => {}); return res; } catch (_) { if (request.mode === 'navigate') { const fallback = await cache.match('./index.html'); if (fallback) return fallback; } return new Response('离线状态下这个资源还没有缓存。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); } })()); });
