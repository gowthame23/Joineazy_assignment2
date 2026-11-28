import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FileText,
  Download,
  Search,
  Edit2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  CheckCircle2,
  Layers,
  Crown,
} from 'lucide-react';
import { assignmentsApi } from '../api/assignments';
import AppShell from '../components/AppShell';
import {
  TypeTag,
  Countdown,
  StatusBadge,
  ProgressRing,
  StatTile,
  Input,
  Textarea,
  Button,
  Modal,
  Avatar,
  EmptyState,
  Skeleton,
  TableSkeleton,
  LoadErrorState,
} from '../components/ui';
import { toLocalDateInput, toLocalTimeInput } from '../utils/date';

// Quote a CSV cell: wrap in quotes, double any inner quotes, and prefix
// values starting with = + - @ so spreadsheet apps don't run them as formulas.
function csvCell(value) {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function AssignmentSubmissionsPage() {
  const { assignmentId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const currentStatusParam = searchParams.get('status') || 'all';
  const currentQueryParam = searchParams.get('q') || '';

  const [assignment, setAssignment] = useState(null);
  const [submissionsData, setSubmissionsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Search input state with debounce
  const [searchQuery, setSearchQuery] = useState(currentQueryParam);

  // Expanded group rows
  const [expandedRows, setExpandedRows] = useState({});

  // Edit Assignment Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('23:59');
  const [editType, setEditType] = useState('individual');
  const [editLink, setEditLink] = useState('');
  const [editFormLoading, setEditFormLoading] = useState(false);
  const [editFormErrors, setEditFormErrors] = useState({});

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [assignRes, subsRes] = await Promise.all([
        assignmentsApi.get(assignmentId),
        assignmentsApi.getSubmissions(assignmentId, {
          status: currentStatusParam,
          q: currentQueryParam,
        }),
      ]);

      setAssignment(assignRes);
      setSubmissionsData(subsRes);
      setLoadError(null);

      // Pre-fill edit modal
      setEditTitle(assignRes.title);
      setEditDescription(assignRes.description || '');
      const d = new Date(assignRes.deadline);
      setEditDate(toLocalDateInput(d));
      setEditTime(toLocalTimeInput(d));
      setEditType(assignRes.submissionType);
      setEditLink(assignRes.submissionLink);
    } catch (err) {
      console.error('Failed to load submissions:', err);
      // First load: show the error page. Later (filter/search) loads keep the
      // current table and just report the problem.
      setLoadError(err);
      toast.error(err.message || 'Failed to load submissions');
    } finally {
      setLoading(false);
    }
  }, [assignmentId, currentStatusParam, currentQueryParam]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Debounce search query to URL query
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (searchQuery.trim()) {
          next.set('q', searchQuery.trim());
        } else {
          next.delete('q');
        }
        return next;
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, setSearchParams]);

  // Handle filter tile click
  const handleFilterClick = (statusKey) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (statusKey === 'all') {
        next.delete('status');
      } else {
        next.set('status', statusKey);
      }
      return next;
    });
  };

  // Toggle expanded group row
  const toggleRow = (groupId) => {
    setExpandedRows((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  // Export CSV
  const handleExportCSV = () => {
    if (!submissionsData || !submissionsData.submissions?.length) {
      toast.error('No submissions to export');
      return;
    }

    const isGroup = assignment.submissionType === 'group';
    let headers = [];
    let rows = [];

    if (isGroup) {
      headers = [
        'Group Name',
        'Leader',
        'Members',
        'Status',
        'Submitted At',
        'Submitted By',
        'Acknowledged At',
        'Acknowledged By',
        'Late',
      ];
      rows = submissionsData.submissions.map((s) => [
        s.groupName,
        s.leader?.name,
        s.members?.map((m) => m.name).join('; '),
        s.status,
        s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '',
        s.submittedBy,
        s.acknowledgedAt ? new Date(s.acknowledgedAt).toLocaleString() : '',
        s.acknowledgedBy,
        s.isLate ? 'YES' : 'NO',
      ]);
    } else {
      headers = [
        'Student Name',
        'Student Email',
        'Student ID',
        'Status',
        'Submitted At',
        'Acknowledged At',
        'Acknowledged By',
        'Late',
      ];
      rows = submissionsData.submissions.map((s) => [
        s.name,
        s.email,
        s.studentNumber,
        s.status,
        s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '',
        s.acknowledgedAt ? new Date(s.acknowledgedAt).toLocaleString() : '',
        s.acknowledgedBy,
        s.isLate ? 'YES' : 'NO',
      ]);
    }

    // A Blob keeps characters like # and quotes intact (a data: URI built with
    // encodeURI cuts the file off at the first #). The BOM makes Excel read UTF-8.
    const CRLF = String.fromCharCode(13, 10);
    const BOM = String.fromCharCode(0xfeff);
    const csv = [headers, ...rows].map((r) => r.map(csvCell).join(',')).join(CRLF);
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const sanitizedTitle = (assignment.title || 'submissions').replace(/[^a-z0-9]/gi, '_').toLowerCase();
    link.download = `${sanitizedTitle}_submissions.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success('CSV downloaded successfully');
  };

  // Edit Assignment Form Submit
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const errors = {};

    if (!editTitle.trim() || editTitle.trim().length < 3) {
      errors.title = 'Title must be at least 3 characters';
    }
    const deadlineDate = new Date(`${editDate}T${editTime || '23:59'}:00`);
    if (!editDate || Number.isNaN(deadlineDate.getTime())) {
      errors.date = 'Deadline date is required';
    }
    if (!editLink.trim()) {
      errors.link = 'Submission link is required';
    } else {
      try {
        new URL(editLink.trim());
      } catch {
        errors.link = 'Please enter a valid URL';
      }
    }

    if (Object.keys(errors).length > 0) {
      setEditFormErrors(errors);
      return;
    }

    setEditFormLoading(true);
    try {
      await assignmentsApi.update(assignmentId, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        deadline: deadlineDate.toISOString(),
        submissionType: editType,
        submissionLink: editLink.trim(),
      });

      toast.success('Assignment updated successfully!');
      setEditModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update assignment');
    } finally {
      setEditFormLoading(false);
    }
  };

  if (loading && !assignment) {
    return (
      <AppShell
        breadcrumbs={[{ label: 'Dashboard', path: '/professor' }, { label: 'Submissions' }]}
      >
        <div className="space-y-6">
          <Skeleton className="h-10 w-96 rounded-xl" />
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <TableSkeleton rows={5} cols={5} />
        </div>
      </AppShell>
    );
  }

  if (!assignment) {
    const notFound = !loadError || loadError.status === 403 || loadError.status === 404;
    return (
      <AppShell
        breadcrumbs={[{ label: 'Dashboard', path: '/professor' }, { label: 'Submissions' }]}
      >
        {notFound ? (
          <EmptyState
            icon={FileText}
            title="Assignment not found"
            text="This assignment does not exist or you do not have permission to view it."
          />
        ) : (
          <LoadErrorState error={loadError} onRetry={loadData} />
        )}
      </AppShell>
    );
  }

  const isGroup = assignment.submissionType === 'group';
  const counts = submissionsData?.counts || {
    all: 0,
    notStarted: 0,
    submitted: 0,
    acknowledged: 0,
    overdue: 0,
  };

  const ackPercentage =
    counts.all > 0 ? Math.round((counts.acknowledged / counts.all) * 100) : 0;

  const submissionsList = submissionsData?.submissions || [];
  const ungroupedStudents = submissionsData?.ungroupedStudents || [];

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', path: '/professor' },
        { label: assignment.course?.code, path: `/professor/courses/${assignment.course?.id}` },
        { label: 'Submissions' },
      ]}
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <TypeTag type={assignment.submissionType} />
            <span
              className="px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
              style={{ backgroundColor: assignment.course?.color || '#4F46E5' }}
            >
              {assignment.course?.code}
            </span>
            <Countdown deadline={assignment.deadline} />
          </div>

          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-text tracking-tight">
            {assignment.title}
          </h1>

          <p className="text-xs sm:text-sm text-text-2">
            Due: {new Date(assignment.deadline).toLocaleString()}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            variant="secondary"
            size="md"
            icon={Download}
            onClick={handleExportCSV}
          >
            Export CSV
          </Button>

          <Button
            variant="secondary"
            size="md"
            icon={Edit2}
            onClick={() => setEditModalOpen(true)}
          >
            Edit
          </Button>
        </div>
      </div>

      {/* Summary Row: Large ProgressRing + 5 Filter StatTiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-8">
        {/* Progress Card */}
        <div className="col-span-2 sm:col-span-1 p-4 rounded-2xl border border-line bg-surface shadow-card flex items-center gap-3 justify-center">
          <ProgressRing
            value={counts.acknowledged}
            max={counts.all}
            size={56}
            strokeWidth={5}
            color="#15803D"
          />
          <div>
            <div className="text-xs text-text-3 font-semibold uppercase tracking-wider">
              Completion
            </div>
            <div className="text-base font-display font-bold text-text">
              {ackPercentage}% Done
            </div>
          </div>
        </div>

        {/* 5 Filter Tiles */}
        <StatTile
          icon={Layers}
          value={counts.all}
          label="All expected"
          color="primary"
          active={currentStatusParam === 'all'}
          onClick={() => handleFilterClick('all')}
        />

        <StatTile
          icon={Clock}
          value={counts.notStarted}
          label="Not started"
          color="slate"
          active={currentStatusParam === 'not_started'}
          onClick={() => handleFilterClick('not_started')}
        />

        <StatTile
          icon={Clock}
          value={counts.submitted}
          label="Submitted"
          color="amber"
          active={currentStatusParam === 'submitted'}
          onClick={() => handleFilterClick('submitted')}
        />

        <StatTile
          icon={CheckCircle2}
          value={counts.acknowledged}
          label="Acknowledged"
          color="green"
          active={currentStatusParam === 'acknowledged'}
          onClick={() => handleFilterClick('acknowledged')}
        />

        <StatTile
          icon={AlertTriangle}
          value={counts.overdue}
          label="Overdue"
          color="red"
          active={currentStatusParam === 'overdue'}
          onClick={() => handleFilterClick('overdue')}
        />
      </div>

      {/* Group Callout: Ungrouped students */}
      {isGroup && ungroupedStudents.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-3 mb-6 animate-fade-up">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">
              {ungroupedStudents.length} enrolled student{ungroupedStudents.length > 1 ? 's are' : ' is'} not in any group:
            </span>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {ungroupedStudents.map((u) => (
                <span
                  key={u.id}
                  className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-medium text-xs"
                >
                  {u.name} ({u.studentId || u.email})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Search Input */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="w-full sm:w-80">
          <Input
            placeholder={isGroup ? 'Search group or member…' : 'Search student name or email…'}
            icon={Search}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <span className="text-xs text-text-3 font-medium hidden sm:inline">
          Showing {submissionsList.length} result{submissionsList.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Submissions Table / Cards */}
      {submissionsList.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No submissions match this filter"
          text={
            currentQueryParam || currentStatusParam !== 'all'
              ? 'Try resetting the search query or status filter to view other submissions.'
              : 'No submissions recorded yet.'
          }
        />
      ) : (
        <div className="rounded-2xl border border-line bg-surface shadow-card overflow-hidden">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-xs font-semibold text-text-3 uppercase tracking-wider">
                  <th className="py-3 px-4">
                    {isGroup ? 'Group / Leader' : 'Student'}
                  </th>
                  <th className="py-3 px-4">
                    {isGroup ? 'Members' : 'Student ID'}
                  </th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Submitted At</th>
                  <th className="py-3 px-4">Acknowledged At</th>
                  {isGroup && <th className="py-3 px-4 text-right">Details</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {submissionsList.map((row, idx) => {
                  const isExpanded = expandedRows[row.groupId];

                  return (
                    <React.Fragment key={idx}>
                      <tr className="hover:bg-canvas/40 transition-colors">
                        {/* Column 1 */}
                        <td className="py-3.5 px-4">
                          {isGroup ? (
                            <div className="flex items-center gap-2.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-accent shrink-0" />
                              <div>
                                <div className="font-semibold text-text flex items-center gap-1.5">
                                  <span>{row.groupName}</span>
                                </div>
                                <div className="text-xs text-text-3 flex items-center gap-1">
                                  <Crown className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                                  <span>Leader: {row.leader?.name}</span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2.5">
                              <Avatar name={row.name} size="sm" />
                              <div>
                                <div className="font-semibold text-text">{row.name}</div>
                                <div className="text-xs text-text-3">{row.email}</div>
                              </div>
                            </div>
                          )}
                        </td>

                        {/* Column 2 */}
                        <td className="py-3.5 px-4">
                          {isGroup ? (
                            <div className="flex -space-x-1.5 overflow-hidden">
                              {row.members?.map((m) => (
                                <Avatar key={m.id} name={m.name} size="sm" />
                              ))}
                            </div>
                          ) : (
                            <span className="font-mono text-xs text-text-2">
                              {row.studentNumber || '—'}
                            </span>
                          )}
                        </td>

                        {/* Column 3: Status */}
                        <td className="py-3.5 px-4">
                          <StatusBadge status={row.status} isLate={row.isLate} />
                        </td>

                        {/* Column 4: Submitted At */}
                        <td className="py-3.5 px-4 text-xs text-text-2">
                          {row.submittedAt ? (
                            <div>
                              <div>{new Date(row.submittedAt).toLocaleDateString()}</div>
                              <div className="text-[10px] text-text-3">
                                {new Date(row.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                {row.submittedBy ? ` by ${row.submittedBy}` : ''}
                              </div>
                            </div>
                          ) : (
                            <span className="text-text-3 italic">—</span>
                          )}
                        </td>

                        {/* Column 5: Acknowledged At */}
                        <td className="py-3.5 px-4 text-xs text-text-2">
                          {row.acknowledgedAt ? (
                            <div>
                              <div className="font-medium text-emerald-700">
                                {new Date(row.acknowledgedAt).toLocaleDateString()}
                              </div>
                              <div className="text-[10px] text-text-3">
                                {new Date(row.acknowledgedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                {row.acknowledgedBy ? ` by ${row.acknowledgedBy}` : ''}
                              </div>
                            </div>
                          ) : (
                            <span className="text-text-3 italic">—</span>
                          )}
                        </td>

                        {/* Column 6: Expandable trigger for groups */}
                        {isGroup && (
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => toggleRow(row.groupId)}
                              className="p-1.5 text-text-3 hover:text-text rounded-lg hover:bg-slate-100 transition-colors focus:outline-none"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </td>
                        )}
                      </tr>

                      {/* Expanded Row for Group Members */}
                      {isGroup && isExpanded && (
                        <tr className="bg-canvas/60">
                          <td colSpan={6} className="px-6 py-4">
                            <div className="text-xs font-semibold text-text-3 uppercase tracking-wider mb-2">
                              Group Members ({row.members?.length}):
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              {row.members?.map((m) => (
                                <div
                                  key={m.id}
                                  className="flex items-center gap-2 p-2 rounded-xl bg-surface border border-line text-xs"
                                >
                                  <Avatar name={m.name} size="sm" isLeader={m.id === row.leader?.id} />
                                  <div className="truncate">
                                    <div className="font-semibold text-text truncate">{m.name}</div>
                                    <div className="text-[10px] text-text-3 truncate">{m.email}</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-line">
            {submissionsList.map((row, idx) => (
              <div key={idx} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isGroup ? (
                      <span className="w-3 h-3 rounded-full bg-accent shrink-0" />
                    ) : (
                      <Avatar name={row.name} size="sm" />
                    )}
                    <div>
                      <div className="font-semibold text-text text-sm">
                        {isGroup ? row.groupName : row.name}
                      </div>
                      <div className="text-xs text-text-3">
                        {isGroup ? `Leader: ${row.leader?.name}` : row.email}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={row.status} isLate={row.isLate} />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-text-2 bg-canvas/60 p-2.5 rounded-xl">
                  <div>
                    <span className="text-text-3 block text-[10px]">Submitted:</span>
                    {row.submittedAt ? new Date(row.submittedAt).toLocaleDateString() : '—'}
                  </div>
                  <div>
                    <span className="text-text-3 block text-[10px]">Acknowledged:</span>
                    {row.acknowledgedAt ? new Date(row.acknowledgedAt).toLocaleDateString() : '—'}
                  </div>
                </div>

                {isGroup && row.members && (
                  <div className="text-xs text-text-3">
                    <span>Members: </span>
                    <span className="text-text font-medium">
                      {row.members.map((m) => m.name).join(', ')}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Assignment Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit Assignment"
        description="Update assignment parameters, deadlines, or cloud links."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <Input
            label="Title"
            required
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            error={editFormErrors.title}
          />

          <Textarea
            label="Description"
            rows={3}
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
          />

          {/* Submission Type warning */}
          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Submission Type
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div
                onClick={() => setEditType('individual')}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  editType === 'individual'
                    ? 'border-primary bg-primary-tint ring-2 ring-primary/30 font-semibold'
                    : 'border-line hover:border-slate-300'
                }`}
              >
                Individual
              </div>
              <div
                onClick={() => setEditType('group')}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  editType === 'group'
                    ? 'border-accent bg-accent-tint ring-2 ring-accent/30 font-semibold'
                    : 'border-line hover:border-slate-300'
                }`}
              >
                Group
              </div>
            </div>
            <p className="text-[11px] text-text-3 mt-1.5">
              Note: Changing type is forbidden once students have submitted.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Date"
              type="date"
              required
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              error={editFormErrors.date}
            />
            <Input
              label="Time"
              type="time"
              required
              value={editTime}
              onChange={(e) => setEditTime(e.target.value)}
            />
          </div>

          <Input
            label="Submission Link"
            type="url"
            required
            value={editLink}
            onChange={(e) => setEditLink(e.target.value)}
            error={editFormErrors.link}
          />

          <div className="flex justify-end gap-3 pt-3">
            <Button
              variant="secondary"
              onClick={() => setEditModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={editFormLoading}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

export default AssignmentSubmissionsPage;
