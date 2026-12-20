import { RotateCcw } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { PublicUser } from '../types';

interface AccountViewProps {
  user: PublicUser;
  envAdminConfigured: boolean;
  onSaveProfile: (payload: { name: string; email: string; phone: string; dept: string }) => Promise<void>;
  onChangePassword: (payload: { currentPassword: string; newPassword: string }) => Promise<void>;
  onRequestResetData: () => void;
}

export function AccountView({
  user,
  envAdminConfigured,
  onSaveProfile,
  onChangePassword,
  onRequestResetData,
}: AccountViewProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [dept, setDept] = useState(user.dept);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone);
    setDept(user.dept);
  }, [user]);

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setProfileError('Name is required.');
      return;
    }
    setSavingProfile(true);
    setProfileError('');
    try {
      await onSaveProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        dept: dept.trim(),
      });
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to save details.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    if (!currentPassword) {
      setPasswordError('Enter your current password.');
      return;
    }
    if (newPassword.length < 4) {
      setPasswordError('New password must be at least 4 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    setPasswordError('');
    try {
      await onChangePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#edf1f7]">My Account</h1>
        <p className="mt-1 text-sm text-[#8490a6]">
          Manage administrator profile details, password security, and catalog defaults.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-6">
          <h2 className="text-base font-semibold text-[#edf1f7]">Administrator Details</h2>
          <form onSubmit={handleProfileSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="admin-name" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                Full Name
              </label>
              <input
                id="admin-name"
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="admin-phone" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                  Phone
                </label>
                <input
                  id="admin-phone"
                  type="text"
                  maxLength={40}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="admin-dept" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                  Department
                </label>
                <input
                  id="admin-dept"
                  type="text"
                  maxLength={100}
                  value={dept}
                  onChange={(e) => setDept(e.target.value)}
                  className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                />
              </div>
            </div>

            {profileError && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {profileError}
              </p>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-[#22c55e] px-5 py-2 text-sm font-semibold text-[#07140c] transition-colors hover:bg-[#1ea952] disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-6">
            <h2 className="text-base font-semibold text-[#edf1f7]">Change Password</h2>
            {envAdminConfigured ? (
              <p className="mt-3 text-sm leading-relaxed text-[#8490a6]">
                Your administrator password is managed through the{' '}
                <span className="font-mono-data text-[#b4bece]">ADMIN_PASSWORD</span> server secret. Update it in
                Settings to change your password.
              </p>
            ) : (
              <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="admin-cur-pw" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                    Current Password
                  </label>
                  <input
                    id="admin-cur-pw"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="admin-new-pw" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                      New Password
                    </label>
                    <input
                      id="admin-new-pw"
                      type="password"
                      required
                      minLength={4}
                      maxLength={128}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-confirm-pw" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                      Confirm Password
                    </label>
                    <input
                      id="admin-confirm-pw"
                      type="password"
                      required
                      minLength={4}
                      maxLength={128}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                    />
                  </div>
                </div>

                {passwordError && (
                  <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {passwordError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-lg border border-[#232b3a] bg-[#1a2130] px-5 py-2 text-sm font-medium text-[#edf1f7] transition-colors hover:border-[#323d52] disabled:opacity-50"
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>

          <div className="rounded-xl border border-red-500/30 bg-[#141923] p-6">
            <h2 className="text-base font-semibold text-red-300">Reset Library Data</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#8490a6]">
              Removes all student and teacher accounts and restores the 6 default catalog books. Your administrator
              account remains active.
            </p>
            <button
              type="button"
              onClick={onRequestResetData}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/25"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Catalog & Members</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
