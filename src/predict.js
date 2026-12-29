// Learns taste from history, then builds a varied week: familiar + new-but-fitting + wildcard.
const DAY = 864e5, TYPES = ['Breakfast', 'Lunch', 'Dinner'], CUISINE = ['American', 'Italian', 'Mexican', 'Asian', 'Mediterranean'];
const bump = (o, k, v) => (o[k] = (o[k] || 0) + v);
const clamp = x => Math.max(-1.5, Math.min(1.5, x));
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const ingsOf = r => (r.ings || []).map(i => i.item.toLowerCase());
const feats = r => [...(r.tags || []).map(t => 't:' + t), ...ingsOf(r).map(i => 'i:' + i), 'e:' + r.effort, 'b:' + r.budget];
const REGULAR = 0.6; // this much evidence makes a meal one of your regulars
const fade = age => 0.5 ** (Math.max(0, age) / (70 * DAY)); // half as much weight every 10 weeks

export function learn({ allPlans, eaten, mealStatus, favorites, dislikes = {}, lockedMeals = {}, swaps = [], catalog, weekStart, dateOf, exclude }) {
  const m = { net: {}, up: {}, down: {}, upT: 0, downT: 0, base: {}, slot: {}, cuisine: {}, size: catalog.length,
    logged: 0, skipped: 0, byDow: Array(7).fill(0), names: {}, ateMeal: {}, ateTag: {}, last: {}, days: new Set(), favorites };
  const byId = Object.fromEntries(catalog.map(r => [r.id, r]));
  catalog.forEach(r => new Set(feats(r)).forEach(f => bump(m.base, f, 1 / catalog.length)));
  const add = (r, w, fw = w) => { // w: evidence about this meal, fw: about its ingredients and categories
    if (!r || exclude?.[r.id]) return;
    bump(m.net, r.id, w);
    feats(r).forEach(f => bump(fw > 0 ? m.up : m.down, f, Math.abs(fw)));
    m[fw > 0 ? 'upT' : 'downT'] += Math.abs(fw);
    if (fw > 0) (r.tags || []).forEach(t => CUISINE.includes(t) && bump(m.cuisine, t, fw));
  };
  const now = new Date(); now.setHours(0, 0, 0, 0);
  for (const [wk, days] of Object.entries(allPlans)) {
    const dates = dateOf(Number(wk), weekStart);
    days.forEach((day, di) => TYPES.forEach(mt => {
      const r = day?.[mt], k = `${wk}|${di}|${mt}`, date = dates[di];
      if (!r || exclude?.[r.id]) return;
      const ate = !!eaten[k], status = mealStatus[k];
      if (status) { m.skipped++; return; } // eating out / leftovers says nothing about taste
      if (!ate && date >= now) return;
      add(r, (ate ? 2 : lockedMeals[k] ? 1 : 0.1) * fade(now - date));
      if (!ate) return;
      const dow = date.getDay();
      bump(m.slot, `${dow}|${mt}|${r.effort}`, 1);
      m.names[r.id] = r.name;
      if (!(m.last[r.id] > date)) m.last[r.id] = date;
      m.logged++; bump(m.ateMeal, r.id, 1); (r.tags || []).forEach(t => bump(m.ateTag, t, 1));
      m.byDow[dow]++; m.days.add(date.toDateString());
    }));
  }
  swaps.forEach(s => { // what you replaced, and what you chose instead
    const w = fade(now - s.t);
    add(byId[s.to], 3 * w);
    add(byId[s.from], -1.5 * w, -0.6 * w);
    if (byId[s.from]) m.skipped++;
  });
  catalog.forEach(r => { if (favorites[r.id]) add(r, 3); if (dislikes[r.id]) add(r, -3); });
  m.confidence = Math.min(100, Math.round((m.logged + 2 * swaps.length) / 60 * 100));
  m.streak = 0;
  const d = new Date(now);
  if (!m.days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (m.days.has(d.toDateString())) { m.streak++; d.setDate(d.getDate() - 1); }
  return m;
}

// How well a meal matches what the model has learned about you.
function scorer(m, owned, pantry) {
  const idf = i => Math.log(1 + 1 / (m.base['i:' + i] || 1 / m.size));
  const aff = f => {
    const b = m.base[f] || 1 / m.size, lift = (n, t) => Math.log(((n || 0) + 8 * b) / ((t + 8) * b));
    return clamp(lift(m.up[f], m.upT) - lift(m.down[f], m.downT));
  };
  const fit = r => {
    const ings = ingsOf(r), tags = r.tags || [];
    return 1.2 * mean(tags.filter(t => CUISINE.includes(t)).map(t => aff('t:' + t))) +
      0.4 * mean(tags.filter(t => !CUISINE.includes(t)).map(t => aff('t:' + t))) +
      1.5 * ings.reduce((s, i) => s + idf(i) * aff('i:' + i), 0) / (ings.reduce((s, i) => s + idf(i), 0) || 1) +
      0.5 * aff('e:' + r.effort) + 0.3 * aff('b:' + r.budget) +
      (pantry ? ings.filter(i => owned[i]).length / (ings.length || 1) : 0);
  };
  return { idf, fit };
}

// Each meal's standing against the others of its type: mean 0, spread 1.
function standing(all, fit) {
  const scores = all.map(fit), mu = mean(scores), sd = Math.sqrt(mean(scores.map(x => (x - mu) ** 2))) || 1;
  return new Map(all.map((r, i) => [r, (scores[i] - mu) / sd]));
}

export function predictWeek({ model: m, pool, owned, pantry, weekStart, weekKey, history = {}, locked = () => null }) {
  const { idf, fit } = scorer(m, owned, pantry);
  const sim = (a, b) => { // ingredient overlap, rare ingredients count more
    if (!a || !b) return 0;
    const A = new Set(ingsOf(a)), B = new Set(ingsOf(b));
    let both = 0, all = 0;
    new Set([...A, ...B]).forEach(i => { all += idf(i); if (A.has(i) && B.has(i)) both += idf(i); });
    return all ? both / all : 0;
  };
  // Weeks since each meal was last planned (0 = in the week being rebuilt).
  const gap = {};
  for (let g = 3; g >= 0; g--) (history[weekKey - g] || []).forEach(day => TYPES.forEach(mt => day?.[mt] && (gap[day[mt].id] = g)));
  const tired = r => ([3, 2.5, 1.2, 0.5][gap[r.id]] || 0) * (m.favorites[r.id] ? 0.6 : 1);
  const total = Object.values(m.cuisine).reduce((s, x) => s + x, 0);
  const liked = Object.keys(m.cuisine).filter(c => m.cuisine[c] >= 0.15 * total);

  const week = Array.from({ length: 7 }, (_, di) => Object.fromEntries(TYPES.map(mt => [mt, locked(di, mt) || null])));
  const chosen = week.flatMap(d => Object.values(d)).filter(Boolean);
  const before = history[weekKey - 1] || [];

  for (const mt of TYPES) {
    const open = week.map((d, i) => d[mt] ? -1 : i).filter(i => i >= 0);
    const all = pool(mt);
    if (!open.length || !all.length) continue;
    const z = standing(all, fit);
    const net = r => m.net[r.id] || 0;
    const familiar = all.filter(r => net(r) >= REGULAR);
    const unseen = all.filter(r => Math.abs(net(r)) < REGULAR && !(r.id in gap));
    const inLiked = unseen.filter(r => !liked.length || (r.tags || []).some(t => liked.includes(t)));
    const fresh = [...(inLiked.length >= 10 ? inLiked : unseen)].sort((a, b) => z.get(b) - z.get(a));
    const picks = [];
    // Weighted random draw (higher score = more likely, never guaranteed).
    const draw = (list, score, why) => {
      let best, top = -Infinity;
      for (const r of list) {
        if (chosen.some(c => c.id === r.id)) continue;
        const clash = Math.max(0, ...chosen.map(c => sim(r, c)));
        const v = score(r) - 2 * clash - 0.6 * Math.log(-Math.log(Math.random() || 1e-9));
        if (v > top) { top = v; best = r; }
      }
      if (!best) return false;
      const { why: _old, ...meal } = best;
      const picked = why ? { ...meal, why } : meal;
      picks.push(picked); chosen.push(picked);
      return true;
    };
    const n = open.length;
    const wild = Math.floor(n / 7 + Math.random()), tryNew = Math.floor(2 * n / 7 + Math.random());
    const usual = Math.min(n - wild - tryNew, Math.ceil(familiar.length / 2)); // never more than half your regulars
    for (let i = 0; i < usual; i++) draw(familiar, r => z.get(r) + 1.5 * Math.tanh(net(r) / 4) - tired(r));
    for (let i = 0; i < tryNew; i++) draw(fresh.slice(0, Math.max(20, fresh.length / 4)), r => z.get(r), 'new');
    for (let i = 0; i < wild; i++) draw(unseen, () => 0, 'wild');
    while (picks.length < n && draw(all.filter(r => net(r) > -1), r => z.get(r) - tired(r)));
    while (picks.length < n) picks.push(all[Math.floor(Math.random() * all.length)]); // very strict filters

    // Order: try many shuffles, keep the one with the least repetition.
    let bestOrder, low = Infinity;
    for (let t = 0; t < 80; t++) {
      const order = [...picks];
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const at = Object.fromEntries(open.map((di, i) => [di, order[i]]));
      const cost = open.reduce((s, di) => {
        const r = at[di], dow = (weekStart + di) % 7;
        return s + (before[di]?.[mt]?.id === r.id ? 4 : 0) +
          sim(r, at[di - 1] || week[di - 1]?.[mt]) + sim(r, at[di + 1] || week[di + 1]?.[mt]) +
          TYPES.reduce((x, o) => x + (o === mt ? 0 : sim(r, week[di][o])), 0) -
          0.15 * Math.min(3, m.slot[`${dow}|${mt}|${r.effort}`] || 0);
      }, Math.random() * 0.5);
      if (cost < low) { low = cost; bestOrder = order; }
    }
    open.forEach((di, i) => (week[di][mt] = bestOrder[i]));
  }
  return week;
}

// How likely you are to pick each meal, for ordering the Replace list. Same taste score as
// predictWeek, without its randomness and variety rules. picked > 0 only for your regulars.
export function rankMeals({ model: m, meals, owned, pantry }) {
  const { fit } = scorer(m, owned, pantry), out = {};
  TYPES.forEach(mt => {
    const all = meals.filter(r => r.type === mt), z = standing(all, fit);
    all.forEach(r => {
      const net = m.net[r.id] || 0;
      out[r.id] = { picked: net >= REGULAR ? net : 0, score: z.get(r) + 1.5 * Math.tanh(net / 4) };
    });
  });
  return out;
}
