import { Dices, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { PublicUser } from '../types';

interface ResetPasswordModalProps {
  open: boolean;
  user: PublicUser | null;
  busy?: boolean;
  onConfirm: (newPassword: string) => Promise<void>;
  onClose: () => void;
}

export function generateStrongPassword(length = 10): string {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export function ResetPasswordModal({ open, user, busy = false, onConfirm, onClose }: ResetPasswordModalProps) {
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setNewPassword('');
    setError('');
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open || !user) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (newPassword.length < 4 || newPassword.length > 128) {
      setError('Password must be between 4 and 128 characters.');
      return;
    }
    setError('');
    try {
      await onConfirm(newPassword);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-pw-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#232b3a] bg-[#141923] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <h3 id="reset-pw-title" className="text-base font-semibold text-[#edf1f7]">
            Reset Member Password
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-md p-1 text-[#8490a6] transition-colors hover:bg-[#1a2130] hover:text-[#edf1f7]"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-sm text-[#8490a6]">
          Assign a new password for <span className="font-medium text-[#edf1f7]">{user.name}</span>{' '}
          <span className="font-mono-data text-xs text-[#b4bece]">({user.loginId})</span>. Active sessions for this
          account will be signed out.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="reset-new-password" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
              New Password
            </label>
            <div className="flex items-center gap-2">
              <input
                id="reset-new-password"
                type="text"
                autoFocus
                required
                minLength={4}
                maxLength={128}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter or generate password"
                className="font-mono-data w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setNewPassword(generateStrongPassword(10))}
                className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-[#232b3a] bg-[#1a2130] text-[#b4bece] transition-colors hover:border-[#323d52] hover:text-[#edf1f7]"
                title="Generate random password"
                aria-label="Generate random password"
              >
                <Dices className="h-4 w-4" />
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-lg border border-[#232b3a] bg-[#1a2130] px-4 py-2 text-sm font-medium text-[#edf1f7] transition-colors hover:border-[#323d52] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#22c55e] px-4 py-2 text-sm font-semibold text-[#07140c] transition-colors hover:bg-[#1ea952] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {busy ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
