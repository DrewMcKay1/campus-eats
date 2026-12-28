// Learns meal taste from every saved week. Recent weeks count more.
const DAY = 864e5;
const bump = (o, k, v) => (o[k] = (o[k] || 0) + v);

export function learn({ allPlans, eaten, mealStatus, favorites, weekStart, dateOf, exclude }) {
  const m = { meal: {}, tag: {}, ing: {}, slot: {}, total: 0, logged: 0, skipped: 0, byDow: Array(7).fill(0), names: {}, ateMeal: {}, ateTag: {}, last: {}, days: new Set() };
  const now = new Date(); now.setHours(0, 0, 0, 0);
  for (const [wk, days] of Object.entries(allPlans)) {
    const dates = dateOf(Number(wk), weekStart);
    days.forEach((day, di) => Object.entries(day || {}).forEach(([mt, r]) => {
      if (!r || exclude?.[r.id]) return;
      const k = `${wk}|${di}|${mt}`, date = dates[di], ate = !!eaten[k], status = mealStatus[k];
      if (!ate && !status && date >= now) return; // untouched future plans teach nothing
      const w = (status ? -1 : ate ? 2 : 0.4) * 0.5 ** (Math.max(0, now - date) / (56 * DAY));
      const dow = date.getDay();
      bump(m.meal, r.id, w);
      (r.tags || []).forEach(t => bump(m.tag, t, w));
      (r.ings || []).forEach(i => bump(m.ing, i.item.toLowerCase(), w));
      bump(m.slot, `${dow}|${mt}|${r.effort}`, w);
      m.total += Math.abs(w);
      m.names[r.id] = r.name;
      if (ate) { if (!(m.last[r.id] > date)) m.last[r.id] = date; m.logged++; bump(m.ateMeal, r.id, 1); (r.tags || []).forEach(t => bump(m.ateTag, t, 1)); m.byDow[dow]++; m.days.add(date.toDateString()); }
      if (status) m.skipped++;
    }));
  }
  m.favorites = favorites;
  m.confidence = Math.min(100, Math.round(m.logged / 60 * 100));
  m.streak = 0;
  const d = new Date(now);
  if (!m.days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (m.days.has(d.toDateString())) { m.streak++; d.setDate(d.getDate() - 1); }
  return m;
}

export function predictWeek({ model: m, pool, owned, pantry, weekStart, locked = () => null }) {
  const used = {};
  const avg = (o, keys) => keys.length ? keys.reduce((s, k) => s + (o[k] || 0), 0) / keys.length : 0;
  const norm = 10 / (m.total + 5);
  let prev = {};
  const fixed = Array.from({ length: 7 }, (_, di) => ({ Breakfast: locked(di, 'Breakfast'), Lunch: locked(di, 'Lunch'), Dinner: locked(di, 'Dinner') }));
  fixed.forEach(d => Object.values(d).forEach(r => r && bump(used, r.id, 1)));
  return fixed.map((day, di) => {
    const dow = (weekStart + di) % 7, out = {};
    for (const mt of ['Breakfast', 'Lunch', 'Dinner']) {
      if (day[mt]) { out[mt] = day[mt]; continue; }
      let best, top = -Infinity;
      for (const r of pool(mt)) {
        const ings = r.ings || [];
        const names = ings.map(i => i.item.toLowerCase());
        const score =
          norm * (3 * (m.meal[r.id] || 0) + avg(m.tag, r.tags || []) + avg(m.ing, names) + (m.slot[`${dow}|${mt}|${r.effort}`] || 0)) +
          (m.favorites[r.id] ? 1.5 : 0) +
          (pantry ? names.filter(n => owned[n]).length / (names.length || 1) * 2 : 0) -
          2.5 * (used[r.id] || 0) - (prev[mt] === r.id ? 3 : 0) +
          Math.random() * (2 - 1.5 * m.confidence / 100); // explores more while still learning
        if (score > top) { top = score; best = r; }
      }
      out[mt] = best || null;
      if (best) bump(used, best.id, 1);
    }
    prev = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v?.id]));
    return out;
  });
}
