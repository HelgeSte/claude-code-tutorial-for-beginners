import type { CalendarInstance, TeamMember } from '../api';
import ChoreChip from './ChoreChip';
import './DayCell.css';

interface Props {
  date: Date;
  instances: CalendarInstance[];
  isCurrentMonth: boolean;
  isToday: boolean;
  members: TeamMember[];
  onToggle: (instance: CalendarInstance, memberId: number | null) => void;
  onEdit: (instance: CalendarInstance) => void;
  onAddChore: (date: string) => void;
}

export default function DayCell({
  date,
  instances,
  isCurrentMonth,
  isToday,
  members,
  onToggle,
  onEdit,
  onAddChore,
}: Props) {
  const dateStr = date.toISOString().slice(0, 10);

  return (
    <div
      className={[
        'day-cell',
        isCurrentMonth ? '' : 'other-month',
        isToday ? 'today' : '',
      ].join(' ')}
      onDoubleClick={() => onAddChore(dateStr)}
    >
      <span className="day-number">{date.getDate()}</span>
      <div className="chip-list">
        {instances.map(inst => (
          <ChoreChip
            key={`${inst.chore_id}-${inst.due_date}`}
            instance={inst}
            members={members}
            onToggle={onToggle}
            onEdit={onEdit}
          />
        ))}
      </div>
    </div>
  );
}
