import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Book, PublicUser } from '../types';

interface BooksViewProps {
  user: PublicUser;
  books: Book[];
  loading: boolean;
  onAddBook: () => void;
  onEditBook: (book: Book) => void;
  onDeleteBook: (book: Book) => void;
}

export function BooksView({ user, books, loading, onAddBook, onEditBook, onDeleteBook }: BooksViewProps) {
  const isAdmin = user.role === 'admin';
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const book of books) {
      if (book.category.trim()) set.add(book.category.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((book) => {
      if (selectedCategory !== 'all' && book.category.trim().toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return [book.title, book.author, book.category, book.isbn].join(' ').toLowerCase().includes(q);
    });
  }, [books, query, selectedCategory]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#edf1f7]">
            {isAdmin ? 'Books Catalog' : 'Browse Books'}
          </h1>
          <p className="mt-1 text-sm text-[#8490a6]">
            {isAdmin
              ? 'Add, edit, or remove books in the library collection.'
              : 'Search and view books available in the library (read-only access).'}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onAddBook}
            className="inline-flex items-center gap-2 rounded-lg bg-[#22c55e] px-4 py-2 text-sm font-semibold text-[#07140c] transition-colors hover:bg-[#1ea952] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add Book</span>
          </button>
        )}
      </div>

      {/* Search + Category filter controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8490a6]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, author, category, or ISBN..."
            aria-label="Search books"
            className="w-full rounded-lg border border-[#232b3a] bg-[#141923] py-2 pl-9 pr-3 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="Filter by category"
          className="rounded-lg border border-[#232b3a] bg-[#141923] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
        >
          <option value="all">All categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <span className="font-mono-data ml-auto text-xs text-[#8490a6]">
          {filteredBooks.length} {filteredBooks.length === 1 ? 'title' : 'titles'}
        </span>
      </div>

      {/* Catalog table */}
      <div className="overflow-x-auto rounded-xl border border-[#232b3a] bg-[#141923]">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#232b3a] bg-[#1a2130]/70 text-xs font-medium text-[#8490a6]">
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Author</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">ISBN</th>
              <th className="px-4 py-3 text-right font-medium">Copies</th>
              {isAdmin && <th className="px-4 py-3 text-right font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#232b3a]/70">
            {loading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={idx}>
                  <td colSpan={isAdmin ? 6 : 5} className="px-4 py-3.5">
                    <div className="h-4 w-full animate-pulse rounded bg-[#1a2130]" />
                  </td>
                </tr>
              ))
            ) : filteredBooks.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 6 : 5} className="px-4 py-10 text-center text-sm text-[#8490a6]">
                  {books.length === 0
                    ? 'No books in the library yet.'
                    : 'No books match your search or category filter.'}
                </td>
              </tr>
            ) : (
              filteredBooks.map((book) => (
                <tr key={book.id} className="transition-colors hover:bg-[#1a2130]/45">
                  <td className="px-4 py-3 font-medium text-[#edf1f7]">{book.title}</td>
                  <td className="px-4 py-3 text-[#b4bece]">{book.author}</td>
                  <td className="px-4 py-3 text-[#8490a6]">{book.category || '—'}</td>
                  <td className="font-mono-data px-4 py-3 text-xs text-[#8490a6]">{book.isbn || '—'}</td>
                  <td className="font-mono-data px-4 py-3 text-right text-[#edf1f7]">{book.copies}</td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditBook(book)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#232b3a] bg-[#1a2130] px-2.5 py-1.5 text-xs font-medium text-[#edf1f7] transition-colors hover:border-[#323d52] whitespace-nowrap shrink-0"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBook(book)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 whitespace-nowrap shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!isAdmin && (
        <p className="text-xs text-[#8490a6]">
          View only — adding, editing, and removing books can only be performed by an administrator.
        </p>
      )}
    </div>
  );
}
