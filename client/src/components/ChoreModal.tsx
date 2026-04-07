import { useState } from 'react';
import { createChore, updateChore } from '../api';
import type { Chore, RecurrenceType, TeamMember } from '../api';
import './ChoreModal.css';

interface Props {
  chore?: Chore;
  members: TeamMember[];
  defaultDate?: string;
  defaultTime?: string;
  onClose: () => void;
  onSaved: () => void;
}

const RECURRENCE_OPTIONS: { value: RecurrenceType; label: string }[] = [
  { value: 'once', label: 'Once' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'every_n', label: 'Every N days' },
];

const COLOR_PRESETS = [
  '#4f86f7', '#e05c5c', '#38b56a', '#f0a500',
  '#9b59b6', '#1abc9c', '#e67e22', '#e91e63',
];

export default function ChoreModal({ chore, members, defaultDate, defaultTime, onClose, onSaved }: Props) {
  const today = defaultDate ?? new Date().toISOString().slice(0, 10);

  const [title, setTitle] = useState(chore?.title ?? '');
  const [color, setColor] = useState(chore?.color ?? '#4f86f7');
  const [assignedTo, setAssignedTo] = useState<number | null>(chore?.assigned_to ?? null);
  const [recurrence, setRecurrence] = useState<RecurrenceType>(chore?.recurrence ?? 'once');
  const [interval, setInterval] = useState<number>(chore?.recurrence_interval ?? 2);
  const [startDate, setStartDate] = useState(chore?.start_date ?? today);
  const [endDate, setEndDate] = useState(chore?.end_date ?? '');
  const [time, setTime] = useState(chore?.time ?? defaultTime ?? '12:00');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setError('Title is required'); return; }
    if (!startDate) { setError('Start date is required'); return; }

    setSaving(true);
    setError('');

    const payload = {
      title: title.trim(),
      color,
      assigned_to: assignedTo,
      recurrence,
      recurrence_interval: recurrence === 'every_n' ? interval : null,
      start_date: startDate,
      end_date: endDate || null,
      time,
    };

    try {
      if (chore) {
        await updateChore(chore.id, payload);
      } else {
        await createChore(payload);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{chore ? 'Edit Chore' : 'Add Chore'}</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="chore-form">
          <label>
            Title
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Clean coffee machine"
              autoFocus
            />
          </label>

          <label>
            Color
            <div className="color-row">
              {COLOR_PRESETS.map(c => (
                <button
                  key={c}
                  type="button"
                  className={`color-swatch${color === c ? ' selected' : ''}`}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                  aria-label={c}
                />
              ))}
              <input
                type="color"
                value={color}
                onChange={e => setColor(e.target.value)}
                title="Custom color"
              />
            </div>
          </label>

          <label>
            Assigned to
            <select
              value={assignedTo ?? ''}
              onChange={e => setAssignedTo(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">— Unassigned —</option>
              {members.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </label>

          <label>
            Start date
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </label>

          <label>
            Time
            <input type="time" value={time} onChange={e => setTime(e.target.value)} />
          </label>

          <label>
            Recurrence
            <select value={recurrence} onChange={e => setRecurrence(e.target.value as RecurrenceType)}>
              {RECURRENCE_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>

          {recurrence === 'every_n' && (
            <label>
              Every N days
              <input
                type="number"
                min={1}
                value={interval}
                onChange={e => setInterval(Number(e.target.value))}
              />
            </label>
          )}

          {recurrence !== 'once' && (
            <label>
              End date (optional)
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
            </label>
          )}

          {error && <p className="form-error">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : chore ? 'Save changes' : 'Add chore'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
