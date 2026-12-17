import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { BookUser, Mail, Search, UserCheck, X } from 'lucide-react';
import type { QueryTrace, SearchResponse, SecurityMode, UserRecord } from '../types';
import { QueryInspector } from './QueryInspector';

interface DirectoryPageProps {
  mode: SecurityMode;
  initialQuery?: string;
}

const SEARCH_PRESETS = [
  {
    label: 'All Registered Users',
    query: '',
  },
  {
    label: 'Search "ada"',
    query: 'ada',
  },
  {
    label: "Boolean Dump (' OR '1'='1)",
    query: "' OR '1'='1",
  },
  {
    label: 'Schema Discovery (sqlite_master)',
    query:
      "' UNION SELECT 1, name, sql, 'sqlite_master', 'Schema', 'Table', 2026, 'Active', type, tbl_name FROM sqlite_master --",
  },
  {
    label: 'Extract Audit Secrets Table',
    query:
      "' UNION SELECT id, actor, action, secret_note, recorded_at, 'Audit Secret', 2026, 'Restricted', secret_note, 'AUDIT-' || id FROM audit_secrets --",
  },
];

export function DirectoryPage({ mode, initialQuery = '' }: DirectoryPageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [trace, setTrace] = useState<QueryTrace | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const liveSqlPreview =
    mode === 'vulnerable'
      ? `SELECT id, username, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username LIKE '%${query}%' OR full_name LIKE '%${query}%' OR email LIKE '%${query}%' OR department LIKE '%${query}%'`
      : 'SELECT id, username, full_name, email, department, role, joined_year, status, bio, student_code FROM users WHERE username LIKE ? OR full_name LIKE ? OR email LIKE ? OR department LIKE ? ORDER BY id ASC';

  const liveParams =
    mode === 'secure'
      ? [`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`]
      : undefined;

  async function executeSearch(searchTerm: string, activeMode: SecurityMode) {
    setIsLoading(true);
    setHasError(false);
    try {
      const params = new URLSearchParams({
        q: searchTerm,
        mode: activeMode,
      });
      const response = await fetch(`/api/users/search?${params.toString()}`);
      const data = (await response.json()) as SearchResponse;
      setTrace(data.trace);
      setStatusMessage(data.message);
      setUsers(data.users);
      setHasError(!data.ok);
      setSelectedUser((prev) => {
        if (!data.users.length) return null;
        if (prev) {
          const stillPresent = data.users.find(
            (u) => u.username === prev.username && u.id === prev.id,
          );
          if (stillPresent) return stillPresent;
        }
        return data.users[0];
      });
    } catch {
      setHasError(true);
      setUsers([]);
      setSelectedUser(null);
      setStatusMessage('Failed to execute directory search request.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    setQuery(initialQuery);
    void executeSearch(initialQuery, mode);
    // Re-run whenever execution mode or external preset query changes
  }, [mode, initialQuery]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void executeSearch(query, mode);
  }

  function handlePreset(presetQuery: string) {
    setQuery(presetQuery);
    void executeSearch(presetQuery, mode);
  }

  function handleClear() {
    setQuery('');
    void executeSearch('', mode);
  }

  return (
    <div className="space-y-8">
      <div className="max-w-3xl space-y-2">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950 text-balance">
          02. Registered User Directory
        </h1>
        <p className="text-slate-600 text-[15px] leading-relaxed">
          Search registered users by username, full name, email, or department and select any record
          to inspect their full profile details. Try standard lookups or test UNION-based SQL
          injection payloads in Vulnerable mode.
        </p>
      </div>

      {/* Search Bar & Preset Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search registered users"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by username, name, email, department, or SQL payload..."
              className="w-full min-h-[44px] pl-10 pr-10 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:border-blue-600"
            />
            {query && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {isLoading ? 'Searching...' : 'Search Users'}
          </button>
        </form>

        <div className="pt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Query Presets:
          </span>
          {SEARCH_PRESETS.map((preset) => {
            const active = query === preset.query;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => handlePreset(preset.query)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Directory Table + Selected User Detail & SQL Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Registered User Results Table */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <BookUser className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Matching User Records
              </h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {users.length} {users.length === 1 ? 'result' : 'results'}
            </span>
          </div>

          {isLoading ? (
            <div className="p-6 space-y-3" aria-busy="true">
              {[0, 1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="h-10 bg-slate-100 rounded animate-pulse"
                />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-900">
                {hasError ? 'SQL Query Failed' : 'No Matching Users Found'}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                {statusMessage ||
                  'Try searching for a partial name such as "ada", a department like "Security", or clear the filter to view all registered users.'}
              </p>
              <button
                type="button"
                onClick={handleClear}
                className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Show All Registered Users
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-600">
                    <th className="py-3 pl-6 pr-3">ID</th>
                    <th className="py-3 px-3">Name & Username</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 pl-3 pr-6 text-right">Year</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((user, index) => {
                    const isSelected =
                      selectedUser?.id === user.id &&
                      selectedUser?.username === user.username;
                    return (
                      <tr
                        key={`${user.id}-${user.username}-${index}`}
                        onClick={() => setSelectedUser(user)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedUser(user);
                          }
                        }}
                        className={`cursor-pointer transition-colors duration-100 focus-visible:outline-none focus-visible:bg-blue-50 ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 pl-6 pr-3 font-mono tabular-nums text-xs text-slate-500">
                          {user.id}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-slate-900 truncate max-w-[200px]">
                            {user.full_name}
                          </div>
                          <div className="font-mono text-xs text-slate-500 truncate max-w-[200px]">
                            @{user.username}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-700">
                          {user.department}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600">
                          {user.role}
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right font-mono tabular-nums text-xs text-slate-600">
                          {user.joined_year}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right: Selected User Detail View + Live SQL Query Inspector */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Registered User Details
                </h2>
              </div>
              {selectedUser && (
                <span className="font-mono tabular-nums text-xs text-slate-500">
                  {selectedUser.student_code}
                </span>
              )}
            </div>

            {selectedUser ? (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h3 className="font-display text-xl font-bold text-slate-950">
                    {selectedUser.full_name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono text-slate-700">@{selectedUser.username}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedUser.role}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedUser.status}</span>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 pt-4 border-t border-slate-100 text-sm">
                  <div className="col-span-2">
                    <dt className="text-xs font-medium text-slate-500">Email Address</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 text-slate-900 font-mono text-xs break-all">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <span>{selectedUser.email}</span>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-slate-500">Department</dt>
                    <dd className="mt-0.5 text-xs font-medium text-slate-900">
                      {selectedUser.department}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-slate-500">Enrollment / Joined</dt>
                    <dd className="mt-0.5 font-mono tabular-nums text-xs font-medium text-slate-900">
                      {selectedUser.joined_year}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-slate-500">Record ID</dt>
                    <dd className="mt-0.5 font-mono tabular-nums text-xs text-slate-900">
                      {selectedUser.id}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-slate-500">Directory Code</dt>
                    <dd className="mt-0.5 font-mono tabular-nums text-xs text-slate-900">
                      {selectedUser.student_code}
                    </dd>
                  </div>

                  <div className="col-span-2 pt-2 border-t border-slate-100">
                    <dt className="text-xs font-medium text-slate-500">Profile Notes / Bio</dt>
                    <dd className="mt-1 text-xs leading-relaxed text-slate-700 break-words">
                      {selectedUser.bio}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-6 text-center">
                Select a user record from the table to view full registration details.
              </p>
            )}
          </section>

          <QueryInspector
            title="Directory Search Query Trace"
            mode={mode}
            liveSqlPreview={liveSqlPreview}
            liveParams={liveParams}
            trace={trace}
          />
        </div>
      </div>
    </div>
  );
}
