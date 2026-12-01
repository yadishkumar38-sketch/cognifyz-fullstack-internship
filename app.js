const express = require('express');
const path = require('path');

const { createApp: createTask1 } = require('./Level-1-Beginner/Task-1/server');
const { createApp: createTask2 } = require('./Level-1-Beginner/Task-2/server');
const { createApp: createTask3 } = require('./Level-2-Intermediate/Task-3/server');
const { createApp: createTask4 } = require('./Level-2-Intermediate/Task-4/server');
const { createApp: createTask5 } = require('./Level-3-Advanced/Task-5/server');
const { createApp: createTask6 } = require('./Level-3-Advanced/Task-6/server');
const { createApp: createTask7 } = require('./Level-4-Expert/Task-7/server');
const { createApp: createTask8 } = require('./Level-4-Expert/Task-8/server');

const TASKS_META = [
  { id: 1, level: 'Level 1: Beginner', title: 'HTML Structure & Express EJS SSR', path: '/task1/', tags: ['Express', 'EJS', 'Forms'] },
  { id: 2, level: 'Level 1: Beginner', title: 'Inline Styles & Server Validation', path: '/task2/', tags: ['Inline CSS', 'JS Validation', 'Express'] },
  { id: 3, level: 'Level 2: Intermediate', title: 'Advanced CSS & Responsive Bootstrap', path: '/task3/', tags: ['Bootstrap 5', 'Animations', 'Dark Mode'] },
  { id: 4, level: 'Level 2: Intermediate', title: 'Complex Validation & SPA Routing', path: '/task4/', tags: ['Password Strength', 'DOM', 'History API'] },
  { id: 5, level: 'Level 3: Advanced', title: 'RESTful CRUD API & Fetch UI', path: '/task5/', tags: ['REST API', 'CRUD', 'Fetch'] },
  { id: 6, level: 'Level 3: Advanced', title: 'SQLite Database & JWT Auth', path: '/task6/', tags: ['SQLite', 'scrypt', 'JWT'] },
  { id: 7, level: 'Level 4: Expert', title: 'OAuth 2.0 + PKCE, External APIs & Rate Limit', path: '/task7/', tags: ['OAuth2', 'GitHub/Weather', 'Rate Limit'] },
  { id: 8, level: 'Level 4: Expert', title: 'Middleware, Background Jobs & TTL Cache', path: '/task8/', tags: ['Middleware', 'Job Queue', 'Caching'] }
];

function ensureTrailingSlash(mountPath) {
  return (req, res, next) => {
    if (req.originalUrl === mountPath) {
      return res.redirect(301, `${mountPath}/`);
    }
    return next();
  };
}

function createUnifiedApp(options = {}) {
  const app = express();

  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/api/portal/summary', (req, res) => {
    res.json({
      app: 'Cognifyz Full Stack Internship Portal',
      totalLevels: 4,
      totalTasks: TASKS_META.length,
      tasks: TASKS_META
    });
  });

  const subApps = [
    ['/task1', createTask1()],
    ['/task2', createTask2()],
    ['/task3', createTask3()],
    ['/task4', createTask4()],
    ['/task5', createTask5()],
    ['/task6', createTask6(options.task6 || {})],
    ['/task7', createTask7(options.task7 || {})],
    ['/task8', createTask8(options.task8 || {})]
  ];

  for (const [mountPath, subApp] of subApps) {
    app.use(mountPath, ensureTrailingSlash(mountPath), subApp);
  }

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  const app = createUnifiedApp();
  app.listen(PORT, () => {
    console.log(`Cognifyz Unified Full Stack App running at http://localhost:${PORT}`);
  });
}

module.exports = { createUnifiedApp, TASKS_META };
