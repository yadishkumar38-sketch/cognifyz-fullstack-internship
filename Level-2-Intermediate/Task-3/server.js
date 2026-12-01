const express = require('express');
const path = require('path');

function createApp() {
  const app = express();
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', task: 'Level 2 - Task 3' });
  });

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3003;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Level 2 Task 3 server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
