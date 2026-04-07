import { Router } from 'express';
import { db } from '../db';
import { TeamMember } from '../types';

const router = Router();

router.get('/', async (_req, res) => {
  const result = await db.execute('SELECT * FROM team_members ORDER BY name');
  res.json(result.rows as unknown as TeamMember[]);
});

router.post('/', async (req, res) => {
  const { name, color = '#4f86f7' } = req.body as { name?: string; color?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  try {
    const result = await db.execute({
      sql: 'INSERT INTO team_members (name, color) VALUES (?, ?) RETURNING *',
      args: [name.trim(), color],
    });
    res.status(201).json(result.rows[0]);
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes('UNIQUE')) {
      res.status(409).json({ error: 'A member with that name already exists' });
    } else {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

router.patch('/:id', async (req, res) => {
  const { color } = req.body as { color?: string };
  if (!color) { res.status(400).json({ error: 'color is required' }); return; }
  const result = await db.execute({
    sql: 'UPDATE team_members SET color = ? WHERE id = ? RETURNING *',
    args: [color, Number(req.params.id)],
  });
  if (result.rows.length === 0) { res.status(404).json({ error: 'Member not found' }); return; }
  res.json(result.rows[0]);
});

router.delete('/:id', async (req, res) => {
  const result = await db.execute({
    sql: 'DELETE FROM team_members WHERE id = ?',
    args: [Number(req.params.id)],
  });
  if (result.rowsAffected === 0) {
    res.status(404).json({ error: 'Member not found' });
    return;
  }
  res.status(204).send();
});

export default router;
