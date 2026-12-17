import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, CheckCircle2, KeyRound, Lock, ShieldAlert, User } from 'lucide-react';
import type { LoginResponse, QueryTrace, SecurityMode, UserRecord } from '../types';
import { QueryInspector } from './QueryInspector';

interface LoginPageProps {
  mode: SecurityMode;
  currentUser: UserRecord | null;
  onLoginSuccess: (user: UserRecord, token: string) => void;
  onNavigateDirectory: () => void;
  onNavigateRegister: () => void;
  initialUsername?: string;
  initialPassword?: string;
}

const LOGIN_PRESETS = [
  {
    label: 'Valid Student Login',
    username: 'alovelace',
    password: 'analytical-1843',
    note: 'Standard credential verification',
  },
  {
    label: "Comment Bypass (admin' --)",
    username: "admin' --",
    password: 'wrong-password',
    note: 'Terminates password check with SQL comment',
  },
  {
    label: "Tautology Bypass (' OR '1'='1)",
    username: "' OR '1'='1",
    password: "' OR '1'='1",
    note: 'Forces WHERE clause to always evaluate true',
  },
];

export function LoginPage({
  mode,
  currentUser,
  onLoginSuccess,
  onNavigateDirectory,
  onNavigateRegister,
  initialUsername = '',
  initialPassword = '',
}: LoginPageProps) {
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState(initialPassword);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    matchedUsers?: UserRecord[];
  } | null>(null);
  const [trace, setTrace] = useState<QueryTrace | null>(null);

  const liveSqlPreview =
    mode === 'vulnerable'
      ? `SELECT id, username, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username = '${username}' AND password = '${password}'`
      : 'SELECT id, username, password_hash, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username = ?';

  const liveParams = mode === 'secure' ? [username] : undefined;

  async function submitLogin(targetUsername: string, targetPassword: string) {
    setIsSubmitting(true);
    setFeedback(null);
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: targetUsername,
          password: targetPassword,
          mode,
        }),
      });
      const data = (await response.json()) as LoginResponse;
      setTrace(data.trace);
      setFeedback({
        ok: data.ok,
        message: data.message,
        matchedUsers: data.matchedUsers,
      });

      if (data.ok && data.user && data.token) {
        onLoginSuccess(data.user, data.token);
      }
    } catch {
      setFeedback({
        ok: false,
        message: 'Could not reach the authentication server. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitLogin(username, password);
  }

  function applyPreset(presetUsername: string, presetPassword: string) {
    setUsername(presetUsername);
    setPassword(presetPassword);
    void submitLogin(presetUsername, presetPassword);
  }

  return (
    <div className="space-y-8">
      <div className="max-w-3xl space-y-2">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950 text-balance">
          01. Authentication Portal
        </h1>
        <p className="text-slate-600 text-[15px] leading-relaxed">
          Sign in with a registered account or test classic SQL injection bypass payloads against the
          live SQLite database. Switch between Vulnerable and Safe Parameterized modes above to
          compare execution behavior.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Login Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                User Sign In
              </h2>
            </div>
            <button
              type="button"
              onClick={onNavigateRegister}
              className="text-xs font-medium text-blue-700 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Register new user
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-username" className="block text-sm font-medium text-slate-700">
                Username
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setTrace(null);
                  }}
                  placeholder="e.g. alovelace or admin' --"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:border-blue-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type="text"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setTrace(null);
                  }}
                  placeholder="Enter password or SQL payload"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:border-blue-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {isSubmitting ? 'Executing Query...' : 'Sign In'}
            </button>
          </form>

          {feedback && (
            <div
              role="status"
              className={`p-4 rounded-lg border text-sm space-y-3 ${
                feedback.ok
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  : 'bg-red-50/70 border-red-200 text-red-950'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {feedback.ok ? (
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldAlert
                    className="w-4 h-4 text-red-700 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-1">
                  <p className="font-semibold">
                    {feedback.ok ? 'Authentication Succeeded' : 'Authentication Failed'}
                  </p>
                  <p className="text-xs leading-relaxed opacity-90">{feedback.message}</p>
                </div>
              </div>

              {feedback.ok && currentUser && (
                <div className="pt-3 border-t border-emerald-200/80 flex items-center justify-between gap-4">
                  <div className="text-xs text-emerald-900">
                    <span className="font-semibold">{currentUser.full_name}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{currentUser.role}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateDirectory}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>View User Directory</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Assignment Test Presets */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <p className="text-xs font-semibold text-slate-700">
              Quick Assignment Payloads
            </p>
            <div className="space-y-2">
              {LOGIN_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.username, preset.password)}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors duration-150 cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {preset.label}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{preset.note}</p>
                  </div>
                  <span className="text-xs font-medium text-blue-700 whitespace-nowrap shrink-0">
                    Run
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Seeded sample credentials note */}
          <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
            <p className="font-medium text-slate-700">Sample Seeded Accounts</p>
            <p className="font-mono">alovelace / analytical-1843</p>
            <p className="font-mono">ghopper / compiler-1952</p>
            <p className="font-mono">admin / campus-admin-904</p>
          </div>
        </div>

        {/* Right Column: Live SQL Query Inspector + Matched Rows */}
        <div className="lg:col-span-7 space-y-6">
          <QueryInspector
            title="Login Query Execution Trace"
            mode={mode}
            liveSqlPreview={liveSqlPreview}
            liveParams={liveParams}
            trace={trace}
          />

          {feedback?.matchedUsers && feedback.matchedUsers.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Returned Rows from Login Query
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {feedback.matchedUsers.length}{' '}
                  {feedback.matchedUsers.length === 1 ? 'record' : 'records'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">ID</th>
                      <th className="py-2.5 pr-4">Username</th>
                      <th className="py-2.5 pr-4">Full Name</th>
                      <th className="py-2.5 pr-4">Role</th>
                      <th className="py-2.5">Department</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {feedback.matchedUsers.map((user, idx) => (
                      <tr key={`${user.id}-${user.username}-${idx}`} className="h-10">
                        <td className="py-2 pr-4 font-mono tabular-nums text-xs text-slate-500">
                          {user.id}
                        </td>
                        <td className="py-2 pr-4 font-mono text-xs font-medium text-slate-900">
                          {user.username}
                        </td>
                        <td className="py-2 pr-4 text-slate-800">{user.full_name}</td>
                        <td className="py-2 pr-4 text-slate-600">{user.role}</td>
                        <td className="py-2 text-slate-600">{user.department}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
