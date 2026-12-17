import { useState } from 'react';
import { RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AppPage, SecurityMode, UserRecord } from './types';
import { DirectoryPage } from './components/DirectoryPage';
import { GuidePage } from './components/GuidePage';
import { LoginPage } from './components/LoginPage';
import { RegisterPage } from './components/RegisterPage';
import { TopBar } from './components/TopBar';

export default function App() {
  const [activePage, setActivePage] = useState<AppPage>('login');
  const [mode, setMode] = useState<SecurityMode>('vulnerable');
  const [currentUser, setCurrentUser] = useState<UserRecord | null>(null);
  const [_sessionToken, setSessionToken] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const [loginPrefill, setLoginPrefill] = useState<{
    username: string;
    password: string;
    key: number;
  }>({ username: '', password: '', key: 0 });

  const [directoryPrefill, setDirectoryPrefill] = useState<{
    query: string;
    key: number;
  }>({ query: '', key: 0 });

  function handleLoginSuccess(user: UserRecord, token: string) {
    setCurrentUser(user);
    setSessionToken(token);
  }

  function handleLogout() {
    setCurrentUser(null);
    setSessionToken(null);
    setActivePage('login');
    setBannerMessage('Signed out of the active session.');
  }

  async function handleResetDb() {
    setIsResetting(true);
    setBannerMessage(null);
    try {
      const res = await fetch('/api/lab/reset', { method: 'POST' });
      const data = (await res.json()) as { ok: boolean; message: string };
      setCurrentUser(null);
      setSessionToken(null);
      setDirectoryPrefill((prev) => ({ query: '', key: prev.key + 1 }));
      setBannerMessage(data.message);
    } catch {
      setBannerMessage('Could not reset the database. Please try again.');
    } finally {
      setIsResetting(false);
    }
  }

  function handleTryLoginPayload(username: string, password: string) {
    setLoginPrefill((prev) => ({ username, password, key: prev.key + 1 }));
    setActivePage('login');
  }

  function handleTrySearchPayload(query: string) {
    setDirectoryPrefill((prev) => ({ query, key: prev.key + 1 }));
    setActivePage('directory');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <TopBar
        activePage={activePage}
        onNavigate={(page) => {
          setBannerMessage(null);
          setActivePage(page);
        }}
        currentUser={currentUser}
        onLogout={handleLogout}
        onResetDb={handleResetDb}
        isResetting={isResetting}
      />

      {/* Lab Workspace Toolbar (below header per Top Bar Contract) */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-600">
              Query Execution Mode
            </span>
            <div
              role="group"
              aria-label="SQL Execution Mode"
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200"
            >
              <button
                type="button"
                onClick={() => setMode('vulnerable')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'vulnerable'
                    ? 'bg-red-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Vulnerable Mode</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('secure')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'secure'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Safe Parameterized</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <span>Signed in as</span>
                <span className="font-semibold text-slate-900">
                  {currentUser.full_name}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-700">
                  @{currentUser.username}
                </span>
              </div>
            ) : (
              <span>No active user session</span>
            )}

            {currentUser && (
              <button
                type="button"
                onClick={handleResetDb}
                disabled={isResetting}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{isResetting ? 'Resetting...' : 'Reset DB'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-6">
        {bannerMessage && (
          <div
            role="status"
            className="bg-white border border-slate-200 rounded-lg px-4 py-3 text-xs text-slate-700 flex items-center justify-between gap-4"
          >
            <span>{bannerMessage}</span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="text-slate-500 hover:text-slate-900 font-medium cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {activePage === 'login' && (
          <LoginPage
            key={`login-${loginPrefill.key}`}
            mode={mode}
            currentUser={currentUser}
            onLoginSuccess={handleLoginSuccess}
            onNavigateDirectory={() => setActivePage('directory')}
            onNavigateRegister={() => setActivePage('register')}
            initialUsername={loginPrefill.username}
            initialPassword={loginPrefill.password}
          />
        )}

        {activePage === 'directory' && (
          <DirectoryPage
            key={`directory-${directoryPrefill.key}`}
            mode={mode}
            initialQuery={directoryPrefill.query}
          />
        )}

        {activePage === 'register' && (
          <RegisterPage
            onRegistered={handleLoginSuccess}
            onSearchRegisteredUser={(username) => handleTrySearchPayload(username)}
          />
        )}

        {activePage === 'guide' && (
          <GuidePage
            onTryLoginPayload={handleTryLoginPayload}
            onTrySearchPayload={handleTrySearchPayload}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>SQLi Security Lab · Isolated In-Memory SQLite Sandbox</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActivePage('login')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Login Portal
            </button>
            <button
              type="button"
              onClick={() => setActivePage('directory')}
              className="hover:text-slate-900 cursor-pointer"
            >
              User Directory
            </button>
            <button
              type="button"
              onClick={() => setActivePage('guide')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Assignment Guide
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
