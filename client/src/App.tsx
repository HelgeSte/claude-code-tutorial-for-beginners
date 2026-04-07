import { useEffect, useState, useCallback } from 'react';
import { getMembers, deleteChore, getChores } from './api';
import type { TeamMember, Chore } from './api';
import Calendar from './components/Calendar';
import MembersPanel from './components/MembersPanel';
import ChoreModal from './components/ChoreModal';
import './App.css';

export default function App() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [showMembers, setShowMembers] = useState(false);
  const [showAddChore, setShowAddChore] = useState(false);
  const [chores, setChores] = useState<Chore[]>([]);
  const [showManageChores, setShowManageChores] = useState(false);
  const [editingChore, setEditingChore] = useState<Chore | null>(null);
  const [calKey, setCalKey] = useState(0);

  const fetchMembers = useCallback(async () => {
    setMembers(await getMembers());
  }, []);

  const fetchChores = useCallback(async () => {
    setChores(await getChores());
  }, []);

  useEffect(() => {
    fetchMembers();
    fetchChores();
  }, [fetchMembers, fetchChores]);

  async function handleDeleteChore(id: number) {
    if (!confirm('Delete this chore and all its completion history?')) return;
    await deleteChore(id);
    fetchChores();
    setCalKey(k => k + 1);
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <span className="app-logo">🧹</span>
          <span className="app-name">Office Chores</span>
        </div>
        <div className="header-actions">
          <button className="header-btn" onClick={() => setShowManageChores(v => !v)}>
            Manage Chores
          </button>
          <button className="header-btn primary" onClick={() => setShowAddChore(true)}>
            + Add Chore
          </button>
          <button className="header-btn" onClick={() => setShowMembers(true)}>
            👥 Team
          </button>
        </div>
      </header>

      <div className="app-body">
        {showManageChores && (
          <aside className="chore-list-panel">
            <div className="chore-list-header">
              <h3>All Chores</h3>
              <button className="close-btn" onClick={() => setShowManageChores(false)}>✕</button>
            </div>
            {chores.length === 0 && <p className="empty-msg">No chores yet. Add one!</p>}
            <ul className="chore-list">
              {chores.map(c => (
                <li key={c.id} className="chore-list-item">
                  <span className="chore-dot" style={{ background: c.color }} />
                  <span className="chore-list-title">{c.title}</span>
                  <span className="chore-rec">{c.recurrence}</span>
                  <button
                    className="icon-btn edit"
                    onClick={() => { setEditingChore(c); setShowManageChores(false); }}
                    title="Edit"
                  >✏️</button>
                  <button
                    className="icon-btn del"
                    onClick={() => handleDeleteChore(c.id)}
                    title="Delete"
                  >🗑️</button>
                </li>
              ))}
            </ul>
          </aside>
        )}

        <Calendar key={calKey} members={members} />
      </div>

      {showMembers && (
        <MembersPanel
          members={members}
          onClose={() => setShowMembers(false)}
          onChanged={fetchMembers}
        />
      )}

      {showAddChore && (
        <ChoreModal
          members={members}
          onClose={() => setShowAddChore(false)}
          onSaved={() => { setShowAddChore(false); fetchChores(); setCalKey(k => k + 1); }}
        />
      )}

      {editingChore && (
        <ChoreModal
          chore={editingChore}
          members={members}
          onClose={() => setEditingChore(null)}
          onSaved={() => { setEditingChore(null); fetchChores(); setCalKey(k => k + 1); }}
        />
      )}
    </div>
  );
}
