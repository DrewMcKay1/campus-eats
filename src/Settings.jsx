const ACCENTS = ['#1f7a4d', '#2457d6', '#c2412d', '#7c3aed', '#b45309', '#0f766e'];
export const UI = { accent: '#1f7a4d', cB: '#d97706', cL: '#0284c7', cD: '#7c3aed', density: 'roomy', radius: '18', zoom: '1', board: 'on', price: 'on', motion: 'on', start: 'plan', hidden: [] };
export function applyUI(ui, dark) {
  const r = document.documentElement, u = { ...UI, ...ui };
  r.style.setProperty('--acc', dark ? `color-mix(in srgb, ${u.accent} 55%, white)` : u.accent);
  r.style.setProperty('--tint', `color-mix(in srgb, ${u.accent} ${dark ? 24 : 12}%, var(--surface))`);
  r.style.setProperty('--r', u.radius + 'px');
  r.style.setProperty('--zoom', u.zoom);
  for (const k of ['cB', 'cL', 'cD']) r.style.setProperty('--' + k, u[k]);
  r.dataset.hide = u.hidden.join(' ');
  for (const k of ['density', 'board', 'price', 'motion']) r.dataset[k] = u[k];
}
export default function Settings({ prefs, setPrefs, pages, mealPrefs, onSignOut }) {
  const ui = { ...UI, ...prefs.ui };
  const set = patch => setPrefs(p => ({ ...p, ui: { ...p.ui, ...patch } }));
  const pick = (label, value, options, onPick) => (
    <div className="set-row"><span>{label}</span><div className="seg">
      {options.map(([v, t]) => <button key={v} aria-pressed={value === v} onClick={() => onPick(v)}>{t}</button>)}
    </div></div>
  );
  return (
    <div className="settings">
      <h2>Settings</h2>
      <section><h3>Look</h3>
        {pick('Theme', !!prefs.darkMode, [[false, 'Light'], [true, 'Dark']], v => setPrefs(p => ({ ...p, darkMode: v })))}
        <div className="set-row"><span>Color</span><div className="swatches">
          {ACCENTS.map(c => <button key={c} aria-label={`Color ${c}`} aria-pressed={ui.accent === c} style={{ background: c }} onClick={() => set({ accent: c })} />)}
          <input type="color" aria-label="Custom color" value={ui.accent} onChange={e => set({ accent: e.target.value })} />
        </div></div>
        {pick('Corners', ui.radius, [['4', 'Square'], ['18', 'Soft'], ['28', 'Round']], v => set({ radius: v }))}
        {pick('Size', ui.zoom, [['0.9', 'Small'], ['1', 'Normal'], ['1.12', 'Large']], v => set({ zoom: v }))}
        {pick('Spacing', ui.density, [['compact', 'Compact'], ['roomy', 'Roomy']], v => set({ density: v }))}
        {pick('Animation', ui.motion, [['on', 'On'], ['off', 'Off']], v => set({ motion: v }))}
      </section>
      <section><h3>Meal colors</h3>
        {[['cB', 'Breakfast'], ['cL', 'Lunch'], ['cD', 'Dinner']].map(([k, t]) => <label className="set-row" key={k}>{t}<input type="color" value={ui[k]} onChange={e => set({ [k]: e.target.value })} /></label>)}
      </section>
      <section><h3>Plan page</h3>
        {pick('Week overview', ui.board, [['on', 'Show'], ['off', 'Hide']], v => set({ board: v }))}
        {pick('Meal prices', ui.price, [['on', 'Show'], ['off', 'Hide']], v => set({ price: v }))}
      </section>
      <section><h3>Navigation</h3>
        {pick('Open to', ui.start, pages.map(p => [p.v, p.label]), v => set({ start: v }))}
        <div className="set-row"><span>Pages shown</span><div className="seg">
          {pages.filter(p => p.v !== 'plan').map(p => <button key={p.v} aria-pressed={!ui.hidden.includes(p.v)}
            onClick={() => set({ hidden: ui.hidden.includes(p.v) ? ui.hidden.filter(x => x !== p.v) : [...ui.hidden, p.v] })}>{p.label}</button>)}
        </div></div>
      </section>
      <section><h3>Keyboard shortcuts</h3><p>← → change day · T jumps to today · Z undoes · Esc closes pop-ups</p></section>
      <section className="wide"><h3>Meals and account</h3>
        {mealPrefs}
        <button className="abtn" onClick={() => set(UI)}>Reset look</button>
        <button className="abtn" onClick={onSignOut}>Sign out</button>
      </section>
    </div>
  );
}
