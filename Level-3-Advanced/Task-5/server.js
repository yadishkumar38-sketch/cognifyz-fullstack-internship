const express = require('express');
const path = require('path');

function createApp() {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  let nextId = 3;
  const tasks = [
    {
      id: 1,
      title: 'Build Express REST API',
      owner: 'Yadish',
      priority: 'High',
      status: 'Completed',
      createdAt: new Date().toISOString()
    },
    {
      id: 2,
      title: 'Connect Fetch Front-End',
      owner: 'Yadish',
      priority: 'Medium',
      status: 'In Progress',
      createdAt: new Date().toISOString()
    }
  ];

  // READ all (with optional ?status= or ?q=)
  app.get('/api/tasks', (req, res) => {
    const { status, q } = req.query;
    let result = tasks;
    if (status && status !== 'ALL') {
      result = result.filter((t) => t.status === status);
    }
    if (q) {
      const needle = String(q).toLowerCase();
      result = result.filter(
        (t) => t.title.toLowerCase().includes(needle) || t.owner.toLowerCase().includes(needle)
      );
    }
    res.json({ count: result.length, data: result });
  });

  // READ one
  app.get('/api/tasks/:id', (req, res) => {
    const task = tasks.find((t) => t.id === Number(req.params.id));
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json({ data: task });
  });

  // CREATE
  app.post('/api/tasks', (req, res) => {
    const title = String(req.body.title || '').trim();
    const owner = String(req.body.owner || 'Intern').trim();
    const priority = ['Low', 'Medium', 'High'].includes(req.body.priority) ? req.body.priority : 'Medium';
    const status = ['Pending', 'In Progress', 'Completed'].includes(req.body.status)
      ? req.body.status
      : 'Pending';

    if (title.length < 2) {
      return res.status(400).json({ error: 'Title must be at least 2 characters.' });
    }

    const created = {
      id: nextId++,
      title,
      owner,
      priority,
      status,
      createdAt: new Date().toISOString()
    };
    tasks.unshift(created);
    res.status(201).json({ message: 'Task created', data: created });
  });

  // UPDATE
  app.put('/api/tasks/:id', (req, res) => {
    const task = tasks.find((t) => t.id === Number(req.params.id));
    if (!task) return res.status(404).json({ error: 'Task not found' });

    if (req.body.title !== undefined) {
      const t = String(req.body.title).trim();
      if (t.length < 2) return res.status(400).json({ error: 'Invalid title' });
      task.title = t;
    }
    if (req.body.owner !== undefined) task.owner = String(req.body.owner).trim() || task.owner;
    if (['Low', 'Medium', 'High'].includes(req.body.priority)) task.priority = req.body.priority;
    if (['Pending', 'In Progress', 'Completed'].includes(req.body.status)) task.status = req.body.status;
    task.updatedAt = new Date().toISOString();

    res.json({ message: 'Task updated', data: task });
  });

  // DELETE
  app.delete('/api/tasks/:id', (req, res) => {
    const idx = tasks.findIndex((t) => t.id === Number(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Task not found' });
    const [removed] = tasks.splice(idx, 1);
    res.json({ message: 'Task deleted', data: removed });
  });

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3005;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Level 3 Task 5 server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
