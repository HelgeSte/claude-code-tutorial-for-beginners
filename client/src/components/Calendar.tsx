import { useEffect, useState, useCallback } from 'react';
import { getCalendar, markDone, unmarkDone } from '../api';
import type { CalendarInstance, TeamMember, Chore } from '../api';
import DayCell from './DayCell';
import ChoreModal from './ChoreModal';
import './Calendar.css';

interface Props {
  members: TeamMember[];
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getDaysInGrid(year: number, month: number): Date[] {
  // month is 0-based
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const days: Date[] = [];

  // Pad start
  for (let i = 0; i < firstDay.getDay(); i++) {
    days.push(new Date(year, month, 1 - (firstDay.getDay() - i)));
  }
  // Current month days
  for (let d = 1; d <= lastDay.getDate(); d++) {
    days.push(new Date(year, month, d));
  }
  // Pad end to complete grid (multiple of 7)
  while (days.length % 7 !== 0) {
    days.push(new Date(year, month + 1, days.length - lastDay.getDate() - firstDay.getDay() + 1));
  }
  return days;
}

export default function Calendar({ members }: Props) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-based
  const [instances, setInstances] = useState<CalendarInstance[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal state
  const [addModal, setAddModal] = useState<{ defaultDate?: string } | null>(null);
  const [editChore, setEditChore] = useState<Chore | null>(null);

  const todayStr = today.toISOString().slice(0, 10);

  const fetchCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getCalendar(year, month + 1); // API is 1-based
      setInstances(data);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { fetchCalendar(); }, [fetchCalendar]);

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
  }
  function goToday() {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
  }

  async function handleToggle(instance: CalendarInstance, memberId: number | null) {
    if (instance.completed) {
      await unmarkDone(instance.chore_id, instance.due_date);
    } else {
      await markDone(instance.chore_id, instance.due_date, memberId);
    }
    fetchCalendar();
  }

  function handleEditInstance(instance: CalendarInstance) {
    // Build a minimal Chore object to pass to ChoreModal
    setEditChore({
      id: instance.chore_id,
      title: instance.title,
      color: instance.color,
      assigned_to: instance.assigned_to,
      recurrence: 'once', // will be overwritten by fresh fetch; good enough for UX
      recurrence_interval: null,
      start_date: instance.due_date,
      end_date: null,
    });
  }

  const days = getDaysInGrid(year, month);

  // Group instances by date
  const byDate = new Map<string, CalendarInstance[]>();
  for (const inst of instances) {
    const arr = byDate.get(inst.due_date) ?? [];
    arr.push(inst);
    byDate.set(inst.due_date, arr);
  }

  function localDateStr(d: Date) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  return (
    <div className="calendar">
      <div className="cal-toolbar">
        <button className="nav-btn" onClick={prevMonth}>‹</button>
        <h2 className="cal-title">{MONTHS[month]} {year}</h2>
        <button className="nav-btn" onClick={nextMonth}>›</button>
        <button className="today-btn" onClick={goToday}>Today</button>
        {loading && <span className="loading-dot" />}
      </div>

      <div className="cal-grid">
        {DAYS.map(d => (
          <div key={d} className="day-header">{d}</div>
        ))}
        {days.map(d => {
          const ds = localDateStr(d);
          return (
            <DayCell
              key={ds}
              date={d}
              instances={byDate.get(ds) ?? []}
              isCurrentMonth={d.getMonth() === month}
              isToday={ds === todayStr}
              members={members}
              onToggle={handleToggle}
              onEdit={handleEditInstance}
              onAddChore={date => setAddModal({ defaultDate: date })}
            />
          );
        })}
      </div>

      {addModal !== null && (
        <ChoreModal
          members={members}
          defaultDate={addModal.defaultDate}
          onClose={() => setAddModal(null)}
          onSaved={() => { setAddModal(null); fetchCalendar(); }}
        />
      )}

      {editChore !== null && (
        <ChoreModal
          chore={editChore}
          members={members}
          onClose={() => setEditChore(null)}
          onSaved={() => { setEditChore(null); fetchCalendar(); }}
        />
      )}
    </div>
  );
}
