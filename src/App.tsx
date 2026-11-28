import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { DailyNotesPage } from './pages/DailyNotesPage';
import { SubjectsPage } from './pages/SubjectsPage';
import { NoteDetailPage } from './pages/NoteDetailPage';
import { CompilationsPage } from './pages/CompilationsPage';
import { SearchPage } from './pages/SearchPage';
import { NewsPage } from './pages/NewsPage';
import { UserAuthPage } from './pages/UserAuthPage';
import { StudyDeskPage } from './pages/StudyDeskPage';
import { PersonalNoteEditorPage } from './pages/PersonalNoteEditorPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { ArticleReaderPage } from './pages/admin/ArticleReaderPage';
import { NoteEditorPage } from './pages/admin/NoteEditorPage';

function ProtectedAdminRoute({ children }: { children: ReactNode }) {
  const { isAdmin, loading } = useAuth();
  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-400">
        Verifying session...
      </div>
    );
  }
  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}

function ProtectedUserRoute({ children }: { children: ReactNode }) {
  const { isUserLoggedIn, loading } = useAuth();
  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-400">
        Verifying session...
      </div>
    );
  }
  if (!isUserLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function AppShell() {
  const { isAdmin } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar isAdmin={isAdmin} />
      <main className="flex-1">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/daily" element={<DailyNotesPage />} />
          <Route path="/subjects" element={<SubjectsPage />} />
          <Route path="/subjects/:slug" element={<SubjectsPage />} />
          <Route path="/notes/:id" element={<NoteDetailPage />} />
          <Route path="/compilations" element={<CompilationsPage />} />
          <Route path="/compilations/:id" element={<CompilationsPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/login" element={<UserAuthPage initialMode="login" />} />
          <Route path="/signup" element={<UserAuthPage initialMode="signup" />} />

          {/* User Study Desk Routes (Requires User Login) */}
          <Route
            path="/study-desk"
            element={
              <ProtectedUserRoute>
                <StudyDeskPage />
              </ProtectedUserRoute>
            }
          />
          <Route
            path="/study-desk/editor"
            element={
              <ProtectedUserRoute>
                <PersonalNoteEditorPage />
              </ProtectedUserRoute>
            }
          />
          <Route
            path="/study-desk/editor/:noteId"
            element={
              <ProtectedUserRoute>
                <PersonalNoteEditorPage />
              </ProtectedUserRoute>
            }
          />

          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminDashboardPage />
              </ProtectedAdminRoute>
            }
          />
          <Route
            path="/admin/article/:id"
            element={
              <ProtectedAdminRoute>
                <ArticleReaderPage />
              </ProtectedAdminRoute>
            }
          />
          <Route
            path="/admin/editor"
            element={
              <ProtectedAdminRoute>
                <NoteEditorPage />
              </ProtectedAdminRoute>
            }
          />
          <Route
            path="/admin/editor/:noteId"
            element={
              <ProtectedAdminRoute>
                <NoteEditorPage />
              </ProtectedAdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ThemeProvider>
  );
}
