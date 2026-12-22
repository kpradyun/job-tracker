import express from 'express';
import { rateLimit } from 'express-rate-limit';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Job } from './models.js';

const { JWT_SECRET, CLIENT_URL } = process.env;

export const app = express();
app.use(cors({ origin: CLIENT_URL }), express.json());
app.use((req, res, next) => { req.body ??= {}; next(); });

const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
const fail = (res, code, message) => res.status(code).json({ message });
const session = u => ({ name: u.name, token: jwt.sign({ id: u.id }, JWT_SECRET, { expiresIn: '7d' }) });
// Blocks an IP after 5 failed logins in 15 minutes; successful logins don't count
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  message: { message: 'Too many failed logins. Try again in 15 minutes.' }
});
const pick = ({ company, role, status, interviewDate, notes }) =>
  ({ company, role, status, interviewDate, notes });

app.post('/api/auth/register', wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (typeof password !== 'string' || password.length < 8)
    return fail(res, 400, 'Password needs at least 8 characters');
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json(session(user));
}));

app.post('/api/auth/login', loginLimiter, wrap(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password), user.password)))
    return fail(res, 401, 'Wrong email or password');
  res.json(session(user));
}));

app.use('/api/jobs', (req, res, next) => {
  try {
    req.userId = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET).id;
    next();
  } catch { fail(res, 401, 'Please log in again'); }
});

app.get('/api/jobs', wrap(async (req, res) =>
  res.json(await Job.find({ user: req.userId }).sort('-createdAt'))));

app.post('/api/jobs', wrap(async (req, res) =>
  res.status(201).json(await Job.create({ ...pick(req.body), user: req.userId }))));

app.put('/api/jobs/:id', wrap(async (req, res) => {
  const data = JSON.parse(JSON.stringify(pick(req.body))); // drop missing fields
  const job = await Job.findOneAndUpdate({ _id: req.params.id, user: req.userId }, data,
    { returnDocument: 'after', runValidators: true });
  job ? res.json(job) : fail(res, 404, 'Application not found');
}));

app.delete('/api/jobs/:id', wrap(async (req, res) => {
  const job = await Job.findOneAndDelete({ _id: req.params.id, user: req.userId });
  job ? res.status(204).end() : fail(res, 404, 'Application not found');
}));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return fail(res, 400, 'Invalid JSON');
  if (err.code === 11000) return fail(res, 409, 'That email is already registered');
  if (err.name === 'ValidationError' || err.name === 'CastError') return fail(res, 400, err.message);
  console.error(err);
  fail(res, 500, 'Server error. Try again.');
});
