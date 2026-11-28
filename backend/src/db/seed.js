import bcrypt from 'bcryptjs';
import { pool } from './pool.js';
import { runMigrations } from './migrate.js';

export async function seedDatabase() {
  await runMigrations();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log('Seeding Joineazy Round 2 database...');

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);

    // 1. Seed 2 Professors
    const profSharmaRes = await client.query(
      `INSERT INTO users (name, email, role, department, password_hash)
       VALUES ($1, $2, 'professor', $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = $1, department = $3, password_hash = $4
       RETURNING id`,
      ['Dr. Anita Sharma', 'prof.sharma@joineazy.com', 'Computer Science', passwordHash]
    );
    const profSharmaId = profSharmaRes.rows[0].id;

    const profRaoRes = await client.query(
      `INSERT INTO users (name, email, role, department, password_hash)
       VALUES ($1, $2, 'professor', $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = $1, department = $3, password_hash = $4
       RETURNING id`,
      ['Dr. Vikram Rao', 'prof.rao@joineazy.com', 'Mathematics', passwordHash]
    );
    const profRaoId = profRaoRes.rows[0].id;

    // 2. Seed 12 Students with Indian names & IDs STU2001..STU2012
    const studentData = [
      { name: 'Aarav Patel', email: 'student1@joineazy.com', studentId: 'STU2001' },
      { name: 'Diya Sharma', email: 'student2@joineazy.com', studentId: 'STU2002' },
      { name: 'Rohan Verma', email: 'student3@joineazy.com', studentId: 'STU2003' },
      { name: 'Ananya Iyer', email: 'student4@joineazy.com', studentId: 'STU2004' },
      { name: 'Ishaan Reddy', email: 'student5@joineazy.com', studentId: 'STU2005' },
      { name: 'Pooja Nair', email: 'student6@joineazy.com', studentId: 'STU2006' },
      { name: 'Kabir Mehta', email: 'student7@joineazy.com', studentId: 'STU2007' },
      { name: 'Sneha Kulkarni', email: 'student8@joineazy.com', studentId: 'STU2008' },
      { name: 'Aditya Joshi', email: 'student9@joineazy.com', studentId: 'STU2009' },
      { name: 'Meera Gupta', email: 'student10@joineazy.com', studentId: 'STU2010' },
      { name: 'Arjun Das', email: 'student11@joineazy.com', studentId: 'STU2011' },
      { name: 'Riya Sen', email: 'student12@joineazy.com', studentId: 'STU2012' },
    ];

    const studentMap = {};
    for (let i = 0; i < studentData.length; i++) {
      const s = studentData[i];
      const sRes = await client.query(
        `INSERT INTO users (name, email, student_id, role, password_hash)
         VALUES ($1, $2, $3, 'student', $4)
         ON CONFLICT (email) DO UPDATE SET name = $1, student_id = $3, password_hash = $4
         RETURNING id`,
        [s.name, s.email.toLowerCase(), s.studentId, passwordHash]
      );
      studentMap[`student${i + 1}`] = {
        id: sRes.rows[0].id,
        name: s.name,
        email: s.email,
        studentId: s.studentId,
      };
    }

    // 3. Seed 4 Courses
    const coursesData = [
      {
        code: 'CS301',
        title: 'Web Development',
        description: 'Modern full-stack web application development with React, Node.js, and databases.',
        color: '#4F46E5',
        professorId: profSharmaId,
      },
      {
        code: 'CS302',
        title: 'Database Systems',
        description: 'Relational database design, SQL querying, indexing, and transaction management.',
        color: '#0D9488',
        professorId: profSharmaId,
      },
      {
        code: 'MA201',
        title: 'Linear Algebra',
        description: 'Vector spaces, linear transformations, matrices, eigenvalues, and applications.',
        color: '#DB2777',
        professorId: profRaoId,
      },
      {
        code: 'CS410',
        title: 'Software Engineering Project',
        description: 'Capstone agile team engineering project, system architecture, and CI/CD deployment.',
        color: '#EA580C',
        professorId: profSharmaId,
      },
    ];

    const courseMap = {};
    for (const c of coursesData) {
      const cRes = await client.query(
        `INSERT INTO courses (code, title, description, color, professor_id)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (code) DO UPDATE SET title = $2, description = $3, color = $4, professor_id = $5
         RETURNING id`,
        [c.code, c.title, c.description, c.color, c.professorId]
      );
      courseMap[c.code] = cRes.rows[0].id;
    }

    // 4. Enroll Students (6-10 students per course; student12 is enrolled in CS301 only and has no group)
    const enrollments = {
      CS301: [1, 2, 3, 4, 5, 6, 7, 8, 9, 12], // 10 students (including student12)
      CS302: [1, 2, 3, 4, 5, 6, 7, 8],       // 8 students
      MA201: [3, 4, 5, 6, 7, 8, 9, 10],      // 8 students
      CS410: [1, 2, 3, 4, 5, 6],             // 6 students
    };

    for (const [code, studentNums] of Object.entries(enrollments)) {
      const courseId = courseMap[code];
      for (const num of studentNums) {
        const studentId = studentMap[`student${num}`].id;
        await client.query(
          `INSERT INTO course_enrollments (course_id, student_id)
           VALUES ($1, $2)
           ON CONFLICT (course_id, student_id) DO NOTHING`,
          [courseId, studentId]
        );
      }
    }

    // 5. Groups (3 members each in CS301 and CS410; student1 leads a group in CS301, student2 is a plain member)
    const groupsData = [
      {
        courseCode: 'CS301',
        name: 'Alpha Devs',
        leaderNum: 1,
        memberNums: [1, 2, 3],
      },
      {
        courseCode: 'CS301',
        name: 'Byte Crafters',
        leaderNum: 4,
        memberNums: [4, 5, 6],
      },
      {
        courseCode: 'CS301',
        name: 'Stack Masters',
        leaderNum: 7,
        memberNums: [7, 8, 9],
      },
      {
        courseCode: 'CS410',
        name: 'Agile Innovators',
        leaderNum: 1,
        memberNums: [1, 2, 3],
      },
      {
        courseCode: 'CS410',
        name: 'Cloud Titans',
        leaderNum: 4,
        memberNums: [4, 5, 6],
      },
    ];

    const groupMap = {};
    for (const g of groupsData) {
      const courseId = courseMap[g.courseCode];
      const leaderId = studentMap[`student${g.leaderNum}`].id;

      let gRes = await client.query(
        `SELECT id FROM groups WHERE course_id = $1 AND name = $2`,
        [courseId, g.name]
      );
      let groupId;
      if (gRes.rows.length > 0) {
        groupId = gRes.rows[0].id;
        await client.query(`UPDATE groups SET leader_id = $1 WHERE id = $2`, [leaderId, groupId]);
      } else {
        gRes = await client.query(
          `INSERT INTO groups (course_id, name, leader_id)
           VALUES ($1, $2, $3)
           RETURNING id`,
          [courseId, g.name, leaderId]
        );
        groupId = gRes.rows[0].id;
      }
      groupMap[`${g.courseCode}:${g.name}`] = groupId;

      for (const mNum of g.memberNums) {
        const memberId = studentMap[`student${mNum}`].id;
        await client.query(
          `INSERT INTO group_members (group_id, course_id, student_id)
           VALUES ($1, $2, $3)
           ON CONFLICT (course_id, student_id) DO UPDATE SET group_id = $1`,
          [groupId, courseId, memberId]
        );
      }
    }

    // 6. 10 Assignments (mixed individual & group, past deadlines + 1d, 3d, 10d future)
    const now = new Date();
    const past7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const past3d = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const past5d = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);
    const past4d = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000);
    const past2d = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

    const future1d = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);
    const future3d = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const future10d = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);

    const assignmentsList = [
      {
        courseCode: 'CS301',
        title: 'HTML5 & Semantic Web Foundations',
        description: 'Build an accessible multi-page site adhering to semantic HTML5 standards and WCAG 2.1 AA.',
        deadline: past7d,
        submissionType: 'individual',
        submissionLink: 'https://drive.google.com/drive/folders/joineazy-cs301-a1',
        createdBy: profSharmaId,
      },
      {
        courseCode: 'CS301',
        title: 'Full-Stack Architecture Plan',
        description: 'Team project plan including technical architecture diagram, database schema, and API contracts.',
        deadline: past3d,
        submissionType: 'group',
        submissionLink: 'https://drive.google.com/drive/folders/joineazy-cs301-a2',
        createdBy: profSharmaId,
      },
      {
        courseCode: 'CS301',
        title: 'Responsive CSS Grid & Flexbox Components',
        description: 'Design responsive layout primitives with zero horizontal scroll and mobile-first media queries.',
        deadline: future1d,
        submissionType: 'individual',
        submissionLink: 'https://drive.google.com/drive/folders/joineazy-cs301-a3',
        createdBy: profSharmaId,
      },
      {
        courseCode: 'CS301',
        title: 'RESTful API Design & OpenAPI Spec',
        description: 'Design comprehensive OpenAPI 3.0 specification for the team capstone project.',
        deadline: future3d,
        submissionType: 'group',
        submissionLink: 'https://drive.google.com/drive/folders/joineazy-cs301-a4',
        createdBy: profSharmaId,
      },
      {
        courseCode: 'CS302',
        title: 'Relational Schema Design & ERD Modeling',
        description: 'Design 3NF relational database schema and submit entity-relationship diagram with constraints.',
        deadline: past5d,
        submissionType: 'individual',
        submissionLink: 'https://drive.google.com/drive/folders/joineazy-cs302-a1',
        createdBy: profSharmaId,
      },
      {
        courseCode: 'CS302',
        title: 'Advanced SQL Queries & Index Tuning',
        description: 'Write complex analytical queries using window functions, CTEs, and analyze query execution plans.',
        deadline: future10d,
        submissionType: 'individual',
        submissionLink: 'https://drive.google.com/drive/folders/joineazy-cs302-a2',
        createdBy: profSharmaId,
      },
      {
        courseCode: 'MA201',
        title: 'Matrix Decompositions & Eigenvalues',
        description: 'Analytical proofs and computation of spectral decompositions and Singular Value Decomposition (SVD).',
        deadline: past4d,
        submissionType: 'individual',
        submissionLink: 'https://drive.google.com/drive/folders/joineazy-ma201-a1',
        createdBy: profRaoId,
      },
      {
        courseCode: 'MA201',
        title: 'Vector Spaces & Subspaces Proofs',
        description: 'Rigorous mathematical proofs regarding basis, dimension, linear independence, and orthogonality.',
        deadline: future3d,
        submissionType: 'individual',
        submissionLink: 'https://drive.google.com/drive/folders/joineazy-ma201-a2',
        createdBy: profRaoId,
      },
      {
        courseCode: 'CS410',
        title: 'Sprint 1: Architecture & CI Pipeline',
        description: 'Establish automated GitHub Actions CI pipeline, test coverage reports, and containerized dev environments.',
        deadline: past2d,
        submissionType: 'group',
        submissionLink: 'https://drive.google.com/drive/folders/joineazy-cs410-a1',
        createdBy: profSharmaId,
      },
      {
        courseCode: 'CS410',
        title: 'Sprint 2: MVP Feature Delivery',
        description: 'Deliver core business workflow endpoints with comprehensive integration tests and user authentication.',
        deadline: future10d,
        submissionType: 'group',
        submissionLink: 'https://drive.google.com/drive/folders/joineazy-cs410-a2',
        createdBy: profSharmaId,
      },
    ];

    const assignMap = {};
    for (const a of assignmentsList) {
      const courseId = courseMap[a.courseCode];
      let aRes = await client.query(
        `SELECT id FROM assignments WHERE course_id = $1 AND title = $2`,
        [courseId, a.title]
      );
      let aId;
      if (aRes.rows.length > 0) {
        aId = aRes.rows[0].id;
        await client.query(
          `UPDATE assignments
           SET description = $1, deadline = $2, submission_type = $3, submission_link = $4, updated_at = now()
           WHERE id = $5`,
          [a.description, a.deadline, a.submissionType, a.submissionLink, aId]
        );
      } else {
        aRes = await client.query(
          `INSERT INTO assignments (course_id, title, description, deadline, submission_type, submission_link, created_by)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id`,
          [courseId, a.title, a.description, a.deadline, a.submissionType, a.submissionLink, a.createdBy]
        );
        aId = aRes.rows[0].id;
      }
      assignMap[`${a.courseCode}:${a.title}`] = aId;
    }

    // 7. Submissions in every state:
    // - acknowledged on time
    // - acknowledged late
    // - submitted (waiting for acknowledgment)
    // - none (not started)
    // - overdue

    // CS301 Assignment 1 (Individual, past -7d):
    const a1Id = assignMap['CS301:HTML5 & Semantic Web Foundations'];
    // student1: acknowledged on time (-8d submitted, -7.5d acknowledged)
    await client.query(
      `INSERT INTO submissions (assignment_id, student_id, status, submitted_by, submitted_at, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, 'acknowledged', $2, now() - INTERVAL '8 days', $2, now() - INTERVAL '7 days 12 hours')
       ON CONFLICT (assignment_id, student_id) DO UPDATE SET status = 'acknowledged', acknowledged_at = now() - INTERVAL '7 days 12 hours'`,
      [a1Id, studentMap.student1.id]
    );

    // student2: acknowledged late (-6d submitted, -5d acknowledged, deadline was -7d)
    await client.query(
      `INSERT INTO submissions (assignment_id, student_id, status, submitted_by, submitted_at, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, 'acknowledged', $2, now() - INTERVAL '6 days', $2, now() - INTERVAL '5 days')
       ON CONFLICT (assignment_id, student_id) DO UPDATE SET status = 'acknowledged', acknowledged_at = now() - INTERVAL '5 days'`,
      [a1Id, studentMap.student2.id]
    );

    // student3: submitted (-8d submitted, waiting for acknowledgment -> now overdue)
    await client.query(
      `INSERT INTO submissions (assignment_id, student_id, status, submitted_by, submitted_at, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, 'submitted', $2, now() - INTERVAL '8 days', NULL, NULL)
       ON CONFLICT (assignment_id, student_id) DO UPDATE SET status = 'submitted'`,
      [a1Id, studentMap.student3.id]
    );
    // student12: no submission row + past deadline => OVERDUE

    // CS301 Assignment 2 (Group, past -3d):
    const a2Id = assignMap['CS301:Full-Stack Architecture Plan'];
    // Group "Alpha Devs" (student1 leader, student2 member): acknowledged on time (-4d submitted, -3.5d acked by student1)
    await client.query(
      `INSERT INTO submissions (assignment_id, group_id, status, submitted_by, submitted_at, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, 'acknowledged', $3, now() - INTERVAL '4 days', $3, now() - INTERVAL '3 days 12 hours')
       ON CONFLICT (assignment_id, group_id) DO UPDATE SET status = 'acknowledged', acknowledged_at = now() - INTERVAL '3 days 12 hours'`,
      [a2Id, groupMap['CS301:Alpha Devs'], studentMap.student1.id]
    );

    // Group "Byte Crafters" (student4 leader): submitted (-2d submitted by student5, waiting for leader student4 acknowledgment)
    await client.query(
      `INSERT INTO submissions (assignment_id, group_id, status, submitted_by, submitted_at, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, 'submitted', $3, now() - INTERVAL '2 days', NULL, NULL)
       ON CONFLICT (assignment_id, group_id) DO UPDATE SET status = 'submitted'`,
      [a2Id, groupMap['CS301:Byte Crafters'], studentMap.student5.id]
    );
    // Group "Stack Masters": no submission row + past deadline => OVERDUE

    // CS301 Assignment 3 (Individual, future +1d):
    const a3Id = assignMap['CS301:Responsive CSS Grid & Flexbox Components'];
    // student1: submitted (-2 hours, awaiting acknowledgment)
    await client.query(
      `INSERT INTO submissions (assignment_id, student_id, status, submitted_by, submitted_at, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, 'submitted', $2, now() - INTERVAL '2 hours', NULL, NULL)
       ON CONFLICT (assignment_id, student_id) DO UPDATE SET status = 'submitted'`,
      [a3Id, studentMap.student1.id]
    );
    // student2: no submission row + future deadline => NOT STARTED

    // CS301 Assignment 4 (Group, future +3d):
    const a4Id = assignMap['CS301:RESTful API Design & OpenAPI Spec'];
    // Group "Byte Crafters": submitted (-1 hour by member student5, waiting for leader student4 acknowledgment)
    await client.query(
      `INSERT INTO submissions (assignment_id, group_id, status, submitted_by, submitted_at, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, 'submitted', $3, now() - INTERVAL '1 hour', NULL, NULL)
       ON CONFLICT (assignment_id, group_id) DO UPDATE SET status = 'submitted'`,
      [a4Id, groupMap['CS301:Byte Crafters'], studentMap.student5.id]
    );
    // Group "Alpha Devs": NOT STARTED

    // CS302 Assignment 5 (Individual, past -5d):
    const a5Id = assignMap['CS302:Relational Schema Design & ERD Modeling'];
    // student1: acknowledged on time
    await client.query(
      `INSERT INTO submissions (assignment_id, student_id, status, submitted_by, submitted_at, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, 'acknowledged', $2, now() - INTERVAL '6 days', $2, now() - INTERVAL '5 days 6 hours')
       ON CONFLICT (assignment_id, student_id) DO UPDATE SET status = 'acknowledged'`,
      [a5Id, studentMap.student1.id]
    );
    // student2: no submission row + past deadline => OVERDUE

    // CS410 Assignment 9 (Group, past -2d):
    const a9Id = assignMap['CS410:Sprint 1: Architecture & CI Pipeline'];
    // Group "Agile Innovators" (leader student1): acknowledged late (-1d submitted, -12h acknowledged, deadline was -2d)
    await client.query(
      `INSERT INTO submissions (assignment_id, group_id, status, submitted_by, submitted_at, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, 'acknowledged', $3, now() - INTERVAL '1 day', $3, now() - INTERVAL '12 hours')
       ON CONFLICT (assignment_id, group_id) DO UPDATE SET status = 'acknowledged', acknowledged_at = now() - INTERVAL '12 hours'`,
      [a9Id, groupMap['CS410:Agile Innovators'], studentMap.student1.id]
    );

    // Group "Cloud Titans": submitted waiting for leader acknowledgment
    await client.query(
      `INSERT INTO submissions (assignment_id, group_id, status, submitted_by, submitted_at, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, 'submitted', $3, now() - INTERVAL '3 days', NULL, NULL)
       ON CONFLICT (assignment_id, group_id) DO UPDATE SET status = 'submitted'`,
      [a9Id, groupMap['CS410:Cloud Titans'], studentMap.student4.id]
    );

    await client.query('COMMIT');
    console.log('Round 2 seeding completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seeding failed:', err);
    throw err;
  } finally {
    client.release();
  }
}

// If executed directly: node src/db/seed.js
if (process.argv[1] === import.meta.filename || (process.argv[1] && process.argv[1].endsWith('seed.js'))) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
