import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui';

export function NotFound() {
  const { user } = useAuth();
  const homePath = user ? (user.role === 'professor' ? '/professor' : '/student') : '/login';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-canvas text-center">
      <div className="w-20 h-20 rounded-full bg-primary-tint text-primary flex items-center justify-center mb-6 shadow-md shadow-primary/10 ring-8 ring-indigo-50">
        <Compass className="w-10 h-10 animate-pulse" />
      </div>

      <h1 className="text-4xl sm:text-5xl font-display font-extrabold text-text tracking-tight mb-3">
        404
      </h1>
      <h2 className="text-xl sm:text-2xl font-display font-bold text-text mb-2">
        Page Not Found
      </h2>
      <p className="text-sm text-text-2 max-w-md mb-8">
        We couldn't find the page you're looking for. It may have been moved, renamed, or doesn't exist.
      </p>

      <Link to={homePath}>
        <Button variant="primary" size="lg" icon={ArrowLeft}>
          Return to Dashboard
        </Button>
      </Link>
    </div>
  );
}

export default NotFound;
