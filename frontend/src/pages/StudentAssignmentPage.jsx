import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import {
  ExternalLink,
  Crown,
  Clock,
  AlertTriangle,
  AlertCircle,
  Users,
  RotateCcw,
  Check,
  FileText,
  Upload,
  BadgeCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { assignmentsApi } from '../api/assignments';
import AppShell from '../components/AppShell';
import {
  TypeTag,
  Countdown,
  StatusBadge,
  Card,
  Button,
  Avatar,
  AnimatedCheck,
  ConfirmDialog,
  Skeleton,
  EmptyState,
  LoadErrorState,
  ProgressBar,
} from '../components/ui';
import { greetingName } from '../utils/name';
import { formatDeadline, formatStamp, formatShortDay } from '../utils/date';

export function StudentAssignmentPage() {
  const { assignmentId } = useParams();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Dialog states
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  const [confirmAckOpen, setConfirmAckOpen] = useState(false);
  const [ackLoading, setAckLoading] = useState(false);

  const [confirmUndoOpen, setConfirmUndoOpen] = useState(false);
  const [undoLoading, setUndoLoading] = useState(false);

  const prevStatusRef = useRef(null);

  const fetchAssignment = useCallback(async (isPolling = false) => {
    try {
      if (!isPolling) setLoading(true);
      const res = await assignmentsApi.get(assignmentId);
      setData(res);
      setLoadError(null);

      // Check if status changed via leader acknowledgment while polling
      if (
        isPolling &&
        prevStatusRef.current &&
        prevStatusRef.current !== 'acknowledged' &&
        res.effectiveStatus === 'acknowledged'
      ) {
        toast.success('Your group submission was just acknowledged by the team leader!');
      }
      prevStatusRef.current = res.effectiveStatus;
    } catch (err) {
      console.error('Failed to load assignment:', err);
      if (!isPolling) {
        setLoadError(err);
      }
    } finally {
      if (!isPolling) setLoading(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    fetchAssignment();

    // Polling every 15s and refetch on window focus
    const interval = setInterval(() => {
      fetchAssignment(true);
    }, 15000);

    const handleFocus = () => {
      fetchAssignment(true);
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchAssignment]);

  const fireConfetti = () => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced) {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#4F46E5', '#0D9488', '#16A34A', '#F59E0B'],
      });
    }
  };

  const handleSubmit = async () => {
    setSubmitLoading(true);
    try {
      await assignmentsApi.submit(assignmentId);
      toast.success(
        data.submissionType === 'group'
          ? 'Marked as submitted for your group!'
          : 'Assignment submitted successfully!'
      );
      setConfirmSubmitOpen(false);
      // Refresh quietly so the page doesn't flash back to the loading skeleton
      fetchAssignment(true);
    } catch (err) {
      toast.error(err.message || 'Submission failed');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleAcknowledge = async () => {
    setAckLoading(true);
    try {
      await assignmentsApi.acknowledge(assignmentId);
      fireConfetti();
      toast.success('Submission acknowledged!');
      setConfirmAckOpen(false);
      // I made this change myself, so the quiet refresh must not show the
      // "acknowledged by your leader" toast meant for other members
      prevStatusRef.current = 'acknowledged';
      fetchAssignment(true);
    } catch (err) {
      toast.error(err.message || 'Acknowledgment failed');
    } finally {
      setAckLoading(false);
    }
  };

  const handleUndo = async () => {
    setUndoLoading(true);
    try {
      await assignmentsApi.undoSubmit(assignmentId);
      toast.success('Submission undone');
      setConfirmUndoOpen(false);
      fetchAssignment(true);
    } catch (err) {
      toast.error(err.message || 'Failed to undo submission');
    } finally {
      setUndoLoading(false);
    }
  };

  if (loading) {
    return (
      <AppShell
        breadcrumbs={[
          { label: 'Dashboard', path: '/student' },
          { label: 'Loading…' },
        ]}
      >
        <div className="space-y-6">
          <Skeleton className="h-10 w-3/4 rounded-xl" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-48 rounded-2xl" />
              <Skeleton className="h-64 rounded-2xl" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-48 rounded-2xl" />
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!data) {
    const notFound = !loadError || loadError.status === 403 || loadError.status === 404;
    return (
      <AppShell
        breadcrumbs={[
          { label: 'Dashboard', path: '/student' },
          { label: notFound ? 'Not found' : 'Error' },
        ]}
      >
        {notFound ? (
          <EmptyState
            icon={AlertCircle}
            title="Assignment not found"
            text="This assignment does not exist or you do not have permission to view it."
          />
        ) : (
          <LoadErrorState error={loadError} onRetry={() => fetchAssignment()} />
        )}
      </AppShell>
    );
  }

  const {
    title,
    description,
    deadline,
    submissionType,
    submissionLink,
    course,
    mySubmission,
    effectiveStatus,
    group,
  } = data;

  const dl = new Date(deadline);
  const isAcknowledged = effectiveStatus === 'acknowledged';
  const isSubmitted = effectiveStatus === 'submitted';
  const isOverdue = effectiveStatus === 'overdue';

  // Steps completed out of 2 (submitted, acknowledged)
  const progressSteps = isAcknowledged ? 2 : isSubmitted ? 1 : 0;
  const whose = submissionType === 'group' ? 'Group progress' : 'Your progress';
  const progressLabel = isAcknowledged
    ? `${whose} · Complete${mySubmission?.isLate ? ' (late)' : ''}`
    : isSubmitted
    ? `${whose} · Submitted, awaiting acknowledgment`
    : isOverdue
    ? `${whose} · Overdue, not submitted yet`
    : `${whose} · Not started`;

  const formattedDeadline = formatDeadline(dl);

  // Timeline: "Assigned" is always done; the next unfinished step is "current"
  const stepsDone = progressSteps; // completed connector segments (0-2)
  const byWhom = (person, when) =>
    `by ${greetingName(person?.name, 'a student')} · ${formatShortDay(when)}`;
  const timelineSteps = [
    { label: 'Assigned', icon: FileText, state: 'done', detail: `Due ${formatShortDay(dl)}` },
    {
      label: 'Submitted',
      icon: Upload,
      state: isSubmitted || isAcknowledged ? 'done' : 'current',
      detail: mySubmission?.submittedAt
        ? byWhom(mySubmission.submittedBy, mySubmission.submittedAt)
        : isOverdue
        ? 'Overdue: submit now'
        : 'Upload, then mark as submitted',
    },
    {
      label: 'Acknowledged',
      icon: BadgeCheck,
      state: isAcknowledged ? 'done' : isSubmitted ? 'current' : 'todo',
      detail: mySubmission?.acknowledgedAt
        ? byWhom(mySubmission.acknowledgedBy, mySubmission.acknowledgedAt)
        : submissionType === 'group'
        ? 'Group leader signs off'
        : 'Final sign-off',
    },
  ];

  // Determine which case of Action Panel:
  // a) individual
  // b) group + I am leader
  // c) group + I am member
  // d) group + no group
  const isGroup = submissionType === 'group';
  const hasGroup = isGroup && Boolean(group);
  const isGroupLeader = isGroup && hasGroup && group.leaderId === user.id;
  const isGroupMember = isGroup && hasGroup && !isGroupLeader;
  const isNoGroup = isGroup && !hasGroup;

  const leaderMember = group?.members?.find((m) => m.id === group.leaderId);

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', path: '/student' },
        { label: course.code, path: `/student/courses/${course.id}` },
        { label: title },
      ]}
    >
      {/* Header Row */}
      <div className="mb-8">
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <TypeTag type={submissionType} />
          <span
            className="px-2.5 py-0.5 rounded-full text-xs font-semibold text-white shadow-xs"
            style={{ backgroundColor: course.color || '#4F46E5' }}
          >
            {course.code}
          </span>
          <StatusBadge status={effectiveStatus} isLate={mySubmission?.isLate} />
        </div>

        <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-text tracking-tight mb-2">
          {title}
        </h1>

        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-text-2">
          <span>Deadline:</span>
          <span className="font-semibold text-text">{formattedDeadline}</span>
          <span className="text-text-3">·</span>
          <Countdown deadline={deadline} />
        </div>
      </div>

      {/* Main Grid: 2/3 Main, 1/3 Side on lg */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Overdue alert banner if past deadline & not acknowledged */}
          {isOverdue && !isAcknowledged && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3 animate-fade-up">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <span className="font-bold">The deadline has passed.</span>{' '}
                <span className="text-sm">
                  Submissions acknowledged after the deadline will be marked as late.
                </span>
              </div>
            </div>
          )}

          {/* Description & Link Card */}
          <Card className="p-6">
            <h2 className="text-base font-display font-bold text-text mb-3">
              Assignment Instructions
            </h2>
            {description ? (
              <p className="text-sm text-text-2 leading-relaxed whitespace-pre-wrap mb-6">
                {description}
              </p>
            ) : (
              <p className="text-sm text-text-3 italic mb-6">
                No description provided.
              </p>
            )}

            <div className="pt-4 border-t border-line/60">
              <a
                href={submissionLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-canvas border border-line text-sm font-semibold text-text hover:bg-slate-100 hover:border-slate-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 shadow-xs"
              >
                <span>Open Submission Link</span>
                <ExternalLink className="w-4 h-4 text-text-3" />
              </a>
              <p className="text-xs text-text-3 mt-2">
                External cloud storage folder for submitting files.
              </p>
            </div>
          </Card>

          {/* Status Timeline Card: 3 steps (Not started -> Submitted -> Acknowledged) */}
          <Card className="p-6">
            <h2 className="text-base font-display font-bold text-text mb-4">
              Submission Timeline
            </h2>

            {/* Progress bar: 2 steps to complete (submit, then acknowledge).
                For group work it is the group's shared progress. */}
            <ProgressBar
              value={progressSteps}
              max={2}
              label={progressLabel}
              color={
                isAcknowledged
                  ? 'bg-emerald-500'
                  : isOverdue
                  ? 'bg-rose-500'
                  : progressSteps > 0
                  ? 'bg-amber-500'
                  : undefined
              }
              className="mb-6"
            />

            {/* 3-step timeline. Lines run between circle centres and turn green as
                steps complete; done steps show a white tick on green. Horizontal on
                larger screens, vertical on phones. */}
            <ol className="relative grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-2">
              {/* Desktop track: from the first circle centre to the last */}
              <li aria-hidden="true" className="hidden sm:block absolute top-5 left-[16.667%] right-[16.667%] h-0.5 bg-line" />
              <li
                aria-hidden="true"
                className="hidden sm:block absolute top-5 left-[16.667%] h-0.5 bg-emerald-500 transition-all duration-700"
                style={{ width: `${(stepsDone / 2) * 66.667}%` }}
              />
              {/* Phone track: vertical, through the circle centres */}
              <li aria-hidden="true" className="sm:hidden absolute left-5 top-5 bottom-5 w-0.5 -ml-px bg-line" />
              <li
                aria-hidden="true"
                className="sm:hidden absolute left-5 top-5 w-0.5 -ml-px bg-emerald-500 transition-all duration-700"
                style={{ height: `calc((100% - 2.5rem) * ${stepsDone / 2})` }}
              />

              {timelineSteps.map((step, i) => {
                const Icon = step.icon;
                const circle =
                  step.state === 'done'
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : step.state === 'current'
                    ? isOverdue
                      ? 'bg-surface border-rose-500 text-rose-600 ring-4 ring-rose-100'
                      : 'bg-surface border-primary text-primary ring-4 ring-primary/15'
                    : 'bg-surface border-slate-300 text-slate-400';
                return (
                  <li
                    key={step.label}
                    className="relative z-10 flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2"
                    aria-current={step.state === 'current' ? 'step' : undefined}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors duration-300 ${circle} ${
                        step.state === 'done' && i === 2 ? 'animate-pop' : ''
                      }`}
                    >
                      {step.state === 'done' ? (
                        <Check className="w-5 h-5" strokeWidth={3} />
                      ) : (
                        <Icon className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-text">{step.label}</div>
                      <div className="text-[11px] text-text-3">{step.detail}</div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>

          {/* Action Panel (SubmissionPanel) - 4 Cases */}
          <Card className="p-6">
            <h2 className="text-base font-display font-bold text-text mb-4">
              Submission Actions
            </h2>

            {/* Case D: Group assignment + No group */}
            {isNoGroup && (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold">Group Required</h3>
                    <p className="text-xs text-amber-800 mt-1">
                      This is a group assignment. You must join or create a team in this course before you can submit work.
                    </p>
                    {/* A styled link (not a button inside a link), opening the group tab directly */}
                    <Link
                      to={`/student/courses/${course.id}?tab=group`}
                      className="inline-flex items-center gap-1.5 mt-4 h-8 px-3 rounded-xl bg-primary text-white text-xs font-medium hover:bg-primary-hover shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
                    >
                      <Users className="w-4 h-4" />
                      Go to My Group
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* Case A, B, C: Individual or (Group with a team) */}
            {!isNoGroup && (
              <div className="space-y-4">
                {/* Case B banner: Group leader indicator */}
                {isGroupLeader && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 mb-2">
                    <Crown className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                    <span>You are the group leader for your team ({group.members?.length} members)</span>
                  </div>
                )}

                {/* State 1: Not Started */}
                {!isSubmitted && !isAcknowledged && (
                  <div className="space-y-4">
                    <p className="text-sm text-text-2">
                      Have you finished uploading your files to the submission link above?
                    </p>
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={() => setConfirmSubmitOpen(true)}
                    >
                      Yes, I've submitted
                    </Button>
                  </div>
                )}

                {/* State 2: Submitted (Awaiting Acknowledgment) */}
                {isSubmitted && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
                      <div className="font-semibold flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-600" />
                        <span>Submitted. Acknowledge to finalise.</span>
                      </div>
                      <p className="text-xs text-amber-800 mt-1">
                        {isGroup
                          ? 'Once the group leader acknowledges, this assignment is permanently finalised for all team members.'
                          : 'Acknowledge to record your official submission timestamp.'}
                      </p>
                    </div>

                    {/* Case C: Group Member (NOT leader) */}
                    {isGroupMember ? (
                      <div className="p-4 rounded-xl bg-canvas border border-line text-sm text-text-2 flex items-start gap-3">
                        <Crown className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold text-text">
                            Awaiting Leader Sign-Off
                          </div>
                          <p className="text-xs text-text-3 mt-1">
                            Only your group leader,{' '}
                            <span className="font-bold text-text">
                              {leaderMember?.name || 'the team leader'}
                            </span>
                            , can acknowledge this submission. This page will update automatically once acknowledged.
                          </p>
                          {/* The member who marked it submitted may still take it back */}
                          {mySubmission?.submittedBy?.id === user.id && (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={RotateCcw}
                              onClick={() => setConfirmUndoOpen(true)}
                              className="mt-3 -ml-3"
                            >
                              Undo my submission
                            </Button>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Case A or B: Can acknowledge (Individual or Group Leader) */
                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          variant="primary"
                          size="lg"
                          onClick={() => setConfirmAckOpen(true)}
                        >
                          Acknowledge submission
                        </Button>
                        <Button
                          variant="ghost"
                          size="md"
                          icon={RotateCcw}
                          onClick={() => setConfirmUndoOpen(true)}
                        >
                          Undo submission
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* State 3: Acknowledged (Final) */}
                {isAcknowledged && (
                  <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex flex-col items-center text-center space-y-3 animate-fade-up">
                    <AnimatedCheck size={56} />
                    <div className="space-y-1">
                      <h3 className="text-lg font-display font-bold text-emerald-900">
                        All done!
                      </h3>
                      <p className="text-xs sm:text-sm text-emerald-800">
                        Acknowledged on{' '}
                        {formatDeadline(mySubmission.acknowledgedAt)}{' '}
                        by{' '}
                        <span className="font-bold">
                          {mySubmission.acknowledgedBy?.name || 'Student'}
                        </span>
                        .
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>

        {/* Side Column: Group Details & Submission Details */}
        <div className="space-y-6">
          {/* Group Card (if group assignment) */}
          {isGroup && hasGroup && (
            <Card className="p-5">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-accent" />
                  <h3 className="text-sm font-display font-bold text-text truncate">
                    {group.name}
                  </h3>
                </div>
                <span className="text-xs text-text-3 font-medium">
                  {group.members?.length} members
                </span>
              </div>

              <div className="space-y-3">
                {group.members?.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between text-xs gap-2 py-1"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Avatar name={m.name} size="sm" isLeader={m.isLeader} />
                      <div className="truncate">
                        <div className="font-semibold text-text truncate">
                          {m.name}
                          {m.id === user.id && ' (You)'}
                        </div>
                        <div className="text-[10px] text-text-3 truncate">
                          {m.email}
                        </div>
                      </div>
                    </div>
                    {/* Same shared status badge next to every member */}
                    <StatusBadge status={effectiveStatus} isLate={mySubmission?.isLate} />
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Submission Details Card */}
          <Card className="p-5 space-y-4">
            <h3 className="text-sm font-display font-bold text-text pb-2 border-b border-line">
              Submission Details
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-text-3 block mb-0.5">Submission Type:</span>
                <span className="font-semibold text-text capitalize">
                  {submissionType} Assignment
                </span>
              </div>

              <div>
                <span className="text-text-3 block mb-0.5">Submitted:</span>
                <span className="font-medium text-text">
                  {mySubmission?.submittedAt ? (
                    <>
                      {formatStamp(mySubmission.submittedAt)} by{' '}
                      <span className="font-semibold">
                        {mySubmission.submittedBy?.name}
                      </span>
                    </>
                  ) : (
                    'Not submitted yet'
                  )}
                </span>
              </div>

              <div>
                <span className="text-text-3 block mb-0.5">Acknowledged:</span>
                <span className="font-medium text-text">
                  {mySubmission?.acknowledgedAt ? (
                    <>
                      {formatStamp(mySubmission.acknowledgedAt)} by{' '}
                      <span className="font-semibold">
                        {mySubmission.acknowledgedBy?.name}
                      </span>
                    </>
                  ) : (
                    'Not acknowledged yet'
                  )}
                </span>
              </div>

              {mySubmission?.isLate && (
                <div className="pt-2">
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-800 border border-orange-200">
                    Submitted after deadline
                  </span>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Confirm Submit Dialog */}
      <ConfirmDialog
        isOpen={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        onConfirm={handleSubmit}
        title={isGroup ? 'Submit Group Assignment?' : 'Submit Assignment?'}
        message={
          isGroup
            ? `This marks the assignment as submitted for all ${group?.members?.length || 0} members of ${group?.name}. Your team leader must acknowledge it next.`
            : 'Make sure your work has been uploaded to the submission link before marking as submitted.'
        }
        confirmText="Yes, Submit"
        variant="primary"
        loading={submitLoading}
      />

      {/* Confirm Acknowledge Dialog */}
      <ConfirmDialog
        isOpen={confirmAckOpen}
        onClose={() => setConfirmAckOpen(false)}
        onConfirm={handleAcknowledge}
        title="Acknowledge Submission?"
        message={
          isGroup
            ? 'As group leader, this will officially finalise the submission for your entire group. This action cannot be undone.'
            : 'This will officially record your submission timestamp. This action cannot be undone.'
        }
        confirmText="Confirm & Acknowledge"
        variant="primary"
        loading={ackLoading}
      />

      {/* Confirm Undo Dialog */}
      <ConfirmDialog
        isOpen={confirmUndoOpen}
        onClose={() => setConfirmUndoOpen(false)}
        onConfirm={handleUndo}
        title="Undo Submission?"
        message="This will reset the submission back to not started. You will need to mark as submitted again."
        confirmText="Undo"
        variant="danger"
        loading={undoLoading}
      />
    </AppShell>
  );
}

export default StudentAssignmentPage;
