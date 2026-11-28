import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Lock, User, IdCard, Building, Key, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import AuthLayout from '../components/AuthLayout';
import { Button, Input, Alert } from '../components/ui';

export function Register() {
  const navigate = useNavigate();
  const { register: authRegister } = useAuth();

  const [role, setRole] = useState('student'); // 'student' | 'professor'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 400);
  };

  // Password checklist
  const hasMinLength = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^a-zA-Z0-9]/.test(password);

  // Strength score: 0 to 4
  const getStrengthScore = () => {
    let score = 0;
    if (hasMinLength) score++;
    if (hasLetter) score++;
    if (hasNumber) score++;
    if (hasSpecial) score++;
    return score;
  };

  const strengthScore = getStrengthScore();
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['#DC2626', '#EA580C', '#D97706', '#16A34A'];

  // Department (professors): required, 2-100 characters, a name rather than
  // random symbols or numbers, e.g. "Computer Science", "Electrical & Electronics"
  const departmentError = (value) => {
    const v = value.trim();
    if (!v) return 'Department is required';
    if (v.length < 2) return 'Department must be at least 2 characters';
    if (v.length > 100) return 'Department must be 100 characters or fewer';
    if (!/^[A-Za-z][A-Za-z .,&'()-]*$/.test(v)) {
      return 'Use letters, spaces and & - . , only (e.g. Computer Science)';
    }
    return null;
  };

  const validateField = (field, value) => {
    const newErrors = { ...errors };

    if (field === 'department' && role === 'professor') {
      const msg = departmentError(value);
      if (msg) newErrors.department = msg;
      else delete newErrors.department;
    }

    if (field === 'name') {
      if (!value.trim()) newErrors.name = 'Full name is required';
      else delete newErrors.name;
    }

    if (field === 'email') {
      if (!value.trim()) newErrors.email = 'Email address is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
        newErrors.email = 'Please enter a valid email address';
      } else delete newErrors.email;
    }

    if (field === 'studentId' && role === 'student') {
      if (!value.trim()) newErrors.studentId = 'Student ID is required';
      else delete newErrors.studentId;
    }

    if (field === 'inviteCode' && role === 'professor') {
      if (!value.trim()) newErrors.inviteCode = 'Professor invite code is required';
      else delete newErrors.inviteCode;
    }

    setErrors(newErrors);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const newErrors = {};
    if (!name.trim()) newErrors.name = 'Full name is required';
    if (!email.trim()) newErrors.email = 'Email address is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (role === 'student' && !studentId.trim()) {
      newErrors.studentId = 'Student ID is required';
    }

    if (role === 'professor') {
      const deptMsg = departmentError(department);
      if (deptMsg) newErrors.department = deptMsg;
    }

    if (role === 'professor' && !inviteCode.trim()) {
      newErrors.inviteCode = 'Professor invite code is required';
    }

    if (!hasMinLength || !hasLetter || !hasNumber) {
      newErrors.password = 'Password must meet all checklist requirements';
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords don't match";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      triggerShake();
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        studentId: role === 'student' ? studentId.trim() : undefined,
        department: role === 'professor' ? department.trim() : undefined,
        inviteCode: role === 'professor' ? inviteCode.trim() : undefined,
      };

      const res = await authApi.register(payload);
      authRegister(res.token, res.user);

      toast.success('Account created successfully!');
      navigate(res.redirectTo || (role === 'professor' ? '/professor' : '/student'), {
        replace: true,
      });
    } catch (err) {
      setServerError(err.message || 'Registration failed');
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className={isShaking ? 'animate-shake' : ''}>
        <div className="mb-6">
          <h2 className="text-2xl font-display font-bold text-text tracking-tight">
            Create an account
          </h2>
          <p className="text-sm text-text-2 mt-1">
            Join Joineazy to manage course assignments and teams.
          </p>
        </div>

        {/* Segmented Control: Student | Professor */}
        <div className="flex p-1 bg-canvas rounded-xl border border-line mb-5">
          <button
            type="button"
            onClick={() => {
              setRole('student');
              setErrors({});
            }}
            className={`flex-1 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all focus:outline-none ${
              role === 'student'
                ? 'bg-surface text-primary shadow-xs'
                : 'text-text-2 hover:text-text'
            }`}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('professor');
              setErrors({});
            }}
            className={`flex-1 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all focus:outline-none ${
              role === 'professor'
                ? 'bg-surface text-primary shadow-xs'
                : 'text-text-2 hover:text-text'
            }`}
          >
            Professor
          </button>
        </div>

        {serverError && (
          <div className="mb-5 animate-fade-up">
            <Alert variant="danger" message={serverError} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full name"
            id="name"
            required
            icon={User}
            placeholder="Dr. Anita Sharma or Aarav Patel"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => validateField('name', name)}
            error={errors.name}
          />

          <Input
            label="Email address"
            id="email"
            type="email"
            required
            icon={Mail}
            placeholder="you@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => validateField('email', email)}
            error={errors.email}
          />

          {role === 'student' && (
            <Input
              label="Student ID"
              id="studentId"
              required
              icon={IdCard}
              placeholder="e.g. STU2001"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              onBlur={() => validateField('studentId', studentId)}
              error={errors.studentId}
            />
          )}

          {role === 'professor' && (
            <>
              <Input
                label="Department"
                id="department"
                required
                icon={Building}
                placeholder="e.g. Computer Science"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                onBlur={() => validateField('department', department)}
                error={errors.department}
              />

              <Input
                label="Professor invite code"
                id="inviteCode"
                required
                icon={Key}
                placeholder="Provided by administrator"
                hint="Ask your department administrator for the invite code"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                onBlur={() => validateField('inviteCode', inviteCode)}
                error={errors.inviteCode}
              />
            </>
          )}

          {/* Password with Strength Meter and Checklist */}
          <div>
            <Input
              label="Password"
              id="password"
              type="password"
              required
              icon={Lock}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />

            {/* 4-bar strength meter */}
            {password.length > 0 && (
              <div className="mt-2.5 space-y-1.5 animate-fade-up">
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2, 3].map((barIdx) => (
                    <div
                      key={barIdx}
                      className="h-1.5 flex-1 rounded-full transition-colors duration-300"
                      style={{
                        backgroundColor:
                          barIdx < strengthScore
                            ? strengthColors[Math.min(strengthScore - 1, 3)]
                            : '#E2E8F0',
                      }}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-text-3">
                  <span>Password strength:</span>
                  <span
                    className="font-semibold"
                    style={{
                      color:
                        strengthScore > 0
                          ? strengthColors[Math.min(strengthScore - 1, 3)]
                          : '#64748B',
                    }}
                  >
                    {strengthScore > 0 ? strengthLabels[Math.min(strengthScore - 1, 3)] : 'Too weak'}
                  </span>
                </div>
              </div>
            )}

            {/* Password checklist */}
            <div className="mt-3 p-3 bg-canvas/70 rounded-xl border border-line text-xs space-y-1.5">
              <div
                className={`flex items-center gap-2 ${
                  hasMinLength ? 'text-emerald-700 font-medium' : 'text-text-3'
                }`}
              >
                {hasMinLength ? <Check className="w-3.5 h-3.5" /> : <div className="w-3.5 h-3.5 rounded-full border border-slate-300" />}
                <span>At least 8 characters</span>
              </div>
              <div
                className={`flex items-center gap-2 ${
                  hasLetter ? 'text-emerald-700 font-medium' : 'text-text-3'
                }`}
              >
                {hasLetter ? <Check className="w-3.5 h-3.5" /> : <div className="w-3.5 h-3.5 rounded-full border border-slate-300" />}
                <span>At least one letter</span>
              </div>
              <div
                className={`flex items-center gap-2 ${
                  hasNumber ? 'text-emerald-700 font-medium' : 'text-text-3'
                }`}
              >
                {hasNumber ? <Check className="w-3.5 h-3.5" /> : <div className="w-3.5 h-3.5 rounded-full border border-slate-300" />}
                <span>At least one number</span>
              </div>
            </div>
          </div>

          {/* Confirm Password with live match indicator */}
          <div className="relative">
            <Input
              label="Confirm password"
              id="confirmPassword"
              type="password"
              required
              icon={Lock}
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={errors.confirmPassword}
            />

            {confirmPassword.length > 0 && (
              <div className="mt-1 flex items-center gap-1.5 text-xs">
                {password === confirmPassword ? (
                  <span className="text-emerald-600 font-medium flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Passwords match
                  </span>
                ) : (
                  <span className="text-rose-600 font-medium flex items-center gap-1">
                    <X className="w-3.5 h-3.5" /> Passwords don't match
                  </span>
                )}
              </div>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full mt-2"
            loading={loading}
            loadingText="Creating account…"
          >
            Create account
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-text-2">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}

export default Register;
