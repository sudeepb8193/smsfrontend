import apiClient from '../../../services/apiClient';

function toQueryString(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildOptions(method, body, orgId) {
  const opts = { method };
  if (orgId) {
    opts.headers = { 'x-organization-id': orgId };
  }
  if (body !== undefined) {
    opts.body = JSON.stringify(body);
  }
  return opts;
}

// ==================== Operational & Staff APIs ====================

export function getAppointmentsSummary(params = {}, orgId) {
  return apiClient.request(
    `/appointments/summary${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function listAppointments(params = {}, orgId) {
  return apiClient.request(
    `/appointments${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function listMyAppointments(params = {}, orgId) {
  return apiClient.request(
    `/appointments/my${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getAppointmentDetail(id, orgId) {
  return apiClient.request(
    `/appointments/${id}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getAppointmentHistory(id, orgId) {
  return apiClient.request(
    `/appointments/${id}/history`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getAppointmentPolicies(branchId, orgId) {
  return apiClient.request(
    `/appointments/policies${toQueryString({ branchId })}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function updateAppointmentPolicies(payload, orgId) {
  return apiClient.request(
    '/appointments/policies',
    buildOptions('PUT', payload, orgId),
  );
}

// ==================== Booking Context & Availability ====================

export function searchBookingCustomers(searchOrParams = '', orgId) {
  const params =
    typeof searchOrParams === 'string'
      ? { search: searchOrParams }
      : searchOrParams || {};
  return apiClient.request(
    `/appointments/booking-context/customers${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getBookingServices(params = {}, orgId) {
  return apiClient.request(
    `/appointments/booking-context/services${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getBookingStaff(params = {}, orgId) {
  return apiClient.request(
    `/appointments/booking-context/staff${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getBookingAddons(params = {}, orgId) {
  return apiClient.request(
    `/appointments/booking-context/addons${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getBookingResources(params = {}, orgId) {
  return apiClient.request(
    `/appointments/booking-context/resources${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function checkAvailableSlots(payload, orgId) {
  return apiClient.request(
    '/appointments/availability/slots',
    buildOptions('POST', payload, orgId),
  );
}

// ==================== Mutations ====================

export function createAppointment(payload, orgId) {
  return apiClient.request(
    '/appointments',
    buildOptions('POST', payload, orgId),
  );
}

export function updateAppointmentNotes(id, payload, orgId) {
  return apiClient.request(
    `/appointments/${id}`,
    buildOptions('PATCH', payload, orgId),
  );
}

export function addAppointmentServiceLine(id, payload, orgId) {
  return apiClient.request(
    `/appointments/${id}/services`,
    buildOptions('POST', payload, orgId),
  );
}

export function removeAppointmentServiceLine(id, lineItemId, orgId) {
  return apiClient.request(
    `/appointments/${id}/services/${lineItemId}`,
    buildOptions('DELETE', undefined, orgId),
  );
}

export function updateServiceLineStatus(id, lineItemId, payload, orgId) {
  return apiClient.request(
    `/appointments/${id}/services/${lineItemId}/status`,
    buildOptions('PATCH', payload, orgId),
  );
}

export function reassignAppointmentResource(id, bookingId, payload, orgId) {
  return apiClient.request(
    `/appointments/${id}/resources/${bookingId}/reassign`,
    buildOptions('PATCH', payload, orgId),
  );
}

export function checkInAppointment(id, payload = {}, orgId) {
  return apiClient.request(
    `/appointments/${id}/check-in`,
    buildOptions('POST', payload, orgId),
  );
}

export function transitionAppointmentStatus(id, payload, orgId) {
  return apiClient.request(
    `/appointments/${id}/status`,
    buildOptions('PATCH', payload, orgId),
  );
}

export function rescheduleAppointment(id, payload, orgId) {
  return apiClient.request(
    `/appointments/${id}/reschedule`,
    buildOptions('POST', payload, orgId),
  );
}

export function cancelAppointment(id, payload, orgId) {
  return apiClient.request(
    `/appointments/${id}/cancel`,
    buildOptions('POST', payload, orgId),
  );
}

export function markAppointmentNoShow(id, payload = {}, orgId) {
  return apiClient.request(
    `/appointments/${id}/no-show`,
    buildOptions('POST', payload, orgId),
  );
}

export function waiveAppointmentFee(id, payload, orgId) {
  return apiClient.request(
    `/appointments/${id}/waive-fee`,
    buildOptions('POST', payload, orgId),
  );
}

// ==================== Customer Portal APIs ====================

export function listPortalAppointments(params = {}, orgId) {
  return apiClient.request(
    `/portal/appointments${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getPortalAppointmentDetail(id, orgId) {
  return apiClient.request(
    `/portal/appointments/${id}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getPortalBranches(orgId) {
  return apiClient.request(
    '/portal/appointments/branches',
    buildOptions('GET', undefined, orgId),
  );
}

export function getPortalServices(params = {}, orgId) {
  return apiClient.request(
    `/portal/appointments/services${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getPortalStaff(params = {}, orgId) {
  return apiClient.request(
    `/portal/appointments/staff${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function getPortalAddons(params = {}, orgId) {
  return apiClient.request(
    `/portal/appointments/addons${toQueryString(params)}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function checkPortalAvailableSlots(payload, orgId) {
  return apiClient.request(
    '/portal/appointments/availability/slots',
    buildOptions('POST', payload, orgId),
  );
}

export function createPortalAppointment(payload, orgId) {
  return apiClient.request(
    '/portal/appointments',
    buildOptions('POST', payload, orgId),
  );
}

export function confirmPortalAppointment(id, orgId) {
  return apiClient.request(
    `/portal/appointments/${id}/confirm`,
    buildOptions('POST', {}, orgId),
  );
}

export function reschedulePortalAppointment(id, payload, orgId) {
  return apiClient.request(
    `/portal/appointments/${id}/reschedule`,
    buildOptions('POST', payload, orgId),
  );
}

export function cancelPortalAppointment(id, payload, orgId) {
  return apiClient.request(
    `/portal/appointments/${id}/cancel`,
    buildOptions('POST', payload, orgId),
  );
}

// ==================== Auxiliary Filter Lookups ====================

export function lookupBranches(orgId) {
  return apiClient.request(
    '/branches?limit=50&status=active',
    buildOptions('GET', undefined, orgId),
  );
}

export function lookupBranchStaff(branchId, orgId) {
  return apiClient.request(
    `/staff${toQueryString({ branchId, limit: 100, employmentStatus: 'active' })}`,
    buildOptions('GET', undefined, orgId),
  );
}

export function lookupOrgServices(orgId) {
  return apiClient.request(
    '/services?limit=100&status=active',
    buildOptions('GET', undefined, orgId),
  );
}
