const express = require('express');
const path = require('path');

function validateSubmission(body) {
  const errors = [];
  const fullName = String(body.fullName || '').trim();
  const email = String(body.email || '').trim();
  const phone = String(body.phone || '').trim();
  const age = Number(body.age);
  const role = String(body.role || '').trim();
  const experience = String(body.experience || '').trim();
  const bio = String(body.bio || '').trim();
  const agree = body.agree === 'on' || body.agree === true || body.agree === 'true';

  if (fullName.length < 3) {
    errors.push('Full Name must be at least 3 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Please enter a valid email address.');
  }
  if (!/^\d{10}$/.test(phone)) {
    errors.push('Phone number must be exactly 10 digits.');
  }
  if (!Number.isInteger(age) || age < 16 || age > 99) {
    errors.push('Age must be a whole number between 16 and 99.');
  }
  if (!['Frontend', 'Backend', 'Full Stack'].includes(role)) {
    errors.push('Please select a valid preferred role.');
  }
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(experience)) {
    errors.push('Please select your experience level.');
  }
  if (bio.length < 10 || bio.length > 300) {
    errors.push('Short bio must be between 10 and 300 characters.');
  }
  if (!agree) {
    errors.push('You must accept the internship honor code.');
  }

  return {
    errors,
    cleaned: { fullName, email, phone, age, role, experience, bio, agree }
  };
}

function createApp() {
  const app = express();
  // Temporary server-side in-memory storage
  const validatedStore = [];
  let nextId = 1;

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.use((req, res, next) => {
    res.locals.basePath = req.baseUrl || '';
    next();
  });

  app.get('/', (req, res) => {
    res.render('index', {
      errors: [],
      successMessage: null,
      formData: {},
      records: validatedStore
    });
  });

  app.post('/register', (req, res) => {
    const { errors, cleaned } = validateSubmission(req.body);

    if (errors.length > 0) {
      return res.status(400).render('index', {
        errors,
        successMessage: null,
        formData: req.body,
        records: validatedStore
      });
    }

    const record = {
      id: nextId++,
      ...cleaned,
      createdAt: new Date().toISOString()
    };
    validatedStore.unshift(record);

    return res.status(201).render('index', {
      errors: [],
      successMessage: `Application #${record.id} for ${record.fullName} passed server-side validation and was stored.`,
      formData: {},
      records: validatedStore
    });
  });

  app.post('/records/:id/delete', (req, res) => {
    const id = Number(req.params.id);
    const idx = validatedStore.findIndex((r) => r.id === id);
    if (idx !== -1) {
      validatedStore.splice(idx, 1);
    }
    res.redirect(req.baseUrl || '/');
  });

  app.get('/api/records', (req, res) => {
    res.json({ count: validatedStore.length, records: validatedStore });
  });

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3002;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Level 1 Task 2 server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp, validateSubmission };
