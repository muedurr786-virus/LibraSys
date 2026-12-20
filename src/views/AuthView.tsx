import { BookOpen, Check, Eye, EyeOff, Minus, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { api } from '../api';
import { AuthSessionResponse } from '../types';

interface AuthViewProps {
  needsSetup: boolean;
  envAdminConfigured: boolean;
  onAuthenticated: (session: AuthSessionResponse, isFirstSetup?: boolean) => void;
}

const PERMISSION_ROWS: { label: string; admin: 'yes' | 'no' | 'na'; student: 'yes' | 'no'; teacher: 'yes' | 'no' }[] = [
  { label: 'Create student & teacher IDs', admin: 'yes', student: 'no', teacher: 'no' },
  { label: 'Add, edit, and delete books', admin: 'yes', student: 'no', teacher: 'no' },
  { label: 'Delete any member account', admin: 'yes', student: 'no', teacher: 'no' },
  { label: 'View dashboard & stats', admin: 'yes', student: 'yes', teacher: 'yes' },
  { label: 'Browse & search books', admin: 'yes', student: 'yes', teacher: 'yes' },
  { label: 'Edit own information', admin: 'yes', student: 'yes', teacher: 'yes' },
  { label: 'Delete own account', admin: 'na', student: 'yes', teacher: 'yes' },
];

function PermissionCell({ value }: { value: 'yes' | 'no' | 'na' }) {
  if (value === 'yes') {
    return (
      <span className="inline-flex items-center justify-center text-[#22c55e]" aria-label="Allowed">
        <Check className="h-4 w-4 stroke-[2.25]" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center text-[#4a556a]" aria-label={value === 'na' ? 'Not applicable' : 'Restricted'}>
      <Minus className="h-4 w-4" />
    </span>
  );
}

export function AuthView({ needsSetup, envAdminConfigured, onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'setup'>('login');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [setupName, setSetupName] = useState('Administrator');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const showingSetup = needsSetup && mode === 'setup';

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!loginId.trim() || !password) {
      setError('Enter both your User ID and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const session = await api.login({ loginId: loginId.trim(), password });
      onAuthenticated(session, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSetup(e: FormEvent) {
    e.preventDefault();
    if (setupPassword.length < 4) {
      setError('Admin password must be at least 4 characters.');
      return;
    }
    if (setupPassword !== setupConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const session = await api.setupAdmin({
        name: setupName.trim() || 'Administrator',
        email: setupEmail.trim(),
        password: setupPassword,
      });
      onAuthenticated(session, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete administrator setup.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#0d1117] text-[#edf1f7]">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 items-stretch gap-8 px-6 py-10 lg:grid-cols-12 lg:gap-12 lg:py-16">
        {/* Left editorial overview + role matrix */}
        <div className="flex flex-col justify-center lg:col-span-7">
          <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#edf1f7] font-display">
            <BookOpen className="h-5 w-5 text-[#22c55e]" />
            <span>
              Libra<span className="text-[#22c55e]">Sys</span>
            </span>
          </div>

          <h1 className="mt-6 max-w-xl text-3xl font-semibold leading-tight tracking-tight text-[#edf1f7] sm:text-4xl">
            Library management with clear role boundaries
          </h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-[#8490a6]">
            Administrators issue student and teacher IDs and curate the catalog. Members sign in with their assigned ID
            to browse books and manage their own profile.
          </p>

          <div className="mt-8 overflow-x-auto rounded-xl border border-[#232b3a] bg-[#141923]">
            <table className="w-full min-w-[460px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#232b3a] text-xs font-medium text-[#8490a6]">
                  <th className="px-4 py-3 font-medium">Access Control</th>
                  <th className="px-3 py-3 text-center font-medium">Admin</th>
                  <th className="px-3 py-3 text-center font-medium">Student</th>
                  <th className="px-3 py-3 text-center font-medium">Teacher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232b3a]/70">
                {PERMISSION_ROWS.map((row) => (
                  <tr key={row.label} className="hover:bg-[#1a2130]/50">
                    <td className="px-4 py-2.5 text-[#b4bece]">{row.label}</td>
                    <td className="px-3 py-2.5 text-center">
                      <PermissionCell value={row.admin} />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <PermissionCell value={row.student} />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <PermissionCell value={row.teacher} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right sign-in or first-run setup card */}
        <div className="flex flex-col justify-center lg:col-span-5">
          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-7">
            {showingSetup ? (
              <>
                <div className="flex items-center gap-2 text-xs font-medium text-[#22c55e]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>First-Time Setup</span>
                </div>
                <h2 className="mt-2 text-xl font-semibold text-[#edf1f7]">Create Administrator Account</h2>
                <p className="mt-1.5 text-sm text-[#8490a6]">
                  No administrator password is set yet. Choose one now to claim the{' '}
                  <span className="font-mono-data text-[#b4bece]">admin</span> account and start issuing member IDs.
                </p>

                <form onSubmit={handleSetup} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="setup-name" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                      Display Name
                    </label>
                    <input
                      id="setup-name"
                      type="text"
                      required
                      maxLength={80}
                      value={setupName}
                      onChange={(e) => setSetupName(e.target.value)}
                      className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2.5 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="setup-email" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                      Email (optional)
                    </label>
                    <input
                      id="setup-email"
                      type="email"
                      maxLength={120}
                      value={setupEmail}
                      onChange={(e) => setSetupEmail(e.target.value)}
                      placeholder="admin@library.edu"
                      className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2.5 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="setup-pass" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                      Admin Password
                    </label>
                    <input
                      id="setup-pass"
                      type="password"
                      required
                      minLength={4}
                      maxLength={128}
                      autoFocus
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      placeholder="Choose a password (min 4 chars)"
                      className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2.5 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="setup-confirm" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                      Confirm Password
                    </label>
                    <input
                      id="setup-confirm"
                      type="password"
                      required
                      minLength={4}
                      maxLength={128}
                      value={setupConfirm}
                      onChange={(e) => setSetupConfirm(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2.5 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-lg bg-[#22c55e] px-4 py-2.5 text-sm font-semibold text-[#07140c] transition-colors hover:bg-[#1ea952] disabled:opacity-50"
                  >
                    {busy ? 'Creating Account...' : 'Create Admin Account'}
                  </button>
                </form>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#232b3a] pt-4 text-xs text-[#8490a6]">
                  <span>
                    Or set <span className="font-mono-data text-[#b4bece]">ADMIN_PASSWORD</span> in secrets.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('login');
                    }}
                    className="font-medium text-[#22c55e] hover:underline whitespace-nowrap shrink-0"
                  >
                    Back to Sign In
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold text-[#edf1f7]">Sign in</h2>
                <p className="mt-1.5 text-sm text-[#8490a6]">
                  Enter your assigned library ID and password to continue.
                </p>

                <form onSubmit={handleLogin} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="login-id" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                      User ID
                    </label>
                    <input
                      id="login-id"
                      type="text"
                      required
                      autoFocus
                      autoComplete="username"
                      value={loginId}
                      onChange={(e) => setLoginId(e.target.value)}
                      placeholder="admin / STU-0001 / TCH-0001"
                      className="font-mono-data w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2.5 text-sm text-[#edf1f7] placeholder:font-sans placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="login-pass" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-pass"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2.5 pr-10 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#8490a6] hover:text-[#edf1f7]"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-lg bg-[#22c55e] px-4 py-2.5 text-sm font-semibold text-[#07140c] transition-colors hover:bg-[#1ea952] disabled:opacity-50"
                  >
                    {busy ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>

                <div className="mt-6 border-t border-[#232b3a] pt-4 text-xs leading-relaxed text-[#8490a6]">
                  {needsSetup ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>No admin password created yet.</span>
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          setMode('setup');
                        }}
                        className="font-medium text-[#22c55e] hover:underline whitespace-nowrap shrink-0"
                      >
                        Set up admin account
                      </button>
                    </div>
                  ) : (
                    <>
                      Student and teacher IDs are created exclusively by the library administrator.
                      {envAdminConfigured ? ' Administrator access uses server-configured credentials.' : ''}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
