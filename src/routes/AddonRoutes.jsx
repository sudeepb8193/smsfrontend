import { Route } from 'react-router-dom';
import { RoleGuard } from './RoleGuard';
import { ExcludeSuperAdminAddonGuard } from '../features/addons/components/ExcludeSuperAdminAddonGuard';
import AddonListPage from '../features/addons/pages/AddonListPage';
import AddonDetailPage from '../features/addons/pages/AddonDetailPage';

const ADDON_ALLOWED_ROLES = [
  'OWNER',
  'BRANCH_MANAGER',
  'FRONT_DESK',
  'SERVICE_STAFF',
  'MARKETING_MANAGER',
];

// eslint-disable-next-line react-refresh/only-export-components
export const AddonRoutes = (
  <Route element={<ExcludeSuperAdminAddonGuard />}>
    <Route
      element={
        <RoleGuard
          requiredPermission="addons.view"
          resourceName="Add-on Management"
          allowedRoles={ADDON_ALLOWED_ROLES}
        />
      }
    >
      <Route path="/addons" element={<AddonListPage />} />
      <Route path="/addons/:id" element={<AddonDetailPage />} />
    </Route>
  </Route>
);

export default AddonRoutes;
