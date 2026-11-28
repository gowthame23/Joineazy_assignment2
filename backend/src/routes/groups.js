import express from 'express';
import { z } from 'zod';
import { query, pool } from '../db/pool.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateUuidParam } from '../middleware/validate.js';
import { asyncHandler } from '../utils/http.js';
import { assertCourseProfessor, assertEnrolled } from '../db/access.js';

export const groupRouter = express.Router();
export const courseGroupsRouter = express.Router({ mergeParams: true });

const createGroupSchema = z.object({
  name: z.string().trim().min(2, 'Group name must be at least 2 characters').max(255),
});

const addMemberSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or Student ID is required'),
});

const changeLeaderSchema = z.object({
  studentId: z.string().uuid('studentId must be a valid UUID'),
});

// ---------------- COURSE-SCOPED ROUTES: /api/courses/:courseId/groups ----------------

// GET /api/courses/:courseId/groups/mine
courseGroupsRouter.get(
  '/mine',
  requireAuth,
  requireRole('student'),
  validateUuidParam('courseId'),
  asyncHandler(async (req, res) => {
    const { courseId } = req.params;
    const userId = req.user.id;

    await assertEnrolled(userId, courseId);

    const groupRes = await query(
      `SELECT g.id, g.name, g.leader_id, g.created_at
       FROM groups g
       INNER JOIN group_members gm ON g.id = gm.group_id
       WHERE g.course_id = $1 AND gm.student_id = $2`,
      [courseId, userId]
    );

    if (groupRes.rows.length === 0) {
      return res.status(200).json(null);
    }

    const g = groupRes.rows[0];

    const membersRes = await query(
      `SELECT u.id, u.name, u.email, u.student_id, gm.joined_at
       FROM group_members gm
       INNER JOIN users u ON gm.student_id = u.id
       WHERE gm.group_id = $1
       ORDER BY gm.joined_at ASC`,
      [g.id]
    );

    return res.status(200).json({
      id: g.id,
      name: g.name,
      leaderId: g.leader_id,
      createdAt: g.created_at,
      members: membersRes.rows.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        studentId: m.student_id,
        joinedAt: m.joined_at,
        isLeader: m.id === g.leader_id,
      })),
    });
  })
);

// GET /api/courses/:courseId/groups
courseGroupsRouter.get(
  '/',
  requireAuth,
  requireRole('professor'),
  validateUuidParam('courseId'),
  asyncHandler(async (req, res) => {
    const { courseId } = req.params;
    await assertCourseProfessor(req.user.id, courseId);

    const groupsRes = await query(
      `SELECT g.id, g.name, g.leader_id, g.created_at, u.name AS leader_name, u.email AS leader_email
       FROM groups g
       INNER JOIN users u ON g.leader_id = u.id
       WHERE g.course_id = $1
       ORDER BY g.name ASC`,
      [courseId]
    );

    const groups = [];
    for (const g of groupsRes.rows) {
      const membersRes = await query(
        `SELECT u.id, u.name, u.email, u.student_id, gm.joined_at
         FROM group_members gm
         INNER JOIN users u ON gm.student_id = u.id
         WHERE gm.group_id = $1
         ORDER BY gm.joined_at ASC`,
        [g.id]
      );

      groups.push({
        id: g.id,
        name: g.name,
        leaderId: g.leader_id,
        leader: {
          id: g.leader_id,
          name: g.leader_name,
          email: g.leader_email,
        },
        createdAt: g.created_at,
        members: membersRes.rows.map((m) => ({
          id: m.id,
          name: m.name,
          email: m.email,
          studentId: m.student_id,
          joinedAt: m.joined_at,
          isLeader: m.id === g.leader_id,
        })),
      });
    }

    return res.status(200).json(groups);
  })
);

// POST /api/courses/:courseId/groups
courseGroupsRouter.post(
  '/',
  requireAuth,
  requireRole('student'),
  validateUuidParam('courseId'),
  validateBody(createGroupSchema),
  asyncHandler(async (req, res) => {
    const { courseId } = req.params;
    const userId = req.user.id;
    const { name } = req.body;

    await assertEnrolled(userId, courseId);

    // Check if already in a group in this course
    const existingGroup = await query(
      `SELECT 1 FROM group_members WHERE course_id = $1 AND student_id = $2`,
      [courseId, userId]
    );
    if (existingGroup.rows.length > 0) {
      return res.status(409).json({ error: 'You are already in a group in this course' });
    }

    // Check group name uniqueness in this course
    const existingName = await query(
      `SELECT 1 FROM groups WHERE course_id = $1 AND LOWER(name) = LOWER($2)`,
      [courseId, name]
    );
    if (existingName.rows.length > 0) {
      return res.status(409).json({ error: 'A group with this name already exists in this course' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const groupRes = await client.query(
        `INSERT INTO groups (course_id, name, leader_id)
         VALUES ($1, $2, $3)
         RETURNING id, course_id, name, leader_id, created_at`,
        [courseId, name, userId]
      );
      const group = groupRes.rows[0];

      await client.query(
        `INSERT INTO group_members (group_id, course_id, student_id)
         VALUES ($1, $2, $3)`,
        [group.id, courseId, userId]
      );

      await client.query('COMMIT');

      // Get user details
      const userRes = await query(
        `SELECT id, name, email, student_id FROM users WHERE id = $1`,
        [userId]
      );
      const u = userRes.rows[0];

      return res.status(201).json({
        id: group.id,
        courseId: group.course_id,
        name: group.name,
        leaderId: group.leader_id,
        createdAt: group.created_at,
        members: [
          {
            id: u.id,
            name: u.name,
            email: u.email,
            studentId: u.student_id,
            isLeader: true,
          },
        ],
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  })
);

// ---------------- ROOT GROUP ROUTES: /api/groups/:id/... ----------------

// POST /api/groups/:id/members
groupRouter.post(
  '/:id/members',
  requireAuth,
  requireRole('student'),
  validateUuidParam('id'),
  validateBody(addMemberSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;
    const { identifier } = req.body;

    const groupRes = await query('SELECT * FROM groups WHERE id = $1', [id]);
    if (groupRes.rows.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }
    const group = groupRes.rows[0];

    // Only leader can add members
    if (group.leader_id !== userId) {
      return res.status(403).json({ error: 'Only the group leader can add members' });
    }

    // Find the target student
    const studentRes = await query(
      `SELECT id, name, email, student_id FROM users
       WHERE role = 'student' AND (LOWER(email) = LOWER($1) OR student_id = $1)`,
      [identifier]
    );

    if (studentRes.rows.length === 0) {
      return res.status(404).json({ error: 'Student not found with that email or Student ID' });
    }
    const targetStudent = studentRes.rows[0];

    // Check if target is enrolled in the course
    const isTargetEnrolled = await query(
      `SELECT 1 FROM course_enrollments WHERE course_id = $1 AND student_id = $2`,
      [group.course_id, targetStudent.id]
    );
    if (isTargetEnrolled.rows.length === 0) {
      return res.status(400).json({ error: 'Student is not enrolled in this course' });
    }

    // Check if target is already in a group in this course
    const isTargetInGroup = await query(
      `SELECT 1 FROM group_members WHERE course_id = $1 AND student_id = $2`,
      [group.course_id, targetStudent.id]
    );
    if (isTargetInGroup.rows.length > 0) {
      return res.status(409).json({ error: 'Student is already in a group in this course' });
    }

    await query(
      `INSERT INTO group_members (group_id, course_id, student_id)
       VALUES ($1, $2, $3)`,
      [group.id, group.course_id, targetStudent.id]
    );

    return res.status(201).json({
      message: 'Member added successfully',
      member: {
        id: targetStudent.id,
        name: targetStudent.name,
        email: targetStudent.email,
        studentId: targetStudent.student_id,
        isLeader: false,
      },
    });
  })
);

// DELETE /api/groups/:id/members/:studentId
groupRouter.delete(
  '/:id/members/:studentId',
  requireAuth,
  requireRole('student'),
  validateUuidParam('id'),
  validateUuidParam('studentId'),
  asyncHandler(async (req, res) => {
    const { id, studentId } = req.params;
    const userId = req.user.id;

    const groupRes = await query('SELECT * FROM groups WHERE id = $1', [id]);
    if (groupRes.rows.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }
    const group = groupRes.rows[0];

    // Allowed if leader removing someone, or member removing themselves
    if (group.leader_id !== userId && studentId !== userId) {
      return res.status(403).json({ error: 'You are not authorized to remove this member' });
    }

    const memberRes = await query(
      'SELECT 1 FROM group_members WHERE group_id = $1 AND student_id = $2',
      [id, studentId]
    );
    if (memberRes.rows.length === 0) {
      return res.status(404).json({ error: 'Member not found in this group' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Remove the member
      await client.query(
        'DELETE FROM group_members WHERE group_id = $1 AND student_id = $2',
        [id, studentId]
      );

      // Remaining members sorted by joined_at ASC
      const remainingRes = await client.query(
        `SELECT student_id FROM group_members WHERE group_id = $1 ORDER BY joined_at ASC`,
        [id]
      );

      if (remainingRes.rows.length === 0) {
        // Nobody left, delete group
        await client.query('DELETE FROM groups WHERE id = $1', [id]);
        await client.query('COMMIT');
        return res.status(200).json({ message: 'Member removed and empty group deleted' });
      }

      // If the leader was removed, assign new leader
      if (group.leader_id === studentId) {
        const newLeaderId = remainingRes.rows[0].student_id;
        await client.query('UPDATE groups SET leader_id = $1 WHERE id = $2', [newLeaderId, id]);
      }

      await client.query('COMMIT');
      return res.status(200).json({ message: 'Member removed successfully' });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  })
);

// PATCH /api/groups/:id/leader
groupRouter.patch(
  '/:id/leader',
  requireAuth,
  requireRole('student'),
  validateUuidParam('id'),
  validateBody(changeLeaderSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;
    const { studentId } = req.body;

    const groupRes = await query('SELECT * FROM groups WHERE id = $1', [id]);
    if (groupRes.rows.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }
    const group = groupRes.rows[0];

    if (group.leader_id !== userId) {
      return res.status(403).json({ error: 'Only the current leader can transfer leadership' });
    }

    // Verify target student is a member of this group
    const memberRes = await query(
      'SELECT 1 FROM group_members WHERE group_id = $1 AND student_id = $2',
      [id, studentId]
    );
    if (memberRes.rows.length === 0) {
      return res.status(400).json({ error: 'Target student must be a member of this group' });
    }

    await query('UPDATE groups SET leader_id = $1 WHERE id = $2', [studentId, id]);

    return res.status(200).json({
      message: 'Leadership transferred successfully',
      newLeaderId: studentId,
    });
  })
);

export default groupRouter;
