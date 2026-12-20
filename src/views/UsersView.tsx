import { Check, Copy, Dices, KeyRound, Search, Trash2, UserPlus } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { generateStrongPassword } from '../components/ResetPasswordModal';
import { CreatedUserResponse, CreateUserPayload, PublicUser } from '../types';

interface UsersViewProps {
  users: PublicUser[];
  loading: boolean;
  onCreateUser: (payload: CreateUserPayload) => Promise<CreatedUserResponse>;
  onOpenResetPassword: (user: PublicUser) => void;
  onDeleteUser: (user: PublicUser) => void;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function UsersView({
  users,
  loading,
  onCreateUser,
  onOpenResetPassword,
  onDeleteUser,
}: UsersViewProps) {
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dept, setDept] = useState('');
  const [password, setPassword] = useState(() => generateStrongPassword(8));

  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [lastCreated, setLastCreated] = useState<CreatedUserResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'student' | 'teacher'>('all');

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filterRole !== 'all' && u.role !== filterRole) return false;
      if (!q) return true;
      return [u.loginId, u.name, u.email, u.phone, u.dept].join(' ').toLowerCase().includes(q);
    });
  }, [users, search, filterRole]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setFormError('Full name is required.');
      return;
    }
    if (password.length < 4) {
      setFormError('Password must be at least 4 characters.');
      return;
    }
    setCreating(true);
    setFormError('');
    try {
      const created = await onCreateUser({
        role,
        name: cleanName,
        email: email.trim(),
        phone: phone.trim(),
        dept: dept.trim(),
        password,
      });
      setLastCreated(created);
      setCopied(false);
      setName('');
      setEmail('');
      setPhone('');
      setDept('');
      setPassword(generateStrongPassword(8));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setCreating(false);
    }
  }

  async function handleCopyCredentials() {
    if (!lastCreated) return;
    const text = `User ID: ${lastCreated.user.loginId}\nPassword: ${lastCreated.generatedPassword}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#edf1f7]">Students & Teachers</h1>
        <p className="mt-1 text-sm text-[#8490a6]">
          Issue unique student and teacher login IDs, reset member passwords, or remove accounts.
        </p>
      </div>

      {/* Create account panel */}
      <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-6">
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[#22c55e]" />
          <h2 className="text-base font-semibold text-[#edf1f7]">Create Member Account</h2>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="member-role" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                Account Role
              </label>
              <select
                id="member-role"
                value={role}
                onChange={(e) => setRole(e.target.value === 'teacher' ? 'teacher' : 'student')}
                className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
              >
                <option value="student">Student (STU-XXXX)</option>
                <option value="teacher">Teacher (TCH-XXXX)</option>
              </select>
            </div>

            <div>
              <label htmlFor="member-name" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                Full Name
              </label>
              <input
                id="member-name"
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ayesha Rahman"
                className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="member-email" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                Email
              </label>
              <input
                id="member-email"
                type="email"
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="member@school.edu"
                className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="member-phone" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                Phone
              </label>
              <input
                id="member-phone"
                type="text"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Optional phone number"
                className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="member-dept" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                Class / Department
              </label>
              <input
                id="member-dept"
                type="text"
                maxLength={100}
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                placeholder="e.g. CSE 3rd Year"
                className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="member-password" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                Initial Password
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="member-password"
                  type="text"
                  required
                  minLength={4}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="font-mono-data w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setPassword(generateStrongPassword(8))}
                  className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-[#232b3a] bg-[#1a2130] text-[#b4bece] transition-colors hover:border-[#323d52] hover:text-[#edf1f7]"
                  title="Generate random password"
                  aria-label="Generate random password"
                >
                  <Dices className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {formError && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {formError}
            </p>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-[#22c55e] px-5 py-2 text-sm font-semibold text-[#07140c] transition-colors hover:bg-[#1ea952] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {creating ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>

        {lastCreated && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm">
            <div className="space-y-0.5">
              <div className="font-medium text-[#edf1f7]">
                {lastCreated.user.role === 'teacher' ? 'Teacher' : 'Student'} account created for{' '}
                {lastCreated.user.name}
              </div>
              <div className="text-xs text-[#b4bece]">
                User ID: <span className="font-mono-data font-semibold text-[#edf1f7]">{lastCreated.user.loginId}</span>
                <span className="mx-2 text-[#556078]">·</span>
                Password:{' '}
                <span className="font-mono-data font-semibold text-[#edf1f7]">{lastCreated.generatedPassword}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCredentials}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-[#141923] px-3 py-1.5 text-xs font-medium text-[#edf1f7] transition-colors hover:border-[#22c55e] whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#22c55e]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Credentials'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Member list toolbar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-[#232b3a] bg-[#141923] p-1">
            {(['all', 'student', 'teacher'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterRole(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filterRole === tab
                    ? 'bg-[#1a2130] text-[#edf1f7]'
                    : 'text-[#8490a6] hover:text-[#edf1f7]'
                }`}
              >
                {tab === 'all' ? 'All Members' : tab === 'student' ? 'Students' : 'Teachers'}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8490a6]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, name, email, or dept..."
              aria-label="Search member accounts"
              className="w-full rounded-lg border border-[#232b3a] bg-[#141923] py-2 pl-9 pr-3 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#232b3a] bg-[#141923]">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#232b3a] bg-[#1a2130]/70 text-xs font-medium text-[#8490a6]">
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">User ID</th>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Class / Dept</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232b3a]/70">
              {loading ? (
                Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={8} className="px-4 py-3.5">
                      <div className="h-4 w-full animate-pulse rounded bg-[#1a2130]" />
                    </td>
                  </tr>
                ))
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-[#8490a6]">
                    {users.length === 0
                      ? 'No student or teacher accounts created yet.'
                      : 'No accounts match your filter.'}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((member) => (
                  <tr key={member.id} className="transition-colors hover:bg-[#1a2130]/45">
                    <td
                      className={`px-4 py-3 text-xs font-semibold ${
                        member.role === 'teacher' ? 'text-violet-400' : 'text-sky-400'
                      }`}
                    >
                      {member.role === 'teacher' ? 'Teacher' : 'Student'}
                    </td>
                    <td className="font-mono-data px-4 py-3 text-xs font-medium text-[#edf1f7]">{member.loginId}</td>
                    <td className="px-4 py-3 font-medium text-[#edf1f7]">{member.name}</td>
                    <td className="px-4 py-3 text-[#b4bece]">{member.email || '—'}</td>
                    <td className="px-4 py-3 text-[#8490a6]">{member.phone || '—'}</td>
                    <td className="px-4 py-3 text-[#8490a6]">{member.dept || '—'}</td>
                    <td className="font-mono-data px-4 py-3 text-xs text-[#8490a6]">
                      {formatDate(member.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenResetPassword(member)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#232b3a] bg-[#1a2130] px-2.5 py-1.5 text-xs font-medium text-[#edf1f7] transition-colors hover:border-[#323d52] whitespace-nowrap shrink-0"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          <span>Reset Password</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteUser(member)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 whitespace-nowrap shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
