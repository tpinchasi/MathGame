// מתחם התנינים: מספרים עד 100, השוואה, לוח המאה ויסודות החיבור והחיסור (כיתה ב')
import { rnd, pick, shuffle, range, h, M } from '../../util.js';
import { inputs, box, choice } from '../../widgets.js';
import { num } from '../../kit.js';
import { barPic } from './add.js';

// ---------- helpers ----------
const ones = n => n % 10, tens = n => Math.floor(n / 10);
const SQ = '<span class="zadd-sq"></span>';
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const sorted = a => [...a].sort((x, y) => x - y);
// different whole numbers between lo and hi
function some(k, lo, hi) {
  const s = new Set();
  while (s.size < k) s.add(rnd(lo, hi));
  return [...s];
}
// one correct option among wrong ones
const oneOf = (right, wrong, opt) => {
  const o = shuffle([right, ...wrong]), i = o.indexOf(right);
  return { widget: choice(o, opt), answer: i, check: v => v === i, tries: 1 };
};

// ---------- a row of neighbouring numbers ----------
// cells: a number is shown, { a } is a box for the number a
function strip(cells) {
  const answer = {};
  const html = `<div class="zcroc-strip" dir="ltr">${cells.map((c, i) => (typeof c === 'number' ? `<b>${c}</b>` : ((answer['s' + i] = c.a), box('s' + i, 3)))).join('')}</div>`;
  return { widget: inputs(html), answer, check: v => Object.keys(answer).every(k => v[k] === answer[k]) };
}
const run = a => M(a.join(', '));

// ---------- the crocodile's mouth ----------
// The sign itself, drawn as jaws: the open side faces the bigger number.
const jaw = s => (s === '=' ? '<svg viewBox="0 0 64 60" class="zcroc-jaw"><path class="lip" d="M10 20H54M10 40H54"/></svg>'
  : `<svg viewBox="0 0 64 60" class="zcroc-jaw"><g${s === '>' ? ' transform="translate(64 0) scale(-1 1)"' : ''}>` +
    '<path class="tooth" d="M24 22l9 8 1-13zM38 15l9 8 1-13zM24 38l9-8 1 13zM38 45l9-8 1 13z"/><path class="lip" d="M56 6L10 30L56 54"/><circle class="eye" cx="30" cy="9" r="6"/><circle cx="31" cy="9" r="2.6"/></g></svg>');
const SIGNS = ['<', '=', '>'], SAY = { '<': 'קטן מ־', '=': 'שווה ל־', '>': 'גדול מ־' };
const signOf = (a, b) => (a < b ? '<' : a > b ? '>' : '=');
const lt = s => s.replace('<', '&lt;').replace('>', '&gt;');
const signs = () => choice(SIGNS.map(s => `<span dir="ltr">${jaw(s)}</span><small>${SAY[s]}</small>`), { cols: 3, cls: 'zcroc-signs' });
const versus = (l, r) => `<div class="zcroc-vs" dir="ltr"><b>${l}</b><span>?</span><b>${r}</b></div>`;
// left and right are the texts, a and b their values
function signRound(l, r, a, b, hints, explain) {
  const s = signOf(a, b), i = SIGNS.indexOf(s);
  return {
    prompt: 'איזה סימן מתאים? הפה של התנין פתוח תמיד לצד של המספר הגדול.', visual: versus(l, r), widget: signs(), answer: i, check: v => v === i, tries: 1,
    hints, explain: `${explain ? `${explain}<br>` : ''}${M(`${l} ${lt(s)} ${r}`)}: ${a === b ? 'שני הצדדים שווים.' : `${a} ${SAY[s]}${b}.`}`,
  };
}
const whyBigger = (a, b) => (a === b ? 'אותן ספרות בדיוק.' : tens(a) !== tens(b) ? `קודם משווים עשרות: ב־${a} יש ${tens(a)} עשרות, וב־${b} יש ${tens(b)}.` : `העשרות שוות, אז משווים אחדות: ${ones(a)} מול ${ones(b)}.`);

// ---------- number tiles put in order ----------
// Tap the tiles one after the other; tapping a placed tile sends it back.
function line(labels, down = false) {
  let placed = [], locked = false;
  const slots = h('div', { class: 'zcroc-slots', dir: 'ltr' }), pool = h('div', { class: 'zcroc-pool', dir: 'ltr' });
  const tile = (i, fn, cls = '') => h('button', { type: 'button', class: `zcroc-tile ${cls}`, onclick: () => !locked && (fn(i), paint()) }, labels[i]);
  const paint = () => {
    slots.replaceChildren(...labels.map((_, k) => (k < placed.length ? tile(placed[k], i => (placed = placed.filter(x => x !== i)), 'in') : h('i', { class: 'zcroc-slot' }))));
    pool.replaceChildren(...labels.map((_, i) => (placed.includes(i) ? h('i', { class: 'zcroc-slot gone' }) : tile(i, x => placed.push(x)))));
  };
  const ends = ['הכי קטן', 'הכי גדול'];
  if (down) ends.reverse();
  const el = h('div', { class: 'zcroc-line' }, h('div', { class: 'zcroc-ends', dir: 'ltr' }, ends.map(t => h('small', {}, t))), slots, pool);
  paint();
  return {
    el,
    value: () => (placed.length === labels.length ? [...placed] : null),
    set(a) {
      placed = [...a];
      paint();
    },
    lock() {
      locked = true;
      el.classList.add('locked');
    },
  };
}
function orderRound(vals, labels, down, hints, explain) {
  const ans = range(vals.length).sort((i, j) => (down ? vals[j] - vals[i] : vals[i] - vals[j]));
  return {
    prompt: `התנינים עומדים בתור. לחצו על ${labels === vals ? 'המספרים' : 'התרגילים'} לפי הסדר, ${down ? 'מהגדול לקטן' : 'מהקטן לגדול'}.`,
    widget: line(labels.map(String), down), answer: ans, check: v => same(v, ans), hints,
    explain: explain || `${run(ans.map(i => vals[i]))}.`,
  };
}

// ---------- the hundred chart ----------
// cell(n) returns { t: text, c: class } for each number of the rows lo..hi
const chartHTML = (cell, rows = [0, 9]) => `<div class="zcroc-chart" dir="ltr">${range(10 * (rows[1] - rows[0] + 1), i => {
  const { t = '', c = '' } = cell(10 * rows[0] + i + 1);
  return `<span class="${c}">${t}</span>`;
}).join('')}</div>`;
// The same chart with cells to tap. label(n): what is written in the cell.
function chartTap({ label, rows = [0, 9], multi = false, start = 0 }) {
  const sel = new Set();
  let locked = false;
  const nums = range(10 * (rows[1] - rows[0] + 1), i => 10 * rows[0] + i + 1);
  const btns = nums.map(n => h('button', {
    type: 'button', class: n === start ? 'start' : null, 'aria-label': label(n) ? String(n) : `שורה ${tens(n - 1) + 1}, טור ${ones(n - 1) + 1}`,
    onclick: () => {
      if (locked) return;
      if (multi && sel.has(n)) sel.delete(n);
      else {
        if (!multi) sel.clear();
        sel.add(n);
      }
      paint();
    },
  }));
  const paint = () => btns.forEach((b, i) => {
    b.classList.toggle('sel', sel.has(nums[i]));
    b.textContent = label(nums[i]) || (locked && sel.has(nums[i]) ? nums[i] : '');
  });
  const el = h('div', { class: 'zcroc-chart tap', dir: 'ltr' }, btns);
  paint();
  return {
    el,
    value: () => (multi ? sorted(sel) : sel.size ? [...sel][0] : null),
    set(a) {
      sel.clear();
      [].concat(a).forEach(n => sel.add(n));
      paint();
    },
    lock() {
      locked = true;
      el.classList.add('locked');
      paint();
    },
  };
}
const STEP = { '→': 1, '←': -1, '↓': 10, '↑': -10 };
const STEP_SAY = { '→': 'ימינה: 1 יותר', '←': 'שמאלה: 1 פחות', '↓': 'למטה: 10 יותר', '↑': 'למעלה: 10 פחות' };
const arrows = path => `<div class="zcroc-arrows" dir="ltr">${path.map(a => `<b>${a}</b>`).join('')}</div>`;
// a walk of k steps that stays inside the chart and never turns straight back
function walk(k) {
  for (;;) {
    const from = rnd(1, 100), path = [], stops = [from];
    for (let i = 0; i < k; i++) {
      const n = stops[i], c = ones(n - 1), ok = Object.keys(STEP).filter(a => n + STEP[a] >= 1 && n + STEP[a] <= 100 && !(a === '→' && c === 9) && !(a === '←' && c === 0) && !(i && STEP[path[i - 1]] === -STEP[a]));
      const a = pick(ok);
      path.push(a);
      stops.push(n + STEP[a]);
    }
    if (new Set(path).size > 1) return { from, path, stops, to: stops[k] };
  }
}
const chainM = stops => M(stops.join(' → '));

// ---------- ten frames ----------
// two frames of ten; colour(i) gives the class of dot i (0–19), or '' for an empty place
const frames = colour => `<div dir="ltr"><svg viewBox="0 0 330 72" class="zcroc-frames">${[0, 1].map(k => range(10, i => {
  const x = 8 + k * 166 + (i % 5) * 30, y = 6 + Math.floor(i / 5) * 30, c = colour(10 * k + i);
  return `<rect x="${x}" y="${y}" width="30" height="30"/>${c ? `<circle cx="${x + 15}" cy="${y + 15}" r="11" class="${c}"/>` : ''}`;
}).join('')).join('')}</svg></div>`;
const addFrames = (a, b, moved) => frames(i => (moved ? (i < a ? 'a' : i < a + b ? 'b' : '') : i < a ? 'a' : i >= 10 && i < 10 + b ? 'b' : ''));
const subFrames = (n, b) => frames(i => (i >= n ? '' : i >= n - b ? 'x' : 'a'));

// =====================================================================
// 1. numbers in a row
// =====================================================================
const next = {
  id: 'zcroc-next', title: 'השכנים של המספר',
  intro: `<p>מספרים <b>עוקבים</b> באים זה אחרי זה בספירה, כמו 7, 8, 9. לכל מספר יש שני שכנים: זה ש<b>לפניו</b> (1 פחות) וזה ש<b>אחריו</b> (1 יותר).</p>
    <div class="ex">השכנים של 40: לפניו 39, ואחריו 41.<div class="zcroc-strip" dir="ltr"><b>39</b><b>40</b><b>41</b></div></div>
    <p>שימו לב כשעוברים לעשרת חדשה: אחרי 59 בא 60.</p>`,
  gen(L) {
    const n = L === 1 ? (Math.random() < 0.4 ? 10 * rnd(1, 4) + pick([-1, 0]) : rnd(2, 48)) : Math.random() < 0.6 ? 10 * rnd(3, 9) + rnd(-1, 1) : rnd(22, 97);
    const t = rnd(0, 2);
    if (L === 1) {
      if (t === 0) {
        return {
          prompt: `מי השכנים של ${n}? כתבו את המספר שלפניו ואת המספר שאחריו.`, ...strip([{ a: n - 1 }, n, { a: n + 1 }]),
          hints: ['לפני: 1 פחות. אחרי: 1 יותר.', `ספרו: ${n - 1}, ${n}, ומה הלאה?`], explain: `${run([n - 1, n, n + 1])}.`,
        };
      }
      if (t === 1) {
        const after = Math.random() < 0.5, ans = after ? n + 1 : n - 1;
        return num({
          prompt: `איזה מספר בא מיד ${after ? 'אחרי' : 'לפני'} ${n}?`, answer: ans,
          hints: [after ? 'אחרי: סופרים עוד 1.' : 'לפני: סופרים 1 אחורה.', after ? `${M(`${n} + 1`)}` : `${M(`${n} − 1`)}`], explain: `${run(after ? [n, ans] : [ans, n])}.`,
        });
      }
      const a = n - 1;
      return {
        prompt: 'תנין אחד התחבא. איזה מספר חסר ביניהם?', ...strip([a, { a: a + 1 }, a + 2]),
        hints: [`ספרו מ־${a} והלאה.`, `זה המספר שאחרי ${a} ולפני ${a + 2}.`], explain: `${run([a, a + 1, a + 2])}.`,
      };
    }
    if (L === 2) {
      if (t === 0) {
        const back = Math.random() < 0.5, s = Math.min(n, 95), row = range(6, i => (back ? s + 3 - i : s - 2 + i)), show = pick([[0, 1], [2, 3], [0, 5]]);
        return {
          prompt: `השלימו את המספרים העוקבים.${back ? ' הפעם סופרים אחורה!' : ''}`, ...strip(row.map((x, i) => (show.includes(i) ? x : { a: x }))),
          hints: [back ? 'בכל צעד יש 1 פחות.' : 'בכל צעד יש 1 יותר.', `${row[show[0]]}, ואחריו ${row[show[0] + 1]}.`], explain: `${run(row)}.`,
        };
      }
      if (t === 1) {
        const k = ones(n) ? n : n + rnd(1, 4), lo = 10 * tens(k);
        return {
          prompt: `בין אילו שתי עשרות שלמות נמצא ${k}?`, ...strip([{ a: lo }, k, { a: lo + 10 }]),
          hints: ['עשרות שלמות הן 10, 20, 30...', `ב־${k} יש ${tens(k)} עשרות.`], explain: `${k} נמצא בין ${lo} ל־${lo + 10}.`,
        };
      }
      return {
        prompt: `כתבו את שני המספרים שלפני ${n} ואת שני המספרים שאחריו.`, ...strip([{ a: n - 2 }, { a: n - 1 }, n, { a: n + 1 }, { a: n + 2 }]),
        hints: [`המספר שצמוד ל־${n} מצד שמאל קטן ממנו ב־1.`, `אחרי ${n} בא ${n + 1}.`], explain: `${run(range(5, i => n - 2 + i))}.`,
      };
    }
    if (t === 0) {
      const a = rnd(4, 32), S = 3 * a + 3;
      return {
        prompt: `שלושה מספרים עוקבים, והסכום שלהם הוא ${S}. מי הם?`, ...strip([{ a }, { a: a + 1 }, { a: a + 2 }]),
        hints: ['נסו שלושה מספרים עוקבים וחברו. יצא קטן מדי? התקדמו.', `המספר האמצעי הוא ${a + 1}.`], explain: `${M(`${a} + ${a + 1} + ${a + 2} = ${S}`)}.`,
      };
    }
    if (t === 1) {
      const a = rnd(12, 80), k = rnd(6, 16);
      return num({
        prompt: `כמה מספרים יש בין ${a} ל־${a + k}? (לא סופרים את ${a} ואת ${a + k} עצמם.)`, answer: k - 1,
        hints: ['נסו קודם מקרה קטן: כמה מספרים יש בין 3 ל־6?', `הראשון הוא ${a + 1}, והאחרון ${a + k - 1}.`],
        explain: `המרחק הוא ${M(`${a + k} − ${a} = ${k}`)}, אבל ${a + k} עצמו לא נספר. לכן ${k - 1}.`,
      });
    }
    const a = rnd(11, 48), S = 2 * a + 1;
    return {
      prompt: `לשני תנינים יש מספרים עוקבים. ביחד הם ${S}. מה המספרים?`, ...strip([{ a }, { a: a + 1 }]),
      hints: [`הורידו 1 מ־${S}, ואז שני המספרים יהיו שווים.`, `חצי מ־${S - 1} הוא ${a}.`], explain: `${M(`${a} + ${a + 1} = ${S}`)}.`,
    };
  },
};

// =====================================================================
// 2. greater than, less than
// =====================================================================
const cmp = {
  id: 'zcroc-cmp', title: 'התנין הרעב',
  intro: `<p>התנין תמיד רעב, ותמיד פותח את הפה לצד של המספר ה<b>גדול</b>.</p>
    <div class="ex zcroc-ex"><span dir="ltr"><b>3</b>${jaw('<')}<b>8</b></span> 3 קטן מ־8<br><span dir="ltr"><b>9</b>${jaw('>')}<b>5</b></span> 9 גדול מ־5</div>
    <p>איך יודעים מי גדול? קודם משווים את ה<b>עשרות</b>. אם הן שוות, משווים את ה<b>אחדות</b>.</p>`,
  gen(L) {
    if (L === 1) {
      if (Math.random() < 0.35) {
        const v = some(4, 5, 60), big = Math.random() < 0.5, i = v.indexOf(big ? Math.max(...v) : Math.min(...v));
        return {
          prompt: `לחצו על המספר ה${big ? 'גדול' : 'קטן'} ביותר.`, widget: choice(v.map(String), { cols: 4, cls: 'nums zcroc-chips' }), answer: i, check: x => x === i, tries: 1,
          hints: ['הסתכלו קודם על ספרת העשרות.'], explain: `מהקטן לגדול: ${run(sorted(v))}.`,
        };
      }
      const a = rnd(3, 60), b = Math.random() < 0.12 ? a : Math.random() < 0.5 ? rnd(3, 60) : 10 * tens(a) + rnd(0, 9);
      return signRound(a, b, a, b, ['מי מהמספרים גדול יותר? לשם התנין פותח את הפה.', whyBigger(a, b)], '');
    }
    const digit = Math.random() < (L === 2 ? 0.3 : 0.6);
    if (!digit && L === 2) {
      let a, b;
      do {
        a = rnd(12, 98);
        b = pick([10 * ones(a) + tens(a), 10 * tens(a) + rnd(0, 9), a, 10 * rnd(1, 9) + ones(a)]);
      } while (b < 10);
      return signRound(a, b, a, b, ['קודם משווים עשרות, ורק אם הן שוות משווים אחדות.', whyBigger(a, b)], '');
    }
    if (!digit) {
      const a = 10 * rnd(2, 7), k = rnd(1, 3), x = rnd(1, 9), y = 10 * k + rnd(0, 9);
      const A = a + x, B = a - 10 * k + y;
      return signRound(`${a} + ${x}`, `${a - 10 * k} + ${y}`, A, B, ['חשבו כל צד לחוד.', `בצד שמאל יוצא ${A}.`], `${M(`${a} + ${x} = ${A}`)}, ${M(`${a - 10 * k} + ${y} = ${B}`)}.`);
    }
    // which digits can hide behind the square?
    for (;;) {
      const inOnes = L === 2 || Math.random() < 0.4, s = pick(['<', '>']), t = rnd(2, 9), o = rnd(0, 9), n = 10 * (inOnes ? t : rnd(2, 9)) + (inOnes ? rnd(1, 8) : rnd(0, 9));
      const ds = range(inOnes ? 10 : 9, i => (inOnes ? i : i + 1)), val = d => (inOnes ? 10 * t + d : 10 * d + o);
      const ans = ds.map((d, i) => (signOf(val(d), n) === s ? i : -1)).filter(i => i >= 0);
      if (ans.length < 1 || ans.length > 7) continue;
      const text = inOnes ? `${t}${SQ}` : `${SQ}${o}`;
      return {
        prompt: `אילו ספרות יכולות להסתתר בריבוע? לחצו על כולן.<div class="zcroc-big">${M(`${text} ${lt(s)} ${n}`)}</div>`,
        widget: choice(ds.map(String), { multi: true, cols: 5, cls: 'nums zcroc-chips' }), answer: ans, check: v => same(v, ans),
        hints: [`המספר עם הריבוע צריך להיות ${s === '<' ? 'קטן' : 'גדול'} מ־${n}.`, `נסו לשים בריבוע ${ds[ans[0]]}: יוצא ${val(ds[ans[0]])}.`, `יש ${ans.length === 1 ? 'רק ספרה אחת מתאימה' : `${ans.length} ספרות מתאימות`}.`],
        explain: `${M(ans.map(i => ds[i]).join(', '))}. המספרים שמתקבלים: ${run(ans.map(i => val(ds[i])))}. כולם ${s === '<' ? 'קטנים' : 'גדולים'} מ־${n}.`,
      };
    }
  },
};

// =====================================================================
// 3. in order
// =====================================================================
const order = {
  id: 'zcroc-order', title: 'מסדרים בתור',
  intro: `<p>כדי לסדר מספרים מהקטן לגדול, מחפשים בכל פעם את <b>הקטן ביותר</b> שנשאר.</p>
    <div class="ex">38, 83, 35 ← מהקטן לגדול: ${run([35, 38, 83])}.</div>
    <p>כשמסדרים תרגילים, קודם פותרים כל תרגיל, ואז מסדרים לפי התוצאות. טעיתם? לחיצה על כרטיס בתור מחזירה אותו.</p>`,
  gen(L) {
    if (L === 1) {
      const v = some(4, 3, 50);
      return orderRound(v, v, false, ['חפשו קודם את המספר הקטן ביותר.', `הקטן ביותר הוא ${Math.min(...v)}.`]);
    }
    if (L === 2 && Math.random() < 0.6) {
      const a = rnd(1, 8), b = rnd(a + 1, 9), v = shuffle([...new Set([10 * a + b, 10 * b + a, 11 * a, 11 * b, 10 * a + pick(range(9).filter(d => d !== a && d !== b))])]), down = Math.random() < 0.5;
      return orderRound(v, v, down, ['שימו לב לסדר הספרות: 47 ו־74 הם מספרים שונים!', `הראשון בתור: ${down ? Math.max(...v) : Math.min(...v)}.`]);
    }
    if (L === 2) {
      const a = 10 * rnd(2, 8), x = rnd(3, 9), d = rnd(1, 2), y = x + d + rnd(-1, 1), A = a + x, B = a - d + y;
      return signRound(`${a} + ${x}`, `${a - d} + ${y}`, A, B, ['אפשר לחשב כל צד, ואפשר גם להשוות: מה השתנה בין הצדדים?', `בצד שמאל יוצא ${A}.`], `${M(`${a} + ${x} = ${A}`)}, ${M(`${a - d} + ${y} = ${B}`)}.`);
    }
    const v = some(4, 21, 90);
    if (Math.max(...v) - Math.min(...v) > 25) {
      const lo = rnd(21, 70);
      v.splice(0, 4, ...some(4, lo, lo + 14));
    }
    const labels = v.map(n => {
      const k = rnd(3, 9);
      return Math.random() < 0.5 ? `${n - k} + ${k}` : `${n + k} − ${k}`;
    });
    const down = Math.random() < 0.5, eq = v.map((n, i) => [n, `${labels[i]} = ${n}`]).sort((p, q) => (down ? q[0] - p[0] : p[0] - q[0]));
    return orderRound(v, labels, down, ['פתרו כל תרגיל, ורשמו לעצמכם את התוצאה.', `${M(eq[0][1])}, והוא הראשון בתור.`], eq.map(e => M(e[1])).join('<br>'));
  },
};

// =====================================================================
// 4. the hundred chart
// =====================================================================
const hundred = {
  id: 'zcroc-hund', title: 'לוח המאה',
  intro: `<p>ב<b>לוח המאה</b> כתובים כל המספרים מ־1 עד 100, עשרה בכל שורה.</p>
    ${chartHTML(n => ({ t: n, c: n === 24 ? 'hot' : [23, 25, 14, 34].includes(n) ? 'near' : '' }), [0, 3])}
    <p>צעד <b>ימינה</b> הוא 1 יותר, ו<b>שמאלה</b> 1 פחות. צעד <b>למטה</b> הוא 10 יותר, ו<b>למעלה</b> 10 פחות. מתחת ל־24 נמצא 34.</p>`,
  gen(L) {
    if (L === 1) {
      if (Math.random() < 0.5) {
        const lo = rnd(0, 5), rows = [lo, lo + 4], hide = some(6, 10 * lo + 2, 10 * lo + 49), q = pick(hide.filter(n => ones(n) !== 1)) || hide[0];
        return num({
          prompt: 'תנינים התיישבו על לוח המאה! איזה מספר מסתתר במשבצת עם סימן השאלה?', visual: chartHTML(n => (n === q ? { t: '?', c: 'hot' } : hide.includes(n) ? { t: '🐊' } : { t: n }), rows), answer: q,
          hints: ['הסתכלו על השכנים: מה כתוב לידו, ומה כתוב מעליו או מתחתיו?', `הוא נמצא בשורה שמתחילה ב־${10 * tens(q - 1) + 1}.`],
          explain: `זה ${q}: אחרי ${q - 1}${q > 10 * lo + 10 ? `, ומתחת ל־${q - 10}` : ''}.`,
        });
      }
      const n = rnd(12, 99), lo = Math.min(5, Math.max(0, tens(n - 1) - rnd(0, 4)));
      return {
        prompt: `איפה גר המספר ${n}? לחצו על המשבצת שלו בלוח המאה.`,
        widget: chartTap({ rows: [lo, lo + 4], label: x => (x !== n && (ones(x) === 1 || ones(x) === 0 || ones(x) === 5) ? x : '') }), answer: n, check: v => v === n,
        wrongMsg: v => `לחצתם על המשבצת של ${v}.`,
        hints: [`מצאו קודם את השורה: היא מתחילה ב־${10 * tens(n - 1) + 1}.`, `ספרו בשורה הזאת עד ${n}.`], explain: `${n} נמצא בשורה שמתחילה ב־${10 * tens(n - 1) + 1}, במקום ה־${ones(n - 1) + 1} משמאל.`,
      };
    }
    if (L === 2) {
      if (Math.random() < 0.4) {
        let n, a;
        do {
          n = rnd(2, 99);
          a = pick(['→', '←', '↓', '↓', '↑', '↑']);
        } while (n + STEP[a] < 1 || n + STEP[a] > 100 || (a === '→' && ones(n) === 0) || (a === '←' && ones(n) === 1));
        const where = { '→': 'מימין ל', '←': 'משמאל ל', '↓': 'מתחת ל', '↑': 'מעל ' }[a];
        return num({
          prompt: `איזה מספר נמצא בלוח המאה בדיוק ${where}${a === '↑' ? '' : '־'}${n}?`, answer: n + STEP[a],
          hints: ['למטה ולמעלה משתנות העשרות. ימינה ושמאלה משתנות האחדות.', `צעד ${STEP_SAY[a]}.`], explain: `צעד ${STEP_SAY[a]}. ${M(`${n} ${STEP[a] > 0 ? '+' : '−'} ${Math.abs(STEP[a])} = ${n + STEP[a]}`)}.`,
        });
      }
      const w = walk(rnd(3, 4));
      return {
        prompt: `התנין עומד על ${w.from}, וזז לפי החצים. לחצו על המשבצת שבה הוא נעצר.`, visual: arrows(w.path),
        widget: chartTap({ label: n => (n === w.from ? n : ''), start: w.from }), answer: w.to, check: v => v === w.to, wrongMsg: v => `לחצתם על המשבצת של ${v}.`,
        hints: ['עשו צעד אחד בכל פעם, לפי הסדר משמאל לימין.', `אחרי הצעד הראשון התנין על ${w.stops[1]}.`], explain: `${chainM(w.stops)}.`,
      };
    }
    const t = rnd(0, 2);
    if (t === 0) {
      const w = walk(4);
      return num({
        prompt: `התנין זז בלוח המאה לפי החצים, ונעצר על ${w.to}. מאיזה מספר הוא יצא?`, visual: arrows(w.path), answer: w.from,
        hints: ['חזרו מהסוף להתחלה, והפכו כל חץ.', `לפני הצעד האחרון הוא היה על ${w.stops[3]}.`], explain: `מהסוף להתחלה: ${chainM([...w.stops].reverse())}.`,
      });
    }
    if (t === 1) {
      const w = walk(5);
      return num({
        prompt: `בלי להסתכל על הלוח: התנין יוצא מ־${w.from} וזז לפי החצים. איפה הוא נעצר?`, visual: arrows(w.path), answer: w.to,
        hints: ['חץ למטה או למעלה: 10 יותר או פחות. חץ ימינה או שמאלה: 1 יותר או פחות.', `אחרי שני צעדים הוא על ${w.stops[2]}.`], explain: `${chainM(w.stops)}.`,
      });
    }
    let a, b, dr, dc;
    do {
      [a, b] = some(2, 1, 100);
      dr = Math.abs(tens(a - 1) - tens(b - 1));
      dc = Math.abs(ones(a - 1) - ones(b - 1));
    } while (dr < 1 || dc < 1 || dr + dc < 4 || dr + dc > 11);
    return num({
      prompt: `התנין עומד על ${a} בלוח המאה, והדג על ${b}. בכל צעד הוא זז משבצת אחת: ימינה, שמאלה, למעלה או למטה. כמה צעדים לפחות הוא צריך?`, answer: dr + dc,
      visual: chartHTML(n => (n === a ? { t: '🐊', c: 'near' } : n === b ? { t: '🐟', c: 'hot' } : {})),
      hints: ['ספרו לחוד צעדים למעלה או למטה, ולחוד צעדים לצדדים.', `צעדים ${b > a ? 'למטה' : 'למעלה'}: ${dr}.`], explain: `${M(`${dr} + ${dc} = ${dr + dc}`)}: ${dr} ${b > a ? 'למטה' : 'למעלה'} ועוד ${dc} לצד.`,
    });
  },
};

// =====================================================================
// 5. puzzles on the chart
// =====================================================================
// a torn piece of the chart. cells: [row, col], base: the number of cell 0,0; given: indexes that are shown
function piece(cells, base, given) {
  const answer = {}, at = ([r, c]) => base + 10 * r + c, R = Math.max(...cells.map(c => c[0])) + 1, C = Math.max(...cells.map(c => c[1])) + 1;
  const body = range(R * C, k => {
    const i = cells.findIndex(([r, c]) => r === Math.floor(k / C) && c === k % C);
    if (i < 0) return '<i></i>';
    if (given.includes(i)) return `<b>${at(cells[i])}</b>`;
    answer['p' + i] = at(cells[i]);
    return box('p' + i, 3);
  }).join('');
  return {
    widget: inputs(`<div class="zcroc-piece" dir="ltr" style="grid-template-columns:repeat(${C},3.1rem)">${body}</div>`), answer, tries: 3,
    check: v => Object.keys(answer).every(k => v[k] === answer[k]),
    explain: chartHTML(n => (cells.some(c => at(c) === n) ? { t: n, c: 'near' } : { t: n, c: 'dim' }), [tens(base - 1), tens(base - 1) + R - 1]),
  };
}
const RULES = [
  ['כל המספרים הזוגיים', n => n % 2 === 0], ['כל המספרים האי־זוגיים', n => n % 2 === 1], ['קפיצות של 5', n => n % 5 === 0], ['קפיצות של 10', n => n % 10 === 0], ['קפיצות של 3', n => n % 3 === 0],
  ['מספרים ששתי הספרות שלהם שוות', n => n > 10 && n < 100 && tens(n) === ones(n)], ['מספרים שסכום הספרות שלהם 9', n => n < 100 && tens(n) + ones(n) === 9],
  ...[3, 4, 7].map(d => [`מספרים שספרת האחדות שלהם ${d}`, n => ones(n) === d]), ...[4, 6].map(d => [`מספרים שספרת העשרות שלהם ${d}`, n => tens(n) === d]),
];
const torn = {
  id: 'zcroc-piece', title: 'חידות בלוח המאה',
  intro: `<p>החשבונאים קרעו את לוח המאה! גם בחתיכה קטנה אפשר לדעת איזה מספר היה בכל משבצת.</p>
    <div class="ex"><div class="zcroc-piece" dir="ltr" style="grid-template-columns:repeat(3,3.1rem)"><i></i><b>36</b><i></i><b>45</b><b>46</b><b>47</b><i></i><b>56</b><i></i></div>לצדדים: 1 פחות ו־1 יותר. למעלה ולמטה: 10 פחות ו־10 יותר.</div>
    <p>ובלוח השלם מסתתרים גם דפוסים: המספרים הזוגיים, למשל, עומדים כולם בטורים.</p>`,
  gen(L) {
    const pat = Math.random() < 0.4;
    if (L < 3 && pat) {
      const lo = rnd(0, L === 1 ? 9 : 7), rows = [lo, lo + (L === 1 ? 0 : 2)], five = L === 2 && Math.random() < 0.5, d = rnd(0, 9), odd = rnd(0, 1);
      const [text, ok, tip] = L === 1 ? [odd ? 'האי־זוגיים' : 'הזוגיים', n => n % 2 === odd, `הסתכלו על ספרת האחדות: ${odd ? '1, 3, 5, 7, 9' : '0, 2, 4, 6, 8'}.`]
        : five ? ['שמגיעים אליהם בקפיצות של 5 (5, 10, 15...)', n => n % 5 === 0, 'ספרת האחדות שלהם היא 0 או 5.'] : [`שספרת האחדות שלהם היא ${d}`, n => ones(n) === d, 'ספרת האחדות היא הספרה הימנית.'];
      const ans = range(10 * (rows[1] - rows[0] + 1), i => 10 * lo + i + 1).filter(ok);
      return {
        prompt: `צבעו בחלק הזה של לוח המאה את כל המספרים ${text}.`, widget: chartTap({ rows, label: n => n, multi: true }), answer: ans, check: v => same(v, ans),
        hints: [tip, `יש ${ans.length} מספרים כאלה.`], explain: `${run(ans)}.`,
      };
    }
    if (pat) {
      const [right, ...wrong] = shuffle(RULES);
      return {
        prompt: 'לפי איזה חוק צבעו את לוח המאה?', visual: chartHTML(n => ({ t: n, c: right[1](n) ? 'hot' : '' })), ...oneOf(right[0], wrong.slice(0, 3).map(r => r[0]), { cols: 1 }),
        hints: ['קראו בקול כמה מהמספרים הצבועים. מה משותף להם?', 'בדקו כל תשובה: האם כל המספרים שמתאימים לה צבועים, ורק הם?'], explain: `${right[0]}: ${run(range(100, i => i + 1).filter(right[1]).slice(0, 6))}...`,
      };
    }
    let cells, given;
    if (L === 1) {
      cells = [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]];
      given = [2];
    } else if (L === 2) {
      // a connected piece of 6 cells inside 3 rows and 4 columns
      const all = range(12, k => [Math.floor(k / 4), k % 4]);
      cells = [pick(all)];
      while (cells.length < 6) {
        const c = pick(all);
        if (!cells.some(x => same(x, c)) && cells.some(x => Math.abs(x[0] - c[0]) + Math.abs(x[1] - c[1]) === 1)) cells.push(c);
      }
      const r0 = Math.min(...cells.map(c => c[0])), c0 = Math.min(...cells.map(c => c[1]));
      cells = cells.map(([r, c]) => [r - r0, c - c0]);
      given = [rnd(0, 5)];
    } else {
      cells = pick([[[0, 0], [0, 3], [1, 1], [2, 3], [3, 0]], [[0, 2], [1, 0], [2, 3], [3, 1]], [[0, 3], [1, 1], [2, 0], [3, 2]], [[0, 0], [1, 2], [2, 1], [3, 3]]]);
      given = [rnd(0, cells.length - 1)];
    }
    const R = Math.max(...cells.map(c => c[0])), C = Math.max(...cells.map(c => c[1])), base = 10 * rnd(0, 9 - R) + rnd(1, 10 - C), g = cells[given[0]], n = base + 10 * g[0] + g[1];
    return {
      prompt: L === 3 ? 'מהחתיכה הזאת נשארו רק כמה משבצות. מה היה כתוב בהן? המקומות הריקים שומרים על הסדר של לוח המאה.' : 'זאת חתיכה שנקרעה מלוח המאה. השלימו את המספרים.',
      ...piece(cells, base, given),
      hints: ['ימינה: 1 יותר. שמאלה: 1 פחות. למטה: 10 יותר. למעלה: 10 פחות.', `מתחילים מ־${n}. באותו טור, ${g[0] < R ? `שורה אחת למטה: ${n + 10}` : `שורה אחת למעלה: ${n - 10}`}.`],
    };
  },
};

// =====================================================================
// 6. through the ten
// =====================================================================
const eqs = (lines, answer, rest) => ({ widget: inputs(lines.map(l => `<div class="ans-line">${M(l)}</div>`).join('')), answer, check: v => Object.keys(answer).every(k => v[k] === answer[k]), ...rest });
const ten = {
  id: 'zcroc-ten', title: 'שוברים עשרת',
  intro: `<p>קשה לחבר ${M('8 + 5')}? עוצרים בדרך ב־10! ל־8 חסרים 2 עד 10, אז <b>שוברים</b> את ה־5 ל־2 ועוד 3.</p>
    <div class="ex">${M('8 + 5 = 8 + 2 + 3 = 13')}${addFrames(8, 5, true)}</div>
    <p>גם בחיסור עוצרים ב־10: ${M('13 − 5 = 13 − 3 − 2 = 8')}.</p>`,
  gen(L) {
    if (L === 3) {
      const t = rnd(0, 2);
      if (t === 0) {
        const a = 10 * rnd(2, 6) - rnd(1, 3), b = rnd(13, 29), k = 10 - ones(a);
        return eqs([`${a} + ${b} = ${a + k} + ${box('x', 3)}`, `${a} + ${b} = ${box('r', 3)}`], { x: b - k, r: a + b }, {
          prompt: `העבירו מהמספר השני לראשון, עד שהראשון יהיה עשרת שלמה.`, hints: [`כמה חסר ל־${a} עד ${a + k}?`, `מעבירים ${k}. ב־${b} נשארים ${b - k}.`], explain: `${M(`${a} + ${b} = ${a + k} + ${b - k} = ${a + b}`)}.`,
        });
      }
      if (t === 1) {
        const a = 10 * rnd(4, 9) + rnd(1, 5), b = 10 * rnd(1, 2) + rnd(ones(a) + 1, 9), o = ones(a), left = b - 10 * tens(b) - o;
        return eqs([`${a} − ${10 * tens(b)} = ${box('x', 3)}`, `${a - 10 * tens(b)} − ${o} = ${box('y', 3)}`, `${a - 10 * tens(b) - o} − ${left} = ${box('r', 3)}`], { x: a - 10 * tens(b), y: a - 10 * tens(b) - o, r: a - b }, {
          prompt: `מחסרים ${M(`${a} − ${b}`)} בשלבים: קודם עשרות, אחר כך עד עשרת שלמה, ואז את השאר.`, hints: ['פתרו שורה אחרי שורה.', `${M(`${a} − ${10 * tens(b)} = ${a - 10 * tens(b)}`)}.`], explain: `${M(`${a} − ${10 * tens(b)} − ${o} − ${left} = ${a - b}`)}.`,
        });
      }
      const a = rnd(6, 9), b = rnd(11 - a, 9), c = rnd(2, 9), W = a + b, d = rnd(11 - a > 2 ? 11 - a : 2, 9);
      if (Math.random() < 0.5) {
        return num({
          prompt: 'שני הצדדים שווים. מה המספר החסר?', pre: `${a} + ${b} = ${W + c} − `, answer: c,
          hints: [`בצד שמאל: ${M(`${a} + ${b} = ${W}`)}.`, `כמה צריך להוריד מ־${W + c} כדי להגיע ל־${W}?`], explain: `${M(`${a} + ${b} = ${W}`)}, וגם ${M(`${W + c} − ${c} = ${W}`)}.`,
        });
      }
      return num({
        prompt: 'חשבו, ועצרו בדרך בעשרות השלמות.', pre: `${a} + ${b} + ${d} = `, answer: W + d,
        hints: [`${M(`${a} + ${b} = ${W}`)}.`, `עכשיו ${M(`${W} + ${d}`)}. כמה חסר עד 20?`], explain: `${M(`${a} + ${b} = ${W}`)}, ${M(`${W} + ${d} = ${W + d}`)}.`,
      });
    }
    const T = L === 1 ? 0 : 10 * rnd(1, 8);
    if (Math.random() < 0.55) {
      const a = rnd(L === 1 ? 6 : 4, 9), b = rnd(11 - a, 9), A = T + a, k = 10 - a, r = A + b;
      return eqs([`${A} + ${b} = ${A} + ${box('x', 1)} + ${box('y', 1)}`, `= ${box('r', 3)}`], { x: k, y: b - k, r }, {
        prompt: `שברו את ה־${b}: קודם משלימים ${A} ל־${T + 10}, ואז מוסיפים את מה שנשאר.`, visual: L === 1 ? addFrames(a, b) : '',
        hints: [`כמה חסר ל־${A} עד ${T + 10}?`, `חסרים ${k}. מתוך ${b} נשארים ${b - k}.`], explain: `${M(`${A} + ${k} + ${b - k} = ${T + 10} + ${b - k} = ${r}`)}.${L === 1 ? addFrames(a, b, true) : ''}`,
        wrongMsg: v => (v.x + v.y === b && v.r === r ? `התוצאה נכונה, אבל קודם עוצרים ב־${T + 10}.` : ''),
      });
    }
    const o = rnd(1, 8), b = rnd(o + 1, 9), A = T + 10 + o, r = A - b;
    return eqs([`${A} − ${b} = ${A} − ${box('x', 1)} − ${box('y', 1)}`, `= ${box('r', 3)}`], { x: o, y: b - o, r }, {
      prompt: `שברו את ה־${b}: קודם יורדים מ־${A} ל־${T + 10}, ואז מורידים את מה שנשאר.`, visual: L === 1 ? frames(i => (i < A ? 'a' : '')) : '',
      hints: [`כמה מורידים מ־${A} כדי להגיע ל־${T + 10}?`, `מורידים ${o}. מתוך ${b} נשאר להוריד ${b - o}.`], explain: `${M(`${A} − ${o} − ${b - o} = ${T + 10} − ${b - o} = ${r}`)}.${L === 1 ? subFrames(A, b) : ''}`,
      wrongMsg: v => (v.x + v.y === b && v.r === r ? `התוצאה נכונה, אבל קודם עוצרים ב־${T + 10}.` : ''),
    });
  },
};

// =====================================================================
// 7. addition and subtraction families
// =====================================================================
const parts2 = L => {
  for (;;) {
    const p = L === 1 ? rnd(2, 12) : rnd(12, 70), q = L === 1 ? rnd(2, 9) : rnd(8, 60);
    if (p !== q && p + q <= (L === 1 ? 20 : 99) && p + q > (L === 1 ? 5 : 30)) return [p, q, p + q];
  }
};
const family = {
  id: 'zcroc-fam', title: 'משפחות חיבור וחיסור',
  intro: `<p>חיבור וחיסור הם <b>פעולות הפוכות</b>: מה שחיבור מוסיף, חיסור מוריד. שני חלקים והשלם שלהם הם משפחה, ויש לה ארבעה תרגילים.</p>
    <div class="ex">${barPic(12, 7, 5, '')}${M('7 + 5 = 12')} &nbsp; ${M('5 + 7 = 12')}<br>${M('12 − 5 = 7')} &nbsp; ${M('12 − 7 = 5')}</div>
    <p>לכן אפשר לבדוק כל חיסור בעזרת חיבור: ${M('12 − 5 = 7')}, כי ${M('7 + 5 = 12')}.</p>`,
  gen(L) {
    const [p, q, W] = parts2(L), t = rnd(0, 2), all = `${M(`${p} + ${q} = ${W}`)}, ${M(`${q} + ${p} = ${W}`)}<br>${M(`${W} − ${q} = ${p}`)}, ${M(`${W} − ${p} = ${q}`)}`;
    if (L === 1 && t < 2) {
      return eqs([`${p} + ${box('a', 2)} = ${W}`, `${q} + ${box('b', 2)} = ${W}`, `${W} − ${p} = ${box('c', 2)}`, `${W} − ${q} = ${box('d', 2)}`], { a: q, b: p, c: q, d: p }, {
        prompt: 'השלימו את ארבעת התרגילים של המשפחה.', visual: barPic(W, p, q, ''), hints: [`השלם הוא ${W}. החלקים הם ${p} ו־${q}.`, 'כשמורידים מהשלם חלק אחד, נשאר החלק השני.'], explain: all,
      });
    }
    if (L === 1) {
      return {
        prompt: 'איזה תרגיל לא שייך למשפחה?', visual: barPic(W, p, q, ''),
        ...oneOf(M(`${W} + ${Math.min(p, q)} = ${W + Math.min(p, q)}`), [M(`${p} + ${q} = ${W}`), M(`${W} − ${q} = ${p}`), M(`${W} − ${p} = ${q}`)], { cols: 1, cls: 'nums' }),
        hints: [`במשפחה יש רק שלושה מספרים: ${p}, ${q} ו־${W}.`], explain: `התרגילים של המשפחה:<br>${all}`,
      };
    }
    if (L === 2) {
      if (t === 0) {
        const sub = Math.random() < 0.6;
        return num({
          prompt: `ידוע ש־${M(sub ? `${p} + ${q} = ${W}` : `${W} − ${q} = ${p}`)}. בלי לחשב מההתחלה, כמה זה?`, pre: sub ? `${W} − ${p} = ` : `${p} + ${q} = `, answer: sub ? q : W,
          hints: ['אלה אותם שלושה מספרים, מאותה משפחה.', sub ? `השלם הוא ${W}. מורידים את החלק ${p}. איזה חלק נשאר?` : `מחזירים את ה־${q} שהורידו.`], explain: all,
        });
      }
      if (t === 1) {
        return {
          prompt: `התנין פתר: ${M(`${W} − ${q} = ${p}`)}. באיזה תרגיל אפשר לבדוק אותו?`, ...oneOf(M(`${p} + ${q}`), [M(`${W} + ${q}`), M(`${W} + ${p}`), M(`${p} − ${q}`)].slice(0, p > q ? 3 : 2), { cols: 2, cls: 'nums' }),
          hints: ['בודקים חיסור בחיבור: מחזירים את מה שהורידו, וצריך לקבל את מה שהיה בהתחלה.'], explain: `${M(`${p} + ${q} = ${W}`)}. חזרנו ל־${W}, אז התשובה נכונה.`,
        };
      }
      const k = rnd(0, 2), F = [[`${box('a', 3)} − ${q} = ${p}`, W, 'W', `${p} + ${q}`], [`${W} − ${box('a', 3)} = ${p}`, q, 'b', `${W} − ${p}`], [`${box('a', 3)} + ${q} = ${W}`, p, 'a', `${W} − ${q}`]][k];
      return eqs([F[0]], { a: F[1] }, {
        prompt: 'מצאו את המספר החסר. איזה תרגיל מאותה משפחה עוזר?', visual: barPic(W, p, q, F[2]), hints: [k ? 'חסר חלק: מורידים מהשלם את החלק שיודעים.' : 'חסר השלם: מחברים את שני החלקים.', `${M(F[3])}`], explain: `${M(`${F[3]} = ${F[1]}`)}.`,
      });
    }
    if (t === 0) {
      const rows = range(3, () => parts2(3)), bad = rnd(0, 2), off = pick([10, -10, 1, -1]), shown = rows.map(([a, b, w], i) => `${w} − ${b} = ${i === bad ? a + off : a}`), [a, b, w] = rows[bad];
      return {
        prompt: 'אחד התנינים טעה. בדקו כל תרגיל בעזרת חיבור, ולחצו על התרגיל השגוי.', widget: choice(shown.map(M), { cols: 1, cls: 'nums' }), answer: bad, check: v => v === bad, tries: 1,
        hints: [`למשל, את הראשון בודקים כך: ${M(`${shown[0].split(' = ')[1]} + ${rows[0][1]}`)}. האם יוצא ${rows[0][2]}?`], explain: `${M(`${a + off} + ${b} = ${a + off + b}`)}, ולא ${w}. התשובה הנכונה: ${M(`${w} − ${b} = ${a}`)}.`,
      };
    }
    if (t === 1) {
      const d = rnd(1, 9), s = rnd(4, 25), b = s + d;
      return eqs([`${box('x', 2)} + ${box('y', 2)} = ${s + b}`, `${box('x2', 2)} − ${box('y2', 2)} = ${d}`], { x: b, y: s, x2: b, y2: s }, {
        prompt: `אותם שני מספרים מתאימים לשני התרגילים. מצאו אותם. (הגדול ראשון.)`, tries: 3,
        hints: [`נסו שני מספרים שההפרש ביניהם ${d}, ובדקו את הסכום.`, `המספר הקטן הוא ${s}.`], explain: `${M(`${b} + ${s} = ${b + s}`)}, ${M(`${b} − ${s} = ${d}`)}.`,
      });
    }
    const a = rnd(20, 60), x = rnd(8, 35), y = rnd(5, a + x - 5);
    return num({
      prompt: `חשבתי על מספר. הוספתי לו ${x}, ואז הורדתי ${y}, וקיבלתי ${a + x - y}. על איזה מספר חשבתי?`, answer: a, hints: ['חזרו מהסוף להתחלה, ובכל שלב עשו את הפעולה ההפוכה.', `לפני שהורדתי ${y} היה לי ${a + x}.`],
      explain: `${M(`${a + x - y} + ${y} = ${a + x}`)}, ${M(`${a + x} − ${x} = ${a}`)}.`,
    });
  },
};

// =====================================================================
// 8. one-step stories
// =====================================================================
// p + q = W. q: what is asked (W, or the part a = p / b = q), ops: the exercise that solves it
const STORIES = {
  easy: [
    ['W', (p, q) => `באגם שחו ${p} תנינים, ועוד ${q} תנינים הצטרפו אליהם. כמה תנינים שוחים עכשיו באגם?`],
    ['W', (p, q) => `על הגדה נחים ${p} תנינים ירוקים ו־${q} תנינים חומים. כמה תנינים נחים על הגדה?`],
    ['W', (p, q) => `תנין אחד תפס ${p} דגים. תנין שני תפס ${q} דגים יותר ממנו. כמה דגים תפס התנין השני?`],
    ['a', (p, q, W) => `באגם שחו ${W} תנינים. ${q} מהם יצאו לנוח על הגדה. כמה תנינים נשארו באגם?`],
    ['a', (p, q, W) => `בקן יש ${W} ביצים של תנינים. מ־${q} ביצים כבר יצאו תנינים קטנים. כמה ביצים עוד לא נפתחו?`],
    ['a', (p, q, W) => `תנין גדול תפס ${W} דגים, ותנין קטן תפס ${q}. בכמה דגים תפס הגדול יותר מהקטן?`],
    ['a', (p, q, W) => `השומרת צריכה ${W} דגים לארוחה של התנינים, ויש לה ${q}. כמה דגים עוד חסרים לה?`],
    ['a', (p, q, W) => `תנין אחד תפס ${W} דגים. תנין שני תפס ${q} דגים פחות ממנו. כמה דגים תפס התנין השני?`],
  ],
  hard: [
    ['a', (p, q, W) => `תנין גדול תפס ${W} דגים. אלה ${q} דגים יותר ממה שתפס התנין הקטן. כמה דגים תפס התנין הקטן?`],
    ['W', (p, q) => `תנין קטן תפס ${p} דגים. אלה ${q} דגים פחות ממה שתפס התנין הגדול. כמה דגים תפס התנין הגדול?`],
    ['W', (p, q) => `באגם שחו תנינים. ${q} מהם יצאו לגדה, ונשארו באגם ${p}. כמה תנינים היו באגם בהתחלה?`],
    ['a', (p, q, W) => `באגם שחו תנינים. הגיעו עוד ${q}, ועכשיו יש באגם ${W}. כמה תנינים היו שם בהתחלה?`],
    ['a', (p, q, W) => `באגם יש ${W} תנינים ו־${rnd(3, 19)} צבים. ${q} תנינים יצאו לגדה. כמה תנינים נשארו באגם?`],
  ],
};
// choose + or −, then type the result
function opWidget(x, y) {
  let op = null, locked = false;
  const inner = inputs(`<div class="ans-line">${M(`${x} <span class="zcroc-op">?</span> ${y} = ${box('r', 3)}`)}</div>`), slot = inner.el.querySelector('.zcroc-op');
  const btns = ['+', '−'].map(s => h('button', { type: 'button', class: 'opt', onclick: () => choose(s) }, h('b', { dir: 'ltr' }, s), s === '+' ? ' חיבור' : ' חיסור'));
  const choose = s => {
    if (locked) return;
    op = s;
    slot.textContent = s;
    btns.forEach((b, i) => b.classList.toggle('sel', s === '+−'[i]));
  };
  return {
    el: h('div', { class: 'zcroc-story' }, h('div', { class: 'w-choice zcroc-ops' }, btns), inner.el),
    value() {
      const v = inner.value();
      return op && v ? { op, r: v.r } : null;
    },
    set(a) {
      choose(a.op);
      inner.set({ r: a.r });
    },
    key(e) {
      if (e.key === '+' || e.key === '-') {
        choose(e.key === '+' ? '+' : '−');
        e.preventDefault();
        return true;
      }
      return inner.key(e);
    },
    lock() {
      locked = true;
      inner.lock();
    },
  };
}
const story = {
  id: 'zcroc-story', title: 'סיפורי תנינים',
  intro: `<p>קוראים את הסיפור ושואלים: מחפשים את <b>השלם</b> או <b>חלק</b> ממנו?</p>
    <div class="ex">מחפשים את השלם? <b>מחברים</b> את החלקים.<br>מחפשים חלק, או בכמה יותר? <b>מחסרים</b>.</div>
    <p>בוחרים חיבור או חיסור, ואז פותרים. זהירות: המילה "יותר" לא תמיד אומרת לחבר!</p>`,
  gen(L) {
    const [p, q, W] = parts2(L), [ask, text] = pick(L === 3 ? STORIES.hard : STORIES.easy), add = ask === 'W', x = add ? Math.max(p, q) : W, y = add ? Math.min(p, q) : q, r = add ? W : p, op = add ? '+' : '−';
    return {
      prompt: text(p, q, W), widget: opWidget(x, y), answer: { op, r }, check: v => v.op === op && v.r === r,
      wrongMsg: v => (v.op !== op ? 'חשבו שוב: התשובה צריכה להיות גדולה או קטנה מהמספרים שבסיפור?' : 'הפעולה נכונה. בדקו את החשבון.'),
      hints: [add ? 'התשובה היא השלם: היא גדולה משני המספרים.' : `התשובה היא חלק: היא קטנה מ־${W}.`, `${add ? 'מחברים' : 'מחסרים'}: ${M(`${x} ${op} ${y}`)}.`],
      explain: `${M(`${x} ${op} ${y} = ${r}`)}.${barPic(W, p, q, '')}`,
    };
  },
};

// =====================================================================
// 9. boss
// =====================================================================
const codes = {
  1: () => {
    const n = rnd(12, 48);
    return num({
      prompt: `הקוד של המנעול: אני גדול מ־${n - 2} וקטן מ־${n + 2}, ואני מספר ${n % 2 ? 'אי־זוגי' : 'זוגי'}. מי אני?`, answer: n,
      hints: [`המספרים שביניהם: ${n - 1}, ${n}, ${n + 1}.`, `רק אחד מהם ${n % 2 ? 'אי־זוגי' : 'זוגי'}.`], explain: `בין ${n - 2} ל־${n + 2} נמצאים ${run([n - 1, n, n + 1])}, ורק ${n} ${n % 2 ? 'אי־זוגי' : 'זוגי'}.`,
    });
  },
  2: () => {
    const n = rnd(12, 78), k = rnd(3, 9), up = Math.random() < 0.5;
    return num({
      prompt: `הקוד של המנעול: מצאו את המספר שבלוח המאה נמצא מתחת ל־${n}, ו${up ? `הוסיפו לו ${k}` : `הורידו ממנו ${k}`}.`, answer: n + 10 + (up ? k : -k),
      hints: [`מתחת ל־${n} נמצא ${n + 10}.`, M(`${n + 10} ${up ? '+' : '−'} ${k}`)], explain: `${M(`${n} + 10 = ${n + 10}`)}, ${M(`${n + 10} ${up ? '+' : '−'} ${k} = ${n + 10 + (up ? k : -k)}`)}.`,
    });
  },
  3: () => {
    const t = rnd(3, 9), d = rnd(1, t - 1), n = 10 * t + t - d;
    return num({
      prompt: `הקוד של המנעול: אני גדול מ־${10 * t - 1} וקטן מ־${10 * t + 10}. ספרת האחדות שלי קטנה ב־${d} מספרת העשרות. מי אני?`, answer: n,
      hints: [`ספרת העשרות היא ${t}.`, `ספרת האחדות: ${M(`${t} − ${d}`)}.`], explain: `עשרות: ${t}. אחדות: ${M(`${t} − ${d} = ${t - d}`)}. המספר הוא ${n}.`,
    });
  },
};
const boss = {
  id: 'zcroc-boss', title: 'בוס: החשבונאי מלתעות',
  intro: `<p>החשבונאי מלתעות גנב את הדגים של התנינים, ונעל אותם מאחורי חמישה מנעולים. בכל מנעול חידה אחרת מהמתחם: שכנים, השוואה, לוח המאה, שבירת עשרת, משפחות וסיפורים.</p>
    <div class="ex">הקוד: אני גדול מ־46, קטן מ־50, ואני זוגי. מי אני? 48.</div><p>התנינים כבר רעבים. קדימה!</p>`,
  gen(L) {
    if (Math.random() < 0.25) return codes[L]();
    return pick([next, cmp, order, hundred, torn, ten, family, story, story]).gen(L);
  },
};

export default {
  id: 'zcroc', name: 'מתחם התנינים', icon: '🐊', color: '#34d399', boss: 'החשבונאי מלתעות',
  tagline: 'החשבונאים בלבלו את התנינים: מי גדול ממי, מי בא אחרי מי, ואיפה כל אחד גר בלוח המאה. עזרו להם לחזור לסדר.',
  challenges: [next, cmp, order, hundred, torn, ten, family, story, boss],
};
