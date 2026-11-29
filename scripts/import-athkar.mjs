// يجلب أذكار الصباح والمساء من تطبيق athkar ويكتبها في adhkar.js.
// الاستعمال: node scripts/import-athkar.mjs <مسار مستودع athkar>
// النصوص تُنقل كما هي، والآيات بنص مجمع الملك فهد (الإصدار ٢٫٠) فلا تُعدَّل يدويًا.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const src = process.argv[2];
if (!src) { console.error('usage: node scripts/import-athkar.mjs <athkar repo>'); process.exit(1); }
const { CATEGORIES } = await import(pathToFileURL(resolve(src, 'js/adhkar-data.js')).href);

const WANT = { morning: 'am', evening: 'pm' };
const FIELDS = ['title', 'before', 'text', 'count', 'note', 'virtue', 'ref', 'quran'];
// حقول لا تُعرض هنا، بأول نص الذكر: دعاء محمد بن واسع بلا تعليقه ومصدره
const DROP = [['اللهم إنك سلطت علينا', ['note', 'ref']]];
const out = {};
for (const c of CATEGORIES) {
  const key = WANT[c.id];
  if (!key) continue;
  out[key] = {
    title: c.title,
    subtitle: c.subtitle,
    items: c.items.map((x) => {
      const o = {};
      for (const f of FIELDS) if (x[f] !== undefined && x[f] !== '') o[f] = x[f];
      if (o.count === 1) delete o.count;
      for (const [start, fields] of DROP) if (o.text.startsWith(start)) fields.forEach((f) => delete o[f]);
      return o;
    }),
  };
}
const body = `// منقول من تطبيق athkar (js/adhkar-data.js) بالسكربت scripts/import-athkar.mjs — لا يُعدَّل يدويًا.\n` +
  `window.ADHKAR = ${JSON.stringify(out, null, 1)};\n`;
writeFileSync(new URL('../adhkar.js', import.meta.url), body);
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.items.length}`).join(', '));
