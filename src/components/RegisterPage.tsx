import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, CheckCircle2, ShieldAlert, UserPlus } from 'lucide-react';
import type { QueryTrace, RegisterResponse, UserRecord } from '../types';
import { QueryInspector } from './QueryInspector';

interface RegisterPageProps {
  onRegistered: (user: UserRecord, token: string) => void;
  onSearchRegisteredUser: (username: string) => void;
}

export function RegisterPage({
  onRegistered,
  onSearchRegisteredUser,
}: RegisterPageProps) {
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [role, setRole] = useState('Student');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    user?: UserRecord;
  } | null>(null);
  const [trace, setTrace] = useState<QueryTrace | null>(null);

  const liveSqlPreview =
    'INSERT INTO users (username, password, password_hash, full_name, email, department, role, joined_year, status, bio, student_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedback(null);
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          password,
          full_name: fullName,
          email,
          department,
          role,
          bio,
        }),
      });
      const data = (await response.json()) as RegisterResponse;
      if (data.trace) setTrace(data.trace);
      setFeedback({
        ok: data.ok,
        message: data.message,
        user: data.user,
      });

      if (data.ok && data.user && data.token) {
        onRegistered(data.user, data.token);
      }
    } catch {
      setFeedback({
        ok: false,
        message: 'Could not reach registration endpoint.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="max-w-3xl space-y-2">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950 text-balance">
          03. Register New User
        </h1>
        <p className="text-slate-600 text-[15px] leading-relaxed">
          Create a new registered user in the SQLite database using a parameterized INSERT
          statement. Once registered, look up the new user on the User Directory page or sign in on
          the Login Portal.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
            <UserPlus className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Account Registration Form
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="reg-username" className="block text-sm font-medium text-slate-700">
                Username
              </label>
              <input
                id="reg-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. dknuth"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-fullname" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="reg-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Donald Knuth"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="d.knuth@northbridge.edu"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-department" className="block text-sm font-medium text-slate-700">
                Department
              </label>
              <input
                id="reg-department"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-role" className="block text-sm font-medium text-slate-700">
                Role
              </label>
              <select
                id="reg-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <option value="Student">Student</option>
                <option value="Graduate Fellow">Graduate Fellow</option>
                <option value="Faculty">Faculty</option>
                <option value="Researcher">Researcher</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="reg-bio" className="block text-sm font-medium text-slate-700">
                Academic Bio / Notes
              </label>
              <textarea
                id="reg-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Research interests or coursework focus..."
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isSubmitting ? 'Registering User...' : 'Create Registered User'}
          </button>

          {feedback && (
            <div
              role="status"
              className={`p-4 rounded-lg border text-sm space-y-2.5 ${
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
                <p className="text-xs leading-relaxed">{feedback.message}</p>
              </div>

              {feedback.ok && feedback.user && (
                <button
                  type="button"
                  onClick={() => onSearchRegisteredUser(feedback.user!.username)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:underline cursor-pointer"
                >
                  <span>Search @{feedback.user.username} in Directory</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </form>

        <div className="lg:col-span-6">
          <QueryInspector
            title="Registration Parameterized Statement"
            mode="secure"
            liveSqlPreview={liveSqlPreview}
            liveParams={
              username
                ? [username, '***', '[scrypt-hash]', fullName, email, department, role]
                : undefined
            }
            trace={trace}
          />
        </div>
      </div>
    </div>
  );
}
