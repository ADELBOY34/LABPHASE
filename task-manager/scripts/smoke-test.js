#!/usr/bin/env node
// End-to-end check of a running Task Manager (local or deployed).
// Usage:  node scripts/smoke-test.js https://your-app.onrender.com
// Creates a throwaway user + tasks, exercises every feature, then deletes its data.
// Needs Node 18+.

const base = (process.argv[2] || process.env.BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
let failed = 0;

const check = (name, cond, detail = '') => {
  if (!cond) failed++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && detail ? `  (${detail})` : ''}`);
};

async function call(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

(async () => {
  console.log(`Testing ${base}\n`);
  const email = `smoke_${Date.now()}@example.com`;
  const password = 'SmokeTest123';

  // Site + health
  let r = await call('GET', '/api/health');
  check('health check is ok', r.status === 200, `status ${r.status}`);
  r = await call('GET', '/');
  check('front end is served', r.status === 200 && String(r.data).includes('id="root"'), `status ${r.status}`);

  // Phase 2: auth
  r = await call('GET', '/api/tasks');
  check('tasks require login (401)', r.status === 401);
  r = await call('POST', '/api/auth/register', { body: { name: 'Smoke Test', email, password } });
  check('register', r.status === 201 && r.data.token, `status ${r.status}`);
  const token = r.data.token;
  r = await call('POST', '/api/auth/register', { body: { name: 'Smoke Test', email, password } });
  check('duplicate email rejected (409)', r.status === 409);
  r = await call('POST', '/api/auth/login', { body: { email, password: 'wrong-password' } });
  check('wrong password rejected (401)', r.status === 401);
  r = await call('POST', '/api/auth/login', { body: { email, password } });
  check('login', r.status === 200 && r.data.token);
  r = await call('GET', '/api/auth/me', { token });
  check('me returns current user', r.status === 200 && r.data.email === email);

  // Phase 3: create + list
  r = await call('POST', '/api/tasks', { token, body: { title: 'Write report', description: 'quarterly numbers', priority: 'high', deadline: '2030-01-15' } });
  check('create task', r.status === 201 && r.data._id, `status ${r.status}`);
  const id1 = r.data._id;
  r = await call('POST', '/api/tasks', { token, body: { title: 'Buy milk', priority: 'low' } });
  const id2 = r.data._id;
  r = await call('POST', '/api/tasks', { token, body: { title: '' } });
  check('empty title rejected (400)', r.status === 400);
  r = await call('GET', '/api/tasks', { token });
  check('list returns my 2 tasks', r.status === 200 && r.data.length === 2);

  // Phase 4: update + delete
  r = await call('PUT', `/api/tasks/${id2}`, { token, body: { title: 'Buy oat milk', status: 'in-progress' } });
  check('update task', r.status === 200 && r.data.title === 'Buy oat milk' && r.data.status === 'in-progress');
  r = await call('PUT', `/api/tasks/${id1}`, { token, body: { deadline: null } });
  check('clear deadline', r.status === 200 && !r.data.deadline);
  r = await call('PUT', `/api/tasks/${id1}`, { token, body: { deadline: '2030-01-15' } });

  // Phase 5: filter, search, sort
  r = await call('GET', '/api/tasks?status=in-progress', { token });
  check('filter by status', r.data.length === 1 && r.data[0]._id === id2);
  r = await call('GET', '/api/tasks?search=QUARTERLY', { token });
  check('search description (case-insensitive)', r.data.length === 1 && r.data[0]._id === id1);
  r = await call('GET', '/api/tasks?sortBy=priority&order=desc', { token });
  check('sort by priority high to low', r.data[0]?._id === id1);
  r = await call('GET', '/api/tasks?status=bogus', { token });
  check('invalid filter rejected (400)', r.status === 400);
  r = await call('GET', '/api/tasks/stats', { token });
  check('stats endpoint', r.status === 200 && r.data.total === 2);

  // Data isolation between users
  const other = await call('POST', '/api/auth/register', { body: { name: 'Other', email: `other_${Date.now()}@example.com`, password } });
  r = await call('GET', `/api/tasks/${id1}`, { token: other.data.token });
  check("other users can't see my task (404)", r.status === 404);
  r = await call('GET', '/api/tasks', { token: other.data.token });
  check('other user has an empty list', r.status === 200 && r.data.length === 0);

  // Delete (also cleans up the test data)
  r = await call('DELETE', `/api/tasks/${id1}`, { token });
  check('delete task', r.status === 200);
  r = await call('DELETE', `/api/tasks/${id2}`, { token });
  r = await call('GET', '/api/tasks', { token });
  check('list is empty after deleting', r.data.length === 0);

  console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
  console.log('(Two throwaway test users remain in the database; delete them in Atlas if you like.)');
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error('Could not reach the app:', err.message);
  process.exit(1);
});
