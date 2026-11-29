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
            if (n > 1) foot.appendChild(el('span', 'count', times(n)));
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
