import React from 'react';
import { Route } from 'react-router-dom';
import { RoleGuard } from './RoleGuard';
import ServiceListPage from '../features/services/pages/ServiceListPage';
import ServiceCreatePage from '../features/services/pages/ServiceCreatePage';
import ServiceEditPage from '../features/services/pages/ServiceEditPage';
import ServiceDetailPage from '../features/services/pages/ServiceDetailPage';

export const ServiceRoutes = (
  <Route
    element={
      <RoleGuard
        requiredPermission="services.view"
        resourceName="Service Management"
        allowedRoles={['OWNER', 'BRANCH_MANAGER', 'FRONT_DESK', 'SERVICE_STAFF', 'MARKETING_MANAGER']}
      />
    }
  >
    <Route path="/services" element={<ServiceListPage />} />
    <Route path="/services/new" element={<ServiceCreatePage />} />
    <Route path="/services/:id/edit" element={<ServiceEditPage />} />
    <Route path="/services/:id" element={<ServiceDetailPage />} />
  </Route>
);

export default ServiceRoutes;
