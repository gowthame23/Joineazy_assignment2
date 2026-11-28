# Joineazy LMS - REST API Specification (Round 2)

Complete specification for the Joineazy Round 2 backend REST API, featuring course-scoped assignments, per-course groups, individual and group submissions, and leader-only acknowledgment transactions.

---

## Global Headers & Authentication

All private endpoints require an `Authorization` header containing a valid JWT Bearer token:
```http
Authorization: Bearer <jwt_token>
```

All responses are formatted in JSON with camelCase keys.
Standard error response schema:
```json
{
  "error": "Descriptive human-readable error message"
}
```

---

## 1. Authentication Endpoints (`/api/auth`)

### `POST /api/auth/register`
Creates a new student or professor user account.

**Who:** Public

**Request Body (Student):**
```json
{
  "name": "Aarav Patel",
  "email": "student1@joineazy.com",
  "password": "Password123",
  "role": "student",
  "studentId": "STU2001"
}
```

**Request Body (Professor):**
```json
{
  "name": "Dr. Anita Sharma",
  "email": "prof.sharma@joineazy.com",
  "password": "Password123",
  "role": "professor",
  "department": "Computer Science",
  "inviteCode": "joineazy-prof-2026"
}
```

**Validation:** password is 8+ characters with a letter and a number. Students need `studentId`. Professors need a valid `inviteCode` and a `department` (2–100 characters; letters, spaces and `& - . , ' ( )` only). Invalid input returns `400` with `{ "error": "<field>: <message>" }`; a wrong invite code returns `403`.

**Response (HTTP 201 Created):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "e6a1005b-42fa-4509-9ec6-8d629a8a7df0",
    "name": "Aarav Patel",
    "email": "student1@joineazy.com",
    "role": "student",
    "studentId": "STU2001",
    "department": null
  },
  "redirectTo": "/student"
}
```

---

### `POST /api/auth/login`
Authenticates existing users via email and password.

**Who:** Public

**Request Body:**
```json
{
  "email": "prof.sharma@joineazy.com",
  "password": "password123"
}
```

**Response (HTTP 200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "1894d039-38b4-4822-ba8f-a9cb99e984a1",
    "name": "Dr. Anita Sharma",
    "email": "prof.sharma@joineazy.com",
    "role": "professor",
    "studentId": null,
    "department": "Computer Science"
  },
  "redirectTo": "/professor"
}
```

---

### `GET /api/auth/me`
Retrieves currently authenticated user profile.

**Who:** Authenticated user

**Response (HTTP 200 OK):**
```json
{
  "user": {
    "id": "1894d039-38b4-4822-ba8f-a9cb99e984a1",
    "name": "Dr. Anita Sharma",
    "email": "prof.sharma@joineazy.com",
    "role": "professor",
    "studentId": null,
    "department": "Computer Science"
  }
}
```

---

## 2. Courses Endpoints (`/api/courses`)

### `GET /api/courses`
Lists courses relevant to the user.

**Who:** Enrolled student or teaching professor

**Response for Student (HTTP 200 OK):**
```json
[
  {
    "id": "018f3a21-998b-4a57-814a-10f7692be432",
    "code": "CS301",
    "title": "Web Development",
    "description": "Modern full-stack web application development.",
    "color": "#4F46E5",
    "professor": {
      "id": "1894d039-38b4-4822-ba8f-a9cb99e984a1",
      "name": "Dr. Anita Sharma"
    },
    "assignmentCount": 4,
    "completedCount": 2,
    "pendingCount": 1,
    "overdueCount": 0,
    "nextDeadline": "2026-12-05T18:29:00.000Z"
  }
]
```

**Response for Professor (HTTP 200 OK):**
```json
[
  {
    "id": "018f3a21-998b-4a57-814a-10f7692be432",
    "code": "CS301",
    "title": "Web Development",
    "description": "Modern full-stack web application development.",
    "color": "#4F46E5",
    "studentCount": 10,
    "assignmentCount": 4,
    "groupCount": 3,
    "statusCounts": {
      "acknowledged": 8,
      "submitted": 4,
      "notStarted": 12,
      "overdue": 2
    }
  }
]
```

---

### `POST /api/courses`
Creates a new course.

**Who:** Professor

**Request Body:**
```json
{
  "code": "CS505",
  "title": "Distributed Systems",
  "description": "Consensus protocols, Raft, and scalable microservices.",
  "color": "#0284C7"
}
```

**Response (HTTP 201 Created):**
```json
{
  "id": "9bb21980-36a4-4df1-8608-410e53a251f2",
  "code": "CS505",
  "title": "Distributed Systems",
  "description": "Consensus protocols, Raft, and scalable microservices.",
  "color": "#0284C7",
  "professorId": "1894d039-38b4-4822-ba8f-a9cb99e984a1",
  "createdAt": "2026-11-27T00:30:00.000Z"
}
```

---

### `GET /api/courses/:id`
Retrieves course details.

**Who:** Enrolled student or owning professor

**Response (HTTP 200 OK):**
```json
{
  "id": "018f3a21-998b-4a57-814a-10f7692be432",
  "code": "CS301",
  "title": "Web Development",
  "description": "Modern full-stack web development.",
  "color": "#4F46E5",
  "createdAt": "2026-11-20T10:00:00.000Z",
  "professor": {
    "id": "1894d039-38b4-4822-ba8f-a9cb99e984a1",
    "name": "Dr. Anita Sharma",
    "email": "prof.sharma@joineazy.com",
    "department": "Computer Science"
  },
  "studentCount": 10,
  "assignmentCount": 4,
  "groupCount": 3
}
```

---

### `PATCH /api/courses/:id`
Updates course metadata.

**Who:** Owning professor

**Request Body:**
```json
{
  "title": "Advanced Web Development",
  "color": "#7C3AED"
}
```

**Response (HTTP 200 OK):** Updated course object.

---

### `DELETE /api/courses/:id`
Deletes a course and cascades to all its enrollments, groups, assignments, and submissions.

**Who:** Owning professor

**Response (HTTP 200 OK):**
```json
{
  "message": "Course deleted successfully"
}
```

---

### `GET /api/courses/:id/students`
Lists all enrolled students and their assigned group in the course.

**Who:** Owning professor

**Response (HTTP 200 OK):**
```json
[
  {
    "id": "995a32b0-8c29-4592-80ea-e05417937418",
    "name": "Aarav Patel",
    "email": "student1@joineazy.com",
    "studentId": "STU2001",
    "enrolledAt": "2026-11-27T00:30:00.000Z",
    "groupName": "Alpha Devs",
    "groupId": "3b23c21a-96e0-4965-b749-cfa00305a411"
  }
]
```

---

### `POST /api/courses/:id/enroll`
Enrolls students by email or Student ID.

**Who:** Owning professor

**Request Body:**
```json
{
  "identifiers": ["student1@joineazy.com", "STU2012", "unknown@domain.com"]
}
```

**Response (HTTP 200 OK):**
```json
{
  "enrolled": [
    { "id": "...", "name": "Riya Sen", "email": "student12@joineazy.com", "studentId": "STU2012" }
  ],
  "notFound": ["unknown@domain.com"],
  "alreadyEnrolled": [
    { "id": "...", "name": "Aarav Patel", "email": "student1@joineazy.com", "studentId": "STU2001" }
  ]
}
```

---

### `DELETE /api/courses/:id/students/:studentId`
Unenrolls a student from the course.

**Who:** Owning professor

**Response (HTTP 200 OK):**
```json
{
  "message": "Student removed from course"
}
```

---

### `GET /api/courses/:id/analytics`
Returns aggregate status metrics for all assignments in a course.

**Who:** Owning professor

**Response (HTTP 200 OK):**
```json
[
  {
    "id": "19b380dc-3b95-46f9-8472-a160d5bfae79",
    "title": "HTML5 & Semantic Web Foundations",
    "submissionType": "individual",
    "deadline": "2026-11-20T00:00:00.000Z",
    "expected": 10,
    "acknowledged": 8,
    "submitted": 1,
    "notStarted": 0,
    "overdue": 1
  }
]
```

---

## 3. Assignment Endpoints (`/api/assignments` & `/api/courses/:courseId/assignments`)

### `GET /api/courses/:courseId/assignments`
Lists assignments for a given course.

**Who:** Enrolled student or course professor

**Student Response (HTTP 200 OK):**
```json
[
  {
    "id": "19b380dc-3b95-46f9-8472-a160d5bfae79",
    "courseId": "018f3a21-998b-4a57-814a-10f7692be432",
    "title": "Full-Stack Architecture Plan",
    "description": "Team project architecture submission.",
    "deadline": "2026-11-24T00:00:00.000Z",
    "submissionType": "group",
    "submissionLink": "https://drive.google.com/drive/folders/...",
    "createdAt": "2026-11-20T00:00:00.000Z",
    "myStatus": "acknowledged",
    "isLate": false,
    "isLeader": true,
    "groupName": "Alpha Devs"
  }
]
```

**Professor Response (HTTP 200 OK):**
```json
[
  {
    "id": "19b380dc-3b95-46f9-8472-a160d5bfae79",
    "courseId": "018f3a21-998b-4a57-814a-10f7692be432",
    "title": "Full-Stack Architecture Plan",
    "description": "Team project architecture submission.",
    "deadline": "2026-11-24T00:00:00.000Z",
    "submissionType": "group",
    "submissionLink": "https://drive.google.com/drive/folders/...",
    "createdAt": "2026-11-20T00:00:00.000Z",
    "counts": {
      "expected": 3,
      "acknowledged": 1,
      "submitted": 1,
      "notStarted": 0,
      "overdue": 1
    }
  }
]
```

---

### `POST /api/courses/:courseId/assignments`
Creates a new assignment for a course.

**Who:** Owning professor

**Request Body:**
```json
{
  "title": "Sprint 3: Final Delivery",
  "description": "Submit final documentation and demo video URL.",
  "deadline": "2026-12-15T23:59:00.000Z",
  "submissionType": "group",
  "submissionLink": "https://drive.google.com/drive/folders/assignment-final"
}
```

**Response (HTTP 201 Created):** Assignment details object.

---

### `GET /api/assignments/:id`
Retrieves detailed assignment status.

**Who:** Enrolled student or owning professor

**Student Response (HTTP 200 OK):**
```json
{
  "id": "19b380dc-3b95-46f9-8472-a160d5bfae79",
  "courseId": "018f3a21-998b-4a57-814a-10f7692be432",
  "title": "Full-Stack Architecture Plan",
  "description": "Team project architecture submission.",
  "deadline": "2026-11-24T00:00:00.000Z",
  "submissionType": "group",
  "submissionLink": "https://drive.google.com/drive/folders/...",
  "course": {
    "id": "018f3a21-998b-4a57-814a-10f7692be432",
    "code": "CS301",
    "title": "Web Development",
    "color": "#4F46E5"
  },
  "mySubmission": {
    "id": "sub-uuid",
    "status": "acknowledged",
    "submittedAt": "2026-11-23T18:00:00.000Z",
    "submittedBy": { "id": "...", "name": "Diya Sharma" },
    "acknowledgedAt": "2026-11-23T20:00:00.000Z",
    "acknowledgedBy": { "id": "...", "name": "Aarav Patel" },
    "isLate": false
  },
  "effectiveStatus": "acknowledged",
  "group": {
    "id": "grp-uuid",
    "name": "Alpha Devs",
    "leaderId": "lead-uuid",
    "members": [
      { "id": "...", "name": "Aarav Patel", "email": "...", "isLeader": true },
      { "id": "...", "name": "Diya Sharma", "email": "...", "isLeader": false }
    ]
  },
  "canAcknowledge": true
}
```

---

### `PATCH /api/assignments/:id`
Updates assignment details.

**Who:** Owning professor

**Note:** If submissions exist, changing `submissionType` returns `409 Conflict`.

---

### `DELETE /api/assignments/:id`
Deletes an assignment.

**Who:** Owning professor

---

### `GET /api/assignments/:id/submissions?status=all|not_started|submitted|acknowledged|overdue&q=`
Lists submissions for an assignment with status filter and search query.

**Who:** Owning professor

**Group Assignment Response (HTTP 200 OK):**
```json
{
  "submissions": [
    {
      "groupId": "3b23c21a-96e0-4965-b749-cfa00305a411",
      "groupName": "Alpha Devs",
      "leader": { "id": "...", "name": "Aarav Patel" },
      "members": [
        { "id": "...", "name": "Aarav Patel", "email": "student1@joineazy.com" },
        { "id": "...", "name": "Diya Sharma", "email": "student2@joineazy.com" }
      ],
      "status": "acknowledged",
      "submittedAt": "2026-11-23T18:00:00.000Z",
      "submittedBy": "Diya Sharma",
      "acknowledgedAt": "2026-11-23T20:00:00.000Z",
      "acknowledgedBy": "Aarav Patel",
      "isLate": false
    }
  ],
  "ungroupedStudents": [
    { "id": "...", "name": "Riya Sen", "email": "student12@joineazy.com", "studentId": "STU2012" }
  ],
  "counts": {
    "all": 3,
    "notStarted": 0,
    "submitted": 1,
    "acknowledged": 1,
    "overdue": 1
  }
}
```

---

### `POST /api/assignments/:id/submit`
Submits an assignment. For individual work, creates submission for the student. For group work, any group member can submit for the group.

**Who:** Enrolled student

**Response (HTTP 201 Created):**
```json
{
  "message": "Group assignment submitted successfully",
  "submission": { ... }
}
```

---

### `POST /api/assignments/:id/acknowledge`
Acknowledges a submitted assignment. For individual work, the student acknowledges. For group work, **ONLY the group leader** can acknowledge inside a serializable transaction with `SELECT ... FOR UPDATE`.

**Who:** Student (individual) or Group Leader (group work)

**Response (HTTP 200 OK):**
```json
{
  "message": "Submission acknowledged successfully for the entire group",
  "submission": { ... }
}
```

**Errors:**
- Non-leader attempting to acknowledge group work -> `403 Forbidden` (`{"error": "Only your group leader can acknowledge this submission"}`)
- Not submitted yet -> `400 Bad Request` (`{"error": "Submit the assignment before acknowledging"}`)
- Already acknowledged -> `409 Conflict` (`{"error": "Assignment is already acknowledged"}`)

---

### `DELETE /api/assignments/:id/submit`
Undoes a submission while status is `'submitted'`. Allowed for the person who submitted or the group leader.

**Who:** Submitting student or group leader

**Response (HTTP 200 OK):**
```json
{
  "message": "Group submission undone successfully"
}
```

---

## 4. Groups Endpoints (`/api/groups` & `/api/courses/:courseId/groups`)

### `GET /api/courses/:courseId/groups/mine`
Retrieves current student's group in the course.

**Who:** Enrolled student

**Response (HTTP 200 OK):**
```json
{
  "id": "3b23c21a-96e0-4965-b749-cfa00305a411",
  "name": "Alpha Devs",
  "leaderId": "lead-uuid",
  "createdAt": "2026-11-20T00:00:00.000Z",
  "members": [
    { "id": "...", "name": "Aarav Patel", "email": "student1@joineazy.com", "studentId": "STU2001", "joinedAt": "...", "isLeader": true },
    { "id": "...", "name": "Diya Sharma", "email": "student2@joineazy.com", "studentId": "STU2002", "joinedAt": "...", "isLeader": false }
  ]
}
```

---

### `GET /api/courses/:courseId/groups`
Lists all groups in a course with member details.

**Who:** Owning professor

---

### `POST /api/courses/:courseId/groups`
Creates a new group in a course. The creator becomes the initial leader.

**Who:** Enrolled student not currently in any group in this course

**Request Body:**
```json
{
  "name": "Cloud Titans"
}
```

**Response (HTTP 201 Created):** Group object with initial creator member.

---

### `POST /api/groups/:id/members`
Adds an enrolled student to the group by email or student ID.

**Who:** Group leader

**Request Body:**
```json
{
  "identifier": "student3@joineazy.com"
}
```

**Response (HTTP 201 Created):**
```json
{
  "message": "Member added successfully",
  "member": {
    "id": "...",
    "name": "Rohan Verma",
    "email": "student3@joineazy.com",
    "studentId": "STU2003",
    "isLeader": false
  }
}
```

---

### `DELETE /api/groups/:id/members/:studentId`
Removes a member from the group. If the leader leaves, the longest-standing member becomes the new leader. If nobody is left, the group is deleted.

**Who:** Group leader removing someone, or member leaving

**Response (HTTP 200 OK):**
```json
{
  "message": "Member removed successfully"
}
```

---

### `PATCH /api/groups/:id/leader`
Transfers group leadership to another existing member.

**Who:** Current group leader

**Request Body:**
```json
{
  "studentId": "member-uuid"
}
```

**Response (HTTP 200 OK):**
```json
{
  "message": "Leadership transferred successfully",
  "newLeaderId": "member-uuid"
}
```
