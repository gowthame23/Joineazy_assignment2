import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import AuthLayout from '../components/AuthLayout';
import { greetingName } from '../utils/name';
import { Button, Input, Alert } from '../components/ui';

const DEMO_ACCOUNTS = [
  { label: 'Student (leader)', email: 'student1@joineazy.com', role: 'student' },
  { label: 'Student (member)', email: 'student2@joineazy.com', role: 'student' },
  { label: 'Professor', email: 'prof.sharma@joineazy.com', role: 'professor' },
];

export function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 400);
  };

  const validateField = (field, value) => {
    const newErrors = { ...errors };
    if (field === 'email') {
      if (!value.trim()) {
        newErrors.email = 'Email address is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
        newErrors.email = 'Please enter a valid email address';
      } else {
        delete newErrors.email;
      }
    }

    if (field === 'password') {
      if (!value) {
        newErrors.password = 'Password is required';
      } else {
        delete newErrors.password;
      }
    }

    setErrors(newErrors);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const newErrors = {};
    if (!email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      triggerShake();
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.login({
        email: email.trim(),
        password,
      });

      login(res.token, res.user, rememberMe);

      const firstName = greetingName(res.user.name, res.user.name);
      toast.success(`Welcome back, ${firstName}!`);

      navigate(res.redirectTo || (res.user.role === 'professor' ? '/professor' : '/student'), {
        replace: true,
      });
    } catch (err) {
      setServerError(err.message || 'Invalid email or password');
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const selectDemoAccount = (demo) => {
    setEmail(demo.email);
    setPassword('password123');
    setErrors({});
    setServerError('');
  };

  return (
    <AuthLayout>
      <div className={isShaking ? 'animate-shake' : ''}>
        <div className="mb-6">
          <h2 className="text-2xl font-display font-bold text-text tracking-tight">
            Sign in to Joineazy
          </h2>
          <p className="text-sm text-text-2 mt-1">
            Access your courses, assignments, and team submissions.
          </p>
        </div>

        {serverError && (
          <div className="mb-5 animate-fade-up">
            <Alert variant="danger" message={serverError} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email address"
            id="email"
            type="email"
            autoComplete="email"
            required
            icon={Mail}
            placeholder="you@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => validateField('email', email)}
            error={errors.email}
          />

          <Input
            label="Password"
            id="password"
            type="password"
            autoComplete="current-password"
            required
            icon={Lock}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => validateField('password', password)}
            error={errors.password}
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-sm text-text-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-line text-primary focus:ring-primary/30"
              />
              <span>Remember me</span>
            </label>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full mt-2"
            loading={loading}
            loadingText="Signing in…"
          >
            Sign in
          </Button>
        </form>

        {/* Demo Accounts Row */}
        <div className="mt-8 pt-6 border-t border-line">
          <p className="text-xs font-semibold text-text-3 uppercase tracking-wider mb-2.5">
            Try a demo account:
          </p>
          <div className="flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => selectDemoAccount(d)}
                className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium bg-canvas border border-line text-text-2 hover:bg-slate-100 hover:text-text hover:border-slate-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 text-center text-sm text-text-2">
          New here?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}

export default Login;
