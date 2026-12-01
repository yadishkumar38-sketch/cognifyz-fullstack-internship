const express = require('express');
const path = require('path');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');

class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const CITY_COORDS = {
  chennai: { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
  bengaluru: { name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  mumbai: { name: 'Mumbai', lat: 19.076, lon: 72.8777 },
  london: { name: 'London', lat: 51.5072, lon: -0.1276 },
  tokyo: { name: 'Tokyo', lat: 35.6762, lon: 139.6503 }
};

function base64UrlSha256(str) {
  return crypto
    .createHash('sha256')
    .update(str)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function createApp(options = {}) {
  const app = express();
  const fetchFn = options.fetchImpl || global.fetch;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(express.static(path.join(__dirname, 'public')));

  // Rate limiter for API endpoints
  const apiLimiter = rateLimit({
    windowMs: options.rateLimitWindowMs || 60 * 1000,
    max: options.rateLimitMax || 30,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please slow down and try again shortly.'
        }
      });
    }
  });

  app.use('/api/', apiLimiter);

  // In-memory OAuth 2.0 + PKCE stores (demo authorization server + client session)
  const pendingAuthStates = new Map();
  const issuedAuthCodes = new Map();
  const issuedAccessTokens = new Map();

  // Step 1: Client initiates OAuth 2.0 Authorization Code + PKCE flow
  app.get('/auth/oauth/login', (req, res) => {
    const state = crypto.randomBytes(16).toString('hex');
    const codeVerifier = crypto.randomBytes(24).toString('hex');
    const codeChallenge = base64UrlSha256(codeVerifier);

    pendingAuthStates.set(state, { codeVerifier, createdAt: Date.now() });

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: 'cognifyz-demo-client',
      redirect_uri: '/auth/oauth/callback',
      scope: 'read:profile read:weather',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256'
    });

    res.redirect(`${req.baseUrl}/oauth/authorize?${params.toString()}`);
  });

  // Simulated OAuth Provider Consent Screen / Auto-Approve
  app.get('/oauth/authorize', (req, res) => {
    const { client_id, state, scope, code_challenge, code_challenge_method } = req.query;
    if (!client_id || !state || !code_challenge) {
      return res.status(400).send('Invalid OAuth authorize parameters.');
    }

    const code = crypto.randomBytes(12).toString('hex');
    issuedAuthCodes.set(code, {
      client_id,
      scope,
      codeChallenge: code_challenge,
      method: code_challenge_method || 'S256',
      user: { sub: 'usr_101', name: 'Yadish Kumar M', email: 'yadish@cognifyz.demo' }
    });

    if (req.query.auto === '1') {
      return res.redirect(`${req.baseUrl}/auth/oauth/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`);
    }

    res.send(`<!DOCTYPE html><html><body style="font-family:system-ui;max-width:480px;margin:60px auto;padding:24px;border:1px solid #ddd;border-radius:12px;">
      <h2>OAuth 2.0 Consent Screen</h2>
      <p><strong>Client:</strong> ${client_id}</p>
      <p><strong>Requested Scopes:</strong> ${scope}</p>
      <p><strong>PKCE Challenge:</strong> <code>${String(code_challenge).slice(0, 18)}...</code></p>
      <a href="${req.baseUrl}/auth/oauth/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}"
         style="display:inline-block;background:#ca8a04;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">
        Authorize &amp; Continue
      </a>
    </body></html>`);
  });

  // OAuth Token Endpoint (verifies PKCE code_verifier)
  app.post('/oauth/token', (req, res, next) => {
    try {
      const { code, code_verifier } = req.body;
      const record = issuedAuthCodes.get(code);
      if (!record) {
        throw new ApiError(400, 'INVALID_GRANT', 'Authorization code is invalid or expired.');
      }
      issuedAuthCodes.delete(code);

      if (base64UrlSha256(String(code_verifier || '')) !== record.codeChallenge) {
        throw new ApiError(400, 'PKCE_FAILED', 'PKCE code_verifier mismatch.');
      }

      const accessToken = `oauth_tok_${crypto.randomBytes(18).toString('hex')}`;
      issuedAccessTokens.set(accessToken, { user: record.user, scope: record.scope });
      res.json({ access_token: accessToken, token_type: 'Bearer', expires_in: 3600, scope: record.scope });
    } catch (err) {
      next(err);
    }
  });

  // Client OAuth Callback
  app.get('/auth/oauth/callback', (req, res, next) => {
    try {
      const { code, state } = req.query;
      const pending = pendingAuthStates.get(state);
      if (!pending) {
        throw new ApiError(400, 'INVALID_STATE', 'OAuth state validation failed (CSRF check).');
      }
      pendingAuthStates.delete(state);

      const record = issuedAuthCodes.get(code);
      if (!record) {
        throw new ApiError(400, 'INVALID_CODE', 'Authorization code missing or expired.');
      }
      if (base64UrlSha256(pending.codeVerifier) !== record.codeChallenge) {
        throw new ApiError(400, 'PKCE_FAILED', 'PKCE verification failed.');
      }
      issuedAuthCodes.delete(code);

      const accessToken = `oauth_tok_${crypto.randomBytes(18).toString('hex')}`;
      issuedAccessTokens.set(accessToken, { user: record.user, scope: record.scope });

      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.json({ access_token: accessToken, user: record.user, scope: record.scope });
      }
      return res.redirect(`${req.baseUrl}/?oauth_token=${encodeURIComponent(accessToken)}`);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/oauth/userinfo', (req, res, next) => {
    try {
      const auth = req.headers.authorization || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
      const session = issuedAccessTokens.get(token);
      if (!session) {
        throw new ApiError(401, 'UNAUTHORIZED', 'Valid OAuth Bearer token required.');
      }
      res.json({ user: session.user, scope: session.scope });
    } catch (err) {
      next(err);
    }
  });

  // External API 1: GitHub Public REST API
  app.get('/api/external/github/:username', async (req, res, next) => {
    try {
      const username = String(req.params.username || '').trim();
      if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
        throw new ApiError(400, 'INVALID_USERNAME', 'Invalid GitHub username format.');
      }

      const upstream = await fetchFn(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: { 'User-Agent': 'Cognifyz-Internship-Task7', Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(5000)
      });

      if (upstream.status === 404) {
        throw new ApiError(404, 'GITHUB_USER_NOT_FOUND', `GitHub user '${username}' was not found.`);
      }
      if (!upstream.ok) {
        throw new ApiError(502, 'UPSTREAM_ERROR', `GitHub API returned HTTP ${upstream.status}.`);
      }

      const data = await upstream.json();
      res.json({
        source: 'api.github.com',
        profile: {
          login: data.login,
          name: data.name,
          bio: data.bio,
          publicRepos: data.public_repos,
          followers: data.followers,
          htmlUrl: data.html_url
        }
      });
    } catch (err) {
      if (err instanceof ApiError) return next(err);
      if (err.name === 'TimeoutError' || err.name === 'AbortError') {
        return next(new ApiError(504, 'UPSTREAM_TIMEOUT', 'External GitHub API timed out.'));
      }
      return next(new ApiError(502, 'NETWORK_ERROR', `External API request failed: ${err.message}`));
    }
  });

  // External API 2: Open-Meteo Weather API
  app.get('/api/external/weather', async (req, res, next) => {
    try {
      const key = String(req.query.city || 'chennai').trim().toLowerCase();
      const city = CITY_COORDS[key];
      if (!city) {
        throw new ApiError(400, 'UNSUPPORTED_CITY', `Choose one of: ${Object.keys(CITY_COORDS).join(', ')}`);
      }

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current_weather=true`;
      const upstream = await fetchFn(url, { signal: AbortSignal.timeout(5000) });
      if (!upstream.ok) {
        throw new ApiError(502, 'UPSTREAM_ERROR', `Weather API returned HTTP ${upstream.status}.`);
      }
      const data = await upstream.json();
      res.json({
        source: 'api.open-meteo.com',
        city: city.name,
        current: data.current_weather
      });
    } catch (err) {
      if (err instanceof ApiError) return next(err);
      return next(new ApiError(502, 'WEATHER_FETCH_FAILED', `Could not reach weather API: ${err.message}`));
    }
  });

  // Centralized Error Handler
  app.use((err, req, res, _next) => {
    const status = err.status || 500;
    res.status(status).json({
      error: {
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || 'Unexpected server error',
        path: req.originalUrl
      }
    });
  });

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3007;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Level 4 Task 7 server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp, ApiError };
