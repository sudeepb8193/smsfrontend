import { Outlet } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import UnauthorizedAccess from '../../../components/shared/UnauthorizedAccess';

export function ExcludeSuperAdminAddonGuard() {
  const { user, role: contextRole } = useAuth();
  const userRole = contextRole || user?.role || user?.roleSlug || user?.roleName || '';
  const normUserRole = String(userRole).toUpperCase().replace(/[\s-]+/g, '_');

  if (normUserRole === 'SUPER_ADMIN') {
    return (
      <UnauthorizedAccess
        title="Tenant Operation Restricted"
        message="Platform Super Admin accounts cannot access or operate tenant salon add-ons."
        resourceName="Add-on Management"
      />
    );
  }

  return <Outlet />;
}

export default ExcludeSuperAdminAddonGuard;
