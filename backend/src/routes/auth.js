import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';
import { safeEqual } from '../utils/security.js';

const router = express.Router();

const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required'),
    email: z.string().trim().email('Invalid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[a-zA-Z]/, 'Password must contain at least one letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    role: z.enum(['student', 'professor']).optional().default('student'),
    studentId: z.string().trim().optional().nullable(),
    department: z.string().trim().optional().nullable(),
    inviteCode: z.string().trim().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'student' && (!data.studentId || data.studentId.trim() === '')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['studentId'],
        message: 'Student ID is required for students',
      });
    }
    // Professors must give a department: a name, 2-100 characters
    if (data.role === 'professor') {
      const dept = (data.department || '').trim();
      let message = null;
      if (!dept) message = 'Department is required for professors';
      else if (dept.length < 2 || dept.length > 100) message = 'Department must be 2-100 characters';
      else if (!/^[A-Za-z][A-Za-z .,&'()-]*$/.test(dept)) {
        message = 'Department may only contain letters, spaces and & - . ,';
      }
      if (message) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['department'], message });
      }
    }
  });

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const TIMING_EQUALISER_HASH = bcrypt.hashSync('timing-equaliser', 10);

const generateToken = (user) => {
  return jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// POST /api/auth/register
router.post(
  '/register',
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password, role, studentId, department, inviteCode } = req.body;
    const normalizedEmail = email.toLowerCase();

    // If role is professor, verify PROFESSOR_INVITE_CODE
    if (role === 'professor') {
      const requiredCode = process.env.PROFESSOR_INVITE_CODE;
      if (!requiredCode || !inviteCode || !safeEqual(inviteCode, requiredCode)) {
        return res.status(403).json({ error: 'Invalid professor invite code' });
      }
    }

    const existingEmail = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existingEmail.rows.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const normalizedStudentId = role === 'student' && studentId ? studentId.trim() : null;
    if (normalizedStudentId) {
      const existingStudentId = await query('SELECT id FROM users WHERE student_id = $1', [normalizedStudentId]);
      if (existingStudentId.rows.length > 0) {
        return res.status(409).json({ error: 'A student with this Student ID already exists' });
      }
    }

    const normalizedDepartment = role === 'professor' && department ? department.trim() : null;

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const result = await query(
      `INSERT INTO users (name, email, student_id, department, password_hash, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, email, student_id, department, role`,
      [name, normalizedEmail, normalizedStudentId, normalizedDepartment, passwordHash, role]
    );

    const newUser = result.rows[0];
    const token = generateToken(newUser);

    return res.status(201).json({
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        studentId: newUser.student_id,
        department: newUser.department,
      },
      redirectTo: newUser.role === 'professor' ? '/professor' : '/student',
    });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase();

    const result = await query(
      'SELECT id, name, email, student_id, department, password_hash, role FROM users WHERE email = $1',
      [normalizedEmail]
    );

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user ? user.password_hash : TIMING_EQUALISER_HASH);
    if (!user || !isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken(user);

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.student_id,
        department: user.department,
      },
      redirectTo: user.role === 'professor' ? '/professor' : '/student',
    });
  })
);

// GET /api/auth/me
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const result = await query(
      'SELECT id, name, email, student_id, department, role FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];
    return res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.student_id,
        department: user.department,
      },
    });
  })
);

export default router;
