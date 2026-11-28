import express from 'express';
import { z } from 'zod';
import { query, pool } from '../db/pool.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateUuidParam } from '../middleware/validate.js';
import { asyncHandler } from '../utils/http.js';
import {
  assertCourseAccess,
  assertCourseProfessor,
} from '../db/access.js';

const router = express.Router();

const courseCreateSchema = z.object({
  // Codes are stored upper-case so "cs301" and "CS301" can't both exist
  code: z.string().trim().min(2, 'Course code is required').max(20).transform((s) => s.toUpperCase()),
  title: z.string().trim().min(2, 'Course title is required').max(255),
  description: z.string().trim().max(5000).optional().default(''),
  color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid 6-character hex code').optional().default('#4F46E5'),
});

const coursePatchSchema = z.object({
  code: z.string().trim().min(2).max(20).transform((s) => s.toUpperCase()).optional(),
  title: z.string().trim().min(2).max(255).optional(),
  description: z.string().trim().max(5000).optional(),
  color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

const enrollSchema = z.object({
  identifiers: z.array(z.string().trim().min(1)).min(1, 'At least one identifier is required'),
});

// GET /api/courses
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user;

    if (user.role === 'student') {
      // Find all courses student is enrolled in
      const coursesRes = await query(
        `SELECT c.id, c.code, c.title, c.description, c.color,
                u.id AS prof_id, u.name AS prof_name
         FROM courses c
         INNER JOIN course_enrollments ce ON c.id = ce.course_id
         INNER JOIN users u ON c.professor_id = u.id
         WHERE ce.student_id = $1
         ORDER BY c.code ASC`,
        [user.id]
      );

      const courses = [];
      for (const row of coursesRes.rows) {
        // Assignments in this course
        const assignRes = await query(
          `SELECT a.id, a.deadline, a.submission_type
           FROM assignments a
           WHERE a.course_id = $1
           ORDER BY a.deadline ASC`,
          [row.id]
        );

        // Student's group in this course
        const groupRes = await query(
          `SELECT g.id
           FROM groups g
           INNER JOIN group_members gm ON g.id = gm.group_id
           WHERE g.course_id = $1 AND gm.student_id = $2`,
          [row.id, user.id]
        );
        const myGroupId = groupRes.rows[0]?.id || null;

        let completedCount = 0;
        let pendingCount = 0;
        let overdueCount = 0;
        let nextDeadline = null;
        const now = new Date();

        for (const a of assignRes.rows) {
          let subRow = null;
          if (a.submission_type === 'individual') {
            const subRes = await query(
              `SELECT status FROM submissions WHERE assignment_id = $1 AND student_id = $2`,
              [a.id, user.id]
            );
            subRow = subRes.rows[0];
          } else if (myGroupId) {
            const subRes = await query(
              `SELECT status FROM submissions WHERE assignment_id = $1 AND group_id = $2`,
              [a.id, myGroupId]
            );
            subRow = subRes.rows[0];
          }

          const dl = new Date(a.deadline);
          if (subRow?.status === 'acknowledged') {
            completedCount++;
          } else if (subRow?.status === 'submitted') {
            pendingCount++;
            if (!nextDeadline && dl > now) {
              nextDeadline = a.deadline;
            }
          } else {
            // Not started or overdue
            if (now > dl) {
              overdueCount++;
            } else if (!nextDeadline && dl > now) {
              nextDeadline = a.deadline;
            }
          }
        }

        courses.push({
          id: row.id,
          code: row.code,
          title: row.title,
          description: row.description,
          color: row.color,
          professor: {
            id: row.prof_id,
            name: row.prof_name,
          },
          assignmentCount: assignRes.rows.length,
          completedCount,
          pendingCount,
          overdueCount,
          nextDeadline,
        });
      }

      return res.status(200).json(courses);
    }

    // Professor: taught courses
    const coursesRes = await query(
      `SELECT c.id, c.code, c.title, c.description, c.color
       FROM courses c
       WHERE c.professor_id = $1
       ORDER BY c.code ASC`,
      [user.id]
    );

    const courses = [];
    for (const c of coursesRes.rows) {
      const studentCountRes = await query(
        `SELECT COUNT(*) FROM course_enrollments WHERE course_id = $1`,
        [c.id]
      );
      const studentCount = parseInt(studentCountRes.rows[0].count, 10);

      const groupCountRes = await query(
        `SELECT COUNT(*) FROM groups WHERE course_id = $1`,
        [c.id]
      );
      const groupCount = parseInt(groupCountRes.rows[0].count, 10);

      const assignRes = await query(
        `SELECT id, deadline, submission_type FROM assignments WHERE course_id = $1`,
        [c.id]
      );
      const assignments = assignRes.rows;

      // Calculate status counts per expected submission
      let acknowledged = 0;
      let submitted = 0;
      let notStarted = 0;
      let overdue = 0;
      const now = new Date();

      // Enrolled student IDs
      const enrolledStudentsRes = await query(
        `SELECT student_id FROM course_enrollments WHERE course_id = $1`,
        [c.id]
      );
      const enrolledStudentIds = enrolledStudentsRes.rows.map((r) => r.student_id);

      // Groups in this course
      const courseGroupsRes = await query(
        `SELECT id FROM groups WHERE course_id = $1`,
        [c.id]
      );
      const courseGroupIds = courseGroupsRes.rows.map((r) => r.id);

      for (const a of assignments) {
        const dl = new Date(a.deadline);
        const isPastDeadline = now > dl;

        if (a.submission_type === 'individual') {
          const subsRes = await query(
            `SELECT student_id, status FROM submissions WHERE assignment_id = $1`,
            [a.id]
          );
          const subMap = new Map();
          for (const s of subsRes.rows) {
            subMap.set(s.student_id, s.status);
          }

          for (const sId of enrolledStudentIds) {
            const st = subMap.get(sId);
            if (st === 'acknowledged') {
              acknowledged++;
            } else if (st === 'submitted') {
              submitted++;
            } else if (isPastDeadline) {
              overdue++;
            } else {
              notStarted++;
            }
          }
        } else {
          // Group assignment
          const subsRes = await query(
            `SELECT group_id, status FROM submissions WHERE assignment_id = $1`,
            [a.id]
          );
          const subMap = new Map();
          for (const s of subsRes.rows) {
            subMap.set(s.group_id, s.status);
          }

          for (const gId of courseGroupIds) {
            const st = subMap.get(gId);
            if (st === 'acknowledged') {
              acknowledged++;
            } else if (st === 'submitted') {
              submitted++;
            } else if (isPastDeadline) {
              overdue++;
            } else {
              notStarted++;
            }
          }
        }
      }

      courses.push({
        id: c.id,
        code: c.code,
        title: c.title,
        description: c.description,
        color: c.color,
        studentCount,
        assignmentCount: assignments.length,
        groupCount,
        statusCounts: {
          acknowledged,
          submitted,
          notStarted,
          overdue,
        },
      });
    }

    return res.status(200).json(courses);
  })
);

// POST /api/courses (professor)
router.post(
  '/',
  requireAuth,
  requireRole('professor'),
  validateBody(courseCreateSchema),
  asyncHandler(async (req, res) => {
    const { code, title, description, color } = req.body;

    const existing = await query('SELECT id FROM courses WHERE code = $1', [code]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'A course with this code already exists' });
    }

    const result = await query(
      `INSERT INTO courses (code, title, description, color, professor_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, code, title, description, color, professor_id, created_at`,
      [code, title, description, color, req.user.id]
    );

    const c = result.rows[0];
    return res.status(201).json({
      id: c.id,
      code: c.code,
      title: c.title,
      description: c.description,
      color: c.color,
      professorId: c.professor_id,
      createdAt: c.created_at,
    });
  })
);

// GET /api/courses/:id
router.get(
  '/:id',
  requireAuth,
  validateUuidParam('id'),
  asyncHandler(async (req, res) => {
    const courseId = req.params.id;
    await assertCourseAccess(req.user, courseId);

    const result = await query(
      `SELECT c.id, c.code, c.title, c.description, c.color, c.created_at,
              u.id AS prof_id, u.name AS prof_name, u.email AS prof_email, u.department AS prof_department
       FROM courses c
       INNER JOIN users u ON c.professor_id = u.id
       WHERE c.id = $1`,
      [courseId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const c = result.rows[0];

    // Counts
    const studentCountRes = await query(
      `SELECT COUNT(*) FROM course_enrollments WHERE course_id = $1`,
      [courseId]
    );
    const assignmentCountRes = await query(
      `SELECT COUNT(*) FROM assignments WHERE course_id = $1`,
      [courseId]
    );
    const groupCountRes = await query(
      `SELECT COUNT(*) FROM groups WHERE course_id = $1`,
      [courseId]
    );

    return res.status(200).json({
      id: c.id,
      code: c.code,
      title: c.title,
      description: c.description,
      color: c.color,
      createdAt: c.created_at,
      professor: {
        id: c.prof_id,
        name: c.prof_name,
        email: c.prof_email,
        department: c.prof_department,
      },
      studentCount: parseInt(studentCountRes.rows[0].count, 10),
      assignmentCount: parseInt(assignmentCountRes.rows[0].count, 10),
      groupCount: parseInt(groupCountRes.rows[0].count, 10),
    });
  })
);

// PATCH /api/courses/:id
router.patch(
  '/:id',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('id'),
  validateBody(coursePatchSchema),
  asyncHandler(async (req, res) => {
    const courseId = req.params.id;
    await assertCourseProfessor(req.user.id, courseId);

    const { code, title, description, color } = req.body;

    if (code) {
      const existing = await query('SELECT id FROM courses WHERE code = $1 AND id <> $2', [code, courseId]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'A course with this code already exists' });
      }
    }

    const current = await query('SELECT * FROM courses WHERE id = $1', [courseId]);
    const curr = current.rows[0];

    const updated = await query(
      `UPDATE courses
       SET code = $1, title = $2, description = $3, color = $4
       WHERE id = $5
       RETURNING id, code, title, description, color, professor_id, created_at`,
      [
        code ?? curr.code,
        title ?? curr.title,
        description ?? curr.description,
        color ?? curr.color,
        courseId,
      ]
    );

    const c = updated.rows[0];
    return res.status(200).json({
      id: c.id,
      code: c.code,
      title: c.title,
      description: c.description,
      color: c.color,
      professorId: c.professor_id,
      createdAt: c.created_at,
    });
  })
);

// DELETE /api/courses/:id
router.delete(
  '/:id',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('id'),
  asyncHandler(async (req, res) => {
    const courseId = req.params.id;
    await assertCourseProfessor(req.user.id, courseId);

    await query('DELETE FROM courses WHERE id = $1', [courseId]);
    return res.status(200).json({ message: 'Course deleted successfully' });
  })
);

// GET /api/courses/:id/students
router.get(
  '/:id/students',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('id'),
  asyncHandler(async (req, res) => {
    const courseId = req.params.id;
    await assertCourseProfessor(req.user.id, courseId);

    const result = await query(
      `SELECT u.id, u.name, u.email, u.student_id, ce.enrolled_at,
              g.name AS group_name, g.id AS group_id
       FROM course_enrollments ce
       INNER JOIN users u ON ce.student_id = u.id
       LEFT JOIN group_members gm ON gm.student_id = u.id AND gm.course_id = $1
       LEFT JOIN groups g ON gm.group_id = g.id
       WHERE ce.course_id = $1
       ORDER BY u.name ASC`,
      [courseId]
    );

    const students = result.rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      studentId: r.student_id,
      enrolledAt: r.enrolled_at,
      groupName: r.group_name || null,
      groupId: r.group_id || null,
    }));

    return res.status(200).json(students);
  })
);

// POST /api/courses/:id/enroll
router.post(
  '/:id/enroll',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('id'),
  validateBody(enrollSchema),
  asyncHandler(async (req, res) => {
    const courseId = req.params.id;
    await assertCourseProfessor(req.user.id, courseId);

    const { identifiers } = req.body;
    const enrolled = [];
    const notFound = [];
    const alreadyEnrolled = [];

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      for (const idf of identifiers) {
        const clean = idf.trim();
        if (!clean) continue;

        // Lookup student by email or student_id
        const userRes = await client.query(
          `SELECT id, name, email, student_id
           FROM users
           WHERE role = 'student' AND (LOWER(email) = LOWER($1) OR student_id = $1)`,
          [clean]
        );

        if (userRes.rows.length === 0) {
          notFound.push(clean);
          continue;
        }

        const student = userRes.rows[0];

        // Check if already enrolled
        const checkEnroll = await client.query(
          `SELECT 1 FROM course_enrollments WHERE course_id = $1 AND student_id = $2`,
          [courseId, student.id]
        );

        if (checkEnroll.rows.length > 0) {
          alreadyEnrolled.push({
            id: student.id,
            name: student.name,
            email: student.email,
            studentId: student.student_id,
          });
          continue;
        }

        await client.query(
          `INSERT INTO course_enrollments (course_id, student_id)
           VALUES ($1, $2)`,
          [courseId, student.id]
        );

        enrolled.push({
          id: student.id,
          name: student.name,
          email: student.email,
          studentId: student.student_id,
        });
      }

      await client.query('COMMIT');

      return res.status(200).json({
        enrolled,
        notFound,
        alreadyEnrolled,
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  })
);

// DELETE /api/courses/:id/students/:studentId
router.delete(
  '/:id/students/:studentId',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('id'),
  validateUuidParam('studentId'),
  asyncHandler(async (req, res) => {
    const { id: courseId, studentId } = req.params;
    await assertCourseProfessor(req.user.id, courseId);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Remove from their group in this course, keeping that group valid:
      // a removed leader is replaced by the longest-standing member, and an
      // empty group is deleted (same rules as a student leaving a group).
      const membership = await client.query(
        `DELETE FROM group_members WHERE course_id = $1 AND student_id = $2 RETURNING group_id`,
        [courseId, studentId]
      );
      const groupId = membership.rows[0]?.group_id;
      if (groupId) {
        const remaining = await client.query(
          `SELECT student_id FROM group_members WHERE group_id = $1 ORDER BY joined_at ASC`,
          [groupId]
        );
        if (remaining.rows.length === 0) {
          await client.query('DELETE FROM groups WHERE id = $1', [groupId]);
        } else {
          await client.query(
            'UPDATE groups SET leader_id = $1 WHERE id = $2 AND leader_id = $3',
            [remaining.rows[0].student_id, groupId, studentId]
          );
        }
      }

      // Remove enrollment
      const del = await client.query(
        `DELETE FROM course_enrollments WHERE course_id = $1 AND student_id = $2`,
        [courseId, studentId]
      );

      if (del.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Student is not enrolled in this course' });
      }

      await client.query('COMMIT');
      return res.status(200).json({ message: 'Student removed from course' });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  })
);

// GET /api/courses/:id/analytics
router.get(
  '/:id/analytics',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('id'),
  asyncHandler(async (req, res) => {
    const courseId = req.params.id;
    await assertCourseProfessor(req.user.id, courseId);

    const assignRes = await query(
      `SELECT id, title, submission_type, deadline
       FROM assignments
       WHERE course_id = $1
       ORDER BY deadline ASC`,
      [courseId]
    );

    // Enrolled students count
    const studentCountRes = await query(
      `SELECT student_id FROM course_enrollments WHERE course_id = $1`,
      [courseId]
    );
    const enrolledStudentIds = studentCountRes.rows.map((r) => r.student_id);

    // Groups in course
    const groupCountRes = await query(
      `SELECT id FROM groups WHERE course_id = $1`,
      [courseId]
    );
    const groupIds = groupCountRes.rows.map((r) => r.id);

    const now = new Date();
    const analytics = [];

    for (const a of assignRes.rows) {
      const dl = new Date(a.deadline);
      const isPastDeadline = now > dl;

      let expected = 0;
      let acknowledged = 0;
      let submitted = 0;
      let notStarted = 0;
      let overdue = 0;

      if (a.submission_type === 'individual') {
        expected = enrolledStudentIds.length;
        const subsRes = await query(
          `SELECT student_id, status FROM submissions WHERE assignment_id = $1`,
          [a.id]
        );
        const subMap = new Map();
        for (const s of subsRes.rows) {
          subMap.set(s.student_id, s.status);
        }

        for (const sId of enrolledStudentIds) {
          const st = subMap.get(sId);
          if (st === 'acknowledged') {
            acknowledged++;
          } else if (st === 'submitted') {
            submitted++;
          } else if (isPastDeadline) {
            overdue++;
          } else {
            notStarted++;
          }
        }
      } else {
        expected = groupIds.length;
        const subsRes = await query(
          `SELECT group_id, status FROM submissions WHERE assignment_id = $1`,
          [a.id]
        );
        const subMap = new Map();
        for (const s of subsRes.rows) {
          subMap.set(s.group_id, s.status);
        }

        for (const gId of groupIds) {
          const st = subMap.get(gId);
          if (st === 'acknowledged') {
            acknowledged++;
          } else if (st === 'submitted') {
            submitted++;
          } else if (isPastDeadline) {
            overdue++;
          } else {
            notStarted++;
          }
        }
      }

      analytics.push({
        id: a.id,
        title: a.title,
        submissionType: a.submission_type,
        deadline: a.deadline,
        expected,
        acknowledged,
        submitted,
        notStarted,
        overdue,
      });
    }

    return res.status(200).json(analytics);
  })
);

export default router;
