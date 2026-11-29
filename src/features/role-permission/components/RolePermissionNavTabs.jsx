import React, { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import UnderlineTabs from '../../../components/shared/UnderlineTabs';
import { Shield, BookOpen, UserCheck } from 'lucide-react';

const ROLE_TABS = [
  { id: 'roles', label: 'Role Catalog & Scopes', path: '/super-admin/roles', icon: Shield },
  { id: 'permissions', label: 'Permission Catalog', path: '/super-admin/permissions', icon: BookOpen },
  { id: 'overrides', label: 'Staff Overrides', path: '/super-admin/staff-overrides', icon: UserCheck },
];

export const RolePermissionNavTabs = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const activeTab = useMemo(() => {
    if (location.pathname.startsWith('/super-admin/permissions')) return 'permissions';
    if (location.pathname.startsWith('/super-admin/staff-overrides')) return 'overrides';
    return 'roles';
  }, [location.pathname]);

  const handleTabChange = (tabId) => {
    const target = ROLE_TABS.find((t) => t.id === tabId);
    if (target?.path && location.pathname !== target.path) {
      navigate(target.path);
    }
  };

  return (
    <div className="sticky top-0 z-30 -mx-3.5 sm:-mx-4 lg:-mx-5 px-3.5 sm:px-4 lg:px-5 bg-[var(--mf-surface,var(--bg-surface))] border-b border-[var(--mf-border,var(--border-color))] shadow-2xs transition-colors">
      <UnderlineTabs
        tabs={ROLE_TABS}
        activeTab={activeTab}
        onChange={handleTabChange}
        showBorder={false}
      />
    </div>
  );
};

export default RolePermissionNavTabs;
