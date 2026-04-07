import { Router } from 'express';
import { db } from '../db';

const router = Router();

router.post('/', async (req, res) => {
  const { chore_id, due_date, completed_by } = req.body as {
    chore_id?: number;
    due_date?: string;
    completed_by?: number | null;
  };

  if (!chore_id || !due_date) {
    res.status(400).json({ error: 'chore_id and due_date are required' });
    return;
  }

  const completed_at = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO completions (chore_id, due_date, completed_by, completed_at)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(chore_id, due_date) DO UPDATE SET completed_by=excluded.completed_by, completed_at=excluded.completed_at`,
    args: [chore_id, due_date, completed_by ?? null, completed_at],
  });

  res.status(201).json({ chore_id, due_date, completed_by, completed_at });
});

router.delete('/:chore_id/:due_date', async (req, res) => {
  const result = await db.execute({
    sql: 'DELETE FROM completions WHERE chore_id = ? AND due_date = ?',
    args: [Number(req.params.chore_id), req.params.due_date],
  });
  if (result.rowsAffected === 0) {
    res.status(404).json({ error: 'Completion not found' });
    return;
  }
  res.status(204).send();
});

export default router;
