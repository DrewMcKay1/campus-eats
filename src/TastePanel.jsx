export default function TastePanel({ model: m, excluded, onToggle }) {
  const sorted = o => Object.entries(o).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]);
  const meals = sorted(m.ateMeal), max = Math.max(1, ...m.byDow);
  return (
    <section className="taste">
      <h3>Your taste profile</h3>
      <div className="meter"><i style={{ width: `${m.confidence}%` }} /></div>
      <p>{m.confidence}% trained</p>
      <div className="stats">{[[m.logged, 'meals eaten'], [m.streak, 'day streak'], [m.skipped, 'passed over']].map(([n, l]) => <div key={l}><b>{n}</b>{l}</div>)}</div>
      <div className="cols">
        <div><h4>Meals it learns from</h4>{!meals.length && <p>Tap Ate it on a meal to fill this</p>}
          {meals.map(([id]) => <p className="learned" key={id}>{m.names[id]}<button className="abtn" onClick={() => onToggle(id)}>Exclude</button></p>)}</div>
        <div><h4>Flavors</h4>{sorted(m.ateTag).slice(0, 5).map(([t]) => <p key={t}>{t}</p>)}
          {!!excluded.length && <h4>Excluded</h4>}
          {excluded.map(r => <p className="learned" key={r.id}>{r.name}<button className="abtn" onClick={() => onToggle(r.id)}>Include again</button></p>)}</div>
      </div>
      <div className="bars">{'SMTWTFS'.split('').map((d, i) => <div key={i}><i style={{ height: 4 + 48 * m.byDow[i] / max }} />{d}</div>)}</div>
    </section>
  );
}
