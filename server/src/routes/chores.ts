import { Router } from 'express';
import { db } from '../db';
import { Chore, RecurrenceType } from '../types';

const router = Router();

const VALID_RECURRENCES: RecurrenceType[] = ['once', 'daily', 'weekly', 'monthly', 'every_n'];

router.get('/', async (_req, res) => {
  const result = await db.execute('SELECT * FROM chores ORDER BY start_date');
  res.json(result.rows);
});

router.post('/', async (req, res) => {
  const {
    title,
    color = '#4f86f7',
    assigned_to = null,
    recurrence = 'once',
    recurrence_interval = null,
    start_date,
    end_date = null,
    time = '12:00',
  } = req.body as Partial<Chore>;

  if (!title?.trim()) { res.status(400).json({ error: 'title is required' }); return; }
  if (!start_date) { res.status(400).json({ error: 'start_date is required' }); return; }
  if (!VALID_RECURRENCES.includes(recurrence as RecurrenceType)) {
    res.status(400).json({ error: 'invalid recurrence type' }); return;
  }
  if (recurrence === 'every_n' && (!recurrence_interval || recurrence_interval < 1)) {
    res.status(400).json({ error: 'recurrence_interval required for every_n' }); return;
  }

  const result = await db.execute({
    sql: `INSERT INTO chores (title, color, assigned_to, recurrence, recurrence_interval, start_date, end_date, time)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
    args: [title.trim(), color, assigned_to, recurrence, recurrence_interval, start_date, end_date, time],
  });
  res.status(201).json(result.rows[0]);
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.execute({ sql: 'SELECT * FROM chores WHERE id = ?', args: [id] });
  if (existing.rows.length === 0) { res.status(404).json({ error: 'Chore not found' }); return; }

  const cur = existing.rows[0] as unknown as Chore;
  const {
    title = cur.title,
    color = cur.color,
    assigned_to = cur.assigned_to,
    recurrence = cur.recurrence,
    recurrence_interval = cur.recurrence_interval,
    start_date = cur.start_date,
    end_date = cur.end_date,
    time = cur.time,
  } = req.body as Partial<Chore>;

  if (!VALID_RECURRENCES.includes(recurrence as RecurrenceType)) {
    res.status(400).json({ error: 'invalid recurrence type' }); return;
  }

  const result = await db.execute({
    sql: `UPDATE chores SET title=?, color=?, assigned_to=?, recurrence=?, recurrence_interval=?, start_date=?, end_date=?, time=?
          WHERE id=? RETURNING *`,
    args: [title, color, assigned_to, recurrence, recurrence_interval, start_date, end_date, time, id],
  });
  res.json(result.rows[0]);
});

router.delete('/:id', async (req, res) => {
  const result = await db.execute({ sql: 'DELETE FROM chores WHERE id = ?', args: [Number(req.params.id)] });
  if (result.rowsAffected === 0) { res.status(404).json({ error: 'Chore not found' }); return; }
  res.status(204).send();
});

export default router;
