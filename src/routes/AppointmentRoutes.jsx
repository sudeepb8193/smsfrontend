import { Route } from 'react-router-dom';
import { RoleGuard } from './RoleGuard';
import { PortalCustomerOnlyGuard } from '../features/customers/components/PortalCustomerOnlyGuard';
import AppointmentsWorkspacePage from '../features/appointments/pages/AppointmentsWorkspacePage';
import MyAppointmentsPage from '../features/appointments/pages/MyAppointmentsPage';
import PortalAppointmentsPage from '../features/appointments/pages/PortalAppointmentsPage';

export const AppointmentRoutes = (
  <>
    <Route
      element={
        <RoleGuard
          allowedRoles={['SUPER_ADMIN', 'OWNER', 'BRANCH_MANAGER', 'FRONT_DESK']}
          requiredPermission="appointments.view"
          resourceName="Appointment Management"
        />
      }
    >
      <Route path="/appointments" element={<AppointmentsWorkspacePage />} />
    </Route>

    <Route
      element={
        <RoleGuard
          allowedRoles={['SERVICE_STAFF', 'OWNER', 'BRANCH_MANAGER', 'FRONT_DESK']}
          requiredPermission="appointments.view"
          resourceName="My Appointments"
        />
      }
    >
      <Route path="/appointments/my" element={<MyAppointmentsPage />} />
    </Route>

    <Route element={<PortalCustomerOnlyGuard />}>
      <Route
        element={
          <RoleGuard
            allowedRoles={['CUSTOMER']}
            requiredPermission="appointments.view"
            resourceName="My Appointments"
          />
        }
      >
        <Route path="/portal/appointments" element={<PortalAppointmentsPage />} />
      </Route>
    </Route>
  </>
);
