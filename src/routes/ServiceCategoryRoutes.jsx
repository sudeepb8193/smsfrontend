import React from 'react';
import { Route } from 'react-router-dom';
import { RoleGuard } from './RoleGuard';
import { ServiceCategoryPage } from '../features/service-category/pages/ServiceCategoryPage';

export const ServiceCategoryRoutes = (
  <Route
    element={
      <RoleGuard
        requiredPermission="service_categories.view"
        resourceName="Service Category Management"
        allowedRoles={['OWNER', 'BRANCH_MANAGER', 'MARKETING_MANAGER']}
      />
    }
  >
    <Route path="/services/categories" element={<ServiceCategoryPage />} />
  </Route>
);

export default ServiceCategoryRoutes;
