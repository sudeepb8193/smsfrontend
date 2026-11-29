import React, { useState, useRef, useEffect } from 'react';
import {
  Mail,
  Phone,
  Building2,
  Shield,
  MoreVertical,
  Eye,
  Edit,
  RotateCcw,
  UserCheck,
  Trash2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Crown,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import Badge from '../../../components/shared/Badge';
import { usePermission } from '../../../hooks/usePermission';

function getInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function UserCard({
  user,
  onClick,
  onOpenEditUser,
  onOpenAddRole,
  onResendInvite,
  onOpenStatusModal,
  onOpenDeleteModal,
  resendingId,
}) {
  const { canEdit, canDelete, isSuperAdmin } = usePermission();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const canEditUser = isSuperAdmin || canEdit('users');
  const canDeleteUser = isSuperAdmin || canDelete('users');

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const primaryRole = user.primaryRole || (user.activeRoles && user.activeRoles.find((r) => r.isPrimary)?.role) || (user.activeRoles?.[0]?.role);
  const activeRoles = user.activeRoles || [];
  const otherRolesCount = activeRoles.length > 1 ? activeRoles.length - 1 : 0;
  const isExpired = user.isInviteExpired;

  const statusVariant =
    user.status === 'active'
      ? 'success'
      : user.status === 'pending_invite'
      ? isExpired ? 'danger' : 'warning'
      : user.status === 'suspended'
      ? 'danger'
      : 'neutral';

  const statusLabel =
    user.status === 'pending_invite'
      ? isExpired ? 'Expired Invite' : 'Pending Invite'
      : user.status ? user.status.replace(/_/g, ' ') : 'Active';

  const lastLoginText = user.lastLoginAt
    ? new Date(user.lastLoginAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })
    : user.createdAt
    ? `Joined ${new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
    : 'Never active';

  const menuItems = [
    {
      label: 'View Details',
      icon: Eye,
      onClick: () => {
        setMenuOpen(false);
        onClick?.(user);
      },
    },
    ...(canEditUser
      ? [
          {
            label: 'Edit User Info',
            icon: Edit,
            onClick: () => {
              setMenuOpen(false);
              onOpenEditUser?.(user);
            },
          },
          {
            label: 'Assign Roles',
            icon: Shield,
            onClick: () => {
              setMenuOpen(false);
              onOpenAddRole?.(user);
            },
          },
        ]
      : []),
    ...(user.status === 'pending_invite'
      ? [
          {
            label: 'Resend Invitation',
            icon: RotateCcw,
            onClick: (e) => {
              setMenuOpen(false);
              onResendInvite?.(user.id, e);
            },
            disabled: resendingId === user.id,
          },
        ]
      : []),
    ...(canEditUser && user.status !== 'pending_invite'
      ? [
          {
            label: 'Change Status',
            icon: UserCheck,
            onClick: () => {
              setMenuOpen(false);
              onOpenStatusModal?.(user);
            },
          },
        ]
      : []),
    ...(canDeleteUser
      ? [
          {
            label: 'Delete User',
            icon: Trash2,
            danger: true,
            onClick: () => {
              setMenuOpen(false);
              onOpenDeleteModal?.(user);
            },
          },
        ]
      : []),
  ];

  return (
    <div
      onClick={() => onClick?.(user)}
      className="bg-[var(--bg-card)] rounded-3xl border border-[var(--border-color)] hover:border-primary-500/50 transition-all duration-300 shadow-xs hover:shadow-lg flex flex-col justify-between p-5 relative group cursor-pointer h-full select-none"
    >
      <div>
        {/* Top Header Row: Status Badge & 3-dots Menu */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <Badge variant={statusVariant} size="small" className="capitalize text-[11px] font-bold">
            {user.status === 'active' ? (
              <CheckCircle2 size={12} className="mr-1" />
            ) : user.status === 'pending_invite' ? (
              <Clock size={12} className="mr-1" />
            ) : (
              <AlertCircle size={12} className="mr-1" />
            )}
            {statusLabel}
          </Badge>

          {/* 3-dots Menu */}
          {menuItems.length > 0 && (
            <div className="relative shrink-0" ref={menuRef}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((prev) => !prev);
                }}
                className="w-8 h-8 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                aria-label={`Actions for ${user.displayName}`}
              >
                <MoreVertical size={16} />
              </button>

              {menuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-full mt-1.5 w-48 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 text-left"
                >
                  {menuItems.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={item.disabled}
                        onClick={(e) => {
                          e.stopPropagation();
                          item.onClick(e);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-left transition-colors cursor-pointer ${
                          item.danger
                            ? 'text-danger-500 hover:bg-danger-500/10'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-input)]'
                        } ${item.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {Icon && (
                          <Icon
                            size={14}
                            className={item.danger ? 'text-danger-500' : 'text-primary-500'}
                          />
                        )}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile Avatar & Display Name */}
        <div className="flex items-center space-x-3.5 mb-4">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-primary-500/20 to-primary-600/30 border border-primary-500/30 text-primary-500 font-extrabold text-base flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform duration-200">
            {getInitials(user.displayName)}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-extrabold text-base text-[var(--text-primary)] group-hover:text-primary-500 transition-colors line-clamp-1 tracking-tight">
              {user.displayName || 'Unnamed User'}
            </h3>
            {user.username && user.username !== user.email && (
              <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                @{user.username}
              </p>
            )}
          </div>
        </div>

        {/* Contact Info */}
        <div className="space-y-1.5 mb-4">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Mail size={13} className="text-[var(--text-muted)] shrink-0" />
            <span className="truncate font-mono text-[11.5px]">{user.email || 'No email registered'}</span>
          </div>
          {user.phoneNumber && (
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Phone size={13} className="text-[var(--text-muted)] shrink-0" />
              <span className="truncate font-mono text-[11.5px]">
                {user.phoneCountryCode ? `${user.phoneCountryCode} ` : ''}
                {user.phoneNumber}
              </span>
            </div>
          )}
        </div>

        {/* Roles Chips */}
        <div className="mb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {primaryRole ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-primary-500/15 text-primary-600 dark:text-primary-400 border border-primary-500/25">
                <Crown size={11} className="text-amber-500 shrink-0" />
                <span className="truncate max-w-[130px]">{primaryRole.name || primaryRole.displayName || 'Primary Role'}</span>
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-[var(--text-muted)] italic">
                No primary role
              </span>
            )}

            {otherRolesCount > 0 && (
              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-color)]">
                +{otherRolesCount} more
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Footer Row: Branch, Last Active, Click Callout */}
      <div className="pt-3.5 border-t border-[var(--border-color)] flex items-center justify-between text-xs text-[var(--text-muted)] mt-auto">
        <div className="flex items-center gap-1.5 truncate max-w-[60%]">
          <Building2 size={13} className="shrink-0 text-primary-500/70" />
          <span className="truncate font-medium">{user.homeBranch?.name || 'All Branches'}</span>
        </div>

        <div className="flex items-center gap-1 text-[11px] font-semibold text-primary-500 group-hover:translate-x-0.5 transition-transform shrink-0">
          <span>View Details</span>
          <ArrowRight size={13} />
        </div>
      </div>
    </div>
  );
}

export default UserCard;
