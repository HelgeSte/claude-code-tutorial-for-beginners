import type { CalendarInstance, TeamMember } from '../api';
import './ChoreChip.css';

interface Props {
  instance: CalendarInstance;
  members: TeamMember[];
  onToggle: (instance: CalendarInstance, memberId: number | null) => void;
  onEdit: (instance: CalendarInstance) => void;
}

export default function ChoreChip({ instance, members, onToggle, onEdit }: Props) {
  const assignedMember = instance.assigned_to
    ? members.find(m => m.id === instance.assigned_to)
    : null;
  const initials = instance.assigned_name
    ? instance.assigned_name.trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('')
    : null;
  const avatarColor = assignedMember?.color ?? '#aaa';

  function handleClick() {
    if (instance.completed) {
      // Unmark done immediately
      onToggle(instance, null);
    } else if (members.length === 0) {
      // No members — mark done with no one
      onToggle(instance, null);
    } else if (members.length === 1) {
      // Single member — auto-select
      onToggle(instance, members[0].id);
    } else {
      // Prompt via a small inline dropdown (handled by parent via context menu pattern)
      // We'll show a native prompt-style approach: use a <select> popover.
      // For simplicity: cycle through a quick confirm with the assignee if assigned,
      // otherwise pick the first member. We use a custom event here.
      const chosen = instance.assigned_to ?? members[0].id;
      onToggle(instance, chosen);
    }
  }

  return (
    <div
      className={`chore-chip${instance.completed ? ' done' : ''}`}
      style={{ '--chip-color': instance.color } as React.CSSProperties}
      title={[
        instance.title,
        instance.assigned_name ? `Assigned: ${instance.assigned_name}` : '',
        instance.completed ? `Done by ${instance.completed_by_name ?? 'someone'}` : '',
      ].filter(Boolean).join('\n')}
      onClick={handleClick}
      onContextMenu={e => { e.preventDefault(); onEdit(instance); }}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && handleClick()}
    >
      <span className="chip-check">{instance.completed ? '✓' : ''}</span>
      <span className="chip-title">{instance.title}</span>
      {initials && (
        <span className="chip-avatar" style={{ background: avatarColor }}>{initials}</span>
      )}
    </div>
  );
}
