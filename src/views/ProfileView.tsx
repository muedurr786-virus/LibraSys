import { Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { PublicUser } from '../types';

interface ProfileViewProps {
  user: PublicUser;
  onSaveProfile: (payload: { name: string; email: string; phone: string; dept: string }) => Promise<void>;
  onChangePassword: (payload: { currentPassword: string; newPassword: string }) => Promise<void>;
  onRequestDeleteSelf: () => void;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function ProfileView({
  user,
  onSaveProfile,
  onChangePassword,
  onRequestDeleteSelf,
}: ProfileViewProps) {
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
      setProfileError('Full name is required.');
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
      setProfileError(err instanceof Error ? err.message : 'Unable to save profile.');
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
      setPasswordError(err instanceof Error ? err.message : 'Unable to change password.');
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#edf1f7]">My Profile</h1>
        <p className="mt-1 text-sm text-[#8490a6]">
          Update your contact information, change your password, or permanently delete your account.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-6">
            <h2 className="text-base font-semibold text-[#edf1f7]">Edit Information</h2>
            <form onSubmit={handleProfileSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="profile-name" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-email" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                    Email
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    maxLength={120}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="profile-phone" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                    Phone
                  </label>
                  <input
                    id="profile-phone"
                    type="text"
                    maxLength={40}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-dept" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                  Class / Department
                </label>
                <input
                  id="profile-dept"
                  type="text"
                  maxLength={100}
                  value={dept}
                  onChange={(e) => setDept(e.target.value)}
                  className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                />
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

          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-6">
            <h2 className="text-base font-semibold text-[#edf1f7]">Change Password</h2>
            <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="profile-cur-pw" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                  Current Password
                </label>
                <input
                  id="profile-cur-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-new-pw" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                    New Password
                  </label>
                  <input
                    id="profile-new-pw"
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
                  <label htmlFor="profile-confirm-pw" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                    Confirm New Password
                  </label>
                  <input
                    id="profile-confirm-pw"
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
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-6">
            <h2 className="text-base font-semibold text-[#edf1f7]">Account Details</h2>
            <dl className="mt-4 divide-y divide-[#232b3a]/70 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#8490a6]">User ID</dt>
                <dd className="font-mono-data font-medium text-[#edf1f7]">{user.loginId}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#8490a6]">Role</dt>
                <dd className={`font-semibold ${user.role === 'teacher' ? 'text-violet-400' : 'text-sky-400'}`}>
                  {user.role === 'teacher' ? 'Teacher' : 'Student'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#8490a6]">Member Since</dt>
                <dd className="font-mono-data text-xs text-[#b4bece]">{formatDate(user.createdAt)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-red-500/30 bg-[#141923] p-6">
            <h2 className="text-base font-semibold text-red-300">Delete Account</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#8490a6]">
              Deleting your account permanently removes your login ID and personal profile. Library books are not
              affected.
            </p>
            <button
              type="button"
              onClick={onRequestDeleteSelf}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/25"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete My Account</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
