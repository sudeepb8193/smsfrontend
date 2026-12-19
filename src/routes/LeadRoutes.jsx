import { Route } from 'react-router-dom';
import { RoleGuard } from './RoleGuard';
import LeadsWorkspacePage from '../features/leads/pages/LeadsWorkspacePage';
import LeadDetailsPage from '../features/leads/pages/LeadDetailsPage';

const LEAD_MANAGEMENT_ROLES = [
  'OWNER',
  'BRANCH_MANAGER',
  'FRONT_DESK',
  'MARKETING_MANAGER',
];

export const LeadRoutes = (
  <>
    <Route
      element={
        <RoleGuard
          allowedRoles={LEAD_MANAGEMENT_ROLES}
          requiredPermission="leads.view"
          resourceName="Lead Management"
        />
      }
    >
      <Route path="/leads" element={<LeadsWorkspacePage initialTab="dashboard" />} />
      <Route path="/leads/all" element={<LeadsWorkspacePage initialTab="all" />} />
      <Route path="/leads/my" element={<LeadsWorkspacePage initialTab="my" />} />
      <Route path="/leads/follow-ups" element={<LeadsWorkspacePage initialTab="follow-ups" />} />
      <Route path="/leads/:id" element={<LeadDetailsPage />} />
    </Route>
  </>
);
