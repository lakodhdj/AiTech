import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';
import UserMenu from './components/UserMenu';
import ThemeToggle from './components/ThemeToggle';
import NotificationBell from './components/NotificationBell';
import ErrorBoundary from './components/ErrorBoundary';
import Landing from './routes/Landing';
import Student from './routes/Student';
import Progress from './routes/Progress';
import Sandbox from './routes/Sandbox';
import Profile from './routes/Profile';
import ResetPassword from './routes/ResetPassword';
import Quiz from './routes/Quiz';
import Admin from './routes/Admin';
import Terms from './routes/Terms';
import NotFound from './routes/NotFound';
import './App.css';

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <div className="app">
            <header className="appHeader">
              <div className="appBrand" aria-label="AI Code Coach">
                <span className="appLogo" aria-hidden="true">
                  🧠
                </span>
                <span className="appName">AI Code Coach</span>
              </div>

              <nav className="appNav" aria-label="Главное меню">
                <NavLink className="navLink" to="/" end>
                  Главная
                </NavLink>
                <NavLink className="navLink" to="/student">
                  Практика
                </NavLink>
                <NavLink className="navLink" to="/quiz">
                  Викторина
                </NavLink>
                <NavLink className="navLink" to="/progress">
                  Прогресс
                </NavLink>
                <NavLink className="navLink" to="/sandbox">
                  Песочница
                </NavLink>
              </nav>

              <div className="appUser">
                <ThemeToggle />
                <NotificationBell />
                <UserMenu />
              </div>
            </header>

            <main className="appMain">
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route
                  path="/student"
                  element={
                    <ProtectedRoute>
                      <Student />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/progress"
                  element={
                    <ProtectedRoute>
                      <Progress />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/sandbox"
                  element={
                    <ProtectedRoute>
                      <Sandbox />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/quiz/:quizId?"
                  element={
                    <ProtectedRoute>
                      <Quiz />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <Admin />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>

            <footer className="appFooter">
              <span>© {new Date().getFullYear()} AI Code Coach — Учись, создавай, спрашивай ИИ.</span>
            </footer>
          </div>
        </BrowserRouter>
      </ErrorBoundary>
      </NotificationProvider>
    </AuthProvider>
  );
}
