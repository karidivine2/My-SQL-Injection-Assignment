import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import initSqlJs from 'sql.js';
import type { Database, SqlJsStatic } from 'sql.js';
import type {
  LoginResponse,
  QueryTrace,
  RegisterResponse,
  SearchResponse,
  SecurityMode,
  UserRecord,
} from './src/types.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface SeedUser {
  username: string;
  password: string;
  full_name: string;
  email: string;
  department: string;
  role: string;
  joined_year: number;
  status: string;
  bio: string;
  student_code: string;
}

const SEED_USERS: SeedUser[] = [
  {
    username: 'admin',
    password: 'campus-admin-904',
    full_name: 'Dr. Eleanor Vance',
    email: 'e.vance@northbridge.edu',
    department: 'Information Security',
    role: 'System Administrator',
    joined_year: 2019,
    status: 'Active',
    bio: 'Director of Academic Computing and lead instructor for Database Security & Threat Modeling.',
    student_code: 'FAC-1001',
  },
  {
    username: 'alovelace',
    password: 'analytical-1843',
    full_name: 'Ada Lovelace',
    email: 'ada.lovelace@northbridge.edu',
    department: 'Computer Science',
    role: 'Graduate Fellow',
    joined_year: 2024,
    status: 'Active',
    bio: 'Researching formal verification of query planners and symbolic execution engines.',
    student_code: 'CS-2024-011',
  },
  {
    username: 'ghopper',
    password: 'compiler-1952',
    full_name: 'Grace Hopper',
    email: 'g.hopper@northbridge.edu',
    department: 'Software Engineering',
    role: 'Faculty',
    joined_year: 2020,
    status: 'Active',
    bio: 'Teaches compiler design, static analysis, and runtime memory safety verification.',
    student_code: 'FAC-1042',
  },
  {
    username: 'mhamilton',
    password: 'apollo-flight-11',
    full_name: 'Margaret Hamilton',
    email: 'm.hamilton@northbridge.edu',
    department: 'Systems Engineering',
    role: 'Faculty',
    joined_year: 2021,
    status: 'Active',
    bio: 'Focuses on fault-tolerant distributed transactions and priority scheduling.',
    student_code: 'FAC-1088',
  },
  {
    username: 'kjohnson',
    password: 'orbital-traj-7',
    full_name: 'Katherine Johnson',
    email: 'k.johnson@northbridge.edu',
    department: 'Applied Mathematics',
    role: 'Senior Researcher',
    joined_year: 2022,
    status: 'Active',
    bio: 'Specializes in numerical cryptography, lattice-based signatures, and error bounds.',
    student_code: 'MTH-2022-004',
  },
  {
    username: 'rperlman',
    password: 'spanning-tree-85',
    full_name: 'Radia Perlman',
    email: 'r.perlman@northbridge.edu',
    department: 'Network Security',
    role: 'Student',
    joined_year: 2025,
    status: 'Active',
    bio: 'Undergraduate honors student building packet inspection labs and zero-trust routers.',
    student_code: 'NET-2025-019',
  },
  {
    username: 'tberners',
    password: 'hypertext-1989',
    full_name: 'Tim Berners-Lee',
    email: 't.berners@northbridge.edu',
    department: 'Web Architecture',
    role: 'Student',
    joined_year: 2025,
    status: 'Active',
    bio: 'Studying HTTP transport security, content security policies, and semantic web schemas.',
    student_code: 'WEB-2025-027',
  },
  {
    username: 'aturing',
    password: 'enigma-bletchley',
    full_name: 'Alan Turing',
    email: 'a.turing@northbridge.edu',
    department: 'Computer Science',
    role: 'Student',
    joined_year: 2026,
    status: 'On Leave',
    bio: 'Investigating decidability limits in automated SQL taint-tracking tools.',
    student_code: 'CS-2026-003',
  },
];

const SEED_AUDIT_SECRETS = [
  {
    actor: 'db_migrator',
    action: 'ROTATE_ARCHIVE_KEY',
    secret_note: 'LAB_FLAG{union_select_schema_exposed}',
    recorded_at: '2026-12-01 09:15:00',
  },
  {
    actor: 'e.vance',
    action: 'GRANT_ELEVATED_ROLE',
    secret_note: 'BACKUP_VAULT_REF: NB-SEC-4419',
    recorded_at: '2026-12-10 14:42:00',
  },
  {
    actor: 'security_audit',
    action: 'VERIFY_PARAMETERIZATION',
    secret_note: 'ASSIGNMENT_TOKEN: SQLI-COURSE-2026-PASS',
    recorded_at: '2026-12-15 11:08:00',
  },
];

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(payload: { id: number | string; username: string; role: string }): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({
      sub: String(payload.id),
      username: payload.username,
      role: payload.role,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 4,
    }),
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyToken(token: string): { sub: string; username: string; role: string } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      sub: string;
      username: string;
      role: string;
      exp: number;
    };
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { sub: parsed.sub, username: parsed.username, role: parsed.role };
  } catch {
    return null;
  }
}

function detectSqliPattern(inputs: string[]): boolean {
  const combined = inputs.join(' ');
  return /('|"|;|--|\/\*|\bOR\b|\bAND\b|\bUNION\b|\bSELECT\b|\bDROP\b|\bINSERT\b|\bUPDATE\b|\bDELETE\b)/i.test(
    combined,
  ) && /('|;|--|\bUNION\b|\bOR\b\s+['"\d]|\bSELECT\b)/i.test(combined);
}

let SQL: SqlJsStatic;
let db: Database;

function createSeededDatabase(): Database {
  const database = new SQL.Database();
  database.run(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      department TEXT NOT NULL,
      role TEXT NOT NULL,
      joined_year INTEGER NOT NULL,
      status TEXT NOT NULL,
      bio TEXT NOT NULL,
      student_code TEXT NOT NULL
    );

    CREATE TABLE audit_secrets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      secret_note TEXT NOT NULL,
      recorded_at TEXT NOT NULL
    );
  `);

  const insertUser = database.prepare(`
    INSERT INTO users (
      username, password, password_hash, full_name, email,
      department, role, joined_year, status, bio, student_code
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const user of SEED_USERS) {
    insertUser.run([
      user.username,
      user.password,
      hashPassword(user.password),
      user.full_name,
      user.email,
      user.department,
      user.role,
      user.joined_year,
      user.status,
      user.bio,
      user.student_code,
    ]);
  }
  insertUser.free();

  const insertAudit = database.prepare(`
    INSERT INTO audit_secrets (actor, action, secret_note, recorded_at)
    VALUES (?, ?, ?, ?)
  `);
  for (const row of SEED_AUDIT_SECRETS) {
    insertAudit.run([row.actor, row.action, row.secret_note, row.recorded_at]);
  }
  insertAudit.free();

  return database;
}

function mapExecResultsToUsers(results: initSqlJs.QueryExecResult[]): UserRecord[] {
  if (!results.length) return [];
  const lastResult = results[results.length - 1];
  const { columns, values } = lastResult;

  return values.map((row, index) => {
    const getCol = (name: string, fallbackIndex: number): unknown => {
      const colIdx = columns.indexOf(name);
      if (colIdx !== -1) return row[colIdx];
      return fallbackIndex < row.length ? row[fallbackIndex] : '';
    };

    return {
      id: (getCol('id', 0) as number | string) ?? index + 1,
      username: String(getCol('username', 1) ?? ''),
      full_name: String(getCol('full_name', 2) ?? ''),
      email: String(getCol('email', 3) ?? ''),
      department: String(getCol('department', 4) ?? ''),
      role: String(getCol('role', 5) ?? ''),
      joined_year: (getCol('joined_year', 6) as number | string) ?? '',
      status: String(getCol('status', 7) ?? ''),
      bio: String(getCol('bio', 8) ?? ''),
      student_code: String(getCol('student_code', 9) ?? ''),
    };
  });
}

async function startServer() {
  SQL = await initSqlJs();
  db = createSeededDatabase();

  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', database: 'sqlite-in-memory' });
  });

  app.get('/api/session', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ ok: false, message: 'No active session token.' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const verified = verifyToken(token);
    if (!verified) {
      res.status(401).json({ ok: false, message: 'Session expired or invalid.' });
      return;
    }

    const stmt = db.prepare(
      'SELECT id, username, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username = ?',
    );
    stmt.bind([verified.username]);
    let user: UserRecord | null = null;
    if (stmt.step()) {
      const obj = stmt.getAsObject();
      user = {
        id: Number(obj.id),
        username: String(obj.username),
        full_name: String(obj.full_name),
        email: String(obj.email),
        department: String(obj.department),
        role: String(obj.role),
        joined_year: Number(obj.joined_year),
        status: String(obj.status),
        bio: String(obj.bio),
        student_code: String(obj.student_code),
      };
    }
    stmt.free();

    if (!user) {
      res.status(401).json({ ok: false, message: 'Account no longer exists in database.' });
      return;
    }
    res.json({ ok: true, user });
  });

  app.post('/api/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const mode: SecurityMode = req.body?.mode === 'secure' ? 'secure' : 'vulnerable';

    if (!username.trim() && !password.trim()) {
      res.status(400).json({
        ok: false,
        message: 'Please enter a username and password.',
        trace: {
          mode,
          sqlPreview:
            mode === 'vulnerable'
              ? "SELECT id, username, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username = '' AND password = ''"
              : 'SELECT id, username, password_hash, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username = ?',
          boundParams: mode === 'secure' ? [username] : undefined,
          rowCount: 0,
          executionMs: 0,
          injectionDetected: false,
        },
      } satisfies LoginResponse);
      return;
    }

    const start = performance.now();
    const injectionDetected = detectSqliPattern([username, password]);

    if (mode === 'vulnerable') {
      // Intentional educational vulnerability on isolated synthetic in-memory DB
      const rawSql = `SELECT id, username, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username = '${username}' AND password = '${password}'`;
      try {
        const results = db.exec(rawSql);
        const matchedUsers = mapExecResultsToUsers(results);
        const executionMs = Number((performance.now() - start).toFixed(2));
        const trace: QueryTrace = {
          mode,
          sqlPreview: rawSql,
          rowCount: matchedUsers.length,
          executionMs,
          injectionDetected,
        };

        if (matchedUsers.length > 0) {
          const primaryUser = matchedUsers[0];
          const token = signToken({
            id: primaryUser.id,
            username: primaryUser.username,
            role: primaryUser.role,
          });
          res.json({
            ok: true,
            message: injectionDetected
              ? `Authentication bypassed via SQL injection. Signed in as ${primaryUser.username}.`
              : `Signed in as ${primaryUser.full_name}.`,
            token,
            user: primaryUser,
            matchedUsers,
            trace,
          } satisfies LoginResponse);
          return;
        }

        res.status(401).json({
          ok: false,
          message: 'Invalid username or password.',
          matchedUsers: [],
          trace,
        } satisfies LoginResponse);
        return;
      } catch (err) {
        const executionMs = Number((performance.now() - start).toFixed(2));
        const errorMessage = err instanceof Error ? err.message : 'SQL execution error';
        res.status(400).json({
          ok: false,
          message: `Database error: ${errorMessage}`,
          trace: {
            mode,
            sqlPreview: rawSql,
            rowCount: 0,
            executionMs,
            injectionDetected,
            sqlError: errorMessage,
          },
        } satisfies LoginResponse);
        return;
      }
    }

    // Secure parameterized query mode
    const parameterizedSql =
      'SELECT id, username, password_hash, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username = ?';
    try {
      const stmt = db.prepare(parameterizedSql);
      stmt.bind([username]);

      let matched: (UserRecord & { password_hash: string }) | null = null;
      if (stmt.step()) {
        const row = stmt.getAsObject();
        matched = {
          id: Number(row.id),
          username: String(row.username),
          password_hash: String(row.password_hash),
          full_name: String(row.full_name),
          email: String(row.email),
          department: String(row.department),
          role: String(row.role),
          joined_year: Number(row.joined_year),
          status: String(row.status),
          bio: String(row.bio),
          student_code: String(row.student_code),
        };
      }
      stmt.free();

      const valid = matched ? verifyPassword(password, matched.password_hash) : false;
      const executionMs = Number((performance.now() - start).toFixed(2));
      const trace: QueryTrace = {
        mode,
        sqlPreview: parameterizedSql,
        boundParams: [username],
        rowCount: valid && matched ? 1 : 0,
        executionMs,
        injectionDetected,
      };

      if (!valid || !matched) {
        res.status(401).json({
          ok: false,
          message: injectionDetected
            ? 'Login rejected. Parameterized query treated SQL syntax in input as literal text.'
            : 'Invalid username or password.',
          trace,
        } satisfies LoginResponse);
        return;
      }

      const { password_hash: _omitted, ...safeUser } = matched;
      const token = signToken({
        id: safeUser.id,
        username: safeUser.username,
        role: safeUser.role,
      });

      res.json({
        ok: true,
        message: `Verified sign-in as ${safeUser.full_name}.`,
        token,
        user: safeUser,
        matchedUsers: [safeUser],
        trace,
      } satisfies LoginResponse);
    } catch (err) {
      const executionMs = Number((performance.now() - start).toFixed(2));
      const errorMessage = err instanceof Error ? err.message : 'Query execution error';
      res.status(500).json({
        ok: false,
        message: 'Unexpected database error.',
        trace: {
          mode,
          sqlPreview: parameterizedSql,
          boundParams: [username],
          rowCount: 0,
          executionMs,
          injectionDetected,
          sqlError: errorMessage,
        },
      } satisfies LoginResponse);
    }
  });

  app.get('/api/users/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const mode: SecurityMode = req.query.mode === 'secure' ? 'secure' : 'vulnerable';
    const start = performance.now();
    const injectionDetected = detectSqliPattern([q]);

    if (mode === 'vulnerable') {
      const rawSql = `SELECT id, username, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username LIKE '%${q}%' OR full_name LIKE '%${q}%' OR email LIKE '%${q}%' OR department LIKE '%${q}%'`;
      try {
        const results = db.exec(rawSql);
        const users = mapExecResultsToUsers(results);
        const executionMs = Number((performance.now() - start).toFixed(2));
        res.json({
          ok: true,
          message:
            users.length === 0
              ? 'No matching user records found.'
              : `Returned ${users.length} record${users.length === 1 ? '' : 's'}.`,
          users,
          trace: {
            mode,
            sqlPreview: rawSql,
            rowCount: users.length,
            executionMs,
            injectionDetected,
          },
        } satisfies SearchResponse);
        return;
      } catch (err) {
        const executionMs = Number((performance.now() - start).toFixed(2));
        const errorMessage = err instanceof Error ? err.message : 'SQL syntax error';
        res.status(400).json({
          ok: false,
          message: `SQL Error: ${errorMessage}`,
          users: [],
          trace: {
            mode,
            sqlPreview: rawSql,
            rowCount: 0,
            executionMs,
            injectionDetected,
            sqlError: errorMessage,
          },
        } satisfies SearchResponse);
        return;
      }
    }

    // Secure parameterized search
    const parameterizedSql =
      'SELECT id, username, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username LIKE ? OR full_name LIKE ? OR email LIKE ? OR department LIKE ? ORDER BY id ASC';
    const likeTerm = `%${q}%`;
    try {
      const stmt = db.prepare(parameterizedSql);
      stmt.bind([likeTerm, likeTerm, likeTerm, likeTerm]);
      const users: UserRecord[] = [];
      while (stmt.step()) {
        const row = stmt.getAsObject();
        users.push({
          id: Number(row.id),
          username: String(row.username),
          full_name: String(row.full_name),
          email: String(row.email),
          department: String(row.department),
          role: String(row.role),
          joined_year: Number(row.joined_year),
          status: String(row.status),
          bio: String(row.bio),
          student_code: String(row.student_code),
        });
      }
      stmt.free();

      const executionMs = Number((performance.now() - start).toFixed(2));
      res.json({
        ok: true,
        message:
          users.length === 0
            ? injectionDetected
              ? 'No users matched literal search string (SQL injection neutralized).'
              : 'No matching user records found.'
            : `Returned ${users.length} record${users.length === 1 ? '' : 's'}.`,
        users,
        trace: {
          mode,
          sqlPreview: parameterizedSql,
          boundParams: [likeTerm, likeTerm, likeTerm, likeTerm],
          rowCount: users.length,
          executionMs,
          injectionDetected,
        },
      } satisfies SearchResponse);
    } catch (err) {
      const executionMs = Number((performance.now() - start).toFixed(2));
      const errorMessage = err instanceof Error ? err.message : 'Query error';
      res.status(500).json({
        ok: false,
        message: 'Unexpected database error.',
        users: [],
        trace: {
          mode,
          sqlPreview: parameterizedSql,
          boundParams: [likeTerm, likeTerm, likeTerm, likeTerm],
          rowCount: 0,
          executionMs,
          injectionDetected,
          sqlError: errorMessage,
        },
      } satisfies SearchResponse);
    }
  });

  app.post('/api/register', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const fullName = typeof req.body?.full_name === 'string' ? req.body.full_name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const department =
      typeof req.body?.department === 'string' && req.body.department.trim()
        ? req.body.department.trim()
        : 'Computer Science';
    const role =
      typeof req.body?.role === 'string' && req.body.role.trim() ? req.body.role.trim() : 'Student';
    const bio =
      typeof req.body?.bio === 'string' && req.body.bio.trim()
        ? req.body.bio.trim()
        : 'Registered via the SQLi Security Lab registration portal.';

    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
      res.status(400).json({
        ok: false,
        message: 'Username must be 3 to 30 alphanumeric, dot, dash, or underscore characters.',
      } satisfies RegisterResponse);
      return;
    }
    if (password.length < 4) {
      res.status(400).json({
        ok: false,
        message: 'Password must be at least 4 characters long.',
      } satisfies RegisterResponse);
      return;
    }
    if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({
        ok: false,
        message: 'Full name and a valid email address are required.',
      } satisfies RegisterResponse);
      return;
    }

    const start = performance.now();
    const checkStmt = db.prepare('SELECT id FROM users WHERE username = ?');
    checkStmt.bind([username]);
    const exists = checkStmt.step();
    checkStmt.free();
    if (exists) {
      res.status(409).json({
        ok: false,
        message: `Username "${username}" is already registered.`,
      } satisfies RegisterResponse);
      return;
    }

    const joinedYear = 2026;
    const studentCode = `LAB-${joinedYear}-${String(Math.floor(100 + Math.random() * 900))}`;
    const insertSql =
      'INSERT INTO users (username, password, password_hash, full_name, email, department, role, joined_year, status, bio, student_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    const passwordHash = hashPassword(password);

    const insertStmt = db.prepare(insertSql);
    insertStmt.run([
      username,
      password,
      passwordHash,
      fullName,
      email,
      department,
      role,
      joinedYear,
      'Active',
      bio,
      studentCode,
    ]);
    insertStmt.free();

    const fetchStmt = db.prepare(
      'SELECT id, username, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username = ?',
    );
    fetchStmt.bind([username]);
    fetchStmt.step();
    const obj = fetchStmt.getAsObject();
    fetchStmt.free();

    const newUser: UserRecord = {
      id: Number(obj.id),
      username: String(obj.username),
      full_name: String(obj.full_name),
      email: String(obj.email),
      department: String(obj.department),
      role: String(obj.role),
      joined_year: Number(obj.joined_year),
      status: String(obj.status),
      bio: String(obj.bio),
      student_code: String(obj.student_code),
    };

    const token = signToken({
      id: newUser.id,
      username: newUser.username,
      role: newUser.role,
    });
    const executionMs = Number((performance.now() - start).toFixed(2));

    res.status(201).json({
      ok: true,
      message: `Registered ${newUser.full_name} (@${newUser.username}). You can now search for this record in the User Directory.`,
      user: newUser,
      token,
      trace: {
        mode: 'secure',
        sqlPreview: insertSql,
        boundParams: [
          username,
          '***',
          '[scrypt-hash]',
          fullName,
          email,
          department,
          role,
          String(joinedYear),
          'Active',
          bio,
          studentCode,
        ],
        rowCount: 1,
        executionMs,
        injectionDetected: false,
      },
    } satisfies RegisterResponse);
  });

  app.post('/api/lab/reset', (_req, res) => {
    try {
      db.close();
    } catch {
      // Ignore close error if table was dropped
    }
    db = createSeededDatabase();
    res.json({
      ok: true,
      message: 'Lab SQLite database restored to initial 8 users and audit_secrets table.',
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await import('vite');
    const viteServer = await vite.createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SQLi Security Lab running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
