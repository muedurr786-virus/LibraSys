export type Role = 'admin' | 'student' | 'teacher';

export interface PublicUser {
  id: string;
  role: Role;
  loginId: string;
  name: string;
  email: string;
  phone: string;
  dept: string;
  createdAt: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  isbn: string;
  copies: number;
  createdAt: number;
  updatedAt: number;
}

export interface BookPayload {
  title: string;
  author: string;
  category: string;
  isbn: string;
  copies: number;
}

export interface CreateUserPayload {
  role: 'student' | 'teacher';
  name: string;
  email: string;
  phone: string;
  dept: string;
  password: string;
}

export interface CreatedUserResponse {
  user: PublicUser;
  generatedPassword: string;
}

export interface AuthStatusResponse {
  needsSetup: boolean;
  envAdminConfigured: boolean;
}

export interface AuthSessionResponse {
  token: string;
  user: PublicUser;
}

export interface DashboardResponse {
  stats: {
    bookTitles: number;
    totalCopies: number;
    categories: number;
    students?: number;
    teachers?: number;
  };
  latestBooks: Book[];
  recentMembers?: PublicUser[];
}

export type AppView = 'dashboard' | 'books' | 'users' | 'profile' | 'account';
