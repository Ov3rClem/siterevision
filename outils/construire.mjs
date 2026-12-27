/* Rassemble le contenu des six sites dans le dossier donnees/ (un fichier par matière).
   À relancer seulement si le contenu d'un des six sites change :  node outils/construire.mjs "dossier des six sites"
   Les six sites d'origine sont lus, jamais modifiés. */
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const ICI = join(dirname(fileURLToPath(import.meta.url)), '..'), R = process.argv[2] ?? join(ICI, '..');
const lire = (...p) => readFileSync(join(R, ...p), 'utf8');
const charge = (fichiers, noms) => { const c = { console }; c.window = c; vm.createContext(c); return vm.runInContext(fichiers.join('\n;\n') + `\n;({${noms.join(',')}})`, c); };
const esbuild = createRequire(join(R, 'Site CEJM', 'package.json'))('esbuild');
const module = async (code, dossier, alias) => {
  const r = await esbuild.build({ stdin: { contents: code, resolveDir: dossier, loader: 'ts' }, bundle: true, format: 'esm', write: false, alias, platform: 'node' });
  return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
};

/* ---------- petits outils ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const p = t => `<p>${t}</p>`;
const ul = l => l.length ? `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
const tab = (h, l) => `<table class="stack"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${l.map(r => `<tr>${r.map((x, i) => `<td data-l="${String(h[i] ?? '').replace(/<[^>]+>/g, '').replace(/"/g, '&quot;')}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const det = (t, h) => `<details><summary>${t}</summary><div>${h}</div></details>`;
const mots = h => h.replace(/<[^>]+>/g, ' ').split(/\s+/).length;
const qcm = (q, o, e, plus = {}) => ({ q, o: o.map((x, i) => Array.isArray(x) ? x : [x, i === 0 ? 1 : 0]), e, ...plus });
const matieres = [];
const matiere = m => { m.ch.forEach(c => {
  c.r ??= []; c.k ??= []; c.q ??= []; c.x ??= [];
  c.min = Math.max(20, Math.min(60, Math.round((mots(c.c.map(s => s[1]).join(' ')) / 110 + c.q.length * .4 + 5) / 5) * 5));
}); matieres.push(m); };

/* ---------- Réseaux (E6) ---------- */
{
  const d = ['ligne1', 'ligne2', 'ligne3', 'oral'].map(f => lire('Animation réseau', 'js', f + '.js'));
  const { FICHES, ORAL } = charge(d, ['FICHES', 'ORAL']);
  const G = ['Réseau de distributeurs', 'Réseau de partenaires', 'Réseau de vente directe'];
  matiere({
    id: 'reseau', t: 'Animation de réseaux', long: 'Relation client et animation de réseaux', ep: 'E6', forme: 'Oral de 30 min', calc: 1,
    ch: FICHES.map(f => ({ id: 'f' + f.n, g: G[f.l - 1], t: f.t, a: f.h, pg: f.p, r: f.r, c: f.c, k: f.k, q: f.q.map(q => qcm(...q)), x: f.x.map(x => ({ t: x.t, s: x.e, i: x.q })) })),
    p: [
      { id: 'oral', g: "L'oral E6", t: 'Se préparer à l\'oral E6', fin: 45, min: 10, s: [
        ['Le déroulement', p('Coefficient 3, 30 minutes en tout. Trois fiches descriptives, une par type de réseau, dont au moins une expérience réelle.') + tab(['Situation', 'Ce que tu fais'], [['A, 15 min', 'Tu présentes pendant <b>10 minutes maximum</b> une expérience réelle vécue dans un réseau, au choix. L\'entretien dure 5 minutes maximum.'], ['B, 15 min', 'Tu présentes <b>brièvement</b> tes autres expériences, puis la commission demande des approfondissements.']]) + '<p class="warn"><b>Attention</b> Certains sites annoncent encore 40 minutes : c\'est l\'ancienne version. En CCF, les deux situations ont lieu séparément pendant la 2<sup>e</sup> année ; en épreuve ponctuelle, elles s\'enchaînent. Fais confirmer dates et consignes par ton professeur. Un dossier absent, en retard ou non signé peut être déclaré non conforme.</p>'],
        ['Tes 10 minutes, étape par étape', tab(['Minute', 'Étape', 'Conseil'], ORAL.temps.map(t => [t[0], `<b>${t[1]}</b>`, t[2]]))],
        ['Les questions du jury', p('Réponds à voix haute, puis ouvre la piste.') + ORAL.jury.map(j => det(j[1], p(j[2]))).join('')],
        ['Sept réflexes qui rassurent un jury', ul(['Choisir des missions variées qui couvrent toutes les compétences.', 'Savoir dessiner le réseau et y situer ta place.', 'Observer l\'entreprise avec les notions du cours en tête.', 'Être factuel : dates, chiffres, rôles.', 'Employer le vocabulaire professionnel : DN, référencement, VDI, taux de transformation.', 'Montrer un diaporama clair, avec peu de texte.', 'Apporter de vrais documents : planogramme, bon de commande, tableau de bord.'])]] },
      ...ORAL.types.map((t, n) => ({ id: 'fiche' + (n + 1), g: "L'oral E6", t: 'Ma fiche : ' + t.toLowerCase(), fin: 45, copie: 1, s: [['À savoir', p('Rédige ton brouillon ici, puis recopie-le dans le modèle officiel fourni par ton établissement.') + p(ORAL.exemples[n])]], i: ORAL.fiche.map(([, a, b]) => [`<b>${a}</b><br>${b}`, '']) }))]
  });
}

/* ---------- Digitalisation (E5) ---------- */
{
  const d = ['bloc1', 'bloc2', 'bloc3', 'outils'].map(f => lire('Digitalisation relation client', 'js', 'data', f + '.js'));
  const { FICHES, BLOCS, FORMULES, SUJETS, PRATIQUE, PLANNING } = charge(d, ['FICHES', 'BLOCS', 'FORMULES', 'SUJETS', 'PRATIQUE', 'PLANNING']);
  matiere({
    id: 'digital', t: 'Digitalisation', long: 'Relation client à distance et digitalisation', ep: 'E5', forme: 'Écrit de 3 h et pratique de 40 min', calc: 1, planning: PLANNING,
    ch: FICHES.map(f => ({ id: 'f' + f.id, g: BLOCS[f.b - 1].t, t: f.t, a: f.lead, pg: f.p, r: f.key, c: f.c, k: f.defs, q: f.q.map(q => qcm(...q)), x: f.ex.map(e => ({ t: e.t, s: e.s, i: [['', e.c]], h: [e.h], n: e.n, planning: e.planning ? 1 : undefined })) })),
    p: [
      { id: 'epreuve', g: "L'épreuve E5", t: 'L\'épreuve et la pratique sur poste', fin: 30, s: [
        ['Le déroulement', tab(['Partie', 'Contenu'], [['Écrit, 3 h', 'Une étude de cas avec annexes, des calculs, une réflexion structurée'], ['Pratique, 40 min', 'WordPress ou PrestaShop, en ligne avec un contexte'], ['Coefficient 4', 'Pour l\'ensemble. Vérifie ta convocation : ces modalités peuvent évoluer']])],
        ['À l\'écrit', ul(['Lis toutes les annexes avant de répondre et surligne les chiffres.', 'Écris la formule, le calcul, le résultat, l\'unité, puis une phrase de commentaire.', 'Utilise des tableaux et des tirets : une copie aérée se lit mieux.', 'Place une notion juridique (RGPD, rétractation, opt-in) quand elle est utile.', 'Ne néglige jamais la question de réflexion : elle pèse lourd.', 'Garde dix minutes pour relire l\'orthographe.'])],
        ['À la pratique', ul(['Attends-toi à 3 à 5 questions : des manipulations et au moins une rédaction.', 'Phrases courtes, ton professionnel, zéro faute.', 'Illustre toujours tes contenus.', 'Enregistre et vérifie le résultat côté visiteur.', 'Sois prêt à expliquer et justifier tes choix devant l\'examinateur.'])],
        ...PRATIQUE.map(([t, x, l]) => [t, p(x + '. Les noms des menus changent légèrement selon les versions.') + l.map(([q, e]) => det(q, `<ol>${e.map(y => `<li>${y}</li>`).join('')}</ol>`)).join('')])] },
      ...SUJETS.map((s, n) => ({ id: s.id, g: "L'épreuve E5", t: s.t, a: s.d, fin: n ? undefined : 180, min: 180, s: [['Contexte et annexes', s.ctx], ...(s.note ? [['À noter', s.note]] : [])], i: s.q.map(([n, pts, q, c]) => [`<b>${n}</b><br>${q}`, c, pts]) })),
      { id: 'formules', g: 'À portée de main', t: 'Toutes les formules', fin: 20, s: FORMULES.map(([t, l]) => [t, tab(['Indicateur', 'Calcul', 'Fiche'], l.map(([a, b, f]) => [a, b, `<a href="#c-digital-f${f}-cours">${f}</a>`]))]) }]
  });
}

/* ---------- Négociation-vente (E4) ---------- */
{
  const d = ['base', 'bloc1', 'bloc2', 'bloc3-4', 'oral'].map(f => lire('Négo vente', 'contenu', f + '.js'));
  const { CH, BLOCS, FORMULES, ORAL } = charge(d, ['CH', 'BLOCS', 'FORMULES', 'ORAL']);
  matiere({
    id: 'nego', t: 'Négociation-vente', long: 'Relation client et négociation-vente', ep: 'E4', forme: 'Oral et simulation', calc: 1,
    ch: [...CH].filter(Boolean).map(c => ({ id: 'f' + c.n, g: BLOCS[c.bloc].nom, t: c.titre, a: c.accroche, r: c.r, c: c.c, k: c.f, q: c.q.map(q => qcm(...q)), x: c.e.map(([t, s, k]) => ({ t, s, i: [['', k]] })) })),
    p: [
      { id: 'oral', g: "L'oral E4", t: 'Se préparer à l\'oral E4', fin: 40, s: [
        ['Le déroulement', p('Tu présentes tes activités de stage et tu joues une simulation. Voici l\'épreuve ponctuelle selon ton livre.') + tab(['Moment', 'Durée', 'Contenu'], ORAL.temps.map(([a, b, c]) => [a, b + ' min', c])) + '<p class="warn"><b>À vérifier</b> En contrôle en cours de formation (CCF), l\'organisation est différente : deux situations d\'évaluation à des moments distincts. Demande à ton prof ta modalité exacte.</p>'],
        ['Ce que le jury regarde', ORAL.criteres.map(([t, l]) => `<h3>${t}</h3>${ul(l)}`).join('')],
        ['Les questions qui reviennent', p('Réponds à voix haute en moins d\'une minute, puis ouvre le conseil.') + ORAL.jury.map(([q, r]) => det(q, p(r))).join('')],
        ['Tes deux fiches d\'activité', ul(['<b>Avant</b> : contexte, enjeux, qui est concerné, objectifs chiffrés (idéal et repli).', '<b>Pendant</b> : chaque étape, avec le pourquoi, le comment et les outils utilisés.', '<b>Après</b> : résultats comparés aux objectifs, difficultés, ce que tu referais autrement.', '<b>Preuves</b> : tableau de bord, e-mail envoyé, photos, script. Le jury aime ce qui est vrai et vécu.'])]] },
      ...ORAL.simulations.map((s, i) => ({ id: 'simu' + (i + 1), g: "Simulations à jouer", t: s.titre, a: s.type, fin: 30, min: s.minutes, s: [
        ['Ta fiche-sujet', tab(['', ''], s.candidat.map(([a, b]) => [`<b>${a}</b>`, b]))],
        ['Le rôle du client', det('À lire seulement par ton partenaire', ul(s.client))],
        ['Auto-évaluation', p('Coche ce que tu as vraiment fait.') + s.grille.map(g => `<label class="coche"><input type="checkbox"><span>${g}</span></label>`).join('')],
        ['Débrief', det('Voir le débrief', p(s.debrief))]] })),
      { id: 'formules', g: 'À portée de main', t: 'Toutes les formules', fin: 20, s: [['Formules du programme', FORMULES.map(f => f.html + `<p><a href="#c-nego-f${f.ch}-cours">Chapitre ${f.ch}</a></p>`).join('')]] }]
  });
}

/* ---------- CEJM (E3) ---------- */
{
  const D = join(R, 'Site CEJM');
  const M = await module(`export * from './content/index'; export { themes, domaines } from './content/themes'; export { methode } from './content/methode'; export { dernieresRevisions } from './content/dernieres-revisions'; export { annales, NATURES } from './content/annales';`, D, { '@': D });
  const li = t => esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*\s][^*]*)\*/g, '<i>$1</i>');
  const md = t => {
    const L = t.split('\n'); let h = '';
    for (let i = 0; i < L.length;) {
      const bloc = re => { const a = []; while (i < L.length && re.test(L[i])) a.push(L[i++]); return a; };
      if (!L[i].trim()) i++;
      else if (/^\|/.test(L[i])) { const [t0, ...r] = bloc(/^\|/).map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => li(c.trim()))); h += tab(t0, r); }
      else if (/^- /.test(L[i])) h += ul(bloc(/^- /).map(x => li(x.slice(2))));
      else if (/^\d+\. /.test(L[i])) { const n = parseInt(L[i]); h += `<ol start="${n}">${bloc(/^\d+\. /).map(x => `<li>${li(x.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`; }
      else if (/^> /.test(L[i])) h += `<p class="tip">${li(L[i++].slice(2))}</p>`;
      else h += p(li(L[i++]));
    }
    return h;
  };
  const nf = v => v.toLocaleString('fr-FR');
  const graph = g => {
    const W = 640, H = 260, max = Math.max(...g.points.flatMap(x => x.v), 0) * 1.12, min = Math.min(0, ...g.points.flatMap(x => x.v)), y = v => 220 - (v - min) / (max - min) * 190, pas = 580 / g.points.length, col = ['var(--encre)', 'var(--c)', 'var(--doux)'];
    const x = i => 40 + pas * (i + .5); let s = `<line x1="40" x2="620" y1="${y(0)}" y2="${y(0)}" stroke="var(--trait)"/>`;
    g.series.forEach((n, k) => {
      if (g.type === 'ligne') s += `<polyline fill="none" stroke="${col[k % 3]}" stroke-width="3" points="${g.points.map((q, i) => `${x(i).toFixed(1)},${y(q.v[k]).toFixed(1)}`).join(' ')}"/>`;
      g.points.forEach((q, i) => { const v = q.v[k], l = Math.min(46, pas * .8 / g.series.length), bx = x(i) - l * g.series.length / 2 + k * l;
        s += g.type === 'ligne' ? `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${col[k % 3]}"/>` : `<rect x="${bx + 1}" y="${Math.min(y(v), y(0))}" width="${l - 2}" height="${Math.abs(y(v) - y(0))}" fill="${col[k % 3]}"/>`;
        if (g.series.length === 1) s += `<text x="${x(i)}" y="${y(v) - 9}" text-anchor="middle" font-size="14" fill="var(--encre)">${nf(v)}</text>`; });
    });
    s += g.points.map((q, i) => `<text x="${x(i)}" y="246" text-anchor="middle" font-size="13" fill="var(--doux)">${esc(q.x)}</text>`).join('');
    return `<figure class="graph"><figcaption>${esc(g.titre)} (${esc(g.unite)})</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(g.titre)}">${s}</svg>${g.series.length > 1 ? `<p class="legende">${g.series.map((n, k) => `<span><i style="background:${col[k % 3]}"></i>${esc(n)}</span>`).join('')}</p>` : ''}${det('Voir les chiffres', tab(['', ...g.series.map(esc)], g.points.map(q => [esc(q.x), ...q.v.map(nf)])))}</figure>`;
  };
  const cas = x => `<li><b>${li(x.t)}</b>${x.d ? `<br>${li(x.d)}` : ''}</li>`;
  const schema = s => {
    let h = '';
    if (s.type === 'marche') h = `<svg viewBox="0 0 330 240" role="img" aria-label="Offre et demande"><path d="M40 10V210H320" fill="none" stroke="var(--doux)"/><line x1="66" y1="39" x2="274" y2="191" stroke="var(--c)" stroke-width="3"/><line x1="66" y1="191" x2="274" y2="39" stroke="var(--encre)" stroke-width="3"/><circle cx="170" cy="115" r="6" fill="var(--encre)"/><g font-size="12" fill="var(--encre)"><text x="8" y="18">Prix</text><text x="270" y="228">Quantité</text><text x="280" y="42">Offre</text><text x="262" y="206">Demande</text><text x="140" y="142">Équilibre</text></g></svg><p>Prix trop haut : l'offre dépasse la demande (excédent), le prix baisse. Prix trop bas : la demande dépasse l'offre (pénurie), le prix monte.</p>`;
    else if (s.type === 'matrice') h = `<div class="scroll"><table><thead><tr><th></th>${s.colonnes.map(c => `<th>${li(c)}</th>`).join('')}</tr></thead><tbody>${s.lignes.map((l, i) => `<tr><th>${li(l)}</th><td>${li(s.cases[i * 2])}</td><td>${li(s.cases[i * 2 + 1])}</td></tr>`).join('')}</tbody></table></div>`;
    else h = (s.type === 'etoile' ? `<p class="centre">${li(s.centre)}</p>` : '') + `<ol class="sch ${s.type}">${s.items.map(cas).join('')}</ol>` + (s.type === 'cycle' ? '<p>Puis le cycle recommence.</p>' : '');
    return `<figure class="schema"><figcaption>${li(s.titre)}</figcaption>${h}${s.legende ? `<p>${li(s.legende)}</p>` : ''}</figure>`;
  };
  const quest = q => {
    const b = { q: li(q.q), e: li(q.exp), ...(q.doc ? { doc: `<b>${li(q.doc.titre)}</b>${md(q.doc.texte)}` } : {}) };
    if (q.type === 'vf') return { ...b, o: [['Vrai', +q.vrai], ['Faux', +!q.vrai]], fixe: 1 };
    if (q.type === 'assoc') return { ...b, paires: q.paires.map(x => x.map(li)) };
    if (q.type === 'trous') return { ...b, trous: li(q.texte), mots: q.mots, intrus: q.intrus };
    if (q.type === 'calcul') return { ...b, val: q.val, u: q.unite, tol: q.tol };
    return { ...b, o: q.opts.map(o => [li(o.t), +o.ok, li(o.why)]), ...(q.multi ? { multi: 1 } : {}) };
  };
  const items = l => l.map(q => [li(q.q), md(q.corr) + `<p><b>Barème</b></p>${ul(q.bareme.map(li))}`, q.pts]);
  matiere({
    id: 'cejm', t: 'CEJM', long: 'Culture économique, juridique et managériale', ep: 'E3', forme: 'Écrit de 4 h',
    ch: M.chapitres.map(c => {
      const dans = c.sections.filter(s => s.livre), plus = [...c.sections.filter(s => !s.livre), ...(c.complements ?? [])];
      return { id: c.id, g: M.themes[c.theme - 1].titre, t: c.titre, a: c.question, r: [...c.express, ...c.parCoeur].filter((x, i, a) => a.indexOf(x) === i).map(li),
        c: [...dans.map(s => [li(s.titre), md(s.texte)]),
          ...(plus.length ? [['Pour compléter', plus.map(s => det(li(s.titre), md(s.texte))).join('')]] : []),
          ...(c.schemas.length ? [['En schémas', c.schemas.map(schema).join('') + det('Carte mentale : ' + li(c.carte.centre), tab(['Branche', 'Contenu'], c.carte.branches.map(b => [`<b>${li(b.t)}</b>`, b.items.map(li).join(', ')])))]] : []),
          ...(c.exemples.length ? [['Exemples d\'entreprises', c.exemples.map(x => `<p class="ex"><b>${li(x.entreprise)}${x.fictif ? ' (fictif)' : ''}</b> ${li(x.texte)}</p>`).join('')]] : []),
          ...(c.erreurs.length ? [['Erreurs à éviter', tab(['On lit souvent', 'Ce qui est juste'], c.erreurs.map(e => [li(e.faux), li(e.vrai)]))]] : []),
          ...(c.fiche.auteurs?.length || c.fiche.methodes?.length || c.fiche.formules?.length ? [['Auteurs, méthodes et formules', ul([...(c.fiche.auteurs ?? []), ...(c.fiche.methodes ?? []), ...(c.fiche.formules ?? [])].map(li))]] : [])],
        k: M.cartes.filter(k => k.ch === c.id).map(k => [li(k.recto), li(k.verso)]),
        q: M.questions.filter(q => q.ch === c.id).map(quest),
        x: M.exercices.filter(e => e.questions[0].ch === c.id).map(e => ({ t: li(e.titre), s: `<p class="info">${e.type}, environ ${e.minutes} min</p>` + md(e.contexte) + (e.graphique ? graph(e.graphique) : ''), i: items(e.questions), h: e.indices.map(li) })) };
    }),
    p: [
      { id: 'methode', g: "L'épreuve E3", t: 'La méthode de l\'épreuve', fin: 30, s: M.methode.map(b => [li(b.titre), md(b.texte)]) },
      ...M.examens.map((e, n) => ({ id: e.id, g: "L'épreuve E3", t: li(e.titre), a: 'Examen blanc complet, ' + e.secteur.toLowerCase(), fin: n ? undefined : 240, min: 240, s: [['Contexte', md(e.contexte)], ...e.annexes.map((a, i) => [li(a.titre), md(a.texte) + (a.graphique ? graph(a.graphique) : '')])], i: e.missions.flatMap(m => items(m.questions).map((q, i) => i ? q : [`<span class="mission">${li(m.titre)}</span>${md(m.intro)}<p class="info">${li(m.annexes)}</p>${q[0]}`, q[1], q[2]])) })),
      { id: 'annales', g: "L'épreuve E3", t: 'Annales officielles', s: [['Sujets des années passées', p('Les liens ouvrent des sites extérieurs. Les corrigés ne sont pas officiels.') + tab(['Sujet', 'Notions', 'Liens'], M.annales.map(a => [`<b>${a.annee}, ${li(a.entreprise)}</b><br>${a.zone}`, li(a.notions), [`<a href="${esc(a.sujet)}" target="_blank" rel="noopener">Sujet</a>`, ...a.corriges.map(c => `<a href="${esc(c.url)}" target="_blank" rel="noopener">Corrigé ${esc(c.nom)}</a>`)].join('<br>')]))]] },
      { id: 'derniers', g: 'À portée de main', t: 'Dernières révisions', a: 'À relire la veille', fin: 25, s: M.dernieresRevisions.map(s => [li(s.titre), md(s.texte)]) }]
  });
}

/* ---------- Culture générale (E1) ---------- */
{
  const J = join('Site cours culture gé', 'js');
  const X = charge(['data-cours', 'data-images', 'data-outils', 'data-livre', 'data-quiz'].map(f => lire(J, f + '.js')), ['SEQS', 'SEANCES', 'IMG', 'DOC_IMG', 'EXTRA_IMG', 'AXE_IMG', 'EX_IMG', 'AXES', 'EXEMPLES', 'FLASH', 'QUIZ', 'SUJETS', 'GLOSS']);
  const cap = m => m.p ? esc(m.a) : `<b>${esc(m.a)}</b>, <i>${esc(m.t)}</i>${m.d ? ', ' + esc(m.d) : ''}`;
  const fig = id => { const m = X.IMG[id]; return m ? `<figure class="${m.p ? 'portrait' : 'photo'}"><img src="${m.f}" alt="${esc(m.p ? 'Portrait de ' + m.a : m.a + ', ' + m.t)}" loading="lazy"><figcaption>${cap(m)}</figcaption></figure>` : ''; };
  const figs = l => l?.length ? `<div class="images">${l.map(fig).join('')}</div>` : '';
  const index = lire('Site cours culture gé', 'index.html');
  const vue = n => index.split(`<section data-view="${n}"`)[1].split('</section>')[0];
  const propre = h => h.replace(/<button[\s\S]*?<\/button>/g, '').replace(/<div class="btns[^"]*">\s*<\/div>/g, '').replace(/<span class="pg-ref">[\s\S]*?<\/span>/g, '').replace(/ data-go="[^"]*"/g, '')
    .replace(/#recap"/g, '#p-culture-recap"').replace(/#exemples"/g, '#p-culture-exemples"').replace(/#sujets"/g, '#p-culture-sujets"').replace(/#sources"/g, '#p-culture-sources"').replace(/#oeuvres"/g, '#p-culture-oeuvres"').replace(/#glossaire"/g, '#p-culture-glossaire"').replace(/#(methode|quiz|flashcards)"/g, '#m-culture"').replace(/ id="[^"]*"/g, '').trim();
  const coupe = h => h.split(/(?=<h2)/).filter(x => x.startsWith('<h2')).map(x => { const id = /^<h2[^>]*id="([^"]+)"/.exec(x)?.[1], t = /^<h2[^>]*>([\s\S]*?)<\/h2>/.exec(x); return { id, t: propre(t[1]).replace(/<[^>]+>/g, '').trim(), h: propre(x.slice(t[0].length)).replace(/(<\/div>\s*)+$/, m => m) }; });
  const equilibre = h => { let n = (h.match(/<div/g) || []).length - (h.match(/<\/div>/g) || []).length; while (n < 0) { h = h.replace(/<\/div>(?![\s\S]*<\/div>)/, ''); n++; } return h + '</div>'.repeat(Math.max(0, n)); };
  const meth = coupe(vue('methode')), recap = coupe(vue('recap')), sources = coupe(vue('sources'));
  const lignes = [...vue('recap').split('class="rc-meth">')[1].split('</ol>')[0].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => m[1]);
  const mch = (id, t, a, ids, r, plus = {}) => ({ id, g: 'Méthode de l\'épreuve', t, a, r, c: meth.filter(m => ids.includes(m.id)).map(m => [m.t, equilibre(m.h)]), ...plus });
  const questions = s => X.QUIZ.filter(q => q.s === s).map(q => ({ q: q.q, o: q.o.map((o, i) => [o, +(i === q.r)]), e: q.e }));
  const rv = l => l.map(m => det(m.q, p(m.r.length < 25 && m.i ? `<b>${m.r}</b>. ${m.i}<br>Pour vérifier : ${m.s}` : m.r))).join('');
  const seance = s => {
    const c = [["L'essentiel", (s.avert ? `<p class="warn">${s.avert}</p>` : '') + p(s.essentiel)]], di = X.DOC_IMG[s.id] ?? [];
    s.docs.forEach((d, k) => c.push([`${d.a}, <i>${d.t}</i>`, `<p class="info">${d.d.replace(/\.$/, '')}. ${d.g}</p>${figs(di[k])}${p(d.idee)}${ul(d.points)}${d.cit.map(x => `<blockquote>${x}</blockquote>`).join('')}${d.pont ? `<p class="tip"><b>Pour ton thème :</b> ${d.pont}</p>` : ''}`]));
    if (s.refs) c.push(['Références à relier', s.refs.map(r => `<h3>${r.t}</h3>${p(r.x)}`).join('')]);
    if (X.EXTRA_IMG[s.id]) c.push(['Autres images à connaître', figs(X.EXTRA_IMG[s.id])]);
    if (s.tableau) c.push(['Les trois causes du succès du faux', tab(s.tableau.cols, s.tableau.rows)]);
    if (s.techniques) c.push(['Les quatre techniques du trompe-l\'œil', s.techniques.map(t => `<h3>${t.n}</h3>${p(t.x)}`).join('')]);
    (s.axes ?? []).forEach(a => c.push([a.n, p(a.x) + figs(a.oeuvres.map(o => X.AXE_IMG[o[0]]).filter(Boolean)) + tab(['Artiste', 'Œuvre', 'À savoir expliquer'], a.oeuvres.map(o => [`<b>${o[0]}</b>`, `<i>${o[1]}</i>`, o[2]]))]));
    if (s.types) c.push(['Les trois couleurs de la propagande', tab(['Type', 'Source', 'Exemple'], s.types.map(t => [`<b>${t.n}</b>`, t.s, t.e]))]);
    if (s.facades) c.push(['Les organisations façades', p('Structures d\'apparence indépendante, secrètement créées ou financées par un émetteur masqué (État, lobby, parti). On croit plus volontiers une « association citoyenne » qu\'une multinationale.') + tab(['Structure', 'Mécanisme', 'Exemple'], s.facades.map(t => [`<b>${t.n}</b>`, t.m, t.e]))]);
    if (s.synthese) c.push(['Synthèse du corpus', s.synthese.map(x => p(`<b>${x.q} :</b> ${x.r}`)).join('')]);
    if (s.mission) c.push(['Qui dit vrai, qui dit faux ?', rv(s.mission)]);
    if (s.express) c.push(['Entraînement express', rv(s.express)]);
    if (s.plus) c.push(['Complément pour l\'examen', s.plus]);
    if (s.corrige) c.push(['Modèle de réponse', det('Voir le corrigé rédigé', s.corrige)]);
    const q = X.SEQS.find(x => x.id === s.seq);
    return { id: s.id.replace(/-/g, ''), g: q.titre + (q.hors ? ' (livre, hors thème 2027)' : ''), t: s.titre, a: s.probl, r: s.retenir, c, k: s.docs.map(d => [`${d.a}, <i>${d.t}</i> : quelle idée ?`, d.idee]), q: questions(s.id) };
  };
  const paquet = (id, t, c) => ({ id, g: 'À portée de main', t, k: X.FLASH.filter(f => f.c === c).map(f => [esc(f.q), esc(f.r)]), s: [] });
  const oeuvres = Object.entries(X.IMG).filter(([, m]) => m.oeuvre), nom = m => `${esc(m.a)}, <i>${esc(m.t)}</i>`;
  matiere({
    id: 'culture', t: 'Culture générale', long: 'Culture générale et expression', ep: 'E1', forme: 'Écrit de 3 h',
    ch: [
      mch('methode1', 'Répondre aux questions', 'Analyser un texte, une image, et construire une réponse.', ['m-epreuve', 'm-f1', 'm-f2', 'm-f3', 'm-f4'], lignes.slice(0, 4)),
      mch('methode2', 'Réussir l\'essai', 'Passer d\'un sujet à une problématique, puis à un plan.', ['m-f5', 'm-f6', 'm-f7', 'm-f8', 'm-f9'], lignes.slice(4, 9)),
      mch('methode3', 'Soigner la langue', 'Connecteurs, expression et erreurs à éviter, avec le QCM de toute la méthode.', ['m-f10', 'm-f11', 'm-erreurs', 'm-oral'], lignes.slice(9), { q: questions('methode') }),
      ...X.SEANCES.map(seance)],
    p: [
      { id: 'recap', g: "L'épreuve E1", t: 'Fiche récap de l\'année', a: 'Tout le programme sur une page', fin: 25, s: recap.map(m => [m.t.replace(/^\d+\.\s*/, ''), equilibre(m.h)]) },
      { id: 'sujets', g: "L'épreuve E1", t: 'Sujets d\'essai corrigés', a: 'Cherche le plan en 15 minutes, puis compare', fin: 60, s: [], i: X.SUJETS.map(s => [`<b>${s.s}</b>`, p(`Plan ${s.p.toLowerCase()}`) + s.plan.map(x => `<h3>${x[0]}</h3>${p(x[1])}`).join('') + (s.intro ? p(`<b>Introduction rédigée :</b> ${s.intro}`) : '')]) },
      { id: 'exemples', g: "L'épreuve E1", t: 'Banque d\'exemples', a: 'Deux ou trois exemples variés par partie d\'essai', fin: 20, s: X.AXES.map(a => [a.n, tab(['Œuvre', 'À quoi elle sert'], X.EXEMPLES.filter(x => x.ax.includes(a.id)).map(x => [`<b>${esc(x.t)}</b><br>${esc(x.a)}, ${esc(x.d)}`, esc(x.u)]))]) },
      { id: 'oeuvres', g: 'À portée de main', t: 'Reconnaître les œuvres', fin: 15, s: [['La galerie', figs(oeuvres.map(([i]) => i))]],
        q: oeuvres.map(([i, m], n) => ({ q: 'Quelle est cette œuvre ?', img: m.f, o: [[nom(m), 1], ...[5, 11, 17].map(k => [nom(oeuvres[(n + k) % oeuvres.length][1]), 0])], e: cap(m) })) },
      ...[...new Set(X.FLASH.map(f => f.c))].map((c, i) => paquet('cartes' + (i + 1), 'Cartes : ' + c.toLowerCase(), c)),
      { id: 'glossaire', g: 'À portée de main', t: 'Glossaire', s: [['Les mots du thème', tab(['Mot', 'Définition'], X.GLOSS.map(g => [`<b>${esc(g[0])}</b>`, esc(g[1])]))]] },
      { id: 'sources', g: 'À portée de main', t: 'Sources et crédits', s: [...sources.filter(s => !/cr-list/.test(vue('sources').split(s.t)[1]?.split('<h2')[0] ?? '')).map(s => [s.t, equilibre(s.h)]), ['Crédits des images', tab(['Image', 'Auteur', 'Licence'], Object.values(X.IMG).map(m => [`<a href="${esc(m.page)}" target="_blank" rel="noopener">${m.p ? 'Portrait : ' : ''}${esc(m.a)}${m.p ? '' : ', ' + esc(m.t)}</a>`, esc(m.by || 'non précisé'), esc(m.lic)]))]] }]
  });
  cpSync(join(R, 'Site cours culture gé', 'images'), join(ICI, 'images'), { recursive: true, filter: f => !f.endsWith('.json') });
}

/* ---------- Anglais (E2) ---------- */
{
  const D = join(R, 'Anglais', 'english-academy', 'src');
  const M = await module(['index', 'activities', 'exams', 'grammar', 'listening', 'method', 'placement', 'sims', 'units', 'verbs'].map(f => `export * from './content/${f}';`).join('\n'), D, { '@': D });
  const br = t => esc(t).replace(/\n/g, '<br>');
  const doc = (t, en = 1) => `<div class="doc"${en ? ' lang="en"' : ''}>${t.split(/\n\n/).map(x => p(br(x))).join('')}</div>`;
  const deux = l => l.length ? `<ul class="enfr">${l.map(([a, b]) => `<li><b lang="en">${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul>` : '';
  const melange = a => a.map((x, i) => [(i * 7 + 3) % (a.length + 4) + i / 100, x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const quest = q => {
    const b = { q: br(q.q), e: br(q.why), ...(q.doc ? { doc: doc(q.doc) } : {}), ...(q.audio ? { audio: q.audio } : {}) };
    if (q.pairs) return { ...b, paires: q.pairs.map(x => x.map(esc)) };
    if (q.o) return { ...b, o: q.o.map(o => [esc(o), +(o === q.a[0])]), ...(q.t === 'tf' ? { fixe: 1 } : {}) };
    if (q.t === 'order') return { ...b, q: b.q + `<br><span class="info">${melange(q.a[0].replace(/[.!?]$/, '').split(' ')).map(esc).join(' / ')}</span>`, rep: q.a };
    return { ...b, q: ({ 'fr-en': 'Traduis en anglais : ', 'en-fr': 'Traduis en français : ', fix: 'Corrige la phrase : ' }[q.t] ?? '') + b.q, rep: q.a };
  };
  const mot = w => [`<span lang="en" data-dire>${esc(w.en)}</span>${w.ipa ? ` <small>${esc(w.ipa)}</small>` : ''}`, `<b>${esc(w.fr)}</b>${w.def ? `<br><span lang="en">${esc(w.def)}</span>` : ''}${w.ex ? `<br><i lang="en">${esc(w.ex)}</i>` : ''}`];
  const unite = u => ({
    id: u.id, g: u.book ? 'Les chapitres du livre' : 'Pour aller plus loin', t: esc(u.title), a: esc(u.fr), r: u.express.map(esc),
    c: [...u.sections.map(s => [esc(s.h), s.p.map(x => p(esc(x))).join('') + ul((s.list ?? []).map(esc)) + (s.table ? tab(s.table.head.map(esc), s.table.rows.map(r => r.map(esc))) : '') + deux(s.en) + (s.tip ? `<p class="tip"><b>Conseil :</b> ${esc(s.tip)}</p>` : '') + (s.fix ? `<p class="maj"><b>Précision ajoutée :</b> ${esc(s.fix)}</p>` : '')]),
      ...(u.phrases.length ? [['Phrases utiles', deux(u.phrases)]] : []),
      ...(u.examples.length ? [['Exemples', u.examples.map(e => det(esc(e.title), doc(e.text, e.lang !== 'fr'))).join('')]] : []),
      ...(u.resources.length ? [['Liens utiles', ul(u.resources.map(([l, h]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${esc(l)}</a>`))]] : [])],
    k: M.wordsOf(u.id).map(mot), q: (M.UNIT_Q[u.id] ?? []).map(quest),
    x: [...M.ACTIVITIES.filter(a => a.unit === u.id).map(a => ({ t: esc(a.title), s: `<p class="info">${a.kind}, niveau ${a.lvl}</p>` + p(br(a.task)) + (a.doc ? doc(a.doc) : ''), i: [['', p(br(a.answer)) + `<p class="tip"><b>Explication :</b> ${br(a.why)}</p>`]], h: a.hints.map(esc) })),
      { t: 'À l\'oral : ' + esc(u.oral.title), s: p(esc(u.oral.task)) + `<ol${u.oral.lang === 'fr' ? '' : ' lang="en"'}>${u.oral.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`, i: [['', doc(u.oral.model, u.oral.lang !== 'fr')]] }] });
  const regle = (r, i) => ({ id: 'g' + (i + 1), g: 'La grammaire', t: esc(r.title), a: r.fr === r.title ? '' : esc(r.fr), r: r.explain.map(esc),
    c: [['La règle', r.explain.map(x => p(esc(x))).join('') + (r.forms.length ? tab(['Forme', 'Exemple'], r.forms.map(f => f.map(esc))) : '')], ['Exemples', deux(r.examples)], ['Erreurs à éviter', tab(['Faux', 'Juste', 'Pourquoi'], r.errors.map(e => e.map(esc)))],
      ...(r.slug === 'irregular-verbs' ? [['Les verbes à connaître', tab(['Base', 'Prétérit', 'Participe passé', 'Français'], M.VERBS.map(v => [v.base, v.past, v.pp, v.fr].map(esc)))]] : [])],
    k: r.slug === 'irregular-verbs' ? M.VERBS.map(v => [`<span lang="en">${esc(v.base)}</span> (${esc(v.fr)})`, `<b lang="en">${esc(v.past)}, ${esc(v.pp)}</b>`]) : [],
    q: r.questions.map(quest) });
  const seul = M.WORDS.filter(w => !M.UNITS.some(u => w.themes.some(t => t.startsWith(u.id))));
  matiere({
    id: 'anglais', t: 'Anglais', long: 'Langue vivante étrangère : anglais', ep: 'E2', forme: 'Oral de 30 min',
    ch: [...M.UNITS.filter(u => u.book).map(unite), ...M.RULES.map(regle), ...M.UNITS.filter(u => !u.book).map(unite)],
    p: [
      { id: 'methode', g: "L'oral E2", t: 'La méthode de l\'oral', fin: 25, s: M.METHOD.map(m => [esc(m.h), m.p.map(x => p(esc(x))).join('') + ul((m.list ?? []).map(esc)) + deux(m.en ?? [])]) },
      ...M.EXAMS.map(e => ({ id: 'exam' + e.n, g: "L'oral E2", t: `Examen blanc ${e.n} : ${esc(e.title)}`, fin: e.n > 2 ? undefined : 60, min: 60, s: [
        ['Le déroulement', ul(['30 min de préparation', '10 min de restitution du texte en français', '20 min d\'interaction en anglais'])],
        ['Texte : ' + esc(e.textTitle), doc(e.text.join('\n\n')) + deux(e.notes)], ['Document : ' + esc(e.docTitle), doc(e.doc.join('\n\n'))], ['Mise en situation', doc(e.situation) + `<ol lang="en">${e.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ol>`]],
        i: [['<b>Restitution en français</b><br>Note tes idées clés, puis parle.', `<p><b>Idées attendues</b></p>${ul(e.mustHave.map(esc))}<p><b>Modèle</b></p>${doc(e.summary.join('\n\n'), 0)}`, 7], ['<b>Analyse en anglais</b><br>Présente le document et réponds à la mise en situation.', doc(e.analysis.join('\n\n')), 8], ...e.interview.map((q, i) => [`<b lang="en">${esc(q)}</b>`, doc(e.answers[i] ?? ''), 1])] })),
      ...M.ORALS.map(o => ({ id: 'oral' + o.id.replace(/-/g, ''), g: 'Parler', t: esc(o.title), min: o.minutes, s: [['La consigne', p(`<span lang="en">${esc(o.task)}</span>`) + `<ol lang="en">${o.plan.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`], ['Phrases utiles', `<ul lang="en">${o.phrases.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`], ['Relances possibles', `<ul lang="en">${o.followUps.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`], ['Modèle', det('Voir le modèle', doc(o.model))]] })),
      ...M.SIMS.map(s => ({ id: 'sim' + s.id.replace(/-/g, ''), g: 'Dialogues à jouer', t: esc(s.fr), a: 'Choisis la meilleure réplique', s: [['Ton rôle', p(esc(s.role)) + `<p class="tip">${esc(s.tip)}</p>`]], q: s.turns.map(t => ({ q: `<span lang="en">${esc(s.other)} : ${esc(t.other)}</span>`, o: t.options.map((o, i) => [esc(o[0]), +(i === 0), esc(o[1])]), e: '' })), ordre: 1 })),
      ...M.LISTENINGS.map(l => ({ id: 'ecoute' + l.id.replace(/-/g, ''), g: 'Écouter', t: esc(l.fr), a: 'Niveau ' + l.lvl, voix: l.lines, s: [['Le contexte', p(esc(l.context))], ['La transcription', det('Voir le texte après l\'écoute', l.lines.map(([a, b]) => p(`<b>${esc(a)}</b> <span lang="en">${esc(b)}</span>`)).join(''))]], q: l.questions.map(quest), ordre: 1 })),
      { id: 'test', g: 'À portée de main', t: 'Test de niveau, 30 questions', s: [], q: M.PLACEMENT.map(quest), ordre: 1 },
      { id: 'emails', g: 'À portée de main', t: 'Modèles d\'e-mails', s: M.EMAILS.map(e => [esc(e.title), `<p class="info">${esc(e.fr)}. Objet : ${esc(e.subject)}</p>${doc(e.body)}<p class="tip">${esc(e.note)}</p>`]) },
      ...(seul.length ? [{ id: 'mots', g: 'À portée de main', t: 'Cartes : connecteurs et analyse', s: [], k: seul.map(mot) }] : [])]
  });
}

/* ---------- Calculs : les générateurs d'origine, chacun dans sa bulle ---------- */
const o = lire('Digitalisation relation client', 'js', 'data', 'outils.js');
const calculs = `/* Générateurs de calculs repris des trois sites (créé par outils/construire.mjs) */
window.CALC = {};
{
${lire('Animation réseau', 'js', 'calculs.js').replace(/window\.CALCULS/g, 'var CALC_RESEAU').replace(/window\.(\w+) =/g, 'var $1 =')}
CALC.reseau = CALC_RESEAU.map(c => ({ n: c.n, ch: 'f' + c.f, g() { const x = c.g(); return { q: x.q, r: x.a, u: x.u, s: x.s, tol: .06 }; } })); }
{ ${lire('Négo vente', 'contenu', 'calculs.js')}
CALC.nego = CALCULS.map(c => ({ n: c.nom, ch: 'f' + c.ch, g() { const x = c.gen(); return { ...x, tol: Math.max(.011, Math.abs(x.r) * .001) }; } })); }
{ ${o.slice(o.indexOf('const alea'), o.indexOf('const PLANNING'))}
CALC.digital = CALCULS.map(f => { const x = f(); return { n: x.t, ch: 'f' + x.f, g() { const y = f(); return { q: y.q, r: y.r, u: y.u, s: y.c, tol: y.tol ?? Math.max(.06, Math.abs(y.r) * .002) }; } }; }); }
`;

/* ---------- Écriture ---------- */
mkdirSync(join(ICI, 'donnees'), { recursive: true });
const ordre = ['culture', 'anglais', 'cejm', 'nego', 'digital', 'reseau'];
matieres.sort((a, b) => ordre.indexOf(a.id) - ordre.indexOf(b.id));
const J = x => JSON.stringify(x).replace(/\u2028|\u2029/g, ' ');
writeFileSync(join(ICI, 'donnees', 'sommaire.js'), `/* Sommaire du site (créé par outils/construire.mjs) */\nwindow.SOMMAIRE = [\n${matieres.map(({ ch, p: pg, planning, ...m }) => J({ ...m, ch: ch.map(c => ({ id: c.id, g: c.g, t: c.t, min: c.min, k: c.k.length, q: c.q.length })), p: pg.map(x => ({ id: x.id, g: x.g, t: x.t, a: x.a, fin: x.fin, k: x.k?.length || 0 })) })).join(',\n')}\n];\n`);
for (const m of matieres) writeFileSync(join(ICI, 'donnees', m.id + '.js'), `/* ${m.long} (créé par outils/construire.mjs) */\nwindow.DONNEES = window.DONNEES || {};\nDONNEES[${J(m.id)}] = {\n"planning": ${J(m.planning ?? null)},\n"ch": [\n${m.ch.map(J).join(',\n')}\n],\n"p": [\n${m.p.map(J).join(',\n')}\n]};\n`);
writeFileSync(join(ICI, 'donnees', 'calculs.js'), calculs);

/* ---------- Contrôle ---------- */
let ennuis = 0; const souci = t => { ennuis++; console.log('!', t); };
const ancres = new Set(matieres.flatMap(m => ['m-' + m.id, ...m.ch.map(c => `c-${m.id}-${c.id}`), ...m.p.map(x => `p-${m.id}-${x.id}`)]));
for (const m of matieres) {
  const t = J({ ch: m.ch, p: m.p });
  for (const [, h] of t.matchAll(/href=\\"#([^"\\]*)/g)) if (!ancres.has(h) && !ancres.has(h.replace(/-[a-z]+$/, ''))) souci(`${m.id} : lien interne inconnu #${h}`);
  if (/undefined|\[object Object\]/.test(t)) souci(`${m.id} : « ${/.{40}(undefined|\[object Object\]).{30}/.exec(t)?.[0]} »`);
  for (const c of [...m.ch, ...m.p]) for (const q of c.q ?? []) if (q.o && !q.o.some(x => x[1])) souci(`${m.id} ${c.id} : question sans bonne réponse, ${q.q}`);
  const n = f => m.ch.reduce((s, c) => s + f(c), 0);
  console.log(`${m.id.padEnd(8)} ${m.ch.length} chapitres, ${n(c => c.q.length)} questions, ${n(c => c.k.length)} cartes, ${n(c => c.x.length)} exercices, ${m.p.length} pages d'examen, ${n(c => c.min)} min`);
}
console.log(ennuis ? `${ennuis} points à regarder` : 'Tout est en ordre.');
