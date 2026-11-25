import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

// allow requests from the React client origin and parse JSON bodies
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

// basic health check to verify the API is running
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'duckboard-api' });
});

// centralized 4-parameter JSON error handler
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`DuckBoard server listening on http://localhost:${PORT}`);
});
