import { AlertTriangle, ShieldAlert, ShieldCheck, Terminal } from 'lucide-react';
import type { QueryTrace, SecurityMode } from '../types';

interface QueryInspectorProps {
  title: string;
  mode: SecurityMode;
  liveSqlPreview: string;
  liveParams?: string[];
  trace: QueryTrace | null;
}

export function QueryInspector({
  title,
  mode,
  liveSqlPreview,
  liveParams,
  trace,
}: QueryInspectorProps) {
  const activeMode = trace ? trace.mode : mode;
  const displayedSql = trace ? trace.sqlPreview : liveSqlPreview;
  const displayedParams = trace ? trace.boundParams : liveParams;

  return (
    <section
      aria-label={title}
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            {title}
          </h2>
        </div>

        {activeMode === 'vulnerable' ? (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Vulnerable String Concatenation</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Safe Parameterized Statement</span>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>{trace ? 'Last Executed SQL Statement' : 'Live SQL Preview'}</span>
          {trace && (
            <div className="flex items-center gap-2 font-mono tabular-nums text-slate-600">
              <span>
                {trace.rowCount} {trace.rowCount === 1 ? 'row' : 'rows'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{trace.executionMs.toFixed(2)} ms</span>
            </div>
          )}
        </div>

        <pre className="bg-slate-950 text-slate-100 rounded-lg p-4 overflow-x-auto font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-all">
          <code>{displayedSql}</code>
        </pre>

        {displayedParams && displayedParams.length > 0 && (
          <div className="pt-1 space-y-1.5">
            <p className="text-xs font-medium text-slate-600">
              Bound Parameter Values (treated strictly as literal data)
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 font-mono text-xs text-slate-800 overflow-x-auto">
              {JSON.stringify(displayedParams)}
            </div>
          </div>
        )}
      </div>

      {trace?.injectionDetected && (
        <div
          className={`pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs leading-relaxed ${
            activeMode === 'vulnerable' ? 'text-red-700' : 'text-emerald-800'
          }`}
        >
          {activeMode === 'vulnerable' ? (
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <p>
            {activeMode === 'vulnerable'
              ? 'SQL control tokens (quotes, boolean operators, UNION, or comments) altered the executed query structure.'
              : 'SQL syntax in user input was bound as a literal parameter value and could not alter the query structure.'}
          </p>
        </div>
      )}

      {trace?.sqlError && (
        <div className="pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-amber-800 leading-relaxed">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
          <div>
            <p className="font-semibold text-amber-900">SQLite Execution Error</p>
            <p className="font-mono mt-1 break-all">{trace.sqlError}</p>
          </div>
        </div>
      )}
    </section>
  );
}
