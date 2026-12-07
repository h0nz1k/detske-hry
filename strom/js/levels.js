// Level definitions: small, kind challenges with forgiving checks.
// check(scene) -> { done, total, hint }; a level is finished when done >= total.
import { ORN, colorName } from './catalog.js';
import { inTree, treeTip, treeBase, treeSpan } from './trees.js';
import { lightBulbs, pathPoints } from './render.js';
import { norm, plural } from './util.js';

/* ───────────── scene queries ───────────── */

const orns = s => s.objs.filter(o => o.t === 'o' && ORN[o.k]);
const cat = o => ORN[o.k].cat;
const onTree = (s, o, pad = 45) => inTree(s.tree, o.x, o.y, pad);
const balls = s => orns(s).filter(o => cat(o) === 'ball' && onTree(s, o));
const hung = s => orns(s).filter(o => cat(o) !== 'gift' && onTree(s, o));
const kind = (s, k) => orns(s).filter(o => o.k === k);
const gifts = s => orns(s).filter(o => cat(o) === 'gift' && o.y > treeBase(s.tree) - 110);
const texts = s => s.objs.filter(o => o.t === 't' && norm(o.txt).replace(/[^a-z0-9]/g, '').length >= 3);
const garlands = s => s.objs.filter(o => o.t === 'g');
const bulbs = s => s.objs.filter(o => o.t === 'l').flatMap(lightBulbs).filter(b => inTree(s.tree, b.x, b.y, 50));
const hasTopper = s => {
  const tip = treeTip(s.tree);
  return orns(s).some(o => cat(o) === 'top' && Math.hypot(o.x - tip.x, o.y - (tip.y - 20)) < 100);
};
const distinct = list => new Set(list).size;
const snowDots = s => {
  let n = 0;
  for (const st of s.paint) {
    if (st.k !== 's') continue;
    for (let i = 0; i < st.p.length; i += 3) if (inTree(s.tree, st.p[i], st.p[i + 1], 30)) n++;
  }
  return n;
};

// Which of n horizontal bands of the tree a point falls into (-1 = outside)
function band(s, y, n) {
  const { top, bottom } = treeSpan(s.tree);
  const f = (y - top) / (bottom - top);
  return f < -0.05 || f > 1.08 ? -1 : Math.max(0, Math.min(n - 1, Math.floor(f * n)));
}
function perBand(s, pts, n) {
  const counts = new Array(n).fill(0);
  for (const p of pts) { const b = band(s, p.y, n); if (b >= 0) counts[b]++; }
  return counts;
}

// Number of left/right mirrored pairs (forgiving tolerance)
function mirrorPairs(pts, tol = 80) {
  const right = pts.filter(p => p.x > 512), used = new Set();
  let pairs = 0;
  for (const l of pts.filter(p => p.x < 488)) {
    let best = -1, bd = tol;
    right.forEach((r, i) => {
      if (used.has(i)) return;
      const d = Math.max(Math.abs((1000 - r.x) - l.x), Math.abs(r.y - l.y));
      if (d <= bd) { bd = d; best = i; }
    });
    if (best >= 0) { used.add(best); pairs++; }
  }
  return pairs;
}

// Longest left-to-right run of baubles alternating between two colours
function alternating(s, a, b) {
  const row = balls(s).filter(o => o.c === a || o.c === b).sort((p, q) => p.x - q.x);
  let best = 0, run = 0;
  row.forEach((o, i) => {
    run = i && row[i - 1].c !== o.c ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

// parts: [have, need, hint] -> progress summary with the first unmet hint
function parts(list) {
  let done = 0, total = 0, hint = '';
  for (const [have, need, text] of list) {
    done += Math.min(have, need); total += need;
    if (!hint && have < need) hint = typeof text === 'function' ? text(need - have) : text;
  }
  return { done, total, hint };
}

const nBanek = n => `${n} ${plural(n, 'baňka', 'baňky', 'baněk')}`;

/* ───────────── target pictures ───────────── */

const O = (k, x, y, c) => ({ t: 'o', k, x, y, s: ORN[k].s0, r: 0, ...(c ? { c } : {}) });

function mkPath(t, key, val, pts) {
  const flat = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 24));
    for (let k = 0; k < n; k++) flat.push(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n);
  }
  flat.push(...pts[pts.length - 1]);
  let cx = 0, cy = 0;
  for (let i = 0; i < flat.length; i += 2) { cx += flat[i]; cy += flat[i + 1]; }
  cx = Math.round(cx / (flat.length / 2)); cy = Math.round(cy / (flat.length / 2));
  return { t, [key]: val, x: cx, y: cy, s: 1, r: 0, p: flat.map((v, i) => Math.round(v - (i % 2 ? cy : cx))) };
}
const swag = (y, w, dip) => [[500 - w, y], [500 - w / 2, y + dip * 0.8], [500, y + dip], [500 + w / 2, y + dip * 0.8], [500 + w, y]];

const describe = o => o.t === 'o'
  ? ORN[o.k].name + (ORN[o.k].tint ? ` (barva ${colorName(o.c)})` : '')
  : o.t === 'g' ? 'řetěz' : o.t === 'l' ? 'světýlka' : 'text';

// Greedy forgiving match of the scene against a target; tol = max distance or 0 for "anywhere"
function matchTarget(s, target, tol) {
  const used = new Set();
  let done = 0, hint = '';
  for (const want of target) {
    let best = -1, bd = Infinity;
    s.objs.forEach((o, i) => {
      if (used.has(i) || o.t !== want.t) return;
      if (o.t === 'o' && (o.k !== want.k || (ORN[want.k].tint && o.c !== want.c))) return;
      const d = o.t === 'o' && tol ? Math.hypot(o.x - want.x, o.y - want.y) : 0;
      if (d < bd && (!tol || o.t !== 'o' || d <= tol)) { bd = d; best = i; }
    });
    if (best >= 0) { used.add(best); done++; } else if (!hint) {
      hint = `Ještě chybí: ${describe(want)}.` + (tol && want.t === 'o' ? ' Dej to na stejné místo jako na vzoru.' : '');
    }
  }
  return { done, total: target.length, hint };
}

const T10 = [O('star', 500, 168), O('ball-plain', 440, 400, 'red'), O('ball-plain', 560, 400, 'red'),
  O('ball-plain', 380, 780, 'red'), O('ball-plain', 620, 780, 'red'), O('cane', 420, 590), O('cane', 580, 590)];

const T15 = [O('angel', 500, 190), mkPath('g', 'st', 'gold', swag(560, 190, 70)),
  O('ball-dots', 430, 440, 'blue'), O('ball-dots', 570, 440, 'blue'),
  O('ball-plain', 350, 700, 'gold'), O('ball-plain', 650, 700, 'gold'),
  O('ball-stripe', 420, 900, 'pink'), O('ball-stripe', 580, 900, 'pink'),
  O('gift-sq', 300, 1110, 'red'), O('gift-tall', 700, 1100, 'green')];

const T20 = [O('star', 500, 168), O('ball-plain', 440, 400, 'red'), O('ball-plain', 560, 400, 'red'),
  O('cane', 395, 600), O('bell', 500, 570), O('cane', 605, 600),
  O('ball-stripe', 350, 790, 'gold'), O('ball-zig', 500, 770, 'blue'), O('ball-stripe', 650, 790, 'gold'),
  O('gift-sq', 320, 1110, 'red'), O('gift-wide', 680, 1115, 'blue')];

const T23 = [O('star', 500, 128), mkPath('l', 'pal', 'multi', [[420, 420], [500, 470], [585, 430]]),
  O('ball-plain', 455, 360, 'purple'), O('ball-plain', 545, 360, 'purple'),
  O('ball-dots', 405, 580, 'gold'), O('hamster', 500, 590), O('ball-dots', 595, 580, 'gold'),
  O('flake', 500, 760), O('ball-zig', 380, 800, 'teal'), O('ball-zig', 620, 800, 'teal'),
  O('cone', 360, 985), O('cone', 640, 985),
  O('gift-sq', 290, 1110, 'gold'), O('gift-sq', 710, 1110, 'purple')];

/* ───────────── levels ───────────── */

export const LEVELS = [
  {
    name: 'První baňky', tree: 'smrk', tut: 1,
    task: 'Pověs na stromek 3 baňky.',
    check: s => parts([[balls(s).length, 3, n => `Ještě ${nBanek(n)} – přetáhni je z nabídky na stromek.`]]),
    bonus: ['každá baňka má jinou barvu', s => distinct(balls(s).map(o => o.c)) >= 3],
  },
  {
    name: 'Hvězda na špičku', tree: 'smrk', tut: 2,
    task: 'Dej hvězdu na špičku stromku.',
    check: s => parts([[hasTopper(s) ? 1 : 0, 1, 'Hvězdu najdeš v ozdobách pod názvem Špičky. Polož ji úplně nahoru.']]),
    bonus: ['pověs k tomu i 2 baňky', s => balls(s).length >= 2],
  },
  {
    name: 'První řetěz', tree: 'jedle', tut: 3,
    task: 'Nakresli řetěz přes stromek.',
    check: s => parts([[garlands(s).some(g => pathPoints(g).filter(p => inTree(s.tree, p.x, p.y, 20)).length >= 5) ? 1 : 0, 1,
      'Vyber nástroj Řetěz a táhni prstem přes stromek.']]),
    bonus: ['nakresli dva řetězy', s => garlands(s).length >= 2],
  },
  {
    name: 'Červené baňky', tree: 'smrk',
    task: 'Ozdob stromek 5 červenými baňkami.',
    check: s => parts([[balls(s).filter(o => o.c === 'red').length, 5, n => `Ještě ${nBanek(n)} v červené barvě.`]]),
    bonus: ['přidej hvězdu na špičku', hasTopper],
  },
  {
    name: 'Světýlka', tree: 'stihly',
    task: 'Rozsviť stromek: přidej aspoň 6 světýlek.',
    check: s => parts([[bulbs(s).length, 6, 'Vyber Světla. Táhni prstem přes stromek, nebo ťukej a přidávej světýlka po jednom.']]),
    bonus: ['použij barevná světýlka', s => s.objs.some(o => o.t === 'l' && o.pal === 'multi')],
  },
  {
    name: 'Dárky', tree: 'kvetinac',
    task: 'Polož pod stromek 3 dárky.',
    check: s => parts([[gifts(s).length, 3, n => `Ještě ${n} ${plural(n, 'dárek', 'dárky', 'dárků')}. Najdeš je v ozdobách a patří dolů pod stromek.`]]),
    bonus: ['každý dárek má jinou barvu', s => distinct(gifts(s).map(o => o.c)) >= 3],
  },
  {
    name: 'Vánoční přání', tree: 'jedle',
    task: 'Napiš na obrázek vánoční přání.',
    check: s => parts([[texts(s).length, 1, 'Vyber nástroj Text a napiš třeba: Veselé Vánoce!']]),
    bonus: ['v přání je slovo Vánoce', s => texts(s).some(o => norm(o.txt).includes('vanoc'))],
  },
  {
    name: 'Tři barvy', tree: 'smrk',
    task: 'Pověs 2 zlaté, 2 modré a 2 růžové baňky.',
    check: s => parts(['gold', 'blue', 'pink'].map(col => [balls(s).filter(o => o.c === col).length, 2,
      n => `Ještě ${nBanek(n)} – barva ${colorName(col)}.`])),
    bonus: ['přidej řetěz', s => garlands(s).length >= 1],
  },
  {
    name: 'Sněží!', tree: 'borovice',
    task: 'Zasněž stromek sněhem a pověs na něj 3 vločky.',
    check: s => parts([
      [snowDots(s) >= 40 ? 1 : 0, 1, 'Vyber nástroj Sníh a pořádně stromek zasněž.'],
      [kind(s, 'flake').filter(o => onTree(s, o)).length, 3, n => `Ještě ${n} ${plural(n, 'vločka', 'vločky', 'vloček')}. Najdeš je v ozdobách: Příroda.`],
    ]),
    bonus: ['přidej sněhuláka', s => kind(s, 'snowman').length >= 1],
  },
  {
    name: 'Podle vzoru', tree: 'smrk', target: T10,
    task: 'Ozdob stromek podle obrázku: hvězda, 4 červené baňky a 2 cukrové hůlky.',
    check: s => matchTarget(s, T10, 0),
    bonus: ['přidej pod stromek dárek', s => gifts(s).length >= 1],
  },
  {
    name: 'Jako v zrcadle', tree: 'jedle',
    task: 'Pověs 6 baněk symetricky: vlevo stejně jako vpravo.',
    check: s => parts([[mirrorPairs(balls(s)) * 2, 6, 'Ke každé baňce vlevo pověs jednu stejně vysoko vpravo.']]),
    bonus: ['dej doprostřed nahoru špičku', hasTopper],
  },
  {
    name: 'Řetěz dokola', tree: 'stihly',
    task: 'Pověs řetěz kolem celého stromku – odshora až dolů.',
    check: s => {
      const pts = garlands(s).flatMap(g => pathPoints(g)).filter(p => inTree(s.tree, p.x, p.y, 25));
      return parts([[perBand(s, pts, 4).filter(n => n >= 2).length, 4, 'Řetěz má vést přes celý stromek. Přikresli ho i tam, kde ještě chybí.']]);
    },
    bonus: ['použij dva různé řetězy', s => distinct(garlands(s).map(g => g.st)) >= 2],
  },
  {
    name: 'Zvířátka', tree: 'kvetinac',
    task: 'Zvířátka chtějí na stromek: pověs křečka, ptáčka a sněhuláka.',
    check: s => parts([['hamster', 'křeček'], ['bird', 'ptáček'], ['snowman', 'sněhulák']].map(([k, name]) =>
      [kind(s, k).filter(o => onTree(s, o, 70)).length, 1, `Na stromku ještě chybí ${name}. Najdeš ho v ozdobách: Zvířátka.`])),
    bonus: ['přidej jim mašli', s => kind(s, 'bow').length >= 1],
  },
  {
    name: 'Barevná řada', tree: 'smrk',
    task: 'Pověs zleva doprava 6 baněk a střídej barvy: červená, zlatá, červená, zlatá…',
    check: s => parts([[alternating(s, 'red', 'gold'), 6, 'Zleva doprava střídej červenou a zlatou baňku. Vedle sebe nesmí být dvě stejné.']]),
    bonus: ['prodluž řadu na 8 baněk', s => alternating(s, 'red', 'gold') >= 8],
  },
  {
    name: 'Andělský vzor', tree: 'jedle', target: T15,
    task: 'Ozdob stromek podle obrázku. Nezapomeň na řetěz a dárky!',
    check: s => matchTarget(s, T15, 0),
    bonus: ['napiš k obrázku přání', s => texts(s).length >= 1],
  },
  {
    name: 'Osm ozdob', tree: 'borovice', budget: { o: 8 },
    task: 'Máš jen 8 ozdob. Dej na stromek špičku a aspoň 4 různé druhy ozdob.',
    check: s => parts([
      [hasTopper(s) ? 1 : 0, 1, 'Na špičce ještě něco chybí.'],
      [distinct(hung(s).filter(o => cat(o) !== 'top').map(o => o.k)), 4, n => `Zkus ještě ${n} ${plural(n, 'jiný druh', 'jiné druhy', 'jiných druhů')} ozdob.`],
    ]),
    bonus: ['využij všech 8 ozdob', s => orns(s).length >= 8],
  },
  {
    name: 'Tři patra světel', tree: 'smrk',
    task: 'Dej světýlka do tří pater: nahoru, doprostřed i dolů. V každém patře aspoň 3.',
    check: s => {
      const c = perBand(s, bulbs(s), 3), where = ['nahoře', 'uprostřed', 'dole'];
      return parts(c.map((n, i) => [n, 3, `Přidej světýlka ${where[i]}.`]));
    },
    bonus: ['zhasni v pokoji (žárovka nahoře)', s => !!s.dark],
  },
  {
    name: 'Pro babičku', tree: 'kvetinac',
    task: 'Napiš přání pro babičku. Třeba: Milá babičko, veselé Vánoce!',
    check: s => parts([
      [texts(s).length, 1, 'Vyber nástroj Text a napiš přání.'],
      [texts(s).some(o => norm(o.txt).includes('babi')) ? 1 : 0, 1, 'V přání by mělo být slovo babička nebo babičko.'],
    ]),
    bonus: ['prohni text do oblouku', s => texts(s).some(o => o.arc)],
  },
  {
    name: 'Dárky v řadě', tree: 'stihly',
    task: 'Polož pod stromek zleva doprava: červený, modrý, zelený a zlatý dárek.',
    check: s => {
      const order = ['red', 'blue', 'green', 'gold'], g = gifts(s);
      const first = order.map(col => g.filter(o => o.c === col).sort((a, b) => a.x - b.x)[0]);
      const have = first.filter(Boolean).length;
      const sorted = have === 4 && first.every((o, i) => !i || first[i - 1].x < o.x);
      const miss = order.find((col, i) => !first[i]);
      return parts([
        [have, 4, `Pod stromkem ještě chybí dárek – barva ${colorName(miss || 'red')}.`],
        [sorted ? 1 : 0, 1, 'Seřaď dárky zleva doprava: červený, modrý, zelený, zlatý.'],
      ]);
    },
    bonus: ['posaď k dárkům křečka', s => kind(s, 'hamster').some(o => o.y > treeBase(s.tree) - 110)],
  },
  {
    name: 'Přesný vzor', tree: 'smrk', target: T20,
    task: 'Ozdob stromek přesně podle obrázku. Každá ozdoba má své místo!',
    check: s => matchTarget(s, T20, 150),
    bonus: ['přidej světýlka', s => bulbs(s).length >= 3],
  },
  {
    name: 'Světla v zrcadle', tree: 'jedle',
    task: 'Rozmísti světýlka symetricky: ťukni 4 vlevo a 4 stejně vpravo.',
    check: s => parts([[mirrorPairs(bulbs(s), 85) * 2, 8, 'Ke každému světýlku vlevo ťukni jedno stejně vysoko vpravo.']]),
    bonus: ['zhasni v pokoji (žárovka nahoře)', s => !!s.dark],
  },
  {
    name: 'Málo ozdob', tree: 'borovice', budget: { o: 6, g: 1 },
    task: 'Máš jen 6 ozdob a 1 řetěz. V každém patře stromku (nahoře, uprostřed, dole) mají být 2 ozdoby.',
    check: s => {
      const c = perBand(s, hung(s), 3), where = ['nahoře', 'uprostřed', 'dole'];
      return parts([...c.map((n, i) => [n, 2, `Přidej ozdobu ${where[i]}.`]), [garlands(s).length, 1, 'Ještě nakresli řetěz.']]);
    },
    bonus: ['každá ozdoba je jiného druhu', s => distinct(hung(s).map(o => o.k)) >= 6],
  },
  {
    name: 'Vzor na čas', tree: 'stihly', target: T23, time: 180,
    task: 'Ozdob stromek podle obrázku. Hodiny tikají, ale žádný spěch!',
    check: s => matchTarget(s, T23, 160),
    bonus: ['stihni to, než doběhne čas', null],
  },
  {
    name: 'Stromek snů', tree: 'jedle', time: 240,
    task: 'Velké finále: špička, 8 baněk aspoň ve 3 barvách, řetěz, 6 světýlek, 3 dárky a přání.',
    check: s => parts([
      [hasTopper(s) ? 1 : 0, 1, 'Na špičce ještě něco chybí.'],
      [balls(s).length, 8, n => `Ještě ${nBanek(n)}.`],
      [Math.min(3, distinct(balls(s).map(o => o.c))), 3, 'Použij baňky aspoň ve 3 barvách.'],
      [garlands(s).length, 1, 'Ještě nakresli řetěz.'],
      [bulbs(s).length, 6, 'Přidej víc světýlek.'],
      [gifts(s).length, 3, n => `Pod stromek ještě ${n} ${plural(n, 'dárek', 'dárky', 'dárků')}.`],
      [texts(s).length, 1, 'Nakonec napiš přání.'],
    ]),
    bonus: ['stihni to, než doběhne čas', null],
  },
].map((l, i) => ({ ...l, n: i + 1 }));

export function levelTargetScene(level) {
  return { v: 1, tree: level.tree, bg: 'paper', dark: 0, snow: 0, paint: [], objs: level.target };
}
