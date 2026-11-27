import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BookOpen,
  FileText,
  Users,
  Layers,
  BarChart3,
  Plus,
  Edit2,
  Trash2,
  ChevronRight,
  User,
  Search,
  UserPlus,
  AlertTriangle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { coursesApi } from '../api/courses';
import { assignmentsApi } from '../api/assignments';
import { groupsApi } from '../api/groups';
import AppShell from '../components/AppShell';
import {
  Tabs,
  Card,
  Button,
  Input,
  Textarea,
  Modal,
  ConfirmDialog,
  TypeTag,
  Countdown,
  ProgressRing,
  Avatar,
  EmptyState,
  Skeleton,
  TableSkeleton,
  LoadErrorState,
} from '../components/ui';
import { COURSE_COLORS } from '../constants/status';
import { toLocalDateInput, toLocalTimeInput } from '../utils/date';

export function ProfessorCoursePage() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [activeTab, setActiveTab] = useState('assignments');

  // Edit Course Modal
  const [editCourseModalOpen, setEditCourseModalOpen] = useState(false);
  const [editCode, setEditCode] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editColor, setEditColor] = useState('#4F46E5');
  const [editCourseLoading, setEditCourseLoading] = useState(false);

  // Delete Course Dialog
  const [deleteCourseOpen, setDeleteCourseOpen] = useState(false);
  const [deleteCourseLoading, setDeleteCourseLoading] = useState(false);

  // Assignment Create/Edit Modal
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDescription, setAssignDescription] = useState('');
  const [assignDate, setAssignDate] = useState('');
  const [assignTime, setAssignTime] = useState('23:59');
  const [assignType, setAssignType] = useState('individual'); // 'individual' | 'group'
  const [assignLink, setAssignLink] = useState('');
  const [assignFormErrors, setAssignFormErrors] = useState({});
  const [assignFormLoading, setAssignFormLoading] = useState(false);

  // Delete Assignment Dialog
  const [deleteAssignTarget, setDeleteAssignTarget] = useState(null);
  const [deleteAssignLoading, setDeleteAssignLoading] = useState(false);

  // Enroll Students Modal
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [enrollText, setEnrollText] = useState('');
  const [enrollLoading, setEnrollLoading] = useState(false);
  const [enrollSummary, setEnrollSummary] = useState(null);

  // Remove Student Dialog
  const [removeStudentTarget, setRemoveStudentTarget] = useState(null);
  const [removeStudentLoading, setRemoveStudentLoading] = useState(false);

  // Students Search
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  // `quiet` refreshes after an action without flashing the loading skeleton
  const loadAll = async (quiet = false) => {
    try {
      if (!quiet) setLoading(true);
      const [courseData, assignsData, studentsData, groupsData, analyticsData] =
        await Promise.all([
          coursesApi.get(courseId),
          assignmentsApi.listByCourse(courseId),
          coursesApi.getStudents(courseId),
          groupsApi.listByCourse(courseId),
          coursesApi.getAnalytics(courseId),
        ]);

      setCourse(courseData);
      setAssignments(assignsData);
      setStudents(studentsData);
      setGroups(groupsData);
      setAnalytics(analyticsData);

      // Pre-fill edit modal
      setEditCode(courseData.code);
      setEditTitle(courseData.title);
      setEditDescription(courseData.description || '');
      setEditColor(courseData.color || '#4F46E5');
      setLoadError(null);
    } catch (err) {
      console.error('Failed to load course details:', err);
      if (quiet) toast.error(err.message || 'Failed to refresh course');
      else setLoadError(err);
    } finally {
      if (!quiet) setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) {
      loadAll();
    }
  }, [courseId]);

  // Edit Course
  const handleEditCourse = async (e) => {
    e.preventDefault();
    setEditCourseLoading(true);
    try {
      await coursesApi.update(courseId, {
        code: editCode.trim().toUpperCase(),
        title: editTitle.trim(),
        description: editDescription.trim(),
        color: editColor,
      });
      toast.success('Course updated successfully');
      setEditCourseModalOpen(false);
      loadAll(true);
    } catch (err) {
      toast.error(err.message || 'Failed to update course');
    } finally {
      setEditCourseLoading(false);
    }
  };

  // Delete Course
  const handleDeleteCourse = async () => {
    setDeleteCourseLoading(true);
    try {
      await coursesApi.delete(courseId);
      toast.success('Course deleted');
      setDeleteCourseOpen(false);
      navigate('/professor', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Failed to delete course');
    } finally {
      setDeleteCourseLoading(false);
    }
  };

  // Open Create Assignment Modal
  const openCreateAssignment = () => {
    setEditingAssignment(null);
    setAssignTitle('');
    setAssignDescription('');

    // Default deadline to tomorrow 23:59
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setAssignDate(toLocalDateInput(tomorrow));
    setAssignTime('23:59');

    setAssignType('individual');
    setAssignLink('');
    setAssignFormErrors({});
    setAssignmentModalOpen(true);
  };

  // Open Edit Assignment Modal
  const openEditAssignment = (assign, e) => {
    if (e) e.stopPropagation();
    setEditingAssignment(assign);
    setAssignTitle(assign.title);
    setAssignDescription(assign.description || '');

    setAssignDate(toLocalDateInput(assign.deadline));
    setAssignTime(toLocalTimeInput(assign.deadline));

    setAssignType(assign.submissionType);
    setAssignLink(assign.submissionLink);
    setAssignFormErrors({});
    setAssignmentModalOpen(true);
  };

  // Save Assignment (Create or Edit)
  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    const errors = {};

    if (!assignTitle.trim() || assignTitle.trim().length < 3) {
      errors.title = 'Title must be at least 3 characters';
    }
    if (!assignLink.trim()) {
      errors.link = 'Submission link is required';
    } else {
      try {
        new URL(assignLink.trim());
      } catch {
        errors.link = 'Please enter a valid URL';
      }
    }

    // Only build the ISO string once the date/time are known to be valid;
    // toISOString() throws on an invalid date.
    const deadlineDate = new Date(`${assignDate}T${assignTime || '23:59'}:00`);
    if (!assignDate || Number.isNaN(deadlineDate.getTime())) {
      errors.date = 'Deadline date is required';
    } else if (!editingAssignment && deadlineDate <= new Date()) {
      errors.date = 'Deadline must be in the future';
    }

    if (Object.keys(errors).length > 0) {
      setAssignFormErrors(errors);
      return;
    }

    setAssignFormLoading(true);
    try {
      const payload = {
        title: assignTitle.trim(),
        description: assignDescription.trim(),
        deadline: deadlineDate.toISOString(),
        submissionType: assignType,
        submissionLink: assignLink.trim(),
      };

      if (editingAssignment) {
        await assignmentsApi.update(editingAssignment.id, payload);
        toast.success('Assignment updated successfully!');
      } else {
        await assignmentsApi.create(courseId, payload);
        toast.success('Assignment created successfully!');
      }

      setAssignmentModalOpen(false);
      loadAll(true);
    } catch (err) {
      toast.error(err.message || 'Failed to save assignment');
    } finally {
      setAssignFormLoading(false);
    }
  };

  // Delete Assignment
  const handleDeleteAssignment = async () => {
    if (!deleteAssignTarget) return;
    setDeleteAssignLoading(true);
    try {
      await assignmentsApi.delete(deleteAssignTarget.id);
      toast.success('Assignment deleted');
      setDeleteAssignTarget(null);
      loadAll(true);
    } catch (err) {
      toast.error(err.message || 'Failed to delete assignment');
    } finally {
      setDeleteAssignLoading(false);
    }
  };

  // Enroll Students
  const handleEnrollStudents = async (e) => {
    e.preventDefault();
    const identifiers = enrollText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (identifiers.length === 0) {
      toast.error('Please enter at least one email address or Student ID');
      return;
    }

    setEnrollLoading(true);
    try {
      const res = await coursesApi.enrollStudents(courseId, identifiers);
      setEnrollSummary(res);
      toast.success(`Enrolled ${res.enrolled.length} new student(s)`);
      setEnrollText('');
      loadAll(true);
    } catch (err) {
      toast.error(err.message || 'Enrollment failed');
    } finally {
      setEnrollLoading(false);
    }
  };

  // Remove Student
  const handleRemoveStudent = async () => {
    if (!removeStudentTarget) return;
    setRemoveStudentLoading(true);
    try {
      await coursesApi.removeStudent(courseId, removeStudentTarget.id);
      toast.success(`${removeStudentTarget.name} removed from course`);
      setRemoveStudentTarget(null);
      loadAll(true);
    } catch (err) {
      toast.error(err.message || 'Failed to remove student');
    } finally {
      setRemoveStudentLoading(false);
    }
  };

  if (loading) {
    return (
      <AppShell
        breadcrumbs={[{ label: 'Dashboard', path: '/professor' }, { label: 'Course' }]}
      >
        <div className="space-y-6">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-10 w-96 rounded-xl" />
          <TableSkeleton rows={4} cols={4} />
        </div>
      </AppShell>
    );
  }

  if (!course) {
    const notFound = !loadError || loadError.status === 403 || loadError.status === 404;
    return (
      <AppShell
        breadcrumbs={[{ label: 'Dashboard', path: '/professor' }, { label: 'Course' }]}
      >
        {notFound ? (
          <EmptyState
            icon={BookOpen}
            title="Course not found"
            text="This course does not exist or you are not its instructor."
          />
        ) : (
          <LoadErrorState error={loadError} onRetry={() => loadAll()} />
        )}
      </AppShell>
    );
  }

  const courseColor = course.color || '#4F46E5';

  // Filter students
  const filteredStudents = students.filter(
    (s) =>
      !studentSearchQuery ||
      s.name.toLowerCase().includes(studentSearchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(studentSearchQuery.toLowerCase()) ||
      (s.studentId && s.studentId.toLowerCase().includes(studentSearchQuery.toLowerCase())) ||
      (s.groupName && s.groupName.toLowerCase().includes(studentSearchQuery.toLowerCase()))
  );

  // Ungrouped students
  const ungroupedStudents = students.filter((s) => !s.groupName);

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', path: '/professor' },
        { label: course.code },
      ]}
    >
      {/* Banner */}
      <div
        className="rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden shadow-card mb-8"
        style={{
          background: `linear-gradient(135deg, ${courseColor}, ${courseColor}DD)`,
        }}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-black/20 text-xs font-display font-bold uppercase tracking-wider backdrop-blur-xs">
              {course.code}
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
              {course.title}
            </h1>
            {course.description && (
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                {course.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              icon={Edit2}
              onClick={() => setEditCourseModalOpen(true)}
              className="bg-white/10 text-white border-white/20 hover:bg-white/20"
            >
              Edit Course
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Trash2}
              onClick={() => setDeleteCourseOpen(true)}
              className="bg-rose-500/20 text-rose-100 border-rose-500/30 hover:bg-rose-500/30"
            >
              Delete Course
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'assignments', label: 'Assignments', icon: FileText, count: assignments.length },
          { id: 'students', label: 'Students', icon: Users, count: students.length },
          { id: 'groups', label: 'Groups', icon: Layers, count: groups.length },
          { id: 'analytics', label: 'Analytics', icon: BarChart3 },
        ]}
        className="mb-6"
      />

      {/* TAB 1: Assignments */}
      {activeTab === 'assignments' && (
        <div className="space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-display font-bold text-text">
                Course Assignments
              </h2>
              <p className="text-xs text-text-3">
                Click any assignment row to view student submissions and acknowledgment statuses.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={openCreateAssignment}
              className="shrink-0 whitespace-nowrap"
            >
              New Assignment
            </Button>
          </div>

          {assignments.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No assignments posted"
              text="Create your first assignment for this course to begin collecting student submissions."
              actionText="Create Assignment"
              onAction={openCreateAssignment}
            />
          ) : (
            <div className="rounded-2xl border border-line bg-surface shadow-card overflow-hidden">
              <div className="divide-y divide-line">
                {assignments.map((a) => {
                  const counts = a.counts || { expected: 0, acknowledged: 0, submitted: 0, notStarted: 0, overdue: 0 };

                  return (
                    <div
                      key={a.id}
                      onClick={() => navigate(`/professor/assignments/${a.id}`)}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-canvas/60 transition-colors cursor-pointer group"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <TypeTag type={a.submissionType} />
                          <Countdown deadline={a.deadline} />
                        </div>
                        <h3 className="text-base font-display font-bold text-text group-hover:text-primary transition-colors truncate">
                          {a.title}
                        </h3>
                        {a.description && (
                          <p className="text-xs text-text-2 line-clamp-1">
                            {a.description}
                          </p>
                        )}
                      </div>

                      {/* Progress and Actions */}
                      <div className="flex items-center gap-4 sm:gap-6 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-line/60">
                        {/* Fixed-width columns keep the ring, counts and actions
                            lined up from row to row, whatever badges a row has */}
                        <div className="flex items-center gap-3 w-36">
                          <ProgressRing
                            value={counts.acknowledged}
                            max={counts.expected}
                            size={40}
                            strokeWidth={4}
                            color="#15803D"
                          />
                          <div className="text-xs">
                            <span className="font-bold text-emerald-700">
                              {counts.acknowledged}/{counts.expected}
                            </span>
                            <span className="text-text-3 block text-[10px]">
                              Acknowledged
                            </span>
                          </div>
                        </div>

                        {/* Mini status counts */}
                        <div className="hidden lg:flex items-center gap-2 text-xs w-52">
                          {counts.submitted > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                              {counts.submitted} Submitted
                            </span>
                          )}
                          {counts.overdue > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold">
                              {counts.overdue} Overdue
                            </span>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            title="Edit assignment"
                            onClick={(e) => openEditAssignment(a, e)}
                            className="p-2 text-text-3 hover:text-text hover:bg-slate-100 rounded-lg transition-colors focus:outline-none"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            title="Delete assignment"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteAssignTarget(a);
                            }}
                            className="p-2 text-text-3 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors focus:outline-none"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <ChevronRight className="w-5 h-5 text-text-3 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Students */}
      {activeTab === 'students' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="relative w-full sm:w-72">
              <Input
                placeholder="Search students or groups…"
                icon={Search}
                value={studentSearchQuery}
                onChange={(e) => setStudentSearchQuery(e.target.value)}
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={UserPlus}
              onClick={() => {
                setEnrollSummary(null);
                setEnrollModalOpen(true);
              }}
            >
              Enroll Students
            </Button>
          </div>

          {filteredStudents.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No students found"
              text={
                studentSearchQuery
                  ? `No students matching "${studentSearchQuery}".`
                  : 'No students enrolled in this course yet.'
              }
            />
          ) : (
            <div className="rounded-2xl border border-line bg-surface shadow-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line bg-canvas/60 text-xs font-semibold text-text-3 uppercase tracking-wider">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Student ID</th>
                      <th className="py-3 px-4">Enrolled Group</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredStudents.map((s) => (
                      <tr key={s.id} className="hover:bg-canvas/40 transition-colors">
                        <td className="py-3.5 px-4 flex items-center gap-3">
                          <Avatar name={s.name} size="sm" />
                          <div>
                            <div className="font-semibold text-text">{s.name}</div>
                            <div className="text-xs text-text-3">{s.email}</div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-text-2">
                          {s.studentId || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          {s.groupName ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent-tint text-accent border border-accent/20">
                              <Users className="w-3 h-3" /> {s.groupName}
                            </span>
                          ) : (
                            <span className="text-xs text-text-3 italic">
                              No group
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            title="Remove student from course"
                            onClick={() => setRemoveStudentTarget(s)}
                            className="p-1.5 text-text-3 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors focus:outline-none"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Groups */}
      {activeTab === 'groups' && (
        <div className="space-y-6">
          {ungroupedStudents.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">
                  {ungroupedStudents.length} student{ungroupedStudents.length > 1 ? 's' : ''} not yet in a group:
                </span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {ungroupedStudents.map((u) => (
                    <span
                      key={u.id}
                      className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-medium text-xs"
                    >
                      {u.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {groups.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No groups formed yet"
              text="Students have not created any project teams for this course yet."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {groups.map((g) => (
                <Card key={g.id} className="p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-line mb-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-accent" />
                        <h3 className="font-display font-bold text-base text-text">
                          {g.name}
                        </h3>
                      </div>
                      <span className="text-xs text-text-3">
                        {g.members?.length} members
                      </span>
                    </div>

                    <div className="space-y-2.5 mb-4">
                      {g.members?.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Avatar name={m.name} size="sm" isLeader={m.isLeader} />
                            <span className="font-medium text-text truncate">
                              {m.name}
                            </span>
                          </div>
                          {m.isLeader && (
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Leader
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-line/60 text-[11px] text-text-3">
                    Led by <span className="font-semibold text-text">{g.leader?.name}</span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Analytics */}
      {activeTab === 'analytics' && (
        <Card className="p-6 space-y-6">
          <div>
            <h3 className="text-base font-display font-bold text-text flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              <span>Assignment Submissions Breakdown</span>
            </h3>
            <p className="text-xs text-text-2 mt-0.5">
              Breakdown of expected submissions per assignment across all students and teams.
            </p>
          </div>

          {analytics.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No assignment data available"
              text="Post assignments to view progress and submission analytics."
            />
          ) : (
            <div className="h-80 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics}
                  margin={{ top: 10, right: 10, left: -20, bottom: 30 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="title"
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                    interval={0}
                    tickFormatter={(val) => (val.length > 18 ? `${val.slice(0, 18)}…` : val)}
                  />
                  <YAxis
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-surface p-3 rounded-xl border border-line shadow-lg text-xs space-y-1">
                            <div className="font-bold text-text">{d.title}</div>
                            <div className="text-emerald-600 font-semibold">Acknowledged: {d.acknowledged}</div>
                            <div className="text-amber-600 font-semibold">Submitted: {d.submitted}</div>
                            <div className="text-slate-500 font-semibold">Not Started: {d.notStarted}</div>
                            <div className="text-rose-600 font-semibold">Overdue: {d.overdue}</div>
                            <div className="text-text-3 border-t border-line pt-1">Total Expected: {d.expected}</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Bar dataKey="acknowledged" name="Acknowledged" fill="#16A34A" stackId="a" />
                  <Bar dataKey="submitted" name="Submitted" fill="#F59E0B" stackId="a" />
                  <Bar dataKey="notStarted" name="Not Started" fill="#94A3B8" stackId="a" />
                  <Bar dataKey="overdue" name="Overdue" fill="#DC2626" stackId="a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      )}

      {/* MODAL: Assignment Create / Edit */}
      <Modal
        isOpen={assignmentModalOpen}
        onClose={() => setAssignmentModalOpen(false)}
        title={editingAssignment ? 'Edit Assignment' : 'Create New Assignment'}
        description="Set the title, instructions, submission type, deadline, and cloud upload folder."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveAssignment} className="space-y-4">
          <Input
            label="Assignment Title"
            required
            placeholder="e.g. Sprint 2: Frontend Architecture"
            value={assignTitle}
            onChange={(e) => setAssignTitle(e.target.value)}
            error={assignFormErrors.title}
          />

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-sm font-medium text-text">
                Instructions & Rubric
              </label>
              <span className="text-[11px] text-text-3">
                {assignDescription.length}/5000
              </span>
            </div>
            <Textarea
              rows={4}
              placeholder="Outline project deliverables, rubrics, and submission requirements…"
              value={assignDescription}
              maxLength={5000}
              onChange={(e) => setAssignDescription(e.target.value)}
            />
          </div>

          {/* Submission Type Cards */}
          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Submission Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                onClick={() => setAssignType('individual')}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  assignType === 'individual'
                    ? 'border-primary bg-primary-tint/40 ring-2 ring-primary/30'
                    : 'border-line hover:border-slate-300 bg-surface'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5 font-bold text-sm text-text">
                  <User className="w-4 h-4 text-primary" />
                  <span>Individual</span>
                </div>
                <p className="text-xs text-text-2 leading-relaxed">
                  Every student submits and acknowledges on their own.
                </p>
              </div>

              <div
                onClick={() => setAssignType('group')}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  assignType === 'group'
                    ? 'border-accent bg-accent-tint/40 ring-2 ring-accent/30'
                    : 'border-line hover:border-slate-300 bg-surface'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5 font-bold text-sm text-text">
                  <Users className="w-4 h-4 text-accent" />
                  <span>Group</span>
                </div>
                <p className="text-xs text-text-2 leading-relaxed">
                  One submission per group. Only the group leader can acknowledge.
                </p>
              </div>
            </div>
          </div>

          {/* Deadline Date + Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Deadline Date"
              type="date"
              required
              value={assignDate}
              onChange={(e) => setAssignDate(e.target.value)}
              error={assignFormErrors.date}
            />
            <Input
              label="Deadline Time"
              type="time"
              required
              value={assignTime}
              onChange={(e) => setAssignTime(e.target.value)}
            />
          </div>

          <Input
            label="Cloud Submission Link"
            type="url"
            required
            placeholder="https://drive.google.com/drive/folders/..."
            value={assignLink}
            onChange={(e) => setAssignLink(e.target.value)}
            hint="Google Drive or OneDrive folder URL where students upload their work."
            error={assignFormErrors.link}
          />

          <div className="flex justify-end gap-3 pt-3">
            <Button
              variant="secondary"
              onClick={() => setAssignmentModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={assignFormLoading}
            >
              {editingAssignment ? 'Save Changes' : 'Create Assignment'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Edit Course */}
      <Modal
        isOpen={editCourseModalOpen}
        onClose={() => setEditCourseModalOpen(false)}
        title="Edit Course"
        description="Update course title, syllabus description, and card color."
      >
        <form onSubmit={handleEditCourse} className="space-y-4">
          <Input
            label="Course Code"
            required
            value={editCode}
            onChange={(e) => setEditCode(e.target.value)}
          />
          <Input
            label="Course Title"
            required
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
          <Textarea
            label="Description"
            rows={3}
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Color
            </label>
            <div className="flex items-center gap-3">
              {COURSE_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setEditColor(col)}
                  className={`w-8 h-8 rounded-full transition-transform focus:outline-none ${
                    editColor === col
                      ? 'scale-110 ring-2 ring-offset-2 ring-primary'
                      : 'hover:scale-105 opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-3">
            <Button
              variant="secondary"
              onClick={() => setEditCourseModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={editCourseLoading}
            >
              Save Course
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Enroll Students */}
      <Modal
        isOpen={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        title="Enroll Students"
        description="Enter student email addresses or Student IDs separated by commas or line breaks."
      >
        <form onSubmit={handleEnrollStudents} className="space-y-4">
          <Textarea
            rows={4}
            placeholder="student1@joineazy.com&#10;STU2002&#10;student3@joineazy.com"
            value={enrollText}
            onChange={(e) => setEnrollText(e.target.value)}
          />

          {enrollSummary && (
            <div className="p-4 rounded-xl bg-canvas border border-line text-xs space-y-2 animate-fade-up">
              <div className="font-bold text-text">Enrollment Summary:</div>
              {enrollSummary.enrolled?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 items-center">
                  <span className="text-emerald-700 font-semibold">Enrolled:</span>
                  {enrollSummary.enrolled.map((s) => (
                    <span
                      key={s.id}
                      className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800"
                    >
                      {s.name} ({s.studentId || s.email})
                    </span>
                  ))}
                </div>
              )}
              {enrollSummary.alreadyEnrolled?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 items-center">
                  <span className="text-amber-700 font-semibold">Already in course:</span>
                  {enrollSummary.alreadyEnrolled.map((s) => (
                    <span
                      key={s.id}
                      className="px-2 py-0.5 rounded bg-amber-100 text-amber-800"
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              )}
              {enrollSummary.notFound?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 items-center">
                  <span className="text-rose-700 font-semibold">Not found:</span>
                  {enrollSummary.notFound.map((id, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-rose-100 text-rose-800"
                    >
                      {id}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={() => setEnrollModalOpen(false)}
            >
              Close
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={enrollLoading}
            >
              Enroll Students
            </Button>
          </div>
        </form>
      </Modal>

      {/* CONFIRM: Delete Course */}
      <ConfirmDialog
        isOpen={deleteCourseOpen}
        onClose={() => setDeleteCourseOpen(false)}
        onConfirm={handleDeleteCourse}
        title={`Delete Course ${course.code}?`}
        message="This will permanently delete this course and all of its assignments, submissions, groups, and student enrollments. This cannot be undone."
        confirmText="Delete Course"
        variant="danger"
        loading={deleteCourseLoading}
      />

      {/* CONFIRM: Delete Assignment */}
      <ConfirmDialog
        isOpen={Boolean(deleteAssignTarget)}
        onClose={() => setDeleteAssignTarget(null)}
        onConfirm={handleDeleteAssignment}
        title="Delete Assignment?"
        message={`Are you sure you want to delete "${deleteAssignTarget?.title}"? All student submissions for this assignment will also be removed.`}
        confirmText="Delete Assignment"
        variant="danger"
        loading={deleteAssignLoading}
      />

      {/* CONFIRM: Remove Student */}
      <ConfirmDialog
        isOpen={Boolean(removeStudentTarget)}
        onClose={() => setRemoveStudentTarget(null)}
        onConfirm={handleRemoveStudent}
        title="Remove Student?"
        message={`Are you sure you want to remove ${removeStudentTarget?.name} from ${course.code}? They will also be removed from any group in this course.`}
        confirmText="Remove Student"
        variant="danger"
        loading={removeStudentLoading}
      />
    </AppShell>
  );
}

export default ProfessorCoursePage;
