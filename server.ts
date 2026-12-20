import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

type Role = 'admin' | 'student' | 'teacher';

interface StoredUser {
  id: string;
  role: Role;
  loginId: string;
  name: string;
  email: string;
  phone: string;
  dept: string;
  passwordHash: string;
  passwordSalt: string;
  tokenVersion: number;
  createdAt: number;
}

interface StoredBook {
  id: string;
  title: string;
  author: string;
  category: string;
  isbn: string;
  copies: number;
  createdAt: number;
  updatedAt: number;
}

interface DatabaseSchema {
  users: StoredUser[];
  books: StoredBook[];
  seq: { stu: number; tch: number };
}

interface PublicUser {
  id: string;
  role: Role;
  loginId: string;
  name: string;
  email: string;
  phone: string;
  dept: string;
  createdAt: number;
}

interface TokenPayload {
  sub: string;
  role: Role;
  ver: number;
  iat: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
}

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'library-db.json');

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

function makeInitialBooks(now: number): StoredBook[] {
  return [
    {
      id: 'book-clean-code',
      title: 'Clean Code',
      author: 'Robert C. Martin',
      category: 'Programming',
      isbn: '978-0132350884',
      copies: 5,
      createdAt: now - 600_000,
      updatedAt: now - 600_000,
    },
    {
      id: 'book-clrs',
      title: 'Introduction to Algorithms',
      author: 'Cormen, Leiserson, Rivest, Stein',
      category: 'Computer Science',
      isbn: '978-0262033848',
      copies: 3,
      createdAt: now - 500_000,
      updatedAt: now - 500_000,
    },
    {
      id: 'book-os-concepts',
      title: 'Operating System Concepts',
      author: 'Silberschatz & Galvin',
      category: 'Computer Science',
      isbn: '978-1118063330',
      copies: 2,
      createdAt: now - 400_000,
      updatedAt: now - 400_000,
    },
    {
      id: 'book-brief-history',
      title: 'A Brief History of Time',
      author: 'Stephen Hawking',
      category: 'Science',
      isbn: '978-0553380163',
      copies: 4,
      createdAt: now - 300_000,
      updatedAt: now - 300_000,
    },
    {
      id: 'book-digital-design',
      title: 'Digital Design',
      author: 'M. Morris Mano',
      category: 'Electronics',
      isbn: '978-0133760195',
      copies: 6,
      createdAt: now - 200_000,
      updatedAt: now - 200_000,
    },
    {
      id: 'book-harry-potter',
      title: "Harry Potter and the Philosopher's Stone",
      author: 'J. K. Rowling',
      category: 'Fiction',
      isbn: '978-0747532699',
      copies: 8,
      createdAt: now - 100_000,
      updatedAt: now - 100_000,
    },
  ];
}

function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyPassword(password: string, expectedHash: string, salt: string): boolean {
  if (!expectedHash || !salt) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(user: StoredUser): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    sub: user.id,
    role: user.role,
    ver: user.tokenVersion,
    iat: nowSec,
    exp: nowSec + TOKEN_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;

  try {
    const raw = Buffer.from(encoded, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as Partial<TokenPayload>;
    if (
      typeof parsed.sub !== 'string' ||
      (parsed.role !== 'admin' && parsed.role !== 'student' && parsed.role !== 'teacher') ||
      typeof parsed.ver !== 'number' ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.iat !== 'number'
    ) {
      return null;
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.exp <= nowSec) return null;
    return parsed as TokenPayload;
  } catch {
    return null;
  }
}

function ensureDbDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadDb(): DatabaseSchema {
  ensureDbDir();
  if (!fs.existsSync(DB_PATH)) {
    const initial: DatabaseSchema = {
      users: [],
      books: makeInitialBooks(Date.now()),
      seq: { stu: 0, tch: 0 },
    };
    saveDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      books: Array.isArray(parsed.books) ? parsed.books : makeInitialBooks(Date.now()),
      seq: {
        stu: typeof parsed.seq?.stu === 'number' ? parsed.seq.stu : 0,
        tch: typeof parsed.seq?.tch === 'number' ? parsed.seq.tch : 0,
      },
    };
  } catch {
    const fallback: DatabaseSchema = {
      users: [],
      books: makeInitialBooks(Date.now()),
      seq: { stu: 0, tch: 0 },
    };
    saveDb(fallback);
    return fallback;
  }
}

function saveDb(data: DatabaseSchema): void {
  ensureDbDir();
  const tmpPath = path.resolve(DATA_DIR, `.library-db.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, DB_PATH);
}

let db: DatabaseSchema = loadDb();

function ensureEnvAdminRecord(): StoredUser | undefined {
  const envPass = getEnvAdminPassword();
  let admin = db.users.find((u) => u.role === 'admin');
  if (envPass && !admin) {
    const { hash, salt } = hashPassword(envPass);
    admin = {
      id: 'admin-core',
      role: 'admin',
      loginId: 'admin',
      name: 'Administrator',
      email: 'admin@library.local',
      phone: '',
      dept: 'Library Administration',
      passwordHash: hash,
      passwordSalt: salt,
      tokenVersion: 1,
      createdAt: Date.now(),
    };
    db.users.push(admin);
    saveDb(db);
  }
  return admin;
}

ensureEnvAdminRecord();

function toPublicUser(u: StoredUser): PublicUser {
  return {
    id: u.id,
    role: u.role,
    loginId: u.loginId,
    name: u.name,
    email: u.email,
    phone: u.phone,
    dept: u.dept,
    createdAt: u.createdAt,
  };
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function padId(n: number): string {
  return String(n).padStart(4, '0');
}

function makeUid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function buildDashboardPayload(user: StoredUser) {
  const categories = new Set(
    db.books.map((b) => b.category.trim().toLowerCase()).filter(Boolean),
  ).size;
  const totalCopies = db.books.reduce((sum, b) => sum + (Number(b.copies) || 0), 0);
  const latestBooks = [...db.books].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);

  if (user.role === 'admin') {
    const members = db.users.filter((u) => u.role !== 'admin');
    const students = members.filter((u) => u.role === 'student').length;
    const teachers = members.filter((u) => u.role === 'teacher').length;
    const recentMembers = [...members]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 5)
      .map(toPublicUser);
    return {
      stats: {
        bookTitles: db.books.length,
        totalCopies,
        categories,
        students,
        teachers,
      },
      latestBooks,
      recentMembers,
    };
  }

  return {
    stats: {
      bookTitles: db.books.length,
      totalCopies,
      categories,
    },
    latestBooks,
  };
}

// Simple in-memory sliding-window rate limiter for auth routes
const authAttempts = new Map<string, number[]>();
const AUTH_WINDOW_MS = 60_000;
const AUTH_MAX_ATTEMPTS = 25;

function authRateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (authAttempts.get(ip) ?? []).filter((ts) => now - ts < AUTH_WINDOW_MS);
  if (recent.length >= AUTH_MAX_ATTEMPTS) {
    res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
    return;
  }
  recent.push(now);
  authAttempts.set(ip, recent);
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const user = db.users.find((u) => u.id === payload.sub);
  if (!user || user.role !== payload.role || user.tokenVersion !== payload.ver) {
    res.status(401).json({ error: 'Session is no longer valid. Please sign in again.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access is required for this action.' });
    return;
  }
  next();
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));

// Security headers (no X-Frame-Options so iframe preview works seamlessly)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ================= AUTH ROUTES =================

app.get('/api/auth/status', (_req, res) => {
  const envPass = getEnvAdminPassword();
  const hasAdmin = db.users.some((u) => u.role === 'admin');
  res.json({
    needsSetup: !envPass && !hasAdmin,
    envAdminConfigured: Boolean(envPass),
  });
});

app.post('/api/auth/setup', authRateLimit, (req, res) => {
  const envPass = getEnvAdminPassword();
  const hasAdmin = db.users.some((u) => u.role === 'admin');
  if (envPass || hasAdmin) {
    res.status(409).json({ error: 'Administrator account is already configured.' });
    return;
  }

  const name = cleanString(req.body?.name, 80) || 'Administrator';
  const email = cleanString(req.body?.email, 120);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 4 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 4 and 128 characters.' });
    return;
  }

  const { hash, salt } = hashPassword(password);
  const admin: StoredUser = {
    id: 'admin-core',
    role: 'admin',
    loginId: 'admin',
    name,
    email: email || 'admin@library.local',
    phone: '',
    dept: 'Library Administration',
    passwordHash: hash,
    passwordSalt: salt,
    tokenVersion: 1,
    createdAt: Date.now(),
  };
  db.users.push(admin);
  saveDb(db);

  const token = signToken(admin);
  res.status(201).json({ token, user: toPublicUser(admin) });
});

app.post('/api/auth/login', authRateLimit, (req, res) => {
  const loginId = cleanString(req.body?.loginId, 60).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!loginId || !password) {
    res.status(400).json({ error: 'User ID and password are required.' });
    return;
  }

  const envPass = getEnvAdminPassword();
  if (loginId === 'admin' && envPass) {
    if (!safeEqualStrings(password, envPass)) {
      res.status(401).json({ error: 'Incorrect user ID or password.' });
      return;
    }
    const admin = ensureEnvAdminRecord();
    if (!admin) {
      res.status(500).json({ error: 'Failed to initialize administrator session.' });
      return;
    }
    const token = signToken(admin);
    res.json({ token, user: toPublicUser(admin) });
    return;
  }

  const user = db.users.find((u) => u.loginId.toLowerCase() === loginId);
  if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
    res.status(401).json({ error: 'Incorrect user ID or password.' });
    return;
  }

  const token = signToken(user);
  res.json({ token, user: toPublicUser(user) });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: toPublicUser(req.authUser!) });
});

app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  user.tokenVersion += 1;
  saveDb(db);
  res.json({ ok: true });
});

// ================= DASHBOARD =================

app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json(buildDashboardPayload(req.authUser!));
});

// ================= BOOKS =================

app.get('/api/books', requireAuth, (req, res) => {
  const q = cleanString(req.query.q, 120).toLowerCase();
  const category = cleanString(req.query.category, 80).toLowerCase();
  let list = [...db.books];
  if (category && category !== 'all') {
    list = list.filter((b) => b.category.toLowerCase() === category);
  }
  if (q) {
    list = list.filter((b) =>
      [b.title, b.author, b.category, b.isbn].join(' ').toLowerCase().includes(q),
    );
  }
  list.sort((a, b) => b.createdAt - a.createdAt);
  res.json({ books: list });
});

app.post('/api/books', requireAuth, requireAdmin, (req, res) => {
  const title = cleanString(req.body?.title, 180);
  const author = cleanString(req.body?.author, 160);
  const category = cleanString(req.body?.category, 80);
  const isbn = cleanString(req.body?.isbn, 40);
  const parsedCopies = Number.parseInt(String(req.body?.copies ?? 1), 10);
  const copies = Number.isFinite(parsedCopies) ? Math.min(9999, Math.max(1, parsedCopies)) : 1;

  if (!title || !author) {
    res.status(400).json({ error: 'Book title and author are required.' });
    return;
  }

  const now = Date.now();
  const book: StoredBook = {
    id: makeUid('book'),
    title,
    author,
    category,
    isbn,
    copies,
    createdAt: now,
    updatedAt: now,
  };
  db.books.push(book);
  saveDb(db);
  res.status(201).json({ book });
});

app.put('/api/books/:id', requireAuth, requireAdmin, (req, res) => {
  const id = cleanString(req.params.id, 100);
  const book = db.books.find((b) => b.id === id);
  if (!book) {
    res.status(404).json({ error: 'Book not found.' });
    return;
  }

  const title = cleanString(req.body?.title, 180);
  const author = cleanString(req.body?.author, 160);
  const category = cleanString(req.body?.category, 80);
  const isbn = cleanString(req.body?.isbn, 40);
  const parsedCopies = Number.parseInt(String(req.body?.copies ?? book.copies), 10);
  const copies = Number.isFinite(parsedCopies) ? Math.min(9999, Math.max(1, parsedCopies)) : book.copies;

  if (!title || !author) {
    res.status(400).json({ error: 'Book title and author are required.' });
    return;
  }

  book.title = title;
  book.author = author;
  book.category = category;
  book.isbn = isbn;
  book.copies = copies;
  book.updatedAt = Date.now();
  saveDb(db);
  res.json({ book });
});

app.delete('/api/books/:id', requireAuth, requireAdmin, (req, res) => {
  const id = cleanString(req.params.id, 100);
  const idx = db.books.findIndex((b) => b.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Book not found.' });
    return;
  }
  db.books.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true });
});

// ================= USERS (ADMIN ONLY) =================

app.get('/api/users', requireAuth, requireAdmin, (_req, res) => {
  const members = db.users
    .filter((u) => u.role !== 'admin')
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(toPublicUser);
  res.json({ users: members });
});

app.post('/api/users', requireAuth, requireAdmin, (req, res) => {
  const role = req.body?.role === 'teacher' ? 'teacher' : req.body?.role === 'student' ? 'student' : null;
  if (!role) {
    res.status(400).json({ error: 'Account role must be student or teacher.' });
    return;
  }

  const name = cleanString(req.body?.name, 100);
  const email = cleanString(req.body?.email, 120);
  const phone = cleanString(req.body?.phone, 40);
  const dept = cleanString(req.body?.dept, 100);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name) {
    res.status(400).json({ error: 'Full name is required.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 4 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 4 and 128 characters.' });
    return;
  }

  const seqKey = role === 'student' ? 'stu' : 'tch';
  db.seq[seqKey] += 1;
  const loginId = `${role === 'student' ? 'STU' : 'TCH'}-${padId(db.seq[seqKey])}`;
  const { hash, salt } = hashPassword(password);

  const user: StoredUser = {
    id: makeUid(role),
    role,
    loginId,
    name,
    email,
    phone,
    dept,
    passwordHash: hash,
    passwordSalt: salt,
    tokenVersion: 1,
    createdAt: Date.now(),
  };

  db.users.push(user);
  saveDb(db);
  res.status(201).json({ user: toPublicUser(user), generatedPassword: password });
});

app.post('/api/users/:id/reset-password', requireAuth, requireAdmin, (req, res) => {
  const id = cleanString(req.params.id, 100);
  const target = db.users.find((u) => u.id === id && u.role !== 'admin');
  if (!target) {
    res.status(404).json({ error: 'Member account not found.' });
    return;
  }

  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (newPassword.length < 4 || newPassword.length > 128) {
    res.status(400).json({ error: 'Password must be between 4 and 128 characters.' });
    return;
  }

  const { hash, salt } = hashPassword(newPassword);
  target.passwordHash = hash;
  target.passwordSalt = salt;
  target.tokenVersion += 1;
  saveDb(db);
  res.json({ ok: true, loginId: target.loginId });
});

app.delete('/api/users/:id', requireAuth, requireAdmin, (req, res) => {
  const id = cleanString(req.params.id, 100);
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  if (db.users[idx].role === 'admin') {
    res.status(403).json({ error: 'Administrator accounts cannot be deleted.' });
    return;
  }
  db.users.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true });
});

// ================= SELF PROFILE =================

app.put('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const name = cleanString(req.body?.name, 100);
  const email = cleanString(req.body?.email, 120);
  const phone = cleanString(req.body?.phone, 40);
  const dept = cleanString(req.body?.dept, 100);

  if (!name) {
    res.status(400).json({ error: 'Full name is required.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  user.name = name;
  user.email = email;
  user.phone = phone;
  user.dept = dept;
  saveDb(db);
  res.json({ user: toPublicUser(user) });
});

app.post('/api/profile/password', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (user.role === 'admin' && getEnvAdminPassword()) {
    res.status(400).json({
      error: 'Admin password is managed by the server ADMIN_PASSWORD environment variable.',
    });
    return;
  }
  if (!verifyPassword(currentPassword, user.passwordHash, user.passwordSalt)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  if (newPassword.length < 4 || newPassword.length > 128) {
    res.status(400).json({ error: 'New password must be between 4 and 128 characters.' });
    return;
  }

  const { hash, salt } = hashPassword(newPassword);
  user.passwordHash = hash;
  user.passwordSalt = salt;
  user.tokenVersion += 1;
  saveDb(db);

  const token = signToken(user);
  res.json({ ok: true, token });
});

app.delete('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (user.role === 'admin') {
    res.status(403).json({ error: 'Administrator accounts cannot delete themselves.' });
    return;
  }
  const idx = db.users.findIndex((u) => u.id === user.id);
  if (idx !== -1) {
    db.users.splice(idx, 1);
    saveDb(db);
  }
  res.json({ ok: true });
});

// ================= ADMIN RESET CATALOG =================

app.post('/api/admin/reset-data', requireAuth, requireAdmin, (_req, res) => {
  const adminUsers = db.users.filter((u) => u.role === 'admin');
  db = {
    users: adminUsers,
    books: makeInitialBooks(Date.now()),
    seq: { stu: 0, tch: 0 },
  };
  saveDb(db);
  res.json({ ok: true });
});

// Unknown API routes return JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function start(): Promise<void> {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(indexPath, 'utf8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LibraSys server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
