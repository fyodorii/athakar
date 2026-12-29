// يحفظ الصفحة وخطوطها ليعمل الموقع بلا إنترنت.
// عند تعديل أي ملف هنا غيّر رقم الإصدار ليُحدَّث الحفظ.
// المخزن مشترك بين كل مواقع النطاق نفسه (ومنها تطبيق athkar)، فلا يُحذف منه إلا ما يبدأ بهذا الاسم.
var PREFIX = 'athakar-';
var CACHE = PREFIX + 'v8';
var WAIT = 3000; // أقصى انتظار للشبكة الضعيفة قبل العرض من الحفظ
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
    e.waitUntil(caches.open(CACHE).then(function (c) {
        // reload: من الموقع نفسه، لا من نسخة قديمة عند المتصفح
        return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
    }));
    self.skipWaiting();
});

self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; })
            .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});

// من الشبكة أولًا، فإن انقطعت أو تأخرت أو ردّت بخطأ فمن الحفظ
var slowAt = 0;
function fresh(e, key) {
    var net = fetch(e.request);
    e.waitUntil(net.then(function (res) {
        if (!res.ok) return;
        var copy = res.clone();
        return caches.open(CACHE).then(function (c) { return c.put(key, copy); });
    }).catch(function () {}));

    var good = net.then(function (res) { if (!res.ok) throw res; return res; });
    // إن تأخرت الصفحة فلا تنتظر ملفاتها المدة نفسها مرة أخرى
    var wait = Date.now() - slowAt < 10000 ? 0 : WAIT;
    var timer;
    var late = new Promise(function (_, no) {
        timer = setTimeout(function () { if (wait) slowAt = Date.now(); no(); }, wait);
    });
    return Promise.race([good, late]).then(function (res) {
        clearTimeout(timer);
        return res;
    }, function () {
        clearTimeout(timer);
        return caches.open(CACHE).then(function (c) { return c.match(key); })
            .then(function (hit) { return hit || net; });
    });
}

self.addEventListener('fetch', function (e) {
    if (e.request.method !== 'GET') return;
    // الصفحة وملفاتها والأذكار: من الشبكة أولًا ليصل آخر تحديث، ومن الحفظ عند انقطاع الإنترنت
    var path = new URL(e.request.url).pathname;
    if (e.request.mode === 'navigate') {
        // الصفحة وحدها: فتح ملف آخر (صورة أو رخصة) لا يُحفظ مكانها
        var home = new URL('./', self.location).pathname;
        if (path === home || path === home + 'index.html') e.respondWith(fresh(e, 'index.html'));
        return;
    }
    if (/\.(js|css)$/.test(path)) {
        e.respondWith(fresh(e, e.request));
        return;
    }
    // الخطوط والأيقونات: من الحفظ أولًا
    e.respondWith(caches.match(e.request).then(function (hit) {
        return hit || fetch(e.request);
    }));
});
