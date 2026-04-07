import { useEffect, useRef } from 'react';
import type { CalendarInstance, TeamMember } from '../api';
import ChoreChip from './ChoreChip';
import './WeekGrid.css';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface Props {
  days: Date[];
  byDate: Map<string, CalendarInstance[]>;
  todayStr: string;
  members: TeamMember[];
  onToggle: (instance: CalendarInstance, memberId: number | null) => void;
  onEdit: (instance: CalendarInstance) => void;
  onAddChore: (date: string, time: string) => void;
}

function localDateStr(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function WeekGrid({ days, byDate, todayStr, members, onToggle, onEdit, onAddChore }: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);

  // Scroll to 08:00 on first render
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 8 * 48;
    }
  }, []);

  // Group instances by date+hour for time-slot placement
  const byDateHour = new Map<string, CalendarInstance[]>();
  for (const [date, insts] of byDate) {
    for (const inst of insts) {
      const hour = parseInt(inst.time.split(':')[0], 10);
      const key = `${date}-${hour}`;
      const arr = byDateHour.get(key) ?? [];
      arr.push(inst);
      byDateHour.set(key, arr);
    }
  }

  return (
    <div className="week-grid">
      {/* Sticky day headers */}
      <div className="wg-header">
        <div className="wg-gutter" />
        {days.map(d => {
          const ds = localDateStr(d);
          const isToday = ds === todayStr;
          return (
            <div key={ds} className={`wg-day-header${isToday ? ' today' : ''}`}>
              <span className="wg-day-name">{DAY_NAMES[d.getDay()]}</span>
              <span className={`wg-day-num${isToday ? ' today' : ''}`}>{d.getDate()}</span>
            </div>
          );
        })}
      </div>

      {/* Scrollable body */}
      <div className="wg-body" ref={bodyRef}>
        {HOURS.map(h => {
          const timeStr = `${String(h).padStart(2, '0')}:00`;
          return (
            <div key={h} className="wg-hour-row">
              <div className="wg-gutter wg-time-label">{timeStr}</div>
              {days.map(d => {
                const ds = localDateStr(d);
                const insts = byDateHour.get(`${ds}-${h}`) ?? [];
                return (
                  <div
                    key={ds}
                    className="wg-hour-cell"
                    onDoubleClick={() => onAddChore(ds, timeStr)}
                  >
                    {insts.map(inst => (
                      <ChoreChip
                        key={`${inst.chore_id}-${inst.due_date}`}
                        instance={inst}
                        members={members}
                        onToggle={onToggle}
                        onEdit={onEdit}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
