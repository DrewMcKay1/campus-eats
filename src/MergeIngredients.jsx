import { useState } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon";

// Names that differ only by plural, word order or prep words are likely duplicates.
const norm = s => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/\b(fresh|large|medium|small|chopped|sliced|diced|minced)\b/g, "")
  .split(/[^a-z0-9%]+/).filter(Boolean).map(w => w.replace(/ies$/, "y").replace(/oes$/, "o").replace(/([^s])s$/, "$1")).sort().join(" ");

export default function MergeIngredients({ names, merges, onMerge, onUnmerge }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(""), [to, setTo] = useState("");
  const groups = {};
  names.forEach(n => (groups[norm(n)] ||= []).push(n));
  const dupes = Object.values(groups).filter(g => g.length > 1);
  const done = Object.entries(merges);
  const pick = (label, value, set, skip) => <select className="search" aria-label={label} value={value} onChange={e => set(e.target.value)}>
    <option value="">{label}</option>{names.filter(n => n !== skip).map(n => <option key={n}>{n}</option>)}</select>;
  return <>
    <button className="abtn" onClick={() => setOpen(true)}>Merge duplicates{dupes.length ? ` (${dupes.length})` : ""}</button>
    {open && createPortal(<div className="stat-bg" onClick={() => setOpen(false)}>
      <div className="merge-box" role="dialog" aria-label="Merge ingredients" onClick={e => e.stopPropagation()}>
        <header><h3>Merge ingredients</h3><button className="abtn dlg-x" aria-label="Close" onClick={() => setOpen(false)}><Icon n="x" /></button></header>
        <h4>Likely duplicates</h4>
        {!dupes.length && <p>None found. You can still merge any two below.</p>}
        {dupes.map(g => <div className="merge-row" key={g.join()}><span>Tap the name to keep</span>
          {g.map(n => <button className="abtn" key={n} onClick={() => onMerge(n, g.filter(x => x !== n))}>{n}</button>)}</div>)}
        <h4>Merge any two</h4>
        {pick("Duplicate", from, setFrom, to)}
        {pick("Merge into", to, setTo, from)}
        <button className="abtn pri" disabled={!from || !to} onClick={() => { onMerge(to, [from]); setFrom(""); setTo(""); }}>Merge</button>
        {done.length > 0 && <><h4>Merged</h4>{done.map(([a, b]) => <div className="merge-done" key={a}>
          <span>{a} → {b}</span><button className="abtn" onClick={() => onUnmerge(a)}>Undo</button></div>)}</>}
      </div>
    </div>, document.body)}
  </>;
}
