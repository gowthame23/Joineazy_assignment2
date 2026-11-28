// Joineazy Round 2 API Smoke Tests
// Run with: npm run test:smoke

const API_BASE = process.env.API_URL || 'http://localhost:4000';

let testPassed = 0;
let testFailed = 0;

async function request(method, path, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const options = {
    method,
    headers,
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, options);
  let data = null;
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  return { status: res.status, data };
}

function assert(condition, testName, details = '') {
  if (condition) {
    console.log(`  PASS: ${testName}`);
    testPassed++;
  } else {
    console.error(`  FAIL: ${testName} - ${details}`);
    testFailed++;
  }
}

async function runSmokeTests() {
  console.log(`\nStarting Joineazy Round 2 API Smoke Tests against ${API_BASE}...\n`);

  try {
    // 1. Health check
    console.log('[1/8] Health Check...');
    const health = await request('GET', '/health');
    assert(health.status === 200 && health.data?.status === 'ok', 'GET /health returns 200 {status: "ok"}');

    // 2. Login both roles & verify redirectTo
    console.log('\n[2/8] Login Both Roles & Verify redirectTo...');
    const profLogin = await request('POST', '/api/auth/login', {
      email: 'prof.sharma@joineazy.com',
      password: 'password123',
    });
    assert(
      profLogin.status === 200 &&
        profLogin.data?.token &&
        profLogin.data?.user?.role === 'professor' &&
        profLogin.data?.redirectTo === '/professor',
      'Professor login succeeds with redirectTo: "/professor"'
    );
    const profToken = profLogin.data.token;

    const student1Login = await request('POST', '/api/auth/login', {
      email: 'student1@joineazy.com',
      password: 'password123',
    });
    assert(
      student1Login.status === 200 &&
        student1Login.data?.token &&
        student1Login.data?.user?.role === 'student' &&
        student1Login.data?.redirectTo === '/student',
      'Student1 (leader) login succeeds with redirectTo: "/student"'
    );
    const student1Token = student1Login.data.token;

    const student2Login = await request('POST', '/api/auth/login', {
      email: 'student2@joineazy.com',
      password: 'password123',
    });
    assert(
      student2Login.status === 200 &&
        student2Login.data?.token &&
        student2Login.data?.user?.role === 'student' &&
        student2Login.data?.redirectTo === '/student',
      'Student2 (member) login succeeds with redirectTo: "/student"'
    );
    const student2Token = student2Login.data.token;

    const student12Login = await request('POST', '/api/auth/login', {
      email: 'student12@joineazy.com',
      password: 'password123',
    });
    assert(student12Login.status === 200 && student12Login.data?.token, 'Student12 login succeeds');
    const student12Token = student12Login.data.token;

    // 3. Student course list
    console.log('\n[3/8] Student Course List...');
    const studentCourses = await request('GET', '/api/courses', null, student1Token);
    assert(
      studentCourses.status === 200 && Array.isArray(studentCourses.data) && studentCourses.data.length > 0,
      'GET /api/courses returns enrolled courses for student'
    );
    const cs301 = studentCourses.data.find((c) => c.code === 'CS301');
    assert(cs301 && cs301.professor?.name, 'Student course includes professor object and counts');

    // 4. Find group assignment in CS301 (RESTful API Design & OpenAPI Spec)
    console.log('\n[4/8] Group Workflow: Member Submits...');
    const assignmentsRes = await request('GET', `/api/courses/${cs301.id}/assignments`, null, student2Token);
    assert(assignmentsRes.status === 200 && Array.isArray(assignmentsRes.data), 'GET course assignments succeeds');

    const groupAssign = assignmentsRes.data.find(
      (a) => a.title.includes('RESTful API Design') && a.submissionType === 'group'
    );
    assert(groupAssign != null, 'Found target group assignment in CS301');

    // Submit as member (student2)
    // First, undo if already submitted in previous test run
    await request('DELETE', `/api/assignments/${groupAssign.id}/submit`, null, student1Token);

    const submitRes = await request('POST', `/api/assignments/${groupAssign.id}/submit`, {}, student2Token);
    assert(
      submitRes.status === 201 || submitRes.status === 200,
      'Student member can submit group assignment (POST /api/assignments/:id/submit)'
    );

    // 5. Member tries to acknowledge -> 403 Forbidden
    console.log('\n[5/8] Leader Security: Member Trying to Acknowledge -> 403...');
    const memberAck = await request('POST', `/api/assignments/${groupAssign.id}/acknowledge`, {}, student2Token);
    assert(
      memberAck.status === 403,
      'Member cannot acknowledge group submission (403 forbidden)',
      JSON.stringify(memberAck.data)
    );

    // 6. Group leader acknowledges -> 200 OK
    console.log('\n[6/8] Group Leader Acknowledges -> 200...');
    const leaderAck = await request('POST', `/api/assignments/${groupAssign.id}/acknowledge`, {}, student1Token);
    assert(
      leaderAck.status === 200,
      'Group leader successfully acknowledges submission (200 OK)',
      JSON.stringify(leaderAck.data)
    );

    // 7. Member sees 'acknowledged' on their page & Professor sees it with ?status=acknowledged
    console.log('\n[7/8] Submissions Verification across Roles...');
    const memberView = await request('GET', `/api/assignments/${groupAssign.id}`, null, student2Token);
    assert(
      memberView.status === 200 &&
        memberView.data?.effectiveStatus === 'acknowledged' &&
        memberView.data?.mySubmission?.status === 'acknowledged',
      'Student member view automatically reflects shared group acknowledged status'
    );

    const profFilterAck = await request(
      'GET',
      `/api/assignments/${groupAssign.id}/submissions?status=acknowledged`,
      null,
      profToken
    );
    assert(
      profFilterAck.status === 200 &&
        profFilterAck.data?.submissions?.some((s) => s.status === 'acknowledged'),
      'Professor filter ?status=acknowledged contains the group submission'
    );

    // 8. Enrollment security: Student from another course -> 403
    console.log('\n[8/8] Course Enrollment Boundary: Student from another course -> 403...');
    // student12 is only enrolled in CS301. Let's find CS302 assignment
    const profCourses = await request('GET', '/api/courses', null, profToken);
    const cs302 = profCourses.data.find((c) => c.code === 'CS302');
    const cs302Assignments = await request('GET', `/api/courses/${cs302.id}/assignments`, null, profToken);
    const cs302AssignId = cs302Assignments.data[0]?.id;

    const student12Forbidden = await request(
      'GET',
      `/api/assignments/${cs302AssignId}`,
      null,
      student12Token
    );
    assert(
      student12Forbidden.status === 403,
      'Unenrolled student accessing assignment returns 403 Forbidden'
    );

    console.log('\n----------------------------------------');
    console.log(`Smoke Tests Complete: ${testPassed} Passed, ${testFailed} Failed`);
    console.log('----------------------------------------\n');

    if (testFailed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Smoke test execution encountered fatal error:', err);
    process.exit(1);
  }
}

runSmokeTests();
