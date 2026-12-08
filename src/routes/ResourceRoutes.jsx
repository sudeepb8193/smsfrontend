import { Route } from 'react-router-dom';
import { RoleGuard } from './RoleGuard';
import ResourcesWorkspacePage from '../features/resources/pages/ResourcesWorkspacePage';
import ResourceDetailPage from '../features/resources/pages/ResourceDetailPage';

export const ResourceRoutes = (
  <>
    <Route
      element={
        <RoleGuard
          requiredPermission="resource.view"
          resourceName="Resource Management"
          allowedRoles={[
            'SUPER_ADMIN',
            'OWNER',
            'BRANCH_MANAGER',
            'FRONT_DESK',
            'SERVICE_STAFF',
          ]}
        />
      }
    >
      <Route path="/resources" element={<ResourcesWorkspacePage />} />
      <Route path="/resources/types" element={<ResourcesWorkspacePage />} />
      <Route path="/resources/instances" element={<ResourcesWorkspacePage />} />
      <Route path="/resources/availability" element={<ResourcesWorkspacePage />} />
      <Route path="/resources/:id" element={<ResourceDetailPage />} />
    </Route>

    <Route
      element={
        <RoleGuard
          requiredPermission="resource.view"
          resourceName="Resource Maintenance"
          allowedRoles={['SUPER_ADMIN', 'OWNER', 'BRANCH_MANAGER']}
        />
      }
    >
      <Route path="/resources/maintenance" element={<ResourcesWorkspacePage />} />
    </Route>
  </>
);

export default ResourceRoutes;
