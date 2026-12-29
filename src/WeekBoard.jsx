export function AwayIcon() {
  return <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M8 7v13M16 7v13"/></svg>;
}

export default function WeekBoard({ plan, labels, dates, selDay, onDay, status, ate }) {
  const today = new Date().toDateString();
  return (
    <div className="board">
      {plan.map((day, di) => (
        <button key={di} onClick={e => onDay(di, e)} aria-pressed={di === selDay}
          className={dates[di].toDateString() === today ? 'today' : ''}>
          <b>{labels[di]} {dates[di].getDate()}</b>
          {['Breakfast', 'Lunch', 'Dinner'].every(mt => status(di, mt) === 'away')
            ? <span className="board-away"><AwayIcon /> Out of town</span>
            : ['Breakfast', 'Lunch', 'Dinner'].map(mt => (
            <span key={mt} className={mt}>
              {ate(di, mt) && '✓ '}
              {status(di, mt) === 'skip' ? 'Eating out' : status(di, mt) === 'leftover' ? 'Leftovers' : day[mt]?.name || 'Empty'}
            </span>
          ))}
        </button>
      ))}
    </div>
  );
}
