const express = require('express');
const path = require('path');

function createApp() {
  const app = express();
  const submissions = [];

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.use((req, res, next) => {
    res.locals.basePath = req.baseUrl || '';
    next();
  });

  // Home route - renders HTML form and recent submissions via EJS
  app.get('/', (req, res) => {
    res.render('index', {
      title: 'Level 1 - Task 1: SSR & Form Submission',
      submissions,
      error: null
    });
  });

  // Handle form submission
  app.post('/submit', (req, res) => {
    const { fullName = '', email = '', track = '', message = '' } = req.body;
    const trimmed = {
      id: submissions.length + 1,
      fullName: String(fullName).trim(),
      email: String(email).trim(),
      track: String(track).trim() || 'Full Stack Development',
      message: String(message).trim(),
      submittedAt: new Date().toLocaleString()
    };

    if (!trimmed.fullName || !trimmed.email) {
      return res.status(400).render('index', {
        title: 'Level 1 - Task 1: SSR & Form Submission',
        submissions,
        error: 'Please fill in both Full Name and Email address.'
      });
    }

    submissions.unshift(trimmed);

    res.status(201).render('result', {
      title: 'Submission Confirmed',
      entry: trimmed,
      totalCount: submissions.length
    });
  });

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3001;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Level 1 Task 1 server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
