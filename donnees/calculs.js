/* Générateurs de calculs repris des trois sites (créé par outils/construire.mjs) */
window.CALC = {};
{
/* Générateur d'exercices de calcul. Chaque modèle renvoie {q: énoncé, a: réponse, u: unité, s: méthode} */
{
const R = (a, b, p = 1) => a + p * Math.floor(Math.random() * (Math.floor((b - a) / p) + 1));
const N = (x, d = 2) => x.toLocaleString('fr-FR', { maximumFractionDigits: d });
const E = x => x.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 }) + ' €';
const arr = (x, d = 2) => Math.round((x + Number.EPSILON) * 10 ** d) / 10 ** d;

/* Commission par tranches : bornes hautes et taux */
var commission = (ca, tr) => { let bas = 0, t = 0; const d = [];
  for (const [haut, taux] of tr) { const part = Math.max(0, Math.min(ca, haut) - bas); if (part) { t += part * taux / 100; d.push(`${N(part)} × ${taux} % = ${E(arr(part * taux / 100))}`); } bas = haut; }
  return { t: arr(t), d }; };

var CALC_RESEAU = [
  { n: 'Taux de marge', l: 1, f: 4, g() { const a = R(4, 40), m = R(2, a); return { q: `Un distributeur achète un produit ${E(a)} HT et le revend ${E(a + m)} HT. Calcule le <b>taux de marge</b>.`, a: m / a * 100, u: '%', s: `Marge : ${a + m} − ${a} = ${E(m)}. Taux de marge : ${m} ÷ ${a} × 100` }; } },
  { n: 'Taux de marque', l: 1, f: 4, g() { const a = R(4, 40), m = R(2, a); return { q: `Achat : ${E(a)} HT. Vente : ${E(a + m)} HT. Calcule le <b>taux de marque</b>.`, a: m / (a + m) * 100, u: '%', s: `Marge : ${E(m)}. Taux de marque : ${m} ÷ ${a + m} × 100` }; } },
  { n: 'Prix HT', l: 1, f: 4, g() { const tv = [20, 5.5][R(0, 1)], h = R(5, 90); const ttc = arr(h * (1 + tv / 100)); return { q: `Un produit est vendu ${E(ttc)} TTC avec une TVA de ${N(tv)} %. Quel est son <b>prix HT</b> ?`, a: ttc / (1 + tv / 100), u: '€', s: `${N(ttc)} ÷ ${N(1 + tv / 100, 3)}` }; } },
  { n: 'Prix négocié', l: 1, f: 4, g() { const p = R(4, 60), r = R(2, 12); return { q: `Tu proposes ${E(p)} HT, puis tu accordes ${r} % de remise. Quel est le <b>prix négocié HT</b> ?`, a: p * (1 - r / 100), u: '€', s: `${p} × (1 − ${r} ÷ 100)` }; } },
  { n: 'Élasticité', l: 1, f: 8, g() { const p1 = R(10, 40, 5), b = R(10, 30, 10), q1 = R(50, 200, 50), h = R(10, 90, 10); const p2 = p1 * (1 - b / 100), q2 = q1 * (1 + h / 100); return { q: `Le prix passe de ${E(p1)} à ${E(p2)} et les ventes de ${N(q1)} à ${N(q2)} unités. Calcule l'<b>élasticité</b> (n'oublie pas le signe).`, a: -h / b, u: '', s: `Demande : +${h} %. Prix : −${b} %. Élasticité : ${h} ÷ −${b}` }; } },
  { n: 'Distribution numérique', l: 1, f: 8, g() { const t = R(100, 800, 50), r = R(10, t / 2, 5); return { q: `${t} magasins vendent la catégorie, ${r} référencent ton produit. Calcule la <b>DN</b>.`, a: r / t * 100, u: '%', s: `${r} ÷ ${t} × 100` }; } },
  { n: 'Distribution valeur', l: 1, f: 8, g() { const t = R(500, 3000, 100), r = R(50, t / 2, 50); return { q: `Le CA de la catégorie est de ${N(t)} k€. Les magasins qui te référencent en réalisent ${N(r)} k€. Calcule la <b>DV</b>.`, a: r / t * 100, u: '%', s: `${r} ÷ ${t} × 100` }; } },
  { n: 'ROI', l: 2, f: 10, g() { const c = R(400, 3000, 100), m = R(500, 6000, 100); return { q: `Une opération coûte ${E(c)} et rapporte ${E(m)} de marge supplémentaire. Calcule le <b>ROI</b>.`, a: (m - c) / c * 100, u: '%', s: `(${m} − ${c}) ÷ ${c} × 100` }; } },
  { n: 'Taux d\'emprise', l: 2, f: 13, g() { const t = R(200, 900, 50), r = R(10, 150, 10); return { q: `Les ménages de la zone dépensent ${t} k€ dans ta catégorie, dont ${r} k€ chez toi. Calcule le <b>taux d'emprise</b>.`, a: r / t * 100, u: '%', s: `${r} ÷ ${t} × 100` }; } },
  { n: 'Taux de présence', l: 3, f: 21, g() { const i = R(8, 20), p = R(3, i); return { q: `${i} personnes invitées, ${p} présentes. Calcule le <b>taux de présence</b>.`, a: p / i * 100, u: '%', s: `${p} ÷ ${i} × 100` }; } },
  { n: 'Taux de transformation', l: 3, f: 21, g() { const p = R(5, 15), c = R(2, p); return { q: `${p + R(1, 6)} personnes invitées, ${p} présentes, ${c} nouveaux clients. Calcule le <b>taux de transformation</b>.`, a: c / p * 100, u: '%', s: `On divise par les présents : ${c} ÷ ${p} × 100` }; } },
  { n: 'Panier moyen', l: 3, f: 21, g() { const p = R(4, 12), ca = R(150, 900, 10); return { q: `Une réunion génère ${E(ca)} de CA avec ${p} participants. Calcule le <b>panier moyen par participant</b>.`, a: ca / p, u: '€', s: `${ca} ÷ ${p}` }; } },
  { n: 'Commission par tranches', l: 3, f: 20, g() { const b = [15, 20, 22][R(0, 2)], h = b + R(3, 8), s = R(500, 1000, 250), ca = s + R(100, 1500, 50), k = commission(ca, [[s, b], [Infinity, h]]); return { q: `Barème : ${b} % jusqu'à ${E(s)}, puis ${h} % au-delà. CA HT du mois : ${E(ca)}. Calcule la <b>commission</b>.`, a: k.t, u: '€', s: k.d.join(' ; ') }; } }
];
var fmt = { N, E, arr };
}

CALC.reseau = CALC_RESEAU.map(c => ({ n: c.n, ch: 'f' + c.f, g() { const x = c.g(); return { q: x.q, r: x.a, u: x.u, s: x.s, tol: .06 }; } })); }
{ /* Générateur de calculs : des énoncés différents à chaque fois */
const auHasard = t => t[Math.floor(Math.random() * t.length)];
const arr = (x, d = 2) => Math.round((x + Number.EPSILON) * 10 ** d) / 10 ** d;
const nb = (x, d = 2) => arr(x, d).toLocaleString("fr-FR", { maximumFractionDigits: d }).replace(/[\u202f\u00a0]/g, "\u00a0");
const eur = x => {
  const v = arr(x);
  return v.toLocaleString("fr-FR", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }).replace(/[\u202f\u00a0]/g, "\u00a0") + "\u00a0€";
};
const pc = x => nb(x) + "\u00a0%";

/* Chaque générateur renvoie : q (énoncé), r (réponse), u (unité), s (solution) */
const CALCULS = [
  { nom: "Part de marché", ch: 1, gen() {
    const m = auHasard([20, 40, 50, 80, 120]), p = auHasard([4, 5, 7.5, 12.5, 15, 20]), c = arr(m * p / 100);
    return { q: `Le marché pèse <b>${nb(m)} M€</b>. L'entreprise réalise <b>${nb(c)} M€</b> de CA. Quelle est sa part de marché en valeur ?`, r: p, u: "%", s: `${nb(c)} / ${nb(m)} × 100 = <b>${pc(p)}</b>` };
  }},
  { nom: "Taux de variation", ch: 3, gen() {
    const a = auHasard([40000, 60000, 80000, 120000, 250000]), t = auHasard([-20, -12, -5, 4, 7.5, 15, 25]), b = a * (1 + t / 100);
    return { q: `Le CA passe de <b>${eur(a)}</b> à <b>${eur(b)}</b>. Quel est le taux de variation ? <small>(mets un signe moins si le CA baisse)</small>`, r: t, u: "%", s: `(${nb(b)} − ${nb(a)}) / ${nb(a)} × 100 = <b>${pc(t)}</b>` };
  }},
  { nom: "Du TTC au HT", ch: 24, gen() {
    const h = auHasard([15, 24, 45, 80, 130, 260]), t = auHasard([20, 20, 5.5]), c = arr(h * (1 + t / 100));
    return { q: `Un produit est affiché <b>${eur(c)} TTC</b>, avec une TVA de <b>${pc(t)}</b>. Quel est son prix HT ?`, r: arr(c / (1 + t / 100)), u: "€", s: `${eur(c)} / ${nb(1 + t / 100, 3)} = <b>${eur(c / (1 + t / 100))}</b>` };
  }},
  { nom: "Taux de marque", ch: 24, gen() {
    const v = auHasard([40, 50, 80, 120, 200]), t = auHasard([20, 25, 30, 35, 40, 45]), a = v * (1 - t / 100);
    return { q: `Prix d'achat : <b>${eur(a)} HT</b>. Prix de vente : <b>${eur(v)} HT</b>. Quel est le taux de <b>marque</b> ?`, r: t, u: "%", s: `Marge = ${eur(v - a)}. On divise par le prix de <b>vente</b> : ${nb(v - a)} / ${nb(v)} × 100 = <b>${pc(t)}</b>` };
  }},
  { nom: "Taux de marge", ch: 24, gen() {
    const a = auHasard([20, 40, 50, 80, 160]), t = auHasard([25, 30, 40, 50, 60, 75]), v = a * (1 + t / 100);
    return { q: `Prix d'achat : <b>${eur(a)} HT</b>. Prix de vente : <b>${eur(v)} HT</b>. Quel est le taux de <b>marge</b> ?`, r: t, u: "%", s: `Marge = ${eur(v - a)}. On divise par le prix d'<b>achat</b> : ${nb(v - a)} / ${nb(a)} × 100 = <b>${pc(t)}</b>` };
  }},
  { nom: "Prix de vente avec le taux de marque", ch: 24, gen() {
    const v = auHasard([50, 80, 100, 150, 240]), t = auHasard([20, 25, 30, 40]), a = v * (1 - t / 100);
    return { q: `Prix d'achat : <b>${eur(a)} HT</b>. Tu veux un taux de <b>marque</b> de <b>${pc(t)}</b>. Quel prix de vente HT ?`, r: v, u: "€", s: `${eur(a)} / (1 − ${nb(t / 100)}) = ${nb(a)} / ${nb(1 - t / 100)} = <b>${eur(v)}</b>` };
  }},
  { nom: "Coefficient multiplicateur", ch: 24, gen() {
    const a = auHasard([10, 15, 20, 25, 40]), c = auHasard([1.5, 1.8, 2, 2.4, 2.5, 3]);
    return { q: `Prix d'achat : <b>${eur(a)} HT</b>. Prix de vente : <b>${eur(a * c)} TTC</b>. Quel est le coefficient multiplicateur ?`, r: c, u: "", s: `${nb(a * c)} / ${nb(a)} = <b>${nb(c)}</b>` };
  }},
  { nom: "Coût d'acquisition", ch: 8, gen() {
    const n = auHasard([1000, 2000, 4000, 5000]), t = auHasard([1, 1.5, 2, 2.5]), p = auHasard([0.1, 0.12, 0.2]), f = auHasard([300, 400, 700]);
    const cl = n * t / 100, tot = n * p + f, r = arr(tot / cl);
    return { q: `Un fichier de <b>${nb(n)} contacts</b> est acheté <b>${eur(p)}</b> l'unité. Frais de conception : <b>${eur(f)}</b>. Taux de transformation : <b>${pc(t)}</b>. Quel est le coût d'acquisition d'un client ?`, r, u: "€", s: `Coût total : ${nb(n)} × ${nb(p)} + ${nb(f)} = ${eur(tot)}. Clients : ${nb(n)} × ${pc(t)} = ${nb(cl)}. ${nb(tot)} / ${nb(cl)} = <b>${eur(r)}</b>` };
  }},
  { nom: "Seuil de rentabilité", ch: 10, gen() {
    const ca = auHasard([40000, 60000, 100000]), t = auHasard([20, 25, 30, 40, 50]), sr = ca * auHasard([0.4, 0.5, 0.6, 0.8]), cf = sr * t / 100, cv = ca * (1 - t / 100);
    return { q: `CA : <b>${eur(ca)}</b>. Charges variables : <b>${eur(cv)}</b>. Charges fixes : <b>${eur(cf)}</b>. Quel est le seuil de rentabilité en valeur ?`, r: arr(sr), u: "€", s: `MSCV = ${eur(ca - cv)}, soit un TMSCV de ${pc(t)}. ${nb(cf)} / ${nb(t / 100)} = <b>${eur(sr)}</b>` };
  }},
  { nom: "Point mort", ch: 10, gen() {
    const ca = auHasard([60000, 90000, 120000]), p = auHasard([0.25, 0.4, 0.5, 0.6, 0.75]);
    return { q: `CA annuel : <b>${eur(ca)}</b>. Seuil de rentabilité : <b>${eur(ca * p)}</b>. Au bout de combien de jours le point mort est-il atteint ? <small>(année de 360 jours)</small>`, r: arr(360 * p), u: "jours", s: `${nb(ca * p)} / ${nb(ca)} × 360 = <b>${nb(360 * p)} jours</b>` };
  }},
  { nom: "Taux de réactivité", ch: 11, gen() {
    const o = auHasard([400, 500, 800, 1000]), t = auHasard([5, 10, 12, 20, 25]), e = o * auHasard([4, 5]);
    return { q: `<b>${nb(e)}</b> e-mails envoyés, <b>${nb(o)}</b> ouverts, <b>${nb(o * t / 100)}</b> clics. Quel est le taux de <b>réactivité</b> ?`, r: t, u: "%", s: `On divise par les e-mails <b>ouverts</b> : ${nb(o * t / 100)} / ${nb(o)} × 100 = <b>${pc(t)}</b>` };
  }},
  { nom: "Trésorerie nette", ch: 23, gen() {
    const es = auHasard([80, 100, 150]) * 1000, rs = es + auHasard([10, 20, 35]) * 1000, dc = auHasard([20, 30]) * 1000, ac = dc + auHasard([5, 15, 28, 40]) * 1000;
    const f = rs - es, b = ac - dc;
    return { q: `Ressources stables : <b>${eur(rs)}</b>. Emplois stables : <b>${eur(es)}</b>. Actif circulant : <b>${eur(ac)}</b>. Dettes circulantes : <b>${eur(dc)}</b>. Quelle est la trésorerie nette ?`, r: f - b, u: "€", s: `FRNG = ${eur(f)}. BFR = ${eur(b)}. ${nb(f)} − ${nb(b)} = <b>${eur(f - b)}</b>` };
  }},
  { nom: "NPS", ch: 25, gen() {
    const n = auHasard([100, 200, 400]), p = auHasard([40, 45, 55, 60]), d = auHasard([10, 15, 20, 30]);
    return { q: `Sur <b>${n} réponses</b> : <b>${n * p / 100}</b> notes de 9 ou 10, <b>${n * d / 100}</b> notes de 0 à 6, le reste à 7 ou 8. Quel est le NPS ?`, r: p - d, u: "", s: `Promoteurs : ${pc(p)}. Détracteurs : ${pc(d)}. ${p} − ${d} = <b>${p - d}</b>. Les passifs ne comptent pas.` };
  }},
  { nom: "ROI d'un événement", ch: 28, gen() {
    const c = auHasard([800, 1000, 1500, 2000, 4000]), t = auHasard([-25, 10, 20, 50, 80, 120]), m = c * (1 + t / 100);
    return { q: `Un salon coûte <b>${eur(c)}</b> et génère <b>${eur(m)}</b> de marge. Quel est le ROI en pourcentage ?`, r: t, u: "%", s: `(${nb(m)} − ${nb(c)}) / ${nb(c)} × 100 = <b>${pc(t)}</b>` };
  }}
];

CALC.nego = CALCULS.map(c => ({ n: c.nom, ch: 'f' + c.ch, g() { const x = c.gen(); return { ...x, tol: Math.max(.011, Math.abs(x.r) * .001) }; } })); }
{ const alea = (a, b, pas = 1) => a + pas * Math.floor(Math.random() * (Math.floor((b - a) / pas) + 1));
const nb = (x, d = 2) => (+x.toFixed(d)).toLocaleString('fr-FR', { maximumFractionDigits: d });
const CALCULS = [
  () => { const c = alea(2000, 9000, 500), s = alea(2, 5), m = alea(2, 5), h = alea(5, 7), j = alea(4, 5), ch = c * s * m / 60, ca = h * j * s, n = ch / ca; return { f: 6, t: "Taille de l'équipe", q: `Campagne de ${s} semaines, ${nb(c)} contacts à appeler <b>par semaine</b>, ${m} minutes par appel. Chaque téléacteur appelle ${h} h par jour, ${j} jours par semaine. Combien de téléacteurs faut-il ?`, r: Math.ceil(n - 1e-9), u: "téléacteurs", tol: 0, c: `Charge : ${nb(c)} × ${s} × ${m} ÷ 60 = ${nb(ch)} h.<br>Capacité : ${h} × ${j} × ${s} = ${ca} h.<br>${nb(ch)} ÷ ${ca} = ${nb(n)}, arrondi au-dessus : <b>${Math.ceil(n - 1e-9)}</b>.` }; },
  () => { const p = alea(1000, 9000, 100), t = Math.round(p * alea(72, 97) / 100), r = t / p * 100; return { f: 9, t: "Taux de décroché", q: `${nb(p)} appels présentés, ${nb(t)} traités. Quel est le taux de décroché ?`, r, u: "%", c: `${nb(t)} ÷ ${nb(p)} × 100 = <b>${nb(r)} %</b>. Repère NF 345 : 90 %.` }; },
  () => { const n = alea(200, 900, 50), m = alea(3, 7), p = alea(30, 120, 30), r = m * 60 + p; return { f: 9, t: "DMT en secondes", q: `${n} conversations pour un total de ${nb(n * m)} minutes, puis ${p} secondes de saisie après chaque appel. Quelle est la DMT, en secondes ?`, r, u: "s", tol: 0, c: `DMC : ${nb(n * m)} ÷ ${n} = ${m} min = ${m * 60} s.<br>DMT : ${m * 60} + ${p} = <b>${r} s</b>.` }; },
  () => { const o = alea(40, 200, 5), v = Math.round(o * alea(75, 130) / 100), r = (v - o) / o * 100; return { f: 9, t: "Écart en pourcentage", q: `Objectif : ${o} ventes. Réalisé : ${v} ventes. Quel est l'écart en % ? (signe − si l'objectif n'est pas atteint)`, r, u: "%", c: `(${v} − ${o}) ÷ ${o} × 100 = <b>${nb(r)} %</b>.` }; },
  () => { const d = alea(40, 200, 5), p = alea(40, 200, 5), v = alea(60, 260, 5), T = d + p + v, r = (v - d) / T * 100; return { f: 10, t: "NPS", q: `${T} réponses : ${d} notes de 0 à 6, ${p} notes de 7 à 8, ${v} notes de 9 à 10. Quel est le NPS ?`, r, u: "", c: `Promoteurs : ${nb(v / T * 100)} %. Détracteurs : ${nb(d / T * 100)} %.<br>NPS = <b>${nb(r)}</b> (sans signe %).` }; },
  () => { const i = alea(10, 200) * 1000, l = Math.round(i * alea(8, 40) / 1000), c = Math.round(l * .2), p = Math.round(l * .1), r = (l + c + p) / i * 100; return { f: 15, t: "Taux d'engagement", q: `Une publication : ${nb(i)} impressions, ${nb(l)} likes, ${nb(c)} commentaires, ${nb(p)} partages. Quel est le taux d'engagement ?`, r, u: "%", c: `Engagements : ${nb(l + c + p)}.<br>${nb(l + c + p)} ÷ ${nb(i)} × 100 = <b>${nb(r)} %</b>.` }; },
  () => { const a = alea(40, 90, 5), b = alea(80, 200, 10), l = alea(80, 300, 10), v = alea(12, 60), C = (a + b) * 12, r = C / v; return { f: 16, t: "Coût d'acquisition", q: `Sur un an : abonnement de ${a} € par mois, contenus à ${b} € par mois. Résultat : ${l} leads et ${v} clients. Quel est le coût d'acquisition d'un client ?`, r, u: "€", c: `Coût : (${a} + ${b}) × 12 = ${nb(C)} €.<br>${nb(C)} ÷ ${v} = <b>${nb(r)} €</b>. (Le coût d'un lead serait de ${nb(C / l)} €.)` }; },
  () => { const c = alea(500, 3000, 100), g = c * alea(12, 80) / 10, r = (g - c) / c; return { f: 16, t: "ROI", q: `Une action coûte ${nb(c)} € et rapporte ${nb(g)} €. Combien d'euros nets gagne-t-on par euro investi (ROI) ?`, r, u: "€", c: `(${nb(g)} − ${nb(c)}) ÷ ${nb(c)} = <b>${nb(r)}</b>.` }; },
  () => { const b = alea(200, 1200, 100), p = alea(4, 12), t = alea(5, 20) / 10, i = b / p * 1000, r = i * t / 100; return { f: 16, t: "Clics avec un CPM", q: `Budget de ${nb(b)} €, CPM de ${p} €, taux de clic de ${nb(t)} %. Combien de clics, à l'unité près ?`, r: Math.round(r), u: "clics", tol: 1, c: `Impressions : ${nb(b)} ÷ ${p} × 1 000 = ${nb(i, 0)}.<br>× ${nb(t)} % = <b>${nb(r, 0)} clics</b>.` }; },
  () => { const e = alea(5000, 40000, 1000), d = Math.round(e * alea(85, 99) / 100), o = Math.round(d * alea(18, 55) / 100), r = o / d * 100; return { f: 20, t: "Taux d'ouverture", q: `Newsletter : ${nb(e)} envois, ${nb(d)} délivrés, ${nb(o)} ouverts. Quel est le taux d'ouverture ?`, r, u: "%", c: `Dénominateur : les <b>délivrés</b>.<br>${nb(o)} ÷ ${nb(d)} × 100 = <b>${nb(r)} %</b>.` }; },
  () => { const e = alea(5000, 40000, 1000), d = Math.round(e * alea(85, 99) / 100), r = d / e * 100; return { f: 20, t: "Taux de délivrabilité", q: `${nb(e)} courriels envoyés, ${nb(e - d)} non délivrés. Quel est le taux de délivrabilité ?`, r, u: "%", c: `Délivrés : ${nb(d)}.<br>${nb(d)} ÷ ${nb(e)} × 100 = <b>${nb(r)} %</b>.` }; },
  () => { const v = alea(5000, 60000, 1000), p = Math.round(v * alea(38, 70) / 100), r = (v - p) / v * 100; return { f: 19, t: "Taux de rebond", q: `${nb(v)} visiteurs, dont ${nb(p)} ont vu plusieurs pages. Quel est le taux de rebond ?`, r, u: "%", c: `Une seule page : ${nb(v - p)}.<br>÷ ${nb(v)} × 100 = <b>${nb(r)} %</b>.` }; },
  () => { const p = alea(500, 4000, 100), a = Math.round(p * alea(20, 45) / 100), r = (p - a) / p * 100; return { f: 27, t: "Abandon de panier", q: `${nb(p)} paniers créés, ${nb(a)} commandes payées. Quel est le taux d'abandon de panier ?`, r, u: "%", c: `Abandons : ${nb(p - a)}.<br>÷ ${nb(p)} × 100 = <b>${nb(r)} %</b>.` }; },
  () => { const n = alea(200, 1500, 50), m = alea(28, 95), r = m; return { f: 29, t: "Panier moyen", q: `${nb(n * m)} € de chiffre d'affaires pour ${nb(n)} commandes. Quel est le panier moyen ?`, r, u: "€", c: `${nb(n * m)} ÷ ${nb(n)} = <b>${m} €</b>.` }; },
  () => { const v = alea(10, 90) * 1000, t = alea(8, 30) / 10, p = alea(30, 90, 5), r = v * t / 100 * p; return { f: 29, t: "Chiffre d'affaires d'un site", q: `${nb(v)} visites, taux de conversion de ${nb(t)} %, panier moyen de ${p} €. Quel est le chiffre d'affaires ?`, r, u: "€", tol: 1, c: `Commandes : ${nb(v)} × ${nb(t)} % = ${nb(v * t / 100, 0)}.<br>× ${p} € = <b>${nb(r, 0)} €</b>.` }; }
];

/* Planning de la fiche 7 : une solution vérifiée (lignes = créneaux, valeurs = téléacteurs) */

CALC.digital = CALCULS.map(f => { const x = f(); return { n: x.t, ch: 'f' + x.f, g() { const y = f(); return { q: y.q, r: y.r, u: y.u, s: y.c, tol: y.tol ?? Math.max(.06, Math.abs(y.r) * .002) }; } }; }); }
