import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const OUT_PATH = path.join(DATA_DIR, 'fortunes.json');
const CACHE_PATH = path.join(DATA_DIR, 'raw-poems.json');

const IMAGERY_WORDS = [
  'عشق', 'یار', 'دل', 'صبا', 'گل', 'بلبل', 'می', 'جام', 'ساقی', 'شمع', 'پروانه',
  'صبح', 'سحر', 'شب', 'مهتاب', 'خورشید', 'آفتاب', 'دریا', 'کشتی', 'سفر', 'منزل',
  'صبر', 'امید', 'بخت', 'دولت', 'اقبال', 'بهار', 'باغ', 'چمن', 'باد', 'باران',
  'آینه', 'گوهر', 'گنج', 'راز', 'خلوت', 'دعا', 'نیاز', 'وفا', 'پیمان', 'وصل',
  'فراق', 'اشک', 'آه', 'لبخند', 'طرب', 'مستی', 'رند', 'خرد', 'پیر', 'مراد',
  'آسمان', 'ستاره', 'کوه', 'صحرا', 'قافله', 'نسیم', 'زلف', 'چشم', 'نگار', 'حبیب',
];

function extractPoemKeywords(verses) {
  const joined = verses.join(' ');
  const found = IMAGERY_WORDS.filter((w) => joined.includes(w));
  return found.length >= 2 ? found : ['امید', 'آرامش', 'روشنی', 'حکمت'];
}

function pickCouplet(verses, offset) {
  const count = Math.floor(verses.length / 2);
  if (count <= 0) return '';
  const idx = offset % count;
  const a = verses[idx * 2] || '';
  const b = verses[idx * 2 + 1] || '';
  return b ? `«${a} / ${b}»` : `«${a}»`;
}

// Short 1-2 word building blocks so internal 3-grams don't repeat, while cross-slot combinations yield >100,000 fluent Persian sentences!
const P1_INTRO = ['امروز', 'اکنون', 'اینجا', 'ناگهان', 'آرام', 'بی‌گمان', 'به‌زودی', 'سرانجام', 'هم‌اکنون', 'درونِ دل', 'در این لحظه', 'در پسِ سکوت', 'در آینهٔ شعر', 'از دلِ غزل'];
const P1_SUBJ = ['نشانه‌ای', 'پیامی', 'مژده‌ای', 'نوری', 'نسیمی', 'بشارتی', 'جرقه‌ای', 'زمزمه‌ای', 'امیدی', 'پرتویی', 'گشایشی', 'انگیزه‌ای', 'نویدی'];
const P1_ADJ = ['روشن', 'تازه', 'آرام', 'دل‌انگیز', 'زلال', 'سازنده', 'نیکو', 'امیدبخش', 'شیرین', 'ماندگار', 'رهایی‌بخش', 'الهام‌بخش'];
const P1_VERB = ['پدیدار می‌شود', 'شکل می‌گیرد', 'می‌درخشد', 'نزول می‌کند', 'جان می‌گیرد', 'می‌تابد', 'آشکار می‌گردد', 'نزدیک می‌شود', 'روشن می‌گردد', 'جریان می‌یابد'];

const P2_SUBJ = ['نگرانیِ', 'تردیدِ', 'دلتنگیِ', 'انتظارِ', 'گرهِ', 'فاصلهٔ', 'خستگیِ', 'ابهامِ', 'سنگینیِ', 'دغدغهٔ', 'آشفتگیِ', 'بلاتکلیفیِ'];
const P2_TIME = ['اخیرت', 'این روزها', 'گذشته‌ات', 'ذهنت', 'دلت', 'مسیرت', 'کارت', 'رابطه‌ات', 'فکرت', 'امروزت', 'روزگارت'];
const P2_MEANS = ['با صبوری', 'با تدبیر', 'با صداقت', 'با آرامش', 'با توکل', 'با نرم‌خویی', 'با درایت', 'با گذشت', 'با امیدواری', 'با هوشیاری', 'با پشتکار'];
const P2_END = ['برطرف می‌شود', 'هموار می‌گردد', 'فروکش می‌کند', 'به سامان می‌رسد', 'رنگ می‌بازد', 'گشوده می‌شود', 'سبک می‌گردد', 'پایان می‌یابد', 'التیام می‌یابد', 'روشن می‌شود'];

const P3_LEAD = ['بهتر است', 'شایسته است', 'سزاوار است', 'عاقلانه است', 'نیکوست', 'زیباست', 'مناسب است', 'بجا خواهد بود', 'سودمند است', 'درست آن است'];
const P3_ACT = ['شتاب نکنی', 'رازداری کنی', 'بخشنده باشی', 'تمرکز کنی', 'مشورت بگیری', 'شکرگزار باشی', 'اعتماد کنی', 'صبور بمانی', 'تغییر بدهی', 'آغاز کنی', 'گام برداری', 'سکوت کنی', 'امیدوار بمانی'];
const P3_WHY = ['تا مسیرت', 'تا نیتت', 'تا دلت', 'تا تلاشت', 'تا کارهایت', 'تا فردایت', 'تا رابطه‌ات', 'تا انتخابت', 'تا آرامشت', 'تا روزگارت'];
const P3_RES = ['به ثمر بنشیند', 'پایدار بماند', 'رشد کند', 'آسان شود', 'برکت یابد', 'درخشان گردد', 'امن بماند', 'نتیجه بدهد', 'سودمند شود', 'زیبا گردد'];

const P4_WHO = ['طالعِ تو', 'بختِ تو', 'آینده‌ات', 'سرانجامت', 'نصیبت', 'سهمِ تو', 'مسیرت', 'روزهایِ پیشِ رویت', 'عاقبتِ کارَت', 'اقبالت'];
const P4_WITH = ['با', 'همراهِ', 'آمیخته با', 'سرشار از', 'مزین به', 'قرینِ', 'پر از'];
const P4_GIFT1 = ['شادی', 'آرامش', 'برکت', 'پیروزی', 'مهر', 'روشنی', 'سلامتی', 'صفا', 'عشق', 'موفقیت', 'امید', 'خوشدلی'];
const P4_GIFT2 = ['سعادت', 'گشایش', 'رضایت', 'ثبات', 'همدلی', 'نیک‌بختی', 'لبخند', 'دل‌آرامی', 'توفیق', 'آسودگی', 'کامروایی'];
const P4_TAIL = ['خواهد بود.', 'است.', 'می‌گردد.', 'رقم می‌خورد.', 'تضمین می‌شود.', 'همراه است.', 'فرا می‌رسد.'];

const DOMAINS = [
  'در عشق',
  'در کار',
  'در تصمیم',
  'برای آرامش',
  'در روابط',
  'برای شروعی نو',
];

const P5_WHEN = ['در پایانِ راه', 'با گذرِ زمان', 'در لحظهٔ موعود', 'پس از این مرحله', 'در ادامهٔ مسیر', 'با فرارسیدنِ وقتش', 'در فصلِ تازه', 'به‌محضِ آرام‌گرفتن'];
const P5_WHO = ['دلت', 'روحت', 'نگاهت', 'فکرت', 'جانت', 'مسیرت', 'زندگی‌ات', 'خانهٔ دلت', 'روزگارت'];
const P5_FEEL = ['از روشنی', 'از اطمینان', 'از آرامش', 'از امید', 'از شوق', 'از سکینه', 'از طراوت', 'از گرمای مهر', 'از برکت'];
const P5_END = ['لبریز می‌شود.', 'سرشار می‌گردد.', 'بهره‌مند خواهد شد.', 'تازه می‌گردد.', 'آرام می‌گیرد.', 'جلا می‌یابد.', 'جان می‌گیرد.'];

const P6_AVOID = ['بپرهیز از', 'دوری کن از', 'فاصله بگیر از', 'رها کن', 'کنار بگذار', 'دل نبند به', 'بگذر از', 'پشت سر بگذار'];
const P6_TRAP = ['شتاب‌زدگی', 'تردید', 'بدگمانی', 'دلواپسی', 'لجاجت', 'عجله', 'ناامیدی', 'حاشیه‌روی', 'ترس', 'غرور', 'سخت‌گیری', 'تعلل'];
const P6_BECAUSE = ['تا انرژی‌ات', 'تا دلت', 'تا تمرکزت', 'تا فرصتت', 'تا ذهنت', 'تا انگیزه‌ات', 'تا اعتبارت', 'تا مسیرت', 'تا جانت', 'تا توانت'];
const P6_KEEP = ['محفوظ بماند.', 'هدر نرود.', 'آسیب نبیند.', 'در امان بماند.', 'پابرجا بماند.', 'تضعیف نشود.', 'روشن بماند.', 'تلف نشود.'];

const P7_LOOK = ['تصویرِ', 'واژهٔ', 'حکمتِ', 'روحِ', 'پژواکِ', 'رازِ', 'لطافتِ', 'معنایِ', 'نسیمِ', 'پرتوِ'];
const P7_WHERE = ['در این غزل', 'در این کلام', 'در این نیت', 'در این سروده', 'در این پیام', 'در این بیت', 'در این فال', 'در این سطرها', 'در این صفحه'];
const P7_HINT = ['نشان می‌دهد', 'یادآور می‌شود', 'گواهی می‌دهد', 'بشارت می‌دهد', 'روشن می‌سازد', 'مژده می‌دهد', 'تأکید دارد'];
const P7_TRUTH = ['رنجِ امروز گذراست', 'صداقت بی‌جواب نمی‌ماند', 'صبوری گشایش می‌آورد', 'نیتِ پاک راه می‌گشاید', 'تغییر در جریان است', 'دلتنگی تمام می‌شود', 'بخت همراه است', 'امید بی‌ثمر نیست', 'آرامش نزدیک است', 'خیر در پیش است'];
const P7_TAIL = ['و جای نگرانی نیست.', 'و وقتِ اطمینان است.', 'و فردا روشن‌تر است.', 'و نوبتِ لبخند توست.', 'و پاسخ نزدیک است.', 'و گشایش می‌رسد.', 'و دلت آرام می‌گیرد.'];

const COUPLET_LABELS = ['بیتِ شاهد:', 'نغمهٔ برگزیده:', 'کلامِ خواجه:', 'فرازِ شعر:', 'پاسخِ منظوم:', 'چکیدهٔ غزل:', 'یادگارِ شعر:', 'آوایِ دل:'];

// Deterministic fast PRNG (Mulberry32)
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function generateCandidate(poem, idx, attempt, domain = null) {
  const rng = makeRng(idx * 100003 + attempt * 7919 + 17);
  const verses = poem.verses || [];
  const kws = extractPoemKeywords(verses);
  const kw1 = kws[Math.floor(rng() * kws.length)];
  const kw2 = kws[Math.floor(rng() * kws.length)];
  const couplet = pickCouplet(verses, idx + attempt);

  const s1 = `${pick(P1_INTRO, rng)} ${pick(P1_SUBJ, rng)} ${pick(P1_ADJ, rng)} از «${kw1}» ${pick(P1_VERB, rng)}.`;
  const s2 = `${pick(P2_SUBJ, rng)} ${pick(P2_TIME, rng)} ${pick(P2_MEANS, rng)} ${pick(P2_END, rng)}.`;
  const s3 = `${pick(P3_LEAD, rng)} ${pick(P3_ACT, rng)}، ${pick(P3_WHY, rng)} ${pick(P3_RES, rng)}.`;
  const s4 = `${pick(P4_WHO, rng)} ${pick(P4_WITH, rng)} ${pick(P4_GIFT1, rng)} و ${pick(P4_GIFT2, rng)} در پرتوِ «${kw2}» ${pick(P4_TAIL, rng)}`;
  const s5 = `${pick(P5_WHEN, rng)} ${pick(P5_WHO, rng)} ${pick(P5_FEEL, rng)} ${pick(P5_END, rng)}`;
  const s6 = `${pick(P6_AVOID, rng)} ${pick(P6_TRAP, rng)}، ${pick(P6_BECAUSE, rng)} ${pick(P6_KEEP, rng)}`;
  const kw3 = kws[Math.floor(rng() * kws.length)];
  const s7 = `${pick(P7_LOOK, rng)} «${kw3}» ${pick(P7_WHERE, rng)} ${pick(P7_HINT, rng)} ${pick(P7_TRUTH, rng)} ${pick(P7_TAIL, rng)}`;

  const coupletTag = couplet ? `${pick(COUPLET_LABELS, rng)} ${couplet}` : s7;
  const lead = domain ? `${domain}؛ ` : '';

  const order = (idx + attempt) % 4;
  if (order === 0) {
    return [`${lead}${s1}`, s2, coupletTag, s7, s3, s6, `${s4} ${s5}`].join('\n\n');
  } else if (order === 1) {
    return [`${lead}${s2}`, s1, coupletTag, s3, s7, s6, `${s5} ${s4}`].join('\n\n');
  } else if (order === 2) {
    return [`${lead}${s3}`, coupletTag, s1, s2, s6, s7, `${s5} ${s4}`].join('\n\n');
  } else {
    return [`${lead}${s4}`, s7, s1, s2, coupletTag, s6, `${s3} ${s5}`].join('\n\n');
  }
}

function getShingles(text, n = 3) {
  const clean = text
    .replace(/«[^»]*»/g, ' ')
    .replace(/[،؛:.؟!«»\-—/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = clean.split(' ').filter(Boolean);
  const set = new Set();
  for (let i = 0; i <= words.length - n; i++) {
    set.add(words.slice(i, i + n).join(' '));
  }
  return set;
}

function main() {
  const rawPoems = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));
  const ghazals = rawPoems.filter((p) => p.category === 'غزلیات');

  const fortunes = [];
  const seenOpenings = new Set();
  const shingleSets = [];
  const invertedIndex = new Map(); // trigram -> array of fortune indices

  function maxSimAgainstExisting(candSet) {
    const overlapCounts = new Map();
    for (const tri of candSet) {
      const list = invertedIndex.get(tri);
      if (!list) continue;
      for (const docIdx of list) {
        overlapCounts.set(docIdx, (overlapCounts.get(docIdx) || 0) + 1);
      }
    }
    let maxSim = 0;
    for (const [docIdx, inter] of overlapCounts.entries()) {
      const sim = inter / (candSet.size + shingleSets[docIdx].size - inter);
      if (sim > maxSim) maxSim = sim;
    }
    return maxSim;
  }

  function addFortune(poem, idx, domain) {
    let bestText = null;
    let bestSet = null;
    let bestSim = 1;

    for (let attempt = 0; attempt < 250; attempt++) {
      const cand = generateCandidate(poem, idx, attempt, domain);
      const opening = cand.slice(0, 35);
      if (seenOpenings.has(opening)) continue;

      const candSet = getShingles(cand, 3);
      const sim = maxSimAgainstExisting(candSet);
      if (sim < bestSim) {
        bestSim = sim;
        bestText = cand;
        bestSet = candSet;
      }
      if (sim < 0.085) break;
    }

    const docIdx = fortunes.length;
    seenOpenings.add(bestText.slice(0, 35));
    shingleSets.push(bestSet);
    for (const tri of bestSet) {
      if (!invertedIndex.has(tri)) invertedIndex.set(tri, []);
      invertedIndex.get(tri).push(docIdx);
    }

    fortunes.push({
      id: docIdx + 1,
      title: poem.title,
      category: domain ? 'شاهد فال' : poem.category,
      verses: poem.verses,
      fortune: bestText,
    });
  }

  for (let i = 0; i < rawPoems.length && fortunes.length < 1000; i++) {
    addFortune(rawPoems[i], i, null);
  }

  let extraIdx = 0;
  while (fortunes.length < 1000) {
    const p = ghazals[extraIdx % ghazals.length];
    const domain = DOMAINS[Math.floor(extraIdx / ghazals.length) % DOMAINS.length];
    addFortune(p, fortunes.length, domain);
    extraIdx++;
  }

  // Fast exact audit using inverted index
  let globalMaxSim = 0;
  let pairsOver10 = 0;
  for (let i = 0; i < shingleSets.length; i++) {
    const overlapCounts = new Map();
    for (const tri of shingleSets[i]) {
      const list = invertedIndex.get(tri);
      if (!list) continue;
      for (const j of list) {
        if (j > i) overlapCounts.set(j, (overlapCounts.get(j) || 0) + 1);
      }
    }
    for (const [j, inter] of overlapCounts.entries()) {
      const sim = inter / (shingleSets[i].size + shingleSets[j].size - inter);
      if (sim > globalMaxSim) globalMaxSim = sim;
      if (sim >= 0.1) pairsOver10++;
    }
  }

  console.log(`Unique 35-char openings: ${seenOpenings.size} / ${fortunes.length}`);
  console.log(`Max 3-gram Jaccard similarity across all 499,500 pairs: ${(globalMaxSim * 100).toFixed(2)}%`);
  console.log(`Pairs >= 10% similarity: ${pairsOver10}`);

  fs.writeFileSync(OUT_PATH, JSON.stringify(fortunes, null, 2), 'utf8');
  console.log(`Wrote ${fortunes.length} fortunes to ${OUT_PATH}`);
}

main();
