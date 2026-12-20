import { ArrowRight, BookPlus, UserPlus } from 'lucide-react';
import { AppView, DashboardResponse, PublicUser } from '../types';

interface DashboardViewProps {
  user: PublicUser;
  data: DashboardResponse | null;
  loading: boolean;
  onNavigate: (view: AppView) => void;
  onOpenAddBook: () => void;
}

const ROLE_TEXT: Record<PublicUser['role'], string> = {
  admin: 'Admin',
  student: 'Student',
  teacher: 'Teacher',
};

const ROLE_COLOR: Record<PublicUser['role'], string> = {
  admin: 'text-[#22c55e]',
  student: 'text-sky-400',
  teacher: 'text-violet-400',
};

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function DashboardView({ user, data, loading, onNavigate, onOpenAddBook }: DashboardViewProps) {
  const isAdmin = user.role === 'admin';

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded-md bg-[#1a2130]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: isAdmin ? 4 : 3 }).map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse rounded-xl border border-[#232b3a] bg-[#141923]" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-xl border border-[#232b3a] bg-[#141923]" />
      </div>
    );
  }

  const stats = data?.stats ?? { bookTitles: 0, totalCopies: 0, categories: 0, students: 0, teachers: 0 };
  const latestBooks = data?.latestBooks ?? [];
  const recentMembers = data?.recentMembers ?? [];

  if (isAdmin) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#edf1f7]">Admin Dashboard</h1>
            <p className="mt-1 text-sm text-[#8490a6]">
              Overview of catalog inventory and active member accounts.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#232b3a] bg-[#1a2130] px-4 py-2 text-sm font-medium text-[#edf1f7] transition-colors hover:border-[#323d52] whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-4 w-4" />
              <span>Create Member ID</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddBook}
              className="inline-flex items-center gap-2 rounded-lg bg-[#22c55e] px-4 py-2 text-sm font-semibold text-[#07140c] transition-colors hover:bg-[#1ea952] whitespace-nowrap shrink-0"
            >
              <BookPlus className="h-4 w-4" />
              <span>Add Book</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
            <div className="text-xs font-medium text-[#8490a6]">Book Titles</div>
            <div className="font-mono-data mt-2 text-3xl font-semibold text-[#edf1f7]">{stats.bookTitles}</div>
          </div>
          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
            <div className="text-xs font-medium text-[#8490a6]">Total Copies</div>
            <div className="font-mono-data mt-2 text-3xl font-semibold text-[#edf1f7]">{stats.totalCopies}</div>
          </div>
          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
            <div className="text-xs font-medium text-[#8490a6]">Students</div>
            <div className="font-mono-data mt-2 text-3xl font-semibold text-sky-400">{stats.students ?? 0}</div>
          </div>
          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
            <div className="text-xs font-medium text-[#8490a6]">Teachers</div>
            <div className="font-mono-data mt-2 text-3xl font-semibold text-violet-400">{stats.teachers ?? 0}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#edf1f7]">Latest Books</h2>
              <button
                type="button"
                onClick={() => onNavigate('books')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#22c55e] hover:underline whitespace-nowrap shrink-0"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {latestBooks.length === 0 ? (
              <p className="mt-4 text-sm text-[#8490a6]">No books added yet. Use Add Book to start your catalog.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <tbody className="divide-y divide-[#232b3a]/70">
                    {latestBooks.map((book) => (
                      <tr key={book.id}>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-[#edf1f7]">{book.title}</div>
                          <div className="text-xs text-[#8490a6]">{book.author}</div>
                        </td>
                        <td className="font-mono-data py-2.5 text-right text-xs text-[#b4bece] whitespace-nowrap">
                          {book.copies} {book.copies === 1 ? 'copy' : 'copies'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#edf1f7]">Recent Members</h2>
              <button
                type="button"
                onClick={() => onNavigate('users')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#22c55e] hover:underline whitespace-nowrap shrink-0"
              >
                <span>Manage IDs</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {recentMembers.length === 0 ? (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-[#8490a6]">No student or teacher accounts exist yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('users')}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#232b3a] bg-[#1a2130] px-3.5 py-2 text-xs font-medium text-[#edf1f7] hover:border-[#323d52]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Create first member ID</span>
                </button>
              </div>
            ) : (
              <div className="mt-3 divide-y divide-[#232b3a]/70">
                {recentMembers.map((member) => (
                  <div key={member.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[#edf1f7]">{member.name}</div>
                      <div className="flex items-center gap-1.5 text-xs text-[#8490a6]">
                        <span className={`font-medium ${ROLE_COLOR[member.role]}`}>{ROLE_TEXT[member.role]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{member.dept || formatDate(member.createdAt)}</span>
                      </div>
                    </div>
                    <span className="font-mono-data text-xs text-[#b4bece] whitespace-nowrap shrink-0">
                      {member.loginId}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#8490a6]">
          <span className={`font-semibold ${ROLE_COLOR[user.role]}`}>{ROLE_TEXT[user.role]}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-data text-[#b4bece]">{user.loginId}</span>
          <span aria-hidden="true">·</span>
          <span>Member since {formatDate(user.createdAt)}</span>
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#edf1f7]">Welcome, {user.name}</h1>
        <p className="mt-1 text-sm text-[#8490a6]">
          Browse the library catalog and keep your personal account information up to date.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('books')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#22c55e] px-4 py-2 text-sm font-semibold text-[#07140c] transition-colors hover:bg-[#1ea952] whitespace-nowrap shrink-0"
          >
            <span>Browse Books</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="rounded-lg border border-[#232b3a] bg-[#1a2130] px-4 py-2 text-sm font-medium text-[#edf1f7] transition-colors hover:border-[#323d52] whitespace-nowrap shrink-0"
          >
            Edit My Profile
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
          <div className="text-xs font-medium text-[#8490a6]">Book Titles</div>
          <div className="font-mono-data mt-2 text-3xl font-semibold text-[#edf1f7]">{stats.bookTitles}</div>
        </div>
        <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
          <div className="text-xs font-medium text-[#8490a6]">Total Copies</div>
          <div className="font-mono-data mt-2 text-3xl font-semibold text-[#edf1f7]">{stats.totalCopies}</div>
        </div>
        <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
          <div className="text-xs font-medium text-[#8490a6]">Categories</div>
          <div className="font-mono-data mt-2 text-3xl font-semibold text-[#edf1f7]">{stats.categories}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
          <h2 className="text-base font-semibold text-[#edf1f7]">Recently Added Books</h2>
          {latestBooks.length === 0 ? (
            <p className="mt-4 text-sm text-[#8490a6]">No books are currently listed in the catalog.</p>
          ) : (
            <div className="mt-3 divide-y divide-[#232b3a]/70">
              {latestBooks.map((book) => (
                <div key={book.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[#edf1f7]">{book.title}</div>
                    <div className="text-xs text-[#8490a6]">
                      {book.author}
                      {book.category ? ` · ${book.category}` : ''}
                    </div>
                  </div>
                  <span className="font-mono-data text-xs text-[#b4bece] whitespace-nowrap shrink-0">
                    {book.copies} {book.copies === 1 ? 'copy' : 'copies'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#232b3a] bg-[#141923] p-5">
          <h2 className="text-base font-semibold text-[#edf1f7]">Your Account Access</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-[#b4bece]">
            <li>Browse and search the complete library book catalog (view only).</li>
            <li>Update your name, email, phone number, department, and password in My Profile.</li>
            <li>Permanently remove your own account at any time from My Profile.</li>
          </ul>
          <p className="mt-4 border-t border-[#232b3a] pt-3 text-xs text-[#8490a6]">
            Creating new IDs and adding, editing, or deleting books are restricted to the library administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
