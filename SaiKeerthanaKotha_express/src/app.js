const express = require('express');
const cors = require('cors');
const { ObjectId } = require('mongodb');
const { chores } = require('./db');
const { bad, choreFields, nextTurn } = require('./chore');

const app = express();
app.disable('x-powered-by');
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:8080,http://127.0.0.1:8080')
  .split(',').map(value => value.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '24kb' }));
app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

app.param('id', (req, res, next, value) => {
  if (!/^[a-f\d]{24}$/i.test(value)) return next(bad('Invalid chore ID.'));
  req.choreId = new ObjectId(value);
  next();
});

app.get('/api', async (_req, res) => {
  res.json(await (await chores()).find().sort({ dueDate: 1, title: 1 }).toArray());
});

app.get('/api/chores/:id', async (req, res) => {
  const chore = await (await chores()).findOne({ _id: req.choreId });
  if (!chore) return res.status(404).json({ error: 'Chore no longer exists.' });
  res.json(chore);
});

app.post('/api/chores', async (req, res) => {
  const fields = choreFields(req.body);
  const chore = { ...fields, revision: 0, completedCount: 0, lastCompletedBy: null, lastCompletedAt: null };
  const result = await (await chores()).insertOne(chore);
  res.status(201).json({ ...chore, _id: result.insertedId });
});

// Match the version the user saw so two roommates cannot complete the same turn.
function versionFilter(req) {
  const revision = req.body?.revision;
  if (!Number.isSafeInteger(revision) || revision < 0) throw bad('A valid revision is required.');
  return { _id: req.choreId, revision };
}

async function missingOrChanged(id, res) {
  const exists = await (await chores()).findOne({ _id: id }, { projection: { _id: 1 } });
  return exists
    ? res.status(409).json({ error: 'Another roommate changed this chore. Review the refreshed board and try again.' })
    : res.status(404).json({ error: 'Chore no longer exists.' });
}

app.put('/api/chores/:id', async (req, res) => {
  const filter = versionFilter(req);
  const fields = choreFields(req.body);
  const updated = await (await chores()).findOneAndUpdate(filter,
    { $set: fields, $inc: { revision: 1 } }, { returnDocument: 'after' });
  if (!updated) return missingOrChanged(req.choreId, res);
  res.json(updated);
});

app.patch('/api/chores/:id/complete', async (req, res) => {
  const filter = versionFilter(req);
  const collection = await chores();
  const chore = await collection.findOne(filter);
  if (!chore) return missingOrChanged(req.choreId, res);
  const updated = await collection.findOneAndUpdate(filter, {
    $set: nextTurn(chore), $inc: { revision: 1, completedCount: 1 }
  }, { returnDocument: 'after' });
  if (!updated) return missingOrChanged(req.choreId, res);
  res.json(updated);
});

app.delete('/api/chores/:id', async (req, res) => {
  const filter = versionFilter(req);
  const result = await (await chores()).deleteOne(filter);
  if (!result.deletedCount) return missingOrChanged(req.choreId, res);
  res.status(204).end();
});

app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));
app.use((error, _req, res, _next) => {
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: error.type === 'entity.parse.failed' ? 'Invalid JSON.' : error.message });
  }
  console.error('Chore API request failed:', error.name);
  res.status(503).json({ error: 'Cannot reach the database. Check the API configuration and retry.' });
});

module.exports = app;
