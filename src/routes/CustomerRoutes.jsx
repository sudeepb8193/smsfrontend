import { Route } from 'react-router-dom';
import { RoleGuard } from './RoleGuard';
import { PortalCustomerOnlyGuard } from '../features/customers/components/PortalCustomerOnlyGuard';
import CustomerListPage from '../features/customers/pages/CustomerListPage';
import CustomerCreatePage from '../features/customers/pages/CustomerCreatePage';
import CustomerDetailsPage from '../features/customers/pages/CustomerDetailsPage';
import CustomerMergePage from '../features/customers/pages/CustomerMergePage';
import CustomerPortalProfilePage from '../features/customers/pages/CustomerPortalProfilePage';
import CustomerSegmentsPage from '../features/customers/pages/CustomerSegmentsPage';
import SegmentDetailPage from '../features/customers/pages/SegmentDetailPage';

const STAFF_CUSTOMER_VIEW_ROLES = [
  'OWNER',
  'BRANCH_MANAGER',
  'FRONT_DESK',
  'SERVICE_STAFF',
  'ACCOUNTANT',
  'MARKETING_MANAGER',
];

const STAFF_CUSTOMER_CREATE_ROLES = ['OWNER', 'BRANCH_MANAGER', 'FRONT_DESK'];
const STAFF_CUSTOMER_MERGE_ROLES = ['OWNER', 'BRANCH_MANAGER'];
const STAFF_SEGMENT_VIEW_ROLES = ['OWNER', 'BRANCH_MANAGER', 'MARKETING_MANAGER'];

export const CustomerRoutes = (
  <>
    <Route
      element={
        <RoleGuard
          allowedRoles={STAFF_CUSTOMER_CREATE_ROLES}
          requiredPermission="customers.create"
          resourceName="Create Customer"
        />
      }
    >
      <Route path="/customers/new" element={<CustomerCreatePage />} />
    </Route>

    <Route
      element={
        <RoleGuard
          allowedRoles={STAFF_CUSTOMER_MERGE_ROLES}
          requiredPermission="customers.merge"
          resourceName="Merge Duplicate Customers"
        />
      }
    >
      <Route path="/customers/merge" element={<CustomerMergePage />} />
    </Route>

    <Route
      element={
        <RoleGuard
          allowedRoles={STAFF_SEGMENT_VIEW_ROLES}
          requiredPermission="customer_crm.segments_view"
          resourceName="Customer Segments"
        />
      }
    >
      <Route path="/customers/segments" element={<CustomerSegmentsPage />} />
      <Route path="/customers/segments/:segmentId" element={<SegmentDetailPage />} />
    </Route>

    <Route
      element={
        <RoleGuard
          allowedRoles={STAFF_CUSTOMER_VIEW_ROLES}
          requiredPermission="customers.view"
          resourceName="Customer Management"
        />
      }
    >
      <Route path="/customers" element={<CustomerListPage />} />
      <Route path="/customers/:id" element={<CustomerDetailsPage />} />
    </Route>

    <Route element={<PortalCustomerOnlyGuard />}>
      <Route
        element={
          <RoleGuard
            allowedRoles={['CUSTOMER']}
            requiredPermission="customers.customer_view"
            resourceName="My Customer Profile"
          />
        }
      >
        <Route path="/portal/profile" element={<CustomerPortalProfilePage />} />
      </Route>
    </Route>
  </>
);
