// يحفظ الصفحة وخطوطها ليعمل الموقع بلا إنترنت.
// عند تعديل أي ملف هنا غيّر رقم الإصدار ليُحدَّث الحفظ.
var CACHE = 'athakar-v7';
var FILES = [
    './',
    'index.html',
    'style.css',
    'app.js',
    'adhkar.js',
    'manifest.webmanifest',
    'apple-touch-icon.png',
    'icon-192.png',
    'icon-512.png',
    'fonts/tajawal-arabic-500.woff2',
    'fonts/tajawal-arabic-700.woff2',
    'fonts/tajawal-latin-500.woff2',
    'fonts/tajawal-latin-700.woff2',
    'fonts/uthmanic-hafs-v2.ttf'
];

self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }));
    self.skipWaiting();
});

self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; })
            .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
    if (e.request.method !== 'GET') return;
    // الصفحة وملفاتها والأذكار: من الشبكة أولًا ليصل آخر تحديث، ومن الحفظ عند انقطاع الإنترنت
    var nav = e.request.mode === 'navigate';
    if (nav || /\.(js|css)$/.test(new URL(e.request.url).pathname)) {
        e.respondWith(fetch(e.request).then(function (res) {
            if (res.ok) {
                var copy = res.clone();
                caches.open(CACHE).then(function (c) { c.put(nav ? 'index.html' : e.request, copy); });
            }
            return res;
        }).catch(function () { return caches.match(nav ? 'index.html' : e.request); }));
        return;
    }
    // الخطوط والأيقونات: من الحفظ أولًا
    e.respondWith(caches.match(e.request).then(function (hit) {
        return hit || fetch(e.request);
    }));
});
