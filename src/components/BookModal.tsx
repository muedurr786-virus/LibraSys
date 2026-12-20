import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Book, BookPayload } from '../types';

interface BookModalProps {
  open: boolean;
  book: Book | null;
  busy?: boolean;
  onSave: (payload: BookPayload) => Promise<void>;
  onClose: () => void;
}

const SUGGESTED_CATEGORIES = [
  'Programming',
  'Computer Science',
  'Science',
  'Electronics',
  'Mathematics',
  'Fiction',
  'History',
  'Literature',
];

export function BookModal({ open, book, busy = false, onSave, onClose }: BookModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [isbn, setIsbn] = useState('');
  const [copies, setCopies] = useState('1');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(book?.title ?? '');
    setAuthor(book?.author ?? '');
    setCategory(book?.category ?? '');
    setIsbn(book?.isbn ?? '');
    setCopies(String(book?.copies ?? 1));
    setError('');
  }, [open, book]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanAuthor = author.trim();
    const parsedCopies = Number.parseInt(copies, 10);

    if (!cleanTitle || !cleanAuthor) {
      setError('Title and author are required.');
      return;
    }
    if (!Number.isFinite(parsedCopies) || parsedCopies < 1 || parsedCopies > 9999) {
      setError('Copies must be a number between 1 and 9,999.');
      return;
    }

    setError('');
    try {
      await onSave({
        title: cleanTitle,
        author: cleanAuthor,
        category: category.trim(),
        isbn: isbn.trim(),
        copies: parsedCopies,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save book.');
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
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#232b3a] bg-[#141923] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <h3 id="book-modal-title" className="text-base font-semibold text-[#edf1f7]">
            {book ? 'Edit Book' : 'Add New Book'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-md p-1 text-[#8490a6] transition-colors hover:bg-[#1a2130] hover:text-[#edf1f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="book-title" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
              Book Title
            </label>
            <input
              id="book-title"
              type="text"
              required
              autoFocus
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Clean Code"
              className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="book-author" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
              Author
            </label>
            <input
              id="book-author"
              type="text"
              required
              maxLength={160}
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g. Robert C. Martin"
              className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="book-category" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                Category
              </label>
              <input
                id="book-category"
                type="text"
                list="book-category-suggestions"
                maxLength={80}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Programming"
                className="w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
              />
              <datalist id="book-category-suggestions">
                {SUGGESTED_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="book-copies" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
                Available Copies
              </label>
              <input
                id="book-copies"
                type="number"
                min={1}
                max={9999}
                required
                value={copies}
                onChange={(e) => setCopies(e.target.value)}
                className="font-mono-data w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] focus:border-[#22c55e] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="book-isbn" className="mb-1.5 block text-xs font-medium text-[#8490a6]">
              ISBN
            </label>
            <input
              id="book-isbn"
              type="text"
              maxLength={40}
              value={isbn}
              onChange={(e) => setIsbn(e.target.value)}
              placeholder="e.g. 978-0132350884"
              className="font-mono-data w-full rounded-lg border border-[#232b3a] bg-[#0b0f15] px-3 py-2 text-sm text-[#edf1f7] placeholder:text-[#556078] focus:border-[#22c55e] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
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
              {busy ? 'Saving...' : book ? 'Save Changes' : 'Add Book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
