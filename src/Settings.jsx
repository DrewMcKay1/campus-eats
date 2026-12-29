import { useState } from 'react';
import Icon from './Icon';
const ACCENTS = ['#1f7a4d', '#2457d6', '#c2412d', '#7c3aed', '#b45309', '#0f766e'];
export const UI = { accent: '#1f7a4d', cB: '#d97706', cL: '#0284c7', cD: '#7c3aed', density: 'roomy', radius: '18', zoom: '1', board: 'on', price: 'on', motion: 'on', start: 'plan', hidden: [], undoSecs: '3' };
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
const TABS = [['food', 'utensils', 'Food', 'What gets planned'], ['look', 'star', 'Appearance', 'Colors and sizing'], ['layout', 'menu', 'Layout', 'Pages and calendar'], ['account', 'gear', 'Account', 'Reset and sign out']];
const Row = ({ title, hint, stack, children }) => (
  <div className={`st-row${stack ? ' stack' : ''}`}><div><b>{title}</b>{hint && <small>{hint}</small>}</div>{children}</div>
);
const Card = ({ title, children }) => <section className="st-card"><h3>{title}</h3>{children}</section>;
const Seg = ({ options, isOn, onPick }) => (
  <div className="seg">{options.map(([v, t]) => <button key={String(v)} aria-pressed={isOn(v)} onClick={() => onPick(v)}>{t}</button>)}</div>
);
const Switch = ({ label, on, onChange }) => <button role="switch" aria-checked={on} aria-label={label} className="st-sw" onClick={() => onChange(!on)} />;

export default function Settings({ prefs, setPrefs, pages, opts, onSave, onSignOut, accountNotifications }) {
  const [tab, setTab] = useState('food');
  const [avoid, setAvoid] = useState('');
  const [sure, setSure] = useState(false);
  const ui = { ...UI, ...prefs.ui };
  const set = patch => setPrefs(p => ({ ...p, ui: { ...p.ui, ...patch } }));
  const one = (value, options, onPick) => <Seg options={options} isOn={v => v === value} onPick={onPick} />;
  const many = (key, list) => <Seg options={list.map(x => [x, x])} isOn={v => prefs[key].includes(v)}
    onPick={v => onSave({ [key]: prefs[key].includes(v) ? prefs[key].filter(x => x !== v) : [...prefs[key], v] })} />;
  const addAvoid = e => {
    e.preventDefault();
    const a = avoid.trim();
    if (a && !prefs.avoid.includes(a)) onSave({ avoid: [...prefs.avoid, a] });
    setAvoid('');
  };
  const levels = list => list.map(x => [x.v, <>{x.l}<small>{x.s}</small></>]);

  return (
    <div className="st">
      <h2>Settings</h2>
      <nav className="st-tabs" aria-label="Settings sections">
        {TABS.map(([v, icon, label, hint]) => <button key={v} aria-pressed={tab === v} onClick={() => setTab(v)}>
          <Icon n={icon} /><span>{label}<small>{hint}</small></span></button>)}
      </nav>
      <div className="st-body" key={tab}>
        {tab === 'food' && <>
          <p className="st-note">Food choices apply the next time you build a week.</p>
          <Card title="What you eat">
            <Row stack title="Diet" hint="Pick any that apply">{many('dietary', opts.DIETARY)}</Row>
            <Row stack title="Cuisines" hint="Leave all off for a mix">{many('cuisine', opts.CUISINES)}</Row>
            <Row stack title="Ingredients to avoid" hint="Tap one to remove it">
              <form className="seg" onSubmit={addAvoid}>
                {prefs.avoid.map(a => <button type="button" key={a} aria-label={`Remove ${a}`} onClick={() => onSave({ avoid: prefs.avoid.filter(x => x !== a) })}>{a} ×</button>)}
                <input className="st-in" value={avoid} onChange={e => setAvoid(e.target.value)} placeholder="e.g. mushrooms" />
                <button type="submit">Add</button>
              </form>
            </Row>
          </Card>
          <Card title="Budget and time">
            <Row stack title="Price per meal"><div className="st-levels">{one(prefs.maxBudget, levels(opts.BUDGETS), v => onSave({ maxBudget: v }))}</div></Row>
            <Row stack title="Cooking effort"><div className="st-levels">{one(prefs.maxEffort, levels(opts.EFFORTS), v => onSave({ maxEffort: v }))}</div></Row>
          </Card>
          <Card title="Pantry">
            <Row title="Use what I have" hint="Favor meals with pantry ingredients"><Switch label="Use what I have" on={!!prefs.pantryPriority} onChange={v => onSave({ pantryPriority: v })} /></Row>
            <Row title="Low stock alerts" hint="Flag items that are running out"><Switch label="Low stock alerts" on={!!prefs.showLowStock} onChange={v => onSave({ showLowStock: v })} /></Row>
          </Card>
        </>}
        {tab === 'look' && <>
          <div className="st-preview" aria-hidden="true">
            {[['cB', 'Breakfast'], ['cL', 'Lunch'], ['cD', 'Dinner']].map(([k, t]) => <div key={k} style={{ borderTopColor: ui[k] }}><b style={{ color: ui[k] }}>{t}</b><i>Ate it</i></div>)}
          </div>
          <Card title="Theme">
            <Row title="Dark mode"><Switch label="Dark mode" on={!!prefs.darkMode} onChange={v => setPrefs(p => ({ ...p, darkMode: v }))} /></Row>
            <Row title="Main color">
              <div className="st-dots">
                {ACCENTS.map(c => <button key={c} aria-label={`Color ${c}`} aria-pressed={ui.accent === c} style={{ background: c }} onClick={() => set({ accent: c })} />)}
                <input type="color" aria-label="Custom color" value={ui.accent} onChange={e => set({ accent: e.target.value })} />
              </div>
            </Row>
            <Row title="Meal colors"><div className="st-dots">
              {[['cB', 'Breakfast'], ['cL', 'Lunch'], ['cD', 'Dinner']].map(([k, t]) => <label key={k}><input type="color" value={ui[k]} onChange={e => set({ [k]: e.target.value })} />{t}</label>)}
            </div></Row>
          </Card>
          <Card title="Shape and motion">
            <Row title="Corners">{one(ui.radius, [['4', 'Square'], ['18', 'Soft'], ['28', 'Round']], v => set({ radius: v }))}</Row>
            <Row title="Text size">{one(ui.zoom, [['0.9', 'Small'], ['1', 'Normal'], ['1.12', 'Large']], v => set({ zoom: v }))}</Row>
            <Row title="Spacing">{one(ui.density, [['compact', 'Compact'], ['roomy', 'Roomy']], v => set({ density: v }))}</Row>
            <Row title="Animations"><Switch label="Animations" on={ui.motion === 'on'} onChange={v => set({ motion: v ? 'on' : 'off' })} /></Row>
          </Card>
        </>}
        {tab === 'layout' && <>
          <Card title="Plan page">
            <Row title="Week overview" hint="All seven days under today's meals"><Switch label="Week overview" on={ui.board === 'on'} onChange={v => set({ board: v ? 'on' : 'off' })} /></Row>
            <Row title="Meal prices"><Switch label="Meal prices" on={ui.price === 'on'} onChange={v => set({ price: v ? 'on' : 'off' })} /></Row>
            <Row stack title="Week starts on"><div className="st-week">{one(prefs.weekStart, opts.DAYS.map((d, i) => [i, d.slice(0, 3)]), v => onSave({ weekStart: v }))}</div></Row>
          </Card>
          <Card title="Undo popup">
            <Row title="Stays on screen">{one(ui.undoSecs, [['2', '2 sec'], ['3', '3 sec'], ['5', '5 sec'], ['8', '8 sec']], v => set({ undoSecs: v }))}</Row>
          </Card>
          <Card title="Navigation">
            <Row stack title="Pages in the menu" hint="Plan always stays">
              <Seg options={pages.filter(p => p.v !== 'plan').map(p => [p.v, p.label])} isOn={v => !ui.hidden.includes(v)}
                onPick={v => set({ hidden: ui.hidden.includes(v) ? ui.hidden.filter(x => x !== v) : [...ui.hidden, v] })} />
            </Row>
            <Row stack title="Open the app to">{one(ui.start, pages.map(p => [p.v, p.label]), v => set({ start: v }))}</Row>
          </Card>
        </>}
        {tab === 'account' && <>
          <Card title="Account">
            <Row title="Reset appearance and layout" hint="Your meals and food choices stay"><button className="abtn" onClick={() => { if (sure) set(UI); setSure(!sure); }}>{sure ? 'Tap again to reset' : 'Reset'}</button></Row>
            <Row title="Sign out"><button className="abtn" onClick={onSignOut}>Sign out</button></Row>
          </Card>
          {accountNotifications}
          <div className="st-keys"><Card title="Keyboard shortcuts">
            {[['← →', 'Change day'], ['T', 'Jump to today'], ['Z', 'Undo'], ['Esc', 'Close pop-ups']].map(([k, t]) => <Row key={k} title={t}><kbd>{k}</kbd></Row>)}
          </Card></div>
        </>}
      </div>
    </div>
  );
}
