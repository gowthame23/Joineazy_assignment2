import express from 'express';
import { z } from 'zod';
import { query, pool } from '../db/pool.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateUuidParam } from '../middleware/validate.js';
import { asyncHandler } from '../utils/http.js';
import {
  getCourseIdForAssignment,
  getStudentGroupInCourse,
  assertCourseProfessor,
  assertEnrolled,
} from '../db/access.js';

export const assignmentRouter = express.Router();
export const courseAssignmentsRouter = express.Router({ mergeParams: true });

const assignmentCreateSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(255),
  description: z.string().trim().max(5000).optional().default(''),
  deadline: z.string().datetime({ message: 'Deadline must be a valid ISO datetime' }),
  submissionType: z.enum(['individual', 'group']),
  submissionLink: z.string().trim().url('Submission link must be a valid URL'),
});

const assignmentPatchSchema = z.object({
  title: z.string().trim().min(3).max(255).optional(),
  description: z.string().trim().max(5000).optional(),
  deadline: z.string().datetime().optional(),
  submissionType: z.enum(['individual', 'group']).optional(),
  submissionLink: z.string().trim().url().optional(),
});

// Helper to compute counts for an assignment
async function computeAssignmentCounts(assignmentId, courseId, submissionType, deadline) {
  const now = new Date();
  const dl = new Date(deadline);
  const isPast = now > dl;

  let expected = 0;
  let acknowledged = 0;
  let submitted = 0;
  let notStarted = 0;
  let overdue = 0;

  if (submissionType === 'individual') {
    const enrolledRes = await query(
      `SELECT student_id FROM course_enrollments WHERE course_id = $1`,
      [courseId]
    );
    const studentIds = enrolledRes.rows.map((r) => r.student_id);
    expected = studentIds.length;

    const subsRes = await query(
      `SELECT student_id, status FROM submissions WHERE assignment_id = $1`,
      [assignmentId]
    );
    const subMap = new Map();
    for (const s of subsRes.rows) {
      subMap.set(s.student_id, s.status);
    }

    for (const sId of studentIds) {
      const st = subMap.get(sId);
      if (st === 'acknowledged') {
        acknowledged++;
      } else if (st === 'submitted') {
        submitted++;
      } else if (isPast) {
        overdue++;
      } else {
        notStarted++;
      }
    }
  } else {
    const groupsRes = await query(
      `SELECT id FROM groups WHERE course_id = $1`,
      [courseId]
    );
    const groupIds = groupsRes.rows.map((r) => r.id);
    expected = groupIds.length;

    const subsRes = await query(
      `SELECT group_id, status FROM submissions WHERE assignment_id = $1`,
      [assignmentId]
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
      } else if (isPast) {
        overdue++;
      } else {
        notStarted++;
      }
    }
  }

  return { expected, acknowledged, submitted, notStarted, overdue };
}

// ---------------- COURSE-SCOPED ROUTES: /api/courses/:courseId/assignments ----------------

// GET /api/courses/:courseId/assignments
courseAssignmentsRouter.get(
  '/',
  requireAuth,
  validateUuidParam('courseId'),
  asyncHandler(async (req, res) => {
    const { courseId } = req.params;
    const user = req.user;

    const courseRes = await query('SELECT * FROM courses WHERE id = $1', [courseId]);
    if (courseRes.rows.length === 0) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const assignRes = await query(
      `SELECT id, course_id, title, description, deadline, submission_type, submission_link, created_at, updated_at
       FROM assignments
       WHERE course_id = $1
       ORDER BY deadline ASC`,
      [courseId]
    );

    const now = new Date();

    if (user.role === 'student') {
      await assertEnrolled(user.id, courseId);

      const group = await getStudentGroupInCourse(user.id, courseId);
      const isLeader = group ? group.leader_id === user.id : false;
      const groupName = group ? group.name : null;

      const results = [];
      for (const a of assignRes.rows) {
        let sub = null;
        if (a.submission_type === 'individual') {
          const subRes = await query(
            `SELECT * FROM submissions WHERE assignment_id = $1 AND student_id = $2`,
            [a.id, user.id]
          );
          sub = subRes.rows[0];
        } else if (group) {
          const subRes = await query(
            `SELECT * FROM submissions WHERE assignment_id = $1 AND group_id = $2`,
            [a.id, group.id]
          );
          sub = subRes.rows[0];
        }

        const dl = new Date(a.deadline);
        let myStatus = 'not_started';
        let isLate = false;

        if (sub?.status === 'acknowledged') {
          myStatus = 'acknowledged';
          isLate = new Date(sub.acknowledged_at) > dl;
        } else if (sub?.status === 'submitted') {
          myStatus = 'submitted';
        } else if (now > dl) {
          myStatus = 'overdue';
        }

        results.push({
          id: a.id,
          courseId: a.course_id,
          title: a.title,
          description: a.description,
          deadline: a.deadline,
          submissionType: a.submission_type,
          submissionLink: a.submission_link,
          createdAt: a.created_at,
          myStatus,
          isLate,
          isLeader: a.submission_type === 'group' ? isLeader : false,
          groupName: a.submission_type === 'group' ? groupName : null,
        });
      }

      return res.status(200).json(results);
    }

    // Professor
    await assertCourseProfessor(user.id, courseId);

    const results = [];
    for (const a of assignRes.rows) {
      const counts = await computeAssignmentCounts(a.id, courseId, a.submission_type, a.deadline);
      results.push({
        id: a.id,
        courseId: a.course_id,
        title: a.title,
        description: a.description,
        deadline: a.deadline,
        submissionType: a.submission_type,
        submissionLink: a.submission_link,
        createdAt: a.created_at,
        counts,
      });
    }

    return res.status(200).json(results);
  })
);

// POST /api/courses/:courseId/assignments
courseAssignmentsRouter.post(
  '/',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('courseId'),
  validateBody(assignmentCreateSchema),
  asyncHandler(async (req, res) => {
    const { courseId } = req.params;
    await assertCourseProfessor(req.user.id, courseId);

    const { title, description, deadline, submissionType, submissionLink } = req.body;

    const dl = new Date(deadline);
    if (dl <= new Date()) {
      return res.status(400).json({ error: 'Deadline must be a future datetime' });
    }

    const result = await query(
      `INSERT INTO assignments (course_id, title, description, deadline, submission_type, submission_link, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, course_id, title, description, deadline, submission_type, submission_link, created_by, created_at, updated_at`,
      [courseId, title, description, deadline, submissionType, submissionLink, req.user.id]
    );

    const a = result.rows[0];
    return res.status(201).json({
      id: a.id,
      courseId: a.course_id,
      title: a.title,
      description: a.description,
      deadline: a.deadline,
      submissionType: a.submission_type,
      submissionLink: a.submission_link,
      createdBy: a.created_by,
      createdAt: a.created_at,
      updatedAt: a.updated_at,
    });
  })
);

// ---------------- ROOT ASSIGNMENT ROUTES: /api/assignments/:id ----------------

// GET /api/assignments/:id
assignmentRouter.get(
  '/:id',
  requireAuth,
  validateUuidParam('id'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const user = req.user;

    const assignRes = await query(
      `SELECT a.*, c.code AS course_code, c.title AS course_title, c.color AS course_color
       FROM assignments a
       INNER JOIN courses c ON a.course_id = c.id
       WHERE a.id = $1`,
      [id]
    );

    if (assignRes.rows.length === 0) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    const a = assignRes.rows[0];
    const dl = new Date(a.deadline);
    const now = new Date();

    const courseData = {
      id: a.course_id,
      code: a.course_code,
      title: a.course_title,
      color: a.course_color,
    };

    if (user.role === 'student') {
      await assertEnrolled(user.id, a.course_id);

      const group = await getStudentGroupInCourse(user.id, a.course_id);

      let groupData = null;
      let canAcknowledge = false;

      if (a.submission_type === 'group') {
        if (group) {
          const membersRes = await query(
            `SELECT u.id, u.name, u.email, gm.joined_at
             FROM group_members gm
             INNER JOIN users u ON gm.student_id = u.id
             WHERE gm.group_id = $1
             ORDER BY gm.joined_at ASC`,
            [group.id]
          );

          groupData = {
            id: group.id,
            name: group.name,
            leaderId: group.leader_id,
            members: membersRes.rows.map((m) => ({
              id: m.id,
              name: m.name,
              email: m.email,
              isLeader: m.id === group.leader_id,
            })),
          };

          canAcknowledge = group.leader_id === user.id;
        } else {
          canAcknowledge = false;
        }
      } else {
        canAcknowledge = true;
      }

      // Check submission
      let subRes = null;
      if (a.submission_type === 'individual') {
        subRes = await query(
          `SELECT s.*, sub_u.name AS submitted_by_name, ack_u.name AS acknowledged_by_name
           FROM submissions s
           LEFT JOIN users sub_u ON s.submitted_by = sub_u.id
           LEFT JOIN users ack_u ON s.acknowledged_by = ack_u.id
           WHERE s.assignment_id = $1 AND s.student_id = $2`,
          [a.id, user.id]
        );
      } else if (group) {
        subRes = await query(
          `SELECT s.*, sub_u.name AS submitted_by_name, ack_u.name AS acknowledged_by_name
           FROM submissions s
           LEFT JOIN users sub_u ON s.submitted_by = sub_u.id
           LEFT JOIN users ack_u ON s.acknowledged_by = ack_u.id
           WHERE s.assignment_id = $1 AND s.group_id = $2`,
          [a.id, group.id]
        );
      }

      const sub = subRes?.rows[0] || null;

      let effectiveStatus = 'not_started';
      let isLate = false;

      if (sub?.status === 'acknowledged') {
        effectiveStatus = 'acknowledged';
        isLate = new Date(sub.acknowledged_at) > dl;
      } else if (sub?.status === 'submitted') {
        effectiveStatus = 'submitted';
      } else if (now > dl) {
        effectiveStatus = 'overdue';
      }

      const mySubmission = sub
        ? {
            id: sub.id,
            status: sub.status,
            submittedAt: sub.submitted_at,
            submittedBy: {
              id: sub.submitted_by,
              name: sub.submitted_by_name,
            },
            acknowledgedAt: sub.acknowledged_at,
            acknowledgedBy: sub.acknowledged_by
              ? {
                  id: sub.acknowledged_by,
                  name: sub.acknowledged_by_name,
                }
              : null,
            isLate,
          }
        : null;

      return res.status(200).json({
        id: a.id,
        courseId: a.course_id,
        title: a.title,
        description: a.description,
        deadline: a.deadline,
        submissionType: a.submission_type,
        submissionLink: a.submission_link,
        createdAt: a.created_at,
        updatedAt: a.updated_at,
        course: courseData,
        mySubmission,
        effectiveStatus,
        group: groupData,
        canAcknowledge,
      });
    }

    // Professor
    await assertCourseProfessor(user.id, a.course_id);

    const counts = await computeAssignmentCounts(a.id, a.course_id, a.submission_type, a.deadline);

    return res.status(200).json({
      id: a.id,
      courseId: a.course_id,
      title: a.title,
      description: a.description,
      deadline: a.deadline,
      submissionType: a.submission_type,
      submissionLink: a.submission_link,
      createdAt: a.created_at,
      updatedAt: a.updated_at,
      course: courseData,
      counts,
    });
  })
);

// PATCH /api/assignments/:id
assignmentRouter.patch(
  '/:id',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('id'),
  validateBody(assignmentPatchSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const courseId = await getCourseIdForAssignment(id);
    if (!courseId) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    await assertCourseProfessor(req.user.id, courseId);

    const currentRes = await query('SELECT * FROM assignments WHERE id = $1', [id]);
    const curr = currentRes.rows[0];

    const { title, description, deadline, submissionType, submissionLink } = req.body;

    if (submissionType && submissionType !== curr.submission_type) {
      const subsCount = await query('SELECT COUNT(*) FROM submissions WHERE assignment_id = $1', [id]);
      if (parseInt(subsCount.rows[0].count, 10) > 0) {
        return res.status(409).json({ error: 'Cannot change submission type after students have submitted' });
      }
    }

    const updated = await query(
      `UPDATE assignments
       SET title = $1, description = $2, deadline = $3, submission_type = $4, submission_link = $5, updated_at = now()
       WHERE id = $6
       RETURNING *`,
      [
        title ?? curr.title,
        description ?? curr.description,
        deadline ?? curr.deadline,
        submissionType ?? curr.submission_type,
        submissionLink ?? curr.submission_link,
        id,
      ]
    );

    const a = updated.rows[0];
    return res.status(200).json({
      id: a.id,
      courseId: a.course_id,
      title: a.title,
      description: a.description,
      deadline: a.deadline,
      submissionType: a.submission_type,
      submissionLink: a.submission_link,
      createdAt: a.created_at,
      updatedAt: a.updated_at,
    });
  })
);

// DELETE /api/assignments/:id
assignmentRouter.delete(
  '/:id',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('id'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const courseId = await getCourseIdForAssignment(id);
    if (!courseId) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    await assertCourseProfessor(req.user.id, courseId);

    await query('DELETE FROM assignments WHERE id = $1', [id]);
    return res.status(200).json({ message: 'Assignment deleted successfully' });
  })
);

// GET /api/assignments/:id/submissions?status=all|not_started|submitted|acknowledged|overdue&q=
assignmentRouter.get(
  '/:id/submissions',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('id'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const courseId = await getCourseIdForAssignment(id);
    if (!courseId) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    await assertCourseProfessor(req.user.id, courseId);

    const assignRes = await query('SELECT * FROM assignments WHERE id = $1', [id]);
    const a = assignRes.rows[0];
    const dl = new Date(a.deadline);
    const now = new Date();
    const isPastDeadline = now > dl;

    const filterStatus = req.query.status || 'all';
    const q = req.query.q ? req.query.q.trim().toLowerCase() : '';

    if (a.submission_type === 'individual') {
      const enrolledRes = await query(
        `SELECT u.id, u.name, u.email, u.student_id
         FROM course_enrollments ce
         INNER JOIN users u ON ce.student_id = u.id
         WHERE ce.course_id = $1
         ORDER BY u.name ASC`,
        [courseId]
      );

      const subsRes = await query(
        `SELECT s.*, ack_u.name AS ack_name
         FROM submissions s
         LEFT JOIN users ack_u ON s.acknowledged_by = ack_u.id
         WHERE s.assignment_id = $1`,
        [id]
      );
      const subMap = new Map();
      for (const s of subsRes.rows) {
        subMap.set(s.student_id, s);
      }

      let allCount = 0;
      let notStartedCount = 0;
      let submittedCount = 0;
      let acknowledgedCount = 0;
      let overdueCount = 0;

      const rows = [];
      for (const st of enrolledRes.rows) {
        const sub = subMap.get(st.id);
        let status = 'not_started';
        let isLate = false;

        if (sub?.status === 'acknowledged') {
          status = 'acknowledged';
          isLate = new Date(sub.acknowledged_at) > dl;
        } else if (sub?.status === 'submitted') {
          status = 'submitted';
        } else if (isPastDeadline) {
          status = 'overdue';
        }

        allCount++;
        if (status === 'acknowledged') acknowledgedCount++;
        else if (status === 'submitted') submittedCount++;
        else if (status === 'overdue') overdueCount++;
        else notStartedCount++;

        const matchesStatus = filterStatus === 'all' || filterStatus === status;
        const matchesQuery =
          !q ||
          st.name.toLowerCase().includes(q) ||
          st.email.toLowerCase().includes(q) ||
          (st.student_id && st.student_id.toLowerCase().includes(q));

        if (matchesStatus && matchesQuery) {
          rows.push({
            studentId: st.id,
            name: st.name,
            email: st.email,
            studentNumber: st.student_id,
            status,
            submittedAt: sub ? sub.submitted_at : null,
            acknowledgedAt: sub ? sub.acknowledged_at : null,
            acknowledgedBy: sub?.ack_name || null,
            isLate,
          });
        }
      }

      return res.status(200).json({
        submissions: rows,
        counts: {
          all: allCount,
          notStarted: notStartedCount,
          submitted: submittedCount,
          acknowledged: acknowledgedCount,
          overdue: overdueCount,
        },
      });
    }

    // Group submission
    const groupsRes = await query(
      `SELECT g.id, g.name, g.leader_id, u.name AS leader_name
       FROM groups g
       INNER JOIN users u ON g.leader_id = u.id
       WHERE g.course_id = $1
       ORDER BY g.name ASC`,
      [courseId]
    );

    const subsRes = await query(
      `SELECT s.*, sub_u.name AS sub_name, ack_u.name AS ack_name
       FROM submissions s
       LEFT JOIN users sub_u ON s.submitted_by = sub_u.id
       LEFT JOIN users ack_u ON s.acknowledged_by = ack_u.id
       WHERE s.assignment_id = $1`,
      [id]
    );
    const subMap = new Map();
    for (const s of subsRes.rows) {
      subMap.set(s.group_id, s);
    }

    // Ungrouped students
    const ungroupedRes = await query(
      `SELECT u.id, u.name, u.email, u.student_id
       FROM course_enrollments ce
       INNER JOIN users u ON ce.student_id = u.id
       WHERE ce.course_id = $1
         AND u.id NOT IN (SELECT student_id FROM group_members WHERE course_id = $1)
       ORDER BY u.name ASC`,
      [courseId]
    );

    let allCount = 0;
    let notStartedCount = 0;
    let submittedCount = 0;
    let acknowledgedCount = 0;
    let overdueCount = 0;

    const rows = [];
    for (const g of groupsRes.rows) {
      const membersRes = await query(
        `SELECT u.id, u.name, u.email
         FROM group_members gm
         INNER JOIN users u ON gm.student_id = u.id
         WHERE gm.group_id = $1
         ORDER BY u.name ASC`,
        [g.id]
      );

      const sub = subMap.get(g.id);
      let status = 'not_started';
      let isLate = false;

      if (sub?.status === 'acknowledged') {
        status = 'acknowledged';
        isLate = new Date(sub.acknowledged_at) > dl;
      } else if (sub?.status === 'submitted') {
        status = 'submitted';
      } else if (isPastDeadline) {
        status = 'overdue';
      }

      allCount++;
      if (status === 'acknowledged') acknowledgedCount++;
      else if (status === 'submitted') submittedCount++;
      else if (status === 'overdue') overdueCount++;
      else notStartedCount++;

      const matchesStatus = filterStatus === 'all' || filterStatus === status;
      const membersMatch = membersRes.rows.some(
        (m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
      );
      const matchesQuery = !q || g.name.toLowerCase().includes(q) || membersMatch;

      if (matchesStatus && matchesQuery) {
        rows.push({
          groupId: g.id,
          groupName: g.name,
          leader: {
            id: g.leader_id,
            name: g.leader_name,
          },
          members: membersRes.rows.map((m) => ({
            id: m.id,
            name: m.name,
            email: m.email,
          })),
          status,
          submittedAt: sub ? sub.submitted_at : null,
          submittedBy: sub?.sub_name || null,
          acknowledgedAt: sub ? sub.acknowledged_at : null,
          acknowledgedBy: sub?.ack_name || null,
          isLate,
        });
      }
    }

    return res.status(200).json({
      submissions: rows,
      ungroupedStudents: ungroupedRes.rows.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        studentId: u.student_id,
      })),
      counts: {
        all: allCount,
        notStarted: notStartedCount,
        submitted: submittedCount,
        acknowledged: acknowledgedCount,
        overdue: overdueCount,
      },
    });
  })
);

// ---------------- STUDENT SUBMISSION ACTIONS ----------------

// POST /api/assignments/:id/submit
assignmentRouter.post(
  '/:id/submit',
  requireAuth,
  requireRole('student'),
  validateUuidParam('id'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;

    const assignRes = await query('SELECT * FROM assignments WHERE id = $1', [id]);
    if (assignRes.rows.length === 0) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    const a = assignRes.rows[0];

    await assertEnrolled(userId, a.course_id);

    if (a.submission_type === 'individual') {
      const existing = await query(
        'SELECT id, status FROM submissions WHERE assignment_id = $1 AND student_id = $2',
        [id, userId]
      );
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Assignment already submitted or acknowledged' });
      }

      const insertRes = await query(
        `INSERT INTO submissions (assignment_id, student_id, status, submitted_by, submitted_at)
         VALUES ($1, $2, 'submitted', $2, now())
         RETURNING *`,
        [id, userId]
      );

      return res.status(201).json({
        message: 'Assignment submitted successfully',
        submission: insertRes.rows[0],
      });
    }

    // Group submission
    const group = await getStudentGroupInCourse(userId, a.course_id);
    if (!group) {
      return res.status(400).json({ error: 'Join or create a group in this course first' });
    }

    const existing = await query(
      'SELECT id, status FROM submissions WHERE assignment_id = $1 AND group_id = $2',
      [id, group.id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Assignment already submitted or acknowledged for your group' });
    }

    const insertRes = await query(
      `INSERT INTO submissions (assignment_id, group_id, status, submitted_by, submitted_at)
       VALUES ($1, $2, 'submitted', $3, now())
       RETURNING *`,
      [id, group.id, userId]
    );

    return res.status(201).json({
      message: 'Group assignment submitted successfully',
      submission: insertRes.rows[0],
    });
  })
);

// POST /api/assignments/:id/acknowledge
assignmentRouter.post(
  '/:id/acknowledge',
  requireAuth,
  requireRole('student'),
  validateUuidParam('id'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;

    const assignRes = await query('SELECT * FROM assignments WHERE id = $1', [id]);
    if (assignRes.rows.length === 0) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    const a = assignRes.rows[0];

    await assertEnrolled(userId, a.course_id);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (a.submission_type === 'individual') {
        const subRes = await client.query(
          `SELECT * FROM submissions WHERE assignment_id = $1 AND student_id = $2 FOR UPDATE`,
          [id, userId]
        );

        if (subRes.rows.length === 0) {
          await client.query('ROLLBACK');
          return res.status(400).json({ error: 'Submit the assignment before acknowledging' });
        }

        const sub = subRes.rows[0];
        if (sub.status === 'acknowledged') {
          await client.query('ROLLBACK');
          return res.status(409).json({ error: 'Assignment is already acknowledged' });
        }

        const updated = await client.query(
          `UPDATE submissions
           SET status = 'acknowledged', acknowledged_by = $1, acknowledged_at = now()
           WHERE id = $2
           RETURNING *`,
          [userId, sub.id]
        );

        await client.query('COMMIT');
        return res.status(200).json({
          message: 'Submission acknowledged successfully',
          submission: updated.rows[0],
        });
      }

      // Group assignment
      const groupRes = await client.query(
        `SELECT g.id, g.leader_id
         FROM groups g
         INNER JOIN group_members gm ON g.id = gm.group_id
         WHERE gm.student_id = $1 AND g.course_id = $2
         FOR UPDATE`,
        [userId, a.course_id]
      );

      if (groupRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Join or create a group in this course first' });
      }

      const group = groupRes.rows[0];

      // Check leader strictly
      if (group.leader_id !== userId) {
        await client.query('ROLLBACK');
        return res.status(403).json({ error: 'Only your group leader can acknowledge this submission' });
      }

      const subRes = await client.query(
        `SELECT * FROM submissions WHERE assignment_id = $1 AND group_id = $2 FOR UPDATE`,
        [id, group.id]
      );

      if (subRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Submit the assignment before acknowledging' });
      }

      const sub = subRes.rows[0];
      if (sub.status === 'acknowledged') {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Assignment is already acknowledged' });
      }

      const updated = await client.query(
        `UPDATE submissions
         SET status = 'acknowledged', acknowledged_by = $1, acknowledged_at = now()
         WHERE id = $2
         RETURNING *`,
        [userId, sub.id]
      );

      await client.query('COMMIT');
      return res.status(200).json({
        message: 'Submission acknowledged successfully for the entire group',
        submission: updated.rows[0],
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  })
);

// DELETE /api/assignments/:id/submit
assignmentRouter.delete(
  '/:id/submit',
  requireAuth,
  requireRole('student'),
  validateUuidParam('id'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;

    const assignRes = await query('SELECT * FROM assignments WHERE id = $1', [id]);
    if (assignRes.rows.length === 0) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    const a = assignRes.rows[0];

    await assertEnrolled(userId, a.course_id);

    if (a.submission_type === 'individual') {
      const subRes = await query(
        `SELECT * FROM submissions WHERE assignment_id = $1 AND student_id = $2`,
        [id, userId]
      );

      if (subRes.rows.length === 0) {
        return res.status(404).json({ error: 'No submission found' });
      }

      const sub = subRes.rows[0];
      if (sub.status !== 'submitted') {
        return res.status(400).json({ error: 'Cannot undo an acknowledged submission' });
      }

      const del = await query(
        "DELETE FROM submissions WHERE id = $1 AND status = 'submitted'",
        [sub.id]
      );
      if (del.rowCount === 0) {
        return res.status(409).json({ error: 'This submission was just acknowledged and can no longer be undone' });
      }
      return res.status(200).json({ message: 'Submission undone successfully' });
    }

    // Group submission
    const group = await getStudentGroupInCourse(userId, a.course_id);
    if (!group) {
      return res.status(400).json({ error: 'You are not in a group for this course' });
    }

    const subRes = await query(
      `SELECT * FROM submissions WHERE assignment_id = $1 AND group_id = $2`,
      [id, group.id]
    );

    if (subRes.rows.length === 0) {
      return res.status(404).json({ error: 'No submission found' });
    }

    const sub = subRes.rows[0];
    if (sub.status !== 'submitted') {
      return res.status(400).json({ error: 'Cannot undo an acknowledged submission' });
    }

    // Allowed for submitter or group leader
    if (sub.submitted_by !== userId && group.leader_id !== userId) {
      return res.status(403).json({ error: 'Only the student who submitted or the group leader can undo this submission' });
    }

    // The status condition makes this safe if the leader acknowledges at the same moment
    const del = await query(
      "DELETE FROM submissions WHERE id = $1 AND status = 'submitted'",
      [sub.id]
    );
    if (del.rowCount === 0) {
      return res.status(409).json({ error: 'This submission was just acknowledged and can no longer be undone' });
    }
    return res.status(200).json({ message: 'Group submission undone successfully' });
  })
);

export default assignmentRouter;
