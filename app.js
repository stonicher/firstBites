/* First Bites: a personal starting-solids tracker. All history stays on this device;
   backups are plain JSON or CSV files the user saves to Files or iCloud Drive. */
{
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const localStamp = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const todayStr = () => localStamp().slice(0, 10);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fmtDay = s => { const [y,m,d] = s.slice(0,10).split('-').map(Number); return new Date(y, m-1, d).toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'}); };
const fmtTime = s => s.length > 10 ? new Date(s).toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'}) : '';
const daysSince = s => s ? Math.floor((Date.now() - new Date(s).getTime()) / 864e5) : null;

const ALLERGENS = [['milk','Milk'],['egg','Egg'],['peanut','Peanut'],['treeNut','Tree nuts'],['wheat','Wheat'],['soy','Soy'],['sesame','Sesame'],['fish','Fish'],['shellfish','Shellfish']];
const ALN = Object.fromEntries(ALLERGENS);
const CAT = {vegetable:['Vegetable','#2f9e5b'], fruit:['Fruit','#e8641c'], protein:['Protein','#b5523b'], grain:['Grain','#b58a12'], dairy:['Dairy','#4a7fc1'], other:['Other','#7d7d7d']};
const STAGES = [['6-8','6 to 8 months'],['9-11','9 to 11 months'],['12+','12 months and up']];
const AMOUNT = [['taste','A taste'],['some','Some'],['lots','Lots']];
const LIKED = [['yes','Liked it'],['unsure','Not sure'],['no','Not keen']];
const REACT = [['none','None'],['possible','Possible'],['yes','Yes']];
const PEANUT = {
  g1: 'Severe eczema and/or egg allergy: talk to your pediatrician before introducing peanut. They may test first, and may suggest starting as early as 4 to 6 months.',
  g2: 'Mild to moderate eczema: peanut can be introduced around 6 months. No evaluation is required, though you can ask your pediatrician.',
  g3: 'No eczema or food allergy: peanut can be introduced at home along with other solids, when it suits your family.'
};

const SAFETY = [
  ['When to start', ['cdc-start','nhs-first'], [
    'Around 6 months. Not before 4 months.',
    'Signs of readiness: sits up alone or with support, controls head and neck, opens mouth for food, swallows food instead of pushing it out, brings things to the mouth, grasps small objects.']],
  ['Textures and prep', ['cdc-start','nhs-first'], [
    'Start smooth, mashed or puréed, then move to thicker, lumpier food as skills grow. Coughing, gagging and spitting up are expected at first.',
    'Cook hard fruits and vegetables until soft enough to mash. Remove skin, bones and fat from meat and fish, and remove seeds, pips and pits.',
    'Finger foods: soft pieces about the size of an adult finger.',
    'Use a variety of iron-fortified cereals (oat, barley, multigrain), not only rice cereal, because of arsenic.']],
  ['Gagging vs choking', ['nhs-first','cdc-choke'], [
    'Gagging is normal: eyes water, the tongue pushes forward, the baby retches but is still making noise.',
    'Always stay with your baby while they eat. Sit them upright in a high chair with a harness. No eating in a car seat or stroller, or while lying down, crawling or walking.',
    'Consider an infant first aid and CPR class. In an emergency, call 911.']],
  ['Choking hazards', ['cdc-choke','aap-choke','nhs-first','nhs-avoid'], [
    'Avoid: whole or chopped nuts and seeds; spoonfuls or chunks of nut butter (spread it thinly); whole grapes, cherry tomatoes, berries, cherries and melon balls; hard raw vegetables and fruit such as raw carrot and apple; whole corn kernels; uncooked dried fruit; popcorn, chips and pretzels; hot dogs, sausages and meat sticks; chunks of meat or cheese, and string cheese; whole beans; hard, sticky or gummy candy, marshmallows and gum; raw jelly cubes.',
    'Cut small round foods such as grapes and cherry tomatoes into quarters. AAP advises pieces no larger than half an inch.',
    'AAP says keep high-risk foods away until about age 4, depending on development. NHS says no whole nuts under 5.']],
  ['Avoid or limit before 12 months', ['cdc-limit','nhs-avoid'], [
    'Honey: none before 12 months (infant botulism), including in cooking or on a pacifier.',
    'Cow’s milk as a drink: not before 12 months. Plain yogurt and pasteurised cheese are fine from about 6 months.',
    'Juice: none before 12 months. Added sugar and sweeteners: none for babies. No sugary drinks or caffeine before 2 years.',
    'Salt: don’t add salt; avoid salty processed foods, stock cubes and gravy.',
    'Unpasteurised milk, cheese, yogurt or juice: avoid. Avoid soft mould-ripened and soft blue cheeses unless cooked.',
    'Eggs: cook until the white and yolk are solid.',
    'High-mercury fish: shark, swordfish, marlin, king mackerel, orange roughy, bigeye tuna, Gulf tilefish. Raw or lightly cooked shellfish: avoid.',
    'Rice drinks as a milk substitute: no (arsenic).']],
  ['Allergens', ['cdc-start','nhs-first','niaid-peanut'], [
    'Introduce allergenic foods (egg, peanut, wheat, fish and others) from about 6 months, one new food at a time and in a small amount, so a reaction is easy to spot. CDC suggests waiting 3 to 5 days between new foods.',
    'Peanut depends on risk group; set it on the Progress tab. Never give whole peanuts, and introduce other solids first.',
    'Ask your pediatrician how often to keep offering an allergen once it’s introduced.',
    'If you think your baby is having a reaction, stop the food and call your pediatrician. Call 911 for trouble breathing, swelling of the face or lips, or if your baby seems very unwell.']]
];

let FOODS = [], SOURCES = {}, FMAP = {};
let S = null;                // app state
let tab = 'foods', filter = 'all', query = '', delArmed = false;
const blank = () => ({format:1, ack:false, child:{name:'', birth:''}, entries:[], flags:{}, peanutGroup:'', lastBackup:'', created:localStamp()});

/* ---------- storage: IndexedDB with a localStorage mirror ---------- */
const DB = 'first-bites', KEY = 'state';
const idb = () => new Promise((res, rej) => { try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
async function load() {
  let v = null;
  try { const db = await idb(); v = await new Promise(r => { const q = db.transaction('kv').objectStore('kv').get(KEY); q.onsuccess = () => r(q.result || null); q.onerror = () => r(null); }); } catch (e) {}
  if (!v) { try { v = JSON.parse(localStorage.getItem(DB) || 'null'); } catch (e) {} }
  return v;
}
async function save() {
  const v = JSON.parse(JSON.stringify(S));
  try { localStorage.setItem(DB, JSON.stringify(v)); } catch (e) {}
  try { const db = await idb(); db.transaction('kv', 'readwrite').objectStore('kv').put(v, KEY); } catch (e) {}
}
async function askPersist() {
  try { if (navigator.storage?.persist) { return (await navigator.storage.persisted()) || (await navigator.storage.persist()); } } catch (e) {}
  return null;
}
const standalone = () => window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/* ---------- derived ---------- */
const stage = () => {
  if (!S.child.birth) return null;
  const [y,m,d] = S.child.birth.split('-').map(Number), now = new Date();
  let mo = (now.getFullYear() - y) * 12 + (now.getMonth() - (m-1)); if (now.getDate() < d) mo--;
  return mo < 9 ? '6-8' : mo < 12 ? '9-11' : '12+';
};
const ageText = () => {
  if (!S.child.birth) return '';
  const [y,m,d] = S.child.birth.split('-').map(Number), now = new Date();
  let mo = (now.getFullYear() - y) * 12 + (now.getMonth() - (m-1)); if (now.getDate() < d) mo--;
  return mo < 0 ? '' : mo < 24 ? `${mo} month${mo === 1 ? '' : 's'} old` : `${Math.floor(mo/12)} years old`;
};
const sorted = () => [...S.entries].sort((a, b) => b.date.localeCompare(a.date));
const tried = () => { const t = {}; for (const e of [...S.entries].sort((a,b) => a.date.localeCompare(b.date))) if (!t[e.foodId]) t[e.foodId] = e.date; return t; };
const allergenStats = () => ALLERGENS.map(([k, label]) => {
  const es = S.entries.filter(e => FMAP[e.foodId]?.allergens.includes(k)).sort((a,b) => a.date.localeCompare(b.date));
  return {k, label, es, first: es[0]?.date, last: es.at(-1)?.date, bad: es.some(e => e.reaction !== 'none')};
});
const babyName = () => S.child.name || 'your baby';

/* ---------- rendering ---------- */
const srcLinks = ids => ids.map(id => SOURCES[id] ? `<a href="${esc(SOURCES[id].url)}" target="_blank" rel="noopener">${esc(SOURCES[id].publisher)}</a>` : '').filter(Boolean).join(' · ');
const tags = f => [
  ...f.allergens.map(a => `<span class="tag t-all">${esc(ALN[a] || a)}</span>`),
  f.chokingRisk === 'high' ? '<span class="tag t-high">Choking risk</span>' : f.chokingRisk === 'caution' ? '<span class="tag t-caution">Choking caution</span>' : '',
  f.avoidUntilMonths ? `<span class="tag t-high">Not before ${f.avoidUntilMonths} months</span>` : ''
].join('');
const dot = f => `<span class="dot" style="background:${CAT[f.category]?.[1] || '#777'}">${esc(f.name.slice(0,1))}</span>`;

function header(title, sub) { $('#top').innerHTML = `<div class="wrap"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`; }

function viewFoods() {
  const t = tried();
  header('Foods', `${FOODS.length} foods · ${Object.keys(t).length} tried`);
  const chips = [['all','All'],['untried','Not tried'],['allergen','Allergens'],['choke','Choking care'],['fav','Favourites'],['totry','To try']];
  return `<input class="search" id="q" type="search" placeholder="Search foods" value="${esc(query)}" autocomplete="off">
  <div class="chips">${chips.map(([k,l]) => `<button class="chip" data-filter="${k}" aria-pressed="${filter === k}">${l}</button>`).join('')}</div>
  <div id="foodlist">${foodList()}</div>`;
}
function foodList() {
  const t = tried(), q = query.trim().toLowerCase();
  const list = FOODS.filter(f => (!q || f.name.toLowerCase().includes(q)) && (
    filter === 'all' || (filter === 'untried' && !t[f.id]) || (filter === 'allergen' && f.allergens.length) ||
    (filter === 'choke' && f.chokingRisk !== 'low') || (filter === 'fav' && S.flags[f.id]?.fav) || (filter === 'totry' && S.flags[f.id]?.toTry)));
  return list.length ? `<div class="list">${list.map(f => `<button class="item" data-food="${esc(f.id)}">${dot(f)}<span class="grow"><b>${esc(f.name)}</b><br>${tags(f) || `<span class="muted">${esc(CAT[f.category]?.[0] || '')}</span>`}</span>${t[f.id] ? '<span class="tick">✓ Tried</span>' : ''}</button>`).join('')}</div>` : '<p class="empty">No foods match.</p>';
}

function entryCard(e) {
  const f = FMAP[e.foodId] || {name: e.foodId, allergens: []};
  const bits = [AMOUNT.find(a => a[0] === e.amount)?.[1], LIKED.find(a => a[0] === e.liked)?.[1]].filter(Boolean).join(' · ');
  return `<button class="item entry ${e.reaction !== 'none' ? 'bad' : ''}" data-entry="${esc(e.id)}">${dot(f)}<span class="grow"><b>${esc(f.name)}</b> <span class="muted">${esc(fmtTime(e.date))}</span><br><span class="muted">${esc(bits)}</span>${e.reaction !== 'none' ? `<br><span class="tag t-high">${e.reaction === 'yes' ? 'Reaction' : 'Possible reaction'}</span> ${esc(e.reactionNotes || '')}` : ''}${e.notes ? `<br><span class="muted">${esc(e.notes)}</span>` : ''}</span></button>`;
}

function backupBanner() {
  if (!S.entries.length) return '';
  const d = daysSince(S.lastBackup);
  if (d !== null && d < 7) return '';
  return `<div class="banner">${d === null ? 'Your log has never been backed up.' : `Last backup was ${d} days ago.`} <a href="#" data-go="more">Save a backup file</a> so her history is safe even if this phone's app data is lost.</div>`;
}

function viewLog() {
  header('Log', S.child.name ? `${S.child.name}${ageText() ? ' · ' + ageText() : ''}` : 'Every taste, in order');
  const es = sorted();
  if (!es.length) return `${demoNote()}<div class="card empty"><h3>Nothing logged yet</h3><p>Tap <b>Log a food</b> after a meal. Note how much, whether ${esc(babyName())} liked it, and any reaction.</p></div>`;
  let out = demoNote() + backupBanner(), day = '';
  const groups = [];
  for (const e of es) { const d = e.date.slice(0,10); if (d !== day) { groups.push([d, []]); day = d; } groups.at(-1)[1].push(e); }
  for (const [d, list] of groups) out += `<div class="day">${d === todayStr() ? 'Today' : esc(fmtDay(d))}</div><div class="list">${list.map(entryCard).join('')}</div>`;
  return out;
}

function ringSvg(n) {
  const R = 62, C = 75, segs = [];
  const t = tried(), cols = Object.keys(t).sort((a,b) => t[a].localeCompare(t[b])).map(id => CAT[FMAP[id]?.category]?.[1] || '#888');
  for (let i = 0; i < 100; i++) {
    const a0 = (i / 100) * 2 * Math.PI - Math.PI/2 + 0.012, a1 = ((i + 1) / 100) * 2 * Math.PI - Math.PI/2 - 0.012;
    const p = a => `${(C + R * Math.cos(a)).toFixed(2)} ${(C + R * Math.sin(a)).toFixed(2)}`;
    segs.push(`<path d="M${p(a0)} A${R} ${R} 0 0 1 ${p(a1)}" style="stroke:${i < cols.length ? cols[i] : 'var(--line)'}" stroke-width="14" fill="none"/>`);
  }
  return `<svg viewBox="0 0 150 150" role="img" aria-label="${n} of 100 foods tried">${segs.join('')}</svg>`;
}

function viewProgress() {
  const n = Object.keys(tried()).length, st = allergenStats(), favs = FOODS.filter(f => S.flags[f.id]?.fav), totry = FOODS.filter(f => S.flags[f.id]?.toTry);
  header('Progress', S.child.name ? `${S.child.name}'s first foods` : 'Toward 100 first foods');
  return `${demoNote()}<div class="card ring">${ringSvg(n)}<div><div class="big">${n}<span class="muted" style="font-size:20px"> / 100</span></div><p class="muted">different foods tried. Each slice is one food, coloured by type.</p></div></div>
  <h2>Allergens</h2>
  <div class="list">${st.map(a => `<div class="al"><span><b>${esc(a.label)}</b><br><span class="muted">${a.first ? `First ${esc(fmtDay(a.first))} · last ${esc(fmtDay(a.last))}` : 'Not introduced yet'}</span>${a.bad ? '<br><span class="tag t-high">Reaction logged</span>' : ''}</span><span class="muted" style="white-space:nowrap">${a.es.length} time${a.es.length === 1 ? '' : 's'}</span>
    <span class="bar">${Array.from({length: 8}, (_, i) => { const e = a.es[i]; return `<i class="${e ? (e.reaction !== 'none' ? 'bad' : 'on') : ''}"></i>`; }).join('')}</span></div>`).join('')}</div>
  <div class="card" style="margin-top:12px"><label for="peanut" style="margin-top:0">Peanut risk group (NIH 2017)</label>
    <select id="peanut"><option value="">Choose one</option><option value="g1" ${S.peanutGroup === 'g1' ? 'selected' : ''}>Severe eczema and/or egg allergy</option><option value="g2" ${S.peanutGroup === 'g2' ? 'selected' : ''}>Mild to moderate eczema</option><option value="g3" ${S.peanutGroup === 'g3' ? 'selected' : ''}>No eczema or food allergy</option></select>
    ${S.peanutGroup ? `<p class="${S.peanutGroup === 'g1' ? 'banner bad' : ''}" style="margin:10px 0 0">${esc(PEANUT[S.peanutGroup])}</p>` : ''}
    <p class="src">Source: ${srcLinks(['niaid-peanut'])}</p></div>
  <h2>Favourites</h2>${favs.length ? `<div class="list">${favs.map(f => `<button class="item" data-food="${esc(f.id)}">${dot(f)}<span class="grow"><b>${esc(f.name)}</b></span></button>`).join('')}</div>` : '<p class="muted">Tap ♥ on a food to keep it here.</p>'}
  <h2>To try</h2>${totry.length ? `<div class="list">${totry.map(f => `<button class="item" data-food="${esc(f.id)}">${dot(f)}<span class="grow"><b>${esc(f.name)}</b></span></button>`).join('')}</div>` : '<p class="muted">Add foods to try next from any food page.</p>'}`;
}

function viewSafety() {
  header('Safety', 'From CDC, NIH and NHS guidance');
  return `<div class="banner bad">Not medical advice. Check with your pediatrician. In an emergency, call 911.</div>
  ${SAFETY.map(([t, src, pts], i) => `<div class="card"><details ${i < 2 ? 'open' : ''}><summary>${esc(t)}</summary><ul class="tight">${pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul><p class="src">Sources: ${srcLinks(src)}</p></details></div>`).join('')}`;
}

function viewMore() {
  header('Settings & backup', 'Your data stays on this phone');
  const d = daysSince(S.lastBackup);
  return `<div class="card"><h3>Baby</h3>
    <label for="cname">Name (optional)</label><input type="text" id="cname" value="${esc(S.child.name)}" autocomplete="off">
    <label for="cbirth">Birth date (sets the prep tips shown first)</label><input type="date" id="cbirth" value="${esc(S.child.birth)}" max="${todayStr()}"></div>
  <div class="card"><h3>Backup files</h3>
    <p class="muted">${S.entries.length} log entries. ${S.lastBackup ? `Last backup ${d === 0 ? 'today' : d + ' day' + (d === 1 ? '' : 's') + ' ago'}.` : 'No backup yet.'} Save a backup to Files or iCloud Drive every week or so; it's a plain file you can restore from on any phone.</p>
    <div class="btns"><button class="btn" id="bk-json">Save backup (.json)</button><button class="btn alt" id="bk-csv">Export log (.csv)</button></div>
    <div class="btns"><button class="btn alt" id="bk-import">Restore from backup</button></div>
    <input type="file" id="bk-file" accept=".json,application/json" hidden>
    <p class="muted" id="store-state"></p></div>
  <div class="card"><h3>About</h3>
    <p>First Bites is a personal reference built from public health guidance. It is not medical advice. Check with your pediatrician before starting solids and about allergens, especially if your baby has eczema or a known food allergy. In an emergency, call 911.</p>
    <p class="muted">Food entries are marked unreviewed until your pediatrician has looked them over.</p>
    <p class="src">Information from the CDC, which does not endorse this app; the original pages are free at cdc.gov. Guidance from NIAID/NIH. Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener">Open Government Licence v3.0</a>. Choking guidance links to the American Academy of Pediatrics. Not affiliated with any of these organisations or with any other app.</p>
    <p class="src">${Object.values(SOURCES).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.publisher)}: ${esc(s.title)}</a>`).join('<br>')}</p></div>
  <div class="card"><h3>Delete all data</h3><p class="muted">Removes every log entry from this phone. Save a backup first.</p><button class="btn warn block" id="wipe">${delArmed ? 'Tap again to delete everything' : 'Delete all data'}</button></div>`;
}

function demoNote() { return S.demo ? '<div class="banner">Preview with sample entries. On her phone the app starts empty.</div>' : ''; }

const VIEWS = {foods: viewFoods, log: viewLog, progress: viewProgress, safety: viewSafety, more: viewMore};
function render() {
  $('#view').innerHTML = VIEWS[tab]();
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  $('#fab').hidden = !(tab === 'log' || tab === 'foods' || tab === 'progress');
  if (tab === 'more') storeState();
}
async function storeState() {
  const el = $('#store-state'); if (!el) return;
  const p = await askPersist();
  el.textContent = `${standalone() ? 'Running from the Home Screen.' : 'Running in a browser tab: add it to the Home Screen so Safari keeps its data.'} ${p === true ? 'Storage is marked persistent.' : p === false ? 'Storage is not marked persistent yet, so keep backups current.' : ''}`;
}

/* ---------- sheets ---------- */
function openSheet(html) { const d = $('#sheet'); $('#sheet-body').innerHTML = html; if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } } }
function closeSheet() { const d = $('#sheet'); try { d.close(); } catch (e) { d.removeAttribute('open'); } }

function foodSheet(id) {
  const f = FMAP[id]; if (!f) return;
  const now = stage(), t = tried(), fl = S.flags[id] || {}, count = S.entries.filter(e => e.foodId === id).length;
  openSheet(`<div class="sheet-head"><div class="row">${dot(f)}<div><h2 style="margin:0">${esc(f.name)}</h2><span class="muted">${esc(CAT[f.category]?.[0] || '')} · from ${f.avoidUntilMonths || f.minAgeMonths} months</span></div></div><button class="x" data-close aria-label="Close">×</button></div>
    <div>${tags(f)}</div>
    ${t[id] ? `<p class="tick">✓ Tried ${count} time${count === 1 ? '' : 's'}, first on ${esc(fmtDay(t[id]))}</p>` : ''}
    ${f.notes ? `<p>${esc(f.notes)}</p>` : ''}
    <h3 style="margin-top:14px">How to serve it</h3>
    ${STAGES.map(([k, l]) => `<div class="stage ${k === now ? 'now' : ''}"><b>${esc(l)}${k === now ? ' · now' : ''}</b>${esc(f.prep[k] || '')}</div>`).join('')}
    ${f.reviewed ? '' : '<p class="muted">Check with your pediatrician: this entry hasn’t been reviewed yet.</p>'}
    <div class="btns"><button class="btn" data-log="${esc(id)}">Log it</button><button class="btn alt" data-flag="fav" data-id="${esc(id)}">${fl.fav ? '♥ Favourite' : '♡ Favourite'}</button><button class="btn alt" data-flag="toTry" data-id="${esc(id)}">${fl.toTry ? '✓ On to-try list' : '+ To try'}</button></div>
    <p class="src">Sources: ${srcLinks(f.sourceIds)}</p>`);
}

let draft = null;
function entrySheet(e) {
  draft = e ? {...e} : {id: uid(), foodId: '', date: localStamp(), amount: 'taste', liked: 'unsure', reaction: 'none', reactionNotes: '', notes: '', isNew: true};
  const seg = (name, opts, cls = '') => `<div class="seg" data-seg="${name}">${opts.map(([k, l]) => `<button type="button" class="${cls && k !== 'none' ? cls : ''}" data-v="${k}" aria-pressed="${draft[name] === k}">${l}</button>`).join('')}</div>`;
  openSheet(`<form id="entry-form"><div class="sheet-head"><h2 style="margin:0">${draft.isNew ? 'Log a food' : 'Edit entry'}</h2><button type="button" class="x" data-close aria-label="Close">×</button></div>
    <label for="e-food">Food</label><select id="e-food" required><option value="">Choose a food</option>${FOODS.map(f => `<option value="${esc(f.id)}" ${draft.foodId === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select>
    <p class="muted" id="e-warn"></p>
    <label for="e-date">When</label><input type="datetime-local" id="e-date" value="${esc(draft.date)}">
    <label>How much</label>${seg('amount', AMOUNT)}
    <label>Did ${esc(babyName())} like it?</label>${seg('liked', LIKED)}
    <label>Any reaction?</label>${seg('reaction', REACT, 'r')}
    <div id="e-rx" ${draft.reaction === 'none' ? 'hidden' : ''}><label for="e-rxn">What did you notice?</label><textarea id="e-rxn" rows="2">${esc(draft.reactionNotes)}</textarea><p class="muted">If you think it's a reaction, stop the food and call your pediatrician. Call 911 for trouble breathing or swelling of the face or lips.</p></div>
    <label for="e-notes">Notes</label><textarea id="e-notes" rows="2">${esc(draft.notes)}</textarea>
    <div class="btns"><button class="btn" type="submit">Save</button>${draft.isNew ? '' : '<button class="btn warn" type="button" id="e-del">Delete</button>'}</div></form>`);
  warnFood();
}
function warnFood() {
  const f = FMAP[$('#e-food')?.value], w = $('#e-warn'); if (!w) return;
  const msg = [];
  if (f?.avoidUntilMonths) msg.push(`Not before ${f.avoidUntilMonths} months.`);
  if (f?.allergens.length) { const seen = f.allergens.filter(a => S.entries.some(e => e.id !== draft.id && FMAP[e.foodId]?.allergens.includes(a))); const fresh = f.allergens.filter(a => !seen.includes(a)); if (fresh.length) msg.push(`First time for ${fresh.map(a => ALN[a]).join(', ')}: offer a small amount, on its own.`); }
  if (f?.id === 'peanut' && S.peanutGroup === 'g1') msg.push('Peanut risk group 1: talk to your pediatrician first.');
  w.textContent = msg.join(' ');
}

/* ---------- backup files ---------- */
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 3200); }
async function deliver(name, text, type) {
  const blob = new Blob([text], {type});
  try {
    const file = new File([blob], name, {type});
    if (navigator.canShare && navigator.canShare({files: [file]})) { await navigator.share({files: [file], title: name}); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return false; }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return true; } catch (e) { return false; }
}
async function backupJson() {
  const body = {app: 'First Bites', format: 1, exportedAt: localStamp(), state: {...S, demo: undefined}};
  const ok = await deliver(`first-bites-backup-${todayStr()}.json`, JSON.stringify(body, null, 1), 'application/json');
  if (ok) { S.lastBackup = localStamp(); await save(); render(); toast('Backup file ready. Choose Save to Files to keep it.'); }
  else toast('The backup wasn’t saved.');
}
async function exportCsv() {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['date','food','allergens','amount','liked','reaction','reaction_notes','notes'], ...sorted().reverse().map(e => { const f = FMAP[e.foodId] || {name: e.foodId, allergens: []}; return [e.date.replace('T',' '), f.name, f.allergens.map(a => ALN[a]).join('; '), e.amount, e.liked, e.reaction, e.reactionNotes, e.notes]; })];
  const ok = await deliver(`first-bites-log-${todayStr()}.csv`, rows.map(r => r.map(q).join(',')).join('\n'), 'text/csv');
  if (!ok) toast('The export wasn’t saved.');
}
async function importFile(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data?.app !== 'First Bites' || !Array.isArray(data.state?.entries)) throw new Error('not ours');
    const inc = data.state, have = Object.fromEntries(S.entries.map(e => [e.id, e]));
    let added = 0;
    const str = v => typeof v === 'string' ? v.slice(0, 500) : '';
    const pick = (v, opts, d) => opts.some(o => o[0] === v) ? v : d;
    for (const raw of inc.entries) { if (!raw || typeof raw !== 'object') continue;
      const e = {id: str(raw.id), foodId: str(raw.foodId), date: str(raw.date), amount: pick(raw.amount, AMOUNT, 'some'), liked: pick(raw.liked, LIKED, 'unsure'), reaction: pick(raw.reaction, REACT, 'none'), reactionNotes: str(raw.reactionNotes), notes: str(raw.notes), updated: str(raw.updated)};
      if (!e.id || !e.foodId || !/^\d{4}-\d{2}-\d{2}/.test(e.date)) continue; if (!have[e.id]) added++; if (!have[e.id] || (e.updated || '') > (have[e.id].updated || '')) have[e.id] = e; }
    S.entries = Object.values(have);
    for (const [k, v] of Object.entries(inc.flags || {})) if (FMAP[k] && v && typeof v === 'object') S.flags[k] = {fav: !!v.fav, toTry: !!v.toTry, ...(S.flags[k] || {})};
    if (!S.child.name && typeof inc.child?.name === 'string') S.child.name = inc.child.name.slice(0, 60);
    if (!S.child.birth && /^\d{4}-\d{2}-\d{2}$/.test(inc.child?.birth || '')) S.child.birth = inc.child.birth;
    if (!S.peanutGroup && PEANUT[inc.peanutGroup]) S.peanutGroup = inc.peanutGroup;
    S.demo = false; await save(); render(); toast(`Restored. ${added} new entr${added === 1 ? 'y' : 'ies'} added.`);
  } catch (e) { toast('That file isn’t a First Bites backup.'); }
}

/* ---------- events ---------- */
document.addEventListener('click', async ev => {
  const b = ev.target.closest('button,a'); if (!b) return;
  if (b.dataset.tab) { tab = b.dataset.tab; delArmed = false; render(); scrollTo(0, 0); return; }
  if (b.dataset.go) { ev.preventDefault(); tab = b.dataset.go; render(); scrollTo(0, 0); return; }
  if (b.dataset.filter) { filter = b.dataset.filter; render(); return; }
  if (b.dataset.food) return foodSheet(b.dataset.food);
  if (b.dataset.entry) return entrySheet(S.entries.find(e => e.id === b.dataset.entry));
  if (b.hasAttribute('data-close')) return closeSheet();
  if (b.dataset.log) { const id = b.dataset.log; entrySheet(); $('#e-food').value = id; warnFood(); return; }
  if (b.dataset.flag) { const fl = S.flags[b.dataset.id] ||= {}; fl[b.dataset.flag] = !fl[b.dataset.flag]; await save(); foodSheet(b.dataset.id); render(); return; }
  if (b.closest('[data-seg]')) { const name = b.closest('[data-seg]').dataset.seg; draft[name] = b.dataset.v; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); if (name === 'reaction') $('#e-rx').hidden = draft.reaction === 'none'; return; }
  if (b.id === 'e-del') { S.entries = S.entries.filter(e => e.id !== draft.id); await save(); closeSheet(); render(); toast('Entry deleted.'); return; }
  if (b.id === 'fab') return entrySheet();
  if (b.id === 'bk-json') return backupJson();
  if (b.id === 'bk-csv') return exportCsv();
  if (b.id === 'bk-import') return $('#bk-file').click();
  if (b.id === 'wipe') { if (!delArmed) { delArmed = true; render(); return; } const keep = {ack: true}; S = {...blank(), ...keep}; delArmed = false; await save(); render(); toast('All data deleted.'); return; }
  if (b.id === 'ack') { S.ack = true; await save(); $('#gate').hidden = true; askPersist(); return; }
});
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'entry-form') return; ev.preventDefault();
  draft.foodId = $('#e-food').value; if (!draft.foodId) { $('#e-warn').textContent = 'Choose a food first.'; return; }
  draft.date = $('#e-date').value || localStamp(); draft.notes = $('#e-notes').value.trim(); draft.reactionNotes = draft.reaction === 'none' ? '' : $('#e-rxn').value.trim(); draft.updated = localStamp();
  const isNew = draft.isNew; delete draft.isNew;
  S.entries = S.entries.filter(e => e.id !== draft.id).concat(draft); S.demo = false;
  if (S.flags[draft.foodId]?.toTry) S.flags[draft.foodId].toTry = false;
  await save(); closeSheet(); if (tab !== 'progress') tab = 'log'; render(); toast(isNew ? 'Logged.' : 'Saved.');
});
document.addEventListener('input', ev => { if (ev.target.id === 'q') { query = ev.target.value; $('#foodlist').innerHTML = foodList(); } });
document.addEventListener('change', async ev => {
  const id = ev.target.id;
  if (id === 'e-food') warnFood();
  if (id === 'peanut') { S.peanutGroup = ev.target.value; await save(); render(); }
  if (id === 'cname') { S.child.name = ev.target.value.trim(); await save(); }
  if (id === 'cbirth') { S.child.birth = ev.target.value; await save(); }
  if (id === 'bk-file' && ev.target.files[0]) { await importFile(ev.target.files[0]); ev.target.value = ''; }
});
$('#sheet').addEventListener('click', ev => { if (ev.target.id === 'sheet') closeSheet(); });

/* ---------- start ---------- */
function demoState() {
  const st = blank(); st.demo = true; st.ack = true; st.child = {name: '', birth: ''};
  const d = new Date(); const at = (days, h, m) => { const x = new Date(d); x.setDate(x.getDate() - days); x.setHours(h, m, 0, 0); return localStamp(x); };
  const add = (foodId, days, h, amount, liked, reaction = 'none', reactionNotes = '', notes = '') => st.entries.push({id: uid(), foodId, date: at(days, h, 15), amount, liked, reaction, reactionNotes, notes, updated: at(days, h, 15)});
  add('avocado', 13, 11, 'taste', 'unsure'); add('sweet-potato', 12, 17, 'some', 'yes'); add('banana', 11, 8, 'some', 'yes');
  add('broccoli', 10, 17, 'taste', 'no', 'none', '', 'Lots of faces, then a second bite'); add('egg', 8, 9, 'taste', 'yes'); add('oatmeal', 7, 8, 'lots', 'yes');
  add('pear', 6, 11, 'some', 'yes'); add('yogurt', 5, 9, 'some', 'yes'); add('egg', 4, 9, 'some', 'yes'); add('salmon', 3, 17, 'taste', 'unsure');
  add('peanut', 2, 9, 'taste', 'yes'); add('wheat', 1, 17, 'some', 'yes', 'possible', 'A few red spots around the mouth, gone in an hour'); add('lentils', 0, 11, 'some', 'yes');
  st.flags = {'sweet-potato': {fav: true}, banana: {fav: true}, mango: {toTry: true}, tofu: {toTry: true}};
  return st;
}
async function start() {
  try {
    const base = window.FB_BASE || 'data/';
    const [fj, sj] = await Promise.all([fetch(base + 'foods.json').then(r => r.json()), fetch(base + 'sources.json').then(r => r.json())]);
    FOODS = fj.foods.sort((a, b) => a.name.localeCompare(b.name)); FMAP = Object.fromEntries(FOODS.map(f => [f.id, f]));
    SOURCES = Object.fromEntries(sj.sources.map(s => [s.id, s]));
  } catch (e) { $('#view').innerHTML = '<p class="empty">Couldn’t load the food list. Check the connection and reopen the app once; after that it works offline.</p>'; return; }
  S = (await load()) || (window.FB_DEMO ? demoState() : blank());
  S = {...blank(), ...S, child: {...blank().child, ...(S.child || {})}};
  $('#gate').hidden = !!S.ack;
  if (S.ack) askPersist();
  render();
}
start();
}
