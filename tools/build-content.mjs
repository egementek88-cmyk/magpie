// Turns content/*.txt and open datasets into src/data/*.json. Run: npm run content
import fs from 'node:fs'; import crypto from 'node:crypto'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), root = new URL('..', import.meta.url).pathname;
const W = req('world-countries'), cities = req('all-the-cities'), sharp = req('sharp');
const hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const out = [], errors = [], seen = new Set();
function add(q) {
  q.id = hash([q.c, q.t, q.q, q.v || '', JSON.stringify(q.a ?? q.o)].join('|'));
  if (seen.has(q.id)) errors.push('duplicate ' + q.q); seen.add(q.id);
  for (const k in q) if (q[k] === undefined || q[k] === '') delete q[k];
  out.push(q);
}
const wiki = t => /^https?:/.test(t) ? t : 'w:' + t;

/* ---------- hand-written packs ---------- */
for (const f of fs.readdirSync(root + 'content').filter(f => f.endsWith('.txt'))) {
  const c = f.slice(0, -4); let sub = 'General';
  fs.readFileSync(root + 'content/' + f, 'utf8').split('\n').forEach((line, n) => {
    const where = `${f}:${n + 1}`; if (!line.trim() || line[0] === '#') return;
    if (line.startsWith('== ')) { sub = line.slice(3).trim(); return }
    const p = line.split(' | ').map(s => s.trim()); const [t, d] = p[0].split(' ');
    const extra = {}; while (/^[vx]=/.test(p.at(-1))) { const e = p.pop(); extra[e[0]] = e.slice(2) }
    const [, q, body, ex, src, labels] = p; const base = { c, s: sub, d: +d, q, ex, src: src && wiki(src), ...extra };
    const list = s => s.split(';').map(x => x.trim());
    if (!q || !body || !ex || !src) return errors.push(where + ' missing field');
    if (t === 'mc' || t === 'odd') {
      const o = list(body); if (o.length < 2 || new Set(o).size !== o.length) errors.push(where + ' options');
      if (o.length !== 4 && !(o.length === 2 && extra.v)) errors.push(where + ' has ' + o.length + ' options');
      add({ ...base, t: t === 'odd' ? 'odd' : 'mc', o });
    } else if (t === 'tf') add({ ...base, t, a: body === 'T' });
    else if (t === 'ord') { const [l, r] = labels ? list(labels) : []; if (!l || !r) errors.push(where + ' labels'); add({ ...base, t, o: list(body), l: [l, r] }) }
    else if (t === 'pair') { const a = list(body).map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)] }); if (a.length !== 4 || new Set(a.map(x => x[1])).size !== 4 || a.some(x => !x[0] || !x[1])) errors.push(where + ' pairs'); add({ ...base, t, a }) }
    else if (t === 'sl') { const [a, lo, hi, st, u] = list(body); if (+a < +lo || +a > +hi || [a, lo, hi, st].some(x => isNaN(+x))) errors.push(where + ' slider'); add({ ...base, t, a: +a, r: [+lo, +hi, +st], u: u || '' }) }
    else if (t === 'pin') { const [ll, label] = list(body); const [la, lo] = ll.split(',').map(Number); if (isNaN(la) || isNaN(lo)) errors.push(where + ' pin'); add({ ...base, t, a: [la, lo], label }) }
    else if (t === 'sort') { const g = body.split(' / ').map(x => { const i = x.indexOf(': '); return [x.slice(0, i), x.slice(i + 2).split(', ')] }); if (g.length !== 2 || g.some(x => x[1].length !== 3)) errors.push(where + ' sort'); add({ ...base, t, a: g }) }
    else if (t === 'clue') { const k = ex.split(' / '); if (k.length !== 4) errors.push(where + ' clues ' + k.length); add({ ...base, t, o: list(body), k, ex: src, src: wiki(labels) }) }
    else if (t === 'multi') { const o = list(body); add({ ...base, t, o: o.map(x => x.slice(1)), a: o.map(x => x[0] === '+') }) }
    else if (t === 'tap') add({ ...base, t, a: body });
    else errors.push(where + ' type ' + t);
  });
}

/* ---------- geography from open data ---------- */
const rename = { TR: 'Türkiye', CD: 'DR Congo', CG: 'Republic of the Congo' };
const pop = {}; for (const x of cities) pop[x.country] = (pop[x.country] || 0) + x.population;
const C = W.filter(c => c.unMember && c.cca2 !== 'VA').map(c => ({ cc: c.cca2, c3: c.cca3, name: rename[c.cca2] || c.name.common, cap: c.capital.length === 1 ? c.capital[0] : null, reg: c.region, sub: c.subregion === 'Caribbean' ? 'the Caribbean' : c.subregion, borders: c.borders, area: c.area, cur: Object.values(c.currencies || {})[0]?.name, curn: Object.keys(c.currencies || {}).length, ll: c.latlng, pop: pop[c.cca2] || 0 })).sort((a, b) => b.pop - a.pop);
const EU = 'AT BE BG CZ DK FI GR HU IE NL NO PT RO SE CH HR RS SK AU CA CU IL NZ'.split(' ');
C.forEach((c, i) => c.d = i < 45 || EU.includes(c.cc) ? 1 : i < 115 ? 2 : 3);
const by = Object.fromEntries(C.map(c => [c.cc, c])), by3 = Object.fromEntries(C.map(c => [c.c3, c]));
const near = (c, n, bad = () => false) => { const pool = C.filter(x => x !== c && !bad(x)); return [...shuffle(pool.filter(x => x.sub === c.sub)), ...shuffle(pool.filter(x => x.reg === c.reg && x.sub !== c.sub)), ...shuffle(pool)].filter((x, i, a) => a.indexOf(x) === i).slice(0, n + 2).sort(() => rnd() - .5).slice(0, n) };
const the = n => /^(United|Netherlands|Philippines|Bahamas|Maldives|Gambia|Czech|Central|Dominican Rep|Republic|DR|Seychelles|Solomon|Marshall|Comoros)/.test(n) ? 'the ' + n : n;
const G = (o) => add({ c: 'geography', ...o });
for (const c of C) {
  if (c.d < 3 || rnd() < .45) {
    if (rnd() < .33) G({ s: 'Flags', g: 'flagpick', d: c.d, t: 'mc', q: `Which is the flag of ${the(c.name)}?`, o: [c, ...near(c, 3)].map(x => 'flag:' + x.cc), ex: `It belongs to ${the(c.name)}, in ${c.sub}.`, src: wiki('Flag of ' + c.name) });
    else G({ s: 'Flags', g: 'flag', d: c.d, t: 'mc', q: 'Whose flag is this?', v: (c.d === 1 ? 'reveal:' : '') + 'flag:' + c.cc, o: [c, ...near(c, 3)].map(x => x.name), ex: `This is the flag of ${the(c.name)}, in ${c.sub}.`, src: wiki('Flag of ' + c.name) });
  }
}
const noCap = 'ZA BO LK CI BJ SZ MY GQ ID IL NL KI'.split(' '); const capName = { KZ: 'Astana', FM: 'Palikir', MN: 'Ulaanbaatar' };
for (const c of C) if (c.cap && !noCap.includes(c.cc) && c.d < 3 && !c.cap.includes(c.name) && !c.name.includes(c.cap)) {
  const cap = capName[c.cc] || c.cap;
  if (rnd() < .8) G({ s: 'Capitals', g: 'capital', d: c.d, t: 'mc', q: `What is the capital of ${the(c.name)}?`, o: [cap, ...near(c, 3, x => !x.cap || noCap.includes(x.cc)).map(x => capName[x.cc] || x.cap)], ex: `${cap} is the capital of ${the(c.name)}, in ${c.sub}.`, src: wiki(cap) });
  const n = s => s.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase(); const pt = cities.find(x => x.featureCode === 'PPLC' && x.country === c.cc && (n(x.name) === n(cap) || capName[c.cc] || c.cc === 'MM' || c.cc === 'PA'));
  if (pt && rnd() < .6) G({ s: 'Pin the city', g: 'pincap', d: Math.min(3, c.d + 1), t: 'pin', q: `Drop a pin on ${cap}`, a: [+pt.loc.coordinates[1].toFixed(2), +pt.loc.coordinates[0].toFixed(2)], label: `${cap}, ${c.name}`, ex: `${cap} is the capital of ${the(c.name)}.`, src: wiki(cap) });
}
const onMap = C.filter(c => c.area > 25000 && c.d < 3 || c.area > 100000);
for (const c of onMap) {
  if (rnd() < .6) G({ s: 'Find it on the map', g: 'tapmap', d: Math.min(3, c.d + (c.area > 1e6 ? 0 : 1)), t: 'country', q: `Tap ${the(c.name)} on the map`, a: c.cc, ex: c.borders.length ? `It borders ${c.borders.map(b => by3[b]?.name).filter(Boolean).slice(0, 4).join(', ')}${c.borders.length > 4 ? ' and others' : ''}.` : `It has no land borders. It lies in ${c.sub}.`, src: wiki(c.name) });
  else if (rnd() < .6) G({ s: 'Name the country', g: 'hl', d: Math.min(3, c.d + (c.area > 1e6 ? 0 : 1)), t: 'mc', q: 'Which country is highlighted?', v: 'hl:' + c.cc, o: [c, ...near(c, 3)].map(x => x.name), ex: `This is ${the(c.name)}, in ${c.sub}.${c.cap && !noCap.includes(c.cc) ? ` Its capital is ${capName[c.cc] || c.cap}.` : ''}`, src: wiki(c.name) });
}
const shapes = 'IT FR ES GB NO SE FI TR EG IN CL BR AR AU JP MX US CA HR GR IS MG VN TH NZ PT DE HU RO PL UA SO ZA NA CU KR PH IE MM AF LK DK LA NP PE CO IR SA'.split(' ');
for (const cc of shapes) G({ s: 'Silhouettes', g: 'shape', d: by[cc].d === 1 && by[cc].area > 3e5 ? 1 : 2, t: 'mc', q: 'Which country has this outline?', v: 'shape:' + cc, o: [by[cc], ...near(by[cc], 3)].map(x => x.name), ex: `This is ${the(by[cc].name)}, in ${by[cc].sub}.`, src: wiki(by[cc].name) });
for (const c of C.filter(c => c.borders.length >= 2 && c.d < 3)) if (rnd() < .5) {
  const b = shuffle(c.borders.map(x => by3[x]).filter(Boolean)); const non = near(c, 3, x => c.borders.includes(x.c3)); if (!b.length) continue;
  G({ s: 'Borders', g: 'border', d: Math.min(3, c.d + 1), t: 'mc', q: `Which of these countries shares a border with ${the(c.name)}?`, o: [b[0].name, ...non.map(x => x.name)], ex: `Neighbours of ${the(c.name)}: ${b.map(x => x.name).sort().join(', ')}.`, src: wiki(c.name) });
}
for (let i = 0; i < 18; i++) { // ordering by area, with clear gaps
  const pick = []; for (const c of shuffle(C.filter(c => c.d < 3))) if (pick.every(p => Math.max(p.area, c.area) / Math.min(p.area, c.area) > 1.7)) { pick.push(c); if (pick.length === 5) break }
  pick.sort((a, b) => a.area - b.area); G({ s: 'Compare', g: 'area', d: 2, t: 'ord', q: 'Order these countries by area', o: pick.map(c => c.name), l: ['Smallest', 'Largest'], ex: pick.map(c => `${c.name}: ${c.area >= 1e6 ? (c.area / 1e6).toFixed(1) + ' million' : Math.round(c.area).toLocaleString('en')} km²`).join('. ') + '.', src: wiki('List of countries and dependencies by area') });
}
const kinds = {}; for (const cc of 'JP IN HU PL CZ DK NO SE CH TH VN KR CN MX BR TR ZA NG KE ET UA IL MA PE GE RO MN MY ID'.split(' ')) { const c = by[cc]; if (c.curn === 1) kinds[c.cur] = c }
for (const c of Object.values(kinds)) { const w = shuffle(Object.values(kinds).filter(x => x !== c)).slice(0, 3); add({ c: 'economics', s: 'Currencies', g: 'currency', d: 2, t: 'mc', q: `What is the currency of ${the(c.name)}?`, o: [c, ...w].map(x => x.cur[0].toUpperCase() + x.cur.slice(1)), ex: `${the(c.name)[0].toUpperCase() + the(c.name).slice(1)} uses the ${c.cur}.`, src: wiki(c.cur) }) }
const groups = [
  ['Which group do the highlighted countries form?', 'BE NL LU', 'Benelux; The Baltic states; The Visegrád Group; Scandinavia', 'Belgium, the Netherlands and Luxembourg began a customs union in the 1940s.', 'Benelux', 2],
  ['Which group do the highlighted countries form?', 'EE LV LT', 'The Baltic states; Benelux; The Visegrád Group; The Caucasus', 'Estonia, Latvia and Lithuania regained independence in 1990 and 1991.', 'Baltic states', 2],
  ['Which group do the highlighted countries form?', 'HU PL CZ SK', 'The Visegrád Group; The Baltic states; Benelux; The Balkans', 'It is named after a Hungarian castle where three kings met in 1335.', 'Visegrád Group', 2],
  ['Which group do the highlighted countries form?', 'BR RU IN CN ZA', 'The first five BRICS members; The G7; OPEC founders; The Non-Aligned Movement', 'A banker coined BRIC in 2001. South Africa joined in 2010.', 'BRICS', 2],
  ['Which group do the highlighted countries form?', 'US CA GB FR DE IT JP', 'The G7; The BRICS; NATO founders; The Security Council', 'Russia made it the G8 until 2014.', 'G7', 2],
  ['Which mountain range runs through all the highlighted countries?', 'VE CO EC PE BO CL AR', 'The Andes; The Rockies; The Alps; The Himalayas', 'It is the longest mountain range on land, at about 7,000 km.', 'Andes', 1],
  ['Which mountain range runs through all the highlighted countries?', 'FR CH IT AT SI DE LI MC', 'The Alps; The Pyrenees; The Carpathians; The Dinaric Alps', 'The Alps formed as Africa pushed into Europe.', 'Alps', 1],
  ['What do the highlighted countries have in common?', 'BR AO MZ PT GW TL', 'Portuguese is an official language; They were Spanish colonies; They lie on the equator; They are monarchies', 'Most Portuguese speakers live in Brazil.', 'Portuguese-speaking world', 2],
  ['What do the highlighted countries have in common?', 'TR AZ KZ UZ TM KG', 'A Turkic language is official; They use the Cyrillic script; They border the Black Sea; They were all Soviet republics', 'They work together in the Organization of Turkic States.', 'Turkic languages', 2],
  ['What do the highlighted countries have in common?', 'NP CH BT AT MN BO PY LA', 'They are landlocked; They are monarchies; They have no army; They are islands', 'A landlocked country depends on its neighbours for sea trade.', 'Landlocked country', 1],
  ['Which river flows through the highlighted countries?', 'UG SS SD EG', 'The Nile; The Congo; The Niger; The Zambezi', 'The White and Blue Nile meet in Khartoum, Sudan.', 'Nile', 2],
  ['Which sea do all the highlighted countries border?', 'TR BG RO UA RU GE', 'The Black Sea; The Caspian Sea; The Adriatic; The Baltic Sea', 'Below about 200 metres it has no oxygen, so ancient shipwrecks survive.', 'Black Sea', 1],
];
groups.forEach(([q, hl, o, ex, src, d]) => G({ s: 'Read the map', g: 'group', d, t: 'mc', q, v: 'hl:' + hl.split(' ').join('+'), o: o.split('; '), ex, src: wiki(src) }));
const routes = [
  ['magellan', 'Magellan and Elcano; Vasco da Gama; Francis Drake; James Cook', 'Whose expedition followed this route?', 'Five ships left Spain in 1519. One came back in 1522, without Magellan, who died in the Philippines.', 'Magellan expedition', 1],
  ['columbus', 'Christopher Columbus, 1492; Amerigo Vespucci, 1499; John Cabot, 1497; Leif Erikson', 'Whose voyage followed this route?', 'He stopped in the Canary Islands and reached the Bahamas after five weeks at sea.', 'Voyages of Christopher Columbus', 1],
  ['gama', 'Vasco da Gama; Ferdinand Magellan; Marco Polo; Zheng He', 'Whose voyage followed this route?', 'In 1498 he became the first European to reach India by sea.', 'Vasco da Gama', 2],
  ['silk', 'The Silk Road; The Spice Route; The Trans-Siberian Railway; The Amber Road', 'Which trade route is this?', 'It carried silk, paper, religions and disease for over 1,500 years.', 'Silk Road', 1],
  ['transsib', 'The Trans-Siberian Railway; The Silk Road; The Orient Express; The Baikal–Amur Mainline', 'Which journey is this?', 'Moscow to Vladivostok is 9,289 km and takes about a week.', 'Trans-Siberian Railway', 1],
  ['orient', 'The Orient Express; The Trans-Siberian Railway; The Hejaz Railway; The Via Egnatia', 'Which famous train took this route?', 'It ran from Paris to Istanbul from 1883.', 'Orient Express', 2],
  ['titanic', 'RMS Titanic; Lusitania; Bismarck; Mayflower', 'Which ship took this final route?', 'It called at Cherbourg and Queenstown, then sank on 15 April 1912.', 'Titanic', 1],
  ['alexander', 'Alexander the Great; Genghis Khan; Hannibal; Julius Caesar', 'Whose campaign followed this route?', 'From 334 to 323 BC he marched from Macedon to India and died in Babylon.', 'Wars of Alexander the Great', 2],
  ['hannibal', 'Hannibal; Julius Caesar; Alexander the Great; Pyrrhus', 'Whose army took this route in 218 BC?', 'He attacked Rome from the north because Rome controlled the sea.', 'Hannibal', 2],
  ['beagle', 'Charles Darwin on HMS Beagle; James Cook on Endeavour; Alexander von Humboldt; Francis Drake', 'Whose voyage followed this route?', 'The trip lasted from 1831 to 1836. Darwin spent only five weeks in the Galápagos.', 'Second voyage of HMS Beagle', 2],
];
routes.forEach(([id, o, q, ex, src, d]) => add({ c: id === 'transsib' || id === 'orient' ? 'geography' : 'history', s: 'Trace the route', g: 'route', d, t: 'mc', q, v: 'route:' + id, o: o.split('; '), ex, src: wiki(src) }));

/* ---------- elements ---------- */
const EL = 'H Hydrogen,He Helium,Li Lithium,Be Beryllium,B Boron,C Carbon,N Nitrogen,O Oxygen,F Fluorine,Ne Neon,Na Sodium,Mg Magnesium,Al Aluminium,Si Silicon,P Phosphorus,S Sulfur,Cl Chlorine,Ar Argon,K Potassium,Ca Calcium,Sc Scandium,Ti Titanium,V Vanadium,Cr Chromium,Mn Manganese,Fe Iron,Co Cobalt,Ni Nickel,Cu Copper,Zn Zinc,Ga Gallium,Ge Germanium,As Arsenic,Se Selenium,Br Bromine,Kr Krypton,Rb Rubidium,Sr Strontium,Y Yttrium,Zr Zirconium,Nb Niobium,Mo Molybdenum,Tc Technetium,Ru Ruthenium,Rh Rhodium,Pd Palladium,Ag Silver,Cd Cadmium,In Indium,Sn Tin,Sb Antimony,Te Tellurium,I Iodine,Xe Xenon,Cs Caesium,Ba Barium,La Lanthanum,Ce Cerium,Pr Praseodymium,Nd Neodymium,Pm Promethium,Sm Samarium,Eu Europium,Gd Gadolinium,Tb Terbium,Dy Dysprosium,Ho Holmium,Er Erbium,Tm Thulium,Yb Ytterbium,Lu Lutetium,Hf Hafnium,Ta Tantalum,W Tungsten,Re Rhenium,Os Osmium,Ir Iridium,Pt Platinum,Au Gold,Hg Mercury,Tl Thallium,Pb Lead,Bi Bismuth,Po Polonium,At Astatine,Rn Radon,Fr Francium,Ra Radium,Ac Actinium,Th Thorium,Pa Protactinium,U Uranium,Np Neptunium,Pu Plutonium,Am Americium,Cm Curium,Bk Berkelium,Cf Californium,Es Einsteinium,Fm Fermium,Md Mendelevium,No Nobelium,Lr Lawrencium,Rf Rutherfordium,Db Dubnium,Sg Seaborgium,Bh Bohrium,Hs Hassium,Mt Meitnerium,Ds Darmstadtium,Rg Roentgenium,Cn Copernicium,Nh Nihonium,Fl Flerovium,Mc Moscovium,Lv Livermorium,Ts Tennessine,Og Oganesson'.split(',').map(x => x.split(' '));
const elx = { Na: 'From natrium, its Latin name|Salt;Sulfur;Nickel', K: 'From kalium, its Latin name|Phosphorus;Calcium;Krypton', Fe: 'From the Latin ferrum|Fluorine;Francium;Lead', Ag: 'From the Latin argentum, which also named Argentina|Gold;Argon;Aluminium', Pb: 'From the Latin plumbum, which also gave us plumber|Tin;Platinum;Phosphorus', Sn: 'From the Latin stannum|Antimony;Strontium;Zinc', Hg: 'From hydrargyrum, liquid silver|Silver;Hafnium;Holmium', W: 'From wolfram, its German name|Tin;Titanium;Vanadium', Cu: 'From cuprum, metal of Cyprus|Cobalt;Chromium;Curium', Sb: 'From the Latin stibium|Tin;Selenium;Strontium', Si: 'Silicon is the basis of most computer chips|Silver;Sulfur;Tin', Mg: 'Magnesium burns with a bright white flame|Manganese;Mercury;Molybdenum', Mn: 'Manganese is used to harden steel|Magnesium;Mercury;Moscovium', Zn: 'Zinc coats steel to stop rust|Zirconium;Tin;Selenium', Li: 'Lithium is the lightest metal and powers phone batteries|Helium;Lead;Lutetium', He: 'Helium was found in sunlight before it was found on Earth|Hydrogen;Holmium;Mercury' };
for (const [sym, v] of Object.entries(elx)) { const [ex, w] = v.split('|'), i = EL.findIndex(e => e[0] === sym), name = EL[i][1]; add({ c: 'science', s: 'Elements', g: 'element', d: 'Na Fe Ag Cu Si Li He Zn'.split(' ').includes(sym) ? 1 : 2, t: 'mc', q: 'Which element is this?', v: `elem:${sym}:${i + 1}`, o: [name, ...w.split(';')], ex: ex + '.', src: wiki(name) }) }

/* ---------- constellations ---------- */
const lines = req('d3-celestial/data/constellations.lines.json').features, conName = { Ori: ['Orion', 'The three stars in a row are Orion\'s Belt'], UMa: ['Ursa Major', 'Its seven brightest stars form the Plough, or Big Dipper'], Cas: ['Cassiopeia', 'Its W shape sits opposite the Plough'], Cyg: ['Cygnus', 'It is also called the Northern Cross'], Leo: ['Leo', 'The backwards question mark is the lion\'s mane'], Sco: ['Scorpius', 'Its heart is the red supergiant Antares'], Cru: ['Crux', 'The Southern Cross is the smallest constellation and appears on five national flags'], Gem: ['Gemini', 'Castor and Pollux mark the heads of the twins'], Tau: ['Taurus', 'It contains the Pleiades star cluster'], Lyr: ['Lyra', 'Its star Vega was the pole star about 14,000 years ago'], Peg: ['Pegasus', 'Look for the Great Square'], UMi: ['Ursa Minor', 'Polaris sits at the end of its tail'], Boo: ['Boötes', 'It looks like a kite, with Arcturus at the base'], Aql: ['Aquila', 'Altair is one corner of the Summer Triangle'], Sgr: ['Sagittarius', 'Its centre looks like a teapot, and the Milky Way\'s core lies behind it'], CMa: ['Canis Major', 'It holds Sirius, the brightest star in the night sky'], Del: ['Delphinus', 'This small dolphin really looks like one'], CrB: ['Corona Borealis', 'A half circle of stars, it is the Northern Crown'] };
const cons = {}; for (const f of lines) if (conName[f.id]) {
  const all = f.geometry.coordinates.flat(); let x0 = all[0][0]; const un = x => { while (x - x0 > 180) x -= 360; while (x - x0 < -180) x += 360; return x };
  const cx = all.reduce((s, p) => s + un(p[0]), 0) / all.length, cy = all.reduce((s, p) => s + p[1], 0) / all.length, R = Math.PI / 180;
  const pj = ([ra, de]) => { const l = (un(ra) - cx) * R, p = de * R, p0 = cy * R, k = 2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)); return [-k * Math.cos(p) * Math.sin(l), -k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l))] };
  const L = f.geometry.coordinates.map(l => l.map(pj)), P = L.flat(), x = P.map(p => p[0]), y = P.map(p => p[1]), a = Math.min(...x), b = Math.min(...y), s = 80 / Math.max(Math.max(...x) - a, Math.max(...y) - b), ox = (100 - (Math.max(...x) - a) * s) / 2, oy = (100 - (Math.max(...y) - b) * s) / 2;
  cons[f.id] = L.map(l => l.map(p => [+(ox + (p[0] - a) * s).toFixed(1), +(oy + (p[1] - b) * s).toFixed(1)]));
}
const conIds = Object.keys(conName); for (const id of conIds) { if (!cons[id]) { errors.push('constellation ' + id); continue } add({ c: 'space', s: 'Constellations', g: 'constellation', d: 'Ori UMa Cas Leo Sco Cru'.split(' ').includes(id) ? 1 : 3, t: 'mc', q: 'Which constellation is this?', v: 'const:' + id, o: [conName[id][0], ...shuffle(conIds.filter(x => x !== id)).slice(0, 3).map(x => conName[x][0])], ex: conName[id][1] + '.', src: wiki(conName[id][0] + ' (constellation)') }) }

/* ---------- photos (Wikimedia Commons) ---------- */
let h, rows = []; const flush = () => { if (!h) return; const [c, s, q, d, mode] = h; const ans = [...new Set(rows.map(r => r[0]))];
  for (const [a, file, ex] of rows) { const o = mode === 'country' ? [a, ...near(C.find(x => x.name === a) || errors.push('country ' + a), 3).map(x => x.name)] : [a, ...shuffle(ans.filter(x => x !== a)).slice(0, 3)]; add({ c, s, g: 'photo', d: +d, t: 'mc', q, v: (mode === 'zoom' ? 'reveal:' : '') + 'photo:' + file, o, ex, src: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file) }) } rows = [] };
for (const l of fs.readFileSync(root + 'content/photos.psv', 'utf8').split('\n')) { if (!l || l[0] === '#') continue; if (l[0] === '@') { flush(); h = l.slice(1).split('|') } else rows.push(l.split('|')) } flush();

/* ---------- map + flags ---------- */
const topo = JSON.parse(fs.readFileSync(req.resolve('world-atlas/countries-50m.json'))); const n2 = Object.fromEntries(W.map(c => [c.ccn3, c.cca2]));
topo.objects.countries.geometries.forEach(g => { g.id = n2[g.id] || ({ Kosovo: 'XK', Somaliland: 'XS', 'N. Cyprus': 'XN' })[g.properties.name] || 'X?'; delete g.properties }); delete topo.objects.land;
for (const q of out) { const cc = q.t === 'country' ? [q.a] : /^(hl|shape):/.test(q.v || '') ? q.v.split(':')[1].split('+') : []; for (const x of cc) if (!topo.objects.countries.geometries.some(g => g.id === x)) errors.push('not on map ' + x) }
const flags = {}; for (const c of C) { const f = root + `node_modules/flag-icons/flags/4x3/${c.cc.toLowerCase()}.svg`; const svg = fs.readFileSync(f, 'utf8'); flags[c.cc] = svg.length < 5000 ? svg.replace(/\s*\n\s*/g, ' ') : 'data:image/webp;base64,' + (await sharp(f, { density: 110 }).resize(480, 360).webp({ quality: 82 }).toBuffer()).toString('base64') }

/* ---------- checks and output ---------- */
for (const q of out) { if (q.o && new Set(q.o).size !== q.o.length) errors.push('repeated option: ' + q.q + ' ' + q.o); if (![1, 2, 3].includes(q.d)) errors.push('difficulty ' + q.q) }
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
fs.mkdirSync(root + 'src/data', { recursive: true }); const w = (f, d) => fs.writeFileSync(root + 'src/data/' + f, JSON.stringify(d));
w('meta.json', { v: Date.now(), n: out.length }); w('pool.json', out); w('world.json', topo); w('flags.json', flags); w('constellations.json', cons); w('elements.json', EL); w('countries.json', Object.fromEntries(C.map(c => [c.cc, c.name])));
const cnt = k => Object.entries(out.reduce((m, q) => (m[q[k]] = (m[q[k]] || 0) + 1, m), {})).map(([a, b]) => a + ' ' + b).join(', ');
console.log(out.length, 'questions\n' + cnt('c') + '\n' + cnt('t') + '\n' + cnt('d')); for (const f of fs.readdirSync(root + 'src/data')) console.log(f, (fs.statSync(root + 'src/data/' + f).size / 1024 | 0) + 'KB');
