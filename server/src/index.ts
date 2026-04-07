import express from 'express';
import cors from 'cors';
import path from 'path';
import { initDb } from './db';
import membersRouter from './routes/members';
import choresRouter from './routes/chores';
import calendarRouter from './routes/calendar';
import completionsRouter from './routes/completions';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors());
app.use(express.json());

app.use('/api/members', membersRouter);
app.use('/api/chores', choresRouter);
app.use('/api/calendar', calendarRouter);
app.use('/api/completions', completionsRouter);

// Serve built client in production
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Chore server running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
