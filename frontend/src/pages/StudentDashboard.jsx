import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { coursesApi } from '../api/courses';
import { assignmentsApi } from '../api/assignments';
import AppShell from '../components/AppShell';
import { greetingName } from '../utils/name';
import {
  StatTile,
  Card,
  ProgressBar,
  Countdown,
  StatusBadge,
  CardSkeleton,
  EmptyState,
  LoadErrorState,
} from '../components/ui';

export function StudentDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [upcomingAssignments, setUpcomingAssignments] = useState([]);
  const [dueThisWeek, setDueThisWeek] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const firstName = greetingName(user?.name, 'Student');
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  async function loadData() {
    try {
      setLoading(true);
      setLoadError(null);
      const coursesData = await coursesApi.list();
      setCourses(coursesData);

      // Fetch every course's assignments in parallel to compile upcoming deadlines
      const perCourse = await Promise.all(
        coursesData.map((c) =>
          assignmentsApi
            .listByCourse(c.id)
            .then((assigns) =>
              assigns.map((a) => ({ ...a, courseCode: c.code, courseColor: c.color }))
            )
            .catch((e) => {
              console.error(`Failed to load assignments for course ${c.id}:`, e);
              return [];
            })
        )
      );
      const allAssignments = perCourse.flat();
      const unfinished = allAssignments
        .filter((a) => a.myStatus !== 'acknowledged')
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

      // Counted over ALL unfinished work, not just the 5 shown in the side list
      const now = new Date();
      const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      setDueThisWeek(
        unfinished.filter((a) => {
          const dl = new Date(a.deadline);
          return dl > now && dl <= in7Days;
        }).length
      );

      // Side list: the next 5 deadlines that are still open
      setUpcomingAssignments(unfinished.filter((a) => new Date(a.deadline) > now).slice(0, 5));
    } catch (err) {
      console.error('Failed to load student dashboard:', err);
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Compute aggregate stats across courses
  const totalCourses = courses.length;
  const totalCompleted = courses.reduce((acc, c) => acc + (c.completedCount || 0), 0);
  const totalPending = courses.reduce((acc, c) => acc + (c.pendingCount || 0), 0);
  const totalOverdue = courses.reduce((acc, c) => acc + (c.overdueCount || 0), 0);

  return (
    <AppShell title="Student Dashboard">
      {/* Header Greeting */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-text tracking-tight flex items-center gap-2">
          <span>{greeting}, {firstName}</span>
          <span className="text-2xl sm:text-3xl">👋</span>
        </h1>
        <p className="text-sm sm:text-base text-text-2 mt-1">
          You have <span className="font-semibold text-primary">{dueThisWeek}</span> assignments due this week.
        </p>
      </div>

      {/* 4 StatTiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <StatTile
          icon={BookOpen}
          value={totalCourses}
          label="Enrolled courses"
          color="primary"
        />
        <StatTile
          icon={Clock}
          value={totalPending}
          label="Awaiting acknowledgment"
          color="amber"
        />
        <StatTile
          icon={CheckCircle2}
          value={totalCompleted}
          label="Acknowledged"
          color="green"
        />
        <StatTile
          icon={AlertTriangle}
          value={totalOverdue}
          label="Overdue assignments"
          color="red"
        />
      </div>

      {loading ? (
        <CardSkeleton count={4} />
      ) : loadError ? (
        <LoadErrorState error={loadError} onRetry={loadData} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No enrolled courses"
          text="You're not enrolled in any courses yet. Your professor will add you."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Course Grid: spans 2 cols */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-bold text-text">
                My Courses
              </h2>
              <span className="text-xs text-text-3 font-medium">
                {courses.length} active course{courses.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {courses.map((course, idx) => {
                const color = course.color || '#4F46E5';

                return (
                  <Link
                    key={course.id}
                    to={`/student/courses/${course.id}`}
                    className="group block rounded-2xl border border-line bg-surface shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-200 overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    style={{ animationDelay: `${idx * 40}ms` }}
                  >
                    {/* Header Banner */}
                    <div
                      className="h-24 p-5 flex items-start justify-between relative overflow-hidden"
                      style={{
                        background: `linear-gradient(135deg, ${color}, ${color}CC)`,
                      }}
                    >
                      <div>
                        <span className="px-2.5 py-1 rounded-lg bg-black/20 text-white font-display font-bold text-xs tracking-wider uppercase backdrop-blur-xs">
                          {course.code}
                        </span>
                      </div>
                      <BookOpen
                        className="w-20 h-20 text-white/15 absolute -right-2 -bottom-4 pointer-events-none transform -rotate-12 group-hover:scale-110 transition-transform duration-300"
                        aria-hidden="true"
                      />
                    </div>

                    {/* Body */}
                    <div className="p-5 flex flex-col justify-between h-[calc(100%-6rem)]">
                      <div>
                        <h3 className="font-display font-bold text-base text-text group-hover:text-primary transition-colors line-clamp-1 mb-1">
                          {course.title}
                        </h3>
                        <p className="text-xs text-text-2 mb-4">
                          {course.professor?.name || 'Faculty Instructor'}
                        </p>
                      </div>

                      <div className="space-y-3 pt-2 border-t border-line/60">
                        <ProgressBar
                          value={course.completedCount || 0}
                          max={course.assignmentCount || 0}
                          label={`${course.completedCount || 0} of ${course.assignmentCount || 0} completed`}
                        />

                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="text-text-3 font-medium">Next deadline:</span>
                          {course.nextDeadline ? (
                            <Countdown deadline={course.nextDeadline} />
                          ) : (
                            <span className="text-emerald-700 font-semibold flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-xs">
                              <CheckCircle2 className="w-3 h-3" /> All caught up 🎉
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Upcoming Deadlines Column */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-bold text-text">
                Upcoming Deadlines
              </h2>
              <span className="text-xs text-text-3 font-medium">Next 5</span>
            </div>

            <Card className="divide-y divide-line p-0 overflow-hidden">
              {upcomingAssignments.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h4 className="font-display font-bold text-sm text-text">
                    All caught up!
                  </h4>
                  <p className="text-xs text-text-3 mt-1">
                    No open assignment deadlines. Great job!
                  </p>
                </div>
              ) : (
                upcomingAssignments.map((a) => (
                  <Link
                    key={a.id}
                    to={`/student/assignments/${a.id}`}
                    className="p-4 flex flex-col gap-2 hover:bg-canvas/60 transition-colors group block"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: a.courseColor || '#4F46E5' }}
                        />
                        <span className="text-xs font-semibold text-text-2 group-hover:text-primary transition-colors">
                          {a.courseCode}
                        </span>
                      </div>
                      <StatusBadge status={a.myStatus} isLate={a.isLate} />
                    </div>

                    <div className="text-sm font-semibold text-text group-hover:text-primary transition-colors truncate">
                      {a.title}
                    </div>

                    <div className="flex items-center justify-between text-xs text-text-3 pt-1">
                      <Countdown deadline={a.deadline} />
                      <ChevronRight className="w-4 h-4 text-text-3 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                ))
              )}
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default StudentDashboard;
