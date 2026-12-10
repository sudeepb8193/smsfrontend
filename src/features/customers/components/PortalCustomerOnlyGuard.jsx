import { Outlet } from 'react-router-dom';
import UnauthorizedAccess from '../../../components/shared/UnauthorizedAccess';
import { useAuth } from '../../../hooks/useAuth';

export function PortalCustomerOnlyGuard() {
  const { user, role } = useAuth();
  const normRole = String(role || user?.roleSlug || '')
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

  if (normRole !== 'CUSTOMER') {
    return (
      <UnauthorizedAccess
        title="Customer Portal Only"
        message="This profile view is reserved for registered salon customer accounts."
        requiredRole="CUSTOMER"
        resourceName="My Customer Profile"
      />
    );
  }

  return <Outlet />;
}
