import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import roomsRouter from './routes/rooms.js';
import issuesRouter from './routes/issues.js';
import roomActionsRouter from './routes/roomActions.js';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

// restrict CORS strictly to the configured React client origin
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

// health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'duckboard-api' });
});

app.use('/api/rooms', roomsRouter);
app.use('/api/issues', issuesRouter);
app.use('/api/rooms', roomActionsRouter);

// 404 fallback for unmatched /api routes and centralized JSON error handler
app.use('/api', notFoundHandler);
app.use(errorHandler);

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`DuckBoard server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

start();
