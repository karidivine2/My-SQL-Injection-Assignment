import { ArrowRight } from 'lucide-react';

interface GuidePageProps {
  onTryLoginPayload: (username: string, password: string) => void;
  onTrySearchPayload: (query: string) => void;
}

export function GuidePage({ onTryLoginPayload, onTrySearchPayload }: GuidePageProps) {
  return (
    <div className="space-y-8 max-w-5xl">
      <div className="max-w-3xl space-y-2">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950 text-balance">
          04. SQL Injection Assignment Guide
        </h1>
        <p className="text-slate-600 text-[15px] leading-relaxed">
          A practical walkthrough of how string concatenation enables authentication bypass and
          unauthorized data extraction—and how parameterized queries prevent both attack vectors.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="space-y-1 pb-3 border-b border-slate-100">
            <span className="text-xs font-medium text-red-700">
              Attack Surface 01 · Login Authentication
            </span>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Comment & Tautology Bypass
            </h2>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            When login input is interpolated directly into SQL, closing the single quote and
            appending a SQL comment (<code className="font-mono text-slate-900">--</code>) discards
            the password check entirely.
          </p>

          <pre className="bg-slate-950 text-slate-100 rounded-lg p-3.5 font-mono text-xs overflow-x-auto">
            <code>{`SELECT * FROM users\nWHERE username = 'admin' --' AND password = '...'`}</code>
          </pre>

          <button
            type="button"
            onClick={() => onTryLoginPayload("admin' --", 'ignored-password')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline cursor-pointer"
          >
            <span>Test bypass on Login Portal</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="space-y-1 pb-3 border-b border-slate-100">
            <span className="text-xs font-medium text-red-700">
              Attack Surface 02 · User Search
            </span>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              UNION-Based Table Extraction
            </h2>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            Because the user search endpoint returns 10 columns in Vulnerable mode, an attacker can
            append a <code className="font-mono text-slate-900">UNION SELECT</code> with 10
            matching columns to read <code className="font-mono text-slate-900">sqlite_master</code>{' '}
            or hidden tables such as <code className="font-mono text-slate-900">audit_secrets</code>.
          </p>

          <pre className="bg-slate-950 text-slate-100 rounded-lg p-3.5 font-mono text-xs overflow-x-auto">
            <code>{`' UNION SELECT id, actor, action, secret_note,\n  recorded_at, 'Audit', 2026, 'Restricted',\n  secret_note, 'AUDIT-' || id FROM audit_secrets --`}</code>
          </pre>

          <button
            type="button"
            onClick={() =>
              onTrySearchPayload(
                "' UNION SELECT id, actor, action, secret_note, recorded_at, 'Audit Secret', 2026, 'Restricted', secret_note, 'AUDIT-' || id FROM audit_secrets --",
              )
            }
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline cursor-pointer"
          >
            <span>Run extraction on User Directory</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="pb-3 border-b border-slate-100">
          <span className="text-xs font-medium text-emerald-700">
            Remediation · Defense in Depth
          </span>
          <h2 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
            Why Parameterized Queries Eliminate SQL Injection
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-600 leading-relaxed">
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">1. Separate Code from Data</h3>
            <p>
              Prepared statements compile the SQL syntax tree using{' '}
              <code className="font-mono text-slate-900">?</code> placeholders before any user input
              is bound. Characters like <code className="font-mono text-slate-900">&apos;</code> or{' '}
              <code className="font-mono text-slate-900">--</code> are treated strictly as string
              data, never SQL syntax.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">2. Hash Passwords with Salt</h3>
            <p>
              In Safe Parameterized mode, authentication queries only look up the record by{' '}
              <code className="font-mono text-slate-900">username = ?</code> and verify the password
              in application code using <code className="font-mono text-slate-900">scrypt</code> and
              constant-time comparison.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
