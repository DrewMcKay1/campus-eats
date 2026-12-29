import Icon from "./Icon";
import Settings, { applyUI } from "./Settings";
import { useState, useEffect, useMemo, useCallback, useRef, useLayoutEffect } from "react";
import { supabase } from "./supabaseClient";
import { createPortal } from "react-dom";
import { learn, predictWeek, rankMeals } from "./predict";
import TastePanel from "./TastePanel";
import WeekBoard, { AwayIcon } from "./WeekBoard";
import MergeIngredients from "./MergeIngredients";

const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
:root{
  --page-bg:#F3F5F9; --surface:#fff; --surface-alt:#F4F6FA;
  --text-primary:#172033; --text-secondary:#5E6B80; --text-muted:#8792A5;
  --border:#DCE2EB; --border-strong:#CBD4E0;
}
[data-theme="dark"]{
  --page-bg:#101722; --surface:#1A2332; --surface-alt:#222D3D;
  --text-primary:#E7ECF4; --text-secondary:#AAB5C7; --text-muted:#8491A5;
  --border:#303B4D; --border-strong:#3C4960;
}
body{font-family:'Manrope',sans-serif;font-size:14px;line-height:1.55;background:var(--page-bg);color:var(--text-primary);-webkit-font-smoothing:antialiased;transition:background .15s;}
h1,h2,h3,h4{font-family:'Manrope',sans-serif;}
::-webkit-scrollbar{width:5px;height:5px;}
::-webkit-scrollbar-thumb{background:#CBD5E1;border-radius:3px;}
::-webkit-scrollbar-track{background:transparent;}
@keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes modalIn{from{opacity:0;transform:translate(-50%,-50%) scale(.95)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}
.fade-up{animation:fadeUp .22s ease backwards}
.fade-in{animation:fadeIn .2s ease both}
button{font-family:'Manrope',sans-serif;cursor:pointer;}
input,select,textarea{font-family:'Manrope',sans-serif;font-size:13.5px;}
input:focus,select:focus,textarea:focus{outline:none;}
.pill{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:700;cursor:pointer;border:1.5px solid transparent;transition:all .13s;user-select:none;}
.pill.off{background:var(--page-bg);color:var(--text-secondary);border-color:var(--border-strong);}
.pill.off:hover{border-color:#94A3B8;color:var(--text-primary);}
.day-btn{width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:6px;border:none;background:transparent;color:rgba(255,255,255,.5);font-size:13px;font-weight:600;transition:all .12s;cursor:pointer;font-family:'Manrope',sans-serif;}
.day-btn:hover{background:rgba(255,255,255,.08);color:rgba(255,255,255,.85);}
.day-btn.active{background:rgba(255,255,255,.13);color:#fff;}
.abtn{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:7px 13px;border-radius:6px;font-size:12.5px;font-weight:700;border:1.5px solid var(--border-strong);background:var(--surface);color:var(--text-secondary);transition:all .14s;font-family:'Manrope',sans-serif;cursor:pointer;}
.abtn:hover{background:var(--surface-alt);border-color:#CBD5E1;}
.abtn:active{transform:scale(.97);}
.abtn.pri{background:var(--acc);border-color:var(--acc);color:#fff;}
.abtn.pri:hover{background:color-mix(in srgb,var(--acc) 84%,#000);}
.abtn.shop-on{background:var(--tint);border-color:var(--acc);color:var(--acc);}
.abtn.shop-on:hover{background:color-mix(in srgb,var(--acc) 14%,var(--surface));}
.icon-btn{border:none;background:transparent;padding:3px 5px;border-radius:5px;font-size:14px;cursor:pointer;transition:background .12s;line-height:1;}
.icon-btn:hover{background:var(--page-bg);}
.icon-btn.fav-on{color:#EF4444;}
.icon-btn.dis-on{color:#64748B;}
.check-box{width:17px;height:17px;border-radius:4px;border:2px solid #CBD5E1;background:var(--surface);display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer;transition:all .13s;}
.check-box.on{background:var(--acc);border-color:var(--acc);}
.meal-card{background:var(--surface);border:1.5px solid var(--border);border-radius:10px;padding:18px 18px 16px 22px;display:flex;flex-direction:column;transition:box-shadow .16s,border-color .16s;position:relative;}
@media(hover:hover) and (min-width:768px){.meal-card:hover{box-shadow:0 6px 20px rgba(0,0,0,.07);border-color:#CBD5E1;}}
.meal-card.swap-pick{border-color:var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 18%,transparent);cursor:pointer;}
.meal-card.swap-sel{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 10%,var(--surface));box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 24%,transparent);}
.meal-card.card-skip{background:var(--surface-alt);border-style:dashed;}
.meal-card.card-leftover{border-color:#D97706;background:#FFFBEB;}
[data-theme="dark"] .meal-card.card-leftover{background:rgba(217,119,6,.08);}
.rec-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:6px;cursor:pointer;transition:background .1s;}
.rec-row:hover{background:var(--surface-alt);}
.rec-row.sel{background:color-mix(in srgb,var(--acc) 10%,var(--surface));}

/* ── MOBILE ── */
.m-header{position:fixed;top:0;left:0;right:0;height:56px;background:var(--acc-panel);display:flex;align-items:center;justify-content:space-between;padding:0 16px;z-index:100;border-bottom:1px solid var(--acc-panel-border);transition:top .26s cubic-bezier(.4,0,.2,1);}
.m-bottom-nav{position:fixed;bottom:0;left:0;right:0;height:68px;background:var(--acc-panel);display:flex;align-items:center;border-top:1px solid var(--acc-panel-border);z-index:100;padding-bottom:env(safe-area-inset-bottom,0);}
.m-tab{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:none;background:transparent;color:rgba(255,255,255,.4);font-family:'Manrope',sans-serif;cursor:pointer;padding:6px 0;transition:color .12s,background .12s;-webkit-tap-highlight-color:transparent;border-radius:8px;}
.m-tab.active{color:var(--acc);background:rgba(255,255,255,.06);}
.m-tab-icon{font-size:20px;line-height:1;}
.m-tab-label{font-size:10px;font-weight:700;letter-spacing:.03em;}
.m-tab-plan{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:0;border:none;background:transparent;cursor:pointer;-webkit-tap-highlight-color:transparent;padding:0;margin:0;}
.m-tab-plan-circle{width:76px;height:76px;border-radius:50%;background:color-mix(in srgb,var(--acc) 48%,var(--acc-panel));border:2px solid var(--acc-panel-border);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:28px;margin-top:-34px;margin-bottom:-8px;transition:transform .12s,border-color .12s,background .12s;filter:none;}
.m-tab-plan-circle.active{border-color:var(--acc);background:var(--acc);}
.m-tab-plan:active .m-tab-plan-circle{transform:scale(.93);}
.m-tab-plan-emoji{font-size:28px;line-height:1;filter:brightness(0) invert(1);}
.m-tab-plan-label{font-size:9.5px;font-weight:700;letter-spacing:.04em;font-family:'Manrope',sans-serif;color:rgba(255,255,255,.45);line-height:1;margin-top:1px;}
.m-tab-plan-label.active{color:var(--acc);}
.m-content{position:fixed;top:56px;bottom:68px;left:0;right:0;overflow-y:auto;-webkit-overflow-scrolling:touch;background:var(--page-bg);transition:top .26s cubic-bezier(.4,0,.2,1);}
.m-page{padding:16px 14px 20px;min-height:100%;}
.m-day-strip{background:var(--acc-panel);padding:10px 16px 12px;position:sticky;top:0;z-index:10;}
.m-day-strip-sub{overflow:hidden;transition:max-height .25s ease,opacity .25s ease,padding .25s ease;}
.m-day-strip-sub.visible{max-height:80px;opacity:1;}
.m-day-strip-sub.hidden{max-height:0;opacity:0;padding-top:0;padding-bottom:0;}
.slide-panel{position:fixed;top:0;bottom:0;width:min(82vw,300px);background:var(--acc-panel);z-index:200;transition:transform .28s cubic-bezier(.4,0,.2,1);display:flex;flex-direction:column;overflow:hidden;}
.slide-panel.left{left:0;transform:translateX(-100%);}
.slide-panel.left.open{transform:translateX(0);}
.slide-panel.right{right:0;transform:translateX(100%);}
.slide-panel.right.open{transform:translateX(0);}
.slide-overlay{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:199;opacity:0;pointer-events:none;transition:opacity .28s ease;}
.slide-overlay.open{opacity:1;pointer-events:all;}
.m-day-arrow{width:34px;height:34px;border:1.5px solid rgba(255,255,255,.22);background:transparent;border-radius:50%;color:#fff;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent;transition:background .12s;flex-shrink:0;}
.m-day-arrow:active{background:rgba(255,255,255,.15);}
.m-swap-banner{position:fixed;bottom:76px;left:12px;right:12px;background:var(--acc-panel);border:1.5px solid rgba(234,179,8,.4);border-radius:10px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;z-index:90;box-shadow:0 4px 20px rgba(0,0,0,.25);}
@keyframes slideInLeft{from{opacity:0;transform:translateX(-20px)}to{opacity:1;transform:translateX(0)}}
@keyframes slideInRight{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}
.slide-left{animation:slideInLeft .2s ease both}
.slide-right{animation:slideInRight .2s ease both}
@media print{
  body *{visibility:hidden;}
  .print-area,.print-area *{visibility:visible;}
  .print-area{position:absolute;left:0;top:0;width:100%;padding:20px;}
  .no-print{display:none!important;}
}
`;
import { MEALS as R } from "./mealsData.js";


/* ─── CONSTANTS ─── */
const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const DAYS_S = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const DOW_FULL = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const DOW_SHORT = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MT = ["Breakfast","Lunch","Dinner"];
const CAT_ORDER = ["Produce","Meat & Fish","Dairy & Eggs","Grains & Bread","Canned & Jarred","Pantry & Spices"];
const CAT_ICON = {"Produce":<Icon n="leaf"/>,"Meat & Fish":<Icon n="meat"/>,"Dairy & Eggs":<Icon n="egg"/>,"Grains & Bread":<Icon n="wheat"/>,"Canned & Jarred":<Icon n="can"/>,"Pantry & Spices":<Icon n="can"/>};
const MT_COLOR = {Breakfast:"#D97706",Lunch:"#0284C7",Dinner:"#6D28D9"};
const MT_BG    = {Breakfast:"#FEF3C7",Lunch:"#E0F2FE",Dinner:"#EDE9FE"};
const DIETARY  = ["Vegetarian","Vegan","Dairy-Free","Gluten-Free","No Pork","No Shellfish","No Peanuts"];
const CUISINES = ["American","Italian","Mexican","Asian","Mediterranean"];
const BUDGETS  = [{v:1,l:"Budget",s:"< $3 / meal"},{v:2,l:"Moderate",s:"$3–5 / meal"},{v:3,l:"Flexible",s:"$5+ / meal"}];
const EFFORTS  = [{v:1,l:"Quick",s:"< 10 min"},{v:2,l:"Easy",s:"10–20 min"},{v:3,l:"Any",s:"up to 30 min"}];
function getLocalTimeZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Denver"; }
  catch { return "America/Denver"; }
}
const DEFAULT_PREFS = {
  dietary:[],cuisine:[],maxBudget:3,maxEffort:3,avoid:[],pantryPriority:false,
  weekStart:1,darkMode:false,showLowStock:true,
  mealNotifications:{
    timeZone:getLocalTimeZone(),
    breakfast:{enabled:true,time:"07:30"},
    lunch:{enabled:true,time:"11:30"},
    dinner:{enabled:true,time:"17:30"},
    weekly:{enabled:false,day:0,time:"17:00"}
  }
};

// Day-of-week labels rotated to start on the person's preferred day.
// weekStart follows JS Date.getDay() convention: 0=Sunday ... 6=Saturday.
function weekDayLabels(weekStart=1, short=false) {
  const base = short ? DOW_SHORT : DOW_FULL;
  return Array.from({length:7},(_,i)=>base[(weekStart+i)%7]);
}

/* ─── HELPERS ─── */
function sh(str) { let h=0; for(let i=0;i<str.length;i++) h=(Math.imul(31,h)+str.charCodeAt(i))|0; return Math.abs(h); }
function pick(arr,s) { return arr.length ? arr[sh(s)%arr.length] : null; }
function dc(x) { return JSON.parse(JSON.stringify(x)); }

// Applies a user's per-recipe ingredient customizations (hidden + added ingredients)
// to a meal object without mutating the original. `overrides` is the whole
// {[mealId]: {hidden:{itemLower:true}, added:[ing,...]}} map.
// Merged ingredient names: lowercase duplicate -> the name to keep.
let MERGES = {};
const canon = i => MERGES[i.item.toLowerCase()] ? {...i, item: MERGES[i.item.toLowerCase()]} : i;

function applyIngOverrides(meal, overrides) {
  if (!meal) return meal;
  const ov = overrides && overrides[meal.id];
  if (!ov) return meal.ings ? {...meal, ings: meal.ings.map(canon)} : meal;
  let ings = meal.ings || [];
  if (ov.hidden && Object.keys(ov.hidden).length) {
    ings = ings.filter(i=>!ov.hidden[i.item.toLowerCase()]);
  }
  if (ov.added && ov.added.length) {
    ings = [...ings, ...ov.added];
  }
  return { ...meal, ings: ings.map(canon) };
}

// Scales a free-text ingredient amount ("2 cups", "1/2 tsp", "1 clove") by a
// ratio, for the recipe-modal servings adjuster. Only amounts with a
// recognizable leading number/fraction are scaled; things like "to taste" or
// "a pinch" are left exactly as written since there's nothing safe to scale.
function trimNum(n) {
  const r = Math.round(n*100)/100;
  return String(r);
}
function scaleQty(qtyStr, ratio) {
  if (!qtyStr || ratio===1) return qtyStr;
  const frac = qtyStr.match(/^(\d+)\s*\/\s*(\d+)/);
  if (frac) {
    const val = (parseInt(frac[1],10)/parseInt(frac[2],10)) * ratio;
    return trimNum(val) + qtyStr.slice(frac[0].length);
  }
  const dec = qtyStr.match(/^(\d+(\.\d+)?)/);
  if (dec) {
    const val = parseFloat(dec[1]) * ratio;
    return trimNum(val) + qtyStr.slice(dec[0].length);
  }
  return qtyStr;
}

// Builds the master "ingredient bank" — every distinct ingredient the app already
// knows about (from built-in recipes, custom meals, and one-off additions to
// existing recipes), keyed by lowercase name. This is what powers the Pantry
// list and the ingredient-name autocomplete, and keeps naming consistent so the
// shopping list doesn't end up with near-duplicate entries like "Egg" / "Eggs".
function buildIngredientBank(customMeals, ingOverrides) {
  const m = {};
  const add = i => {
    if (!i || !i.item) return;
    i = canon(i);
    const k = i.item.toLowerCase();
    if (!m[k]) m[k] = {item:i.item, cat:i.cat, pkg:i.pkg, pkgCost:i.pkgCost, servingsPer:i.servingsPer||null};
  };
  R.forEach(r=>(r.ings||[]).forEach(add));
  (customMeals||[]).forEach(meal=>(meal.ings||[]).forEach(add));
  Object.values(ingOverrides||{}).forEach(ov=>(ov.added||[]).forEach(add));
  return m;
}

// Small search-as-you-type dropdown used wherever a person types an ingredient
// name, so they can match an ingredient the app already knows about instead of
// typing a fresh (possibly slightly different) name and its pricing from scratch.
function IngAutocomplete({value,onChange,onSelectMatch,bankList,placeholder,style}) {
  const [open,setOpen] = useState(false);
  const q = value.trim().toLowerCase();
  const matches = q.length>0
    ? bankList.filter(b=>b.item.toLowerCase().includes(q) && b.item.toLowerCase()!==q).slice(0,6)
    : [];
  return (
    <div style={{position:"relative"}}>
      <input value={value}
        onChange={e=>{onChange(e.target.value);setOpen(true);}}
        onFocus={()=>setOpen(true)}
        onBlur={()=>setTimeout(()=>setOpen(false),150)}
        placeholder={placeholder}
        style={style}/>
      {open && matches.length>0 && (
        <div style={{position:"absolute",top:"100%",left:0,right:0,zIndex:30,marginTop:3,
          background:"var(--surface)",border:"1.5px solid var(--border-strong)",borderRadius:7,
          boxShadow:"0 8px 24px rgba(15,23,42,.14)",maxHeight:172,overflow:"auto"}}>
          {matches.map((m,i)=>(
            <div key={i}
              onMouseDown={e=>{e.preventDefault();onSelectMatch(m);setOpen(false);}}
              style={{padding:"8px 11px",cursor:"pointer",fontSize:12.5,color:"var(--text-primary)",
                borderBottom:i<matches.length-1?"1px solid #F5F7FA":"none",
                display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}
              onMouseEnter={e=>e.currentTarget.style.background="#F8FAFC"}
              onMouseLeave={e=>e.currentTarget.style.background="#fff"}>
              <span>{m.item}</span>
              <span style={{fontSize:10,color:"var(--text-muted)",whiteSpace:"nowrap"}}>{m.cat}{m.pkgCost?` · $${m.pkgCost.toFixed(2)}`:""}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function matchRecipes(mealType, prefs, dislikes={}, customMeals=[]) {
  const allMeals = [...R, ...customMeals];
  return allMeals.filter(r => {
    if (r.type !== mealType) return false;
    if (dislikes[r.id]) return false;
    if (r.budget > prefs.maxBudget) return false;
    if (r.effort > prefs.maxEffort) return false;
    if (prefs.dietary.includes("Vegetarian") && !r.tags.includes("Vegetarian") && !r.tags.includes("Vegan")) return false;
    if (prefs.dietary.includes("Vegan") && !r.tags.includes("Vegan")) return false;
    if (prefs.dietary.includes("No Pork") && r.ings.some(i=>/sausage|bacon|pork|ham/i.test(i.item))) return false;
    if (prefs.dietary.includes("Dairy-Free") && r.ings.some(i=>/milk|cheese|butter|cream|yogurt/i.test(i.item))) return false;
    if (prefs.dietary.includes("Gluten-Free") && r.ings.some(i=>/bread|pasta|flour|noodle|ramen|bagel|pita|tortilla|crouton|breadcrumb|pancake/i.test(i.item))) return false;
    if (prefs.dietary.includes("No Shellfish") && r.ings.some(i=>/shrimp|crab|lobster|clam|oyster|mussel/i.test(i.item))) return false;
    if (prefs.dietary.includes("No Peanuts") && r.ings.some(i=>/peanut/i.test(i.item))) return false;
    if (prefs.cuisine.length > 0 && !prefs.cuisine.some(c=>r.tags.includes(c))) return false;
    if (prefs.avoid.some(av=>r.ings.some(i=>i.item.toLowerCase().includes(av.toLowerCase())))) return false;
    return true;
  });
}

function buildDay(prefs, key, di, dislikes={}, owned={}, customMeals=[]) {
  const allMeals = [...R, ...customMeals];
  const obj = {};
  MT.forEach((mt, mi) => {
    let pool = matchRecipes(mt, prefs, dislikes, customMeals);
    const fallback = allMeals.filter(r=>r.type===mt&&!dislikes[r.id]);
    if (!pool.length) pool = fallback.length ? fallback : allMeals.filter(r=>r.type===mt);
    // Pantry priority: sort pool so meals with more owned ingredients come first
    if (prefs.pantryPriority && Object.keys(owned).some(k=>owned[k])) {
      pool = [...pool].sort((a,b)=>{
        const scoreA = a.ings.filter(i=>owned[i.item.toLowerCase()]).length / (a.ings.length||1);
        const scoreB = b.ings.filter(i=>owned[i.item.toLowerCase()]).length / (b.ings.length||1);
        return scoreB - scoreA;
      });
    }
    obj[mt] = pick(pool, `${key}-${di}-${mi}`);
  });
  return obj;
}
function buildWeek(prefs, key="w", dislikes={}, owned={}, customMeals=[]) {
  return DAYS.map((_, di) => buildDay(prefs, key, di, dislikes, owned, customMeals));
}

// When rebuilding a week (e.g. "Save & Rebuild" after a preference change), any
// meal slot the person explicitly locked should be carried forward untouched
// instead of being re-rolled along with everything else.
function applyLocks(newDayPlans, oldDayPlans, off, lockedMeals) {
  if (!oldDayPlans) return newDayPlans;
  return newDayPlans.map((day, di) => {
    const out = {...day};
    MT.forEach(mt => {
      const k = `${off}|${di}|${mt}`;
      if (lockedMeals[k] && oldDayPlans[di] && oldDayPlans[di][mt]) out[mt] = oldDayPlans[di][mt];
    });
    return out;
  });
}

// When the person changes which day the week starts on, the underlying plan data
// (keyed by an absolute week id + day-index) needs to be re-bucketed so every
// meal stays on the exact same real-world calendar date it was already on —
// nothing should visually shift to a different day just because the week's
// start day changed. This only touches the day-bucketing convention; it never
// depends on "today", so it can't introduce any drift of its own.
function remapPlansForWeekStart(oldAllPlans, oldWeekStart, newWeekStart, newPrefs, dislikes, owned, customMeals) {
  if (oldWeekStart === newWeekStart) return oldAllPlans;
  const newEpoch = weekEpochStart(newWeekStart);
  const result = {};
  Object.entries(oldAllPlans).forEach(([keyStr, dayPlans])=>{
    const absOld = parseInt(keyStr,10);
    if (Number.isNaN(absOld) || !Array.isArray(dayPlans)) return;
    const oldWeekMon = mondayForAbsKey(absOld, oldWeekStart);
    dayPlans.forEach((dayObj, dayIdx)=>{
      const date = new Date(oldWeekMon); date.setDate(oldWeekMon.getDate()+dayIdx);
      const dow = date.getDay();
      const diff = (dow - newWeekStart + 7) % 7;
      const newWeekMon = new Date(date); newWeekMon.setDate(date.getDate()-diff); newWeekMon.setHours(0,0,0,0);
      const newAbsKey = Math.round((newWeekMon.getTime() - newEpoch.getTime())/(7*864e5));
      if (!result[newAbsKey]) result[newAbsKey] = Array.from({length:7},()=>null);
      result[newAbsKey][diff] = dayObj;
    });
  });
  // Changing the start day can expose a day that spilled into a week the person
  // never generated before — fill any such gaps the same way a fresh visit would.
  Object.keys(result).forEach(keyStr=>{
    const absKey = parseInt(keyStr,10);
    result[keyStr] = result[keyStr].map((dayObj,dayIdx)=>
      dayObj || buildDay(newPrefs, `w${absKey}`, dayIdx, dislikes, owned, customMeals));
  });
  return result;
}

// Same re-bucketing, but for the flat "{absKey}|{dayIdx}|{mealType}" maps
// (eaten, lockedMeals, mealStatus, addedToList) instead of the plan data
// itself — keeps a meal's eaten/locked/skip/shopping-list status pinned to
// the same calendar day its plan data is pinned to.
function remapSlotsForWeekStart(oldSlots, oldWeekStart, newWeekStart) {
  if (oldWeekStart === newWeekStart) return oldSlots;
  const newEpoch = weekEpochStart(newWeekStart);
  const result = {};
  Object.entries(oldSlots||{}).forEach(([k,v])=>{
    const parts = k.split("|");
    if (parts.length !== 3) { result[k]=v; return; }
    const absOld = parseInt(parts[0],10);
    if (Number.isNaN(absOld)) { result[k]=v; return; }
    const dayIdx = parseInt(parts[1],10);
    const oldWeekMon = mondayForAbsKey(absOld, oldWeekStart);
    const date = new Date(oldWeekMon); date.setDate(oldWeekMon.getDate()+dayIdx);
    const dow = date.getDay();
    const diff = (dow - newWeekStart + 7) % 7;
    const newWeekMon = new Date(date); newWeekMon.setDate(date.getDate()-diff); newWeekMon.setHours(0,0,0,0);
    const newAbsKey = Math.round((newWeekMon.getTime()-newEpoch.getTime())/(7*864e5));
    result[`${newAbsKey}|${diff}|${parts[2]}`] = v;
  });
  return result;
}

// `refDate` lets callers ask "what was the Monday (or whichever weekStart
// day) for this offset, as of some OTHER date" instead of as of right now —
// used below to re-derive old data relative to when it was actually saved,
// and to anchor a fixed epoch that never depends on "now" at all.
function getMon(off=0, weekStart=1, refDate=null) {
  const n=refDate?new Date(refDate):new Date(), d=n.getDay(), m=new Date(n);
  const diff = (d - weekStart + 7) % 7;
  m.setDate(n.getDate()-diff+off*7); m.setHours(0,0,0,0); return m;
}
function getWeekDates(off=0, weekStart=1) {
  const m=getMon(off, weekStart);
  return Array.from({length:7},(_,i)=>{ const d=new Date(m); d.setDate(m.getDate()+i); return d; });
}
function todayIdx(weekStart=1) { const d=new Date().getDay(); return (d - weekStart + 7) % 7; }
function sameDay(a,b) { return a.toDateString()===b.toDateString(); }
// Local calendar-day key (e.g. "2026-8-23") — used to detect the first time
// the app is opened on a new day, so we know when to snap back to today's
// plan instead of restoring wherever the person left off.
function todayKey() { const d=new Date(); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; }
// Inverse of todayKey() — turns a saved "YYYY-M-D" string back into a Date,
// so we can ask "what was 'today' the last time this was saved" instead of
// always assuming it means right now.
function parseDayKey(key) {
  const [y,m,d] = key.split("-").map(Number);
  return new Date(y, m-1, d);
}

// ── Stable week identifiers ──────────────────────────────────────────────
// Every piece of state that's bucketed by week (allPlans, eaten, lockedMeals,
// mealStatus, addedToList) used to be keyed directly by a "weekOff" — an
// integer meaning "N weeks from whatever the current real week happens to be
// right now". That's fine for on-screen navigation (arrow buttons, "T" for
// today), but it is NOT safe to persist: the same integer means a different
// real calendar week every time the actual current week rolls over, so data
// saved under weekOff 0 one week silently becomes "this week's data" again
// after next Monday, even though it was never re-generated — meals appear to
// jump forward in time.
//
// weekAbsKey converts a live weekOff into a fixed, non-drifting id by
// measuring it from WEEK_EPOCH_BASE — an arbitrary calendar date that never
// changes — instead of from "now". The same real 7-day week always produces
// the same id, no matter what day the app happens to be opened on. Pass
// `refDate` only when re-deriving what a live weekOff meant on some earlier
// date (used during one-time migration of old data).
const WEEK_EPOCH_BASE = new Date(2020,0,1); WEEK_EPOCH_BASE.setHours(0,0,0,0);
// The fixed start-of-week date (per a given weekStart convention) that
// contains WEEK_EPOCH_BASE — this, not WEEK_EPOCH_BASE itself, is what every
// key is actually measured from, so the math is always an exact whole number
// of 7-day weeks with no rounding ambiguity.
function weekEpochStart(weekStart=1) { return getMon(0, weekStart, WEEK_EPOCH_BASE); }
function weekAbsKey(off, weekStart=1, refDate=null) {
  const monday = getMon(off, weekStart, refDate);
  const epoch = weekEpochStart(weekStart);
  return Math.round((monday.getTime()-epoch.getTime())/(7*864e5));
}
// Inverse of weekAbsKey — the start-of-week Date for a stored absolute key.
function mondayForAbsKey(absKey, weekStart=1) {
  const epoch = weekEpochStart(weekStart);
  return new Date(epoch.getTime()+absKey*7*864e5);
}
// Inverse direction for navigation: turns a stored absolute week key back
// into a live "weeks from today" weekOff, i.e. what setWeekOff expects. This
// is NOT the same number as the abs key itself (the abs key is measured from
// a fixed 2020 epoch, so treating it as a live offset would jump the calendar
// hundreds of weeks away) — it has to be re-measured from *this* real week.
function absKeyToWeekOff(absKey, weekStart=1) {
  const monday = mondayForAbsKey(absKey, weekStart);
  const thisMonday = getMon(0, weekStart);
  return Math.round((monday.getTime()-thisMonday.getTime())/(7*864e5));
}
function getWeekDatesForAbsKey(absKey, weekStart=1) {
  const m = mondayForAbsKey(absKey, weekStart);
  return Array.from({length:7},(_,i)=>{ const d=new Date(m); d.setDate(m.getDate()+i); return d; });
}
function fmt(d) { return d.toLocaleDateString("en-US",{month:"short",day:"numeric"}); }
function fmtM(d) { return d.toLocaleDateString("en-US",{month:"long",year:"numeric"}); }
function useCost(meal) { return (meal?.ings||[]).reduce((s,i)=>s+i.use,0); }
function initOwned() {
  const s = {};
  R.forEach(r=>r.ings.forEach(i=>{ if(i.owned) s[i.item.toLowerCase()]=true; }));
  return s;
}

/* ─── SMALL UI ─── */
function CBox({on,toggle,size=17}) {
  const checkW = Math.round(size*0.59), checkH = Math.round(size*0.47);
  return (
    <div className={`check-box${on?" on":""}`} onClick={toggle}
      style={{width:size,height:size,borderRadius:Math.max(3,Math.floor(size/4))}}>
      {on && <svg width={checkW} height={checkH} viewBox="0 0 10 8" fill="none">
        <path d="M1 4l3 3 5-6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>}
    </div>
  );
}

function Pill({label,active,color="var(--acc)",onClick}) {
  return (
    <span onClick={onClick} className={`pill${active?"":" off"}`}
      style={active?{background:`color-mix(in srgb,${color} 13%,var(--surface))`,color,borderColor:`color-mix(in srgb,${color} 45%,transparent)`}:{}}>
      {label}
    </span>
  );
}

function MTag({type}) {
  return <span style={{display:"inline-block",padding:"2px 8px",borderRadius:20,background:MT_BG[type],color:MT_COLOR[type],fontSize:11,fontWeight:700,letterSpacing:".04em"}} data-t={type}>{type.toUpperCase()}</span>;
}

// Small dropdown for week-level actions (copy last week / repeat a day), used
// in both the desktop sidebar and the mobile "Weeks & Days" panel — both are
// on a dark background, so this is styled for that context specifically.
function AwayPanel({week,day,onBack}) {
  const [show,setShow] = useState(false); // tap the suitcase to reveal "I'm back"
  return <div className="away"><div className="away-mid">
    <button className="away-case" aria-label="Out of town options" aria-expanded={show} onClick={()=>setShow(v=>!v)}><AwayIcon/></button>
    <b>Out of town</b><p>{week?"You're away all week.":`You're away ${day}.`} No meals planned.</p>
    <button className={`abtn away-back${show?" show":""}`} onClick={onBack}>I'm back in town</button>
  </div></div>;
}

function WeekActionsMenu({onCopyPrevious,onRepeatDay,selDayLabel,
                           onCopyDay,onPasteDay,canPaste,pasteLabel,
                           onToggleLockDay,dayLocked,onToggleLockWeek,weekLocked,
                           dayAway,weekAway,onAway}) {
  const [open,setOpen] = useState(false);
  const box = useRef(null);
  useEffect(()=>{ if(!open) return;
    const off=e=>{ if(e.key==="Escape"||(e.type==="pointerdown"&&!box.current.contains(e.target))) setOpen(false); };
    document.addEventListener("pointerdown",off); document.addEventListener("keydown",off);
    return ()=>{ document.removeEventListener("pointerdown",off); document.removeEventListener("keydown",off); };
  },[open]);
  const itemStyle = {display:"block",width:"100%",textAlign:"left",padding:"9px 12px",border:"none",
    background:"transparent",color:"rgba(255,255,255,.8)",fontSize:12,fontWeight:600,cursor:"pointer",
    fontFamily:"'Manrope',sans-serif"};
  const disabledItemStyle = {...itemStyle,color:"rgba(255,255,255,.3)",cursor:"default"};
  const dividerStyle = {height:1,background:"rgba(255,255,255,.1)",margin:"4px 0"};
  return (
    <div ref={box} className="wam" style={{position:"relative",marginTop:6}}>
      <button onClick={()=>setOpen(o=>!o)}>
        Week actions
      </button>
      {open && (
        <>
          <div className="wm">
            <button onClick={()=>{onCopyPrevious();setOpen(false);}}>
              <Icon n="copy"/> Copy last week's plan here
            </button>
            <button onClick={()=>{onRepeatDay();setOpen(false);}}>
              <Icon n="repeat"/> Repeat {selDayLabel}'s meals all week
            </button>
            <div className="wm-hr"/>
            <button onClick={()=>{onCopyDay();setOpen(false);}}>
              <Icon n="copy"/> Copy {selDayLabel}'s meals
            </button>
            <button disabled={!canPaste} onClick={()=>{onPasteDay();setOpen(false);}}>
              <Icon n="save"/> {canPaste ? `Paste ${pasteLabel}'s meals into ${selDayLabel}` : "Paste a day (copy one first)"}
            </button>
            <div className="wm-hr"/>
            <button onClick={()=>{onToggleLockDay();setOpen(false);}}>
              <Icon n={dayLocked?"unlock":"lock"}/> {dayLocked ? `Unlock ${selDayLabel}` : `Lock ${selDayLabel}`}
            </button>
            <button onClick={()=>{onToggleLockWeek();setOpen(false);}}>
              <Icon n={weekLocked?"unlock":"lock"}/> {weekLocked ? "Unlock whole week" : "Lock whole week"}
            </button>
            <div className="wm-hr"/>
            {!weekAway&&<button onClick={()=>{onAway(false,!dayAway);setOpen(false);}}>
              <AwayIcon/> {dayAway ? `${selDayLabel}: back in town` : `Set ${selDayLabel} as out of town`}
            </button>}
            <button onClick={()=>{onAway(true,!weekAway);setOpen(false);}}>
              <AwayIcon/> {weekAway ? "Week: back in town" : "Set whole week as out of town"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Modal({onClose,children,width=560}) {
  return (
    <>
      <div className="fade-in" onClick={onClose||undefined}
        style={{position:"fixed",inset:0,background:"rgba(15,23,42,.5)",zIndex:800,cursor:onClose?"pointer":"default"}}/>
      <div style={{
        position:"fixed",
        /* On mobile: fill most of the screen so header+footer are always reachable */
        top:"50%",
        left:"50%",transform:"translate(-50%,-50%)",
        zIndex:801,
        width:`min(${width}px,94vw)`,
        /* Max height = viewport minus top offset minus some bottom padding */
        maxHeight:"calc(100dvh - max(32px, env(safe-area-inset-top,32px)) - 16px)",
        display:"flex",
        flexDirection:"column",
        background:"var(--surface)",
        borderRadius:12,
        boxShadow:"0 24px 64px rgba(0,0,0,.22)",
        overflow:"hidden",
        animation:"modalIn .2s ease both",
        willChange:"transform, opacity"
      }}>
        {children}
      </div>
    </>
  );
}

function MHead({title,sub,onClose}) {
  return (
    <div style={{padding:"20px 22px 14px",borderBottom:"1px solid var(--border)",flexShrink:0}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div style={{flex:1}}>
          <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:20,fontWeight:800,color:"var(--text-primary)"}}>{title}</h3>
          {sub && <div style={{fontSize:13,color:"var(--text-secondary)",marginTop:3}}>{sub}</div>}
        </div>
        {onClose && <button onClick={onClose}
          style={{border:"none",background:"var(--page-bg)",borderRadius:6,width:30,height:30,fontSize:18,color:"var(--text-muted)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginLeft:12}}>×</button>}
      </div>
    </div>
  );
}

/* ─── RECIPE MODAL ─── */
function AddIngRow({onAdd,onCancel,bank}) {
  const [item,setItem] = useState("");
  const [qty,setQty] = useState("");
  const [pkg,setPkg] = useState("");
  const [pkgCost,setPkgCost] = useState("");
  const [servingsPer,setServingsPer] = useState("");
  const [cat,setCat] = useState("Grains & Bread");
  const [err,setErr] = useState(false);
  const [matched,setMatched] = useState(false);
  const IS={width:"100%",border:"1.5px solid var(--border-strong)",borderRadius:6,padding:"7px 9px",fontSize:12.5,color:"var(--text-primary)",background:"var(--surface)"};
  const LS={fontSize:9.5,fontWeight:700,letterSpacing:".06em",color:"var(--text-muted)",marginBottom:3,display:"block"};
  function handleSelectMatch(m) {
    setItem(m.item);
    setPkg(m.pkg||"");
    setPkgCost(m.pkgCost?String(m.pkgCost):"");
    setServingsPer(m.servingsPer?String(m.servingsPer):"");
    if (m.cat) setCat(m.cat);
    setMatched(true);
    setErr(false);
  }
  function submit() {
    if(!item.trim()){setErr(true);return;}
    const pc = parseFloat(pkgCost)||0;
    const sp = parseFloat(servingsPer);
    const use = (pc>0&&sp>0) ? +(pc/sp).toFixed(2) : 0;
    onAdd({
      item:item.trim(), qty:qty.trim()||"as needed", use,
      pkg:pkg.trim()||"package", pkgCost:pc,
      servingsPer:sp||null, cat, costUnknown:!use&&pc>0,
    });
  }
  return (
    <div style={{background:"var(--tint)",border:"1.5px solid #86EFAC",borderRadius:8,padding:"10px 12px",marginTop:8}}>
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr",gap:7,marginBottom:7}}>
        <div>
          <label style={LS}>INGREDIENT NAME *</label>
          <IngAutocomplete value={item} bankList={bank||[]}
            onChange={v=>{setItem(v);setErr(false);setMatched(false);}}
            onSelectMatch={handleSelectMatch}
            placeholder="e.g. Lime"
            style={{...IS,borderColor:err?"#FCA5A5":undefined}}/>
          {matched && <div style={{fontSize:10.5,color:"var(--acc)",marginTop:3,fontWeight:700}}><Icon n="check"/> Matched an existing ingredient — pricing auto-filled</div>}
        </div>
        <div>
          <label style={LS}>AMOUNT</label>
          <input value={qty} onChange={e=>setQty(e.target.value)} placeholder="e.g. 1" style={IS}/>
        </div>
        <div>
          <label style={LS}>CATEGORY</label>
          <select value={cat} onChange={e=>setCat(e.target.value)} style={{...IS,fontSize:11.5}}>
            {CAT_ORDER.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr",gap:7,marginBottom:9}}>
        <div>
          <label style={LS}>PACKAGE NAME <span style={{opacity:.6}}>(optional)</span></label>
          <input value={pkg} onChange={e=>setPkg(e.target.value)} placeholder="e.g. bag of 5" style={IS}/>
        </div>
        <div>
          <label style={LS}>PACKAGE PRICE</label>
          <input value={pkgCost} onChange={e=>setPkgCost(e.target.value)} type="number" min="0" step="0.01" placeholder="$0.00" style={IS}/>
        </div>
        <div>
          <label style={LS}>SERVINGS/PKG <span style={{opacity:.6}}>(optional)</span></label>
          <input value={servingsPer} onChange={e=>setServingsPer(e.target.value)} type="number" min="0" step="0.5" placeholder="e.g. 4" style={IS}/>
        </div>
      </div>
      {err && <div style={{fontSize:11,color:"#DC2626",marginBottom:7}}>Ingredient name is required.</div>}
      <div style={{display:"flex",gap:7}}>
        <button className="abtn" onClick={onCancel} style={{flex:1,justifyContent:"center",fontSize:12,padding:"7px 0"}}>Cancel</button>
        <button className="abtn pri" onClick={submit} style={{flex:2,justifyContent:"center",fontSize:12,padding:"7px 0"}}><Icon n="check"/> Add to This Recipe</button>
      </div>
    </div>
  );
}

function RecipeModal({meal,type,owned,overrides,bank,note,onSaveNote,onToggleHide,onAddIngredient,onRemoveAddedIngredient,onClose}) {
  const STEPS=[0.5,1,2,3,4];
  const [adding,setAdding]=useState(false), [si,setSi]=useState(1), [draft,setDraft]=useState(note||""), [tab,setTab]=useState("ings"), [done,setDone]=useState({});
  const ratio=STEPS[si], hidden=overrides?.hidden||{};
  const scale=i=>ratio===1?i:{...i,qty:scaleQty(i.qty,ratio),use:+(i.use*ratio).toFixed(2)};
  const base=(meal.ings||[]).map(canon).map(scale), added=(overrides?.added||[]).map(scale);
  const eff=[...base.filter(i=>!hidden[i.item.toLowerCase()]),...added];
  const have=i=>owned[i.item.toLowerCase()];
  const sum=(l,k)=>l.reduce((s,i)=>s+i[k],0);
  const est=meal.costEstimated;
  const row=(ing,key,isHidden,action)=>(
    <li key={key} className={isHidden?"off":""}>
      <div><b>{ing.item}</b><small>{ing.qty}{have(ing)&&!isHidden&&<em> <Icon n="check"/> in pantry</em>}</small></div>
      <div className="num"><b>{ing.costUnknown?"full pkg":"$"+ing.use.toFixed(2)}</b><small>{ing.pkg} ${ing.pkgCost.toFixed(2)}</small></div>
      {action}
    </li>
  );
  return (
    <Modal onClose={onClose} width={920}>
      <header className="pop-head">
        <div><h2>{meal.name}</h2><p><MTag type={type}/> <Icon n="clock"/> {meal.prepTime}{meal.custom?" · Your recipe":""}</p>{meal.desc&&<p>{meal.desc}</p>}</div>
        <button className="close" aria-label="Close" onClick={onClose}><Icon n="x"/></button>
      </header>
      <div className="seg tabs">{[["ings","Ingredients"],["method","Method"]].map(([v,t])=><button key={v} aria-pressed={tab===v} onClick={()=>setTab(v)}>{t}</button>)}</div>
      <div className="pop-body two" data-tab={tab}>
        <div className="ings">
          <div className="set-row"><span>Servings</span>
            <div className="seg"><button aria-label="Fewer servings" disabled={!si} onClick={()=>setSi(si-1)}>−</button><b>{ratio<1?"½":ratio}×</b><button aria-label="More servings" disabled={si===4} onClick={()=>setSi(si+1)}>+</button></div>
          </div>
          <div className="costs">
            <div><b>{est?"~$"+sum(eff,"pkgCost").toFixed(2):"$"+sum(eff,"use").toFixed(2)}</b>{est?"full packages":"a serving"}</div>
            <div><b>${sum(eff.filter(i=>!have(i)),"pkgCost").toFixed(2)}</b>to buy</div>
            <div><b>{eff.filter(have).length} of {eff.length}</b>in pantry</div>
          </div>
          {est&&<p className="warn"><Icon n="warn"/> Some package sizes are missing, so this meal is left out of your weekly total.</p>}
          <ul>
            {base.map((ing,i)=>{const k=ing.item.toLowerCase(); return row(ing,i,hidden[k],<button className="abtn" onClick={()=>onToggleHide(k)}>{hidden[k]?"Unhide":"Hide"}</button>);})}
            {added.map((ing,i)=>row(ing,"a"+i,false,<button className="abtn" aria-label="Remove ingredient" onClick={()=>onRemoveAddedIngredient(i)}><Icon n="trash"/></button>))}
          </ul>
          <Collapse open={adding}><AddIngRow bank={bank||[]} onAdd={i=>{onAddIngredient(i);setAdding(false);}} onCancel={()=>setAdding(false)}/></Collapse>
          <Collapse open={!adding}><button className="abtn" onClick={()=>setAdding(true)}>Add ingredient</button></Collapse>
        </div>
        <div className="method">
          {(meal.steps||[]).map((s,i)=><button key={i} className="step" aria-pressed={!!done[i]} onClick={()=>setDone(d=>({...d,[i]:!d[i]}))}><i>{done[i]?<Icon n="check"/>:i+1}</i><span>{s}</span></button>)}
          <label>My notes<textarea value={draft} onChange={e=>setDraft(e.target.value)} onBlur={()=>onSaveNote(draft)} placeholder="What would you change next time?"/></label>
        </div>
      </div>
    </Modal>
  );
}

function RecipePicker({mealType,prefs,currentId,dislikes,customMeals,ingOverrides,favorites,ranks={},onSelect,onClose}) {
  const [viewType,setViewType]=useState(mealType), [search,setSearch]=useState(""), [favOnly,setFavOnly]=useState(false), [open,setOpen]=useState(false), [sort,setSort]=useState("");
  const [lp,setLp]=useState(dc(prefs));
  const tog=(k,v)=>setLp(p=>({...p,[k]:p[k].includes(v)?p[k].filter(x=>x!==v):[...p[k],v]}));
  const price=r=>{const e=applyIngOverrides(r,ingOverrides); return e.costEstimated?(e.ings||[]).reduce((s,i)=>s+i.pkgCost,0):useCost(e);};
  const q=search.trim().toLowerCase();
  const own=(customMeals||[]).filter(r=>r.type===viewType);
  let pool=[...own,...matchRecipes(viewType,lp,dislikes)].filter(r=>(!q||r.name.toLowerCase().includes(q)||(r.tags||[]).some(t=>t.toLowerCase().includes(q)))&&(!favOnly||favorites?.[r.id]));
  // Favorites first, then your regulars (most picked first), then the rest by predicted taste.
  // Cheapest and Quickest reorder everything below and among the favorites, which stay on top.
  const fav=r=>favorites?.[r.id]?1:0, picked=r=>fav(r)?0:ranks[r.id]?.picked||0, score=r=>ranks[r.id]?.score||0;
  pool.sort((a,b)=>fav(b)-fav(a) || (sort==="cheap"?price(a)-price(b):sort==="quick"?a.effort-b.effort:0) || picked(b)-picked(a) || score(b)-score(a));
  const active=lp.dietary.length+lp.cuisine.length+(lp.maxBudget<3)+(lp.maxEffort<3);
  const checks=(key,list)=><div className="filter-checks">{list.map(v=><button key={v} role="checkbox" aria-checked={lp[key].includes(v)} onClick={()=>tog(key,v)}><i>{lp[key].includes(v)&&<Icon n="check"/>}</i>{v}</button>)}</div>;
  const levels=(key,list)=><div className="filter-levels" role="radiogroup">{list.map(o=><button key={o.v} role="radio" aria-checked={lp[key]===o.v} onClick={()=>setLp(p=>({...p,[key]:o.v}))}>{o.l}<small>{o.s}</small></button>)}</div>;
  const chip=(label,on,fn)=><button key={label} aria-pressed={on} onClick={fn}>{label}</button>;
  return (
    <Modal onClose={onClose} width={860}>
      <header className="pop-head">
        <div><h2>{viewType===mealType?`Choose ${mealType.toLowerCase()}`:`${viewType} for ${mealType.toLowerCase()}`}</h2><p>{pool.length} recipes</p></div>
        <button className="close" aria-label="Close" onClick={onClose}><Icon n="x"/></button>
      </header>
      <div className="meal-tabs" role="tablist">{MT.map(t=><button key={t} role="tab" aria-selected={viewType===t} className={t} onClick={()=>setViewType(t)}>{t}</button>)}</div>
      <div className="pick-bar">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name or tag"/>
        <div className="seg pick-tools">
          {chip("Favorites",favOnly,()=>setFavOnly(!favOnly))}
          {chip("Cheapest",sort==="cheap",()=>setSort(sort==="cheap"?"":"cheap"))}
          {chip("Quickest",sort==="quick",()=>setSort(sort==="quick"?"":"quick"))}
          <button className="filter-btn" aria-expanded={open} aria-controls="filter-menu" onClick={()=>setOpen(!open)}>
            Filters{active>0&&<b>{active}</b>}<i aria-hidden="true">▾</i>
          </button>
        </div>
      </div>
      <div className="pick-stage">
      <div className="pop-body picks">
        {!pool.length&&<p>No recipes match. Try fewer filters.</p>}
        {pool.map(r=>(
          <button key={r.id} aria-current={r.id===currentId} onClick={()=>{onSelect(r);onClose();}}>
            <b>{favorites?.[r.id]&&<><Icon n="heartfill"/> </>}{r.name}</b>
            <small>{r.id===currentId?"On your plan now":(r.tags||[]).slice(0,2).join(", ")}</small>
            <span><em><Icon n="clock"/> {r.prepTime}</em><strong>{r.costEstimated?"~":""}${price(r).toFixed(2)}</strong></span>
          </button>
        ))}
      </div>
        <div className={`pick-scrim${open?" open":""}`} onClick={()=>setOpen(false)}/>
        <div id="filter-menu" className={`filter-menu${open?" open":""}`} role="group" aria-label="Filters">
          <div className="filter-scroll">
            <h4>Dietary</h4>{checks("dietary",DIETARY)}
            <h4>Cuisine</h4>{checks("cuisine",CUISINES)}
            <h4>Price</h4>{levels("maxBudget",BUDGETS)}
            <h4>Prep time</h4>{levels("maxEffort",EFFORTS)}
          </div>
          <div className="filter-foot">
            <button className="abtn" onClick={()=>setLp(dc(prefs))}>Reset</button>
            <button className="abtn pri" onClick={()=>setOpen(false)}>Show {pool.length} recipe{pool.length===1?"":"s"}</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function PrefsPanel({inline,prefs,onSave,onRebuild,onClose,isFirstTime=false,onSignOut}) {
  const [p,setP] = useState(dc(prefs));
  const [avIn,setAvIn] = useState("");
  const last = useRef(p);
  useEffect(()=>{ if(!inline) return; const c=Object.fromEntries(Object.entries(p).filter(([k,v])=>v!==last.current[k])); last.current=p; if(Object.keys(c).length) onSave(c); },[p]);
  const Box = inline?"div":Modal;
  const togD = d => setP(prev=>({...prev,dietary:prev.dietary.includes(d)?prev.dietary.filter(x=>x!==d):[...prev.dietary,d]}));
  const togC = c => setP(prev=>({...prev,cuisine:prev.cuisine.includes(c)?prev.cuisine.filter(x=>x!==c):[...prev.cuisine,c]}));
  const addAv = () => { if(!avIn.trim()) return; setP(prev=>({...prev,avoid:[...prev.avoid,avIn.trim()]})); setAvIn(""); };
  const remAv = i => setP(prev=>({...prev,avoid:prev.avoid.filter((_,j)=>j!==i)}));

  return (
    <Box {...(inline?{className:"prefs-inline"}:{onClose:isFirstTime?undefined:onClose,width:520})}>
      {!inline && <MHead
        title={isFirstTime?"Welcome to Campus Eats! ":"Meal Preferences"}
        sub={isFirstTime?"Set your preferences so we can build a personalized meal plan just for you.":""}
        onClose={isFirstTime?undefined:onClose}/>}
      <div style={{overflow:"auto",flex:1,padding:"16px 22px"}}>

        <div style={{marginBottom:18}}>
          <div style={{fontSize:13,fontWeight:700,color:"var(--text-secondary)",marginBottom:8}}>Dietary restrictions</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:7}}>
            {DIETARY.map(d=><Pill key={d} label={d} active={p.dietary.includes(d)} color="var(--acc)" onClick={()=>togD(d)}/>)}
          </div>
        </div>

        <div style={{marginBottom:18}}>
          <div style={{fontSize:13,fontWeight:700,color:"var(--text-secondary)",marginBottom:8}}>Preferred cuisine <Help>Leave blank for any cuisine.</Help></div>
          <div style={{display:"flex",flexWrap:"wrap",gap:7}}>
            {CUISINES.map(c=><Pill key={c} label={c} active={p.cuisine.includes(c)} color="#6D28D9" onClick={()=>togC(c)}/>)}
          </div>
        </div>

        <div style={{marginBottom:18}}>
          <div style={{fontSize:13,fontWeight:700,color:"var(--text-secondary)",marginBottom:8}}>Price level — show meals up to:</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
            {BUDGETS.map(b=>(
              <button key={b.v} onClick={()=>setP(prev=>({...prev,maxBudget:b.v}))}
                style={{padding:"12px 8px",borderRadius:8,border:`2px solid ${p.maxBudget===b.v?"var(--acc)":"var(--line)"}`,
                  background:p.maxBudget===b.v?"var(--tint)":"var(--surface)",cursor:"pointer",transition:"all .14s",
                  display:"flex",flexDirection:"column",alignItems:"center",gap:3,fontFamily:"'Manrope',sans-serif"}}>
                <span style={{fontFamily:"'Manrope',sans-serif",fontWeight:800,color:p.maxBudget===b.v?"var(--acc)":"var(--text-secondary)"}}>{b.l}</span>
                <span style={{fontSize:11,color:"var(--text-muted)"}}>{b.s}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{marginBottom:18}}>
          <div style={{fontSize:13,fontWeight:700,color:"var(--text-secondary)",marginBottom:8}}>Max prep time</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
            {EFFORTS.map(e=>(
              <button key={e.v} onClick={()=>setP(prev=>({...prev,maxEffort:e.v}))}
                style={{padding:"12px 8px",borderRadius:8,border:`2px solid ${p.maxEffort===e.v?"var(--acc)":"var(--line)"}`,
                  background:p.maxEffort===e.v?"var(--tint)":"var(--surface)",cursor:"pointer",transition:"all .14s",
                  display:"flex",flexDirection:"column",alignItems:"center",gap:3,fontFamily:"'Manrope',sans-serif"}}>
                <span style={{fontFamily:"'Manrope',sans-serif",fontWeight:800,color:p.maxEffort===e.v?"var(--acc)":"var(--text-secondary)"}}>{e.l}</span>
                <span style={{fontSize:11,color:"var(--text-muted)"}}>{e.s}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{marginBottom:6}}>
          <div style={{fontSize:13,fontWeight:700,color:"var(--text-secondary)",marginBottom:8}}>Ingredients to avoid</div>
          <div style={{display:"flex",gap:7,marginBottom:8}}>
            <input value={avIn} onChange={e=>setAvIn(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addAv()}
              placeholder="e.g. mushrooms, shellfish, nuts…"
              style={{flex:1,border:"1.5px solid var(--border-strong)",borderRadius:7,padding:"8px 11px",color:"var(--text-primary)"}}/>
            <button className="abtn pri" onClick={addAv} style={{padding:"8px 14px",whiteSpace:"nowrap"}}>+ Add</button>
          </div>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {p.avoid.map((av,i)=>(
              <span key={i} style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 9px",
                borderRadius:20,background:"#FEE2E2",color:"var(--acc)",fontSize:12,fontWeight:700}}>
                {av} <span onClick={()=>remAv(i)} style={{cursor:"pointer",opacity:.7,marginLeft:2}}>×</span>
              </span>
            ))}
          </div>
        </div>

        <div style={{marginBottom:6}}>
          <div style={{fontSize:13,fontWeight:700,color:"var(--text-secondary)",marginBottom:8}}>Pantry smart pick</div>
          <div onClick={()=>setP(prev=>({...prev,pantryPriority:!prev.pantryPriority}))}
            style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:8,
              border:`1.5px solid ${p.pantryPriority?"var(--acc)":"var(--line)"}`,
              background:p.pantryPriority?"var(--tint)":"var(--surface)",cursor:"pointer",transition:"all .14s"}}>
            {/* Toggle switch */}
            <div style={{width:38,height:22,borderRadius:11,background:p.pantryPriority?"var(--acc)":"#CBD5E1",
              position:"relative",flexShrink:0,transition:"background .18s"}}>
              <div style={{position:"absolute",top:3,left:p.pantryPriority?17:3,width:16,height:16,
                borderRadius:"50%",background:"var(--surface)",transition:"left .18s",boxShadow:"0 1px 3px rgba(0,0,0,.2)"}}/>
            </div>
            <div>
              <div style={{fontSize:13.5,fontWeight:700,color:p.pantryPriority?"var(--acc)":"var(--text-secondary)"}}>Prioritize pantry ingredients <Help>When rebuilding, prefer meals that use what you already have.</Help></div>
            </div>
          </div>
        </div>

        <div style={{marginBottom:6,marginTop:12}}>
          <div onClick={()=>setP(prev=>({...prev,showLowStock:!prev.showLowStock}))}
            style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:8,
              border:`1.5px solid ${p.showLowStock?"var(--acc)":"var(--line)"}`,
              background:p.showLowStock?"var(--tint)":"var(--surface)",cursor:"pointer",transition:"all .14s"}}>
            {/* Toggle switch */}
            <div style={{width:38,height:22,borderRadius:11,background:p.showLowStock?"var(--acc)":"#CBD5E1",
              position:"relative",flexShrink:0,transition:"background .18s"}}>
              <div style={{position:"absolute",top:3,left:p.showLowStock?17:3,width:16,height:16,
                borderRadius:"50%",background:"var(--surface)",transition:"left .18s",boxShadow:"0 1px 3px rgba(0,0,0,.2)"}}/>
            </div>
            <div>
              <div style={{fontSize:13.5,fontWeight:700,color:p.showLowStock?"var(--acc)":"var(--text-secondary)"}}>Show "running low" alerts</div>
              <div style={{fontSize:12,color:"var(--text-muted)",marginTop:2}}>Flag pantry items with quantity 1 or less in the Pantry view.</div>
            </div>
          </div>
        </div>

        <div style={{height:1,background:"var(--page-bg)",margin:"18px 0"}}/>

        <div style={{marginBottom:6}}>
          <div style={{fontSize:13,fontWeight:700,color:"var(--text-secondary)",marginBottom:8}}>WEEK STARTS ON</div>
          <select value={p.weekStart} onChange={e=>setP(prev=>({...prev,weekStart:parseInt(e.target.value)}))}
            style={{width:"100%",border:"1.5px solid var(--border-strong)",borderRadius:7,padding:"10px 12px",
              fontSize:13.5,color:"var(--text-primary)",background:"var(--surface)",fontFamily:"'Manrope',sans-serif"}}>
            {DOW_FULL.map((d,i)=><option key={i} value={i}>{d}</option>)}
          </select>
          <div style={{fontSize:11.5,color:"var(--text-muted)",marginTop:6,lineHeight:1.5}}>
            Sets the day order for your meal plan, day picker, and calendar.
          </div>
        </div>

        <div style={{height:1,background:"var(--page-bg)",margin:"18px 0"}}/>

        <div style={{marginBottom:6}}>
          <div style={{fontSize:13,fontWeight:700,color:"var(--text-secondary)",marginBottom:8}}>APPEARANCE</div>
          <div onClick={()=>setP(prev=>({...prev,darkMode:!prev.darkMode}))}
            style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:8,
              border:`1.5px solid ${p.darkMode?"var(--acc)":"var(--border-strong)"}`,
              background:p.darkMode?"var(--tint)":"var(--surface)",cursor:"pointer",transition:"all .14s"}}>
            <div style={{width:38,height:22,borderRadius:11,background:p.darkMode?"var(--acc)":"#CBD5E1",
              position:"relative",flexShrink:0,transition:"background .18s"}}>
              <div style={{position:"absolute",top:3,left:p.darkMode?17:3,width:16,height:16,
                borderRadius:"50%",background:"#fff",transition:"left .18s",boxShadow:"0 1px 3px rgba(0,0,0,.2)"}}/>
            </div>
            <div>
              <div style={{fontSize:13.5,fontWeight:700,color:p.darkMode?"var(--acc)":"var(--text-primary)"}}>Dark mode</div>
              <div style={{fontSize:12,color:"var(--text-muted)",marginTop:2}}></div>
            </div>
          </div>
        </div>
      </div>
      <div style={{padding:"14px 22px",borderTop:"1px solid var(--border)",flexShrink:0}}>
        {inline ? null : isFirstTime ? (
          <div style={{display:"flex",gap:8,marginBottom: onSignOut ? 10 : 0}}>
            <button className="abtn pri" onClick={()=>{onSave(p);onClose();}} style={{flex:1,justifyContent:"center",padding:"11px 0",fontSize:14}}>
              <Icon n="utensils"/> Build My Meal Plan →
            </button>
          </div>
        ) : (
          <div style={{marginBottom: onSignOut ? 10 : 0}}>
            <div style={{display:"flex",gap:8,marginBottom:8}}>
              <button className="abtn" onClick={onClose} style={{flex:1,justifyContent:"center",padding:"11px 0"}}>Cancel</button>
              <button className="abtn" onClick={()=>{onSave(p);onClose();}} style={{flex:1,justifyContent:"center",padding:"11px 0",fontSize:13.5}}>
                <Icon n="save"/> Save Settings
              </button>
            </div>
            <button className="abtn pri" onClick={()=>{onRebuild(p);onClose();}} style={{width:"100%",justifyContent:"center",padding:"11px 0",fontSize:14}}>
              <Icon n="repeat"/> Rebuild Week
            </button>
          </div>
        )}
        {onSignOut && (
          <button onClick={onSignOut}
            style={{border:"none",background:"transparent",padding:0,color:"var(--text-muted)",fontSize:11.5,
              cursor:"pointer",fontFamily:"'Manrope',sans-serif",letterSpacing:".01em"}}>
            Sign out
          </button>
        )}
      </div>
    </Box>
  );
}

/* ─── PANTRY VIEW ─── */
function PantryView({merger,owned,onToggle,onSetAll,ownedQty,onQtyChange,bank,onAddToShoppingList,showLowStock}) {
  const [search,setSearch] = useState("");
  const [lowOnly,setLowOnly] = useState(false), [mine,setMine] = useState(false), [shut,setShut] = useState({});
  const allItems = bank;
  const lowStockItems = showLowStock ? allItems.filter(i=>owned[i.item.toLowerCase()]&&ownedQty[i.item.toLowerCase()]<=1) : [];
  const filtered = allItems
    .filter(i=>!search||i.item.toLowerCase().includes(search.toLowerCase()))
    .filter(i=>!mine||owned[i.item.toLowerCase()])
    .filter(i=>!lowOnly||(owned[i.item.toLowerCase()]&&ownedQty[i.item.toLowerCase()]<=1));
  const grouped = {};
  filtered.forEach(i=>{if(!grouped[i.cat])grouped[i.cat]=[];grouped[i.cat].push(i);});
  const ownedCount = allItems.filter(i=>owned[i.item.toLowerCase()]).length;
  const allChecked = ownedCount === allItems.length;

  return (
    <div className="fade-up">
      <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:10}}>
        <div>
          <h2 className="pg" style={{fontFamily:"'Manrope',sans-serif",fontSize:26,fontWeight:800,color:"var(--text-primary)"}}>My Pantry <Help>Mark what you already have. Recipe and shopping costs update instantly.</Help></h2>
          <p style={{fontSize:13.5,color:"var(--text-secondary)",marginTop:3}}>
            <strong style={{color:"var(--acc)"}}>{ownedCount} of {allItems.length}</strong> items stocked.
            <span className="pg-help"><Help>Mark what you already have. Recipe and shopping costs update instantly.</Help></span>
            {lowStockItems.length>0 && <>&nbsp;·&nbsp;<strong style={{color:"#DC2626"}}>{lowStockItems.length} running low</strong></>}
          </p>
        </div>
      </div>
      <div className="ptools">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search ingredients…" className="search"/>
        <button className="abtn" aria-pressed={mine} onClick={()=>setMine(!mine)}>Only what I have</button>
        {merger}
        <button className="abtn" onClick={()=>onSetAll(!allChecked)}>{allChecked?"Uncheck All":"Check All"}</button>
        {lowStockItems.length>0 && (
          <button onClick={()=>setLowOnly(v=>!v)}
            style={{border:`1.5px solid ${lowOnly?"#DC2626":"var(--border-strong)"}`,
              background:lowOnly?"#FEF2F2":"var(--surface)",color:lowOnly?"#DC2626":"var(--text-secondary)",
              borderRadius:8,padding:"8px 13px",fontSize:12.5,fontWeight:700,cursor:"pointer",fontFamily:"'Manrope',sans-serif"}}>
            <i className="dot"/> {lowOnly?"Showing low stock":`Show ${lowStockItems.length} running low`}
          </button>
        )}
      </div>
      {CAT_ORDER.filter(c=>grouped[c]?.length).map(cat=>(
        <div key={cat} style={{marginBottom:18}}>
          <div className="cat-head" role="button" onClick={()=>setShut(s=>({...s,[cat]:!s[cat]}))} style={{display:"flex",alignItems:"center",gap:7,marginBottom:8}}>
            <span style={{fontSize:15}}>{CAT_ICON[cat]}</span>
            <span style={{fontSize:11.5,fontWeight:700,letterSpacing:".07em",color:"var(--text-secondary)"}}>{cat.toUpperCase()}</span>
            <small>{shut[cat]?"Show":"Hide"}</small>
          </div>
          <Collapse open={!shut[cat]}><div className="rows" style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:8,overflow:"hidden"}}>
            {(grouped[cat]||[]).map((ing,i,arr)=>{
              const k = ing.item.toLowerCase();
              const have = owned[k];
              const q = ownedQty[k]||1;
              const isLow = showLowStock && have && ownedQty[k]<=1;
              return (
                <div key={i} onClick={()=>onToggle(ing.item)}
                  style={{display:"flex",alignItems:"center",gap:12,padding:"11px 15px",
                    borderBottom:i<arr.length-1?"1px solid var(--border)":"none",
                    cursor:"pointer",background:have?"var(--tint)":"var(--surface)",transition:"background .1s"}}>
                  <CBox on={have} toggle={()=>{}}/>
                  <span style={{flex:1,fontWeight:500,fontSize:13.5,color:"var(--text-primary)"}}>{ing.item}</span>
                  {isLow && <span style={{fontSize:10,fontWeight:800,background:"#FEE2E2",color:"#DC2626",padding:"2px 7px",borderRadius:20}}>LOW</span>}
                  {have && (
                    <div onClick={e=>e.stopPropagation()}
                      style={{display:"flex",alignItems:"center",gap:2,background:"var(--surface)",border:"1px solid color-mix(in srgb,var(--acc) 45%,transparent)",borderRadius:20,padding:"2px 5px"}}>
                      <button onClick={e=>{e.stopPropagation();onQtyChange(ing.item,-1);}} title="I have one fewer"
                        style={{border:"none",background:"transparent",color:"var(--acc)",width:18,height:18,borderRadius:"50%",
                          fontSize:13,fontWeight:800,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",lineHeight:1}}>−</button>
                      <span style={{fontSize:11.5,fontWeight:700,color:"var(--acc)",minWidth:14,textAlign:"center"}}>{q}</span>
                      <button onClick={e=>{e.stopPropagation();onQtyChange(ing.item,1);}} title="I have one more"
                        style={{border:"none",background:"transparent",color:"var(--acc)",width:18,height:18,borderRadius:"50%",
                          fontSize:13,fontWeight:800,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",lineHeight:1}}>+</button>
                    </div>
                  )}
                  {isLow && (
                    <button onClick={e=>{e.stopPropagation();onAddToShoppingList(ing.item);}} title="Add to shopping list"
                      style={{border:"1px solid #FCA5A5",background:"#FFF1F1",color:"#DC2626",borderRadius:6,
                        padding:"4px 9px",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"'Manrope',sans-serif",whiteSpace:"nowrap"}}>
                      + Add to List
                    </button>
                  )}
                  <span style={{fontSize:12,color:"var(--text-muted)"}}>{ing.pkg}</span>
                  <span style={{fontSize:13,fontWeight:700,color:have?"var(--acc)":"var(--text-muted)",minWidth:42,textAlign:"right"}}>${ing.pkgCost.toFixed(2)}</span>
                </div>
              );
            })}
          </div></Collapse>
        </div>
      ))}
    </div>
  );
}

/* ─── SHOPPING LIST ─── */
function ExtraItemsSection({items,onAdd,onToggle,onRemove}) {
  const [text,setText] = useState("");
  function submit() {
    if(!text.trim()) return;
    onAdd(text);
    setText("");
  }
  return (
    <div className="aisle">
      <div className="aisle-tab"><Icon n="basket"/> Extra items</div>
      <form className="extra-add no-print" onSubmit={e=>{e.preventDefault();submit();}}>
        <input className="search" value={text} onChange={e=>setText(e.target.value)} placeholder="e.g. tortilla chips, paper towels"/>
        <button type="submit" className="abtn pri">Add</button>
      </form>
      {items.length>0 && <div className="rows">
        {items.map(it=>(
          <div key={it.id} className={`extra-row${it.checked?" done":""}`}>
            <CBox on={it.checked} toggle={()=>onToggle(it.id)} size={17}/>
            <span onClick={()=>onToggle(it.id)}>{it.text}</span>
            <button className="abtn no-print" onClick={()=>onRemove(it.id)} aria-label={`Remove ${it.text}`}><Icon n="trash"/></button>
          </div>
        ))}
      </div>}
    </div>
  );
}

function ShoppingList({meals,owned,onClearList,checked,setChecked,hideOwned,setHideOwned,
                       removedMap,qtyMap,onRemoveItem,onRestoreItem,onQtyUp,onQtyDown,
                       extraItems,onAddExtra,onToggleExtra,onRemoveExtra,
                       onAddToPantry,onNavToMeal,onOpenSource,onOpenAddPantry,onRemoveFromPantry}) {
  const [showRemoved,setShowRemoved] = useState(false);
  const [copied,setCopied] = useState(false);
  const hasMeals = meals.length>0;

  // Build ingredient→meals map for source lookup
  const mealsByIng = useMemo(()=>{
    const m={};
    meals.forEach(meal=>{
      (meal?.ings||[]).forEach(ing=>{
        const k=ing.item.toLowerCase();
        if(!m[k]) m[k]=[];
        m[k].push(meal);
      });
    });
    return m;
  },[meals]);

  const groups = useMemo(()=>{
    const m={};
    meals.forEach(meal=>{
      (meal?.ings||[]).forEach(ing=>{
        const k=ing.item.toLowerCase();
        if(!m[k]) m[k]={...ing,count:0};
        m[k].count++;
      });
    });
    const g={};
    Object.values(m).forEach(v=>{if(!g[v.cat])g[v.cat]=[];g[v.cat].push(v);});
    return g;
  },[meals]);

  const allItemsRaw = Object.values(groups).flat();
  const removedItems = allItemsRaw.filter(i=>removedMap[i.item.toLowerCase()]);
  const allItems = allItemsRaw.filter(i=>!removedMap[i.item.toLowerCase()]);
  const showing = hideOwned ? allItems.filter(i=>!owned[i.item.toLowerCase()]) : allItems;
  const qty = k => qtyMap[k]||1;
  const total = showing.filter(i=>!checked[i.item.toLowerCase()]).reduce((s,i)=>s+i.pkgCost*qty(i.item.toLowerCase()),0);
  const pantryCount = allItems.filter(i=>owned[i.item.toLowerCase()]).length;
  const chkN = showing.filter(i=>checked[i.item.toLowerCase()]).length;
  const checkedItems = allItems.filter(i=>checked[i.item.toLowerCase()]);

  const qtyBtnStyle = {border:"none",background:"transparent",color:"var(--text-secondary)",width:18,height:18,
    borderRadius:"50%",fontSize:13,fontWeight:800,cursor:"pointer",display:"flex",
    alignItems:"center",justifyContent:"center",flexShrink:0,lineHeight:1,fontFamily:"'Manrope',sans-serif"};

  function buildListText() {
    let out = "Shopping List\n";
    CAT_ORDER.forEach(cat=>{
      const items=(groups[cat]||[]).filter(i=>!removedMap[i.item.toLowerCase()]&&(!hideOwned||!owned[i.item.toLowerCase()]));
      if(!items.length) return;
      out += `\n${cat.toUpperCase()}\n`;
      items.forEach(ing=>{
        const k=ing.item.toLowerCase(), q=qty(k);
        out += `- ${ing.item} (${ing.qty})${q>1?` ×${q}`:""}\n`;
      });
    });
    if (extraItems.length) {
      out += `\nEXTRA ITEMS\n`;
      extraItems.forEach(it=>{ out += `- ${it.text}\n`; });
    }
    return out;
  }
  async function copyList() {
    try {
      await navigator.clipboard.writeText(buildListText());
      setCopied(true);
      setTimeout(()=>setCopied(false),2000);
    } catch(e) { /* clipboard permission denied — silently no-op */ }
  }

  if (!hasMeals && extraItems.length===0) return (
    <div className="fade-up">
      <h2 className="pg" style={{fontFamily:"'Manrope',sans-serif",fontSize:26,fontWeight:800,color:"var(--text-primary)",marginBottom:8}}>Shopping List <Help>Tap Used in on any item to see which meals need it.</Help></h2>
      <div style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:8,padding:"32px 24px",textAlign:"center",marginBottom:20}}>
        <div style={{fontSize:36,marginBottom:12}}><Icon n="cart"/></div>
        <h3 style={{fontFamily:"'Manrope',sans-serif",fontWeight:700,fontSize:17,color:"var(--text-secondary)",marginBottom:6}}>Your list is empty</h3>
        <p style={{fontSize:13.5,color:"var(--text-muted)",lineHeight:1.65,maxWidth:360,margin:"0 auto"}}>
          Go to the <strong>Plan</strong> view and tap <strong><Icon n="cart"/> + List</strong> on any meal card to add its ingredients here — or add something extra below.
        </p>
      </div>
      <ExtraItemsSection items={extraItems} onAdd={onAddExtra} onToggle={onToggleExtra} onRemove={onRemoveExtra}/>
    </div>
  );

  return (
    <div className="fade-up print-area">
      <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:10}}>
        <div>
          <h2 className="pg" style={{fontFamily:"'Manrope',sans-serif",fontSize:26,fontWeight:800,color:"var(--text-primary)"}}>Shopping List <Help>Tap Used in on any item to see which meals need it.</Help></h2>
          <p style={{fontSize:13.5,color:"var(--text-secondary)",marginTop:3}}>
            {hasMeals ? `${meals.length} added meals · ${chkN}/${showing.length} items checked off` : "Add extra items below, or head to Plan to add meals"}
            <span className="pg-help"><Help>Tap Used in on any item to see which meals need it.</Help></span>
          </p>
        </div>
      </div>

      <div className="sum-grid">
        {[["Grocery spend","$"+total.toFixed(2),"Unchecked packages","#2563EB"],
          ["Cost of what you eat","$"+allItems.reduce((s,i)=>s+i.use,0).toFixed(2),"What you consume","#D97706"],
          ["Pantry items",Object.keys(owned).filter(k=>owned[k]).length+" owned","Already stocked","var(--acc)"]
        ].map(([l,v,s,c],i)=>(
          <div key={i} className="sum" style={{"--c":c}}>
            <div className="sum-top">{l}</div>
            <b>{v}</b>
          </div>
        ))}
      </div>

      {hasMeals && showing.length===0 && (
        <div style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:8,padding:"24px",textAlign:"center",marginBottom:16}}>
          <p style={{fontSize:13.5,color:"var(--text-muted)"}}>Nothing left to show — everything's removed, checked, or already in your pantry.</p>
        </div>
      )}

      {hasMeals && CAT_ORDER.filter(c=>groups[c]?.some(i=>!removedMap[i.item.toLowerCase()])).map(cat=>{
        const items=(groups[cat]||[]).filter(i=>!removedMap[i.item.toLowerCase()]);
        const visible=i=>!hideOwned||!owned[i.item.toLowerCase()];
        return (
          <Collapse key={cat} open={items.some(visible)}><div className="aisle">
            <div className="aisle-tab">{CAT_ICON[cat]} {cat}</div>
            <div className="shop-rows">
              {items.map(ing=>{
                const k=ing.item.toLowerCase(), done=checked[k], have=owned[k], q=qty(k);
                const sourceMeals = mealsByIng[k]||[];
                return (
                  <Collapse key={k} open={visible(ing)}><div className="shop-row"
                    style={{padding:"11px 15px",
                      background:done?"var(--surface-alt)":have?"var(--tint)":"var(--surface)",transition:"background .1s"}}>
                    <div style={{display:"grid",gridTemplateColumns:"auto 1fr auto auto auto",alignItems:"center",gap:10}}>
                      <div onClick={()=>setChecked(p=>({...p,[k]:!p[k]}))}>
                        <CBox on={done} toggle={()=>{}} size={17}/>
                      </div>
                      <div onClick={()=>setChecked(p=>({...p,[k]:!p[k]}))} style={{cursor:"pointer"}}>
                        <span style={{fontWeight:600,fontSize:13.5,color:done?"var(--text-muted)":"var(--text-primary)",textDecoration:done?"line-through":"none"}}>{ing.item}</span>
                        <span style={{fontSize:12,color:"var(--text-muted)",marginLeft:7}}>{ing.qty}{ing.count>1?` · ${ing.count} meals`:""}</span>
                        {q>1&&<span style={{fontSize:11,color:"#2563EB",marginLeft:7,fontWeight:700}}>×{q} to buy</span>}
                        {have&&!done&&(
                          <span style={{display:"inline-flex",alignItems:"center",gap:3,marginLeft:7}}>
                            <span style={{fontSize:10.5,background:"var(--tint)",color:"var(--acc)",padding:"1px 6px",borderRadius:20,fontWeight:700}}>IN PANTRY</span>
                            <button className="no-print" onClick={e=>{e.stopPropagation();onRemoveFromPantry(ing.item);}}
                              title="Remove from pantry"
                              style={{border:"none",background:"transparent",color:"var(--acc)",cursor:"pointer",
                                fontSize:12,fontWeight:800,lineHeight:1,padding:"0 3px",flexShrink:0}}><Icon n="x"/></button>
                          </span>
                        )}
                      </div>
                      <button className="no-print" onClick={()=>onOpenSource({item:ing.item,meals:sourceMeals})}
                        title="Which meals use this?"
                        style={{border:"1px solid var(--border-strong)",background:"transparent",borderRadius:5,
                          width:24,height:24,fontSize:11,fontWeight:700,color:"var(--text-muted)",cursor:"pointer",
                          display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}} aria-label="Which meals use this">Used in</button>
                      <div style={{fontSize:12,color:"var(--text-muted)",textAlign:"right",whiteSpace:"nowrap"}}>{ing.pkg}</div>
                      <div style={{fontFamily:"'Manrope',sans-serif",fontSize:15,fontWeight:800,
                        color:done?"#CBD5E1":"#2563EB",minWidth:46,textAlign:"right"}}>${(ing.pkgCost*q).toFixed(2)}</div>
                    </div>
                    <div className="no-print" style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:8,marginTop:7}}>
                      <div style={{display:"flex",alignItems:"center",gap:2,background:"var(--page-bg)",border:"1px solid var(--border-strong)",borderRadius:20,padding:"2px 5px"}}>
                        <button onClick={()=>onQtyDown(k)} title="Buy one fewer" style={qtyBtnStyle}>−</button>
                        <span style={{fontSize:11.5,fontWeight:700,color:"var(--text-secondary)",minWidth:14,textAlign:"center"}}>{q}</span>
                        <button onClick={()=>onQtyUp(k)} title="Buy one more" style={qtyBtnStyle}>+</button>
                      </div>
                      <button onClick={()=>onRemoveItem(k)} title="Remove from shopping list — I don't need this"
                        style={{border:"1px solid var(--border-strong)",background:"transparent",color:"var(--text-muted)",borderRadius:6,
                          width:26,height:26,fontSize:12,cursor:"pointer",flexShrink:0,
                          display:"flex",alignItems:"center",justifyContent:"center"}}><Icon n="trash"/></button>
                    </div>
                  </div></Collapse>
                );
              })}
            </div>
          </div></Collapse>
        );
      })}

      {pantryCount>0 && (
        <div className="no-print" style={{display:"flex",justifyContent:"center",marginBottom:10}}>
          <button className="abtn" onClick={()=>setHideOwned(p=>!p)} style={{fontSize:12}}>
            {hideOwned?"Show":"Hide"} {pantryCount} pantry item{pantryCount!==1?"s":""}
          </button>
        </div>
      )}

      {hasMeals && (
        <p style={{fontSize:12.5,color:"var(--text-muted)",lineHeight:1.65,marginTop:6}}>
          <Icon n="bulb"/> Tap <strong>Used in</strong> on any item to see which meals use it.
        </p>
      )}

      {hasMeals && removedItems.length>0 && (
        <div style={{marginTop:14}}>
          <button onClick={()=>setShowRemoved(s=>!s)}
            style={{border:"none",background:"transparent",color:"var(--text-muted)",fontSize:12,fontWeight:700,
              cursor:"pointer",fontFamily:"'Manrope',sans-serif",padding:0}}>
            {showRemoved?"▾":"▸"} {removedItems.length} item{removedItems.length!==1?"s":""} removed from this list
          </button>
          <Collapse open={showRemoved}>
            <div style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:8,overflow:"hidden",marginTop:8}}>
              {removedItems.map((ing,i)=>(
                <div key={i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",
                  padding:"9px 14px",borderBottom:i<removedItems.length-1?"1px solid #F5F7FA":"none"}}>
                  <span style={{fontSize:13,color:"var(--text-muted)",textDecoration:"line-through"}}>{ing.item}</span>
                  <button onClick={()=>onRestoreItem(ing.item.toLowerCase())}
                    style={{border:"1px solid color-mix(in srgb,var(--acc) 45%,transparent)",background:"var(--tint)",color:"var(--acc)",borderRadius:6,
                      padding:"4px 10px",fontSize:11.5,fontWeight:700,cursor:"pointer",fontFamily:"'Manrope',sans-serif"}}>
                    <Icon n="undo"/> Add Back
                  </button>
                </div>
              ))}
            </div>
          </Collapse>
        </div>
      )}

      <div style={{height:1,background:"#E8EBF0",margin:"20px 0 16px"}}/>

      <ExtraItemsSection items={extraItems} onAdd={onAddExtra} onToggle={onToggleExtra} onRemove={onRemoveExtra}/>

      <div className="no-print" style={{marginTop:20,paddingTop:16,borderTop:"1px solid #E8EBF0"}}>
        {checkedItems.length>0 && (
          <div style={{background:"var(--tint)",border:"1.5px solid color-mix(in srgb,var(--acc) 45%,transparent)",borderRadius:8,padding:"12px 16px",marginBottom:14,
            display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
            <div>
              <div style={{fontSize:13.5,fontWeight:700,color:"var(--acc)"}}>Done shopping? Add {checkedItems.length} item{checkedItems.length!==1?"s":""} to pantry</div>
              <div style={{fontSize:12,color:"var(--acc)",marginTop:2}}>Mark checked items as owned — quantities you set above will carry over.</div>
            </div>
            <button onClick={()=>onOpenAddPantry(checkedItems)}
              style={{border:"none",background:"var(--acc)",color:"#fff",borderRadius:6,padding:"8px 16px",
                fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"'Manrope',sans-serif",whiteSpace:"nowrap",flexShrink:0}}>
              <Icon n="basket"/> Add to Pantry
            </button>
          </div>
        )}
        <div style={{display:"flex",justifyContent:"center",gap:10,flexWrap:"wrap"}}>
          <button className="abtn" onClick={copyList} style={{fontSize:12.5}}><Icon n="copy"/> {copied?"Copied":"Copy"}</button>
          <button className="abtn" onClick={()=>window.print()} style={{fontSize:12.5}}><Icon n="print"/> Print</button>
          <button className="abtn" onClick={onClearList}
            style={{fontSize:12.5,color:"#DC2626",borderColor:"#FCA5A5",background:"#FFF1F1"}}>
            <Icon n="trash"/> Empty List
          </button>
        </div>

      </div>
    </div>
  );
}

/* ─── MEAL CARD ─── */
function MealCard({meal,type,dayIdx,weekOff,swapFirst,onView,onPick,onSwap,onToggleEaten,isEaten,canEat,isFav,isDisliked,onToggleFav,onToggleDislike,isExcluded,onExclude,isOnList,onToggleList,locked,onToggleLock,status,statusNote,onSetStatus,onSetNote}) {
  const cost = useCost(meal||{ings:[]});
  const [open,setOpen] = useState(false);
  const [tapped,setTapped] = useState(false); // animate only after a real tap, never on load
  const moving = !!swapFirst, isSel = swapFirst?.dayIdx===dayIdx&&swapFirst?.weekOff===weekOff&&swapFirst?.type===type;
  const btn = (icon,label,fn,on) => <button className={icon.startsWith("heart")?"abtn like":"abtn"} aria-pressed={on} aria-label={icon.startsWith("heart")?(on?"Remove from favorites":"Add to favorites"):undefined} onClick={e=>{e.stopPropagation();fn();}}><Icon n={icon}/>{!icon.startsWith("heart")&&<> {label}</>}</button>;
  if (!meal) return <div className="meal-card"><MTag type={type}/><p>No recipe fits your settings. Loosen a filter or add your own.</p></div>;
  const price = meal.costEstimated?"~$"+(meal.ings||[]).reduce((s,i)=>s+i.pkgCost,0).toFixed(2)+" in packages":"$"+cost.toFixed(2)+" a serving";
  const out = status==="skip", left = status==="leftover";
  return (
    <div className={`meal-card${left?" card-leftover":""}${isSel?" swap-sel":""}`} data-type={type} onClick={moving?onSwap:undefined}>
      <div className="mc-top">
        <MTag type={type}/><small><Icon n="clock"/> {meal.prepTime}</small>{meal.why&&<small style={{color:"var(--acc)",fontWeight:800}}>{meal.why==="new"?"New to try":"Wildcard"}</small>}<span className="mc-tools">{btn(isFav?"heartfill":"heart",isFav?"Liked":"Like",onToggleFav,!!isFav)}<button className={`abtn lockbtn${locked?" on":""}`} aria-label={locked?"Unlock meal":"Lock meal"} title={locked?"Unlock meal":"Lock meal"} aria-pressed={!!locked} onClick={e=>{e.stopPropagation();onToggleLock();}}>
            <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><svg x="0" y="0" width="24" height="12" viewBox="0 0 24 12" overflow="hidden"><path className="shackle" d="M8.5 12V8.5a3.5 3.5 0 017 0V18"/></svg><path d="M6 12h12v9H6z"/></svg><span>Lock</span></button></span>
      </div>
      <div className="mc-body">
      <button className="mc-main" onClick={e=>{if(!moving){e.stopPropagation();onView();}}}>
        <FitTitle>{out?"Eating out":meal.name}</FitTitle>
        <span>{out?"Not counted in cost or shopping":left?"Leftovers":price}</span>
        {!out&&<em>View recipe ›</em>}
      </button>
      {canEat&&!out&&!moving&&<button className={`mc-eat${isEaten?" done":""}${tapped?" tapped":""}`} aria-pressed={!!isEaten} aria-label={isEaten?"Eaten. Tap to undo":"Mark as eaten"}
        onTouchStart={()=>{}} /* lets iOS Safari show the pressed state */
        onClick={e=>{setTapped(true); if(!isEaten) navigator.vibrate?.(14); onToggleEaten(e);}}>
        <span className="mc-face" aria-hidden="true"/>
        <Icon n="utensils"/>
        <svg className="mc-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" pathLength="1"/></svg>
      </button>}
      </div>
      {left&&locked&&statusNote&&<p className="mc-note">{statusNote}</p>}
      {left&&!locked&&<input className="mc-note" value={statusNote||""} onClick={e=>e.stopPropagation()} onChange={e=>onSetNote(e.target.value)} placeholder="Leftovers from…"/>}
      {moving ? <p className="mc-hint">{isSel?"Tap here again to cancel":"Tap to trade places"}</p> :
      <div className={`mc-collapse${locked?(canEat&&!out?" locked-phone":" locked"):""}`}><div>
      <div className="mc-actions">
        {canEat&&!out&&<button className={`abtn ate${isEaten?"":" pri"}`} onClick={onToggleEaten}><Icon n="check"/> {isEaten?"Eaten":"Ate it"}</button>}
        {out&&btn("undo","Undo",()=>onSetStatus(null))}
        {!out&&btn("repeat","Replace",onPick)}
        <button className="abtn" aria-expanded={open&&!locked} onClick={()=>setOpen(!open)}>{open&&!locked?"Less":"Options"}</button>
      </div>
      <div className={`mc-drop${open&&!locked?" open":""}`}><div><div className="mc-more">
        {btn("swap","Move day",onSwap)}
        {!left&&!out&&btn("cart",isOnList?"On list":"Add to list",onToggleList,!!isOnList)}
        {btn("utensils","Eating out",()=>onSetStatus(out?null:"skip"),out)}
        {btn("can","Leftovers",()=>onSetStatus(left?null:"leftover"),left)}
        {btn("thumb","Not for me",onToggleDislike,!!isDisliked)}
        {btn("chart",isExcluded?"Not learning":"Don't learn this",onExclude,isExcluded)}
      </div></div></div>
      </div></div>}
    </div>
  );
}

function ConfirmBtn({onConfirm,className,children}) {
  const [armed,setArmed] = useState(false);
  useEffect(()=>{ if(!armed) return; const t=setTimeout(()=>setArmed(false),3500); return ()=>clearTimeout(t); },[armed]);
  return <button className={className} onClick={()=>{ if(armed) onConfirm(); setArmed(!armed); }}>{armed?"Tap again to rebuild":children}</button>;
}

function RecipeBrowser({meals,favorites,onFav,onView}) {
  const [open,setOpen] = useState(true);
  const [q,setQ] = useState(""), [type,setType] = useState("Breakfast");
  const list = meals.filter(r=>r.type===type&&r.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <section className="browse">
      <h2>All recipes <button className="fold" onClick={()=>setOpen(!open)}>{open?"Hide":"Show"}</button></h2>
      <Collapse open={open}><div className="browse-body"><div className="pick-bar"><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search recipes"/>
        <div className="seg">{MT.map(t=><button key={t} aria-pressed={t===type} onClick={()=>setType(t)}>{t}</button>)}</div></div>
      <div className="picks">{list.map(r=><div key={r.id} className="recipe-item">
        <button className="recipe-item-main" onClick={()=>onView(r)}>
          <strong>{r.name}</strong>
          <small>{r.prepTime}</small>
        </button>
        <button className="recipe-item-fav" aria-label={favorites[r.id]?"Remove from favorites":"Add to favorites"} title={favorites[r.id]?"Remove from favorites":"Add to favorites"} aria-pressed={!!favorites[r.id]} onClick={()=>onFav(r.id)}>
          <Icon n={favorites[r.id]?"heartfill":"heart"}/>
        </button>
      </div>)}</div></div></Collapse>
    </section>
  );
}


function CustomMealForm({onSave,onClose,existing=null,bank}) {
  const [name,setName] = useState(existing?.name||"");
  const [type,setType] = useState(existing?.type||"Dinner");
  const [prepTime,setPrepTime] = useState(existing?.prepTime||"");
  const [servings,setServings] = useState(existing?.servings||2);
  const [effort,setEffort] = useState(existing?.effort||2);
  const [desc,setDesc] = useState(existing?.desc||"");
  const [custTags,setCustTags] = useState(existing?.tags||[]);
  const [ings,setIngs] = useState(()=>{
    if(existing?.ings?.length) return existing.ings.map(i=>({
      item:i.item||"",qty:i.qty||"",pkg:i.pkg||"",
      pkgCost:i.pkgCost?String(i.pkgCost):"",
      servingsPer:i.servingsPer?String(i.servingsPer):"",
      cat:i.cat||"Grains & Bread"
    }));
    return [{item:"",qty:"",pkg:"",pkgCost:"",servingsPer:"",cat:"Grains & Bread"}];
  });
  const [steps,setSteps] = useState(existing?.steps?.length?[...existing.steps]:["",""]);
  const [nameErr,setNameErr] = useState(false);

  const ALL_TAGS = [...DIETARY,...CUISINES];
  const toggleTag = t=>setCustTags(p=>p.includes(t)?p.filter(x=>x!==t):[...p,t]);
  const upIng = (idx,f,v)=>setIngs(p=>p.map((x,i)=>i===idx?{...x,[f]:v,...(f==="item"?{matched:false}:{})}:x));
  const applyIngMatch = (idx,m)=>setIngs(p=>p.map((x,i)=>i===idx?{
    ...x, item:m.item,
    pkg:m.pkg||x.pkg,
    pkgCost:m.pkgCost?String(m.pkgCost):x.pkgCost,
    servingsPer:m.servingsPer?String(m.servingsPer):x.servingsPer,
    cat:m.cat||x.cat, matched:true,
  }:x));
  const addIng = ()=>setIngs(p=>[...p,{item:"",qty:"",pkg:"",pkgCost:"",servingsPer:"",cat:"Grains & Bread"}]);
  const delIng = idx=>setIngs(p=>p.filter((_,i)=>i!==idx));
  const upStep = (idx,v)=>setSteps(p=>p.map((x,i)=>i===idx?v:x));
  const addStep = ()=>setSteps(p=>[...p,""]);
  const delStep = idx=>setSteps(p=>p.filter((_,i)=>i!==idx));

  function handleSave() {
    if(!name.trim()){setNameErr(true);return;}
    const processedIngs = ings.filter(i=>i.item.trim()).map(ing=>{
      const pkgC=parseFloat(ing.pkgCost)||0;
      const srvPer=parseFloat(ing.servingsPer);
      const use=(pkgC>0&&srvPer>0)?+(pkgC/srvPer).toFixed(2):0;
      return{item:ing.item.trim(),qty:ing.qty.trim()||"as needed",use,
        pkg:ing.pkg.trim()||"package",pkgCost:pkgC,
        servingsPer:srvPer||null,cat:ing.cat,costUnknown:!use&&pkgC>0};
    });
    const totalUse=processedIngs.reduce((s,i)=>s+i.use,0);
    const costEstimated=processedIngs.some(i=>i.costUnknown);
    const budget=costEstimated?1:(totalUse<3?1:totalUse<5?2:3);
    onSave({
      id:existing?.id||`custom-${Date.now()}`,
      type,name:name.trim(),budget,effort,servings,
      prepTime:prepTime.trim()||"varies",
      tags:custTags,desc:desc.trim(),
      ings:processedIngs,
      steps:steps.filter(s=>s.trim()),
      custom:true,costEstimated
    });
    onClose();
  }

  const IS={width:"100%",border:"1.5px solid var(--border-strong)",borderRadius:6,padding:"8px 11px",fontSize:13,color:"var(--text-primary)",background:"var(--surface)"};
  const LS={fontSize:12.5,fontWeight:700,color:"var(--text-secondary)",marginBottom:5,display:"block"};

  return(
    <Modal onClose={onClose} width={640}>
      <MHead title={existing?"Edit Custom Meal":"Create Custom Meal"} sub="Build your own recipe and add it to the planner" onClose={onClose}/>
      <div style={{overflow:"auto",flex:1,padding:"16px 22px 20px",display:"flex",flexDirection:"column",gap:14}} className="mform">

<section className="st-card mf-card"><h3>Basics</h3>
        {/* Name + Type */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 140px",gap:10}}>
          <div>
            <label style={LS}>Meal name <span style={{color:"#DC2626"}}>*</span></label>
            <input value={name} onChange={e=>{setName(e.target.value);setNameErr(false);}} placeholder="e.g. Mom's Pasta Bake"
              style={{...IS,borderColor:nameErr?"#FCA5A5":undefined}}/>
            {nameErr&&<div style={{fontSize:11.5,color:"#DC2626",marginTop:3}}>Name is required</div>}
          </div>
          <div>
            <label style={LS}>Meal type</label>
            <select value={type} onChange={e=>setType(e.target.value)} style={IS}>
              {MT.map(t=><option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        {/* Description */}
        <div>
          <label style={LS}>Description</label>
          <textarea value={desc} onChange={e=>setDesc(e.target.value)} rows={2}
            placeholder="What makes this meal great, what to expect..."
            style={{...IS,resize:"vertical",lineHeight:1.55}}/>
        </div>

        {/* Prep + Servings */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <div>
            <label style={LS}>Prep time</label>
            <input value={prepTime} onChange={e=>setPrepTime(e.target.value)} placeholder="e.g. 20 min" style={IS}/>
          </div>
          <div>
            <label style={LS}>Servings <span style={{opacity:.6}}>(base amount recipe makes)</span></label>
            <input value={servings} onChange={e=>setServings(Math.max(1,parseInt(e.target.value)||1))} type="number" min="1" style={IS}/>
          </div>
        </div>

        </section>
<section className="st-card mf-card"><h3>Effort and tags</h3>
        {/* Effort */}
        <div style={{display:"grid",gridTemplateColumns:"1fr",gap:10}}>
          <div>
            <label style={LS}>Effort level</label>
            <div className="seg">{EFFORTS.map(e=><button key={e.v} type="button" aria-pressed={effort===e.v} onClick={()=>setEffort(e.v)}>{e.l}</button>)}</div>
          </div>
        </div>

        {/* Tags */}
        <div>
          <label style={LS}>Dietary &amp; cuisine tags</label>
          <div className="seg">{ALL_TAGS.map(t=><button key={t} type="button" aria-pressed={custTags.includes(t)} onClick={()=>toggleTag(t)}>{t}</button>)}</div>
        </div>

        </section>
<section className="st-card mf-card"><h3>Ingredients</h3>
        {/* Ingredients */}
        <div>
                    <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {ings.map((ing,idx)=>(
              <div key={idx} style={{background:"var(--surface-alt)",border:"1.5px solid var(--border)",borderRadius:8,padding:"10px 12px",position:"relative"}}>
                <div className="ing-grid">
                  <div>
                    <label style={{...LS,fontSize:9.5,marginBottom:3}}>Ingredient name *</label>
                    <IngAutocomplete value={ing.item} bankList={bank||[]}
                      onChange={v=>upIng(idx,"item",v)}
                      onSelectMatch={m=>applyIngMatch(idx,m)}
                      placeholder="e.g. Chicken breast" style={{...IS,fontSize:13}}/>
                    {ing.matched && <div style={{fontSize:10,color:"var(--acc)",marginTop:3,fontWeight:700}}><Icon n="check"/> Matched existing ingredient</div>}
                  </div>
                  <div>
                    <label style={{...LS,fontSize:9.5,marginBottom:3}}>Amount used <span style={{opacity:.55}}>(optional)</span></label>
                    <input value={ing.qty} onChange={e=>upIng(idx,"qty",e.target.value)}
                      placeholder="e.g. 6 oz" style={{...IS,fontSize:13}}/>
                  </div>
                  <div>
                    <label style={{...LS,fontSize:9.5,marginBottom:3}}>Category</label>
                    <select value={ing.cat} onChange={e=>upIng(idx,"cat",e.target.value)} style={{...IS,fontSize:12.5}}>
                      {CAT_ORDER.map(c=><option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div className="ing-grid">
                  <div>
                    <label style={{...LS,fontSize:9.5,marginBottom:3}}>Package name <span style={{opacity:.55}}>(optional)</span></label>
                    <input value={ing.pkg} onChange={e=>upIng(idx,"pkg",e.target.value)}
                      placeholder="e.g. 2 lb pack" style={{...IS,fontSize:13}}/>
                  </div>
                  <div>
                    <label style={{...LS,fontSize:9.5,marginBottom:3}}>Package price *</label>
                    <input value={ing.pkgCost} onChange={e=>upIng(idx,"pkgCost",e.target.value)}
                      type="number" min="0" step="0.01" placeholder="$0.00"
                      style={{...IS,fontSize:13}}/>
                  </div>
                  <div>
                    <label style={{...LS,fontSize:9.5,marginBottom:3}}>Servings / pkg <span style={{opacity:.55}}>(optional)</span></label>
                    <input value={ing.servingsPer} onChange={e=>upIng(idx,"servingsPer",e.target.value)}
                      type="number" min="0" step="0.5" placeholder="e.g. 8"
                      style={{...IS,fontSize:13}}/>
                    {ing.pkgCost&&ing.servingsPer&&parseFloat(ing.pkgCost)>0&&parseFloat(ing.servingsPer)>0&&(
                      <div style={{fontSize:11,color:"var(--acc)",marginTop:3,fontWeight:600}}>
                        = ${(parseFloat(ing.pkgCost)/parseFloat(ing.servingsPer)).toFixed(2)}/serving
                      </div>
                    )}
                  </div>
                </div>
                {ings.length>1&&(
                  <button onClick={()=>delIng(idx)} className="mf-x" aria-label="Remove"><Icon n="x"/></button>
                )}
              </div>
            ))}
          </div>
          <div style={{fontSize:11.5,color:"var(--text-secondary)",marginTop:8,lineHeight:1.55,background:"var(--tint)",border:"1px solid var(--line)",borderRadius:6,padding:"8px 11px"}}>
            <Icon n="bulb"/> <strong>Servings per package</strong> lets the app calculate a per-serving cost. Without it, the ingredient's full package price is shown but not included in your weekly budget total.
          </div>
        </div>

        <button type="button" className="abtn mf-add" onClick={addIng}>+ Add ingredient</button>
        </section>
<section className="st-card mf-card"><h3>Instructions</h3>
        {/* Steps */}
        <div>
                    <div style={{display:"flex",flexDirection:"column",gap:7}}>
            {steps.map((step,idx)=>(
              <div key={idx} style={{display:"flex",gap:8,alignItems:"center"}}>
                <div style={{width:24,height:24,borderRadius:5,background:"var(--acc)",color:"var(--on)",
                  display:"flex",alignItems:"center",justifyContent:"center",
                  fontSize:11,fontWeight:800,flexShrink:0}}>{idx+1}</div>
                <input value={step} onChange={e=>upStep(idx,e.target.value)}
                  placeholder={`Step ${idx+1}…`} style={{...IS,flex:1}}/>
                {steps.length>1&&(
                  <button onClick={()=>delStep(idx)} className="mf-x" aria-label="Remove"><Icon n="x"/></button>
                )}
              </div>
            ))}
          </div>
        </div>
        <button type="button" className="abtn mf-add" onClick={addStep}>+ Add step</button>
        </section>
      </div>
      <div style={{padding:"14px 22px",borderTop:"1px solid var(--line)",flexShrink:0,display:"flex",gap:8}}>
        <button className="abtn" onClick={onClose} style={{flex:1,justifyContent:"center",padding:"11px 0"}}>Cancel</button>
        <button className="abtn pri" onClick={handleSave} style={{flex:2,justifyContent:"center",padding:"11px 0",fontSize:14}}>
          <Icon n="check"/> {existing?"Save Changes":"Add to My Meals"}
        </button>
      </div>
    </Modal>
  );
}

/* ─── FAVORITES VIEW ─── */
function FavoritesView({favorites,dislikes,owned,customMeals,ingOverrides,onToggleFav,onToggleDislike,onViewRecipe,onCreateCustom,onEditCustom,onDeleteCustom}) {
  const favRecipes = [...R,...customMeals].filter(r=>favorites[r.id]);
  const dislikedRecipes = R.filter(r=>dislikes[r.id]);
  const [shut,setShut] = useState({});
  const fold = k => <button className="fold" onClick={()=>setShut(s=>({...s,[k]:!s[k]}))}>{shut[k]?"Show":"Hide"}</button>;

  function MealRow({r:rRaw,isFavSection,isCustomSection}) {
    const r = applyIngOverrides(rRaw,ingOverrides);
    const cost = useCost(r);
    const pkgTotal = r.costEstimated ? (r.ings||[]).reduce((s,i)=>s+i.pkgCost,0) : 0;
    return (
      <div style={{display:"flex",alignItems:"center",gap:12,padding:"12px 16px",borderBottom:"1px solid var(--border)"}}>
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"4px 8px",background:MT_BG[r.type],borderRadius:6,flexShrink:0,minWidth:48}}>
          <span style={{fontSize:9,fontWeight:700,color:MT_COLOR[r.type],letterSpacing:".04em"}}>{r.type.toUpperCase().slice(0,3)}</span>
          <span style={{fontFamily:"'Manrope',sans-serif",fontWeight:800,fontSize:13,color:r.costEstimated?"var(--text-muted)":MT_COLOR[r.type]}}>
            {r.costEstimated?`~$${pkgTotal.toFixed(2)}`:`$${cost.toFixed(2)}`}
          </span>
          {r.costEstimated&&<span style={{fontSize:8,color:"var(--text-muted)",marginTop:1}}>est.</span>}
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
            <span style={{fontFamily:"'Manrope',sans-serif",fontWeight:700,fontSize:14,color:"var(--text-primary)"}}>{r.name}</span>
            {r.custom&&<span style={{fontSize:10,background:"#EDE9FE",color:"#6D28D9",padding:"1px 6px",borderRadius:20,fontWeight:700}}>CUSTOM</span>}
          </div>
          <div style={{display:"flex",gap:5,marginTop:3,flexWrap:"wrap"}}>
            {(r.tags||[]).slice(0,2).map(t=><span key={t} style={{fontSize:11,color:"var(--text-secondary)",background:"var(--page-bg)",padding:"1px 6px",borderRadius:20}}>{t}</span>)}
            <span style={{fontSize:11,color:"var(--text-muted)"}}><Icon n="clock"/> {r.prepTime}</span>
          </div>
        </div>
        <div style={{display:"flex",gap:5,flexShrink:0,flexWrap:"wrap",justifyContent:"flex-end"}}>
          <button className="abtn" onClick={()=>onViewRecipe(rRaw)} style={{fontSize:11.5,padding:"5px 10px"}}><Icon n="book"/></button>
          {isCustomSection&&<button className="abtn" onClick={()=>onEditCustom(rRaw)} style={{fontSize:11.5,padding:"5px 10px"}}><Icon n="pencil"/></button>}
          {isFavSection
            ?<button className="abtn" onClick={()=>onToggleFav(r.id)} style={{fontSize:11.5,padding:"5px 10px",color:"#EF4444",borderColor:"#FCA5A5"}}><Icon n="heartfill"/> Remove</button>
            :isCustomSection
              ?<button className="abtn" onClick={()=>onDeleteCustom(r.id)} style={{fontSize:11.5,padding:"5px 10px",color:"#DC2626",borderColor:"#FCA5A5"}}><Icon n="trash"/></button>
              :<button className="abtn" onClick={()=>onToggleDislike(r.id)} style={{fontSize:11.5,padding:"5px 10px",color:"var(--acc)",borderColor:"color-mix(in srgb,var(--acc) 45%,transparent)"}}><Icon n="undo"/> Un-dislike</button>
          }
        </div>
      </div>
    );
  }

  function EmptyState({icon,msg}) {
    return(
      <div style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:8,padding:"24px",textAlign:"center",marginBottom:20}}>
        <div style={{fontSize:28,marginBottom:8}}>{icon}</div>
        <p style={{fontSize:13.5,color:"var(--text-muted)"}}>{msg}</p>
      </div>
    );
  }

  return (
    <div className="fade-up">
      <h2 className="pg" style={{fontFamily:"'Manrope',sans-serif",fontSize:26,fontWeight:800,color:"var(--text-primary)",marginBottom:4}}>Recipes <Help>Save favorites, create your own meals, and manage dislikes all in one place.</Help></h2>

      {/* My Custom Meals */}
      <div className="rec-first" style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
        <div style={{fontSize:13,fontWeight:700,color:"var(--text-muted)"}}><Icon n="bulb"/> My custom meals ({customMeals.length}) {fold("c")}</div>
        <button className="abtn pri" onClick={onCreateCustom} style={{fontSize:12,padding:"6px 13px"}}>+ Create Meal</button>
      </div>
      <Collapse open={!shut.c}>{customMeals.length===0
        ?<EmptyState icon={<Icon n="utensils"/>} msg="You haven't created any custom meals yet. Hit + Create Meal to add your own recipe."/>
        :<div className="rows" style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:8,overflow:"hidden",marginBottom:22}}>
          {customMeals.map(r=><MealRow key={r.id} r={r} isCustomSection={true}/>)}
        </div>
      }</Collapse>

      {/* Favorites */}
      <div style={{fontSize:13,fontWeight:700,color:"var(--text-muted)",marginBottom:8}}><Icon n="heartfill"/> Favorites ({favRecipes.length}) {fold("f")}</div>
      <Collapse open={!shut.f}>{favRecipes.length===0
        ?<EmptyState icon={<Icon n="heart"/>} msg="No favorites yet — tap on any meal card to save it here."/>
        :<div className="rows" style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:8,overflow:"hidden",marginBottom:22}}>
          {favRecipes.map(r=><MealRow key={r.id} r={r} isFavSection={true}/>)}
        </div>
      }</Collapse>

      {/* Dislikes */}
      <div style={{fontSize:13,fontWeight:700,color:"var(--text-muted)",marginBottom:8}}><Icon n="x"/> Dislikes ({dislikedRecipes.length}) {fold("d")}</div>
      <Collapse open={!shut.d}>{dislikedRecipes.length===0
        ?<EmptyState icon={<Icon n="thumb"/>} msg="No dislikes marked — tap the thumbs-down on a meal to exclude it from auto-picks."/>
        :<div className="rows" style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:8,overflow:"hidden",marginBottom:20}}>
          {dislikedRecipes.map(r=><MealRow key={r.id} r={r} isFavSection={false}/>)}
        </div>
      }</Collapse>
    </div>
  );
}

/* ─── CALENDAR ─── */
function CalDot({label}) {
  return <i className="dot" aria-label={label}><svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg></i>;
}

function CalendarView({allPlans,mealStatus={},eatenMeals,currentWeekOff,weekStart,onNav}) {
  const [v,setV] = useState(()=>getMon(0,weekStart));
  const today = new Date(), base = getMon(0,weekStart);
  const start = new Date(v.getFullYear(),v.getMonth(),1);
  start.setDate(start.getDate()-(start.getDay()-weekStart+7)%7);
  const move = n => setV(d=>new Date(d.getFullYear(),d.getMonth()+n,1));
  return (
    <div className="fade-up cal">
      <h2 className="pg" style={{fontFamily:"'Manrope',sans-serif",fontSize:26,fontWeight:800,color:"var(--text-primary)",marginBottom:14}}>Calendar <Help>Tap any day to open its meals.</Help></h2>
      <div className="cal-card">
      <div className="cal-head">
        <button aria-label="Previous month" onClick={()=>move(-1)}><Icon n="left"/></button>
        <b>{fmtM(v)}</b>
        <button aria-label="Next month" onClick={()=>move(1)}><Icon n="right"/></button>
      </div>
      <div className="cal-grid">
        {weekDayLabels(weekStart,true).map(d=><h4 key={d}>{d}</h4>)}
        {Array.from({length:Math.ceil(((new Date(v.getFullYear(),v.getMonth(),1).getDay()-weekStart+7)%7+new Date(v.getFullYear(),v.getMonth()+1,0).getDate())/7)*7},(_,i)=>{
          const d = new Date(start); d.setDate(start.getDate()+i);
          if(d.getMonth()!==v.getMonth()) return <span key={i} className="blank"/>;
          const mon = new Date(d); mon.setDate(d.getDate()-(d.getDay()-weekStart+7)%7);
          const off = Math.round((mon-base)/(7*864e5)), di = (d.getDay()-weekStart+7)%7, key = weekAbsKey(off,weekStart), day = allPlans[key]?.[di];
          return (
            <button key={i} onClick={()=>onNav(off,di)} className={[d.getMonth()!==v.getMonth()&&"dim",off===currentWeekOff&&"cur",sameDay(d,today)&&"today"].filter(Boolean).join(" ")}>
              <b>{d.getDate()}</b>
              {MT.every(mt=>mealStatus[`${key}|${di}|${mt}`]?.status==="away")
                ? <span className="cal-away" role="img" aria-label="Out of town"><AwayIcon/><em>Out of town</em></span>
                : day&&MT.map(mt=>{ if(!day[mt]) return null; const ate=!!eatenMeals[`${key}|${di}|${mt}`];
                    return <span key={mt} className={ate?`${mt} ate`:mt}><CalDot label={ate?"Eaten":undefined}/><em>{day[mt].name}</em></span>; })}
            </button>
          );
        })}
      </div>
      <div className="cal-key">{MT.map(mt=><span key={mt} className={mt}><i/>{mt}</span>)}<span className="plan"><CalDot/>Not eaten</span><span className="ate"><CalDot/>Eaten</span><span><AwayIcon/>Away</span></div>
      </div>
    </div>
  );
}

// Keeps a meal name on one line by shrinking its text to the space available
function FitTitle({children}) {
  const ref = useRef(null);
  useLayoutEffect(()=>{
    const el = ref.current;
    const fit = () => {
      el.style.fontSize = ""; el.style.whiteSpace = "nowrap";
      if (!el.clientWidth) return;
      let n = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollWidth > el.clientWidth && n > 11) el.style.fontSize = (n -= .5) + "px";
      if (el.scrollWidth > el.clientWidth) el.style.whiteSpace = "normal";
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el.parentElement);
    document.fonts?.ready.then(fit);
    return ()=>ro.disconnect();
  },[children]);
  return <h3 ref={ref}>{children}</h3>;
}

// Smooth open and close. Closed content is removed once the animation ends, so it takes no space.
function Collapse({open,children}) {
  const [live,setLive] = useState(open), [shown,setShown] = useState(open), [settled,setSettled] = useState(open);
  useEffect(()=>{
    if (open) {
      setLive(true);
      let f = requestAnimationFrame(()=>{ f = requestAnimationFrame(()=>setShown(true)); });
      const t = setTimeout(()=>setSettled(true),360); // then stop clipping, so shadows and dropdowns show
      return ()=>{ cancelAnimationFrame(f); clearTimeout(t); };
    }
    setShown(false); setSettled(false);
    const t = setTimeout(()=>setLive(false),340);
    return ()=>clearTimeout(t);
  },[open]);
  if (!open && !live) return null;
  return <div className={`fold-box${open&&shown?"":" shut"}${open&&settled?" settled":""}`}><div>{children}</div></div>;
}

function Help({children}) {
  return <details className="help"><summary aria-label="What is this?">?</summary><span>{children}</span></details>;
}


// Pure, read-only week-cost estimate — used for the spending history chart so
// browsing past/future weeks never writes new plan data into state.
function previewWeekTotal(off, allPlans, prefs, dislikes, owned, customMeals, mealStatus) {
  const absKey = weekAbsKey(off, prefs.weekStart);
  const plan = allPlans[absKey] || [];
  return plan.reduce((sum,day,di)=>sum+MT.reduce((s,mt)=>{
    const k = `${absKey}|${di}|${mt}`;
    if (mealStatus[k]) return s;
    const m = day[mt];
    return s + (m && !m.costEstimated ? useCost(m) : 0);
  },0),0);
}

/* ─── INSIGHTS ─── */
function InsightsView({top, allPlans,prefs,dislikes,owned,customMeals,mealStatus,eaten,weekOff,weekStart}) {
  const WEEKS_BACK = 5;
  const weekRange = useMemo(()=>{
    const arr=[];
    for(let off=weekOff-WEEKS_BACK; off<=weekOff; off++) arr.push(off);
    return arr;
  },[weekOff]);

  const weekCosts = useMemo(()=>weekRange.map(off=>({
    off,
    total: previewWeekTotal(off, allPlans, prefs, dislikes, owned, customMeals, mealStatus),
    dates: getWeekDates(off, weekStart),
  })),[weekRange,allPlans,prefs,dislikes,owned,customMeals,mealStatus,weekStart]);

  const maxCost = Math.max(1, ...weekCosts.map(w=>w.total));
  const avgCost = weekCosts.reduce((s,w)=>s+w.total,0) / (weekCosts.filter(w=>w.total>0).length||1);

  const eatenHistory = useMemo(()=>{
    const rows=[];
    Object.keys(eaten).forEach(k=>{
      if(!eaten[k]) return;
      const [offStr,diStr,mt] = k.split("|");
      const off=parseInt(offStr,10), di=parseInt(diStr,10);
      const meal = allPlans[off]?.[di]?.[mt];
      if (!meal) return;
      const date = getWeekDatesForAbsKey(off,weekStart)[di];
      rows.push({date, mt, name:meal.name, id:`${k}`});
    });
    rows.sort((a,b)=>b.date-a.date);
    return rows.slice(0,25);
  },[eaten,allPlans,weekStart]);

  return (
    <div className="fade-up">
      <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:26,fontWeight:800,color:"var(--text-primary)",marginBottom:4}}>Insights <Help>How your spending and eating have trended recently.</Help></h2>
      {top}

      <div style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:10,padding:"18px 20px",marginBottom:20}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:16}}>
          <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",color:"var(--text-muted)"}}>WEEKLY SPENDING</div>
          <div style={{fontSize:12,color:"var(--text-secondary)"}}>Avg: <strong style={{color:"#D97706"}}>${avgCost.toFixed(2)}</strong>/week</div>
        </div>
        <div style={{display:"flex",alignItems:"flex-end",gap:10,height:140}}>
          {weekCosts.map(w=>{
            const h = Math.max(6, (w.total/maxCost)*120);
            const isCur = w.off===weekOff;
            return (
              <div key={w.off} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:6,height:"100%",justifyContent:"flex-end"}}>
                <div style={{fontSize:11,fontWeight:800,color:isCur?"#D97706":"var(--text-secondary)"}}>${w.total.toFixed(0)}</div>
                <div style={{width:"100%",maxWidth:44,height:h,borderRadius:"5px 5px 2px 2px",
                  background:isCur?"#D97706":"var(--border-strong)",transition:"height .2s"}}/>
                <div style={{fontSize:10,color:"var(--text-muted)",textAlign:"center",lineHeight:1.3}}>
                  {fmt(w.dates[0])}{isCur&&<div style={{fontWeight:700,color:"#D97706"}}>This week</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:10,padding:"18px 20px"}}>
        <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",color:"var(--text-muted)",marginBottom:12}}>RECENTLY EATEN</div>
        {eatenHistory.length===0 ? (
          <p style={{fontSize:13,color:"var(--text-muted)"}}>Meals you check off as eaten will show up here.</p>
        ) : (
          <div>
            {eatenHistory.map(row=>(
              <div key={row.id} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 0",borderBottom:"1px solid var(--border)"}}>
                <span style={{fontSize:11,color:"var(--text-muted)",minWidth:64}}>{fmt(row.date)}</span>
                <MTag type={row.mt}/>
                <span style={{fontSize:13,fontWeight:600,color:"var(--text-primary)"}}>{row.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const MEAL_NOTIFICATION_DEFAULTS = {
  timeZone: getLocalTimeZone(),
  breakfast: { enabled: true, time: "07:30" },
  lunch: { enabled: true, time: "11:30" },
  dinner: { enabled: true, time: "17:30" },
  weekly: { enabled: false, day: 0, time: "17:00" },
};

const VAPID_PUBLIC_KEY = import.meta.env?.VITE_VAPID_PUBLIC_KEY || "";
const APP_BASE_URL = import.meta.env.BASE_URL || "/";

function vapidKeyBytes(value) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

function isAppleMobileDevice() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandaloneApp() {
  return !!(window.navigator.standalone || window.matchMedia?.("(display-mode: standalone)").matches);
}

function DailyMealNotificationsSettings({prefs,onSave,userId}) {
  const saved = prefs.mealNotifications || {};
  const config = {
    ...MEAL_NOTIFICATION_DEFAULTS,
    ...saved,
    breakfast: {...MEAL_NOTIFICATION_DEFAULTS.breakfast,...(saved.breakfast||{})},
    lunch: {...MEAL_NOTIFICATION_DEFAULTS.lunch,...(saved.lunch||{})},
    dinner: {...MEAL_NOTIFICATION_DEFAULTS.dinner,...(saved.dinner||{})},
    weekly: {...MEAL_NOTIFICATION_DEFAULTS.weekly,...(saved.weekly||{})},
  };
  const [pushState,setPushState] = useState("checking");
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  const iosNeedsHomeScreen = isAppleMobileDevice() && !isStandaloneApp();
  const supported = typeof window !== "undefined" && "serviceWorker" in navigator &&
    "PushManager" in window && "Notification" in window;

  const update = patch => {
    onSave({mealNotifications:{...config,...patch,timeZone:getLocalTimeZone()}});
    setNotice("");
  };
  const updateMeal = (mealType,patch) => update({[mealType]:{...config[mealType],...patch}});

  const saveSubscription = async subscription => {
    if (!userId) throw new Error("Sign in to enable notifications for your account.");
    const sub = subscription.toJSON();
    if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
      throw new Error("Your browser returned an incomplete push subscription. Please try again.");
    }
    const {error} = await supabase.from("push_subscriptions").upsert({
      user_id:userId,
      endpoint:sub.endpoint,
      p256dh:sub.keys.p256dh,
      auth:sub.keys.auth,
      user_agent:navigator.userAgent.slice(0,500),
      updated_at:new Date().toISOString(),
    },{onConflict:"user_id,endpoint"});
    if (error) throw error;
  };

  useEffect(()=>{
    let alive = true;
    if (!supported) { setPushState("unsupported"); return; }
    if (!userId) { setPushState("signed-out"); return; }
    (async()=>{
      try {
        const registration = await navigator.serviceWorker.register(`${APP_BASE_URL}sw.js`,{scope:APP_BASE_URL});
        const ready = await navigator.serviceWorker.ready;
        const sub = await (ready || registration).pushManager.getSubscription();
        if (!alive) return;
        if (Notification.permission === "granted" && sub) {
          await saveSubscription(sub);
          if (alive) setPushState("enabled");
        } else if (Notification.permission === "denied") {
          setPushState("denied");
        } else {
          setPushState("off");
        }
      } catch (error) {
        if (alive) {
          setPushState("error");
          setNotice(error?.message || "Could not prepare browser notifications.");
        }
      }
    })();
    return ()=>{alive=false;};
  },[userId]);

  const enablePush = async () => {
    setNotice("");
    if (!supported) {
      setNotice("This browser does not support web push notifications. Try a current version of Safari, Chrome, or Edge over HTTPS.");
      return;
    }
    if (!userId) {
      setNotice("Sign in before enabling notifications.");
      return;
    }
    if (iosNeedsHomeScreen) {
      setNotice("On iPhone or iPad, add Campus Eats to your Home Screen and open it from that icon before enabling push notifications.");
      return;
    }
    if (!VAPID_PUBLIC_KEY) {
      setNotice("The public push key is not configured yet. Add VITE_VAPID_PUBLIC_KEY to your frontend environment and restart the app.");
      return;
    }
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushState(permission === "denied" ? "denied" : "off");
        throw new Error(permission === "denied"
          ? "Notifications are blocked in your browser settings. Allow them for Campus Eats, then try again."
          : "Allow notifications to receive meal reminders.");
      }
      const registration = await navigator.serviceWorker.register(`${APP_BASE_URL}sw.js`,{scope:APP_BASE_URL});
      await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly:true,
          applicationServerKey:vapidKeyBytes(VAPID_PUBLIC_KEY),
        });
      }
      await saveSubscription(subscription);
      setPushState("enabled");
      update({timeZone:getLocalTimeZone()});
      setNotice("Notifications are enabled on this device.");
    } catch (error) {
      setPushState(Notification.permission === "granted" ? "error" : "off");
      setNotice(error?.message || "Could not enable notifications. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const disableThisDevice = async () => {
    setNotice("");
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration(APP_BASE_URL);
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        const {error} = await supabase.from("push_subscriptions").delete()
          .eq("user_id",userId).eq("endpoint",subscription.endpoint);
        if (error) throw error;
        await subscription.unsubscribe();
      }
      setPushState("off");
      setNotice("Notifications are disabled on this device.");
    } catch (error) {
      setNotice(error?.message || "Could not disable notifications on this device.");
    } finally {
      setBusy(false);
    }
  };

  const mealRows = [
    ["breakfast","Breakfast","07:30"],
    ["lunch","Lunch","11:30"],
    ["dinner","Dinner","17:30"],
  ];

  return (
    <section className="st-card notif">
      <div>
        <h2 style={{fontSize:18,fontWeight:800,color:"var(--text-primary)",marginBottom:4}}>Meal notifications</h2>
        <p style={{fontSize:13,color:"var(--text-secondary)",lineHeight:1.5}}>
          Get a notification at each meal time with the meal on your plan. Notifications can arrive even when Campus Eats is closed.
        </p>
      </div>

      {mealRows.map(([key,label])=>(
        <div key={key} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(112px,150px)",alignItems:"center",gap:12,padding:"10px 0",borderTop:"1px solid var(--border)"}}>
          <label style={{display:"flex",alignItems:"center",gap:9,fontSize:13,fontWeight:700,color:"var(--text-primary)"}}>
            <input type="checkbox" checked={!!config[key].enabled} onChange={e=>updateMeal(key,{enabled:e.target.checked})} style={{width:17,height:17,accentColor:"var(--acc)"}}/>
            {label}
          </label>
          <input aria-label={`${label} notification time`} type="time" value={config[key].time} onChange={e=>updateMeal(key,{time:e.target.value})}
            style={{width:"100%",minHeight:40,padding:"7px 9px",border:"1px solid var(--border-strong)",borderRadius:9,background:"var(--surface)",color:"var(--text-primary)"}}/>
        </div>
      ))}
      <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)",gap:10,padding:"10px 0",borderTop:"1px solid var(--border)"}}>
        <label style={{gridColumn:"1/-1",display:"flex",alignItems:"center",gap:9,fontSize:13,fontWeight:700,color:"var(--text-primary)"}}>
          <input type="checkbox" checked={!!config.weekly.enabled} onChange={e=>updateMeal("weekly",{enabled:e.target.checked})} style={{width:17,height:17,accentColor:"var(--acc)"}}/>
          Weekly planning reminder
        </label>
        <select aria-label="Planning reminder day" value={config.weekly.day} onChange={e=>updateMeal("weekly",{day:Number(e.target.value)})}
          style={{width:"100%",minWidth:0,minHeight:40,padding:"7px 9px",border:"1px solid var(--border-strong)",borderRadius:9,background:"var(--surface)",color:"var(--text-primary)"}}>
          {DOW_FULL.map((d,i)=><option key={d} value={i}>{d}</option>)}
        </select>
        <input aria-label="Planning reminder time" type="time" value={config.weekly.time} onChange={e=>updateMeal("weekly",{time:e.target.value})}
          style={{width:"100%",minHeight:40,padding:"7px 9px",border:"1px solid var(--border-strong)",borderRadius:9,background:"var(--surface)",color:"var(--text-primary)"}}/>
        <small style={{gridColumn:"1/-1",fontSize:11.5,color:"var(--text-muted)"}}>A follow-up asks if you've planned, 1 hour later.</small>
      </div>
      <p style={{fontSize:11.5,color:"var(--text-muted)",marginTop:-8}}>
        Times use your device's time zone: {config.timeZone || getLocalTimeZone()}.
      </p>

      <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:10}}>
        {pushState === "enabled" ? (
          <>
            <span style={{fontSize:12,fontWeight:700,color:"var(--text-secondary)"}}>Notifications enabled on this device</span>
            <button className="abtn" type="button" disabled={busy} onClick={disableThisDevice}>{busy?"Please wait…":"Disable on this device"}</button>
          </>
        ) : (
          <button className="abtn pri" type="button" disabled={busy} onClick={enablePush}>
            {busy?"Please wait…":"Enable push notifications"}
          </button>
        )}
      </div>

      {iosNeedsHomeScreen&&<p style={{fontSize:12,color:"var(--text-secondary)",lineHeight:1.5}}>
        On iPhone or iPad, first add Campus Eats to your Home Screen, then open it from that icon and enable notifications here.
      </p>}
      {pushState === "denied"&&<p role="alert" style={{fontSize:12,color:"#B45309"}}>
        Notifications are blocked by your browser. Change the notification permission for this website in your browser or device settings, then return here.
      </p>}
      {!supported&&<p role="alert" style={{fontSize:12,color:"#B45309"}}>
        This browser does not support push notifications. Use a supported browser over HTTPS.
      </p>}
      {notice&&<p role="status" style={{fontSize:12,color:"var(--text-secondary)",lineHeight:1.5}}>{notice}</p>}
      <p style={{fontSize:11.5,color:"var(--text-muted)",lineHeight:1.5}}>
        Notifications are delivered by your browser and operating system. No phone number, SMS plan, or personal SIM is needed.
      </p>
    </section>
  );
}

/* ─── APP ─── */
export default function App({ session }) {
  useEffect(()=>{
    const s=document.createElement("style"); s.textContent=GLOBAL_CSS; document.head.prepend(s);
    return()=>document.head.removeChild(s);
  },[]);

  const [isMobile, setIsMobile] = useState(()=>window.innerWidth<768);
  // Home Screen web apps on iOS have no Safari browser chrome, so add a small
  // top spacer only in standalone mode to keep the app header clear of the
  // translucent status-bar area. Regular Safari/desktop layout stays unchanged.
  const isStandalone = typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);
  useEffect(()=>{
    const check=()=>setIsMobile(window.innerWidth<768);
    window.addEventListener("resize",check);
    return()=>window.removeEventListener("resize",check);
  },[]);

  // ── Supabase persistence ───────────────────────────────────
  const [dataLoaded, setDataLoaded] = useState(false);
  const saveTimer = useRef(null);

  const [weekOff, setWeekOff] = useState(0);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  useEffect(()=>{
    document.documentElement.setAttribute("data-theme", prefs.darkMode ? "dark" : "light");
  }, [prefs.darkMode]);
  const tIdx = todayIdx(prefs.weekStart);
  useEffect(()=>{ applyUI(prefs.ui, prefs.darkMode); }, [prefs.ui, prefs.darkMode]);
  const [pending,setPending] = useState(false);
  useEffect(()=>{ if(pending){ setPending(false); rebuildWeek(prefs); } },[pending]);
  const planNext = ()=>{ setWeekOff(w=>w+1); setSelDay(0); setPending(true); };
  useEffect(()=>{ if (dataLoaded && prefs.ui?.start) setView(prefs.ui.start); }, [dataLoaded]);
  const dayLabels = useMemo(()=>weekDayLabels(prefs.weekStart,false),[prefs.weekStart]);
  const dayLabelsShort = useMemo(()=>weekDayLabels(prefs.weekStart,true),[prefs.weekStart]);
  const [allPlans, setAllPlans] = useState(()=>({[weekAbsKey(0,DEFAULT_PREFS.weekStart)]:buildWeek(DEFAULT_PREFS,"w0",{},{},[])}));
  // Bumped to 2 once a legacy (pre-fix) account's week-bucketed data has been
  // migrated from live "weeks from today" keys to fixed, non-drifting ones.
  // New accounts start here already, since everything they write is already
  // keyed the new way.
  const [plansSchemaV, setPlansSchemaV] = useState(2);
  const [selDay, setSelDay] = useState(tIdx);
  // NOTE: sessionStorage isn't available in this environment, so "view" is now
  // kept purely in React state (it just won't persist across a page reload).
  const [view, setView] = useState("plan");
  // Tracks the calendar day (see todayKey()) the app was last opened on. Lets us
  // tell "first open on a new day" (snap to today's plan) apart from "reopening
  // later the same day" (restore wherever the person left off) — see loadData below.
  const [lastOpenDate, setLastOpenDate] = useState(todayKey());
  const [owned, setOwned] = useState(initOwned);
  // Tap feedback for buttons that have none of their own
  useEffect(()=>{
    const press = e => {
      const b = e.target.closest?.('button,[role="button"]');
      if(!b || e.button>0 || b.disabled || b.matches('.abtn,.primary,.mc-eat,.seg button,.toolbar>button')) return;
      if(window.matchMedia("(prefers-reduced-motion: reduce)").matches || !b.animate) return;
      // goes down on touch and holds there until the finger lifts
      // the big recipe area and the suitcase get a much gentler, slower press
      const soft = b.matches('.mc-main,.away-case');
      const depth = soft ? .99 : .86;
      const down = b.animate([{scale:1},{scale:depth}],{duration:soft?180:70,easing:"ease-out",fill:"forwards"});
      const release = () => {
        ["pointerup","pointercancel","contextmenu"].forEach(n=>window.removeEventListener(n,release,true));
        down.finished.then(()=>{ // a quick tap still shows the full press
          down.cancel();
          b.animate([{scale:depth},{scale:1}],{duration:soft?340:180,easing:soft?"ease-in-out":"cubic-bezier(.34,1.6,.64,1)"});
        });
      };
      ["pointerup","pointercancel","contextmenu"].forEach(n=>window.addEventListener(n,release,true));
    };
    const noop = () => {}; // lets iOS Safari show :active styles
    document.addEventListener("pointerdown",press,true);
    document.addEventListener("touchstart",noop,{passive:true});
    return ()=>{ document.removeEventListener("pointerdown",press,true); document.removeEventListener("touchstart",noop); };
  },[]);
  const [eaten, setEaten] = useState({});
  const [swapFirst, setSwapFirst] = useState(null);
  const [undoSnapshot, setUndoSnapshot] = useState(null); // single-level undo for plan/settings changes
  // After a change, offer Undo at the bottom of the screen for a few seconds.
  const [toast, setToast] = useState({label:"",on:false,id:0,secs:3});
  useEffect(()=>{
    // Changes made on the Settings page never raise the popup
    if (!undoSnapshot || view==="settings") { setToast(t=>({...t,on:false})); return; }
    const secs = Number(prefs.ui?.undoSecs) || 3;
    setToast(t=>({label:undoSnapshot.label,on:true,id:t.id+1,secs}));
    const t = setTimeout(()=>setToast(x=>({...x,on:false})),secs*1000);
    return ()=>clearTimeout(t);
  },[undoSnapshot]);
  const [recModal, setRecModal] = useState(null);
  const [picker, setPicker] = useState(null);
  const [showPrefs, setShowPrefs] = useState(false);
  const [favorites, setFavorites] = useState({});
  const [dislikes, setDislikes] = useState({});
  const [addedToList, setAddedToList] = useState({});
  const [customMeals, setCustomMeals] = useState([]);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [editingCustom, setEditingCustom] = useState(null);
  const [shopChecked, setShopChecked] = useState({});
  const [shopHideOwned, setShopHideOwned] = useState(false);
  const [shopRemoved, setShopRemoved] = useState({});
  const [shopQty, setShopQty] = useState({});
  const [ownedQty, setOwnedQty] = useState({});
  const [ingOverrides, setIngOverrides] = useState({});
  const [extraItems, setExtraItems] = useState([]);
  const [lockedMeals, setLockedMeals] = useState({});     // {slotKey: true} — survives "Save & Rebuild"
  const [dayClipboard, setDayClipboard] = useState(null); // {data:{Breakfast,Lunch,Dinner}, label} — single-day copy/paste, session-only
  const [mealStatus, setMealStatus] = useState({});       // {slotKey: {status:"skip"|"leftover", note}}
  const [mealNotes, setMealNotes] = useState({});         // {recipeId: "personal note text"}
  const [shopSourcePopup, setShopSourcePopup] = useState(null);
  const [shopAddPantryItems, setShopAddPantryItems] = useState(null);
  const [mDayPanel, setMDayPanel] = useState(false);
  const [weekOpen, setWeekOpen] = useState(false);
  const weekFold = useRef(null);
  const [slideDir, setSlideDir] = useState("right");
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const [stripCollapsed, setStripCollapsed] = useState(false);
  const [isFirstTime, setIsFirstTime] = useState(false);
  const mContentRef = useRef(null);
  const lastScrollY = useRef(0);

  // Reset header/strip when switching tabs
  useEffect(()=>{
    setStripCollapsed(false);
    setWeekOpen(false);
    if (mContentRef.current) mContentRef.current.scrollTop = 0;
    lastScrollY.current = 0;
  }, [view]);

  useEffect(()=>{
    const el = mContentRef.current;
    if (!el || !isMobile) return;
    const onScroll = () => {
      const y = el.scrollTop;
      if (y > lastScrollY.current && y > 40) setStripCollapsed(true);
      else if (y < lastScrollY.current) setStripCollapsed(false);
      lastScrollY.current = y;
    };
    const onTouchMove = () => { onScroll(); };
    el.addEventListener("scroll", onScroll, {passive:true});
    el.addEventListener("touchmove", onTouchMove, {passive:true});
    return ()=>{
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, [isMobile]);

  // Load saved state from Supabase on mount
  useEffect(() => {
    if (!session?.user?.id) { setDataLoaded(true); return; }
    async function loadData() {
      const { data, error } = await supabase
        .from("user_state")
        .select("data")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (!error && data?.data) {
        const d = data.data;
        const realWeekStart = (d.prefs && typeof d.prefs.weekStart === "number") ? d.prefs.weekStart : DEFAULT_PREFS.weekStart;

        // One-time migration: data saved before this fix keyed allPlans/eaten/
        // lockedMeals/mealStatus/addedToList by a live "weeks from today"
        // number, which drifts to mean a different real week every time the
        // current week rolls over. We only know what "today" was as of that
        // save via lastOpenDate — using that (instead of the actual current
        // date) to re-derive which real week each old key meant is what lets
        // us convert existing data to the fixed scheme without shifting any
        // of it.
        if (d.plansSchemaV !== 2) {
          const refDate = d.lastOpenDate ? parseDayKey(d.lastOpenDate) : new Date();
          const migrateSlots = (obj) => {
            const out = {};
            Object.entries(obj||{}).forEach(([k,v])=>{
              const parts = k.split("|");
              if (parts.length !== 3) { out[k]=v; return; }
              const off = parseInt(parts[0],10);
              if (Number.isNaN(off)) { out[k]=v; return; }
              out[`${weekAbsKey(off, realWeekStart, refDate)}|${parts[1]}|${parts[2]}`] = v;
            });
            return out;
          };
          const migratedPlans = {};
          Object.entries(d.allPlans||{}).forEach(([offStr,plan])=>{
            const off = parseInt(offStr,10);
            if (Number.isNaN(off) || !Array.isArray(plan)) return;
            migratedPlans[weekAbsKey(off, realWeekStart, refDate)] = plan;
          });
          if (d.allPlans)    setAllPlans(migratedPlans);
          if (d.eaten)       setEaten(migrateSlots(d.eaten));
          if (d.lockedMeals) setLockedMeals(migrateSlots(d.lockedMeals));
          if (d.mealStatus)  setMealStatus(migrateSlots(d.mealStatus));
          if (d.addedToList) setAddedToList(migrateSlots(d.addedToList));
          setPlansSchemaV(2);
        } else {
          if (d.allPlans)    setAllPlans(d.allPlans);
          if (d.eaten)       setEaten(d.eaten);
          if (d.lockedMeals) setLockedMeals(d.lockedMeals);
          if (d.mealStatus)  setMealStatus(d.mealStatus);
          if (d.addedToList) setAddedToList(d.addedToList);
        }

        if (d.prefs) {
          const savedPrefs = {...d.prefs};
          // Drop the retired SMS settings from the in-app preferences. Push
          // notifications no longer use a phone number or SMS consent record.
          delete savedPrefs.dailyMealText;
          setPrefs({
            ...DEFAULT_PREFS,
            ...savedPrefs,
            mealNotifications:{
              ...DEFAULT_PREFS.mealNotifications,
              ...(d.prefs.mealNotifications||{}),
              breakfast:{...DEFAULT_PREFS.mealNotifications.breakfast,...(d.prefs.mealNotifications?.breakfast||{})},
              lunch:{...DEFAULT_PREFS.mealNotifications.lunch,...(d.prefs.mealNotifications?.lunch||{})},
              dinner:{...DEFAULT_PREFS.mealNotifications.dinner,...(d.prefs.mealNotifications?.dinner||{})}
            }
          });
        }
        if (d.owned)          setOwned(d.owned);
        if (d.favorites)      setFavorites(d.favorites);
        if (d.dislikes)       setDislikes(d.dislikes);
        if (d.customMeals)    setCustomMeals(d.customMeals);
        if (d.shopChecked)    setShopChecked(d.shopChecked);
        if (typeof d.shopHideOwned === "boolean") setShopHideOwned(d.shopHideOwned);
        if (d.shopRemoved)    setShopRemoved(d.shopRemoved);
        if (d.shopQty)        setShopQty(d.shopQty);
        if (d.ownedQty)       setOwnedQty(d.ownedQty);
        if (d.ingOverrides)   setIngOverrides(d.ingOverrides);
        if (d.extraItems)     setExtraItems(d.extraItems);
        if (d.mealNotes)      setMealNotes(d.mealNotes);
        // Only restore the saved week/day position if this is a repeat open on
        // the same calendar day. The first time the app is opened on a new day,
        // snap weekOff/selDay to this week / today instead of wherever the plan
        // was left last time — computed here from the account's real weekStart
        // (not whatever the pre-load default happened to be), so this is
        // correct even for a weekStart other than the default. If lastOpenDate
        // was never recorded (pre-existing accounts), give it the benefit of
        // the doubt this one time rather than surprising anyone.
        const isNewDay = d.lastOpenDate && d.lastOpenDate !== todayKey();
        if (!isNewDay) {
          if (typeof d.weekOff === "number") setWeekOff(d.weekOff);
          if (typeof d.selDay  === "number") setSelDay(d.selDay);
        } else {
          setWeekOff(0);
          setSelDay(todayIdx(realWeekStart));
        }
        setLastOpenDate(todayKey());
      } else if (!error && !data?.data) {
        // Brand-new account — show preferences onboarding before the plan
        setIsFirstTime(true);
      }
      setDataLoaded(true);
    }
    loadData();
  }, [session?.user?.id]);

  // Debounced save: writes to Supabase 2s after any state change
  const stateSnapshot = useMemo(()=>({
    allPlans, prefs, owned, eaten, favorites, dislikes,
    addedToList, customMeals, shopChecked, shopHideOwned, weekOff, selDay,
    shopRemoved, shopQty, ownedQty, ingOverrides, extraItems,
    lockedMeals, mealStatus, mealNotes, lastOpenDate, plansSchemaV
  }),[allPlans,prefs,owned,eaten,favorites,dislikes,
      addedToList,customMeals,shopChecked,shopHideOwned,weekOff,selDay,
      shopRemoved,shopQty,ownedQty,ingOverrides,extraItems,
      lockedMeals,mealStatus,mealNotes,lastOpenDate,plansSchemaV]);

  useEffect(() => {
    if (!dataLoaded || !session?.user?.id) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      await supabase.from("user_state").upsert({
        user_id: session.user.id,
        data: stateSnapshot,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
    }, 2000);
    return () => clearTimeout(saveTimer.current);
  }, [stateSnapshot, dataLoaded, session?.user?.id]);

  // Safety net for the debounce above: if the tab/app is backgrounded or
  // closed within that 2s window (very easy to do on mobile — e.g. glance at
  // tomorrow's plan, then switch apps), flush the latest state immediately
  // instead of risking the last couple of seconds of navigation never being
  // saved and a stale position reappearing next open.
  useEffect(() => {
    if (!dataLoaded || !session?.user?.id) return;
    function flushSave() {
      clearTimeout(saveTimer.current);
      supabase.from("user_state").upsert({
        user_id: session.user.id,
        data: stateSnapshot,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
    }
    function onVisibility() { if (document.visibilityState === "hidden") flushSave(); }
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flushSave);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flushSave);
    };
  }, [stateSnapshot, dataLoaded, session?.user?.id]);

  // shoppingMeals MUST be declared here — before any conditional return —
  // to keep the hooks call order identical on every render (Rules of Hooks).
  // Master list of every ingredient the app already knows about (built-in recipes,
  // custom meals, and one-off additions) — powers the Pantry list and the
  // ingredient-name autocomplete so typed names line up with existing entries.
  MERGES = prefs.merges || {};
  const ingredientBankList = useMemo(
    ()=>Object.values(buildIngredientBank(customMeals, ingOverrides)).sort((a,b)=>a.item.localeCompare(b.item)),
    [customMeals, ingOverrides, prefs.merges]
  );

  const shoppingMeals = useMemo(()=>{
    const out=[];
    // `off` here comes straight from the allPlans object keys, which are
    // already the fixed storage key — build the lookup key directly rather
    // than through listKey (which expects a live weekOff and would convert
    // an already-absolute key a second time).
    Object.entries(allPlans).forEach(([off,plan])=>{
      plan.forEach((day,di)=>{
        MT.forEach(mt=>{
          const k=`${off}|${di}|${mt}`;
          if(mealStatus[k]) return; // skipped ("eating out") or leftovers need no fresh shopping
          if(addedToList[k]&&day[mt]) {
            // Tag each meal with exactly which slot it came from. The same
            // recipe can appear in several different weeks/days, so "Go to
            // this meal" needs this to jump to the actual slot that was
            // clicked rather than just the first slot anywhere that happens
            // to share the same recipe id.
            out.push({...applyIngOverrides(day[mt],ingOverrides), _loc:{absKey:parseInt(off,10),dayIdx:di,type:mt}});
          }
        });
      });
    });
    return out;
  },[allPlans,addedToList,ingOverrides,mealStatus,prefs.merges]);

  // ── Desktop keyboard shortcuts ──────────────────────────────
  // ←/→ move between days, "T" jumps to today, "Z" undoes the last change,
  // "Esc" closes whichever modal is open. Disabled while typing in a field.
  // NOTE: moved up from further down in the render so this hook (and every
  // hook) runs unconditionally on every render — it was previously declared
  // after the "loading" early-return below, which meant it ran on some
  // renders (once dataLoaded flips to true) but not others. That's a Rules
  // of Hooks violation ("Rendered more hooks than during the previous
  // render") and was crashing the app right after it finished loading.
  // `goDay` is a hoisted function declaration, so referencing it here is safe.
  useEffect(()=>{
    if (isMobile) return;
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      if (tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT") return;
      if (e.metaKey||e.ctrlKey||e.altKey) return;
      const anyModalOpen = recModal||picker||showPrefs||showCustomForm||shopSourcePopup||shopAddPantryItems;
      if (anyModalOpen) {
        if (e.key==="Escape") {
          setRecModal(null); setPicker(null); setShowPrefs(false); setShowCustomForm(false);
          setShopSourcePopup(null); setShopAddPantryItems(null);
        }
        return;
      }
      if (e.key==="z"||e.key==="Z") { if (undoSnapshot) undoLastChange(); return; }
      if (view!=="plan") return;
      if (e.key==="ArrowLeft") { e.preventDefault(); goDay(-1); }
      else if (e.key==="ArrowRight") { e.preventDefault(); goDay(1); }
      else if (e.key==="t"||e.key==="T") { setWeekOff(0); setSelDay(tIdx); }
    }
    window.addEventListener("keydown", onKeyDown);
    return ()=>window.removeEventListener("keydown", onKeyDown);
  },[isMobile,view,recModal,picker,showPrefs,showCustomForm,shopSourcePopup,shopAddPantryItems,undoSnapshot,tIdx]);

  // Loading screen — shown as conditional rendering, after every hook above
  // has already been called, so no hooks are ever skipped between renders.
  if (!dataLoaded) {
    return (
      <div style={{display:"flex",alignItems:"center",justifyContent:"center",
        height:"100dvh",background:"var(--acc-panel)",
        fontFamily:"'Manrope',sans-serif",color:"rgba(255,255,255,.5)",fontSize:15,gap:12}}>
        <div style={{width:22,height:22,border:"3px solid rgba(255,255,255,.15)",
          borderTopColor:"var(--acc)",borderRadius:"50%",animation:"spin 0.7s linear infinite"}}/>
        Loading your meal plan…
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }
  // ── End persistence ────────────────────────────────────────

  // `off` here is always a live "weeks from today" navigation value —
  // converted to the fixed storage key before touching allPlans, so the
  // data itself never drifts even though `off` does.
  const taste = () => learn({allPlans,eaten,mealStatus,favorites,dislikes,lockedMeals,swaps:prefs.swaps,catalog:[...R,...customMeals],weekStart:prefs.weekStart,dateOf:getWeekDatesForAbsKey,exclude:prefs.tasteExclude});
  // Pantry items, counting merged ingredient names, for the taste model
  const ownedMerged = () => ({...owned,...Object.fromEntries(Object.entries(MERGES).map(([a,b])=>[a,!!owned[b.toLowerCase()]]))});
  const pickRanks = () => rankMeals({model:taste(),meals:[...R,...customMeals],owned:ownedMerged(),pantry:prefs.pantryPriority});
  function smartWeek(np, locked, key=weekAbsKey(weekOff,prefs.weekStart)) {
    const all=[...R,...customMeals];
    return predictWeek({model:taste(),owned:ownedMerged(),pantry:np.pantryPriority,weekStart:np.weekStart,locked,history:allPlans,weekKey:key,pool:mt=>{
      const p=matchRecipes(mt,np,dislikes,customMeals);
      return p.length?p:all.filter(r=>r.type===mt&&!dislikes[r.id]);
    }});
  }

  const toggleExclude = id => setPrefs(p=>{ const x={...p.tasteExclude}; if(x[id]) delete x[id]; else x[id]=true; return {...p,tasteExclude:x}; });

  function getPlan(off) {
    // smartWeek is told which week it is building, so variety is judged against that week's neighbours
    const key = weekAbsKey(off, prefs.weekStart);
    if (!allPlans[key]) {
      const p = smartWeek(prefs, undefined, key);
      setAllPlans(prev=>({...prev,[key]:p}));
      return p;
    }
    return allPlans[key];
  }

  const weekPlan = getPlan(weekOff);
  const weekDates = getWeekDates(weekOff, prefs.weekStart);
  const today = new Date(); today.setHours(0,0,0,0);
  function dayCost(day, dayIdx=null) { return MT.reduce((s,mt)=>{ if(dayIdx!=null && mealStatus[listKey(weekOff,dayIdx,mt)]) return s; const m=applyIngOverrides(day[mt],ingOverrides); return s+(m&&!m.costEstimated?useCost(m):0); },0); }
  const weekTotal = weekPlan.reduce((s,d,di)=>s+dayCost(d,di),0);

  function handleSwap(dayIdx,type) {
    if (!swapFirst) { setSwapFirst({dayIdx,type,weekOff}); return; }
    if (swapFirst.dayIdx===dayIdx&&swapFirst.type===type&&swapFirst.weekOff===weekOff) { setSwapFirst(null); return; }
    setUndoSnapshot({prefs:dc(prefs), allPlans:dc(allPlans), weekOff, selDay, label:"Swapped two meals"});
    const keyA = weekAbsKey(swapFirst.weekOff, prefs.weekStart);
    const keyB = weekAbsKey(weekOff, prefs.weekStart);
    setAllPlans(prev=>{
      const u=dc(prev);
      if (!u[keyA]) u[keyA]=dc(getPlan(swapFirst.weekOff));
      if (!u[keyB]) u[keyB]=dc(getPlan(weekOff));
      const tmp=u[keyA][swapFirst.dayIdx][swapFirst.type];
      u[keyA][swapFirst.dayIdx][swapFirst.type]=u[keyB][dayIdx][type];
      u[keyB][dayIdx][type]=tmp;
      return u;
    });
    setSwapFirst(null);
  }

  function undoLastChange() {
    if (!undoSnapshot) return;
    const {swaps,weekStart} = undoSnapshot.prefs;
    setPrefs(p=>({...p,swaps,weekStart}));
    const slots = undoSnapshot.slots;
    if (slots) { setEaten(slots.eaten); setLockedMeals(slots.lockedMeals); setMealStatus(slots.mealStatus); setAddedToList(slots.addedToList); }
    setAllPlans(undoSnapshot.allPlans);
    setWeekOff(undoSnapshot.weekOff);
    setSelDay(undoSnapshot.selDay);
    setUndoSnapshot(null);
  }

  // Save Settings — persists preferences only. If the week-start day changed,
  // existing plan data is re-bucketed so every meal stays on the exact calendar
  // date it was already on (structural, not a meal regeneration). Preference
  // changes that would affect which meals get picked (dietary, cuisine, budget,
  // etc.) are saved but do NOT touch the currently generated meals — use
  // Rebuild Week for that.
  function saveSettingsOnly(np) {
    const weekStartChanged = np.weekStart !== prefs.weekStart;
    if (!weekStartChanged) { setPrefs(np); return; }

    setUndoSnapshot({
      prefs:dc(prefs), allPlans:dc(allPlans), weekOff, selDay,
      label: "Changed week-start day",
      slots: {eaten, lockedMeals, mealStatus, addedToList},
    });

    const viewedDate = weekDates[selDay];
    const remapped = remapPlansForWeekStart(allPlans, prefs.weekStart, np.weekStart, np, dislikes, owned, customMeals);
    // Eaten/locked/skip/shopping-list status is bucketed the same way plan
    // data is — re-bucket it too, so a meal's status stays pinned to the
    // same calendar day its plan data is pinned to.
    setEaten(remapSlotsForWeekStart(eaten, prefs.weekStart, np.weekStart));
    setLockedMeals(remapSlotsForWeekStart(lockedMeals, prefs.weekStart, np.weekStart));
    setMealStatus(remapSlotsForWeekStart(mealStatus, prefs.weekStart, np.weekStart));
    setAddedToList(remapSlotsForWeekStart(addedToList, prefs.weekStart, np.weekStart));

    const newBase = getMon(0, np.weekStart);
    const dow = viewedDate.getDay();
    const diff = (dow - np.weekStart + 7) % 7;
    const newWeekMon = new Date(viewedDate); newWeekMon.setDate(viewedDate.getDate()-diff); newWeekMon.setHours(0,0,0,0);
    const newWeekOff = Math.round((newWeekMon - newBase)/(7*864e5));

    setPrefs(np);
    setAllPlans(remapped);
    setWeekOff(newWeekOff);
    setSelDay(diff);
  }

  // Rebuild Week — saves preferences AND regenerates the currently viewed
  // week's meals to match them. Any meal slot the person explicitly locked
  // is carried forward untouched instead of being re-rolled.
  const board = (close) => weekAway ? null : <WeekBoard plan={weekPlan} labels={dayLabelsShort} dates={weekDates} selDay={selDay}
    status={(di,mt)=>mealStatus[listKey(weekOff,di,mt)]?.status} ate={(di,mt)=>eaten[listKey(weekOff,di,mt)]}
    onDay={(di,e)=>{setSelDay(di); if(close){setWeekOpen(false); mContentRef.current?.scrollTo({top:0,behavior:"smooth"});}}}/>;

  function rebuildWeek(np) {
    setUndoSnapshot({
      prefs:dc(prefs), allPlans:dc(allPlans), weekOff, selDay,
      label: "Rebuilt week",
    });
    setPrefs(np);
    const absKey = weekAbsKey(weekOff, prefs.weekStart);
    const now = new Date(); now.setHours(0,0,0,0);
    const dates = getWeekDatesForAbsKey(absKey, np.weekStart);
    const newPlan = smartWeek(np, (di,mt) => {
      const k = `${absKey}|${di}|${mt}`;
      return (lockedMeals[k]||eaten[k]||mealStatus[k]||dates[di]<now) ? allPlans[absKey]?.[di]?.[mt] : null;
    });
    setAllPlans(prev=>({...prev,[absKey]:newPlan}));
  }

  function mergeIngredients(keep, others) {
    const to = keep.toLowerCase(), from = others.map(o=>o.toLowerCase());
    setPrefs(p=>{
      const m = {...p.merges};
      Object.keys(m).forEach(k=>{ if(from.includes(m[k].toLowerCase())) m[k]=keep; });
      from.forEach(k=>{ m[k]=keep; });
      delete m[to];
      return {...p, merges:m};
    });
    // Carry pantry status and quantities over to the kept name.
    const move = (prev, combine) => {
      const u = {...prev};
      from.forEach(k=>{ if(k in u) { u[to] = combine(u[to], u[k]); delete u[k]; } });
      return u;
    };
    setOwned(prev=>move(prev,(a,b)=>!!(a||b)));
    setOwnedQty(prev=>move(prev,(a,b)=>(a||0)+b));
  }
  function unmergeIngredient(name) {
    setPrefs(p=>{ const m={...p.merges}; delete m[name]; return {...p, merges:m}; });
  }
  function toggleOwned(item, forceOn=false) {
    const k = item.toLowerCase();
    const wasOwned = !!owned[k];
    const turningOn = forceOn || !wasOwned;
    setOwned(prev=>({...prev,[k]:turningOn}));
    if (!turningOn) {
      // Unchecking a pantry item clears any quantity we were tracking for it.
      setOwnedQty(prev=>{ if(!(k in prev)) return prev; const u={...prev}; delete u[k]; return u; });
    }
  }

  function setAllOwned(checkAll) {
    const allItems = ingredientBankList.map(i=>i.item);
    if (checkAll) {
      const updates = {};
      allItems.forEach(item=>{ updates[item.toLowerCase()]=true; });
      setOwned(prev=>({...prev,...updates}));
    } else {
      setOwned(prev=>{
        const u={...prev};
        allItems.forEach(item=>{ delete u[item.toLowerCase()]; });
        return u;
      });
      setOwnedQty({});
    }
  }

  function addToPantry(items) {
    // items can be plain strings, or {item, qty} objects (from the shopping list,
    // where the person may have clicked +1 to note they bought more than one).
    const updates = {}; const qtyUpdates = {};
    items.forEach(it=>{
      const name = typeof it === "string" ? it : it.item;
      const q = typeof it === "string" ? 1 : (it.qty||1);
      updates[name.toLowerCase()] = true;
      qtyUpdates[name.toLowerCase()] = q;
    });
    setOwned(prev=>({...prev,...updates}));
    setOwnedQty(prev=>({...prev,...qtyUpdates}));
  }

  function changeOwnedQty(item, delta) {
    const k = item.toLowerCase();
    setOwnedQty(prev=>({...prev,[k]:Math.max(1,(prev[k]||1)+delta)}));
    if (!owned[k]) setOwned(prev=>({...prev,[k]:true}));
  }

  // ── Per-recipe ingredient customization (hide / add) ──────
  function toggleHideIngredient(mealId, itemLower) {
    setIngOverrides(prev=>{
      const cur = prev[mealId] || {hidden:{},added:[]};
      return {...prev,[mealId]:{...cur,hidden:{...cur.hidden,[itemLower]:!cur.hidden[itemLower]}}};
    });
  }
  function addOverrideIngredient(mealId, ing) {
    setIngOverrides(prev=>{
      const cur = prev[mealId] || {hidden:{},added:[]};
      return {...prev,[mealId]:{...cur,added:[...cur.added,ing]}};
    });
  }
  function removeOverrideIngredient(mealId, idx) {
    setIngOverrides(prev=>{
      const cur = prev[mealId] || {hidden:{},added:[]};
      return {...prev,[mealId]:{...cur,added:cur.added.filter((_,i)=>i!==idx)}};
    });
  }

  // ── Shopping list: per-item quantity + remove ──────────────
  function shopQtyUp(itemKey) {
    setShopQty(prev=>({...prev,[itemKey]:(prev[itemKey]||1)+1}));
  }
  function shopQtyDown(itemKey) {
    const cur = shopQty[itemKey]||1;
    if (cur<=1) { removeShopItem(itemKey); return; }
    setShopQty(prev=>({...prev,[itemKey]:cur-1}));
  }
  function removeShopItem(itemKey) {
    setShopRemoved(prev=>({...prev,[itemKey]:true}));
    setShopQty(prev=>{ if(!(itemKey in prev)) return prev; const u={...prev}; delete u[itemKey]; return u; });
  }
  function restoreShopItem(itemKey) {
    setShopRemoved(prev=>{ if(!(itemKey in prev)) return prev; const u={...prev}; delete u[itemKey]; return u; });
  }

  // ── Shopping list: free-standing extra items (not tied to any recipe or pantry) ──
  function addExtraItem(text) {
    const t = (text||"").trim();
    if (!t) return;
    setExtraItems(prev=>[...prev, {id:`x${Date.now()}${Math.random().toString(36).slice(2,7)}`, text:t, checked:false}]);
  }
  function toggleExtraItem(id) {
    setExtraItems(prev=>prev.map(it=>it.id===id?{...it,checked:!it.checked}:it));
  }
  function removeExtraItem(id) {
    setExtraItems(prev=>prev.filter(it=>it.id!==id));
  }

  function navToMeal(meal) {
    // Prefer the exact slot the meal was pulled from (attached when the
    // shopping list was built) — the same recipe can be scheduled in many
    // different weeks, so matching by id alone could land on the wrong one.
    if (meal._loc) {
      setWeekOff(absKeyToWeekOff(meal._loc.absKey, prefs.weekStart));
      setSelDay(meal._loc.dayIdx);
      setView("plan");
      return;
    }
    // Fallback for callers that don't have location info: find the first
    // matching meal in allPlans. Note offStr is an absolute week key (weeks
    // since a fixed 2020 epoch), NOT a live weekOff, so it has to be
    // converted — passing it to setWeekOff directly would jump the calendar
    // hundreds of weeks into the future.
    for (const [offStr, plan] of Object.entries(allPlans)) {
      for (let di=0; di<plan.length; di++) {
        for (const mt of MT) {
          if (plan[di][mt]?.id === meal.id) {
            setWeekOff(absKeyToWeekOff(parseInt(offStr,10), prefs.weekStart));
            setSelDay(di);
            setView("plan");
            return;
          }
        }
      }
    }
    setView("plan");
  }

  function toggleFav(id) { setFavorites(p=>({...p,[id]:!p[id]})); }
  function toggleDislike(id) {
    setDislikes(p=>({...p,[id]:!p[id]}));
    // If just disliked something currently on screen, it stays — user has to manually change it
  }
  // Converts a live weekOff (as used for on-screen navigation) into the
  // fixed "{absKey}|{dayIdx}|{mealType}" key used by eaten, lockedMeals,
  // mealStatus, and addedToList — the single point every such key is built
  // through, so the "live weekOff → fixed key" conversion only has to be
  // right in one place.
  function listKey(off,di,mt) { return `${weekAbsKey(off,prefs.weekStart)}|${di}|${mt}`; }
  function toggleList(off,di,mt) {
    const k=listKey(off,di,mt);
    setAddedToList(p=>({...p,[k]:!p[k]}));
  }

  function saveCustomMeal(meal) {
    const isNew = !customMeals.find(m=>m.id===meal.id);
    setCustomMeals(prev=>{
      const exists=prev.find(m=>m.id===meal.id);
      return exists?prev.map(m=>m.id===meal.id?meal:m):[...prev,meal];
    });
    // Auto-add ingredients to pantry when a brand-new custom meal is created
    if (isNew && meal.ings?.length) {
      const updates = {};
      meal.ings.forEach(ing=>{ if(ing.item) updates[ing.item.toLowerCase()]=true; });
      setOwned(prev=>({...prev,...updates}));
    }
  }
  function deleteCustomMeal(id) { setCustomMeals(prev=>prev.filter(m=>m.id!==id)); }

  function addWeekToList() {
    const updates = {};
    weekPlan.forEach((_,di) => {
      MT.forEach(mt => {
        const k = listKey(weekOff,di,mt);
        if (!mealStatus[k]) updates[k] = true; // skip "eating out" / leftover slots — nothing to buy
      });
    });
    setAddedToList(prev=>({...prev,...updates}));
  }

  function clearList() {
    setAddedToList({});
    setShopRemoved({});
    setShopQty({});
    setExtraItems([]);
  }

  function copyPreviousWeek() {
    const prevAbsKey = weekAbsKey(weekOff-1, prefs.weekStart);
    const curAbsKey = weekAbsKey(weekOff, prefs.weekStart);
    const prevPlan = allPlans[prevAbsKey] || buildWeek(prefs, `w${prevAbsKey}`, dislikes, owned, customMeals);
    setUndoSnapshot({prefs:dc(prefs), allPlans:dc(allPlans), weekOff, selDay, label:"Copied last week's plan"});
    setAllPlans(prev=>({...prev, [curAbsKey]: dc(prevPlan)}));
  }
  function repeatDayAllWeek(di) {
    const dayData = weekPlan[di];
    if (!dayData) return;
    setUndoSnapshot({prefs:dc(prefs), allPlans:dc(allPlans), weekOff, selDay, label:"Repeated one day across the week"});
    const curAbsKey = weekAbsKey(weekOff, prefs.weekStart);
    setAllPlans(prev=>{
      const cur = prev[curAbsKey] || weekPlan;
      return {...prev, [curAbsKey]: cur.map(()=>dc(dayData))};
    });
  }

  // Copy/paste a single day's meals — the clipboard holds a snapshot of one
  // day and can be pasted into any day, in any week. Locked meals in the
  // destination day are left untouched, the same way a rebuild respects locks.
  function copyDay(di) {
    const dayData = weekPlan[di];
    if (!dayData) return;
    setDayClipboard({data: dc(dayData), label: dayLabels[di]});
  }
  function pasteDay(di) {
    if (!dayClipboard) return;
    setUndoSnapshot({prefs:dc(prefs), allPlans:dc(allPlans), weekOff, selDay,
      label:`Pasted ${dayClipboard.label}'s meals into ${dayLabels[di]}`});
    const curAbsKey = weekAbsKey(weekOff, prefs.weekStart);
    setAllPlans(prev=>{
      const cur = prev[curAbsKey] || weekPlan;
      const pasted = {...dc(dayClipboard.data)};
      MT.forEach(mt=>{
        const k = listKey(weekOff, di, mt);
        if (lockedMeals[k] && cur[di] && cur[di][mt]) pasted[mt] = cur[di][mt];
      });
      return {...prev, [curAbsKey]: cur.map((day,i)=> i===di ? pasted : day)};
    });
  }

  function isPastOrToday(di) { return sameDay(weekDates[di],today)||weekDates[di]<today; }
  function toggleEaten(di,type) { const k=listKey(weekOff,di,type); setEaten(p=>({...p,[k]:!p[k]})); }

  function toggleLock(di,type) {
    const k=listKey(weekOff,di,type);
    setLockedMeals(p=>{ const u={...p}; if(u[k]) delete u[k]; else u[k]=true; return u; });
  }
  function isDayLocked(di) {
    return MT.every(mt=>lockedMeals[listKey(weekOff,di,mt)]);
  }
  function toggleLockDay(di) {
    const allLocked = isDayLocked(di);
    setLockedMeals(p=>{
      const u = {...p};
      MT.forEach(mt=>{
        const k = listKey(weekOff,di,mt);
        if (allLocked) delete u[k]; else u[k]=true;
      });
      return u;
    });
  }
  // "Out of town" is a status on all three meals, so cost and shopping skip them automatically
  const isDayAway = di => MT.every(mt=>mealStatus[listKey(weekOff,di,mt)]?.status==="away");
  const weekAway = DAYS.every((_,di)=>isDayAway(di));
  function setAway(wholeWeek, on) {
    setMealStatus(p=>{
      const u={...p};
      (wholeWeek?DAYS.map((_,i)=>i):[selDay]).forEach(di=>MT.forEach(mt=>{
        const k=listKey(weekOff,di,mt);
        if(on) u[k]={status:"away"}; else if(u[k]?.status==="away") delete u[k];
      }));
      return u;
    });
    setSwapFirst(null);
  }
  function isWeekLocked() {
    return DAYS.every((_,di)=>MT.every(mt=>lockedMeals[listKey(weekOff,di,mt)]));
  }
  function toggleLockWeek() {
    const allLocked = isWeekLocked();
    setLockedMeals(p=>{
      const u = {...p};
      DAYS.forEach((_,di)=>{
        MT.forEach(mt=>{
          const k = listKey(weekOff,di,mt);
          if (allLocked) delete u[k]; else u[k]=true;
        });
      });
      return u;
    });
  }
  function setSlotStatus(di,type,status,note="") {
    const k=listKey(weekOff,di,type);
    setMealStatus(p=>{
      if (!status) { if(!(k in p)) return p; const u={...p}; delete u[k]; return u; }
      return {...p,[k]:{status,note}};
    });
  }
  function setSlotNote(di,type,note) {
    const k=listKey(weekOff,di,type);
    setMealStatus(p=>p[k]?{...p,[k]:{...p[k],note}}:p);
  }
  function saveMealNote(recipeId,text) {
    setMealNotes(p=>{
      if (!text.trim()) { if(!(recipeId in p)) return p; const u={...p}; delete u[recipeId]; return u; }
      return {...p,[recipeId]:text};
    });
  }

  function navWeek(off,dayI) { setWeekOff(off); setSelDay(dayI); setView("plan"); }

  function goDay(delta) {
    setSlideDir(delta>0?"right":"left");
    if (delta>0) {
      if (selDay===6) { setWeekOff(w=>w+1); setSelDay(0); }
      else setSelDay(d=>d+1);
    } else {
      if (selDay===0) { setWeekOff(w=>w-1); setSelDay(6); }
      else setSelDay(d=>d-1);
    }
  }

  function onTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }
  function onTouchEnd(e) {
    if (touchStartX.current===null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = Math.abs(e.changedTouches[0].clientY - touchStartY.current);
    touchStartX.current = null;
    if (Math.abs(dx) < 50 || dy > 80) return;
    goDay(dx < 0 ? 1 : -1);
  }

  const curDay = weekPlan[selDay];
  const wLabel = `${fmt(weekDates[0])} – ${fmt(weekDates[6])}`;
  const NAV_ITEMS = [
    {v:"plan",   icon:<Icon n="calendar"/>, label:"Plan"},
    {v:"shopping",icon:<Icon n="cart"/>,label:"Shop"},
    {v:"calendar",icon:<Icon n="calendar"/>,label:"Calendar"},
    {v:"pantry", icon:<Icon n="basket"/>, label:"Pantry"},
    {v:"favs",   icon:<Icon n="star"/>, label:"Recipes"},
    {v:"insights",icon:<Icon n="chart"/>,label:"Insights"},
  ];
  const PAGE_TITLE = {plan:"Meal Plan",shopping:"Shopping List",calendar:"Calendar",settings:"Settings", pantry:"My Pantry",favs:"Recipes",insights:"Insights"};

  // Shared view content (used by both mobile and desktop)
  const viewContent = (
    <>
      {view==="shopping" && <ShoppingList meals={shoppingMeals} owned={owned} onClearList={clearList} checked={shopChecked} setChecked={setShopChecked} hideOwned={shopHideOwned} setHideOwned={setShopHideOwned} removedMap={shopRemoved} qtyMap={shopQty} onRemoveItem={removeShopItem} onRestoreItem={restoreShopItem} onQtyUp={shopQtyUp} onQtyDown={shopQtyDown} extraItems={extraItems} onAddExtra={addExtraItem} onToggleExtra={toggleExtraItem} onRemoveExtra={removeExtraItem} onOpenSource={setShopSourcePopup} onOpenAddPantry={setShopAddPantryItems} onRemoveFromPantry={item=>toggleOwned(item,false)}/>}
      {view==="calendar" && <CalendarView allPlans={allPlans} mealStatus={mealStatus} eatenMeals={eaten} currentWeekOff={weekOff} weekStart={prefs.weekStart} onNav={navWeek}/>}
      {view==="pantry" && <PantryView merger={<MergeIngredients names={ingredientBankList.map(i=>i.item)} merges={prefs.merges||{}} onMerge={mergeIngredients} onUnmerge={unmergeIngredient}/>} owned={owned} onToggle={toggleOwned} onSetAll={setAllOwned} ownedQty={ownedQty} onQtyChange={changeOwnedQty} bank={ingredientBankList} onAddToShoppingList={addExtraItem} showLowStock={prefs.showLowStock}/>}
      
      {view==="insights" && <InsightsView top={<TastePanel model={taste()} excluded={[...R,...customMeals].filter(r=>prefs.tasteExclude?.[r.id])} onToggle={toggleExclude}/>} allPlans={allPlans} prefs={prefs} dislikes={dislikes} owned={owned} customMeals={customMeals} mealStatus={mealStatus} eaten={eaten} weekOff={0} weekStart={prefs.weekStart}/>}
      {view==="settings" && <>
        <Settings prefs={prefs} setPrefs={setPrefs} pages={NAV_ITEMS} opts={{DIETARY,CUISINES,BUDGETS,EFFORTS,DAYS:DOW_FULL}} onSave={c=>saveSettingsOnly({...prefs,...c})} onSignOut={()=>supabase.auth.signOut()}
          accountNotifications={<DailyMealNotificationsSettings prefs={prefs} userId={session?.user?.id} onSave={c=>saveSettingsOnly({...prefs,...c})}/>}/>
      </>}
      {view==="favs" && <FavoritesView favorites={favorites} dislikes={dislikes} owned={owned}
        customMeals={customMeals} ingOverrides={ingOverrides}
        onToggleFav={toggleFav} onToggleDislike={toggleDislike}
        onViewRecipe={r=>setRecModal({meal:r,type:r.type})}
        onCreateCustom={()=>{setEditingCustom(null);setShowCustomForm(true);}}
        onEditCustom={r=>{setEditingCustom(r);setShowCustomForm(true);}}
        onDeleteCustom={deleteCustomMeal}/>}
      {view==="favs" && <div className="recipes"><RecipeBrowser meals={[...customMeals,...R]} favorites={favorites} onFav={toggleFav} onView={r=>setRecModal({meal:r,type:r.type})}/></div>}
      {view==="plan" && (
        <div className="fade-up">
          <div className="toolbar">
            <div className="weeknav"><button onClick={()=>setWeekOff(w=>w-1)} aria-label="Previous week"><Icon n="left"/></button>
            <b>{fmt(weekDates[0])} – {fmt(weekDates[6])}</b><small>${weekTotal.toFixed(2)} this week</small>
            <button onClick={()=>setWeekOff(w=>w+1)} aria-label="Next week"><Icon n="right"/></button></div>
            {weekOff!==0 && <button onClick={()=>{setWeekOff(0);setSelDay(tIdx);}}>Today</button>}
            <span className="grow"/>
            <div className="wa"><WeekActionsMenu onCopyPrevious={copyPreviousWeek} onRepeatDay={()=>repeatDayAllWeek(selDay)} selDayLabel={dayLabels[selDay]}
              onCopyDay={()=>copyDay(selDay)} onPasteDay={()=>pasteDay(selDay)} canPaste={!!dayClipboard} pasteLabel={dayClipboard?.label}
              onToggleLockDay={()=>toggleLockDay(selDay)} dayLocked={isDayLocked(selDay)} onToggleLockWeek={toggleLockWeek} weekLocked={isWeekLocked()} dayAway={isDayAway(selDay)} weekAway={weekAway} onAway={setAway}/></div>
            <button onClick={addWeekToList}><Icon n="cart"/> Add week to list</button>
            {weekOff===0 && <button onClick={planNext}>Plan next week</button>}
            <ConfirmBtn className="primary" onConfirm={()=>rebuildWeek(prefs)}>Build my week</ConfirmBtn>
          </div>
          {swapFirst && <div className="banner">Pick another meal to trade places with. <button onClick={()=>setSwapFirst(null)}>Cancel</button></div>}
          <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:10}}>
            <div>
              <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:26,fontWeight:800,color:"var(--text-primary)",lineHeight:1,
                display:"flex",alignItems:"baseline",gap:10}}>
                {dayLabels[selDay]}
                <span style={{fontSize:15,fontWeight:700,color:"var(--text-muted)"}}>{fmt(weekDates[selDay])}</span>
              </h2>
              <p style={{fontSize:13.5,color:"var(--text-secondary)",marginTop:3}}>
                Day total <strong style={{color:"#D97706"}}>${dayCost(curDay,selDay).toFixed(2)}</strong>
              </p>
            </div>
            
          </div>
          {board(false)}
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(270px,1fr))",alignItems:"start",gap:14,marginBottom:14}}>
            {isDayAway(selDay) ? <div style={{gridColumn:"1/-1"}}><AwayPanel key={`${weekOff}-${selDay}`} week={weekAway} day={sameDay(weekDates[selDay],new Date())?"today":dayLabels[selDay]} onBack={()=>setAway(weekAway,false)}/></div> : (MT.map(mt=>(
              <MealCard key={mt} meal={applyIngOverrides(curDay[mt],ingOverrides)} type={mt} dayIdx={selDay} weekOff={weekOff}
                swapFirst={swapFirst} isEaten={!!eaten[listKey(weekOff,selDay,mt)]}
                canEat={isPastOrToday(selDay)}
                isFav={!!favorites[curDay[mt]?.id]}
                isDisliked={!!dislikes[curDay[mt]?.id]}
                isOnList={!!addedToList[listKey(weekOff,selDay,mt)]}
                onView={()=>setRecModal({meal:curDay[mt],type:mt})}
                onSwap={()=>handleSwap(selDay,mt)}
                onPick={()=>setPicker({dayIdx:selDay,type:mt,curId:curDay[mt]?.id})}
                onToggleEaten={()=>toggleEaten(selDay,mt)}
                onToggleFav={()=>toggleFav(curDay[mt]?.id)}
                isExcluded={!!prefs.tasteExclude?.[curDay[mt]?.id]} onExclude={()=>toggleExclude(curDay[mt].id)} onToggleDislike={()=>toggleDislike(curDay[mt]?.id)}
                onToggleList={()=>toggleList(weekOff,selDay,mt)}
                locked={!!lockedMeals[listKey(weekOff,selDay,mt)]}
                onToggleLock={()=>toggleLock(selDay,mt)}
                status={mealStatus[listKey(weekOff,selDay,mt)]?.status}
                statusNote={mealStatus[listKey(weekOff,selDay,mt)]?.note}
                onSetStatus={s=>setSlotStatus(selDay,mt,s)}
                onSetNote={n=>setSlotNote(selDay,mt,n)}/>
            )))}
          </div>
        </div>
      )}
    </>
  );

  // Shared modals
  const sharedModals = (
    <>
      <div className={`undo-toast${toast.on&&!swapFirst&&view!=="settings"?" show":""}`} role="status">
        <span>{toast.label}</span>
        <button onClick={undoLastChange}><Icon n="undo"/> Undo</button>
        <i key={toast.id} className="undo-bar" style={{"--undo":`${toast.secs}s`}} aria-hidden="true"/>
      </div>
      {recModal && <RecipeModal meal={recModal.meal} type={recModal.type} owned={owned}
        overrides={ingOverrides[recModal.meal.id]} bank={ingredientBankList}
        note={mealNotes[recModal.meal.id]} onSaveNote={text=>saveMealNote(recModal.meal.id,text)}
        onToggleHide={itemLower=>toggleHideIngredient(recModal.meal.id,itemLower)}
        onAddIngredient={ing=>addOverrideIngredient(recModal.meal.id,ing)}
        onRemoveAddedIngredient={idx=>removeOverrideIngredient(recModal.meal.id,idx)}
        onClose={()=>setRecModal(null)}/>}
      {picker && (
        <RecipePicker mealType={picker.type} prefs={prefs} currentId={picker.curId} dislikes={dislikes} customMeals={customMeals} ingOverrides={ingOverrides} favorites={favorites} ranks={pickRanks()}
          onSelect={r=>{
            setUndoSnapshot({prefs:dc(prefs), allPlans:dc(allPlans), weekOff, selDay, label:"Replaced a meal"});
            const curAbsKey = weekAbsKey(weekOff, prefs.weekStart);
            setAllPlans(prev=>{
              const u=dc(prev);
              if (!u[curAbsKey]) u[curAbsKey]=dc(getPlan(weekOff));
              u[curAbsKey][picker.dayIdx][picker.type]=r;
              return u;
            });
            // Remember the replacement so the planner can learn from it.
            if (picker.curId && picker.curId!==r.id) {
              const slot=`${curAbsKey}|${picker.dayIdx}|${picker.type}`;
              setPrefs(p=>{
                const log=p.swaps||[];
                const prior=log.find(x=>x.slot===slot&&x.to===picker.curId); // changed your mind again
                const from=prior?prior.from:picker.curId;
                const rest=log.filter(x=>x!==prior);
                return {...p,swaps:(from===r.id?rest:[...rest,{slot,from,to:r.id,t:Date.now()}]).slice(-500)};
              });
            }
            setPicker(null);
          }}
          onClose={()=>setPicker(null)}/>
      )}
      {isFirstTime && <PrefsPanel prefs={prefs} isFirstTime={true}
        onSave={p=>{rebuildWeek(p);}}
        onClose={()=>setIsFirstTime(false)}/>}
      {!isFirstTime && showPrefs && <PrefsPanel prefs={prefs} onSave={saveSettingsOnly} onRebuild={rebuildWeek} onClose={()=>setShowPrefs(false)}
        onSignOut={isMobile?()=>supabase.auth.signOut():undefined}/>}
      {showCustomForm && <CustomMealForm
        existing={editingCustom}
        bank={ingredientBankList}
        onSave={saveCustomMeal}
        onClose={()=>{setShowCustomForm(false);setEditingCustom(null);}}/>}

      {/* Shopping: ingredient source popup */}
      {shopSourcePopup && (
        <>
          <div className="fade-in" onClick={()=>setShopSourcePopup(null)}
            style={{position:"fixed",inset:0,background:"rgba(15,23,42,.5)",zIndex:900}}/>
          <div className="dlg dlg-src" role="dialog" style={{position:"fixed",top:"50%",left:"50%",transform:"translate(-50%,-50%)",
            zIndex:901,width:"min(420px,90vw)",maxHeight:"70vh",display:"flex",flexDirection:"column",
            background:"var(--surface)",borderRadius:12,boxShadow:"0 24px 64px rgba(0,0,0,.3)",overflow:"hidden",animation:"modalIn .2s ease both",willChange:"transform, opacity"}}>
            <div style={{padding:"16px 18px 12px",borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:16,fontWeight:800,color:"var(--text-primary)"}}>{shopSourcePopup.item}</h3>
                <div style={{fontSize:12.5,color:"var(--text-muted)",marginTop:2}}>Used in {shopSourcePopup.meals.length} meal{shopSourcePopup.meals.length!==1?"s":""} on your list</div>
              </div>
              <button className="abtn dlg-x" aria-label="Close" onClick={()=>setShopSourcePopup(null)}><Icon n="x"/></button>
            </div>
            <div style={{overflow:"auto",padding:"10px 6px 14px"}}>
              {shopSourcePopup.meals.map((meal,i)=>{
                // Use the slot type the meal is actually scheduled in, not the
                // recipe's own inherent type — the two can now differ (e.g. a
                // breakfast recipe picked for a dinner slot).
                const slotType = meal._loc?.type || meal.type;
                return (
                <div key={i} style={{padding:"10px 14px",borderRadius:7,margin:"0 6px 4px",background:"var(--surface-alt)",border:"1px solid var(--border)"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                    <span style={{display:"inline-block",padding:"1px 8px",borderRadius:20,background:MT_BG[slotType],color:MT_COLOR[slotType],fontSize:10,fontWeight:700}}>{slotType.toUpperCase()}</span>
                    <span style={{fontFamily:"'Manrope',sans-serif",fontWeight:700,fontSize:14,color:"var(--text-primary)"}}>{meal.name}</span>
                  </div>
                  <button onClick={()=>{navToMeal(meal);setShopSourcePopup(null);}}
                    style={{border:"1.5px solid var(--border-strong)",background:"var(--surface)",borderRadius:6,padding:"6px 12px",
                      fontSize:12,fontWeight:700,color:"var(--text-secondary)",cursor:"pointer",fontFamily:"'Manrope',sans-serif",
                      display:"flex",alignItems:"center",gap:5}}>
                    Go to this meal
                  </button>
                </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Shopping: Add to Pantry confirm */}
      {shopAddPantryItems && (
        <>
          <div className="fade-in" onClick={()=>setShopAddPantryItems(null)}
            style={{position:"fixed",inset:0,background:"rgba(15,23,42,.5)",zIndex:900}}/>
          <div className="dlg" role="dialog" style={{position:"fixed",top:"50%",left:"50%",transform:"translate(-50%,-50%)",
            zIndex:901,width:"min(380px,88vw)",background:"var(--surface)",borderRadius:12,
            boxShadow:"0 24px 64px rgba(0,0,0,.3)",padding:"22px 22px 18px",animation:"modalIn .2s ease both",willChange:"transform, opacity"}}>
            <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:17,fontWeight:800,color:"var(--text-primary)",marginBottom:8}}>Add to Pantry?</h3>
            <p style={{fontSize:13.5,color:"var(--text-secondary)",lineHeight:1.65,marginBottom:6}}>
              This will mark all <strong>{shopAddPantryItems.length} checked item{shopAddPantryItems.length!==1?"s":""}</strong> as owned in your pantry:
            </p>
            <div style={{maxHeight:160,overflow:"auto",background:"var(--surface-alt)",borderRadius:7,border:"1px solid var(--border)",padding:"8px 12px",marginBottom:16}}>
              {shopAddPantryItems.map((item,idx)=>{
                const q = shopQty[item.item.toLowerCase()]||1;
                return (
                  <div key={idx} style={{display:"flex",justifyContent:"space-between",fontSize:13,color:"var(--text-secondary)",padding:"3px 0",borderBottom:idx<shopAddPantryItems.length-1?"1px solid #E8EDE4":"none"}}>
                    <span>{item.item}</span>
                    {q>1 && <span style={{fontWeight:700,color:"var(--acc)"}}>×{q}</span>}
                  </div>
                );
              })}
            </div>
            <div style={{display:"flex",gap:8}}>
              <button className="abtn" onClick={()=>setShopAddPantryItems(null)} style={{flex:1,justifyContent:"center",padding:"10px 0"}}>Cancel</button>
              <button className="abtn pri" onClick={()=>{addToPantry(shopAddPantryItems.map(i=>({item:i.item,qty:shopQty[i.item.toLowerCase()]||1})));setShopAddPantryItems(null);}}
                style={{flex:2,justifyContent:"center",padding:"10px 0",fontSize:13.5}}>
                <Icon n="check"/> Add to Pantry
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );

  // ── MOBILE LAYOUT ──────────────────────────────────────────
  if (isMobile) {
    return (
      <div style={{fontFamily:"'Manrope',sans-serif",background:"var(--page-bg)",height:"100dvh",overflow:"hidden"}}>

        {/* Mobile Header */}
        <header className="m-header" style={{top: (stripCollapsed && view==="plan") ? -56 : 0}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div className="app-logo" style={{width:32,height:32,background:"var(--acc)",borderRadius:7,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}><Icon n="utensils"/></div>
            {view==="plan" ? (
              <div>
                <div style={{display:"flex",alignItems:"center",gap:5}}>
                  <span style={{fontFamily:"'Manrope',sans-serif",fontSize:15,fontWeight:800,color:"#fff",lineHeight:1.1}}>{dayLabels[selDay]}</span>
                  {sameDay(weekDates[selDay],today) && <span style={{fontSize:9,fontWeight:800,background:"var(--acc)",color:"#fff",padding:"1px 5px",borderRadius:3}}>TODAY</span>}
                </div>
                <div style={{display:"flex",alignItems:"center",gap:6,marginTop:1}}>
                  <span style={{fontSize:10,color:"rgba(255,255,255,.4)"}}>{fmt(weekDates[selDay])}</span>
                  <span className="m-cost">${weekTotal.toFixed(2)} week</span>
                  {!sameDay(weekDates[selDay],today) && (
                    <button className="m-today" onClick={()=>{setWeekOff(0);setSelDay(tIdx);}}>
                      <Icon n="undo"/> Today
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div style={{fontFamily:"'Manrope',sans-serif",fontSize:22,fontWeight:800,color:"#fff"}}>{PAGE_TITLE[view]}</div>
            )}
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            {view==="calendar" && (
              <button onClick={()=>setMDayPanel(true)} className="m-daylist"
                style={{border:"none",background:"rgba(255,255,255,.1)",color:"#fff",borderRadius:7,width:36,height:36,
                  display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,cursor:"pointer"}}>
                Days
              </button>
            )}
            <button className="m-insights" aria-label="Insights" onClick={()=>setView("insights")}><Icon n="chart"/></button>
          <button onClick={()=>setView("settings")}
              style={{border:"none",background:"rgba(255,255,255,.1)",color:"rgba(255,255,255,.75)",borderRadius:7,
                width:36,height:36,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,cursor:"pointer"}}>
              <Icon n="gear"/>
            </button>
          </div>
        </header>

        {/* Mobile Content */}
        <div className="m-content" ref={mContentRef}
          style={{top: (stripCollapsed && view==="plan") ? 0 : 56}}
          onTouchStart={view==="plan"?onTouchStart:undefined}
          onTouchEnd={view==="plan"?onTouchEnd:undefined}>

          {/* Plan view: custom mobile layout with day nav */}
          {view==="plan" ? (
            <div>
              {/* Day strip — sticky below fixed header */}
              <div className="m-day-strip">
                {/* Collapsible: arrows + MTWTFSS dots only */}
                <div className={`m-day-strip-sub${stripCollapsed?" hidden":" visible"}`}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:14}}>
                    <button className="m-day-arrow" aria-label="Previous day" onClick={()=>goDay(-1)}><Icon n="left"/></button>
                    <div style={{display:"flex",gap:5}}>
                      {dayLabelsShort.map((d,i)=>(
                        <button key={i} onClick={()=>{setSlideDir(i>selDay?"right":"left");setSelDay(i);}}
                          style={{width:28,height:28,borderRadius:"50%",border:"none",cursor:"pointer",
                            background:i===selDay?"var(--acc)":"var(--tint)",
                            color:i===selDay?"var(--on)":"var(--mut)",
                            fontSize:9,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",
                            transition:"all .12s",fontFamily:"'Manrope',sans-serif"}}>
                          {d.slice(0,1)}
                        </button>
                      ))}
                    </div>
                    <button className="m-day-arrow" aria-label="Next day" onClick={()=>goDay(1)}><Icon n="right"/></button>
                  </div>
                </div>
              </div>

              {/* Day cost + meals */}
              <div className="m-page" style={{paddingTop:14}}>
                <div key={`${weekOff}-${selDay}`} className={slideDir==="right"?"slide-right":"slide-left"}
                  style={{display:"flex",flexDirection:"column",gap:12}}>
                  {isDayAway(selDay) ? <div style={{gridColumn:"1/-1"}}><AwayPanel key={`${weekOff}-${selDay}`} week={weekAway} day={sameDay(weekDates[selDay],new Date())?"today":dayLabels[selDay]} onBack={()=>setAway(weekAway,false)}/></div> : (MT.map(mt=>(
                    <MealCard key={mt} meal={applyIngOverrides(curDay[mt],ingOverrides)} type={mt} dayIdx={selDay} weekOff={weekOff}
                      swapFirst={swapFirst} isEaten={!!eaten[listKey(weekOff,selDay,mt)]}
                      canEat={isPastOrToday(selDay)}
                      isFav={!!favorites[curDay[mt]?.id]}
                      isDisliked={!!dislikes[curDay[mt]?.id]}
                      isOnList={!!addedToList[listKey(weekOff,selDay,mt)]}
                      onView={()=>setRecModal({meal:curDay[mt],type:mt})}
                      onSwap={()=>handleSwap(selDay,mt)}
                      onPick={()=>setPicker({dayIdx:selDay,type:mt,curId:curDay[mt]?.id})}
                      onToggleEaten={()=>toggleEaten(selDay,mt)}
                      onToggleFav={()=>toggleFav(curDay[mt]?.id)}
                      isExcluded={!!prefs.tasteExclude?.[curDay[mt]?.id]} onExclude={()=>toggleExclude(curDay[mt].id)} onToggleDislike={()=>toggleDislike(curDay[mt]?.id)}
                      onToggleList={()=>toggleList(weekOff,selDay,mt)}
                      locked={!!lockedMeals[listKey(weekOff,selDay,mt)]}
                      onToggleLock={()=>toggleLock(selDay,mt)}
                      status={mealStatus[listKey(weekOff,selDay,mt)]?.status}
                      statusNote={mealStatus[listKey(weekOff,selDay,mt)]?.note}
                      onSetStatus={s=>setSlotStatus(selDay,mt,s)}
                      onSetNote={n=>setSlotNote(selDay,mt,n)}/>
                  )))}
                </div>
                <div className="plan-foot">
                <div className="week-tools"><ConfirmBtn className="primary" onConfirm={()=>rebuildWeek(prefs)}>Build my week</ConfirmBtn><button className="abtn" onClick={planNext}>Plan next week</button></div>
                {!weekAway&&<>
                <button className="abtn shop-on" onClick={addWeekToList}
                  style={{width:"100%",minHeight:48,justifyContent:"center",fontSize:13,fontWeight:700}}>
                  <Icon n="cart"/> Add Whole Week to List
                </button>
                <div className="week-fold" ref={weekFold}>
                  <button className="week-sum" aria-expanded={weekOpen} onClick={()=>{
                    setWeekOpen(!weekOpen);
                    if(!weekOpen) setTimeout(()=>weekFold.current?.scrollIntoView({behavior:"smooth",block:"start"}),340);
                  }}><i aria-hidden="true">▶</i> Whole week · day ${dayCost(curDay,selDay).toFixed(2)}, week ${weekTotal.toFixed(2)}</button>
                  <Collapse open={weekOpen}>{board(true)}</Collapse>
                </div>
                </>}
                </div>
              </div>
            </div>
          ) : (
            <div className="m-page">
              {view==="shopping" && <ShoppingList meals={shoppingMeals} owned={owned} onClearList={clearList} checked={shopChecked} setChecked={setShopChecked} hideOwned={shopHideOwned} setHideOwned={setShopHideOwned} removedMap={shopRemoved} qtyMap={shopQty} onRemoveItem={removeShopItem} onRestoreItem={restoreShopItem} onQtyUp={shopQtyUp} onQtyDown={shopQtyDown} extraItems={extraItems} onAddExtra={addExtraItem} onToggleExtra={toggleExtraItem} onRemoveExtra={removeExtraItem} onOpenSource={setShopSourcePopup} onOpenAddPantry={setShopAddPantryItems} onRemoveFromPantry={item=>toggleOwned(item,false)}/>}
              {view==="calendar" && <CalendarView allPlans={allPlans} mealStatus={mealStatus} eatenMeals={eaten} currentWeekOff={weekOff} weekStart={prefs.weekStart} onNav={(off,dayI)=>{navWeek(off,dayI);setMDayPanel(false);}}/>}
              {view==="pantry" && <PantryView merger={<MergeIngredients names={ingredientBankList.map(i=>i.item)} merges={prefs.merges||{}} onMerge={mergeIngredients} onUnmerge={unmergeIngredient}/>} owned={owned} onToggle={toggleOwned} onSetAll={setAllOwned} ownedQty={ownedQty} onQtyChange={changeOwnedQty} bank={ingredientBankList} onAddToShoppingList={addExtraItem} showLowStock={prefs.showLowStock}/>}
              
      {view==="insights" && <InsightsView top={<TastePanel model={taste()} excluded={[...R,...customMeals].filter(r=>prefs.tasteExclude?.[r.id])} onToggle={toggleExclude}/>} allPlans={allPlans} prefs={prefs} dislikes={dislikes} owned={owned} customMeals={customMeals} mealStatus={mealStatus} eaten={eaten} weekOff={0} weekStart={prefs.weekStart}/>}
      {view==="settings" && <>
        <Settings prefs={prefs} setPrefs={setPrefs} pages={NAV_ITEMS} opts={{DIETARY,CUISINES,BUDGETS,EFFORTS,DAYS:DOW_FULL}} onSave={c=>saveSettingsOnly({...prefs,...c})} onSignOut={()=>supabase.auth.signOut()}
          accountNotifications={<DailyMealNotificationsSettings prefs={prefs} userId={session?.user?.id} onSave={c=>saveSettingsOnly({...prefs,...c})}/>}/>
      </>}
              {view==="favs" && <FavoritesView favorites={favorites} dislikes={dislikes} owned={owned}
                customMeals={customMeals} ingOverrides={ingOverrides}
                onToggleFav={toggleFav} onToggleDislike={toggleDislike}
                onViewRecipe={r=>setRecModal({meal:r,type:r.type})}
                onCreateCustom={()=>{setEditingCustom(null);setShowCustomForm(true);}}
                onEditCustom={r=>{setEditingCustom(r);setShowCustomForm(true);}}
                onDeleteCustom={deleteCustomMeal}/>}
      {view==="favs" && <div className="recipes"><RecipeBrowser meals={[...customMeals,...R]} favorites={favorites} onFav={toggleFav} onView={r=>setRecModal({meal:r,type:r.type})}/></div>}
            </div>
          )}
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="m-bottom-nav" style={{"--i":{shopping:0,calendar:1,plan:2,pantry:3,favs:4}[view]??2,"--o":["shopping","calendar","plan","pantry","favs"].includes(view)?1:0}}>
          {/* Shopping */}
          <button className={`m-tab${view==="shopping"?" active":""}`} onClick={()=>setView("shopping")}>
            <span className="m-tab-icon"><Icon n="cart"/></span>
            <span className="m-tab-label">Shop</span>
          </button>
          {/* Calendar */}
          <button className={`m-tab${view==="calendar"?" active":""}`} onClick={()=>setView("calendar")}>
            <span className="m-tab-icon"><Icon n="calendar"/></span>
            <span className="m-tab-label">Calendar</span>
          </button>
          {/* Plan — center raised circle */}
          <button className="m-tab-plan" onClick={()=>setView("plan")}>
            <div className={`m-tab-plan-circle${view==="plan"?" active":""}`}>
              <span className="m-tab-plan-emoji"><Icon n="utensils"/></span>
              <span className={`m-tab-plan-label${view==="plan"?" active":""}`}>Plan</span>
            </div>
          </button>
          {/* Pantry */}
          <button className={`m-tab${view==="pantry"?" active":""}`} onClick={()=>setView("pantry")}>
            <span className="m-tab-icon"><Icon n="basket"/></span>
            <span className="m-tab-label">Pantry</span>
          </button>
          {/* Favs */}
          <button className={`m-tab${view==="favs"?" active":""}`} onClick={()=>setView("favs")}>
            <span className="m-tab-icon"><Icon n="star"/></span>
            <span className="m-tab-label">Recipes</span>
          </button>
        </nav>

        {/* Swap mode banner */}
        {swapFirst && (
          <div className="m-swap-banner">
            <div>
              <div style={{fontSize:12,fontWeight:700,color:"#FCD34D"}}>SWAP MODE</div>
              <div style={{fontSize:11.5,color:"rgba(255,255,255,.55)"}}>Tap another meal to swap.</div>
            </div>
            <button onClick={()=>setSwapFirst(null)}
              style={{border:"1px solid rgba(234,179,8,.4)",background:"transparent",color:"#FCD34D",
                borderRadius:6,padding:"6px 12px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Manrope',sans-serif"}}>
              <Icon n="x"/> Cancel
            </button>
          </div>
        )}

        {/* Slide-out panel: Day/Week list (Calendar page) */}
        <div className={`slide-overlay${mDayPanel?" open":""}`} onClick={()=>setMDayPanel(false)}/>
        <div className={`slide-panel left${mDayPanel?" open":""}`}>
          <div style={{padding:"16px 14px 10px",borderBottom:"1px solid var(--acc-panel-border)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{fontFamily:"'Manrope',sans-serif",fontWeight:800,color:"#fff",fontSize:16}}>Weeks &amp; Days</div>
            <button onClick={()=>setMDayPanel(false)}
              style={{border:"none",background:"rgba(255,255,255,.08)",color:"rgba(255,255,255,.6)",
                borderRadius:6,width:30,height:30,fontSize:18,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
          </div>
          {/* Week switcher */}
          <div className="wk-top">
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <button onClick={()=>setWeekOff(w=>w-1)}
                style={{border:"none",background:"transparent",color:"rgba(255,255,255,.5)",fontSize:18,cursor:"pointer",padding:"4px 8px",borderRadius:5}}>←</button>
              <div style={{textAlign:"center"}}>
                <div style={{fontSize:9.5,fontWeight:700,letterSpacing:".06em",color:"rgba(255,255,255,.28)"}}>WEEK OF</div>
                <div style={{fontSize:12,fontWeight:600,color:"rgba(255,255,255,.7)",marginTop:1}}>{fmt(weekDates[0])} – {fmt(weekDates[6])}</div>
              </div>
              <button onClick={()=>setWeekOff(w=>w+1)}
                style={{border:"none",background:"transparent",color:"rgba(255,255,255,.5)",fontSize:18,cursor:"pointer",padding:"4px 8px",borderRadius:5}}>→</button>
            </div>
            {weekOff!==0&&<button className="panel-btn" onClick={()=>{setWeekOff(0);setSelDay(tIdx);}}>
              <Icon n="undo"/> Jump to Today
            </button>}
            <WeekActionsMenu onCopyPrevious={copyPreviousWeek} onRepeatDay={()=>repeatDayAllWeek(selDay)} selDayLabel={dayLabels[selDay]}
              onCopyDay={()=>copyDay(selDay)} onPasteDay={()=>pasteDay(selDay)} canPaste={!!dayClipboard} pasteLabel={dayClipboard?.label}
              onToggleLockDay={()=>toggleLockDay(selDay)} dayLocked={isDayLocked(selDay)}
              onToggleLockWeek={toggleLockWeek} weekLocked={isWeekLocked()} dayAway={isDayAway(selDay)} weekAway={weekAway} onAway={setAway}/>
          </div>
          {/* Day list */}
          <div style={{flex:1,overflow:"auto",padding:"6px 8px"}}>
            {dayLabelsShort.map((d,i)=>{
              const date=weekDates[i], isToday=sameDay(date,today);
              const cost=dayCost(weekPlan[i],i);
              const eatN=MT.filter(mt=>eaten[listKey(weekOff,i,mt)]).length;
              return(
                <button key={i} className={`day-btn${selDay===i&&view==="plan"?" active":""}`}
                  onClick={()=>{setSelDay(i);setView("plan");setMDayPanel(false);}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <span>{d}</span>
                    {isToday&&<span style={{fontSize:9,fontWeight:800,background:"var(--acc)",color:"#fff",padding:"1px 5px",borderRadius:3}}>TODAY</span>}
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:5}}>
                    {eatN>0&&<div style={{display:"flex",gap:2}}>{Array.from({length:eatN},(_,j)=><div key={j} style={{width:4,height:4,borderRadius:"50%",background:"var(--acc)"}}/>)}</div>}
                    <span style={{fontSize:11.5,fontWeight:700,color:"#F2C766"}}>${cost.toFixed(2)}</span>
                  </div>
                </button>
              );
            })}
          </div>
          <div style={{padding:"8px 10px 12px",borderTop:"1px solid var(--acc-panel-border)"}}>
            <button onClick={()=>{addWeekToList();setMDayPanel(false);}}
              className="panel-btn">
              <Icon n="cart"/> Add Week to List
            </button>
            <button onClick={()=>{setView("insights");setMDayPanel(false);}}
              className="panel-btn">
              <Icon n="chart"/> Spending &amp; History
            </button>
          </div>
        </div>

        {sharedModals}
      </div>
    );
  }

  // ── DESKTOP LAYOUT ──────────────────────────────────────────
  return (
    <div className="shell" style={{display:"flex",flexDirection:"column",height:"100vh",background:"var(--page-bg)",overflow:"hidden"}}>
      {/* HEADER */}
      <div style={{display:"flex",flex:1,overflow:"hidden"}}>
        <nav className="rail">
          <div className="logo"><span className="app-logo"><Icon n="utensils"/></span> Campus Eats</div>
          {NAV_ITEMS.filter(n=>!prefs.ui?.hidden?.includes(n.v)).map(({v,icon,label})=>(<button key={v} className={view===v?"on":""} onClick={()=>setView(v)}>{icon} {label}</button>))}
          <span className="grow"/>
          <button className={view==="settings"?"on":""} onClick={()=>setView("settings")}><Icon n="gear"/> Settings</button>
          <button onClick={()=>supabase.auth.signOut()}><Icon n="undo"/> Sign out</button>
        </nav>

        {/* MAIN */}
        <main style={{flex:1,overflow:"auto",padding:"22px 22px 30px"}}>
          {viewContent}
        </main>
      </div>

      {sharedModals}
    </div>
  );
}