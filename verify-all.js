const test = require('node:test');
const assert = require('node:assert/strict');

async function withServer(app, fn) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('Level 1 Task 1: Express + EJS SSR and form submission', async () => {
  const { createApp } = require('./Level-1-Beginner/Task-1/server');
  await withServer(createApp(), async (baseUrl) => {
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.match(homeHtml, /Internship Registration Form/);

    const badRes = await fetch(`${baseUrl}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'fullName=&email='
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'fullName=Yadish+Kumar&email=yadish%40example.com&track=Full+Stack+Development&message=Build+apps'
    });
    assert.equal(okRes.status, 201);
    const resultHtml = await okRes.text();
    assert.match(resultHtml, /Thank You, Yadish Kumar!/);
  });
});

test('Level 1 Task 2: Inline styles, server-side validation, and temp storage', async () => {
  const { createApp } = require('./Level-1-Beginner/Task-2/server');
  await withServer(createApp(), async (baseUrl) => {
    const badRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: 'Al', email: 'bad', phone: '123', age: 12, bio: 'short', agree: false })
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Yadish Kumar',
        email: 'yadish@example.com',
        phone: '9876543210',
        age: 22,
        role: 'Full Stack',
        experience: 'Intermediate',
        bio: 'Building full stack web applications with Express.',
        agree: true
      })
    });
    assert.equal(okRes.status, 201);

    const listRes = await fetch(`${baseUrl}/api/records`);
    const listJson = await listRes.json();
    assert.equal(listJson.count, 1);
    assert.equal(listJson.records[0].fullName, 'Yadish Kumar');
  });
});

test('Level 2 Task 3: Bootstrap responsive UI and advanced CSS', async () => {
  const { createApp } = require('./Level-2-Intermediate/Task-3/server');
  await withServer(createApp(), async (baseUrl) => {
    const page = await fetch(`${baseUrl}/`);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /bootstrap/i);
    assert.match(html, /styles\.css/);

    const css = await fetch(`${baseUrl}/styles.css`);
    assert.equal(css.status, 200);
    assert.match(await css.text(), /@keyframes gradientShift/);
  });
});

test('Level 2 Task 4: SPA client routing, password strength, and dynamic DOM', async () => {
  const { createApp } = require('./Level-2-Intermediate/Task-4/server');
  await withServer(createApp(), async (baseUrl) => {
    const spaFallback = await fetch(`${baseUrl}/register`);
    assert.equal(spaFallback.status, 200);
    assert.match(await spaFallback.text(), /app\.js/);

    const js = await fetch(`${baseUrl}/app.js`);
    assert.equal(js.status, 200);
    const jsText = await js.text();
    assert.match(jsText, /evaluatePassword/);
    assert.match(jsText, /history\.pushState/);
  });
});

test('Level 3 Task 5: RESTful CRUD API endpoints', async () => {
  const { createApp } = require('./Level-3-Advanced/Task-5/server');
  await withServer(createApp(), async (baseUrl) => {
    const createRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Write Integration Tests', owner: 'Yadish', priority: 'High' })
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).data;

    const putRes = await fetch(`${baseUrl}/api/tasks/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Completed' })
    });
    assert.equal(putRes.status, 200);
    assert.equal((await putRes.json()).data.status, 'Completed');

    const delRes = await fetch(`${baseUrl}/api/tasks/${created.id}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    const missRes = await fetch(`${baseUrl}/api/tasks/${created.id}`);
    assert.equal(missRes.status, 404);
  });
});

test('Level 3 Task 6: SQLite database, authentication, and authorization', async () => {
  const { createApp } = require('./Level-3-Advanced/Task-6/server');
  const app = createApp({ dbPath: ':memory:' });
  await withServer(app, async (baseUrl) => {
    const unauth = await fetch(`${baseUrl}/api/entries`);
    assert.equal(unauth.status, 401);

    const reg1 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User One', email: 'u1@test.com', password: 'Password1!' })
    });
    assert.equal(reg1.status, 201);
    const { token: token1 } = await reg1.json();

    const reg2 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User Two', email: 'u2@test.com', password: 'Password2!' })
    });
    const { token: token2 } = await reg2.json();

    const created = await fetch(`${baseUrl}/api/entries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ title: 'DB Note', category: 'Security', notes: 'Stored in SQLite' })
    });
    assert.equal(created.status, 201);
    const entryId = (await created.json()).data.id;

    // Cross-user delete must be forbidden
    const forbidden = await fetch(`${baseUrl}/api/entries/${entryId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token2}` }
    });
    assert.equal(forbidden.status, 403);

    // Owner delete succeeds
    const ownerDel = await fetch(`${baseUrl}/api/entries/${entryId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token1}` }
    });
    assert.equal(ownerDel.status, 200);
  });
});

test('Level 4 Task 7: OAuth 2.0 + PKCE, External API mocking, and Rate Limiting', async () => {
  const { createApp } = require('./Level-4-Expert/Task-7/server');
  const mockFetch = async (url) => {
    if (url.includes('api.github.com/users/octocat')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ login: 'octocat', name: 'The Octocat', public_repos: 8, followers: 1000, html_url: 'https://github.com/octocat' })
      };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  const app = createApp({ fetchImpl: mockFetch, rateLimitMax: 5 });
  await withServer(app, async (baseUrl) => {
    // 1. OAuth login -> authorize -> callback
    const loginRes = await fetch(`${baseUrl}/auth/oauth/login`, { redirect: 'manual' });
    assert.equal(loginRes.status, 302);
    const authUrl = `${baseUrl}${loginRes.headers.get('location')}&auto=1`;

    const authRes = await fetch(authUrl, { redirect: 'manual' });
    assert.equal(authRes.status, 302);
    const cbUrl = `${baseUrl}${authRes.headers.get('location')}`;

    const cbRes = await fetch(cbUrl, { headers: { Accept: 'application/json' } });
    assert.equal(cbRes.status, 200);
    const { access_token } = await cbRes.json();
    assert.ok(access_token);

    const userRes = await fetch(`${baseUrl}/api/oauth/userinfo`, {
      headers: { Authorization: `Bearer ${access_token}` }
    });
    assert.equal(userRes.status, 200);

    // 2. External API integration
    const ghRes = await fetch(`${baseUrl}/api/external/github/octocat`);
    assert.equal(ghRes.status, 200);
    assert.equal((await ghRes.json()).profile.login, 'octocat');

    const ghMiss = await fetch(`${baseUrl}/api/external/github/nonexistent`);
    assert.equal(ghMiss.status, 404);

    // 3. Rate limiting triggers 429 after 5 /api/ calls
    await fetch(`${baseUrl}/api/external/github/octocat`);
    await fetch(`${baseUrl}/api/external/github/octocat`);
    const limited = await fetch(`${baseUrl}/api/external/github/octocat`);
    assert.equal(limited.status, 429);
  });
});

test('Level 4 Task 8: Middleware logging, background job queue, and server-side cache', async () => {
  const { createApp } = require('./Level-4-Expert/Task-8/server');
  const app = createApp({ jobDelayMs: 30, computeDelayMs: 10 });
  await withServer(app, async (baseUrl) => {
    // Cache MISS then HIT
    const missRes = await fetch(`${baseUrl}/api/analytics`);
    assert.equal(missRes.headers.get('x-cache'), 'MISS');
    assert.ok(missRes.headers.get('x-request-id'));

    const hitRes = await fetch(`${baseUrl}/api/analytics`);
    assert.equal(hitRes.headers.get('x-cache'), 'HIT');

    // Enqueue background job and wait for completion
    const jobRes = await fetch(`${baseUrl}/api/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'generate-pdf-report' })
    });
    assert.equal(jobRes.status, 202);
    const { job } = await jobRes.json();

    await new Promise((r) => setTimeout(r, 120));
    const statusRes = await fetch(`${baseUrl}/api/jobs/${job.id}`);
    const statusJson = await statusRes.json();
    assert.equal(statusJson.job.status, 'completed');

    // Middleware request logs populated
    const logsRes = await fetch(`${baseUrl}/api/logs`);
    const logsJson = await logsRes.json();
    assert.ok(logsJson.count >= 4);
  });
});

test('Unified Portal App: dashboard and all 8 mounted sub-apps', async () => {
  const { createUnifiedApp } = require('./app');
  const app = createUnifiedApp({
    task6: { dbPath: ':memory:' },
    task7: { rateLimitMax: 20 },
    task8: { jobDelayMs: 20, computeDelayMs: 5 }
  });

  await withServer(app, async (baseUrl) => {
    const dashRes = await fetch(`${baseUrl}/`);
    assert.equal(dashRes.status, 200);
    assert.match(await dashRes.text(), /Cognifyz Full Stack App/);

    const summaryRes = await fetch(`${baseUrl}/api/portal/summary`);
    const summary = await summaryRes.json();
    assert.equal(summary.totalTasks, 8);

    // Mounted Task 1 form submission uses /task1/submit
    const t1Res = await fetch(`${baseUrl}/task1/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'fullName=Portal+User&email=portal%40example.com'
    });
    assert.equal(t1Res.status, 201);
    const t1Html = await t1Res.text();
    assert.match(t1Html, /href="\/task1"/);

    // Mounted Task 3, 4, 5, 6, 7, 8 endpoints
    assert.equal((await fetch(`${baseUrl}/task3/styles.css`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/task4/app.js`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/task5/api/tasks`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/task6/api/entries`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/task7/auth/oauth/login`, { redirect: 'manual' })).status, 302);
    assert.equal((await fetch(`${baseUrl}/task8/api/analytics`)).headers.get('x-cache'), 'MISS');
  });
});
