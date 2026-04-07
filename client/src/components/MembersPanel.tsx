import { useState } from 'react';
import { addMember, deleteMember, updateMemberColor } from '../api';
import type { TeamMember } from '../api';
import './MembersPanel.css';

interface Props {
  members: TeamMember[];
  onClose: () => void;
  onChanged: () => void;
}

const COLORS = [
  '#e74c3c', '#e67e22', '#f39c12', '#f1c40f',
  '#2ecc71', '#1abc9c', '#3498db', '#2980b9',
  '#9b59b6', '#8e44ad', '#e91e63', '#ff5722',
  '#795548', '#607d8b', '#34495e', '#95a5a6',
];

function getInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
}

function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="color-picker-grid">
      {COLORS.map(c => (
        <button
          key={c}
          type="button"
          className={`color-dot${value === c ? ' selected' : ''}`}
          style={{ background: c }}
          onClick={() => onChange(c)}
          aria-label={c}
        />
      ))}
    </div>
  );
}

export default function MembersPanel({ members, onClose, onChanged }: Props) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[6]); // default blue
  const [error, setError] = useState('');
  const [editingColorFor, setEditingColorFor] = useState<number | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await addMember(name.trim(), color);
      setName('');
      setColor(COLORS[6]);
      setError('');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add member');
    }
  }

  async function handleColorChange(id: number, newColor: string) {
    await updateMemberColor(id, newColor);
    setEditingColorFor(null);
    onChanged();
  }

  async function handleDelete(id: number) {
    await deleteMember(id);
    onChanged();
  }

  return (
    <div className="members-overlay" onClick={onClose}>
      <div className="members-panel" onClick={e => e.stopPropagation()}>
        <div className="members-header">
          <h2>Team Members</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <ul className="members-list">
          {members.length === 0 && <li className="empty">No team members yet.</li>}
          {members.map(m => (
            <li key={m.id}>
              <div className="member-item">
                <button
                  className="member-avatar"
                  style={{ background: m.color }}
                  onClick={() => setEditingColorFor(editingColorFor === m.id ? null : m.id)}
                  title="Change color"
                >
                  {getInitials(m.name)}
                </button>
                <span className="member-name">{m.name}</span>
                <button
                  className="delete-btn"
                  onClick={() => handleDelete(m.id)}
                  aria-label={`Remove ${m.name}`}
                >
                  ✕
                </button>
              </div>
              {editingColorFor === m.id && (
                <div className="member-color-edit">
                  <ColorPicker
                    value={m.color}
                    onChange={c => handleColorChange(m.id, c)}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>

        <div className="add-member-section">
          <p className="add-member-label">Add member</p>
          <ColorPicker value={color} onChange={setColor} />
          <form className="add-member-form" onSubmit={handleAdd}>
            <div className="add-member-preview" style={{ background: color }}>
              {getInitials(name || '?')}
            </div>
            <input
              type="text"
              placeholder="Name"
              value={name}
              onChange={e => setName(e.target.value)}
              autoFocus
            />
            <button type="submit">Add</button>
          </form>
          {error && <p className="form-error">{error}</p>}
        </div>
      </div>
    </div>
  );
}
