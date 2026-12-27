export default function WeekBoard({ plan, labels, dates, selDay, onDay, status, ate }) {
  const today = new Date().toDateString();
  return (
    <div className="board">
      {plan.map((day, di) => (
        <button key={di} onClick={e => onDay(di, e)} aria-pressed={di === selDay}
          className={dates[di].toDateString() === today ? 'today' : ''}>
          <b>{labels[di]} {dates[di].getDate()}</b>
          {['Breakfast', 'Lunch', 'Dinner'].map(mt => (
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
