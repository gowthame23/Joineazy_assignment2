import React, { useState, useEffect } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BookOpen,
  Users,
  FileText,
  UserPlus,
  Crown,
  LogOut,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { coursesApi } from '../api/courses';
import { assignmentsApi } from '../api/assignments';
import { groupsApi } from '../api/groups';
import AppShell from '../components/AppShell';
import { formatDay } from '../utils/date';
import {
  ProgressRing,
  Tabs,
  FilterChips,
  Card,
  TypeTag,
  Countdown,
  StatusBadge,
  Avatar,
  EmptyState,
  Button,
  Input,
  Modal,
  ConfirmDialog,
  Skeleton,
  LoadErrorState,
} from '../components/ui';

export function StudentCoursePage() {
  const { courseId } = useParams();
  const { user } = useAuth();

  const [course, setCourse] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // ?tab=group opens the My Group tab directly (used by the "Go to My Group" link)
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'group' ? 'group' : 'assignments'
  ); // 'assignments' | 'group'
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals & Dialogs
  const [createGroupModalOpen, setCreateGroupModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [createGroupLoading, setCreateGroupLoading] = useState(false);

  const [addMemberModalOpen, setAddMemberModalOpen] = useState(false);
  const [memberIdentifier, setMemberIdentifier] = useState('');
  const [addMemberLoading, setAddMemberLoading] = useState(false);

  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [leaveLoading, setLeaveLoading] = useState(false);

  const [memberToRemove, setMemberToRemove] = useState(null);
  const [removeLoading, setRemoveLoading] = useState(false);

  const [makeLeaderMember, setMakeLeaderMember] = useState(null);
  const [makeLeaderLoading, setMakeLeaderLoading] = useState(false);

  // `quiet` refreshes after an action without flashing the loading skeleton
  const loadCourseData = async (quiet = false) => {
    try {
      if (!quiet) setLoading(true);
      const [courseData, assignmentsData, groupData] = await Promise.all([
        coursesApi.get(courseId),
        assignmentsApi.listByCourse(courseId),
        groupsApi.getMyGroup(courseId),
      ]);
      setCourse(courseData);
      setAssignments(assignmentsData);
      setGroup(groupData);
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
      loadCourseData();
    }
  }, [courseId]);

  // Group Handlers
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) {
      toast.error('Please enter a group name');
      return;
    }
    setCreateGroupLoading(true);
    try {
      await groupsApi.create(courseId, { name: newGroupName.trim() });
      toast.success('Group created successfully!');
      setCreateGroupModalOpen(false);
      setNewGroupName('');
      loadCourseData(true);
    } catch (err) {
      toast.error(err.message || 'Failed to create group');
    } finally {
      setCreateGroupLoading(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!memberIdentifier.trim()) {
      toast.error('Please enter an email or student ID');
      return;
    }
    setAddMemberLoading(true);
    try {
      await groupsApi.addMember(group.id, memberIdentifier.trim());
      toast.success('Member added successfully!');
      setAddMemberModalOpen(false);
      setMemberIdentifier('');
      loadCourseData(true);
    } catch (err) {
      toast.error(err.message || 'Failed to add member');
    } finally {
      setAddMemberLoading(false);
    }
  };

  const handleLeaveGroup = async () => {
    setLeaveLoading(true);
    try {
      await groupsApi.removeMember(group.id, user.id);
      toast.success('You have left the group');
      setConfirmLeaveOpen(false);
      loadCourseData(true);
    } catch (err) {
      toast.error(err.message || 'Failed to leave group');
    } finally {
      setLeaveLoading(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;
    setRemoveLoading(true);
    try {
      await groupsApi.removeMember(group.id, memberToRemove.id);
      toast.success(`${memberToRemove.name} removed from group`);
      setMemberToRemove(null);
      loadCourseData(true);
    } catch (err) {
      toast.error(err.message || 'Failed to remove member');
    } finally {
      setRemoveLoading(false);
    }
  };

  const handleMakeLeader = async () => {
    if (!makeLeaderMember) return;
    setMakeLeaderLoading(true);
    try {
      await groupsApi.transferLeader(group.id, makeLeaderMember.id);
      toast.success(`Leadership transferred to ${makeLeaderMember.name}`);
      setMakeLeaderMember(null);
      loadCourseData(true);
    } catch (err) {
      toast.error(err.message || 'Failed to transfer leadership');
    } finally {
      setMakeLeaderLoading(false);
    }
  };

  if (loading) {
    return (
      <AppShell
        title="Loading course…"
        breadcrumbs={[{ label: 'Dashboard', path: '/student' }, { label: 'Course' }]}
      >
        <div className="space-y-6">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-10 w-64 rounded-xl" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (!course) {
    const notFound = !loadError || loadError.status === 403 || loadError.status === 404;
    return (
      <AppShell
        title={notFound ? 'Course not found' : 'Error'}
        breadcrumbs={[{ label: 'Dashboard', path: '/student' }, { label: 'Course' }]}
      >
        {notFound ? (
          <EmptyState
            icon={BookOpen}
            title="Course not found"
            text="This course does not exist or you do not have permission to view it."
          />
        ) : (
          <LoadErrorState error={loadError} onRetry={() => loadCourseData()} />
        )}
      </AppShell>
    );
  }

  const courseColor = course.color || '#4F46E5';

  // Completion calculation
  const completedCount = assignments.filter((a) => a.myStatus === 'acknowledged').length;
  const totalCount = assignments.length;
  // "Pending" = still to finish: not started yet, or submitted and awaiting acknowledgment
  const isPending = (a) => a.myStatus === 'not_started' || a.myStatus === 'submitted';
  const pendingCount = assignments.filter(isPending).length;
  const overdueCount = assignments.filter((a) => a.myStatus === 'overdue').length;

  // Filter assignments
  const filterOptions = [
    { id: 'all', label: 'All', count: totalCount },
    { id: 'pending', label: 'Pending', count: pendingCount },
    { id: 'acknowledged', label: 'Acknowledged', count: completedCount },
    { id: 'overdue', label: 'Overdue', count: overdueCount },
  ];

  const filteredAssignments = assignments.filter((a) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'pending') return isPending(a);
    if (statusFilter === 'acknowledged') return a.myStatus === 'acknowledged';
    if (statusFilter === 'overdue') return a.myStatus === 'overdue';
    return true;
  });

  const isLeader = group && group.leaderId === user.id;

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', path: '/student' },
        { label: course.code },
      ]}
    >
      {/* Course Banner */}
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
            <p className="text-xs sm:text-sm text-white/80 font-medium">
              Instructor: {course.professor?.name || 'Faculty Professor'} · {course.professor?.department || 'Academics'}
            </p>
            {course.description && (
              <p className="text-xs sm:text-sm text-white/90 pt-1 leading-relaxed">
                {course.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-4 bg-white/10 p-3 sm:p-4 rounded-2xl backdrop-blur-xs border border-white/15 shrink-0">
            <ProgressRing
              value={completedCount}
              max={totalCount}
              size={64}
              strokeWidth={6}
              color="#FFFFFF"
              trackColor="rgba(255,255,255,0.25)"
              textClassName="text-white"
            />
            <div className="text-left">
              <div className="text-xs font-semibold text-white/80 uppercase tracking-wider">
                Progress
              </div>
              <div className="text-base font-display font-bold text-white">
                {completedCount} / {totalCount} Done
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Assignments | My Group */}
      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'assignments', label: 'Assignments', icon: FileText, count: assignments.length },
          { id: 'group', label: 'My Group', icon: Users, count: group ? group.members?.length : 0 },
        ]}
        className="mb-6"
      />

      {/* Tab 1: Assignments */}
      {activeTab === 'assignments' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <FilterChips
              options={filterOptions}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </div>

          {filteredAssignments.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No assignments found"
              text={
                statusFilter === 'all'
                  ? 'There are no assignments posted for this course yet.'
                  : `No assignments currently match the "${statusFilter}" filter.`
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {filteredAssignments.map((a) => (
                <Link
                  key={a.id}
                  to={`/student/assignments/${a.id}`}
                  className="group flex flex-col h-full p-5 rounded-2xl border border-line bg-surface shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <TypeTag type={a.submissionType} />
                      {a.submissionType === 'group' && a.isLeader && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          <Crown className="w-3 h-3 text-amber-600 fill-amber-500" /> Leader
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 whitespace-nowrap">
                      <StatusBadge status={a.myStatus} isLate={a.isLate} />
                    </span>
                  </div>

                  <h3 className="text-base font-display font-bold text-text group-hover:text-primary transition-colors line-clamp-1 mb-1.5">
                    {a.title}
                  </h3>

                  <p className="text-xs text-text-2 line-clamp-2 mb-4 leading-relaxed min-h-[2.5rem]">
                    {a.description}
                  </p>

                  <div className="mt-auto flex items-center justify-between text-xs text-text-3 pt-3 border-t border-line/60">
                    <div className="flex items-center gap-2">
                      <span>Due:</span>
                      <Countdown deadline={a.deadline} />
                    </div>
                    <div className="flex items-center gap-1 text-primary font-semibold group-hover:translate-x-1 transition-transform">
                      <span>View</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: My Group */}
      {activeTab === 'group' && (
        <div className="space-y-6">
          {!group ? (
            <EmptyState
              icon={Users}
              title="You don't have a group in this course"
              text="Course assignments with group submissions require a team of students. You can create a new team and invite your peers."
              actionText="Create a Group"
              onAction={() => setCreateGroupModalOpen(true)}
            />
          ) : (
            <div className="space-y-6">
              {/* Group Header Card */}
              <Card className="p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="w-3 h-3 rounded-full bg-accent" />
                      <h2 className="text-xl font-display font-bold text-text">
                        {group.name}
                      </h2>
                      {isLeader && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                          <Crown className="w-3.5 h-3.5 text-amber-600 fill-amber-500" /> You are Leader
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-text-3 mt-1">
                      Created {formatDay(group.createdAt)} · {group.members?.length || 0} members
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {isLeader && (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={UserPlus}
                        onClick={() => setAddMemberModalOpen(true)}
                      >
                        Add Member
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={LogOut}
                      onClick={() => setConfirmLeaveOpen(true)}
                      className="text-rose-600 hover:text-rose-700"
                    >
                      Leave Group
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Members List */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-text uppercase tracking-wider">
                  Team Members ({group.members?.length})
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {group.members?.map((member) => (
                    <Card key={member.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <Avatar name={member.name} isLeader={member.isLeader} />
                        <div className="truncate">
                          <div className="text-sm font-semibold text-text flex items-center gap-1.5 truncate">
                            <span>{member.name}</span>
                            {member.id === user.id && (
                              <span className="text-[10px] text-text-3 font-normal">(You)</span>
                            )}
                          </div>
                          <div className="text-xs text-text-3 truncate">
                            {member.email}
                          </div>
                          {member.studentId && (
                            <div className="text-[11px] text-text-3 font-mono">
                              ID: {member.studentId}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Leader Actions on other members */}
                      {isLeader && member.id !== user.id && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            title="Transfer leadership"
                            onClick={() => setMakeLeaderMember(member)}
                            className="p-1.5 text-text-3 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors focus:outline-none"
                          >
                            <Crown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            title="Remove from group"
                            onClick={() => setMemberToRemove(member)}
                            className="p-1.5 text-text-3 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors focus:outline-none"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Create Group */}
      <Modal
        isOpen={createGroupModalOpen}
        onClose={() => setCreateGroupModalOpen(false)}
        title="Create Team in this Course"
        description="Choose a memorable name for your team. You will become the group leader."
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <Input
            label="Group Name"
            required
            placeholder="e.g. Alpha Devs, Byte Crafters"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={() => setCreateGroupModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={createGroupLoading}
            >
              Create Team
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Member */}
      <Modal
        isOpen={addMemberModalOpen}
        onClose={() => setAddMemberModalOpen(false)}
        title="Add Team Member"
        description="Enter the university email address or Student ID of a student enrolled in this course."
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          <Input
            label="Student Email or ID"
            required
            placeholder="student@joineazy.com or STU2002"
            value={memberIdentifier}
            onChange={(e) => setMemberIdentifier(e.target.value)}
            hint="The student must be enrolled in this course and not in another group."
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={() => setAddMemberModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={addMemberLoading}
            >
              Add Member
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Leave Dialog */}
      <ConfirmDialog
        isOpen={confirmLeaveOpen}
        onClose={() => setConfirmLeaveOpen(false)}
        onConfirm={handleLeaveGroup}
        title="Leave this group?"
        message={
          isLeader && group?.members?.length > 1
            ? 'You are the group leader. If you leave, leadership passes to the member who joined earliest. You will need to join or create another team to submit group assignments.'
            : isLeader
            ? 'You are the only member, so the group will be deleted when you leave.'
            : 'Are you sure you want to leave your team? You will need to join another team or create one to submit group assignments.'
        }
        confirmText="Leave Group"
        variant="danger"
        loading={leaveLoading}
      />

      {/* Confirm Remove Member Dialog */}
      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleRemoveMember}
        title="Remove team member?"
        message={`Are you sure you want to remove ${memberToRemove?.name} from ${group?.name}?`}
        confirmText="Remove Member"
        variant="danger"
        loading={removeLoading}
      />

      {/* Confirm Make Leader Dialog */}
      <ConfirmDialog
        isOpen={Boolean(makeLeaderMember)}
        onClose={() => setMakeLeaderMember(null)}
        onConfirm={handleMakeLeader}
        title="Transfer Leadership?"
        message={`Are you sure you want to make ${makeLeaderMember?.name} the group leader? Only the leader can acknowledge group submissions.`}
        confirmText="Make Leader"
        variant="primary"
        loading={makeLeaderLoading}
      />
    </AppShell>
  );
}

export default StudentCoursePage;
