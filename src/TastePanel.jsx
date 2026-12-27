export default function TastePanel({ model: m }) {
  const top = o => Object.entries(o).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const max = Math.max(1, ...m.byDow);
  const list = (title, rows) => (
    <div><h4>{title}</h4>{rows.length ? rows.map(r => <p key={r}>{r}</p>) : <p>Mark meals eaten to fill this</p>}</div>
  );
  return (
    <section className="taste">
      <h3>Your taste profile</h3>
      <div className="meter"><i style={{ width: `${m.confidence}%` }} /></div>
      <p>{m.confidence}% trained</p>
      <div className="stats">
        {[[m.logged, 'meals eaten'], [m.streak, 'day streak'], [m.skipped, 'passed over']].map(([n, l]) => <div key={l}><b>{n}</b>{l}</div>)}
      </div>
      <div className="cols">
        {list('Go-to meals', top(m.ateMeal).map(([id]) => m.names[id]))}
        {list('Flavors', top(m.ateTag).map(([t]) => t))}
      </div>
      <div className="bars">{'SMTWTFS'.split('').map((d, i) => <div key={i}><i style={{ height: 4 + 48 * m.byDow[i] / max }} />{d}</div>)}</div>
    </section>
  );
}
