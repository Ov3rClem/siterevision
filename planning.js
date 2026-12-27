/* Calcul du planning. Fonctions pures : un état en entrée, une liste de jours en sortie.
   Les jours sont des numéros entiers (nombre de jours depuis 1970, heure locale). */
window.Plan = (() => {
  const num = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const deIso = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
  const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const sem = n => (new Date(n * 864e5).getUTCDay() + 6) % 7; // 0 = lundi
  const SPRINT = 21, ECARTS = [10], REVOIR = 10;

  /* La date d'un oral ou d'un écrit non confirmé est une hypothèse, à corriger dans les réglages. */
  const DATES = { culture: '2027-05-11', cejm: '2027-05-12', anglais: '2027-05-10', nego: '2027-05-10', digital: '2027-05-10', reseau: '2027-05-10' };
  const CONNUES = ['culture', 'cejm'];
  /* Matières prioritaires, mois par mois : leurs chapitres passent avant tous les autres. */
  const GENERAL = ['culture', 'anglais', 'cejm'];
  const reglages = () => ({ min: 60, jours: [0, 1, 2, 3, 4], dates: { ...DATES }, prio: { '2026-12': [...GENERAL], '2027-01': [...GENERAL] } });
  const mois = n => iso(n).slice(0, 7);

  /* etat : { c: chapitres appris {id:{d,n,l}}, p: pages faites, off: jours libres, cfg } */
  function calculer(somm, etat, debut, min = etat.cfg.min) {
    const { cfg } = etat, jours = [], ex = {}, reste = {}, fin = {}, rev = [], vus = {};
    const actives = somm.filter(m => { ex[m.id] = deIso(cfg.dates[m.id] || DATES[m.id]); return ex[m.id] > debut; });
    if (!actives.length) return { jours, reste: 0, finCours: null, premier: null };
    for (const m of actives) {
      reste[m.id] = m.ch.filter(c => !etat.c[`${m.id}-${c.id}`]).map(c => ({ ...c, m: m.id }));
      fin[m.id] = m.p.filter(p => p.fin && !etat.p[`${m.id}-${p.id}`]).map(p => ({ ...p, m: m.id }));
      for (const c of m.ch) { const s = etat.c[`${m.id}-${c.id}`]; if (s && (s.n || 0) < ECARTS.length) rev.push({ m: m.id, c, n: s.n || 0, du: (s.l || s.d) + ECARTS[s.n || 0] }); }
      vus[m.id] = 0;
    }
    const dernier = Math.max(...actives.map(m => ex[m.id])); let finCours = null;
    for (let j = debut; j < dernier; j++) {
      if (!cfg.jours.includes(sem(j)) || etat.off[j]) continue;
      const l = []; let t = 0;
      const mettre = (x, d) => { l.push({ ...x, min: d }); t += d; };
      /* 1. Dans les trois dernières semaines, les entraînements d'examen de la matière. */
      const proches = actives.filter(m => ex[m.id] > j && ex[m.id] - j <= SPRINT && fin[m.id].length).sort((a, b) => fin[b.id].length - fin[a.id].length);
      for (const m of proches) { const p = fin[m.id][0]; if (t && t + p.fin > min + 10) continue; fin[m.id].shift(); mettre({ id: `p:${m.id}-${p.id}`, k: 'examen', m: m.id, x: p.id, t: p.t }, p.fin); }
      /* 2. Nouveaux chapitres : d'abord la matière la plus en retard sur sa date, deux matières au plus par jour. */
      const prises = new Set(), prio = cfg.prio?.[mois(j)] ?? [];
      const apprendre = () => {
        const ouvertes = actives.filter(m => ex[m.id] > j && reste[m.id].length), tete = ouvertes.filter(m => prio.includes(m.id));
        const cand = (tete.length ? tete : ouvertes).filter(m => (prises.size < 2 || prises.has(m.id)) && (!t || t + reste[m.id][0].min <= min + 5))
          .map(m => ({ m, s: reste[m.id].reduce((a, c) => a + c.min, 0) / Math.max(1, ex[m.id] - SPRINT - j) * (prises.has(m.id) ? .5 : 1) })).sort((a, b) => b.s - a.s);
        if (!cand.length) return false;
        const m = cand[0].m, c = reste[m.id].shift(); prises.add(m.id);
        mettre({ id: `a:${m.id}-${c.id}`, k: 'apprendre', m: m.id, x: c.id, t: c.t }, c.min);
        rev.push({ m: m.id, c, n: 0, du: j + ECARTS[0] }); finCours = j; return true;
      };
      /* 3. Revoir ce qui a été appris. Quand les rappels s'accumulent, ils passent avant les nouveautés. */
      const revoir = max => {
        rev.sort((a, b) => a.du - b.du);
        for (let i = 0, n = 0; i < rev.length && n < max && t + REVOIR <= min + 5;) {
          const r = rev[i]; if (r.du > j) break; rev.splice(i, 1); if (ex[r.m] <= j) continue;
          mettre({ id: `r:${r.m}-${r.c.id}`, k: 'revoir', m: r.m, x: r.c.id, t: r.c.t }, REVOIR); n++;
          if (r.n + 1 < ECARTS.length) rev.push({ ...r, n: r.n + 1, du: j + ECARTS[r.n + 1] });
        }
      };
      if (rev.filter(r => r.du <= j).length > 8) revoir(4);
      if (t < min) apprendre();
      revoir(2);
      while (t < min && apprendre());
      if (min - t >= REVOIR) revoir(3);
      /* 4. S'il reste de la place : des questions mélangées. */
      if (t <= min - 15 || !l.length) {
        const m = actives.filter(m => ex[m.id] > j).sort((a, b) => prio.includes(b.id) - prio.includes(a.id) || vus[a.id] - vus[b.id] || ex[a.id] - ex[b.id])[0];
        if (m) { vus[m.id]++; mettre({ id: `q:${m.id}`, k: 'melange', m: m.id, t: '15 questions mélangées' }, 15); }
      }
      jours.push({ j, l, t });
    }
    return { jours, reste: Object.values(reste).reduce((a, l) => a + l.length, 0), finCours, premier: Math.min(...actives.map(m => ex[m.id])) };
  }

  /* Durée la plus courte qui permet de tout voir avant les trois dernières semaines. */
  function conseil(somm, etat, debut) {
    for (let m = 30; m <= 240; m += 15) { const r = calculer(somm, etat, debut, m); if (!r.reste && (!r.finCours || r.finCours <= r.premier - 14)) return m; }
    return null;
  }
  return { num, deIso, iso, sem, mois, DATES, CONNUES, reglages, calculer, conseil };
})();
