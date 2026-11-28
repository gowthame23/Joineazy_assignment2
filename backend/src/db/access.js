import { query } from './pool.js';
import { HttpError } from '../utils/http.js';

export async function isEnrolled(studentId, courseId) {
  const res = await query(
    'SELECT 1 FROM course_enrollments WHERE student_id = $1 AND course_id = $2',
    [studentId, courseId]
  );
  return res.rows.length > 0;
}

export async function isCourseProfessor(profId, courseId) {
  const res = await query(
    'SELECT 1 FROM courses WHERE id = $1 AND professor_id = $2',
    [courseId, profId]
  );
  return res.rows.length > 0;
}

export async function getCourseIdForAssignment(assignmentId) {
  const res = await query(
    'SELECT course_id FROM assignments WHERE id = $1',
    [assignmentId]
  );
  return res.rows[0]?.course_id || null;
}

export async function getStudentGroupInCourse(studentId, courseId) {
  const res = await query(
    `SELECT g.id, g.name, g.leader_id
     FROM groups g
     INNER JOIN group_members gm ON g.id = gm.group_id
     WHERE gm.student_id = $1 AND g.course_id = $2`,
    [studentId, courseId]
  );
  return res.rows[0] || null;
}

export async function assertEnrolled(studentId, courseId) {
  const enrolled = await isEnrolled(studentId, courseId);
  if (!enrolled) {
    throw new HttpError(403, 'You are not enrolled in this course');
  }
}

export async function assertCourseProfessor(profId, courseId) {
  const owns = await isCourseProfessor(profId, courseId);
  if (!owns) {
    throw new HttpError(403, 'You are not the instructor for this course');
  }
}

export async function assertCourseAccess(user, courseId) {
  if (user.role === 'professor') {
    await assertCourseProfessor(user.id, courseId);
  } else {
    await assertEnrolled(user.id, courseId);
  }
}
