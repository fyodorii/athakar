(function () {
    var DATA = window.ADHKAR;
    var list = document.getElementById('list');
    var titleEl = document.getElementById('title');
    var subEl = document.getElementById('subtitle');
    var tabs = document.querySelectorAll('[data-set]');

    function times(n) {
        if (n === 2) return 'مرتان';
        return n.toLocaleString('ar-EG') + (n <= 10 ? ' مرات' : ' مرة');
    }

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    }

    var BEADS = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="12" cy="4" r="2.2"/><circle cx="18.2" cy="7.6" r="2.2"/><circle cx="18.2" cy="14.4" r="2.2"/><circle cx="5.8" cy="7.6" r="2.2"/><circle cx="5.8" cy="14.4" r="2.2"/><circle cx="12" cy="19.5" r="2.6"/></g></svg>';

    function card(x) {
        var li = el('li', 'dhikr' + (x.quran ? ' quran' : ''));
        if (x.title) li.appendChild(el('span', 'label', x.title));
        if (x.before) li.appendChild(el('div', 'before', x.before));
        li.appendChild(el('div', 'text', x.text));
        if (x.note) li.appendChild(el('p', 'note', x.note));
        if (x.virtue) li.appendChild(el('p', 'virtue', x.virtue));
        var n = x.count || 1;
        if (x.ref || n > 1) {
            var foot = el('div', 'foot');
            if (x.ref) foot.appendChild(el('span', 'ref', x.ref));
            if (n > 1) {
                var btn = el('button', 'count', times(n));
                btn.type = 'button';
                btn.setAttribute('aria-label', times(n) + '، افتح في السبحة');
                btn.insertAdjacentHTML('afterbegin', BEADS);
                btn.addEventListener('click', function () { openTasbeeh(x); });
                foot.appendChild(btn);
            }
            li.appendChild(foot);
        }
        return li;
    }

    var current = null;
    function show(key) {
        if (key === current) return;
        current = key;
        var cat = DATA[key];
        titleEl.textContent = cat.title;
        subEl.textContent = cat.subtitle;
        document.title = cat.title;
        tabs.forEach(function (b) {
            b.setAttribute('aria-selected', String(b.dataset.set === key));
        });
        var frag = document.createDocumentFragment();
        cat.items.forEach(function (x) { frag.appendChild(card(x)); });
        list.replaceChildren(frag);
        window.scrollTo(0, 0);
    }

    // السبحة: شاشة كاملة، والضغط في أي مكان يعدّ، ويتوقف عند تمام العدد
    var tsb = document.getElementById('tsb');
    var tsbPhrase = document.getElementById('tsb-phrase');
    var tsbNum = document.getElementById('tsb-num');
    var tsbOf = document.getElementById('tsb-of');
    var tsbRing = document.getElementById('tsb-ring');
    var tsbHint = document.getElementById('tsb-hint');
    var RING = 2 * Math.PI * 54;
    var tsbTarget = 0, tsbCount = 0, scrollY = 0;

    function num(n) { return n.toLocaleString('ar-EG'); }
    function buzz(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }

    function drawTasbeeh() {
        tsbNum.textContent = num(tsbCount);
        tsbOf.textContent = 'من ' + num(tsbTarget);
        tsbRing.style.strokeDasharray = RING;
        tsbRing.style.strokeDashoffset = RING * (1 - tsbCount / tsbTarget);
        var done = tsbCount >= tsbTarget;
        tsb.classList.toggle('done', done);
        tsbHint.textContent = done ? 'تمّ العدد — اضغط ↻ للإعادة' : 'اضغط في أي مكان للعدّ';
    }

    function openTasbeeh(x) {
        scrollY = window.scrollY;
        tsbTarget = x.count;
        tsbCount = 0;
        tsbPhrase.className = 'tsb-phrase' + (x.quran ? ' quran' : '');
        var span = el('span', '', x.text);
        tsbPhrase.replaceChildren(span);
        tsbPhrase.scrollTop = 0;
        drawTasbeeh();
        tsb.hidden = false;
        document.body.classList.add('tsb-open');
        // زر الرجوع في المتصفح (وسحب الرجوع في الآيفون) يغلق السبحة
        if (location.hash !== '#tasbeeh') history.pushState({ tsb: 1 }, '', '#tasbeeh');
    }

    function closeTasbeeh() {
        if (tsb.hidden) return;
        tsb.hidden = true;
        document.body.classList.remove('tsb-open');
        window.scrollTo(0, scrollY);
    }

    tsb.addEventListener('click', function (e) {
        if (e.target.closest('.tsb-btn')) return;
        if (tsbCount >= tsbTarget) return;
        tsbCount++;
        buzz(tsbCount >= tsbTarget ? [60, 80, 120] : 12);
        drawTasbeeh();
        tsbNum.parentNode.classList.remove('pop');
        void tsbNum.offsetWidth;
        tsbNum.parentNode.classList.add('pop');
    });
    document.getElementById('tsb-reset').addEventListener('click', function () {
        tsbCount = 0;
        drawTasbeeh();
    });
    document.getElementById('tsb-back').addEventListener('click', function () {
        if (location.hash === '#tasbeeh') history.back(); else closeTasbeeh();
    });
    window.addEventListener('popstate', function () {
        if (location.hash !== '#tasbeeh') closeTasbeeh();
    });
    if (location.hash === '#tasbeeh') history.replaceState(null, '', location.pathname + location.search);

    // من الفجر تقريبًا حتى العصر: الصباح، وما بعده: المساء
    function autoPeriod(d) {
        var h = d.getHours();
        return h >= 3 && h < 15 ? 'am' : 'pm';
    }

    // الاختيار اليدوي يبقى حتى يتغيّر الوقت من صباح إلى مساء أو العكس
    var auto = autoPeriod(new Date());
    var chosen = null;
    tabs.forEach(function (b) {
        b.addEventListener('click', function () {
            chosen = b.dataset.set;
            show(chosen);
        });
    });

    function check() {
        var now = autoPeriod(new Date());
        if (now !== auto) { auto = now; chosen = null; }
        show(chosen || auto);
    }
    check();
    setInterval(check, 60 * 1000);
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) check();
    });

    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        navigator.serviceWorker.register('sw.js').catch(function () {});
    }
})();
