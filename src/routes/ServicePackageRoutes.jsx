import { Route } from 'react-router-dom';
import { RoleGuard } from './RoleGuard';
import { ExcludeSuperAdminPackageGuard } from '../features/service-packages/components/ExcludeSuperAdminPackageGuard';
import PackageListPage from '../features/service-packages/pages/PackageListPage';
import PackageCreateWizardPage from '../features/service-packages/pages/PackageCreateWizardPage';
import PackageDetailPage from '../features/service-packages/pages/PackageDetailPage';
import PackageEditPage from '../features/service-packages/pages/PackageEditPage';
import PackagePurchasesPage from '../features/service-packages/pages/PackagePurchasesPage';
import CustomerPackagePortalPage from '../features/service-packages/pages/CustomerPackagePortalPage';

const CATALOG_VIEW_ROLES = [
  'OWNER',
  'BRANCH_MANAGER',
  'FRONT_DESK',
  'ACCOUNTANT',
  'MARKETING_MANAGER',
];

const PURCHASE_HISTORY_ROLES = [
  'OWNER',
  'BRANCH_MANAGER',
  'FRONT_DESK',
  'ACCOUNTANT',
];

// eslint-disable-next-line react-refresh/only-export-components
export const ServicePackageRoutes = (
  <Route element={<ExcludeSuperAdminPackageGuard />}>
    <Route
      element={
        <RoleGuard
          allowedRoles={['OWNER']}
          requiredPermission="service_packages.create"
          resourceName="Create Service Package"
        />
      }
    >
      <Route path="/service-packages/new" element={<PackageCreateWizardPage />} />
    </Route>

    <Route
      element={
        <RoleGuard
          allowedRoles={PURCHASE_HISTORY_ROLES}
          requiredPermission="service_packages.purchase_history"
          resourceName="Customer Package Purchases"
        />
      }
    >
      <Route path="/service-packages/purchases" element={<PackagePurchasesPage />} />
      <Route path="/service-packages/expiring" element={<PackagePurchasesPage />} />
    </Route>

    <Route
      element={
        <RoleGuard
          allowedRoles={['OWNER']}
          requiredPermission="service_packages.edit"
          resourceName="Edit Service Package"
        />
      }
    >
      <Route path="/service-packages/:id/edit" element={<PackageEditPage />} />
    </Route>

    <Route
      element={
        <RoleGuard
          allowedRoles={CATALOG_VIEW_ROLES}
          requiredPermission="service_packages.view"
          resourceName="Service Package Management"
        />
      }
    >
      <Route path="/service-packages" element={<PackageListPage />} />
      <Route path="/service-packages/:id" element={<PackageDetailPage />} />
    </Route>

    <Route
      element={
        <RoleGuard
          allowedRoles={['CUSTOMER']}
          requiredPermission="service_packages.customer_view"
          resourceName="My Service Packages"
        />
      }
    >
      <Route path="/portal/packages" element={<CustomerPackagePortalPage />} />
    </Route>
  </Route>
);

export default ServicePackageRoutes;
