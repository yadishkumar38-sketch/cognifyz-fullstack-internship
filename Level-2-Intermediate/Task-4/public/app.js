const BASE_PATH = window.location.pathname.startsWith('/task4') ? '/task4' : '';

// Client-side state
const state = {
  users: [
    { id: 1, username: 'yadish_dev', email: 'yadish@cognifyz.demo', role: 'Full Stack', skills: ['Node.js', 'Express', 'EJS'] }
  ],
  activityLog: ['SPA Router initialized']
};

function notify(message) {
  state.activityLog.unshift(`${new Date().toLocaleTimeString()} — ${message}`);
  const host = document.getElementById('toastHost');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  host.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function updateNavBadge() {
  document.getElementById('navUserCount').textContent = state.users.length;
}

function evaluatePassword(pw) {
  const rules = {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw)
  };
  const score = Object.values(rules).filter(Boolean).length;
  let label = 'Weak';
  let color = '#ef4444';
  if (score >= 5) { label = 'Strong'; color = '#16a34a'; }
  else if (score >= 3) { label = 'Medium'; color = '#f59e0b'; }
  return { rules, score, label, color };
}

function navigate(path) {
  const fullPath = BASE_PATH + (path === '/' ? '/' : path);
  window.history.pushState({}, '', fullPath);
  renderRoute(path);
}

function stripBase(pathname) {
  let p = pathname;
  if (BASE_PATH && p.startsWith(BASE_PATH)) {
    p = p.slice(BASE_PATH.length) || '/';
  }
  return p === '/index.html' ? '/' : p;
}

function setActiveNav(path) {
  document.querySelectorAll('[data-link]').forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === path);
  });
}

function renderHome() {
  return `
    <section class="card">
      <h1>Client-Side Routing &amp; Dynamic DOM</h1>
      <p>Navigate between views instantly without full page reloads using the History API.</p>
      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:16px;">
        <button class="btn" onclick="navigate('/register')">Open Complex Registration Form</button>
        <button class="btn btn-secondary" onclick="navigate('/directory')">View Dynamic Directory</button>
      </div>
    </section>
    <section class="card">
      <h2>Live DOM Activity Feed</h2>
      <ul>${state.activityLog.slice(0, 6).map((item) => `<li>${item}</li>`).join('')}</ul>
    </section>
  `;
}

function renderRules() {
  return `
    <section class="card">
      <h1>Complex Validation Rules</h1>
      <ul>
        <li><strong>Username:</strong> 4–20 alphanumeric/underscore characters, unique across directory.</li>
        <li><strong>Email:</strong> Valid RFC-like format and blocks disposable domains (e.g., <code>tempmail.com</code>).</li>
        <li><strong>Password Strength:</strong> Minimum 8 chars, uppercase, lowercase, number, and special symbol.</li>
        <li><strong>Confirm Password:</strong> Live equality check against password field.</li>
        <li><strong>Dynamic Skill Chips:</strong> At least 1 skill added dynamically to the DOM before submit.</li>
      </ul>
    </section>
  `;
}

function mountRegisterView(root) {
  const draftSkills = ['JavaScript'];

  root.innerHTML = `
    <section class="card">
      <h1>Complex Account &amp; Skill Registration</h1>
      <form id="complexForm" novalidate>
        <div class="grid-2">
          <div>
            <label for="uName">Username *</label>
            <input id="uName" type="text" placeholder="e.g., dev_yadish" />
            <div id="uNameHint" class="hint">4-20 letters, numbers, or _</div>
          </div>
          <div>
            <label for="uEmail">Email *</label>
            <input id="uEmail" type="email" placeholder="you@company.com" />
            <div id="uEmailHint" class="hint">Disposable domains are blocked</div>
          </div>
        </div>

        <div class="grid-2">
          <div>
            <label for="uPass">Password *</label>
            <input id="uPass" type="password" placeholder="Enter strong password" />
            <div class="strength-bar" id="strengthBar">
              <div class="strength-seg"></div><div class="strength-seg"></div>
              <div class="strength-seg"></div><div class="strength-seg"></div>
            </div>
            <div id="pwLabel" class="hint">Strength: —</div>
            <ul class="checklist" id="pwChecklist">
              <li id="r-length" class="fail">8+ characters</li>
              <li id="r-upper" class="fail">Uppercase (A-Z)</li>
              <li id="r-lower" class="fail">Lowercase (a-z)</li>
              <li id="r-digit" class="fail">Number (0-9)</li>
              <li id="r-special" class="fail">Symbol (!@#$...)</li>
            </ul>
          </div>
          <div>
            <label for="uPass2">Confirm Password *</label>
            <input id="uPass2" type="password" placeholder="Re-type password" />
            <div id="uPass2Hint" class="hint">Must match password</div>

            <label for="uRole">Track</label>
            <select id="uRole">
              <option value="Full Stack">Full Stack</option>
              <option value="Frontend">Frontend</option>
              <option value="Backend">Backend</option>
            </select>
          </div>
        </div>

        <label for="skillInput">Dynamic Skills Builder *</label>
        <div style="display:flex; gap:8px;">
          <input id="skillInput" type="text" placeholder="Type a skill (e.g., React, SQL)" />
          <button id="addSkillBtn" type="button" class="btn btn-secondary">Add Skill</button>
        </div>
        <div id="skillChips" class="chip-row"></div>

        <div style="margin-top:20px;">
          <button id="submitBtn" type="submit" class="btn" disabled>Create Account</button>
        </div>
      </form>
    </section>
  `;

  const uName = document.getElementById('uName');
  const uEmail = document.getElementById('uEmail');
  const uPass = document.getElementById('uPass');
  const uPass2 = document.getElementById('uPass2');
  const submitBtn = document.getElementById('submitBtn');

  function renderChips() {
    const container = document.getElementById('skillChips');
    container.innerHTML = '';
    draftSkills.forEach((skill, idx) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.innerHTML = `${skill} <button type="button" aria-label="Remove">×</button>`;
      chip.querySelector('button').onclick = () => {
        draftSkills.splice(idx, 1);
        renderChips();
        validateAll();
      };
      container.appendChild(chip);
    });
  }

  document.getElementById('addSkillBtn').onclick = () => {
    const input = document.getElementById('skillInput');
    const val = input.value.trim();
    if (val && !draftSkills.includes(val)) {
      draftSkills.push(val);
      input.value = '';
      renderChips();
      validateAll();
    }
  };

  function validateAll() {
    const nameVal = uName.value.trim();
    const nameTaken = state.users.some((u) => u.username.toLowerCase() === nameVal.toLowerCase());
    const nameOk = /^[a-zA-Z0-9_]{4,20}$/.test(nameVal) && !nameTaken;
    uName.className = nameVal ? (nameOk ? 'valid' : 'invalid') : '';
    const nameHint = document.getElementById('uNameHint');
    nameHint.className = 'hint ' + (nameVal ? (nameOk ? 'ok' : 'err') : '');
    nameHint.textContent = nameTaken ? 'Username already taken' : (nameOk ? 'Username available' : '4-20 alphanumeric/underscore chars');

    const emailVal = uEmail.value.trim();
    const blocked = /@(tempmail\.com|mailinator\.com)$/i.test(emailVal);
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal) && !blocked;
    uEmail.className = emailVal ? (emailOk ? 'valid' : 'invalid') : '';
    const emailHint = document.getElementById('uEmailHint');
    emailHint.className = 'hint ' + (emailVal ? (emailOk ? 'ok' : 'err') : '');
    emailHint.textContent = blocked ? 'Disposable email domains are not allowed' : (emailOk ? 'Valid email' : 'Enter a valid email');

    const pwInfo = evaluatePassword(uPass.value);
    const segs = document.querySelectorAll('#strengthBar .strength-seg');
    const activeSegs = uPass.value ? Math.min(4, Math.max(1, pwInfo.score - 1)) : 0;
    segs.forEach((seg, i) => {
      seg.style.background = i < activeSegs ? pwInfo.color : '#e2e8f0';
    });
    document.getElementById('pwLabel').textContent = uPass.value ? `Strength: ${pwInfo.label} (${pwInfo.score}/5)` : 'Strength: —';
    Object.entries(pwInfo.rules).forEach(([k, pass]) => {
      document.getElementById(`r-${k}`).className = pass ? 'pass' : 'fail';
    });
    const pwOk = pwInfo.score === 5;
    uPass.className = uPass.value ? (pwOk ? 'valid' : 'invalid') : '';

    const matchOk = Boolean(uPass2.value) && uPass2.value === uPass.value;
    uPass2.className = uPass2.value ? (matchOk ? 'valid' : 'invalid') : '';
    const p2Hint = document.getElementById('uPass2Hint');
    p2Hint.className = 'hint ' + (uPass2.value ? (matchOk ? 'ok' : 'err') : '');
    p2Hint.textContent = matchOk ? 'Passwords match' : 'Must match password';

    submitBtn.disabled = !(nameOk && emailOk && pwOk && matchOk && draftSkills.length > 0);
  }

  [uName, uEmail, uPass, uPass2].forEach((el) => el.addEventListener('input', validateAll));
  renderChips();

  document.getElementById('complexForm').onsubmit = (e) => {
    e.preventDefault();
    const newUser = {
      id: Date.now(),
      username: uName.value.trim(),
      email: uEmail.value.trim(),
      role: document.getElementById('uRole').value,
      skills: [...draftSkills]
    };
    state.users.unshift(newUser);
    updateNavBadge();
    notify(`Registered @${newUser.username}`);
    navigate('/directory');
  };
}

function mountDirectoryView(root) {
  root.innerHTML = `
    <section class="card">
      <h1>Dynamic User Directory</h1>
      <div class="grid-2">
        <input id="searchBox" type="search" placeholder="Filter by username or skill..." />
        <select id="roleFilter">
          <option value="ALL">All Tracks</option>
          <option value="Full Stack">Full Stack</option>
          <option value="Frontend">Frontend</option>
          <option value="Backend">Backend</option>
        </select>
      </div>
      <div id="userList"></div>
    </section>
  `;

  function drawList() {
    const q = document.getElementById('searchBox').value.trim().toLowerCase();
    const role = document.getElementById('roleFilter').value;
    const list = document.getElementById('userList');

    const filtered = state.users.filter((u) => {
      const roleMatch = role === 'ALL' || u.role === role;
      const textMatch = !q || u.username.toLowerCase().includes(q) || u.skills.some((s) => s.toLowerCase().includes(q));
      return roleMatch && textMatch;
    });

    list.innerHTML = filtered.length === 0
      ? '<p class="hint">No matching users found.</p>'
      : '';

    filtered.forEach((u) => {
      const row = document.createElement('div');
      row.className = 'user-row';
      row.innerHTML = `
        <div>
          <strong>@${u.username}</strong> — <span style="color:#ea580c;font-weight:600">${u.role}</span>
          <div class="hint">${u.email}</div>
          <div class="chip-row">${u.skills.map((s) => `<span class="chip">${s}</span>`).join('')}</div>
        </div>
        <button class="btn btn-secondary" type="button">Delete</button>
      `;
      row.querySelector('button').onclick = () => {
        state.users = state.users.filter((item) => item.id !== u.id);
        updateNavBadge();
        notify(`Removed @${u.username}`);
        drawList();
      };
      list.appendChild(row);
    });
  }

  document.getElementById('searchBox').addEventListener('input', drawList);
  document.getElementById('roleFilter').addEventListener('change', drawList);
  drawList();
}

function renderRoute(path) {
  const cleanPath = stripBase(path);
  setActiveNav(cleanPath);
  const root = document.getElementById('appRoot');

  if (cleanPath === '/register') return mountRegisterView(root);
  if (cleanPath === '/directory') return mountDirectoryView(root);
  if (cleanPath === '/rules') { root.innerHTML = renderRules(); return; }
  root.innerHTML = renderHome();
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-link]');
  if (link) {
    e.preventDefault();
    navigate(link.getAttribute('href'));
  }
});

window.addEventListener('popstate', () => renderRoute(window.location.pathname));
updateNavBadge();
renderRoute(window.location.pathname);
