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

export interface Completion {
  id: number;
  chore_id: number;
  due_date: string;
  completed_by: number | null;
  completed_at: string;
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
