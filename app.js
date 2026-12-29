(function () {
    var DATA = window.ADHKAR;
    var list = document.getElementById('list');
    var titleEl = document.getElementById('title');
    var subEl = document.getElementById('subtitle');
    var tabs = document.querySelectorAll('[data-set]');
    var panel = document.getElementById('panel');   // قد تغيب إن جاءت الصفحة من نسخة محفوظة أقدم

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

    // نص الذكر كما هو، مع علاج موضعين في الخطوط.
    // أرقام الآيات في خط المجمع مرمّزة بحروف عربية مركّبة (U+FC00 وما بعدها)، فتظهر بغيره حروفًا
    // دخيلة على الآية. تُفصل هنا لتُخفى حتى يصل الخط (style.css) وليقرأها قارئ الشاشة رقمًا.
    function setText(node, x) {
        // كسرة «اللهِ» يرسمها خط تجوال فوق الهاء فتُقرأ فتحة، وتستقيم إذا ضُبطت الشدة: «اللَّهِ»
        if (!x.quran) {
            node.textContent = x.text.replace(/(^|[^\u0621-\u0652])\u0627\u0644\u0644\u0647\u0650/g, '$1\u0627\u0644\u0644\u0651\u064E\u0647\u0650');
            return node;
        }
        x.text.split(/([\uFC00-\uFD1D])/).forEach(function (part, i) {
            if (i % 2 === 0) { node.appendChild(document.createTextNode(part)); return; }
            var mark = el('span', 'ayah', part);
            mark.setAttribute('role', 'img');
            mark.setAttribute('aria-label', 'آية ' + num(part.charCodeAt(0) - 0xFBFF));
            node.appendChild(mark);
        });
        return node;
    }
    if (document.fonts) {
        document.fonts.load("16px 'KFGQPC Hafs'", '\uFC00').then(function (f) {
            if (f.length) document.documentElement.classList.add('hafs');
        }).catch(function () {});
    }

    var BEADS = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="12" cy="4" r="2.2"/><circle cx="18.2" cy="7.6" r="2.2"/><circle cx="18.2" cy="14.4" r="2.2"/><circle cx="5.8" cy="7.6" r="2.2"/><circle cx="5.8" cy="14.4" r="2.2"/><circle cx="12" cy="19.5" r="2.6"/></g></svg>';

    function card(x) {
        var li = el('li', 'dhikr' + (x.quran ? ' quran' : ''));
        if (x.title) li.appendChild(el('span', 'label', x.title));
        if (x.before) li.appendChild(el('div', 'before', x.before));
        li.appendChild(setText(el('div', 'text'), x));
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
                btn.addEventListener('click', function () { openTasbeeh(x, btn); });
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
            var on = b.dataset.set === key;
            b.setAttribute('aria-selected', String(on));
            b.tabIndex = on ? 0 : -1;
            if (on && panel) panel.setAttribute('aria-labelledby', b.id);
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
    var tsbHint = document.getElementById('tsb-hint');
    var tsbCounter = tsb.querySelector('.tsb-counter');
    var behind = document.querySelectorAll('.top, main');
    var tsbTarget = 0, tsbCount = 0, scrollY = 0, opener = null;

    function num(n) { return n.toLocaleString('ar-EG'); }
    function buzz(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }

    function drawTasbeeh() {
        tsbNum.textContent = num(tsbCount);
        tsbOf.textContent = 'من ' + num(tsbTarget);
        var done = tsbCount >= tsbTarget;
        tsb.classList.toggle('done', done);
        var hint = done ? 'تمّ العدد — اضغط زر التصفير للإعادة' : 'اضغط في أي مكان للعدّ';
        if (tsbHint.textContent !== hint) tsbHint.textContent = hint;   // قارئ الشاشة يعلن ما تغيّر فقط
    }

    function openTasbeeh(x, btn) {
        if (!tsb.hidden) return;
        opener = btn;
        scrollY = window.scrollY;
        tsbTarget = x.count;
        tsbCount = 0;
        tsbPhrase.className = 'tsb-phrase' + (x.quran ? ' quran' : '');
        tsbPhrase.replaceChildren(setText(el('span'), x));
        tsbPhrase.scrollTop = 0;
        drawTasbeeh();
        tsb.hidden = false;
        document.body.classList.add('tsb-open');
        behind.forEach(function (n) { n.inert = true; });
        tsbCounter.focus();
        // زر الرجوع في المتصفح (وسحب الرجوع في الآيفون) يغلق السبحة
        history.scrollRestoration = 'manual';   // closeTasbeeh يعيد الموضع بنفسه
        if (location.hash !== '#tasbeeh') history.pushState({ tsb: 1 }, '', '#tasbeeh');
    }

    function closeTasbeeh() {
        if (tsb.hidden) return;
        tsb.hidden = true;
        document.body.classList.remove('tsb-open');
        behind.forEach(function (n) { n.inert = false; });
        if (opener) opener.focus({ preventScroll: true });
        window.scrollTo(0, scrollY);
    }

    // الإغلاق قبل history.back لأنه يتأخر، فلا تُخرج الضغطة الثانية من الموقع
    function back() {
        if (tsb.hidden) return;
        closeTasbeeh();
        if (location.hash === '#tasbeeh') history.back(); else check();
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
    document.getElementById('tsb-back').addEventListener('click', back);
    document.addEventListener('keydown', function (e) {
        if (tsb.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); back(); }
        // إبقاء المفتاح مضغوطًا لا يعدّ
        if (e.key === 'Enter' && e.repeat) e.preventDefault();
    });
    window.addEventListener('popstate', function () {
        if (location.hash === '#tasbeeh') return;
        closeTasbeeh();
        history.scrollRestoration = 'auto';
        check();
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
        b.addEventListener('keydown', function (e) {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            var other = tabs[b === tabs[0] ? 1 : 0];
            other.focus();
            other.click();
        });
    });

    function check() {
        if (!tsb.hidden) return;   // لا تتبدّل الأذكار أثناء العدّ، بل بعد الرجوع
        var now = autoPeriod(new Date());
        if (now !== auto) { auto = now; chosen = null; }
        show(chosen || auto);
    }
    if (DATA) {
        check();
        setInterval(check, 60 * 1000);
        document.addEventListener('visibilitychange', function () {
            if (!document.hidden) check();
        });
    } else {
        tabs.forEach(function (b) { b.disabled = true; });
        list.replaceChildren(el('li', 'msg', 'تعذّر تحميل الأذكار. تحقّق من الاتصال ثم أعد فتح الصفحة.'));
    }

    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        navigator.serviceWorker.register('sw.js').catch(function () {});
    }
})();
