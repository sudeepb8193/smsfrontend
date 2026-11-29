import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  ArrowLeft,
  Mail,
  Phone,
  Building2,
  Clock,
  RotateCcw,
  Trash2,
  AlertTriangle,
  Shield,
  Key,
  Pencil,
  UserX,
  UserCheck,
  CheckCircle2,
  Sparkles,
  History,
  ShieldCheck,
  Crown,
} from 'lucide-react';

// Shared Components
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import Card from '../../../components/shared/Card';
import Modal from '../../../components/shared/Modal';
import UnderlineTabs from '../../../components/shared/UnderlineTabs';
import Loader from '../../../components/shared/Loader';
import EmptyState from '../../../components/shared/EmptyState';
import { toast } from '../../../components/shared/Toast';

// Feature Components
import UserRoleChips from '../components/UserRoleChips';
import AddRoleModal from '../components/AddRoleModal';
import RemoveRoleImpactModal from '../components/RemoveRoleImpactModal';
import EffectivePermissionsDrawer from '../components/EffectivePermissionsDrawer';
import RoleAssignmentHistoryLog from '../components/RoleAssignmentHistoryLog';
import EditUserModal from '../components/EditUserModal';
import ChangeStatusModal from '../components/ChangeStatusModal';

// Services & Hooks
import { userService } from '../../../services/userService';
import { fetchBranches } from '../../branch/api/branchApi';
import { useAuth } from '../../../hooks/useAuth';
import { usePermission } from '../../../hooks/usePermission';
import { useOrganisation } from '../../organisation/context/OrganisationContext';
import { queryClient, queryKeys } from '../../../config/queryClient';
import { notifyPermissionUpdate } from '../../../utils/permissionUtils';

// Helper for Initials
const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const UserDetailsPage = () => {
  const { id: userId } = useParams();
  const navigate = useNavigate();
  const { user: authUser, refreshUser } = useAuth();
  const { canCreate, canEdit, canDelete } = usePermission();

  let selectedOrganisation = null;
  let isSuperAdmin = false;
  try {
    const org = useOrganisation();
    selectedOrganisation = org.selectedOrganisation;
    isSuperAdmin = org.isSuperAdmin;
  } catch (err) {
    // Graceful fallback
  }

  const effectiveOrgId = isSuperAdmin ? selectedOrganisation?.id : authUser?.organizationId;
  const canEditUser = isSuperAdmin || canEdit('users');
  const canDeleteUser = isSuperAdmin || canDelete('users');
  const canManageRoles = isSuperAdmin || canEdit('roles') || canEdit('users');

  // Tab State
  const [activeTab, setActiveTab] = useState('effective-permissions');

  // Modals State
  const [isEditUserOpen, setIsEditUserOpen] = useState(false);
  const [isAddRoleOpen, setIsAddRoleOpen] = useState(false);
  const [isRemoveImpactOpen, setIsRemoveImpactOpen] = useState(false);
  const [roleToRemove, setRoleToRemove] = useState(null);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteBlockerInfo, setDeleteBlockerInfo] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [resendingId, setResendingId] = useState(null);

  // 1. Fetch User Data
  const {
    data: user,
    isLoading: userLoading,
    error: userError,
    refetch: refetchUser,
  } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => userService.getUserById(userId),
    enabled: Boolean(userId),
    staleTime: 30 * 1000,
  });

  // 2. Fetch User Role & Permission Details
  const {
    data: userDetails,
    isLoading: detailsLoading,
    refetch: refetchDetails,
  } = useQuery({
    queryKey: queryKeys.users.detail(effectiveOrgId, userId),
    queryFn: () => userService.getUserRoleDetails(userId),
    enabled: Boolean(userId),
    staleTime: 45 * 1000,
  });

  // 3. Fetch Available Roles (for assignment)
  const { data: rolesResponse } = useQuery({
    queryKey: queryKeys.users.roles(effectiveOrgId),
    queryFn: () => userService.getAvailableRoles(effectiveOrgId),
    enabled: Boolean(canManageRoles),
    staleTime: 5 * 60 * 1000,
  });

  const availableRoles = useMemo(() => {
    if (Array.isArray(rolesResponse?.data)) return rolesResponse.data;
    if (Array.isArray(rolesResponse)) return rolesResponse;
    return [];
  }, [rolesResponse]);

  // Invalidation Helper
  const invalidateUserData = () => {
    queryClient.invalidateQueries({ queryKey: ['user', userId] });
    queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(effectiveOrgId, userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
  };

  // Handlers
  const handleUserUpdated = async (id, payload) => {
    try {
      const updated = await userService.updateUser(id, payload);
      toast.success('User profile updated successfully');
      invalidateUserData();
      setIsEditUserOpen(false);
      return updated;
    } catch (err) {
      toast.error(err.message || 'Failed to update user profile');
      throw err;
    }
  };

  const handleMakePrimary = async (role) => {
    if (!user) return;
    const roleId = role.roleId || role.id;
    try {
      await userService.setPrimaryRole(user.id, roleId);
      toast.success(`Set "${role.name}" as Primary Role`);
      invalidateUserData();
    } catch (err) {
      toast.error(err.message || 'Failed to set primary role');
    }
  };

  const handleAssignRoleSubmit = async ({ roleId, isPrimary }) => {
    if (!user) return;
    setActionLoading(true);
    try {
      await userService.assignRole(user.id, { roleId, isPrimary });
      toast.success('Role assigned successfully');
      notifyPermissionUpdate({ userId: user.id });
      await refreshUser();
      invalidateUserData();
      setIsAddRoleOpen(false);
    } catch (err) {
      toast.error(err.message || 'Failed to assign role');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenRemoveModal = (role) => {
    setRoleToRemove(role);
    setIsRemoveImpactOpen(true);
  };

  const handleConfirmRoleRemoval = async () => {
    if (!user || !roleToRemove) return;
    setActionLoading(true);
    const roleId = roleToRemove.roleId || roleToRemove.id;
    try {
      await userService.removeRole(user.id, roleId);
      toast.success(`Removed role "${roleToRemove.name}"`);
      notifyPermissionUpdate({ userId: user.id });
      await refreshUser();
      invalidateUserData();
      setIsRemoveImpactOpen(false);
      setRoleToRemove(null);
    } catch (err) {
      toast.error(err.message || 'Failed to remove role');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResendInvite = async () => {
    if (!user) return;
    setResendingId(user.id);
    try {
      const res = await userService.resendInvite(user.id);
      toast.success(`Invitation renewed for ${res.displayName || user.displayName}! Link copied.`);
      if (res.inviteToken) {
        const fullUrl = `${window.location.origin}/accept-invite?token=${res.inviteToken}`;
        navigator.clipboard.writeText(fullUrl);
      }
      invalidateUserData();
    } catch (err) {
      toast.error(err.message || 'Failed to resend invitation');
    } finally {
      setResendingId(null);
    }
  };

  const handleStatusChange = async ({ status, reason }) => {
    if (!user) return;
    try {
      await userService.changeUserStatus(user.id, { status, reason });
      toast.success(`User status changed to ${status.replace('_', ' ')}`);
      invalidateUserData();
      setIsStatusModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Failed to update user status');
    }
  };

  const handleConfirmDelete = async () => {
    if (!user) return;
    setDeleting(true);
    setDeleteBlockerInfo(null);
    try {
      await userService.deleteUser(user.id);
      toast.success(`User "${user.displayName}" deleted successfully`);
      setIsDeleteModalOpen(false);
      invalidateUserData();
      navigate('/users');
    } catch (err) {
      const blockers =
        err.dependencies ||
        err.data?.error?.dependencies ||
        err.data?.dependencies;

      if (blockers || err.code === 'HISTORICAL_RECORDS_EXIST') {
        setDeleteBlockerInfo(blockers || { historicalRecords: 'Active records prevent deletion' });
      } else {
        toast.error(err.message || 'Failed to delete user');
      }
    } finally {
      setDeleting(false);
    }
  };

  // Navigation Tabs Definition
  const navigationTabs = [
    {
      id: 'effective-permissions',
      label: 'Effective Permissions Union',
      icon: Sparkles,
      count: userDetails?.effectivePermissions?.length,
    },
    {
      id: 'history',
      label: 'Assignment Audit Log',
      icon: History,
      count:
        (userDetails?.activeRoles?.length || 0) +
        (userDetails?.historicalRoles?.length || 0),
    },
  ];

  if (userLoading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center">
        <Loader type="spinner" text="Loading user details..." />
      </div>
    );
  }

  if (userError || !user) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto py-6">
        <button
          type="button"
          onClick={() => navigate('/users')}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold transition-all shadow-sm cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Back to User Directory</span>
        </button>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center shadow-sm">
          <EmptyState
            title="User Not Found"
            description="The requested user account does not exist or has been removed from this organization."
            action={
              <Button variant="primary" size="medium" onClick={() => navigate('/users')}>
                Return to Users
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const assignedRolesList = userDetails?.activeRoles || user.activeRoles || [];

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-10">
      {/* Top Navigation & Breadcrumbs Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/users')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-bold transition-all shadow-sm cursor-pointer group"
          >
            <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Users</span>
          </button>

          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium">
            <span
              onClick={() => navigate('/users')}
              className="hover:text-[var(--text-primary)] hover:underline cursor-pointer"
            >
              Users
            </span>
            <span>/</span>
            <span className="font-semibold text-[var(--text-primary)] truncate max-w-[200px]">
              {user.displayName}
            </span>
          </div>
        </div>

        {/* Global Quick Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsEditUserOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] transition-all shadow-sm cursor-pointer"
            title="Edit User Profile"
          >
            <Pencil size={13} />
            <span>Edit Profile</span>
          </button>

          {canManageRoles && (
            <button
              type="button"
              onClick={() => setIsAddRoleOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-primary-500 hover:bg-primary-600 text-white transition-all shadow-sm cursor-pointer"
            >
              <ShieldCheck size={14} />
              <span>Assign Role</span>
            </button>
          )}

          {user.status === 'pending_invite' && (
            <button
              type="button"
              onClick={handleResendInvite}
              disabled={resendingId === user.id}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-amber-500/10 hover:bg-amber-500 text-amber-600 dark:text-amber-400 hover:text-white border border-amber-500/20 transition-all cursor-pointer"
            >
              <RotateCcw size={13} className={resendingId === user.id ? 'animate-spin' : ''} />
              <span>Resend Invite</span>
            </button>
          )}

          {user.status === 'active' && (
            <button
              type="button"
              onClick={() => setIsStatusModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-amber-500/10 hover:bg-amber-500 text-amber-600 dark:text-amber-400 hover:text-white border border-amber-500/20 transition-all cursor-pointer shadow-sm"
              title="Deactivate or suspend user"
            >
              <UserX size={13} />
              <span>Deactivate</span>
            </button>
          )}

          {(user.status === 'deactivated' || user.status === 'suspended') && (
            <button
              type="button"
              onClick={() => setIsStatusModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-emerald-500/10 hover:bg-emerald-500 text-emerald-600 dark:text-emerald-400 hover:text-white border border-emerald-500/20 transition-all cursor-pointer shadow-sm"
              title="Reactivate user account"
            >
              <UserCheck size={13} />
              <span>Reactivate</span>
            </button>
          )}

          {canDeleteUser && (
            <button
              type="button"
              onClick={() => {
                setDeleteBlockerInfo(null);
                setIsDeleteModalOpen(true);
              }}
              className="p-2 text-xs font-semibold rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/20 transition-colors cursor-pointer"
              title="Delete User Account"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Account Details Hero Card */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500/20 to-primary-600/30 border border-primary-500/30 text-primary-500 text-xl font-bold flex items-center justify-center shrink-0 shadow-sm">
              {getInitials(user.displayName)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black text-[var(--text-primary)] tracking-tight">
                  {user.displayName}
                </h2>
                <Badge
                  variant={
                    user.status === 'active'
                      ? 'success'
                      : user.status === 'pending_invite'
                      ? 'warning'
                      : 'neutral'
                  }
                  size="medium"
                >
                  {user.status === 'active' ? (
                    <CheckCircle2 size={13} />
                  ) : (
                    <Clock size={13} />
                  )}
                  <span className="capitalize">{user.status.replace('_', ' ')}</span>
                </Badge>
              </div>
              <div className="text-xs text-[var(--text-secondary)] flex items-center gap-2 mt-1 flex-wrap">
                <span className="flex items-center gap-1 font-mono">
                  <Mail size={12} className="text-[var(--text-muted)]" />
                  {user.email || 'No email registered'}
                </span>
                {user.phoneNumber && (
                  <span className="flex items-center gap-1 font-mono text-[var(--text-muted)]">
                    • <Phone size={12} />
                    {user.phoneCountryCode ? `${user.phoneCountryCode} ` : ''}
                    {user.phoneNumber}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Account Security & Metadata 4-Tiles Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {/* Last Login */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] space-y-1">
            <span className="text-[11px] text-[var(--text-muted)] block flex items-center gap-1">
              <Clock size={12} className="text-primary-500" /> Last Login
            </span>
            <span className="font-bold text-[var(--text-primary)] block truncate">
              {user.lastLoginAt
                ? new Date(user.lastLoginAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Never logged in'}
            </span>
          </div>

          {/* Home Branch */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] space-y-1">
            <span className="text-[11px] text-[var(--text-muted)] block flex items-center gap-1">
              <Building2 size={12} className="text-primary-500" /> Home Branch
            </span>
            <span className="font-bold text-[var(--text-primary)] block truncate">
              {user.homeBranch?.name || 'All Branches'}
            </span>
          </div>

          {/* Active Roles Count */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] space-y-1">
            <span className="text-[11px] text-[var(--text-muted)] block flex items-center gap-1">
              <Shield size={12} className="text-primary-500" /> Active Roles
            </span>
            <span className="font-bold text-[var(--text-primary)] block">
              {assignedRolesList.length} Assigned
            </span>
          </div>

          {/* Access Status */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] space-y-1">
            <span className="text-[11px] text-[var(--text-muted)] block flex items-center gap-1">
              <Key size={12} className="text-primary-500" /> Access Status
            </span>
            <span className="font-bold text-emerald-500 block truncate capitalize">
              {user.status === 'active' ? 'Active & Ready' : user.status.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* Removable Role Chips Bar */}
        <div className="space-y-2 pt-2 border-t border-[var(--border-color)]">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Assigned Roles (Primary highlighted filled)
            </label>
            {canManageRoles && (
              <button
                type="button"
                onClick={() => setIsAddRoleOpen(true)}
                className="text-xs font-bold text-primary-500 hover:underline flex items-center gap-1 cursor-pointer"
              >
                + Add Role
              </button>
            )}
          </div>

          {detailsLoading ? (
            <Loader type="list" count={2} text="Updating role configurations..." />
          ) : (
            <UserRoleChips
              roles={assignedRolesList}
              onMakePrimary={handleMakePrimary}
              onRemoveRole={handleOpenRemoveModal}
              onAddRoleClick={canManageRoles ? () => setIsAddRoleOpen(true) : undefined}
              readOnly={!canManageRoles}
            />
          )}
        </div>
      </div>

      {/* Navigation Tabs for Permissions Union vs Audit History */}
      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-4 space-y-4">
        <UnderlineTabs
          tabs={navigationTabs}
          activeTab={activeTab}
          onChange={setActiveTab}
          showBorder
        />

        {/* Tab Content */}
        {activeTab === 'effective-permissions' ? (
          <EffectivePermissionsDrawer
            effectivePermissions={userDetails?.effectivePermissions || []}
            userDisplayName={user.displayName}
          />
        ) : (
          <RoleAssignmentHistoryLog
            activeRoles={userDetails?.activeRoles || []}
            historicalRoles={userDetails?.historicalRoles || []}
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL DIALOGS                                                             */}
      {/* ========================================================================= */}

      {/* 1. Edit User Modal */}
      {isEditUserOpen && (
        <EditUserModal
          isOpen={isEditUserOpen}
          user={user}
          onClose={() => setIsEditUserOpen(false)}
          onSubmit={handleUserUpdated}
        />
      )}

      {/* 2. Add Role Modal */}
      {isAddRoleOpen && (
        <AddRoleModal
          isOpen={isAddRoleOpen}
          onClose={() => setIsAddRoleOpen(false)}
          onSubmit={handleAssignRoleSubmit}
          availableRoles={availableRoles}
          loading={actionLoading}
        />
      )}

      {/* 3. Remove Role Impact Assessment Modal */}
      {isRemoveImpactOpen && (
        <RemoveRoleImpactModal
          isOpen={isRemoveImpactOpen}
          onClose={() => {
            setIsRemoveImpactOpen(false);
            setRoleToRemove(null);
          }}
          onConfirm={handleConfirmRoleRemoval}
          role={roleToRemove}
          user={user}
          loading={actionLoading}
        />
      )}

      {/* 4. Change Status Modal */}
      {isStatusModalOpen && (
        <ChangeStatusModal
          isOpen={isStatusModalOpen}
          user={user}
          onClose={() => setIsStatusModalOpen(false)}
          onSubmit={handleStatusChange}
        />
      )}

      {/* 5. Delete User Confirmation Modal */}
      {isDeleteModalOpen && (
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => {
            setIsDeleteModalOpen(false);
            setDeleteBlockerInfo(null);
          }}
          title={deleteBlockerInfo ? 'Cannot Delete User Account' : 'Confirm User Deletion'}
          footer={
            <div className="flex items-center justify-end gap-2.5 w-full">
              <Button
                variant="secondary"
                size="medium"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteBlockerInfo(null);
                }}
              >
                Cancel
              </Button>
              {deleteBlockerInfo ? (
                <Button
                  variant="primary"
                  size="medium"
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setDeleteBlockerInfo(null);
                    setIsStatusModalOpen(true);
                  }}
                >
                  Deactivate Account Instead
                </Button>
              ) : (
                <Button
                  variant="danger"
                  size="medium"
                  disabled={deleting}
                  loading={deleting}
                  onClick={handleConfirmDelete}
                >
                  Confirm Delete
                </Button>
              )}
            </div>
          }
        >
          {deleteBlockerInfo ? (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-start gap-3">
                <AlertTriangle size={20} className="shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Deletion is Blocked for Audit Compliance</p>
                  <p>
                    This user account has historical business records (appointments, sales, attendance, or audit logs) associated with it. Hard deletion would corrupt reporting and financial compliance.
                  </p>
                </div>
              </div>
              <p className="text-[var(--text-secondary)]">
                We strongly recommend deactivating the account instead, which immediately revokes access while preserving complete audit history.
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-xs text-[var(--text-secondary)]">
              <p>
                Are you sure you want to permanently delete the account for{' '}
                <strong className="text-[var(--text-primary)]">{user.displayName}</strong>?
              </p>
              <p className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 font-medium">
                This action will revoke all session tokens, remove active role assignments, and soft-delete the user record.
              </p>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

export default UserDetailsPage;
