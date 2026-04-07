export type RecurrenceType = 'once' | 'daily' | 'weekly' | 'monthly' | 'every_n';

export interface TeamMember {
  id: number;
  name: string;
  color: string;
}

export interface Chore {
  id: number;
  title: string;
  color: string;
  assigned_to: number | null;
  recurrence: RecurrenceType;
  recurrence_interval: number | null;
  start_date: string;
  end_date: string | null;
  time: string;
}

export interface CalendarInstance {
  chore_id: number;
  title: string;
  color: string;
  due_date: string;
  time: string;
  assigned_to: number | null;
  assigned_name: string | null;
  completed: boolean;
  completed_by: number | null;
  completed_by_name: string | null;
  completed_at: string | null;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return undefined as unknown as T;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? 'Request failed');
  return data as T;
}

// Members
export const getMembers = () => request<TeamMember[]>('/api/members');
export const addMember = (name: string, color: string) =>
  request<TeamMember>('/api/members', { method: 'POST', body: JSON.stringify({ name, color }) });
export const updateMemberColor = (id: number, color: string) =>
  request<TeamMember>(`/api/members/${id}`, { method: 'PATCH', body: JSON.stringify({ color }) });
export const deleteMember = (id: number) =>
  request<void>(`/api/members/${id}`, { method: 'DELETE' });

// Chores
export const getChores = () => request<Chore[]>('/api/chores');
export const createChore = (chore: Omit<Chore, 'id'>) =>
  request<Chore>('/api/chores', { method: 'POST', body: JSON.stringify(chore) });
export const updateChore = (id: number, chore: Partial<Omit<Chore, 'id'>>) =>
  request<Chore>(`/api/chores/${id}`, { method: 'PUT', body: JSON.stringify(chore) });
export const deleteChore = (id: number) =>
  request<void>(`/api/chores/${id}`, { method: 'DELETE' });

// Calendar
export const getCalendar = (year: number, month: number) =>
  request<CalendarInstance[]>(`/api/calendar?year=${year}&month=${month}`);

// Completions
export const markDone = (chore_id: number, due_date: string, completed_by: number | null) =>
  request<void>('/api/completions', {
    method: 'POST',
    body: JSON.stringify({ chore_id, due_date, completed_by }),
  });
export const unmarkDone = (chore_id: number, due_date: string) =>
  request<void>(`/api/completions/${chore_id}/${due_date}`, { method: 'DELETE' });
