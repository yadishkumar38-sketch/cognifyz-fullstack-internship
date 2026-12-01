const express = require('express');
const path = require('path');
const crypto = require('crypto');

class TTLCache {
  constructor(defaultTtlMs = 15000) {
    this.defaultTtlMs = defaultTtlMs;
    this.store = new Map();
    this.stats = { hits: 0, misses: 0 };
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.stats.misses += 1;
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.stats.misses += 1;
      return null;
    }
    this.stats.hits += 1;
    return entry.value;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  clear() {
    this.store.clear();
  }
}

class BackgroundJobQueue {
  constructor(processorDelayMs = 150) {
    this.processorDelayMs = processorDelayMs;
    this.jobs = new Map();
    this.queue = [];
    this.active = false;
  }

  enqueue(type, payload = {}) {
    const id = `job_${crypto.randomBytes(6).toString('hex')}`;
    const job = {
      id,
      type,
      payload,
      status: 'queued',
      progress: 0,
      result: null,
      createdAt: new Date().toISOString(),
      completedAt: null
    };
    this.jobs.set(id, job);
    this.queue.push(id);
    this._schedule();
    return job;
  }

  _schedule() {
    if (this.active || this.queue.length === 0) return;
    this.active = true;
    setImmediate(() => this._processNext());
  }

  async _processNext() {
    const id = this.queue.shift();
    if (!id) {
      this.active = false;
      return;
    }

    const job = this.jobs.get(id);
    job.status = 'processing';
    job.progress = 40;

    await new Promise((r) => setTimeout(r, this.processorDelayMs));
    job.progress = 100;
    job.status = 'completed';
    job.completedAt = new Date().toISOString();
    job.result = {
      summary: `Processed '${job.type}' successfully`,
      processedItems: Array.isArray(job.payload.items) ? job.payload.items.length : 12,
      worker: 'async-task-queue-worker-1'
    };

    this.active = false;
    this._schedule();
  }

  list() {
    return Array.from(this.jobs.values()).reverse();
  }

  get(id) {
    return this.jobs.get(id) || null;
  }
}

function createApp(options = {}) {
  const app = express();
  const cache = new TTLCache(options.cacheTtlMs || 15000);
  const jobQueue = new BackgroundJobQueue(options.jobDelayMs ?? 150);
  const requestLogs = [];

  // 1. Middleware: Body Parsing & Request Correlation ID
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use((req, res, next) => {
    const requestId = req.headers['x-request-id'] || crypto.randomUUID();
    const started = process.hrtime.bigint();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
      requestLogs.unshift({
        requestId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        timestamp: new Date().toISOString()
      });
      if (requestLogs.length > 40) requestLogs.pop();
    });

    next();
  });

  app.use(express.static(path.join(__dirname, 'public')));

  // 2. Background Job Queue Endpoints
  app.post('/api/jobs', (req, res) => {
    const type = String(req.body.type || 'generate-analytics-report').trim();
    const job = jobQueue.enqueue(type, req.body.payload || {});
    res.status(202).json({ message: 'Job enqueued for background processing', job });
  });

  app.get('/api/jobs', (req, res) => {
    res.json({ count: jobQueue.list().length, jobs: jobQueue.list() });
  });

  app.get('/api/jobs/:id', (req, res) => {
    const job = jobQueue.get(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ job });
  });

  // 3. Server-Side Caching Endpoint
  app.get('/api/analytics', async (req, res) => {
    const scope = String(req.query.scope || 'global');
    const cacheKey = `analytics:${scope}`;
    const cached = cache.get(cacheKey);

    if (cached) {
      res.setHeader('X-Cache', 'HIT');
      return res.json({ cache: 'HIT', stats: cache.stats, data: cached });
    }

    // Simulate expensive aggregation on cache miss
    await new Promise((r) => setTimeout(r, options.computeDelayMs ?? 60));
    const computed = {
      scope,
      activeUsers: 1420,
      requestsLogged: requestLogs.length,
      jobsCompleted: jobQueue.list().filter((j) => j.status === 'completed').length,
      generatedAt: new Date().toISOString()
    };
    cache.set(cacheKey, computed);
    res.setHeader('X-Cache', 'MISS');
    return res.json({ cache: 'MISS', stats: cache.stats, data: computed });
  });

  app.delete('/api/cache', (req, res) => {
    cache.clear();
    res.json({ message: 'Server-side cache cleared', stats: cache.stats });
  });

  // Inspect Middleware Request Logs
  app.get('/api/logs', (req, res) => {
    res.json({ count: requestLogs.length, logs: requestLogs });
  });

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3008;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Level 4 Task 8 server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp, TTLCache, BackgroundJobQueue };
