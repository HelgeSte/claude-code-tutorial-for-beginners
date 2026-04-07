import { useEffect, useState, useCallback } from 'react';
import { getCalendar, markDone, unmarkDone } from '../api';
import type { CalendarInstance, TeamMember, Chore } from '../api';
import DayCell from './DayCell';
import WeekGrid from './WeekGrid';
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

function getWeekDays(start: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

function startOfWeek(d: Date): Date {
  const result = new Date(d);
  result.setDate(d.getDate() - d.getDay());
  result.setHours(0, 0, 0, 0);
  return result;
}

function weekTitle(start: Date): string {
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const sm = MONTHS[start.getMonth()].slice(0, 3);
  const em = MONTHS[end.getMonth()].slice(0, 3);
  if (start.getMonth() === end.getMonth()) {
    return `${sm} ${start.getDate()}–${end.getDate()}, ${end.getFullYear()}`;
  }
  return `${sm} ${start.getDate()} – ${em} ${end.getDate()}, ${end.getFullYear()}`;
}

export default function Calendar({ members }: Props) {
  const today = new Date();
  const [view, setView] = useState<'month' | 'week'>('month');
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-based
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(today));
  const [instances, setInstances] = useState<CalendarInstance[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal state
  const [addModal, setAddModal] = useState<{ defaultDate?: string; defaultTime?: string } | null>(null);
  const [editChore, setEditChore] = useState<Chore | null>(null);

  const todayStr = today.toISOString().slice(0, 10);

  const fetchCalendar = useCallback(async () => {
    setLoading(true);
    try {
      if (view === 'month') {
        const data = await getCalendar(year, month + 1);
        setInstances(data);
      } else {
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        const sy = weekStart.getFullYear(), sm = weekStart.getMonth() + 1;
        const ey = weekEnd.getFullYear(), em = weekEnd.getMonth() + 1;
        if (sy === ey && sm === em) {
          const data = await getCalendar(sy, sm);
          setInstances(data);
        } else {
          const [d1, d2] = await Promise.all([getCalendar(sy, sm), getCalendar(ey, em)]);
          setInstances([...d1, ...d2]);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [view, year, month, weekStart]);

  useEffect(() => { fetchCalendar(); }, [fetchCalendar]);

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
  }
  function prevWeek() {
    setWeekStart(ws => { const d = new Date(ws); d.setDate(d.getDate() - 7); return d; });
  }
  function nextWeek() {
    setWeekStart(ws => { const d = new Date(ws); d.setDate(d.getDate() + 7); return d; });
  }
  function goToday() {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
    setWeekStart(startOfWeek(today));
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
    setEditChore({
      id: instance.chore_id,
      title: instance.title,
      color: instance.color,
      assigned_to: instance.assigned_to,
      recurrence: 'once',
      recurrence_interval: null,
      start_date: instance.due_date,
      end_date: null,
      time: instance.time,
    });
  }

  const days = view === 'month' ? getDaysInGrid(year, month) : getWeekDays(weekStart);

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

  const title = view === 'month' ? `${MONTHS[month]} ${year}` : weekTitle(weekStart);

  return (
    <div className="calendar">
      <div className="cal-toolbar">
        <button className="nav-btn" onClick={view === 'month' ? prevMonth : prevWeek}>‹</button>
        <h2 className="cal-title">{title}</h2>
        <button className="nav-btn" onClick={view === 'month' ? nextMonth : nextWeek}>›</button>
        <button className="today-btn" onClick={goToday}>Today</button>
        {loading && <span className="loading-dot" />}
        <div className="view-toggle">
          <button
            className={`view-btn${view === 'month' ? ' active' : ''}`}
            onClick={() => setView('month')}
          >Month</button>
          <button
            className={`view-btn${view === 'week' ? ' active' : ''}`}
            onClick={() => setView('week')}
          >Week</button>
        </div>
      </div>

      {view === 'month' ? (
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
      ) : (
        <WeekGrid
          days={days}
          byDate={byDate}
          todayStr={todayStr}
          members={members}
          onToggle={handleToggle}
          onEdit={handleEditInstance}
          onAddChore={(date, time) => setAddModal({ defaultDate: date, defaultTime: time })}
        />
      )}

      {addModal !== null && (
        <ChoreModal
          members={members}
          defaultDate={addModal.defaultDate}
          defaultTime={addModal.defaultTime}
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
