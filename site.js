/* Révisions NDRC : pages, QCM, cartes, exercices, progression */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const vue = $('#vue'), M = id => SOMMAIRE.find(m => m.id === id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
const texte = h => new DOMParser().parseFromString(h.replace(/<\/(td|th|li|p|h3|summary)>/g, ' $&'), 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
const simple = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").toLowerCase();
const date = (n, o) => new Date(n * 864e5).toLocaleDateString('fr-FR', { timeZone: 'UTC', ...o });
const jourLong = n => date(n, { weekday: 'long', day: 'numeric', month: 'long' });
const maj = t => t[0].toUpperCase() + t.slice(1);
const duree = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');

/* ---------- Sauvegarde ----------
   c: chapitres appris {d: jour, n: rappels faits, l: dernier rappel}   s: meilleur score par chapitre
   k: cartes [niveau, prochain jour]   e: erreurs   x: exercices faits   w: brouillons
   p: pages d'examen faites   off: jours libres   f: tâches cochées {id: jour}   h: jours travaillés   auj: séance du jour
   ecl: matières choisies pour la révision éclair */
const CLE = 'revisions-ndrc';
const auj = () => Plan.num();
const vide = () => ({ v: 1, t: 0, c: {}, s: {}, k: {}, e: {}, x: {}, w: {}, p: {}, off: {}, f: {}, h: {}, auj: null, ecl: null, cfg: Plan.reglages() });
const adopte = o => { const v = vide(); if (o && typeof o === 'object') for (const k in v) if (o[k] != null && typeof o[k] === typeof (v[k] ?? {})) v[k] = o[k];
  const c = v.cfg, d = Plan.reglages(); v.cfg = { min: Math.min(240, Math.max(15, +c.min || d.min)), jours: Array.isArray(c.jours) ? c.jours.map(Number) : d.jours, dates: Object.fromEntries(Object.entries(d.dates).map(([k, x]) => [k, /^\d{4}-\d\d-\d\d$/.test(c.dates?.[k]) ? c.dates[k] : x])), ok: c.ok ? 1 : 0, prio: c.prio && typeof c.prio === 'object' ? Object.fromEntries(Object.entries(c.prio).filter(([k, l]) => /^\d{4}-\d\d$/.test(k) && Array.isArray(l)).map(([k, l]) => [k, l.filter(M)])) : d.prio,
    buts: Object.fromEntries(Object.entries(c.buts ?? {}).filter(([k, x]) => M(k) && /^\d{4}-\d\d-\d\d$/.test(x))) };
  if (!c.prio && !Object.values(v.f).includes(auj())) v.auj = null; return v; };
let S = vide();
try { S = adopte(JSON.parse(localStorage.getItem(CLE))); } catch {}
let nuage = null, minut = 0;
const local = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} };
const sauve = () => { S.t = Math.max(Date.now(), S.t + 1); local(); clearTimeout(minut); minut = setTimeout(() => nuage?.envoyer(), 1200); };
const actif = () => { S.h[auj()] = 1; sauve(); };

const remplacer = o => { o.t = Math.max(o.t, S.t); S = o; sauve(); };

/* ---------- Progression partagée entre appareils ----------
   Deux canaux possibles : la base du lien Claude, ou celle décrite dans sauvegarde.js quand le site est hébergé ailleurs.
   base = version commune aux deux côtés. Si chaque appareil a avancé de son côté, on réunit les deux progressions. */
const reunir = (x, y) => {
  const [n, a] = x.t >= y.t ? [x, y] : [y, x], r = adopte(JSON.parse(JSON.stringify(n))), quand = v => v[1] - DELAIS[v[0]];
  for (const k of ['e', 'x', 'p', 'off', 'w', 'h', 'f']) r[k] = { ...a[k], ...r[k] };
  for (const k in a.f) r.f[k] = Math.max(a.f[k], r.f[k]);
  for (const k in a.s) r.s[k] = Math.max(+a.s[k] || 0, +r.s[k] || 0);
  for (const k in a.c) { const u = a.c[k], v = r.c[k]; r.c[k] = v ? { d: Math.min(u.d, v.d), n: Math.max(u.n, v.n), l: Math.max(u.l, v.l) } : u; }
  for (const k in a.k) { const u = a.k[k], v = r.k[k]; if (!v || quand(u) > quand(v) || (quand(u) === quand(v) && u[0] < v[0])) r.k[k] = u; }
  if ((a.auj?.d ?? 0) > (r.auj?.d ?? 0)) r.auj = a.auj;
  return r;
};
const CLEB = CLE + '-sauvegarde'; let lien2 = {}; try { lien2 = JSON.parse(localStorage.getItem(CLEB)) ?? {}; } catch {}
const noteBase = (b, code = lien2.code) => { lien2 = { b, code }; try { localStorage.setItem(CLEB, JSON.stringify(lien2)); } catch {} };
/* Reçoit la version distante. Rend vrai s'il faut envoyer la nôtre. */
function recevoir(o) {
  if (o && !nuage?.claude && o.t < (lien2.b ?? 0)) noteBase(o.t); const b = lien2.b ?? 0; if (!o) return S.t > 0; if (o.t < b || o.t === b) return S.t !== b; if (o.t === S.t) { noteBase(o.t); return false; }
  const seul = S.t !== b && S.t; o = JSON.parse(JSON.stringify(o));
  if (seul) { const t = Math.max(S.t, o.t) + 1; S = reunir(S, adopte(o)); S.t = t; } else S = adopte(o);
  noteBase(o.t); local();
  if (/^#?(|aujourdhui|planning|matieres|entrainement|m-.*|sauvegarde)$/.test(location.hash) && !vue.contains(document.activeElement)) route(false);
  return !!seul;
}
const etatNuage = e => { if (nuage) { nuage.etat = e; if (e === 'ok') nuage.vu = new Date(); } const z = $('#etat'); if (z) z.textContent = phrase(); };
const phrase = () => !nuage ? 'Progression gardée sur cet appareil seulement' : nuage.etat === 'ok' ? 'Progression sauvegardée sur tous tes appareils' : nuage.etat === 'ko' ? 'Sauvegarde en attente de connexion' : 'Sauvegarde en cours';

const DISTANT = window.SAUVEGARDE?.url && window.SAUVEGARDE?.cle ? { url: SAUVEGARDE.url.trim().replace(/\/+(rest\/v1\/*)?$/, ''), cle: SAUVEGARDE.cle.trim() } : null;
async function appel(nom, corps, vite) {
  const c = new AbortController(), m = setTimeout(() => c.abort(), 12000), t = JSON.stringify(corps);
  try { const x = await fetch(`${DISTANT.url}/rest/v1/rpc/${nom}`, { method: 'POST', headers: { apikey: DISTANT.cle, 'Content-Type': 'application/json' }, body: t, signal: c.signal, keepalive: !!vite && new Blob([t]).size < 6e4 }); if (!x.ok) throw new Error(x.status); return await x.json(); } finally { clearTimeout(m); }
}
/* Canal hébergé : le code personnel ouvre la progression */
function brancherDistant(code) {
  let occupe = false, encore = false;
  const tour = async (lire, vite) => {
    if (occupe) { encore = true; return; } occupe = true;
    try {
      let envoi = lire ? recevoir(await appel('lire_progression', { code })) : S.t !== (lien2.b ?? 0);
      for (let i = 0; envoi && i < 4; i++) { const t = S.t, o = await appel('ecrire_progression', { code, nouveau: S, base: lien2.b ?? 0 }, vite); if (nuage?.code !== code) return; if (o) envoi = recevoir(o); else { noteBase(t, code); envoi = false; } }
      if (nuage?.code === code) etatNuage(envoi ? 'ko' : 'ok');
    } catch { if (nuage?.code === code) etatNuage('ko'); }
    finally { occupe = false; if (encore) { encore = false; tour(false); } }
  };
  nuage = { envoyer: vite => tour(false, vite === true), relire: () => tour(true), etat: '', code };
  return tour(true);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (nuage && S.t !== lien2.b) { clearTimeout(minut); nuage.envoyer(true); } } else nuage?.relire?.(); });
addEventListener('online', () => nuage?.relire?.());

(async () => {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
    const id = db && user && await user.id(); if (!id) return;
    const ref = db.doc(`data/users/${id}/etat`); let pret = false, occupe = false, encore = false, vol = -1;
    const envoyer = async () => {
      if (!pret) return; if (occupe) { encore = true; return; } occupe = true; vol = S.t;
      try { await ref.set(JSON.parse(JSON.stringify(S))); noteBase(Math.max(vol, lien2.b ?? 0)); etatNuage('ok'); } catch { etatNuage('ko'); }
      occupe = false; if (encore) { encore = false; envoyer(); }
    };
    nuage = { envoyer, etat: '', claude: 1 };
    ref.onSnapshot(s => { if (s.metadata?.fromCache) return; const o = s.exists ? s.data() : null; pret = true; if (o && o.t === vol) return; if (recevoir(o)) envoyer(); else etatNuage('ok'); }, () => etatNuage('ko'));
  } catch {}
})();

/* ---------- Contenu : chaque matière est chargée quand on en a besoin ---------- */
const attente = {};
const charge = id => attente[id] ??= new Promise((ok, ko) => {
  if (window.DONNEES?.[id]) return ok(DONNEES[id]);
  const s = document.createElement('script'); s.src = `donnees/${id}.js`; s.onload = () => ok(DONNEES[id]); s.onerror = () => { delete attente[id]; ko(new Error(id)); }; document.body.append(s);
});
const questions = (m, d, ids) => d.ch.filter(c => !ids || ids.includes(c.id)).flatMap(c => c.q.map((q, i) => ({ ...q, id: `${m}-${c.id}-${i}`, m, ch: c.id })));
const cartesDe = (m, l) => l.flatMap(c => (c.k ?? []).map((k, i) => ({ id: `${m}-${c.id}-${i}`, m, k })));
const mat = id => `data-m="${id}"`;
const appris = m => m.ch.filter(c => S.c[`${m.id}-${c.id}`]).length;

/* ---------- Voix anglaise ---------- */
let lecture = 0;
const tais = () => { lecture++; window.speechSynthesis?.cancel(); };
function dis(lignes, fin) {
  if (!window.speechSynthesis) return fin?.();
  tais(); const id = lecture, vx = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => /GB/.test(b.lang) - /GB/.test(a.lang)), qui = [...new Set(lignes.map(l => l[0]))];
  const l = lignes.flatMap(([a, b]) => (b.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g) ?? [b]).map(x => [a, x.trim()])).filter(x => x[1]);
  const suite = i => { if (id !== lecture) return; if (i >= l.length) return fin?.(); const u = new SpeechSynthesisUtterance(l[i][1]), k = qui.indexOf(l[i][0]); u.lang = 'en-GB'; if (vx.length) u.voice = vx[k % vx.length]; if (k && vx.length < 2) u.pitch = 1.3; u.rate = .95; u.onend = () => suite(i + 1); u.onerror = () => { if (id === lecture) fin?.(); }; speechSynthesis.speak(u); };
  suite(0);
}
const ECLAIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>';
const HP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/></svg>';

/* ---------- QCM : choix, choix multiple, réponse écrite, calcul, association, texte à trous ---------- */
let touche = null;
const norme = s => { let t = simple(s); for (const [a, b] of [[/\bcan't\b|\bcan not\b/g, 'cannot'], [/\bwon't\b/g, 'will not'], [/n't\b/g, ' not'], [/\bi'm\b/g, 'i am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'], [/\b(it|he|she|that|there|what|where|who)'s\b/g, '$1 is'], [/\bapologiz/g, 'apologis'], [/\borganiz/g, 'organis'], [/\be-mail/g, 'email']]) t = t.replace(a, b); return t.replace(/\s*%/g, '%').replace(/[.,!?;:"«»()…]/g, ' ').replace(/\s*-\s*/g, ' ').replace(/\s+/g, ' ').trim(); };
const nombre = s => { const t = s.replace(/[\s\u00a0\u202f€%]/g, '').replace(/[−–]/g, '-').replace(',', '.'); return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : NaN; };
const juste = (v, r, tol) => Math.abs(v - r) <= tol + 1e-9;

function quiz(zone, liste, { fin, titre = 'Question', retour = '' } = {}) {
  let i = 0; const rates = [];
  if (!liste.length) { zone.innerHTML = '<p>Aucune question ici.</p>'; return; }
  const pose = () => {
    const x = liste[i]; let fait = false, juger;
    const tete = `<div class="avance"><span>${titre} ${i + 1} sur ${liste.length}</span><i><b style="width:${i / liste.length * 100}%"></b></i></div>${x.doc ? `<div class="docq">${x.doc}</div>` : ''}${x.img ? `<img class="oeuvre" src="${x.img}" alt="Œuvre à reconnaître">` : ''}${x.audio ? `<button type="button" class="btn dire">${HP}Écouter</button>` : ''}<h2 class="question" tabindex="-1">${x.q}</h2>`;
    const sel = (o, n) => `<select id="r${n}" aria-label="Réponse ${n + 1}"><option value="">Choisir</option>${o.map(y => `<option>${esc(texte(y))}</option>`).join('')}</select>`;
    let corps = '';
    if (x.o) { x._o = x.fixe ? x.o : mix(x.o); corps = `${x.multi ? '<p class="info">Plusieurs réponses possibles.</p>' : ''}<div class="choix">${x._o.map((o, k) => `<button type="button" aria-pressed="false"><kbd>${k + 1}</kbd><span>${o[0]}</span></button>`).join('')}</div>`; }
    else if (x.paires) { const d = mix(x.paires.map(y => y[1])); corps = `<div class="paires">${x.paires.map((y, n) => `<label><span>${y[0]}</span>${sel(d, n)}</label>`).join('')}</div>`; }
    else if (x.trous) { const d = mix([...x.mots, ...(x.intrus ?? [])]); let n = 0; corps = `<p class="trous">${x.trous.replace(/\[\]/g, () => sel(d, n++))}</p>`; }
    else corps = `<div class="ecrire"><input id="r0" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Ta réponse" placeholder="Ta réponse">${x.u ? `<b>${x.u}</b>` : ''}</div>`;
    zone.innerHTML = `<form class="quiz" ${mat(x.m)}>${tete}${corps}<div class="retour" aria-live="polite"></div><div class="rang">${x.o && !x.multi ? '' : '<button class="btn plein">Vérifier</button>'}</div></form>`;
    const f = $('form', zone), rg = $('.rang', f), b = $$('.choix button', f);
    if (x.audio) $('.dire', f).onclick = () => dis([['', x.audio]]);
    const verdict = (ok, detail) => {
      fait = true; if (ok) delete S.e[x.id]; else { S.e[x.id] = 1; rates.push(x); } actif();
      $('.retour', f).innerHTML = `<div class="verdict ${ok ? 'ok' : 'ko'}"><b>${ok ? 'Exact.' : 'Pas tout à fait.'}</b>${detail ? ` ${detail}` : ''}${x.e ? `<p>${x.e}</p>` : ''}${x.audio ? `<p lang="en">${esc(x.audio)}</p>` : ''}</div>`;
      rg.innerHTML = `<button type="button" class="btn plein">${i + 1 < liste.length ? 'Question suivante' : 'Voir mon score'}</button>`;
      const s = $('button', rg); s.onclick = () => { tais(); i++; i < liste.length ? pose() : bilan(); }; s.focus({ preventScroll: true }); s.scrollIntoView({ block: 'nearest' });
    };
    if (x.o) {
      const choisis = new Set();
      const montrer = () => { b.forEach((y, k) => { y.disabled = true; if (x._o[k][1]) y.classList.add('bon'); else if (choisis.has(k)) y.classList.add('faux'); });
        const why = [...choisis].map(k => x._o[k][2]).filter(Boolean).join(' '); verdict(x._o.every((o, k) => !!o[1] === choisis.has(k)), why); };
      const clic = k => { if (fait || !b[k]) return; if (!x.multi) { choisis.add(k); return montrer(); } choisis.has(k) ? choisis.delete(k) : choisis.add(k); b[k].setAttribute('aria-pressed', choisis.has(k)); };
      b.forEach((y, k) => y.onclick = () => clic(k)); touche = e => { if (/^[1-9]$/.test(e.key)) clic(+e.key - 1); };
      juger = () => { if (x.multi && choisis.size) montrer(); };
    } else {
      touche = null;
      juger = () => {
        const c = $$('input,select', f); if (c.some(y => !y.value.trim())) { $('.retour', f).innerHTML = '<p>Réponds à tout avant de vérifier.</p>'; return; }
        if (x.val != null || x.r != null) { const r = x.val ?? x.r, v = nombre(c[0].value); if (isNaN(v)) { $('.retour', f).innerHTML = '<p>Écris un nombre, par exemple 12,5.</p>'; return; } c[0].disabled = true; return verdict(juste(v, r, x.tol ?? .01), `Réponse : ${(+r.toFixed(2)).toLocaleString('fr-FR')} ${x.u ?? ''}.`); }
        if (x.rep) { c[0].disabled = true; const ok = x.rep.some(r => norme(r) === norme(c[0].value)); return verdict(ok, `Réponse : <b lang="en">${esc(x.rep[0])}</b>`); }
        const att = (x.paires ? x.paires.map(y => y[1]) : x.mots).map(texte); let ok = true;
        c.forEach((y, n) => { const z = y.value === att[n]; ok &&= z; y.disabled = true; y.classList.add(z ? 'bon' : 'faux'); if (!z) y.insertAdjacentHTML('afterend', ` <b class="juste">${esc(att[n])}</b>`); });
        verdict(ok);
      };
    }
    f.onsubmit = e => { e.preventDefault(); if (!fait) juger(); };
    if (i) (x.o || x.paires || x.trous ? $('.question', f) : $('#r0', f)).focus({ preventScroll: true });
    if (i && zone.getBoundingClientRect().top < 0) zone.scrollIntoView({ block: 'start' });
  };
  const bilan = () => {
    touche = null; const n = liste.length - rates.length, pc = Math.round(n / liste.length * 100), suite = fin?.(pc) ?? '';
    zone.innerHTML = `<div class="bilan"><p class="score">${n}<small>/${liste.length}</small></p><h2 tabindex="-1">${pc >= 90 ? 'Excellent, c\'est su.' : pc >= 70 ? 'Bien joué, c\'est validé.' : pc >= 50 ? 'Tu y es presque.' : 'Relis le cours, puis retente.'}</h2>${suite}
      ${rates.length ? `<h3>À retenir</h3>${rates.map(x => `<details><summary>${x.q}</summary><div><p>${x.o ? x.o.filter(o => o[1]).map(o => `<b>${o[0]}</b>`).join(' ; ') : x.rep ? `<b>${esc(x.rep[0])}</b>` : x.paires ? x.paires.map(y => `${y[0]} : <b>${y[1]}</b>`).join('<br>') : x.trous ? `<b>${x.mots.map(esc).join(', ')}</b>` : `<b>${(+(x.val ?? x.r).toFixed(2)).toLocaleString('fr-FR')} ${x.u ?? ''}</b>`}</p>${x.e ? `<p>${x.e}</p>` : ''}</div></details>`).join('')}` : ''}
      <div class="rang">${retour}<button type="button" class="btn" id="encore">Recommencer</button>${rates.length ? '<button type="button" class="btn" id="rates">Refaire mes erreurs</button>' : ''}</div></div>`;
    $('#encore').onclick = () => quiz(zone, mix(liste), { fin, titre, retour }); if (rates.length) $('#rates').onclick = () => quiz(zone, mix(rates), { titre, retour });
    $('h2', zone).focus({ preventScroll: true }); if (zone.getBoundingClientRect().top < 0) zone.scrollIntoView({ block: 'start' });
  };
  pose();
}

/* ---------- Cartes mémoire : reviennent après 1, 3, 7, 16 puis 35 jours ---------- */
const DELAIS = [1, 3, 7, 16, 35];
const dues = () => Object.entries(S.k).filter(([, v]) => v[1] <= auj()).map(([k]) => k);
const noter = (id, ok) => { const n = S.k[id]?.[0] ?? -1, k = ok ? Math.min(n + 1, 4) : 0; S.k[id] = [k, auj() + DELAIS[k]]; actif(); };
function cartes(zone, liste, retour = '') {
  let i = 0, su = 0;
  const pose = () => {
    if (i >= liste.length) { touche = null; zone.innerHTML = `<div class="bilan"><p class="score">${su}<small>/${liste.length}</small></p><h2 tabindex="-1">Paquet terminé.</h2><p>Les cartes ratées reviennent demain, les autres de plus en plus tard.</p><div class="rang">${retour}<button type="button" class="btn" id="encore">Recommencer</button></div></div>`; $('#encore').onclick = () => cartes(zone, mix(liste), retour); return; }
    const c = liste[i]; let dos = false;
    zone.innerHTML = `<div ${mat(c.m)}><div class="avance"><span>Carte ${i + 1} sur ${liste.length}</span><i><b style="width:${i / liste.length * 100}%"></b></i></div><button type="button" class="carte"><span>${c.k[0]}</span><small>Réponds dans ta tête, puis retourne la carte</small></button><div class="rang centre"></div></div>`;
    const b = $('.carte', zone), r = $('.rang', zone), en = $('[data-dire]', b)?.textContent;
    if (en && window.speechSynthesis) { r.innerHTML = `<button type="button" class="btn dire">${HP}Écouter</button>`; $('.dire', r).onclick = () => dis([['', en]]); }
    const note = ok => { noter(c.id, ok); if (ok) su++; i++; pose(); $('.carte', zone)?.focus({ preventScroll: true }); };
    const tourne = () => { if (dos) return; dos = true; b.classList.add('dos'); b.innerHTML = `<small>${c.k[0]}</small><span>${c.k[1]}</span>`; r.insertAdjacentHTML('beforeend', '<button type="button" class="btn">À revoir</button><button type="button" class="btn plein">Je savais</button>'); const [x, y] = $$('button:not(.dire)', r); x.onclick = () => note(false); y.onclick = () => note(true); y.focus({ preventScroll: true }); };
    b.onclick = tourne; touche = e => { if (dos && e.key === '1') note(false); else if (dos && e.key === '2') note(true); };
  };
  if (liste.length) pose(); else zone.innerHTML = '<p>Aucune carte ici.</p>';
}

/* ---------- Exercices et sujets : brouillon, corrigé, points ---------- */
const champ = (id, l) => `<label class="cache" for="w-${id}">${l}</label><textarea id="w-${id}" data-w="${id}" placeholder="Ta réponse, enregistrée toute seule">${esc(S.w[id])}</textarea>`;
const question = (id, [q, k, pts], n) => `<div class="demande">${q ? `<div class="enonce">${n ? `<b class="n">${n}</b>` : ''}<div>${q}</div>${pts ? `<small>${pl(pts, 'point')}</small>` : ''}</div>` : ''}${champ(id, 'Ta réponse')}${k ? `<details class="corrige"><summary>Voir le corrigé</summary><div>${k}</div></details>` : ''}</div>`;
function brancher(z) {
  $$('.scroll', z).forEach(t => t.tabIndex = 0);
  $$('[data-w]', z).forEach(t => t.oninput = () => { if (t.value) S.w[t.dataset.w] = t.value; else delete S.w[t.dataset.w]; sauve(); });
}
function exercices(z, m, c, d) {
  z.innerHTML = `<p class="info">Écris ta réponse avant d'ouvrir le corrigé.</p>` + c.x.map((e, i) => { const id = `${m}-${c.id}-x${i}`; return `<details class="exo" ${i ? '' : 'open'}><summary>${e.t}${S.x[id] ? ' <em>Fait</em>' : ''}</summary><div>${e.s}${e.planning ? '<div id="grille"></div>' : ''}${(e.h ?? []).length ? `<details><summary>${e.h.length > 1 ? 'Des indices' : 'Un indice'}</summary><div><ul>${e.h.map(h => `<li>${h}</li>`).join('')}</ul></div></details>` : ''}${e.i.map((q, n) => question(`${id}-${n}`, q, e.i.length > 1 ? n + 1 : 0)).join('')}${e.n ? `<p class="info" data-n="${e.n}" data-de="${id}-0"></p>` : ''}<label class="coche"><input type="checkbox" data-x="${id}" ${S.x[id] ? 'checked' : ''}><span>J'ai fait et corrigé cet exercice</span></label></div></details>`; }).join('');
  brancher(z);
  $$('[data-x]', z).forEach(b => b.onchange = () => { if (b.checked) S.x[b.dataset.x] = 1; else delete S.x[b.dataset.x]; actif(); });
  $$('[data-n]', z).forEach(k => { const t = $(`[data-w="${k.dataset.de}"]`, z), n = +k.dataset.n, f = () => { k.textContent = `${t.value.length} sur ${n} caractères${t.value.length > n ? ' : trop long' : ''}`; }; t.addEventListener('input', f); f(); });
  if (d.planning && $('#grille', z)) grille($('#grille', z), d.planning);
}
/* Planning de téléacteurs à remplir (Digitalisation, fiche 7) */
function grille(z, P) {
  const cle = 'grille', lis = () => { try { return JSON.parse(S.w[cle] || '[]'); } catch { return []; } }; let g = new Set(lis());
  const non = (t, s) => { const j = Math.floor(s / 4), c = s % 4; if (t <= 2 && j === 2) return 'absent le mercredi'; if (t === 3 && c === 0) return 'pas de 9 h à 12 h'; if ((t === 4 || t === 5) && j < 5 && c !== 3) return 'seulement 18 h à 21 h en semaine'; if (c === 0 && j > 0 && g.has(`${s - 1}-${t}`)) return 'a fini à 21 h la veille'; return ''; };
  const dessin = () => {
    let f = 0; const h = Array(11).fill(0);
    const l = P.jours.flatMap((j, a) => P.creneaux.map((c, b) => { const s = a * 4 + b; let n = 0; const q = P.heures.map((_, k) => { const t = k + 1, on = g.has(`${s}-${t}`), x = on && non(t, s); if (on) { n++; h[t] += 3; } if (x) f++; return `<td class="${x ? 'mal' : ''}"${x ? ` title="${x}"` : ''}><button type="button" data-k="${s}-${t}" aria-pressed="${on}" aria-label="${j} ${c}, téléacteur ${t}${x ? ', ' + x : ''}">${on ? x ? '!' : '•' : ''}</button></td>`; }).join(''), mini = b === 3 ? 5 : 4; if (n < mini) f++; return `<tr><th>${b ? '' : j.slice(0, 3) + '. '}${c}</th>${q}<td class="${n < mini ? 'mal' : ''}">${n}/${mini}</td></tr>`; }));
    const tot = P.heures.map((x, k) => { const ok = h[k + 1] === x; if (!ok) f++; return `<td class="${ok ? '' : 'mal'}">${h[k + 1]}/${x}</td>`; }).join('');
    z.innerHTML = `<div class="scroll"><table class="grille"><tr><th>Créneau</th>${P.heures.map((_, k) => `<th>${k + 1}</th>`).join('')}<th>Total</th></tr>${l.join('')}<tr><th>Heures</th>${tot}<td></td></tr></table></div><p aria-live="polite"><b>${f ? `Encore ${pl(f, 'point')} à régler.` : 'Planning valide.'}</b></p><div class="rang"><button type="button" class="btn" id="g1">Voir une solution</button><button type="button" class="btn" id="g0">Effacer</button></div>`;
    const garde = () => { S.w[cle] = JSON.stringify([...g]); sauve(); dessin(); };
    $$('[data-k]', z).forEach(b => b.onclick = () => { const k = b.dataset.k, x = $('.scroll', z).scrollLeft; g.has(k) ? g.delete(k) : g.add(k); garde(); $('.scroll', z).scrollLeft = x; $(`[data-k="${k}"]`, z).focus({ preventScroll: true }); });
    $('#g1', z).onclick = () => { g = new Set(P.solution.flatMap((a, s) => a.map(t => `${s}-${t}`))); garde(); }; $('#g0', z).onclick = () => { g = new Set(); garde(); };
  };
  dessin();
}

/* ---------- Séance du jour ---------- */
const VERBE = { apprendre: 'Apprendre', revoir: 'Revoir', examen: 'S\'entraîner', melange: 'Tester' };
const lien = x => x.k === 'examen' ? `#p-${x.m}-${x.x}` : x.k === 'melange' ? `#q-${x.m}` : `#c-${x.m}-${x.x}${x.k === 'revoir' ? '-qcm' : ''}`;
const faite = x => S.f[x.id] === auj();
const plan = (d = auj()) => Plan.calculer(SOMMAIRE, S, d);
/* La suite du planning, en supposant que la séance du jour sera faite. Ce qui n'est pas coché ce soir reviendra demain. */
const suite = (E = S) => { const d = auj(), c = { ...E.c }, p = { ...E.p }; for (const x of seance()) if (!faite(x)) { const id = `${x.m}-${x.x}`; if (x.k === 'apprendre') c[id] ??= { d, n: 0, l: d }; if (x.k === 'revoir' && c[id]) c[id] = { ...c[id], n: c[id].n + 1, l: d }; if (x.k === 'examen') p[id] = d; } return Plan.calculer(SOMMAIRE, { ...E, c, p }, d + 1); };
/* Objectifs en cours, groupés par date : [[jour, [matières]]] */
const objectifs = () => { const g = {}; for (const m of SOMMAIRE) { const b = S.cfg.buts[m.id]; if (b && Plan.deIso(b) >= auj() && Plan.deIso(S.cfg.dates[m.id]) > auj() && appris(m) < m.ch.length) (g[Plan.deIso(b)] ??= []).push(m); } return Object.entries(g).map(([n, l]) => [+n, l]).sort((a, b) => a[0] - b[0]); };
const liste = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l.at(-1);
/* Durée moyenne des séances d'ici à un jour donné, arrondie à 5 minutes */
const moyenne = (r, fin) => { const l = r.jours.filter(x => x.j <= fin); return l.length ? Math.max(5, Math.round(l.reduce((a, x) => a + x.t, 0) / l.length / 5) * 5) : 0; };
function seance() {
  if (S.auj?.d !== auj() || !Array.isArray(S.auj.l)) { const p = plan().jours[0]; S.auj = { d: auj(), l: p?.j === auj() ? p.l : [] }; for (const k in S.f) if (S.f[k] < auj()) delete S.f[k]; local(); }
  return S.auj.l;
}
/* Après un changement de réglages : on garde ce qui est coché, on recalcule le reste */
const refaire = () => { const f = (S.auj?.l ?? []).filter(faite), p = plan().jours[0], pris = f.reduce((a, x) => a + x.min, 0), lim = Math.max(S.cfg.min, p?.j === auj() ? p.t : 0); let t = pris; S.auj = { d: auj(), l: [...f, ...(p?.j === auj() ? p.l.filter(x => !f.some(y => y.id === x.id) && (!t || t + x.min <= lim + 5) && (t += x.min)) : [])] }; sauve(); };
function valider(x, oui = true) {
  const id = `${x.m}-${x.x}`;
  if (oui) { S.f[x.id] = auj(); if (x.k === 'apprendre' && !S.c[id]) S.c[id] = { d: auj(), n: 0, l: auj() }; if (x.k === 'revoir' && S.c[id] && S.c[id].l !== auj()) Object.assign(S.c[id], { n: S.c[id].n + 1, l: auj() }); if (x.k === 'examen') S.p[id] = auj(); }
  else { delete S.f[x.id]; if (x.k === 'apprendre' && S.c[id]?.d === auj()) delete S.c[id]; if (x.k === 'revoir' && S.c[id]?.l === auj() && S.c[id].n) Object.assign(S.c[id], { n: S.c[id].n - 1, l: S.c[id].d }); if (x.k === 'examen') delete S.p[id]; }
  actif();
}
const ligne = (x, coche) => `<li ${mat(x.m)} class="${coche && faite(x) ? 'fini' : ''}">${coche ? `<label class="rond"><input type="checkbox" data-t="${x.id}" ${faite(x) ? 'checked' : ''}><span class="cache">Marquer comme fait : ${x.t}</span></label>` : '<i class="puce"></i>'}<a href="${lien(x)}"><small>${VERBE[x.k]}, ${M(x.m).t}</small><b>${x.t}</b></a><span class="min">${duree(x.min)}</span></li>`;
const cocher = z => $$('[data-t]', z).forEach(b => b.onchange = () => { valider(S.auj.l.find(x => x.id === b.dataset.t), b.checked); const y = scrollY; route(false); scrollTo(0, y); $(`[data-t="${b.dataset.t}"]`)?.focus({ preventScroll: true }); });

/* Ce qui a été fait un jour passé, retrouvé grâce aux dates enregistrées */
const faitLe = n => SOMMAIRE.flatMap(m => [
  ...m.ch.flatMap(c => { const s = S.c[`${m.id}-${c.id}`], x = { m: m.id, x: c.id, t: c.t }; return !s ? [] : s.d === n ? [{ ...x, k: 'apprendre', min: c.min }] : s.n && s.l === n ? [{ ...x, k: 'revoir', min: Plan.REVOIR }] : []; }),
  ...m.p.filter(p => S.p[`${m.id}-${p.id}`] === n).map(p => ({ m: m.id, x: p.id, t: p.t, k: 'examen', min: p.fin || 0 }))]);
/* Récapitulatif d'un autre jour de la semaine : fait s'il est passé, prévu s'il est à venir */
function recap(n) {
  const passe = n < auj(), l = passe ? faitLe(n) : suite().jours.find(x => x.j === n)?.l ?? [], ep = passe ? [] : epreuves().find(x => x[0] === n)?.[1] ?? [], t = l.reduce((a, x) => a + x.min, 0);
  const rien = passe ? S.h[n] ? 'Tu as révisé ce jour-là (cartes, QCM ou exercices), sans finir de nouveau chapitre.' : 'Pas de révision ce jour-là.' : S.off[n] ? 'Jour libre.' : 'Rien de prévu ce jour-là.';
  return `<h2>${maj(jourLong(n))}</h2><p class="info">${l.length ? `${passe ? 'Ce que tu as fait' : 'Ce qui est prévu'} : ${pl(l.length, 'étape')}${t ? ', ' + duree(t) : ''}.` : ep.length ? 'Jour d\'épreuve.' : rien}</p>${ep.map(m => `<p class="epreuve" ${mat(m.id)}>Épreuve ${m.ep} : ${m.t}${supposee(m) ? ' (à confirmer)' : ''}</p>`).join('')}${l.length ? `<ol class="taches">${l.map(x => ligne(x)).join('')}</ol>` : ''}<button type="button" class="lien" id="retourjour">Revenir à aujourd'hui</button>`;
}

function epreuves() { const j = auj(), d = {}; SOMMAIRE.forEach(m => { const n = Plan.deIso(S.cfg.dates[m.id]); if (n >= j) (d[n] ??= []).push(m); }); return Object.entries(d).map(([n, l]) => [+n, l]).sort((a, b) => a[0] - b[0]); }
const supposee = m => !Plan.CONNUES.includes(m.id) && S.cfg.dates[m.id] === Plan.DATES[m.id];

const V = {
  aujourdhui() {
    const l = seance(), f = l.filter(faite).length, k = dues().length, e = Object.keys(S.e).length, neuf = !Object.keys(S.c).length && !Object.keys(S.h).length, pr = l.find(x => !faite(x)), p = suite().jours.find(x => x.l.length), lun = auj() - Plan.sem(auj());
    const ex = epreuves()[0], reste = l.filter(x => !faite(x)).reduce((a, x) => a + x.min, 0);
    vue.innerHTML = `<section class="encre"><div class="page duo"><div><h1>${maj(jourLong(auj()))}</h1><p class="gros">${l.length ? f === l.length ? 'Séance terminée. Tu peux souffler.' : `${f ? 'Il te reste' : 'Ta séance :'} ${pl(l.length - f, 'étape')}, ${duree(reste)}.` : 'Pas de séance prévue aujourd\'hui.'}</p>
      <div class="rang">${pr ? `<a class="btn jaune" href="${lien(pr)}">${f ? 'Continuer' : 'Commencer'}</a>` : `<a class="btn jaune" href="#entrainement">M'entraîner quand même</a>`}
      <a class="btn clair" href="#eclair">${ECLAIR}Révision éclair</a></div>
      <div class="semaine" aria-label="Ta semaine">${[0, 1, 2, 3, 4, 5, 6].map(i => { const n = lun + i, t = S.h[n], prevu = S.cfg.jours.includes(i) && !S.off[n]; return `<button type="button" data-jour="${n}" aria-pressed="${n === auj()}" aria-label="${maj(jourLong(n))}${t ? ', travaillé' : ''}" class="${n === auj() ? 'ici ' : ''}${t ? 'oui' : prevu ? '' : 'libre'}"><small>${'LMMJVSD'[i]}</small><b>${t ? '✓' : date(n, { day: 'numeric' })}</b></button>`; }).join('')}</div>
      ${ex ? `<p class="compte"><b>${pl(ex[0] - auj(), 'jour')}</b> avant ${ex[1].length === 1 ? 'l\'épreuve de ' + ex[1][0].t : 'les premières épreuves'}</p>` : ''}</div>
      <div class="feuille"><h2 class="cache">Ta séance</h2>${l.length ? `<ol class="taches">${l.map(x => ligne(x, 1)).join('')}</ol>` : p ? `<p><b>Prochaine séance, ${jourLong(p.j)}</b></p><ol class="taches">${p.l.map(x => ligne(x)).join('')}</ol>` : '<p>Rien de prévu pour la suite.</p>'}</div></div></section>
      <div class="page">${neuf ? '<p class="bienvenue"><b>Première visite ?</b> Le planning est déjà prêt. <a href="#planning">Règle tes jours et tes dates d\'épreuve</a> pour qu\'il te corresponde.</p>' : ''}
      <div class="trois"><a href="#cartes-dujour"><b>${k}</b><span>${k > 1 ? 'cartes' : 'carte'} à revoir</span></a><a href="#erreurs"><b>${e}</b><span>${e > 1 ? 'erreurs' : 'erreur'} à corriger</span></a><a href="#matieres"><b>${SOMMAIRE.reduce((a, m) => a + appris(m), 0)}<small>/${SOMMAIRE.reduce((a, m) => a + m.ch.length, 0)}</small></b><span>chapitres appris</span></a></div>
      <p class="info"><a href="#sauvegarde" id="etat">${phrase()}</a></p>
      ${p && l.length ? `<h2>Ensuite, ${jourLong(p.j)}</h2><ul class="taches">${p.l.map(x => ligne(x)).join('')}</ul>` : ''}</div>`;
    cocher(vue);
    /* Toucher un jour de la semaine affiche son récapitulatif à la place de la séance */
    const z = $('.feuille'), seanceDuJour = z.innerHTML, jours = $$('[data-jour]');
    const voir = n => {
      jours.forEach(b => b.setAttribute('aria-pressed', +b.dataset.jour === n));
      if (n === auj()) { z.innerHTML = seanceDuJour; cocher(z); } else { z.innerHTML = recap(n); $('#retourjour').onclick = () => { voir(auj()); jours.find(b => +b.dataset.jour === auj())?.focus({ preventScroll: true }); }; }
      z.scrollIntoView({ block: 'nearest' });
    };
    jours.forEach(b => b.onclick = () => voir(+b.dataset.jour));
  },

  planning(dep) {
    const d = auj(), l = seance(), r = suite(), lun = d - Plan.sem(d), par = Object.fromEntries(r.jours.map(j => [j.j, j])), fin = Math.max(d, ...SOMMAIRE.map(m => Plan.deIso(S.cfg.dates[m.id])));
    if (l.length) par[d] = { j: d, l, t: l.reduce((a, x) => a + x.min, 0) };
    const nb = Math.max(1, Math.ceil((fin - lun + 1) / 7)), vide0 = !r.jours.some(j => j.j < lun + 7 && j.l.length) && !l.length, s = Math.min(nb - 1, Math.max(0, +(dep || dep === 0 ? dep : vide0) || 0)), deb = lun + s * 7, ep = Object.fromEntries(epreuves()), c = r.reste || (r.finCours && r.finCours > r.premier - 14) ? Plan.conseil(SOMMAIRE, S, d + 1) : 0;
    const pr = S.cfg.prio, lm = []; for (let j = d; j <= fin; j++) if (lm.at(-1) !== Plan.mois(j)) lm.push(Plan.mois(j));
    if (!lm.includes(moisP)) moisP = lm.includes(Plan.mois(d + 7)) ? Plan.mois(d + 7) : lm[0];
    const nomMois = x => date(Plan.deIso(x + '-01'), { month: 'long' }), titrePrio = `Matières prioritaires en ${nomMois(moisP)} : ${pr[moisP]?.length ? pr[moisP].map(x => M(x).t).join(', ') : 'aucune'}`;
    const etat = r.premier == null ? 'Toutes les épreuves sont passées.' : r.reste ? `Attention : à ce rythme, ${pl(r.reste, 'chapitre')} ne ${r.reste > 1 ? 'seront' : 'sera'} pas vu${r.reste > 1 ? 's' : ''} avant les épreuves.` : r.finCours ? `Tu auras vu tous les chapitres le <b>${date(r.finCours, { day: 'numeric', month: 'long' })}</b>, ${pl(r.premier - r.finCours, 'jour')} avant ta première épreuve.` : 'Tous les chapitres sont vus. Place aux révisions.';
    const ob = objectifs(), dans = n => { const x = new Date(); x.setMonth(x.getMonth() + n); return Plan.num(x); }, delais = [['2 semaines', d + 14], ['3 semaines', d + 21], ['1 mois', dans(1)], ['6 semaines', d + 42], ['2 mois', dans(2)], ['3 mois', dans(3)]].filter(x => x[1] < fin);
    const defM = ob.length ? ob[0][1].map(m => m.id) : pr[Plan.mois(d)]?.length ? pr[Plan.mois(d)] : SOMMAIRE.map(m => m.id), defD = ob.length ? ob[0][0] : Math.min(dans(1), fin - 1);
    vue.innerHTML = `<div class="page"><h1>Ton planning</h1><p class="chapo">${etat}${c && c > S.cfg.min ? ` <button type="button" class="lien" id="mieux">Passer à ${duree(c)} par jour</button>` : c === null ? ' Ajoute un jour de révision par semaine dans les réglages.' : ''}</p>
      ${ob.map(([n, l]) => `<p class="but"><span><b>Objectif : ${liste(l.map(m => m.t))} à finir pour le ${date(n, { day: 'numeric', month: 'long' })}.</b> ${l.every(m => !r.vu[m.id] || r.vu[m.id] <= n) && r.jours.some(x => x.j <= n) ? `Compte environ ${duree(moyenne(r, n))} par jour d'ici là.` : 'La date est trop proche : choisis-en une autre.'}</span><button type="button" class="lien" data-retirer="${l.map(m => m.id)}">Retirer</button></p>`).join('')}
      <details class="reglages" id="but" ${butO ? 'open' : ''}><summary>${ob.length ? 'Changer mon objectif' : 'En combien de temps veux-tu tout réviser ?'}</summary><div><p class="info">Choisis les matières et la date de fin. Le site allonge ou raccourcit tes séances pour que tous leurs chapitres soient vus à temps. Si tu prends de l'avance ou du retard, il recalcule.</p>
        <fieldset><legend>Matières à finir</legend><div class="puces">${SOMMAIRE.map(m => `<label ${mat(m.id)}><input type="checkbox" name="butm" value="${m.id}" ${defM.includes(m.id) ? 'checked' : ''}><span><i class="puce"></i>${m.t}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Fini dans</legend><div class="puces">${delais.map(([t, n]) => `<label><input type="radio" name="butd" value="${Plan.iso(n)}" ${n === defD ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
        <div class="dates"><label><span>Ou à une date précise</span><input type="date" id="butdate" value="${Plan.iso(defD)}" min="${Plan.iso(d + 1)}" max="${Plan.iso(fin - 1)}"></label></div>
        <p id="apercu" aria-live="polite"></p><button type="button" class="btn plein" id="butok">Appliquer au planning</button></div></details>
      <details class="reglages" ${S.cfg.ok ? '' : 'open'}><summary>Mes réglages : ${duree(S.cfg.min)} par jour${ob.length ? ' hors objectif' : ''}, ${pl(S.cfg.jours.length, 'jour')} par semaine</summary><div>
        <fieldset><legend>Durée d'une séance</legend><div class="puces">${[30, 45, 60, 75, 90, 120].concat([30, 45, 60, 75, 90, 120].includes(S.cfg.min) ? [] : [S.cfg.min]).map(m => `<label><input type="radio" name="min" id="min${m}" value="${m}" ${m === S.cfg.min ? 'checked' : ''}><span>${duree(m)}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Jours de révision</legend><div class="puces">${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((x, i) => `<label><input type="checkbox" name="jour" id="jour${i}" value="${i}" ${S.cfg.jours.includes(i) ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Dates des épreuves</legend><p class="info">Seules les dates de culture générale et de CEJM ont été trouvées en ligne. Les autres sont des hypothèses : remplace-les dès que tu as ta convocation.</p><div class="dates">${SOMMAIRE.map(m => `<label ${mat(m.id)}><span><i class="puce"></i>${m.t}, ${m.ep}${supposee(m) ? ' <em>à confirmer</em>' : ''}</span><input type="date" id="date-${m.id}" data-date="${m.id}" value="${S.cfg.dates[m.id]}"></label>`).join('')}</div></fieldset>
        <button type="button" class="btn plein" id="ok">Enregistrer</button></div></details>
      <details class="reglages" id="prio" ${prioO ? 'open' : ''}><summary>${titrePrio}</summary><div><p class="info">Choisis un mois, puis les matières à faire passer en premier. Les autres attendent que celles-ci soient finies. Le planning change tout de suite.</p>
        <fieldset><legend>Mois</legend><div class="puces">${lm.map(x => `<label><input type="radio" name="mois" id="mois${x}" value="${x}" ${x === moisP ? 'checked' : ''}><span>${maj(nomMois(x))}${pr[x]?.length ? ` (${pr[x].length})` : ''}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Priorité en ${nomMois(moisP)}</legend><div class="puces">${SOMMAIRE.map(m => `<label ${mat(m.id)}><input type="checkbox" name="prio" id="prio${m.id}" value="${m.id}" ${pr[moisP]?.includes(m.id) ? 'checked' : ''}><span><i class="puce"></i>${m.t}</span></label>`).join('')}</div></fieldset></div></details>
      <div class="nav"><button type="button" class="btn" id="av" ${s ? '' : 'disabled'} aria-label="Semaine précédente">←</button><h2>${s ? `Semaine du ${date(deb, { day: 'numeric', month: 'long' })}` : 'Cette semaine'}</h2><button type="button" class="btn" id="ap" ${s < nb - 1 ? '' : 'disabled'} aria-label="Semaine suivante">→</button></div>
      <ol class="jours">${[0, 1, 2, 3, 4, 5, 6].filter(i => deb + i >= d || S.h[deb + i]).map(i => { const n = deb + i, x = par[n], e = ep[n], passe = n < d;
        return `<li class="${n === d ? 'ici' : passe ? 'passe' : ''}"><h3>${maj(date(n, { weekday: 'short' }))} <b>${date(n, { day: 'numeric' })}</b>${n === d ? ' <em>aujourd\'hui</em>' : ''}</h3><div>${e ? e.map(m => `<p class="epreuve" ${mat(m.id)}>Épreuve ${m.ep} : ${m.t}${supposee(m) ? ' (à confirmer)' : ''}</p>`).join('') : ''}${passe ? `<p class="info">Travaillé</p>` : x?.l.length ? `<ul class="taches">${x.l.map(y => ligne(y, n === d)).join('')}</ul>` : e ? '' : `<p class="info">${S.off[n] ? 'Jour libre' : 'Repos'}</p>`}</div>${!passe && S.cfg.jours.includes(Plan.sem(n)) ? `<button type="button" class="lien" data-off="${n}">${S.off[n] ? 'Reprendre ce jour' : 'Pas dispo'}</button>` : ''}</li>`; }).join('')}</ol>
      <p class="info">Si tu sautes une séance, rien n'est perdu : ce que tu n'as pas coché est redistribué sur les jours suivants. Les trois dernières semaines sont gardées pour les examens blancs.</p>
      <p class="info"><a href="#sauvegarde" id="etat">${phrase()}</a></p></div>`;
    cocher(vue);
    const aller = n => { V.planning(n); $('.nav').scrollIntoView({ block: 'nearest' }); };
    /* Objectif : on montre ce que ça donne avant de l'appliquer */
    const essai = () => {
      const n = $('#butdate').value, ids = $$('[name=butm]:checked').map(x => x.value), J = n ? Plan.deIso(n) : 0, z = $('#apercu'), b = $('#butok'); b.disabled = true;
      if (!ids.length) { z.textContent = 'Choisis au moins une matière.'; return; } if (!(J > d)) { z.textContent = 'Choisis une date à partir de demain.'; return; }
      const buts = { ...S.cfg.buts }; ids.forEach(x => buts[x] = n); const e = suite({ ...S, cfg: { ...S.cfg, buts } }), k = ids.reduce((a, x) => a + M(x).ch.length - appris(M(x)), 0), moy = moyenne(e, J), max = Math.max(0, ...e.jours.filter(x => x.j <= J).map(x => x.t));
      if (!k) { z.textContent = 'Tous ces chapitres sont déjà appris.'; return; } if (!moy) { z.textContent = 'Aucun de tes jours de révision ne tombe avant cette date.'; return; }
      b.disabled = false; z.innerHTML = `${pl(k, 'chapitre')} à voir d'ici le ${date(J, { day: 'numeric', month: 'long' })} : <b>environ ${duree(moy)} par jour</b>, ${pl(S.cfg.jours.length, 'jour')} par semaine.${max > 180 ? ' C\'est beaucoup : prends une date plus lointaine ou ajoute des jours dans tes réglages.' : ''}${e.reste ? ` Attention : ${pl(e.reste, 'chapitre')} des autres matières ne tiendrai${e.reste > 1 ? 'en' : ''}t plus avant les épreuves.` : ''}`;
      return buts;
    };
    const poser = b => { S.cfg.buts = b; butO = false; if (l.length && l.every(faite)) sauve(); else refaire(); V.planning(); scrollTo(0, 0); };
    $('#but').ontoggle = e => { if (e.target.isConnected) butO = e.target.open; };
    $$('[name=butm]').forEach(x => x.onchange = essai); $$('[name=butd]').forEach(x => x.onchange = () => { $('#butdate').value = x.value; essai(); });
    $('#butdate').onchange = () => { $$('[name=butd]').forEach(x => x.checked = x.value === $('#butdate').value); essai(); };
    $('#butok').onclick = () => { const b = essai(); if (b) poser(b); };
    $$('[data-retirer]').forEach(x => x.onclick = () => { const b = { ...S.cfg.buts }; x.dataset.retirer.split(',').forEach(k => delete b[k]); poser(b); }); essai();
    $('#prio').ontoggle = e => { if (e.target.isConnected) prioO = e.target.open; };
    const redessine = id => { const y = scrollY; V.planning(s); scrollTo(0, y); $('#' + id)?.focus({ preventScroll: true }); };
    $$('[name=mois]').forEach(x => x.onchange = () => { moisP = x.value; prioO = true; redessine(x.id); });
    $$('[name=prio]').forEach(x => x.onchange = () => { pr[moisP] = $$('[name=prio]:checked').map(y => y.value); prioO = true; refaire(); redessine(x.id); });
    $('#av').onclick = () => aller(s - 1); $('#ap').onclick = () => aller(s + 1);
    if ($('#mieux')) $('#mieux').onclick = () => { S.cfg.min = c; refaire(); V.planning(s); };
    $$('[data-off]').forEach(b => b.onclick = () => { const n = b.dataset.off; if (S.off[n]) delete S.off[n]; else S.off[n] = 1; if (+n === d) refaire(); else sauve(); const y = scrollY; V.planning(s); scrollTo(0, y); });
    $('#ok').onclick = () => { const j = $$('[name=jour]:checked').map(x => +x.value); S.cfg = { min: +($('[name=min]:checked')?.value ?? S.cfg.min), jours: j.length ? j : S.cfg.jours, dates: Object.fromEntries($$('[data-date]').map(x => [x.dataset.date, x.value || Plan.DATES[x.dataset.date]])), ok: 1, prio: S.cfg.prio, buts: S.cfg.buts }; refaire(); V.planning(); scrollTo(0, 0); };
  },

  sauvegarde(recu = '') {
    const c = nuage?.code, joli = x => x.match(/.{1,4}/g).join(' '), propre = x => x.toLowerCase().replace(/[^a-z0-9]/g, '');
    const bloc = nuage?.claude ? '<p>Tu as ouvert le site depuis ton lien Claude : ta progression te suit sur tous les appareils où tu es connecté à ton compte. Tu n\'as rien à faire.</p>'
      : c ? `<p>Ta progression s'enregistre toute seule et te suit sur chaque appareil relié.</p><h2>Relier un autre appareil</h2><p>Ouvre le site dessus, va sur cette page et tape ce code. Ou envoie-toi le lien.</p><p class="code">${joli(c)}</p><div class="rang"><button type="button" class="btn plein" id="lien">Copier le lien</button><button type="button" class="btn" id="delier">Délier cet appareil</button></div><p class="info">Garde ce code pour toi et note-le quelque part : c'est la seule clé de ta progression.</p>`
      : DISTANT ? `<p>Avec un code personnel, tu reprends là où tu en étais sur n'importe quel appareil. Pas d'adresse e-mail ni de mot de passe.</p>${recu ? '' : '<h2>Premier appareil</h2><div class="rang"><button type="button" class="btn plein" id="creer">Créer mon code</button></div>'}<h2>${recu ? 'Relier cet appareil' : 'J\'ai déjà un code'}</h2><form id="relier"><label for="moncode" class="cache">Mon code</label><input id="moncode" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Mon code" value="${esc(propre(recu))}"><div class="rang"><button class="btn ${recu ? 'plein' : ''}">Relier cet appareil</button></div></form>`
      : '<p>Pour l\'instant, ta progression reste dans ce navigateur. La sauvegarde en ligne n\'est pas encore configurée : suis le fichier METTRE EN LIGNE.md, dans le dossier du site.</p>';
    vue.innerHTML = `<div class="page etroit"><h1>Ma sauvegarde</h1><p class="info" id="etat">${phrase()}</p>${bloc}<p id="dit" role="status"></p>
      <details class="reglages"><summary>Copie de secours et remise à zéro</summary><div><label for="code" class="cache">Copie de secours</label><textarea id="code" placeholder="Colle ici ta copie de secours"></textarea><div class="rang"><button type="button" class="btn" id="exp">Copier ma progression</button><button type="button" class="btn" id="imp">Charger cette copie</button><button type="button" class="btn" id="raz">Tout effacer</button></div><p id="msg" aria-live="polite"></p></div></details></div>`;
    const dit = t => { if ($('#dit')) $('#dit').textContent = t; };
    if ($('#creer')) $('#creer').onclick = async e => {
      e.target.disabled = true; dit('Création en cours…'); const abc = 'abcdefghjkmnpqrstuvwxyz23456789', t = []; while (t.length < 16) { const o = crypto.getRandomValues(new Uint8Array(1))[0]; if (o < 248) t.push(abc[o % 31]); } const code = t.join('');
      if (!S.t) S.t = Date.now(); noteBase(0, code); await brancherDistant(code);
      if (nuage.etat === 'ok') V.sauvegarde(); else { nuage = null; noteBase(0, ''); V.sauvegarde(); dit('La sauvegarde ne répond pas. Vérifie ta connexion et les réglages du fichier sauvegarde.js.'); }
    };
    if ($('#relier')) $('#relier').onsubmit = async e => {
      e.preventDefault(); const code = propre($('#moncode').value); if (code.length !== 16) return dit('Le code fait 16 caractères.'); dit('Recherche de ta progression…');
      try { if (!await appel('lire_progression', { code })) return dit('Aucune progression pour ce code. Vérifie chaque caractère.'); } catch { return dit('La sauvegarde ne répond pas. Vérifie ta connexion, puis réessaie.'); }
      document.activeElement?.blur(); noteBase(0, code); await brancherDistant(code); location.hash === '#sauvegarde' ? V.sauvegarde() : location.replace('#sauvegarde');
    };
    if ($('#lien')) $('#lien').onclick = async () => { const u = location.href.split('#')[0] + '#sauvegarde-' + c; try { await navigator.clipboard.writeText(u); dit('Lien copié. Ouvre-le sur ton autre appareil.'); } catch { dit(u); } };
    if ($('#delier')) $('#delier').onclick = () => { nuage = null; noteBase(0, ''); V.sauvegarde(); dit('Appareil délié. Ta progression en ligne est conservée.'); };
    const msg = t => $('#msg').textContent = t; let sur = false;
    $('#exp').onclick = async () => { const k = $('#code'); k.value = JSON.stringify(S); k.select(); try { await navigator.clipboard.writeText(k.value); msg('Code copié.'); } catch { msg('Copie le texte affiché ci-dessus.'); } };
    $('#imp').onclick = () => { try { const o = JSON.parse($('#code').value); if (!o?.cfg || !o.c) throw 0; remplacer(adopte(o)); location.hash = 'aujourdhui'; } catch { msg('Ce code n\'est pas complet. Colle-le en entier.'); } };
    $('#raz').onclick = e => { if (!sur) { sur = true; e.target.textContent = 'Confirmer : tout effacer'; msg('Ta progression, tes brouillons et tes réglages seront supprimés.'); return; } remplacer(vide()); location.hash = 'aujourdhui'; };
  },

  /* Révision éclair : une chose à la fois, sans clavier, sans fin. On s'arrête quand on veut. */
  async eclair(mode) {
    const prio = S.cfg.prio[Plan.mois(auj())] ?? [], garde = (S.ecl ?? prio).filter(M), choix = garde.length ? garde : SOMMAIRE.map(m => m.id);
    if (!['toucher', 'ecouter'].includes(mode)) {
      vue.innerHTML = `<div class="page etroit eclair"><h1>Révision éclair</h1><fieldset><legend>Que veux-tu réviser ?</legend><div class="puces matieres">${SOMMAIRE.map(m => `<label ${mat(m.id)}><input type="checkbox" name="ecl" id="ecl${m.id}" value="${m.id}" ${choix.includes(m.id) ? 'checked' : ''}><span><i class="puce"></i>${m.t}</span></label>`).join('')}</div></fieldset><button type="button" class="lien" id="tout"></button>
        <div class="bas"><p class="info" id="dit" aria-live="polite"></p><button type="button" class="btn plein" data-go="toucher">Commencer</button>${window.speechSynthesis ? `<button type="button" class="btn" data-go="ecouter">${HP}Écouter, sans les mains</button>` : ''}</div></div>`;
      const c = $$('[name=ecl]'), pris = () => c.filter(x => x.checked).map(x => x.value), maj2 = () => { const n = pris().length; $$('[data-go]').forEach(b => b.disabled = !n); $('#dit').textContent = n ? 'Ton choix est gardé pour la prochaine fois.' : 'Choisis au moins une matière.'; $('#tout').textContent = n === c.length ? 'Tout décocher' : 'Tout cocher'; };
      c.forEach(x => x.onchange = maj2); $('#tout').onclick = () => { const v = pris().length < c.length; c.forEach(x => x.checked = v); maj2(); };
      $$('[data-go]').forEach(b => b.onclick = () => { S.ecl = pris(); sauve(); location.hash = 'eclair-' + b.dataset.go; }); maj2();
      return;
    }
    const oreille = mode === 'ecouter' && !!window.speechSynthesis, moi = tour, ici = () => moi === tour;
    vue.innerHTML = `<div class="page etroit eclair"><div class="modes"><h1 class="cache">Révision éclair</h1><a class="retourne" href="#eclair">Changer de matières</a><nav aria-label="Mode"><a href="#eclair-toucher" ${oreille ? '' : 'aria-current="page"'}>Toucher</a>${window.speechSynthesis ? `<a href="#eclair-ecouter" ${oreille ? 'aria-current="page"' : ''}>Écouter</a>` : ''}</nav></div><div id="zone"><p>Chargement…</p></div></div>`;
    const nu = h => h.replace(/<[^>]+>/g, ''), court = c => nu(c.k[0]).length <= 120 && nu(c.k[1]).length <= 240;
    const rapide = q => q.o && !q.multi && !q.doc && !q.img && !q.audio && q.o.length <= 4 && nu(q.q).length <= 170 && q.o.every(o => nu(o[0]).length <= 80);
    /* Mini-résumés : les points à retenir d'un chapitre, trois au plus par fiche. La voix française ne lit pas ceux d'anglais. */
    const fiches = (m, d) => oreille && m === 'anglais' ? [] : d.ch.flatMap(c => { const p = []; for (const y of c.r) { const f = p.at(-1); if (f && f.length < 3 && nu(f.join('')).length + nu(y).length + c.t.length <= 260) f.push(y); else p.push([y]); } return p.map((r, i) => ({ id: `${m}-${c.id}-r${i}`, m, r, t: c.t, ch: c.id })); });
    const dus = new Set(dues()), ms = choix.map(M);
    const l = (await Promise.all(ms.map(async m => { const d = await charge(m.id); return [...cartesDe(m.id, [...d.ch, ...d.p]).filter(court), ...fiches(m.id, d), ...(oreille ? [] : questions(m.id, d).filter(rapide))]; }))).flat(); if (!ici()) return;
    /* Alterne les matières, et les cartes, les questions et les résumés */
    const tresse = l => { const g = {}; mix(l).forEach(x => (g[x.m + (x.k ? 'k' : x.r ? 'r' : 'q')] ??= []).push(x)); const p = mix(Object.values(g)), r = []; while (p.some(x => x.length)) p.forEach(x => x.length && r.push(x.pop())); return r; };
    const rang = x => dus.has(x.id) || (!x.k && S.e[x.id]) ? 0 : S.c[`${x.m}-${x.id.split('-')[1]}`] ? 1 : 2, tour2 = p => { const r = []; while (p.some(x => x.length)) p.forEach(x => x.length && r.push(x.shift())); return r; };
    /* D'abord ce qui est à revoir, puis une matière après l'autre, chapitres appris en tête */
    const file = () => [...tresse(l.filter(x => !rang(x))), ...tour2(mix(ms).map(m => [1, 2].flatMap(n => tresse(l.filter(x => x.m === m.id && rang(x) === n)))))];
    let f = file(), n = 0, bons = 0; const z = $('#zone'), suivant = () => { if (!f.length) { dus.clear(); f = file(); } return f.shift(); };
    /* Après un résumé, une question du même chapitre pour vérifier */
    const enchainer = x => { const p = `${x.m}-${x.ch}-`, i = [y => y.q, y => y.k].map(t => f.findIndex(y => t(y) && y.id.startsWith(p))).find(i => i >= 0); if (i > 0) f.unshift(...f.splice(i, 1)); };
    const resume = x => `<div class="fiche" tabindex="-1"><small>En bref</small><h2>${x.t}</h2><ul>${x.r.map(y => `<li>${y}</li>`).join('')}</ul></div>`;
    if (oreille) {
      z.innerHTML = '<div id="son"><p class="gros">Mets tes écouteurs : des petits résumés à écouter, et des questions avec quelques secondes pour répondre dans ta tête.</p></div><div class="bas"><button type="button" class="btn plein" id="joue">Lancer</button><p class="info">Garde l\'écran allumé : le son peut s\'arrêter quand le téléphone se verrouille.</p></div>';
      let on = false;
      const dire = (t, en) => new Promise(ok => { const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith(en ? 'en' : 'fr')); u.lang = en ? 'en-GB' : 'fr-FR'; if (v.length) u.voice = v.find(x => x.lang.replace('_', '-') === u.lang) ?? v[0]; u.rate = .95; u.onend = ok; u.onerror = ok; window.voixEnCours = u; speechSynthesis.speak(u); }), pause = t => new Promise(ok => setTimeout(ok, t));
      const stop = () => { on = false; tais(); reveil?.release?.(); reveil = null; };
      const boucle = async () => {
        tais(); const id = lecture, vif = () => on && ici() && id === lecture;
        try { reveil = await navigator.wakeLock?.request('screen'); } catch {}
        while (vif()) {
          const x = suivant(); if (!x) return;
          if (x.r) {
            $('#son').innerHTML = `<div ${mat(x.m)}>${resume(x)}</div>`; enchainer(x);
            for (const y of [x.t, ...x.r]) { await dire(texte(y).replace(/\s*→\s*/g, ', ').replace(/ = /g, ' : ')); if (!vif()) return; await pause(700); if (!vif()) return; }
            if (!S.h[auj()]) actif(); await pause(800); continue;
          }
          const t = document.createElement('div'); t.innerHTML = x.k[0]; const en = $('[data-dire]', t)?.textContent, rep = document.createElement('div'); rep.innerHTML = x.k[1];
          $('#son').innerHTML = `<div class="carte" ${mat(x.m)}><small>${M(x.m).t}</small><span>${x.k[0]}</span></div>`;
          await dire(en ?? texte(x.k[0]), !!en); if (!vif()) return; await pause(3500); if (!vif()) return;
          $('#son').innerHTML = `<div class="carte dos" ${mat(x.m)}><small>${x.k[0]}</small><span>${x.k[1]}</span></div>`;
          await dire(en ? $('b', rep)?.textContent ?? texte(x.k[1]) : texte(x.k[1])); if (!vif()) return;
          if (en) { await dire(en, true); if (!vif()) return; } if (!S.h[auj()]) actif(); await pause(1200);
        }
      };
      $('#joue').onclick = e => { if (on) { stop(); e.target.textContent = 'Reprendre'; } else { on = true; e.target.textContent = 'Pause'; boucle(); } };
      return;
    }
    const pose = () => {
      const x = suivant(); if (!x) return; let fait = false;
      const tete = `<p class="fil"><span><i class="puce"></i>${M(x.m).t}</span><span>${n ? `${bons} sur ${n}` : 'Arrête-toi quand tu veux'}</span></p>`, compte = ok => { n++; if (ok) bons++; };
      if (x.r) {
        z.innerHTML = `<div ${mat(x.m)}>${tete}${resume(x)}<div class="bas"><button type="button" class="btn plein">Compris, suivant</button><p class="info"><a href="#c-${x.m}-${x.ch}">Lire le cours complet</a></p></div></div>`; enchainer(x);
        const go = () => { if (!S.h[auj()]) actif(); pose(); }; touche = null; $('.bas button', z).onclick = go; if (n || z.dataset.vu) $('.fiche', z).focus({ preventScroll: true });
      } else if (x.k) {
        z.innerHTML = `<div ${mat(x.m)}>${tete}<button type="button" class="carte"><span>${x.k[0]}</span><small>Touche pour voir la réponse</small></button><div class="bas"></div></div>`;
        const b = $('.carte', z), note = ok => { noter(x.id, ok); compte(ok); pose(); };
        b.onclick = () => { if (fait) return; fait = true; b.classList.add('dos'); b.innerHTML = `<small>${x.k[0]}</small><span>${x.k[1]}</span>`; $('.bas', z).innerHTML = '<div class="deux"><button type="button" class="btn">À revoir</button><button type="button" class="btn plein">Je savais</button></div>'; const [u, v] = $$('.bas button', z); u.onclick = () => note(false); v.onclick = () => note(true); v.focus({ preventScroll: true }); };
        touche = e => { if (fait && e.key === '1') note(false); if (fait && e.key === '2') note(true); }; if (n) b.focus({ preventScroll: true });
      } else {
        const o = x.fixe ? x.o : mix(x.o);
        z.innerHTML = `<div ${mat(x.m)}>${tete}<h2 class="question" tabindex="-1">${x.q}</h2><div class="bas"><div class="choix">${o.map((y, k) => `<button type="button"><kbd>${k + 1}</kbd><span>${y[0]}</span></button>`).join('')}</div><div class="retour" aria-live="polite"></div></div></div>`;
        const b = $$('.choix button', z), clic = k => { if (fait || !b[k]) return; fait = true; const ok = !!o[k][1]; b.forEach((y, i) => { y.disabled = true; if (o[i][1]) y.classList.add('bon'); else if (i === k) y.classList.add('faux'); }); if (ok) delete S.e[x.id]; else S.e[x.id] = 1; actif(); compte(ok);
          $('.retour', z).innerHTML = `<div class="verdict ${ok ? 'ok' : 'ko'}"><b>${ok ? 'Exact.' : 'Pas tout à fait.'}</b>${x.e ? ` ${x.e}` : ''}</div><button type="button" class="btn plein">Suivant</button>`; const s = $('.retour button', z); s.onclick = pose; s.focus({ preventScroll: true }); s.scrollIntoView({ block: 'nearest' }); };
        b.forEach((y, k) => y.onclick = () => clic(k)); touche = e => { if (/^[1-4]$/.test(e.key)) clic(+e.key - 1); }; if (n) $('.question', z).focus({ preventScroll: true });
      }
      z.dataset.vu = 1; if (scrollY) scrollTo({ top: 0, behavior: 'instant' });
    };
    pose();
  },

  matieres() {
    vue.innerHTML = `<div class="page"><h1>Tes six matières</h1><ul class="dossiers">${SOMMAIRE.map(m => { const a = appris(m), pc = Math.round(a / m.ch.length * 100), n = Plan.deIso(S.cfg.dates[m.id]) - auj(); return `<li ${mat(m.id)}><a href="#m-${m.id}"><small>${m.ep}. ${m.forme}</small><b>${m.t}</b><span>${a} sur ${m.ch.length} chapitres${n > 0 ? `, ${supposee(m) ? 'environ ' : ''}${pl(n, 'jour')} restants` : ''}</span><i class="jauge"><i style="width:${pc}%"></i></i></a></li>`; }).join('')}</ul></div>`;
  },

  m(id, onglet) {
    const m = M(id); if (!m) return V.matieres();
    const suiv = m.ch.find(c => !S.c[`${id}-${c.id}`]), ex = onglet === 'examen', g = [...new Set((ex ? m.p : m.ch).map(x => x.g))];
    vue.innerHTML = `<div ${mat(id)}><section class="bandeau"><div class="page"><p><a href="#matieres">Matières</a></p><h1>${m.long}</h1><p>${m.ep}. ${m.forme}.</p>${suiv ? `<a class="btn" href="#c-${id}-${suiv.id}">${appris(m) ? 'Continuer' : 'Commencer'} : ${suiv.t}</a>` : `<a class="btn" href="#q-${id}">15 questions mélangées</a>`}</div></section>
      <nav class="onglets" aria-label="Parties de la matière"><a href="#m-${id}" ${ex ? '' : 'aria-current="page"'}>Chapitres</a><a href="#m-${id}-examen" ${ex ? 'aria-current="page"' : ''}>Examen et outils</a></nav>
      <div class="page">${ex && m.calc ? `<ul class="liste"><li><a href="#calculs-${id}"><span>Calculs à l'infini</span><small>De nouveaux chiffres à chaque fois</small></a></li></ul>` : ''}${g.map((n, i) => { const l = (ex ? m.p : m.ch).filter(x => x.g === n), a = l.filter(c => S.c[`${id}-${c.id}`]).length, ici = ex ? g.length < 4 || !i : suiv ? suiv.g === n : !i;
        return `<details class="groupe" ${ici ? 'open' : ''}><summary><h2>${n}</h2><small>${ex ? l.length : `${a} / ${l.length}`}</small></summary><ul class="liste">${l.map(c => { const s = S.s[`${id}-${c.id}`], ok = ex ? S.p[`${id}-${c.id}`] : S.c[`${id}-${c.id}`]; return `<li class="${ok ? 'su' : ''}"><a href="#${ex ? 'p' : 'c'}-${id}-${c.id}"><span>${c.t}</span><small>${ex ? ok ? 'Fait' : c.a ?? '' : s != null ? `${+s} % au QCM` : ok ? 'Appris' : duree(c.min)}</small></a></li>`; }).join('')}</ul></details>`; }).join('')}</div></div>`;
  },

  async c(id, cid, o = '') {
    const m = M(id), k = m?.ch.findIndex(c => c.id === cid); if (!m || k < 0) return V.matieres();
    const d = await charge(id), c = d.ch[k], cle = `${id}-${cid}`, ap = m.ch[k + 1], base = `#c-${cle}`;
    const O = [['', 'Cours'], ['resume', 'Résumé'], ...(c.k.length ? [['cartes', 'Cartes']] : []), ...(c.q.length ? [['qcm', 'QCM']] : []), ...(c.x.length ? [['exercices', 'Exercices']] : [])]; if (!O.some(x => x[0] === o)) o = '';
    vue.innerHTML = `<div ${mat(id)}><section class="bandeau petit"><div class="page"><p><a href="#m-${id}">${m.t}</a>, ${c.g}</p><h1>${c.t}</h1>${c.a ? `<p>${c.a}</p>` : ''}</div></section>
      <nav class="onglets" aria-label="Parties du chapitre">${O.map(([x, t]) => `<a href="${base}${x ? '-' + x : ''}" ${x === o ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav><div class="page" id="zone"></div></div>`;
    const z = $('#zone'), su = () => S.c[cle], tache = r => (S.auj?.l ?? []).find(x => x.m === id && x.x === cid && x.k === r);
    const appr = () => { if (!su()) S.c[cle] = { d: auj(), n: 0, l: auj() }; S.f[`a:${cle}`] = auj(); if (tache('revoir')) valider(tache('revoir')); actif(); };
    const suite = ap ? `<a class="btn" href="#c-${id}-${ap.id}">Chapitre suivant</a>` : `<a class="btn" href="#m-${id}-examen">Passer à l'examen</a>`, jour = '<a class="btn plein" href="#aujourdhui">Retour à ma séance</a>';
    if (o === '') {
      z.innerHTML = `<div class="lecture"><article class="cours">${c.c.map(([t, h], i) => `<section id="s${i}"><h2>${t}</h2>${h}</section>`).join('')}${c.pg ? `<p class="info">Dans ton livre : p. ${c.pg}.</p>` : ''}<div class="rang">${c.q.length ? `<a class="btn plein" href="${base}-qcm">Passer au QCM</a>` : ''}<button type="button" class="btn ${c.q.length ? '' : 'plein'}" id="su"></button>${su() ? suite : ''}</div></article>${c.c.length > 2 ? `<aside><h2>Dans ce cours</h2>${c.c.map(([t], i) => `<button type="button" class="lien" data-s="${i}">${t.replace(/<[^>]+>/g, '')}</button>`).join('')}</aside>` : ''}</div>`;
      const b = $('#su'), et = () => b.textContent = su() ? 'Appris (annuler)' : 'Je connais ce chapitre'; et();
      b.onclick = () => { if (su()) { delete S.c[cle]; delete S.f[`a:${cle}`]; sauve(); } else appr(); et(); };
      $$('[data-s]', z).forEach(x => x.onclick = () => $('#s' + x.dataset.s).scrollIntoView());
    }
    if (o === 'resume') z.innerHTML = `<div class="cours"><h2>À savoir par cœur</h2><ul class="cles">${c.r.map(x => `<li>${x}</li>`).join('')}</ul>${c.k.length ? `<details><summary>Le vocabulaire (${c.k.length})</summary><div><dl>${c.k.map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl></div></details>` : ''}</div>`;
    if (o === 'cartes') { const l = cartesDe(id, [c]); cartes(z, mix(l).sort((a, b) => (S.k[a.id]?.[1] ?? 0) - (S.k[b.id]?.[1] ?? 0)).slice(0, 20), suite); }
    if (o === 'qcm') { const l = mix(questions(id, d, [cid])); quiz(z, l.slice(0, 12), { retour: jour, fin: pc => { S.s[cle] = Math.max(+S.s[cle] || 0, pc); if (pc >= 70) appr(); else actif(); return `<p>${pc >= 70 ? 'Le chapitre est coché dans ton planning.' : 'Il faut 70 % pour valider le chapitre.'} ${l.length > 12 ? `${l.length} questions au total : les autres sortiront aux prochains essais.` : ''}</p>${pc >= 70 ? '' : `<p><a href="${base}">Relire le cours</a></p>`}`; } }); }
    if (o === 'exercices') exercices(z, id, c, d);
    brancher(z);
  },

  async p(id, pid) {
    const m = M(id), k = m?.p.findIndex(x => x.id === pid); if (!m || k < 0) return V.matieres();
    const d = await charge(id), x = d.p[k], cle = `${id}-${pid}`; let reste = (x.min || 0) * 60, tot = reste, fin = 0;
    vue.innerHTML = `<div ${mat(id)}><section class="bandeau petit"><div class="page"><p><a href="#m-${id}-examen">${m.t}</a>, ${x.g}</p><h1>${x.t}</h1>${x.a ? `<p>${x.a}</p>` : ''}</div></section>${x.min ? '<div class="chrono"><div class="page"><b id="temps" role="timer"></b><button type="button" class="btn" id="go">Démarrer</button><button type="button" class="btn" id="zero">Remettre à zéro</button></div></div>' : ''}
      <div class="page cours">${x.voix ? `<div class="rang"><button type="button" class="btn plein" id="voix">${HP}Écouter le dialogue</button></div>` : ''}${x.s.map(([t, h]) => `<section><h2>${t}</h2>${h}</section>`).join('')}${x.i ? `<section><h2>${x.i[0][1] ? 'À toi' : 'Ta fiche'}</h2>${x.i.map((q, n) => question(`${cle}-${n}`, q, x.copie ? 0 : n + 1)).join('')}</section>` : ''}<div id="zone"></div>
      ${x.copie ? '<div class="rang"><button type="button" class="btn plein" id="copie">Copier ma fiche</button><span id="msg" role="status"></span></div>' : ''}${x.fin ? `<label class="coche"><input type="checkbox" id="fait" ${S.p[cle] ? 'checked' : ''}><span>C'est fait, retire-le de mon planning</span></label>` : ''}</div></div>`;
    const z = $('#zone'); brancher(vue);
    if (x.q) { const l = x.q.map((q, i) => ({ ...q, id: `${id}-${pid}-${i}`, m: id })); z.innerHTML = `<h2>${x.id === 'oeuvres' ? 'Le jeu' : 'Questions'}</h2><button type="button" class="btn plein" id="jeu">Commencer, ${pl(x.ordre ? l.length : Math.min(10, l.length), 'question')}</button>`; $('#jeu').onclick = () => { quiz(z, x.ordre ? l : mix(l).slice(0, 10), {}); z.scrollIntoView(); }; }
    if (x.k) cartes(z, mix(cartesDe(id, [x])));
    if ($('#fait')) $('#fait').onchange = e => valider({ id: `p:${cle}`, k: 'examen', m: id, x: pid }, e.target.checked);
    if (x.copie) $('#copie').onclick = async () => { const t = x.t + '\n\n' + x.i.map((q, n) => texte(q[0].split('<br>')[0]) + '\n' + (S.w[`${cle}-${n}`] || '(à compléter)')).join('\n\n'); try { await navigator.clipboard.writeText(t); $('#msg').textContent = 'Fiche copiée.'; } catch { $('#msg').textContent = 'La copie est bloquée : sélectionne ton texte à la main.'; } };
    if (x.voix) { let on = false; const b = $('#voix'), stop = () => { on = false; b.innerHTML = HP + 'Écouter le dialogue'; }; b.onclick = () => { if (on) { tais(); return stop(); } on = true; b.innerHTML = 'Arrêter'; dis(x.voix, stop); }; if (!window.speechSynthesis) b.replaceWith('Ton navigateur ne sait pas lire à voix haute : utilise la transcription.'); }
    if (x.min) {
      const aff = () => { const h = Math.floor(reste / 3600), n = Math.floor(reste % 3600 / 60), s = String(reste % 60).padStart(2, '0'); $('#temps').textContent = reste ? (h ? h + ':' + String(n).padStart(2, '0') : n) + ':' + s : 'Temps écoulé'; };
      const stop = () => { clearInterval(tic); tic = 0; if ($('#go')) $('#go').textContent = reste === tot ? 'Démarrer' : 'Reprendre'; }; aff();
      $('#go').onclick = () => { if (tic) return stop(); if (!reste) reste = tot; fin = Date.now() + reste * 1000; $('#go').textContent = 'Pause'; tic = setInterval(() => { reste = Math.max(0, Math.round((fin - Date.now()) / 1000)); aff(); if (!reste) stop(); }, 250); };
      $('#zero').onclick = () => { reste = tot; stop(); aff(); };
    }
  },

  entrainement() {
    const k = dues().length, e = Object.keys(S.e).length, vu = SOMMAIRE.some(appris);
    vue.innerHTML = `<div class="page"><h1>S'entraîner</h1><ul class="liste grande"><li><a href="#eclair"><span>Révision éclair</span><small>Même pour deux minutes</small></a></li><li><a href="#cartes-dujour"><span>Cartes du jour</span><small>${k ? `${k} à revoir` : 'Rien à revoir'}</small></a></li><li><a href="#erreurs"><span>Mes erreurs</span><small>${e ? `${e} à corriger` : 'Aucune pour l\'instant'}</small></a></li></ul>
      <h2>15 questions mélangées</h2><p class="info">${vu ? 'Tirées en priorité des chapitres que tu as appris.' : 'Tirées de toute la matière.'}</p><ul class="puces choixm">${SOMMAIRE.map(m => `<li ${mat(m.id)}><a href="#q-${m.id}"><i class="puce"></i>${m.t}</a></li>`).join('')}</ul>
      <h2>Calculs à l'infini</h2><p class="info">De nouveaux chiffres à chaque fois, avec la méthode.</p><ul class="puces choixm">${SOMMAIRE.filter(m => m.calc).map(m => `<li ${mat(m.id)}><a href="#calculs-${m.id}"><i class="puce"></i>${m.t}</a></li>`).join('')}</ul></div>`;
  },
  async q(id) {
    const m = M(id); if (!m) return V.entrainement(); const d = await charge(id), l = questions(id, d), vu = l.filter(q => S.c[`${id}-${q.ch}`]);
    vue.innerHTML = `<div class="page etroit"><h1>${m.t}</h1><div id="zone"></div></div>`;
    quiz($('#zone'), mix(vu.length >= 15 ? vu : l).slice(0, 15), { retour: '<a class="btn plein" href="#aujourdhui">Retour à ma séance</a>', fin: () => { const x = (S.auj?.l ?? []).find(y => y.id === 'q:' + id); if (x) valider(x); return ''; } });
  },
  async erreurs() {
    const ids = Object.keys(S.e), ms = [...new Set(ids.map(i => i.split('-')[0]))].filter(M); vue.innerHTML = '<div class="page etroit"><h1>Mes erreurs</h1><div id="zone"></div></div>';
    const l = (await Promise.all(ms.map(async m => { const d = await charge(m); return [...questions(m, d), ...d.p.flatMap(p => (p.q ?? []).map((q, i) => ({ ...q, id: `${m}-${p.id}-${i}`, m })))]; }))).flat().filter(q => S.e[q.id]);
    if (l.length) quiz($('#zone'), mix(l).slice(0, 20), { retour: '<a class="btn plein" href="#aujourdhui">Retour à ma séance</a>' }); else $('#zone').innerHTML = '<p>Rien à corriger. Les questions que tu rates arrivent ici, et en repartent dès que tu réponds juste.</p><a class="btn plein" href="#entrainement">M\'entraîner</a>';
  },
  async cartes() {
    const ids = new Set(dues()), ms = [...new Set([...ids].map(i => i.split('-')[0]))].filter(M); vue.innerHTML = '<div class="page etroit"><h1>Cartes du jour</h1><div id="zone"></div></div>';
    const l = (await Promise.all(ms.map(async m => { const d = await charge(m); return cartesDe(m, [...d.ch, ...d.p]); }))).flat().filter(c => ids.has(c.id));
    if (l.length) cartes($('#zone'), mix(l).slice(0, 25), '<a class="btn plein" href="#aujourdhui">Retour à ma séance</a>'); else $('#zone').innerHTML = '<p>Rien à revoir aujourd\'hui. Les cartes que tu apprends dans un chapitre reviennent ici au bon moment.</p><a class="btn plein" href="#matieres">Choisir un chapitre</a>';
  },
  calculs(id) {
    const m = M(id), C = window.CALC?.[id]; if (!C) return V.entrainement(); let serie = 0, der = -1;
    vue.innerHTML = `<div class="page etroit" ${mat(id)}><h1>Calculs</h1><p><a href="#m-${id}-examen">${m.t}</a></p><label for="type"><b>Type de calcul</b></label><select id="type"><option value="">Tout mélanger</option>${C.map((c, i) => `<option value="${i}">${c.n}</option>`).join('')}</select><div id="zone"></div>
      ${id === 'digital' ? '' : `<details><summary>Calculateur de prix</summary><div><div class="dates">${[['pa', 'Prix d\'achat HT (€)', 70], ['pv', 'Prix de vente HT (€)', 99], ['tva', 'TVA (%)', 20]].map(([i, t, v]) => `<label><span>${t}</span><input id="${i}" inputmode="decimal" value="${v}"></label>`).join('')}</div><dl class="res" id="res" aria-live="polite"></dl></div></details>`}</div>`;
    const pose = foc => {
      const t = $('#type').value; let i; if (t === '') do i = Math.floor(Math.random() * C.length); while (i === der && C.length > 1); else i = +t; der = i; const c = C[i], x = c.g(); let fait = false;
      $('#zone').innerHTML = `<form class="quiz"><div class="avance"><span>${c.n}${serie ? `. ${pl(serie, 'juste')} d'affilée` : ''}</span></div><p class="question">${x.q}</p><div class="ecrire"><input id="rep" autocomplete="off" aria-label="Ta réponse" placeholder="Ta réponse"><b>${x.u}</b></div><div class="retour" aria-live="polite"></div><div class="rang"><button class="btn plein">Vérifier</button></div></form>`;
      const f = $('#zone form'), r = $('#rep'); if (foc) r.focus({ preventScroll: true });
      f.onsubmit = e => { e.preventDefault(); if (fait) return pose(true); const v = nombre(r.value); if (isNaN(v)) { $('.retour', f).innerHTML = '<p>Écris un nombre, par exemple 12,5.</p>'; return; }
        fait = true; const ok = juste(v, x.r, x.tol); serie = ok ? serie + 1 : 0; actif(); r.readOnly = true; $('.retour', f).innerHTML = `<div class="verdict ${ok ? 'ok' : 'ko'}"><b>${ok ? 'Exact.' : 'Voici la méthode.'}</b> Réponse : ${(+x.r.toFixed(2)).toLocaleString('fr-FR')} ${x.u}<p>${x.s}</p><p><a href="#c-${id}-${c.ch}">Revoir le chapitre</a></p></div>`; $('button', f).textContent = 'Calcul suivant'; $('button', f).focus({ preventScroll: true }); };
    };
    $('#type').onchange = () => pose(); pose();
    if ($('#pa')) { const E = x => x.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }), N = x => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 }), f = () => { const [a, v, t] = ['pa', 'pv', 'tva'].map(i => nombre($('#' + i).value)); $('#res').innerHTML = a > 0 && v > 0 && t >= 0 ? [['Prix TTC', E(v * (1 + t / 100))], ['Marge', E(v - a)], ['Taux de marge', N((v - a) / a * 100) + ' %'], ['Taux de marque', N((v - a) / v * 100) + ' %'], ['Coefficient', N(v * (1 + t / 100) / a)]].map(([k, y]) => `<div><dt>${k}</dt><dd>${y}</dd></div>`).join('') : '<div><dt>Remplis les trois cases avec des nombres positifs.</dt></div>'; }; ['pa', 'pv', 'tva'].forEach(i => $('#' + i).oninput = f); f(); }
  },

  async recherche() {
    vue.innerHTML = '<div class="page etroit"><h1>Rechercher</h1><label for="q" class="cache">Chercher dans tous les cours</label><input id="q" type="search" placeholder="Une notion, un sigle, un auteur…" autocomplete="off"><div id="zone" aria-live="polite"><p class="info">Cherche dans les six matières à la fois.</p></div></div>';
    const q = $('#q'); q.value = cherche; q.focus();
    const idx = Promise.all(SOMMAIRE.map(async m => { const d = await charge(m.id); return d.idx ??= [...d.ch.flatMap(c => [{ t: c.t, x: c.a || c.r[0] || '', h: `#c-${m.id}-${c.id}`, p: 6 }, ...c.k.map(k => ({ t: k[0], x: k[1], h: `#c-${m.id}-${c.id}-resume`, p: 3 })), ...c.c.map(([t, h]) => ({ t, x: h, h: `#c-${m.id}-${c.id}`, p: 1 }))]), ...d.p.map(p => ({ t: p.t, x: p.s.map(s => s[0] + ' ' + s[1]).join(' '), h: `#p-${m.id}-${p.id}`, p: 2 }))].map(o => { const t = texte(o.t), x = texte(o.x); return { ...o, t, x, m, a: simple(t), b: simple(x) }; }); })).then(l => l.flat());
    const go = async () => {
      cherche = q.value; const w = simple(q.value).split(/\s+/).filter(x => x.length > 1), z = $('#zone'); if (!w.length) return;
      const l = await idx; if (q.value !== cherche || !z.isConnected) return;
      const r = l.map(o => ({ o, s: w.every(y => o.a.includes(y) || o.b.includes(y)) ? o.p + w.reduce((s, y) => s + (o.a.startsWith(y) ? 14 : o.a.includes(y) ? 8 : 0), 0) : 0 })).filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 20);
      z.innerHTML = r.length ? `<ul class="trouve">${r.map(({ o }) => { const i = Math.max(0, o.b.indexOf(w[0]) - 50); return `<li ${mat(o.m.id)}><a href="${o.h}"><small><i class="puce"></i>${o.m.t}</small><b>${esc(o.t)}</b><span>${i ? '…' : ''}${esc(o.x.slice(i, i + 150))}${o.x.length > i + 150 ? '…' : ''}</span></a></li>`; }).join('')}</ul>` : '<p>Aucun résultat. Essaie un mot plus court ou un synonyme.</p>';
    };
    let t = 0; q.oninput = () => { clearTimeout(t); t = setTimeout(go, 150); }; if (cherche) go();
  }
};
let moisP = '', prioO = false, butO = false, reveil = null, tic = 0, cherche = '', tour = 0, fini = 0;

/* ---------- Navigation ---------- */
async function route(haut = true) {
  const h = location.hash.slice(1); if (h === 'vue') return;
  touche = null; clearInterval(tic); tic = 0; tais(); reveil?.release?.(); reveil = null; const n = ++tour, [v, a, b, c] = h.split('-'), nom = Object.hasOwn(V, v) ? v : 'aujourdhui';
  const menu = { m: 'matieres', c: 'matieres', p: 'matieres', q: 'entrainement', erreurs: 'entrainement', cartes: 'entrainement', calculs: 'entrainement', eclair: 'entrainement', sauvegarde: 'planning' }[nom] ?? nom;
  $$('.haut a').forEach(x => x.hash === '#' + menu && !x.classList.contains('logo') ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  if (haut) scrollTo(0, 0);
  try { await V[nom](a, b, c); } catch (e) { console.error(e); if (n === tour) vue.innerHTML = '<div class="page"><h1>Cette page n\'a pas pu s\'ouvrir</h1><p>Vérifie ta connexion, puis recharge la page.</p><a class="btn plein" href="#aujourdhui">Retour à ma séance</a></div>'; }
  /* Une page plus récente a été demandée : on ne la redessine que si celle-ci vient de l'écraser. */
  if (n !== tour) return fini === tour ? route(haut) : undefined; fini = n;
  document.title = (nom === 'aujourdhui' ? '' : texte($('h1', vue)?.innerHTML ?? '') + ', ') + 'Révisions BTS NDRC';
  if (haut && nom !== 'recherche') vue.focus({ preventScroll: true });
}
addEventListener('hashchange', () => route());
if (DISTANT && lien2.code && !window.claude) brancherDistant(lien2.code);
document.addEventListener('keydown', e => { if (touche && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey) touche(e); });
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; if (a.hash === '#vue') { e.preventDefault(); vue.focus(); } else if (a.hash === location.hash) { e.preventDefault(); route(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.auj && S.auj.d !== auj() && /^#?(|aujourdhui|planning)$/.test(location.hash)) route(false); });
route(false);
}
