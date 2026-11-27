import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BookOpen,
  Users,
  FileText,
  CheckCircle2,
  Plus,
  Layers,
  BarChart3,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { coursesApi } from '../api/courses';
import AppShell from '../components/AppShell';
import {
  StatTile,
  Card,
  StackedBar,
  Button,
  Input,
  Textarea,
  Modal,
  CardSkeleton,
  LoadErrorState,
  EmptyState,
} from '../components/ui';
import { COURSE_COLORS } from '../constants/status';
import { greetingName } from '../utils/name';

export function ProfessorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // New Course Modal
  const [newCourseModalOpen, setNewCourseModalOpen] = useState(false);
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDescription, setCourseDescription] = useState('');
  const [courseColor, setCourseColor] = useState(COURSE_COLORS[0]);
  const [createLoading, setCreateLoading] = useState(false);

  const firstName = greetingName(user?.name, 'Professor');
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const loadCourses = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const data = await coursesApi.list();
      setCourses(data);
    } catch (err) {
      console.error('Failed to load courses:', err);
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!courseCode.trim() || !courseTitle.trim()) {
      toast.error('Course code and title are required');
      return;
    }

    setCreateLoading(true);
    try {
      const created = await coursesApi.create({
        code: courseCode.trim().toUpperCase(),
        title: courseTitle.trim(),
        description: courseDescription.trim(),
        color: courseColor,
      });

      toast.success('Course created successfully!');
      setNewCourseModalOpen(false);
      setCourseCode('');
      setCourseTitle('');
      setCourseDescription('');
      setCourseColor(COURSE_COLORS[0]);

      loadCourses();
      navigate(`/professor/courses/${created.id}`);
    } catch (err) {
      toast.error(err.message || 'Failed to create course');
    } finally {
      setCreateLoading(false);
    }
  };

  // Aggregate stats
  const totalCourses = courses.length;
  const totalStudents = courses.reduce((acc, c) => acc + (c.studentCount || 0), 0);
  const totalAssignments = courses.reduce((acc, c) => acc + (c.assignmentCount || 0), 0);

  // Overall acknowledgment rate
  let totalExpected = 0;
  let totalAcknowledged = 0;
  courses.forEach((c) => {
    const sc = c.statusCounts || {};
    const sum =
      (sc.acknowledged || 0) +
      (sc.submitted || 0) +
      (sc.notStarted || 0) +
      (sc.overdue || 0);
    totalExpected += sum;
    totalAcknowledged += sc.acknowledged || 0;
  });

  const overallRate =
    totalExpected > 0 ? Math.round((totalAcknowledged / totalExpected) * 100) : 0;

  // Chart data: acknowledgment rate per course
  const chartData = courses.map((c) => {
    const sc = c.statusCounts || {};
    const sum =
      (sc.acknowledged || 0) +
      (sc.submitted || 0) +
      (sc.notStarted || 0) +
      (sc.overdue || 0);
    const rate = sum > 0 ? Math.round(((sc.acknowledged || 0) / sum) * 100) : 0;

    return {
      name: c.code,
      title: c.title,
      rate,
      color: c.color || '#4F46E5',
    };
  });

  return (
    <AppShell title="Professor Dashboard">
      {/* Header Greeting + Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-text tracking-tight flex items-center gap-2">
            <span>{greeting}, {firstName}</span>
            <span className="text-2xl sm:text-3xl">👋</span>
          </h1>
          <p className="text-sm sm:text-base text-text-2 mt-1">
            Faculty overview of taught courses, submissions, and student team activity.
          </p>
        </div>

        <Button
          variant="primary"
          icon={Plus}
          onClick={() => setNewCourseModalOpen(true)}
          className="shrink-0"
        >
          New Course
        </Button>
      </div>

      {/* 4 StatTiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <StatTile
          icon={BookOpen}
          value={totalCourses}
          label="Courses taught"
          color="primary"
        />
        <StatTile
          icon={Users}
          value={totalStudents}
          label="Student enrollments"
          color="accent"
        />
        <StatTile
          icon={FileText}
          value={totalAssignments}
          label="Assignments"
          color="amber"
        />
        <StatTile
          icon={CheckCircle2}
          value={`${overallRate}%`}
          label="Acknowledgment rate"
          color="green"
        />
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : loadError ? (
        <LoadErrorState error={loadError} onRetry={loadCourses} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses created yet"
          text="Get started by creating your first course and adding assignments and students."
          actionText="Create Course"
          onAction={() => setNewCourseModalOpen(true)}
        />
      ) : (
        <div className="space-y-8">
          {/* Courses Grid (sm:2, xl:3 cols) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-bold text-text">
                Taught Courses
              </h2>
              <span className="text-xs text-text-3 font-medium">
                {courses.length} active course{courses.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {courses.map((course) => {
                const color = course.color || '#4F46E5';

                return (
                  <Link
                    key={course.id}
                    to={`/professor/courses/${course.id}`}
                    className="group block rounded-2xl border border-line bg-surface shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-200 overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {/* Header Banner */}
                    <div
                      className="h-20 p-5 flex items-start justify-between relative overflow-hidden"
                      style={{
                        background: `linear-gradient(135deg, ${color}, ${color}CC)`,
                      }}
                    >
                      <span className="px-2.5 py-1 rounded-lg bg-black/20 text-white font-display font-bold text-xs tracking-wider uppercase backdrop-blur-xs">
                        {course.code}
                      </span>
                      <BookOpen
                        className="w-16 h-16 text-white/15 absolute -right-2 -bottom-2 pointer-events-none transform -rotate-12 group-hover:scale-110 transition-transform duration-300"
                        aria-hidden="true"
                      />
                    </div>

                    {/* Body */}
                    <div className="p-5 flex flex-col justify-between">
                      <div>
                        <h3 className="font-display font-bold text-base text-text group-hover:text-primary transition-colors line-clamp-1 mb-2">
                          {course.title}
                        </h3>

                        {/* Meta row with lucide icons */}
                        <div className="flex items-center gap-3 text-xs text-text-2 mb-4 font-medium">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-text-3" />
                            {course.studentCount || 0} students
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5 text-text-3" />
                            {course.assignmentCount || 0} assignments
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5 text-text-3" />
                            {course.groupCount || 0} groups
                          </span>
                        </div>
                      </div>

                      {/* StackedBar of statusCounts */}
                      <div className="pt-3 border-t border-line/60">
                        <div className="text-[11px] font-semibold text-text-3 uppercase tracking-wider mb-1.5">
                          Submission Breakdown
                        </div>
                        <StackedBar counts={course.statusCounts} height="h-2.5" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Analytics Chart Card: recharts BarChart */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-display font-bold text-text flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  <span>Course Acknowledgment Rates</span>
                </h3>
                <p className="text-xs text-text-2 mt-0.5">
                  Percentage of expected submissions acknowledged by students or group leaders.
                </p>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#475569', fontSize: 12, fontWeight: 500 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(241, 245, 249, 0.6)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-surface p-3 rounded-xl border border-line shadow-lg text-xs space-y-1">
                            <div className="font-bold text-text">{d.title} ({d.name})</div>
                            <div className="text-primary font-semibold">
                              Acknowledgment Rate: {d.rate}%
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="rate"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={48}
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Modal: New Course */}
      <Modal
        isOpen={newCourseModalOpen}
        onClose={() => setNewCourseModalOpen(false)}
        title="Create New Course"
        description="Set up a new course syllabus, assign a unique code, and pick a distinguishing card colour."
      >
        <form onSubmit={handleCreateCourse} className="space-y-4">
          <Input
            label="Course Code"
            required
            placeholder="e.g. CS301, MA201"
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
          />

          <Input
            label="Course Title"
            required
            placeholder="e.g. Advanced Web Development"
            value={courseTitle}
            onChange={(e) => setCourseTitle(e.target.value)}
          />

          <Textarea
            label="Description"
            rows={3}
            placeholder="Course syllabus, goals, and prerequisites…"
            value={courseDescription}
            onChange={(e) => setCourseDescription(e.target.value)}
          />

          {/* Color Picker Swatches */}
          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Course Card Color
            </label>
            <div className="flex items-center gap-3">
              {COURSE_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setCourseColor(col)}
                  className={`w-8 h-8 rounded-full transition-transform focus:outline-none ${
                    courseColor === col
                      ? 'scale-110 ring-2 ring-offset-2 ring-primary'
                      : 'hover:scale-105 opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: col }}
                  aria-label={`Color swatch ${col}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Button
              variant="secondary"
              onClick={() => setNewCourseModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={createLoading}
            >
              Create Course
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

export default ProfessorDashboard;
