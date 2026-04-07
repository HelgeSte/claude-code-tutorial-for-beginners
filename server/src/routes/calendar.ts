import { Router } from 'express';
import { db } from '../db';
import { Chore, CalendarInstance } from '../types';

const router = Router();

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function getOccurrences(chore: Chore, monthStart: Date, monthEnd: Date): string[] {
  const start = parseDate(chore.start_date);
  const end = chore.end_date ? parseDate(chore.end_date) : null;
  const dates: string[] = [];
  const effectiveEnd = end && end < monthEnd ? end : monthEnd;

  if (chore.recurrence === 'once') {
    if (start >= monthStart && start <= monthEnd) dates.push(toISODate(start));
    return dates;
  }

  let cursor = new Date(start);

  if (chore.recurrence === 'daily') {
    if (cursor < monthStart) {
      const diffDays = Math.ceil((monthStart.getTime() - cursor.getTime()) / 86400000);
      cursor = new Date(cursor.getTime() + diffDays * 86400000);
    }
    while (cursor <= effectiveEnd) {
      if (cursor >= monthStart) dates.push(toISODate(cursor));
      cursor = new Date(cursor.getTime() + 86400000);
    }
  } else if (chore.recurrence === 'weekly') {
    if (cursor < monthStart) {
      const diffWeeks = Math.ceil((monthStart.getTime() - cursor.getTime()) / (7 * 86400000));
      cursor = new Date(cursor.getTime() + diffWeeks * 7 * 86400000);
    }
    while (cursor <= effectiveEnd) {
      if (cursor >= monthStart) dates.push(toISODate(cursor));
      cursor = new Date(cursor.getTime() + 7 * 86400000);
    }
  } else if (chore.recurrence === 'monthly') {
    const dayOfMonth = start.getUTCDate();
    const mStart = monthStart.getUTCMonth();
    const yStart = monthStart.getUTCFullYear();
    const mEnd = monthEnd.getUTCMonth();
    const yEnd = monthEnd.getUTCFullYear();

    for (let y = yStart; y <= yEnd; y++) {
      const mFrom = y === yStart ? mStart : 0;
      const mTo = y === yEnd ? mEnd : 11;
      for (let m = mFrom; m <= mTo; m++) {
        const candidate = new Date(Date.UTC(y, m, dayOfMonth));
        if (candidate >= start && candidate >= monthStart && candidate <= effectiveEnd) {
          dates.push(toISODate(candidate));
        }
      }
    }
  } else if (chore.recurrence === 'every_n') {
    const interval = chore.recurrence_interval ?? 1;
    if (cursor < monthStart) {
      const diffIntervals = Math.ceil((monthStart.getTime() - cursor.getTime()) / (interval * 86400000));
      cursor = new Date(cursor.getTime() + diffIntervals * interval * 86400000);
    }
    while (cursor <= effectiveEnd) {
      if (cursor >= monthStart) dates.push(toISODate(cursor));
      cursor = new Date(cursor.getTime() + interval * 86400000);
    }
  }

  return dates;
}

router.get('/', async (req, res) => {
  const year = parseInt(req.query.year as string, 10);
  const month = parseInt(req.query.month as string, 10);

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    res.status(400).json({ error: 'year and month (1-12) are required' });
    return;
  }

  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 0));

  const [choresResult, completionsResult, membersResult] = await Promise.all([
    db.execute('SELECT * FROM chores'),
    db.execute({
      sql: `SELECT c.*, m.name as completed_by_name
            FROM completions c
            LEFT JOIN team_members m ON c.completed_by = m.id
            WHERE c.due_date >= ? AND c.due_date <= ?`,
      args: [toISODate(monthStart), toISODate(monthEnd)],
    }),
    db.execute('SELECT id, name FROM team_members'),
  ]);

  const chores = choresResult.rows as unknown as Chore[];

  type CompletionRow = { chore_id: number; due_date: string; completed_by: number | null; completed_at: string; completed_by_name: string | null };
  const completions = completionsResult.rows as unknown as CompletionRow[];

  const completionMap = new Map<string, CompletionRow>();
  for (const comp of completions) {
    completionMap.set(`${comp.chore_id}__${comp.due_date}`, comp);
  }

  const memberMap = new Map<number, string>(
    (membersResult.rows as unknown as { id: number; name: string }[]).map(m => [m.id, m.name])
  );

  const instances: CalendarInstance[] = [];

  for (const chore of chores) {
    const dates = getOccurrences(chore, monthStart, monthEnd);
    for (const date of dates) {
      const comp = completionMap.get(`${chore.id}__${date}`);
      instances.push({
        chore_id: chore.id,
        title: chore.title,
        color: chore.color,
        due_date: date,
        time: chore.time ?? '12:00',
        assigned_to: chore.assigned_to,
        assigned_name: chore.assigned_to ? (memberMap.get(chore.assigned_to) ?? null) : null,
        completed: !!comp,
        completed_by: comp?.completed_by ?? null,
        completed_by_name: comp?.completed_by_name ?? null,
        completed_at: comp?.completed_at ?? null,
      });
    }
  }

  instances.sort((a, b) => a.due_date.localeCompare(b.due_date) || a.time.localeCompare(b.time) || a.title.localeCompare(b.title));
  res.json(instances);
});

export default router;
