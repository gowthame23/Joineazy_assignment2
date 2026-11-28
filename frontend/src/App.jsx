import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';

import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import StudentCoursePage from './pages/StudentCoursePage';
import StudentAssignmentPage from './pages/StudentAssignmentPage';
import ProfessorDashboard from './pages/ProfessorDashboard';
import ProfessorCoursePage from './pages/ProfessorCoursePage';
import AssignmentSubmissionsPage from './pages/AssignmentSubmissionsPage';
import NotFound from './pages/NotFound';

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    return <Navigate to={user.role === 'professor' ? '/professor' : '/student'} replace />;
  }
  return children;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'professor' ? '/professor' : '/student'} replace />;
}

function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="w-full h-full"
    >
      {children}
    </motion.div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public Routes */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <PageTransition>
                <Login />
              </PageTransition>
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <PageTransition>
                <Register />
              </PageTransition>
            </PublicOnlyRoute>
          }
        />

        {/* Student Routes */}
        <Route
          path="/student"
          element={
            <ProtectedRoute role="student">
              <PageTransition>
                <StudentDashboard />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/courses/:courseId"
          element={
            <ProtectedRoute role="student">
              <PageTransition>
                <StudentCoursePage />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/assignments/:assignmentId"
          element={
            <ProtectedRoute role="student">
              <PageTransition>
                <StudentAssignmentPage />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        {/* Professor Routes */}
        <Route
          path="/professor"
          element={
            <ProtectedRoute role="professor">
              <PageTransition>
                <ProfessorDashboard />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/professor/courses/:courseId"
          element={
            <ProtectedRoute role="professor">
              <PageTransition>
                <ProfessorCoursePage />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/professor/assignments/:assignmentId"
          element={
            <ProtectedRoute role="professor">
              <PageTransition>
                <AssignmentSubmissionsPage />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        {/* Home and Catch-all */}
        <Route path="/" element={<RootRedirect />} />
        <Route
          path="*"
          element={
            <PageTransition>
              <NotFound />
            </PageTransition>
          }
        />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: '#FFFFFF',
            color: '#0F172A',
            border: '1px solid #E2E8F0',
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: 500,
          },
        }}
      />
      <BrowserRouter>
        <AnimatedRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
