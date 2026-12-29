import { useState } from 'react';
import { createPortal } from 'react-dom';

export default function TastePanel({ model: m }) {
  const [open, setOpen] = useState(false);
  const sorted = o => Object.entries(o).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]);
  const meals = sorted(m.ateMeal), max = Math.max(1, ...m.byDow);
  return (
    <section className="taste">
      <h3>Your taste profile</h3>
      <div className="meter"><i style={{ width: `${m.confidence}%` }} /></div>
      <p>{m.confidence}% trained</p>
      <div className="stats">{[[m.logged, 'meals eaten'], [m.streak, 'day streak'], [m.skipped, 'passed over']].map(([n, l]) => <div key={l}><b>{n}</b>{l}</div>)}</div>
      <div className="cols">
        <div><h4>Most eaten<button className="q" aria-label="Meal statistics" onClick={() => setOpen(true)}>?</button></h4>
          {!meals.length && <p>Tap Ate it on a meal to fill this</p>}
          {meals.slice(0, 5).map(([id, n]) => <p className="learned" key={id}>{m.names[id]}<span>{n}×</span></p>)}</div>
        <div><h4>Flavors</h4>{sorted(m.ateTag).slice(0, 5).map(([t]) => <p key={t}>{t}</p>)}</div>
      </div>
      {open && createPortal(<div className="stat-bg" onClick={() => setOpen(false)}>
        <div className="stat-box" role="dialog" aria-label="Meal statistics" onClick={e => e.stopPropagation()}>
          <h3>Meal statistics</h3>
          <div className="stat-scroll">
          <table><thead><tr><th>Meal</th><th>Eaten</th><th>Share</th><th>Last</th></tr></thead>
            <tbody>{meals.map(([id, n]) => <tr key={id}><td>{m.names[id]}</td><td>{n}×</td><td>{Math.round(n / m.logged * 100)}%</td><td>{m.last[id].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</td></tr>)}</tbody></table>
          {!meals.length && <p>No meals marked as eaten yet.</p>}
          </div>
          <button className="abtn" ref={el => el?.focus({ preventScroll: true })} onClick={() => setOpen(false)}>Close</button>
        </div>
      </div>, document.body)}
      <div className="bars">{'SMTWTFS'.split('').map((d, i) => <div key={i}><i style={{ height: 4 + 48 * m.byDow[i] / max }} />{d}</div>)}</div>
    </section>
  );
}
