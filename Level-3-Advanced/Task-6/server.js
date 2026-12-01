const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { DatabaseSync } = require('node:sqlite');

const JWT_SECRET = process.env.JWT_SECRET || 'cognifyz-task6-dev-secret-key';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = String(storedHash).split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  return keyBuf.length === derived.length && crypto.timingSafeEqual(derived, keyBuf);
}

function createApp(options = {}) {
  const app = express();
  const dbPath = options.dbPath || path.join(__dirname, 'data', 'app.db');
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      notes TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  function requireAuth(req, res, next) {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required (missing Bearer token).' });
    }
    try {
      req.user = jwt.verify(token, JWT_SECRET);
      return next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token.' });
    }
  }

  // Register user
  app.post('/api/auth/register', (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
      return res.status(400).json({ error: 'Provide valid name, email, and password (min 6 chars).' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered.' });
    }

    const createdAt = new Date().toISOString();
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, hashPassword(password), 'user', createdAt);

    const user = { id: Number(result.lastInsertRowid), name, email, role: 'user' };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '2h' });
    res.status(201).json({ token, user });
  });

  // Login user
  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = { id: row.id, name: row.name, email: row.email, role: row.role };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '2h' });
    res.json({ token, user });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  // Protected: list current user's entries
  app.get('/api/entries', requireAuth, (req, res) => {
    const rows = db
      .prepare('SELECT id, user_id, title, category, notes, created_at FROM entries WHERE user_id = ? ORDER BY id DESC')
      .all(req.user.id);
    res.json({ count: rows.length, data: rows });
  });

  // Protected: create entry
  app.post('/api/entries', requireAuth, (req, res) => {
    const title = String(req.body.title || '').trim();
    const category = String(req.body.category || 'General').trim();
    const notes = String(req.body.notes || '').trim();

    if (title.length < 2 || notes.length < 3) {
      return res.status(400).json({ error: 'Title (min 2 chars) and notes (min 3 chars) are required.' });
    }

    const createdAt = new Date().toISOString();
    const result = db
      .prepare('INSERT INTO entries (user_id, title, category, notes, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(req.user.id, title, category, notes, createdAt);

    const entry = db.prepare('SELECT * FROM entries WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ data: entry });
  });

  // Protected + Ownership Authorization check
  app.delete('/api/entries/:id', requireAuth, (req, res) => {
    const entry = db.prepare('SELECT * FROM entries WHERE id = ?').get(Number(req.params.id));
    if (!entry) return res.status(404).json({ error: 'Entry not found.' });
    if (entry.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: you do not own this record.' });
    }
    db.prepare('DELETE FROM entries WHERE id = ?').run(entry.id);
    res.json({ message: 'Entry deleted from database.' });
  });

  app.locals.db = db;
  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3006;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Level 3 Task 6 server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
