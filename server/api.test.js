import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

process.env.JWT_SECRET = 'test-secret';
const { app } = await import('./app.js');
// Uses its own database, which is deleted after the run
const DB = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/jobtracker_test';
let server, base;

before(async () => {
  await mongoose.connect(DB, { dbName: 'jobtracker_test' });
  await mongoose.connection.dropDatabase();
  await mongoose.syncIndexes();
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

async function call(method, path, body, token) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body)
  });
  return { status: res.status, data: res.status === 204 ? null : await res.json() };
}
const signup = email => call('POST', '/auth/register', { name: 'Test', email, password: 'password123' });

test('auth: register, duplicate, login, bad password', async () => {
  assert.equal((await signup('a@x.com')).status, 201);
  assert.equal((await signup('a@x.com')).status, 409);
  assert.equal((await call('POST', '/auth/login', { email: 'a@x.com', password: 'password123' })).status, 200);
  assert.equal((await call('POST', '/auth/login', { email: 'a@x.com', password: 'wrong' })).status, 401);
});

test('jobs: CRUD, validation, dates and ownership', async () => {
  const me = (await signup('b@x.com')).data.token;
  const other = (await signup('c@x.com')).data.token;
  assert.equal((await call('GET', '/jobs')).status, 401);
  assert.equal((await call('POST', '/jobs', { role: 'Intern' }, me)).status, 400);

  const made = await call('POST', '/jobs', { company: 'Acme', role: 'Intern' }, me);
  assert.equal(made.status, 201);
  const path = `/jobs/${made.data._id}`;

  assert.equal((await call('PUT', path, { status: 'Interview' }, me)).data.status, 'Interview');
  assert.equal((await call('PUT', path, { status: 'Nope' }, me)).status, 400);

  // Invalid interview date is rejected while the job still exists
  assert.equal(
    (await call('PUT', path, { interviewDate: 'not-a-date' }, me)).status,
    400
  );
  assert.equal(
    (await call('PUT', path, { interviewDate: '2024-13-45' }, me)).status,
    400
  );
  assert.equal(
    (await call('PUT', path, { interviewDate: '2024-02-30' }, me)).status,
    400
  );

  assert.equal((await call('DELETE', path, undefined, other)).status, 404);
  assert.equal((await call('GET', '/jobs', undefined, me)).data.length, 1);
  assert.equal((await call('DELETE', path, undefined, me)).status, 204);
});

test('login: blocked after repeated failures', async () => {
  let res;
  for (let i = 0; i < 6; i++)
    res = await call('POST', '/auth/login', { email: 'a@x.com', password: 'wrong' });
  assert.equal(res.status, 429);
});
