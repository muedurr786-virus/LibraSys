import {
  BookOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError, setAuthToken } from './api';
import { BookModal } from './components/BookModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ResetPasswordModal } from './components/ResetPasswordModal';
import { Toast, ToastState } from './components/Toast';
import {
  AppView,
  AuthSessionResponse,
  Book,
  BookPayload,
  CreateUserPayload,
  DashboardResponse,
  PublicUser,
} from './types';
import { AccountView } from './views/AccountView';
import { AuthView } from './views/AuthView';
import { BooksView } from './views/BooksView';
import { DashboardView } from './views/DashboardView';
import { ProfileView } from './views/ProfileView';
import { UsersView } from './views/UsersView';

type ConfirmState =
  | { kind: 'delete-book'; book: Book }
  | { kind: 'delete-user'; user: PublicUser }
  | { kind: 'delete-self' }
  | { kind: 'reset-data' }
  | null;

const ROLE_LABEL: Record<PublicUser['role'], string> = {
  admin: 'Admin',
  student: 'Student',
  teacher: 'Teacher',
};

const ROLE_COLOR: Record<PublicUser['role'], string> = {
  admin: 'text-[#22c55e]',
  student: 'text-sky-400',
  teacher: 'text-violet-400',
};

export default function App() {
  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envAdminConfigured, setEnvAdminConfigured] = useState(false);

  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const [books, setBooks] = useState<Book[]>([]);
  const [booksLoading, setBooksLoading] = useState(false);

  const [members, setMembers] = useState<PublicUser[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [bookModalBusy, setBookModalBusy] = useState(false);

  const [resetPwUser, setResetPwUser] = useState<PublicUser | null>(null);
  const [resetPwBusy, setResetPwBusy] = useState(false);

  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string, kind: 'success' | 'error' = 'success') => {
    setToast({ id: Date.now(), message, kind });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const clearSession = useCallback(() => {
    setAuthToken(null);
    setCurrentUser(null);
    setDashboardData(null);
    setBooks([]);
    setMembers([]);
    setActiveView('dashboard');
    setMobileMenuOpen(false);
    setBookModalOpen(false);
    setEditingBook(null);
    setResetPwUser(null);
    setConfirmState(null);
  }, []);

  const loadAuthStatus = useCallback(async () => {
    setBootLoading(true);
    setBootError('');
    try {
      const status = await api.authStatus();
      setNeedsSetup(status.needsSetup);
      setEnvAdminConfigured(status.envAdminConfigured);
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Unable to reach library server.');
    } finally {
      setBootLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAuthStatus();
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [loadAuthStatus]);

  const handleApiFailure = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        notify('Your session expired. Please sign in again.', 'error');
        return;
      }
      notify(err instanceof Error ? err.message : fallback, 'error');
    },
    [clearSession, notify],
  );

  const fetchDashboard = useCallback(async () => {
    setDashboardLoading(true);
    try {
      const res = await api.dashboard();
      setDashboardData(res);
    } catch (err) {
      handleApiFailure(err, 'Failed to load dashboard.');
    } finally {
      setDashboardLoading(false);
    }
  }, [handleApiFailure]);

  const fetchBooks = useCallback(async () => {
    setBooksLoading(true);
    try {
      const res = await api.listBooks();
      setBooks(res.books);
    } catch (err) {
      handleApiFailure(err, 'Failed to load books.');
    } finally {
      setBooksLoading(false);
    }
  }, [handleApiFailure]);

  const fetchMembers = useCallback(async () => {
    setMembersLoading(true);
    try {
      const res = await api.listUsers();
      setMembers(res.users);
    } catch (err) {
      handleApiFailure(err, 'Failed to load member accounts.');
    } finally {
      setMembersLoading(false);
    }
  }, [handleApiFailure]);

  useEffect(() => {
    if (!currentUser) return;
    if (activeView === 'dashboard') {
      void fetchDashboard();
    } else if (activeView === 'books') {
      void fetchBooks();
    } else if (activeView === 'users' && currentUser.role === 'admin') {
      void fetchMembers();
    }
  }, [currentUser, activeView, fetchDashboard, fetchBooks, fetchMembers]);

  function handleAuthenticated(session: AuthSessionResponse, isFirstSetup = false) {
    setAuthToken(session.token);
    setNeedsSetup(false);
    setCurrentUser(session.user);
    setActiveView('dashboard');
    notify(
      isFirstSetup
        ? 'Administrator account created and signed in.'
        : `Welcome back, ${session.user.name}.`,
    );
  }

  async function handleSignOut() {
    try {
      await api.logout();
    } catch {
      // Ignore network errors when clearing session client-side
    }
    clearSession();
    void loadAuthStatus();
    notify('Signed out.');
  }

  function navigateTo(view: AppView) {
    if (!currentUser) return;
    const isAdmin = currentUser.role === 'admin';
    if (!isAdmin && (view === 'users' || view === 'account')) {
      setActiveView('dashboard');
    } else if (isAdmin && view === 'profile') {
      setActiveView('account');
    } else {
      setActiveView(view);
    }
    setMobileMenuOpen(false);
  }

  async function handleSaveBook(payload: BookPayload) {
    setBookModalBusy(true);
    try {
      if (editingBook) {
        await api.updateBook(editingBook.id, payload);
        notify('Book updated.');
      } else {
        await api.createBook(payload);
        notify('Book added to catalog.');
      }
      setBookModalOpen(false);
      setEditingBook(null);
      await Promise.all([fetchBooks(), fetchDashboard()]);
    } finally {
      setBookModalBusy(false);
    }
  }

  async function handleCreateUser(payload: CreateUserPayload) {
    const created = await api.createUser(payload);
    notify(`Created account ${created.user.loginId}.`);
    void fetchMembers();
    void fetchDashboard();
    return created;
  }

  async function handleResetMemberPassword(newPassword: string) {
    if (!resetPwUser) return;
    setResetPwBusy(true);
    try {
      await api.resetUserPassword(resetPwUser.id, newPassword);
      notify(`Password updated for ${resetPwUser.loginId}.`);
      setResetPwUser(null);
    } finally {
      setResetPwBusy(false);
    }
  }

  async function handleSaveProfile(payload: { name: string; email: string; phone: string; dept: string }) {
    const res = await api.updateProfile(payload);
    setCurrentUser(res.user);
    notify('Profile updated.');
  }

  async function handleChangePassword(payload: { currentPassword: string; newPassword: string }) {
    const res = await api.changePassword(payload);
    setAuthToken(res.token);
    notify('Password changed successfully.');
  }

  async function handleConfirmAction() {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      if (confirmState.kind === 'delete-book') {
        await api.deleteBook(confirmState.book.id);
        notify(`Deleted "${confirmState.book.title}".`);
        setConfirmState(null);
        await Promise.all([fetchBooks(), fetchDashboard()]);
      } else if (confirmState.kind === 'delete-user') {
        await api.deleteUser(confirmState.user.id);
        notify(`Removed account ${confirmState.user.loginId}.`);
        setConfirmState(null);
        await Promise.all([fetchMembers(), fetchDashboard()]);
      } else if (confirmState.kind === 'delete-self') {
        await api.deleteOwnAccount();
        clearSession();
        void loadAuthStatus();
        notify('Your account has been permanently deleted.');
      } else if (confirmState.kind === 'reset-data') {
        await api.resetLibraryData();
        notify('Library catalog reset and member accounts cleared.');
        setConfirmState(null);
        await Promise.all([fetchDashboard(), fetchBooks(), fetchMembers()]);
      }
    } catch (err) {
      handleApiFailure(err, 'Action failed.');
    } finally {
      setConfirmBusy(false);
    }
  }

  if (bootLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d1117] text-sm text-[#8490a6]">
        Loading LibraSys...
      </div>
    );
  }

  if (bootError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0d1117] p-6 text-center">
        <p className="text-sm text-red-300">{bootError}</p>
        <button
          type="button"
          onClick={() => void loadAuthStatus()}
          className="rounded-lg bg-[#22c55e] px-4 py-2 text-sm font-semibold text-[#07140c]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <AuthView
          needsSetup={needsSetup}
          envAdminConfigured={envAdminConfigured}
          onAuthenticated={handleAuthenticated}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const isAdmin = currentUser.role === 'admin';
  const navItems: { view: AppView; label: string; icon: typeof LayoutDashboard }[] = isAdmin
    ? [
        { view: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { view: 'books', label: 'Books', icon: BookOpen },
        { view: 'users', label: 'Students & Teachers', icon: Users },
        { view: 'account', label: 'My Account', icon: Settings },
      ]
    : [
        { view: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { view: 'books', label: 'Browse Books', icon: BookOpen },
        { view: 'profile', label: 'My Profile', icon: UserIcon },
      ];

  const confirmModalCopy = confirmState
    ? confirmState.kind === 'delete-book'
      ? {
          title: 'Delete Book',
          description: `Remove "${confirmState.book.title}" by ${confirmState.book.author} from the library catalog? This action cannot be undone.`,
          confirmLabel: 'Delete Book',
        }
      : confirmState.kind === 'delete-user'
        ? {
            title: 'Delete Member Account',
            description: `Permanently delete ${confirmState.user.name} (${confirmState.user.loginId})? They will immediately lose access to the library system.`,
            confirmLabel: 'Delete Account',
          }
        : confirmState.kind === 'delete-self'
          ? {
              title: 'Delete Your Account',
              description: `Are you sure you want to permanently delete your account (${currentUser.loginId})? You will be signed out immediately and this cannot be undone.`,
              confirmLabel: 'Yes, Delete My Account',
            }
          : {
              title: 'Reset Library Data',
              description:
                'This removes all student and teacher accounts and restores the 6 default books. Your administrator login will be kept intact.',
              confirmLabel: 'Reset Data',
            }
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#0d1117] text-[#edf1f7]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#232b3a] bg-[#141923] px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#232b3a] text-[#b4bece] lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="font-display flex items-center gap-2 text-base font-bold tracking-tight text-[#edf1f7] whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-4 w-4 text-[#22c55e]" />
            <span>
              Libra<span className="text-[#22c55e]">Sys</span>
            </span>
          </button>
        </div>

        <div className="flex items-center gap-4 min-w-0">
          <div className="hidden items-center gap-2 text-xs text-[#8490a6] sm:flex min-w-0">
            <span className="truncate font-medium text-[#edf1f7] max-w-[160px]">{currentUser.name}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-semibold whitespace-nowrap ${ROLE_COLOR[currentUser.role]}`}>
              {ROLE_LABEL[currentUser.role]}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-data whitespace-nowrap text-[#b4bece]">{currentUser.loginId}</span>
          </div>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#232b3a] bg-[#1a2130] px-3 py-1.5 text-xs font-medium text-[#edf1f7] transition-colors hover:border-[#323d52] whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <div className="relative flex flex-1 min-h-0">
        {/* Sidebar Navigation */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-14 left-0 z-40 block' : 'hidden'
          } w-60 shrink-0 border-r border-[#232b3a] bg-[#141923] p-3 lg:static lg:block`}
        >
          <nav className="space-y-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => navigateTo(item.view)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#1a2130] text-[#22c55e]'
                      : 'text-[#8490a6] hover:bg-[#1a2130]/60 hover:text-[#edf1f7]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-[#232b3a] px-3 pt-4 text-xs text-[#8490a6] sm:hidden">
            <div className="font-medium text-[#edf1f7]">{currentUser.name}</div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className={ROLE_COLOR[currentUser.role]}>{ROLE_LABEL[currentUser.role]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-data">{currentUser.loginId}</span>
            </div>
          </div>
        </aside>

        {mobileMenuOpen && (
          <div
            className="fixed inset-0 top-14 z-30 bg-black/50 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Main Workspace Viewport */}
        <main className="min-w-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">
            {activeView === 'dashboard' && (
              <DashboardView
                user={currentUser}
                data={dashboardData}
                loading={dashboardLoading}
                onNavigate={navigateTo}
                onOpenAddBook={() => {
                  setEditingBook(null);
                  setBookModalOpen(true);
                }}
              />
            )}

            {activeView === 'books' && (
              <BooksView
                user={currentUser}
                books={books}
                loading={booksLoading}
                onAddBook={() => {
                  setEditingBook(null);
                  setBookModalOpen(true);
                }}
                onEditBook={(book) => {
                  setEditingBook(book);
                  setBookModalOpen(true);
                }}
                onDeleteBook={(book) => setConfirmState({ kind: 'delete-book', book })}
              />
            )}

            {activeView === 'users' && isAdmin && (
              <UsersView
                users={members}
                loading={membersLoading}
                onCreateUser={handleCreateUser}
                onOpenResetPassword={(user) => setResetPwUser(user)}
                onDeleteUser={(user) => setConfirmState({ kind: 'delete-user', user })}
              />
            )}

            {activeView === 'profile' && !isAdmin && (
              <ProfileView
                user={currentUser}
                onSaveProfile={handleSaveProfile}
                onChangePassword={handleChangePassword}
                onRequestDeleteSelf={() => setConfirmState({ kind: 'delete-self' })}
              />
            )}

            {activeView === 'account' && isAdmin && (
              <AccountView
                user={currentUser}
                envAdminConfigured={envAdminConfigured}
                onSaveProfile={handleSaveProfile}
                onChangePassword={handleChangePassword}
                onRequestResetData={() => setConfirmState({ kind: 'reset-data' })}
              />
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <BookModal
        open={bookModalOpen}
        book={editingBook}
        busy={bookModalBusy}
        onSave={handleSaveBook}
        onClose={() => {
          if (!bookModalBusy) {
            setBookModalOpen(false);
            setEditingBook(null);
          }
        }}
      />

      <ResetPasswordModal
        open={Boolean(resetPwUser)}
        user={resetPwUser}
        busy={resetPwBusy}
        onConfirm={handleResetMemberPassword}
        onClose={() => {
          if (!resetPwBusy) setResetPwUser(null);
        }}
      />

      <ConfirmModal
        open={Boolean(confirmModalCopy)}
        title={confirmModalCopy?.title ?? ''}
        description={confirmModalCopy?.description ?? ''}
        confirmLabel={confirmModalCopy?.confirmLabel ?? 'Confirm'}
        busy={confirmBusy}
        onConfirm={() => void handleConfirmAction()}
        onClose={() => {
          if (!confirmBusy) setConfirmState(null);
        }}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
