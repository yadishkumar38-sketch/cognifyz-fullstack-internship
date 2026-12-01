const express = require('express');
const path = require('path');

function createApp() {
  const app = express();
  app.use(express.static(path.join(__dirname, 'public')));

  // SPA fallback so client-side routes work on direct reload
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3004;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Level 2 Task 4 server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
