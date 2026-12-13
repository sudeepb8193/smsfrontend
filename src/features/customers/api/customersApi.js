import apiClient from '../../../services/apiClient';

function buildOrgHeaders(orgId) {
  return orgId ? { 'x-organization-id': orgId } : undefined;
}

function cleanParams(params = {}) {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      out[k] = v;
    }
  });
  return out;
}

// ==================== Staff Customer Directory & CRUD ====================

export function listCustomers(params = {}, orgId) {
  return apiClient.get('/customers', {
    params: cleanParams(params),
    headers: buildOrgHeaders(orgId),
  });
}

export function duplicateCheckCustomers(params = {}, orgId) {
  return apiClient.get('/customers/duplicate-check', {
    params: cleanParams(params),
    headers: buildOrgHeaders(orgId),
  });
}

export function suggestCustomerTags(q = '', limit = 20, orgId) {
  return apiClient.get('/customers/tags/suggestions', {
    params: cleanParams({ q, limit }),
    headers: buildOrgHeaders(orgId),
  });
}

export function exportCustomersCsv(params = {}, orgId) {
  return apiClient.get('/customers/export', {
    params: cleanParams(params),
    headers: buildOrgHeaders(orgId),
    responseType: 'blob',
  });
}

export function getCustomer(id, orgId) {
  return apiClient.get(`/customers/${id}`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function createCustomer(payload, orgId) {
  return apiClient.post('/customers', payload, {
    headers: buildOrgHeaders(orgId),
  });
}

export function quickAddCustomer(payload, orgId) {
  return apiClient.post('/customers/quick-add', payload, {
    headers: buildOrgHeaders(orgId),
  });
}

export function updateCustomer(id, payload, orgId) {
  return apiClient.patch(`/customers/${id}`, payload, {
    headers: buildOrgHeaders(orgId),
  });
}

export function updateCustomerStatus(id, payload, orgId) {
  return apiClient.patch(`/customers/${id}/status`, payload, {
    headers: buildOrgHeaders(orgId),
  });
}

export function deleteCustomer(id, orgId) {
  return apiClient.delete(`/customers/${id}`, {
    headers: buildOrgHeaders(orgId),
  });
}

// ==================== Verification ====================

export function sendCustomerEmailVerification(id, orgId) {
  return apiClient.post(`/customers/${id}/verify-email/send`, {}, {
    headers: buildOrgHeaders(orgId),
  });
}

export function confirmCustomerEmailVerification(token, orgId) {
  return apiClient.post('/customers/verify-email/confirm', { token }, {
    headers: buildOrgHeaders(orgId),
  });
}

export function sendCustomerPhoneVerification(id, orgId) {
  return apiClient.post(`/customers/${id}/verify-phone/send`, {}, {
    headers: buildOrgHeaders(orgId),
  });
}

export function confirmCustomerPhoneVerification(id, otp, orgId) {
  return apiClient.post(`/customers/${id}/verify-phone/confirm`, { otp }, {
    headers: buildOrgHeaders(orgId),
  });
}

// ==================== Addresses ====================

export function listCustomerAddresses(customerId, orgId) {
  return apiClient.get(`/customers/${customerId}/addresses`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function createCustomerAddress(customerId, payload, orgId) {
  return apiClient.post(`/customers/${customerId}/addresses`, payload, {
    headers: buildOrgHeaders(orgId),
  });
}

export function updateCustomerAddress(customerId, addressId, payload, orgId) {
  return apiClient.patch(`/customers/${customerId}/addresses/${addressId}`, payload, {
    headers: buildOrgHeaders(orgId),
  });
}

export function deleteCustomerAddress(customerId, addressId, orgId) {
  return apiClient.delete(`/customers/${customerId}/addresses/${addressId}`, {
    headers: buildOrgHeaders(orgId),
  });
}

// ==================== Preferences & Safety ====================

export function getCustomerPreferences(customerId, orgId) {
  return apiClient.get(`/customers/${customerId}/preferences`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function upsertCustomerPreferences(customerId, payload, orgId) {
  return apiClient.put(`/customers/${customerId}/preferences`, payload, {
    headers: buildOrgHeaders(orgId),
  });
}

// ==================== Append-only Notes ====================

export function listCustomerNotes(customerId, orgId) {
  return apiClient.get(`/customers/${customerId}/notes`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function createCustomerNote(customerId, payload, orgId) {
  return apiClient.post(`/customers/${customerId}/notes`, payload, {
    headers: buildOrgHeaders(orgId),
  });
}

// ==================== Tags ====================

export function addCustomerTag(customerId, payload, orgId) {
  return apiClient.post(`/customers/${customerId}/tags`, payload, {
    headers: buildOrgHeaders(orgId),
  });
}

export function removeCustomerTag(customerId, tagId, orgId) {
  return apiClient.delete(`/customers/${customerId}/tags/${tagId}`, {
    headers: buildOrgHeaders(orgId),
  });
}

// ==================== Merge ====================

export function previewCustomerMerge(survivingId, mergedId, orgId) {
  return apiClient.get(`/customers/${survivingId}/merge-preview/${mergedId}`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function executeCustomerMerge(payload, orgId) {
  return apiClient.post('/customers/merge', payload, {
    headers: buildOrgHeaders(orgId),
  });
}

// ==================== Helpers & Autocomplete ====================

export function lookupBranches(orgId) {
  return apiClient.get('/branches', {
    params: cleanParams({ limit: 100, organizationId: orgId }),
    headers: buildOrgHeaders(orgId),
  });
}

export function lookupStaff(branchId, orgId) {
  return apiClient.get('/service-packages/lookup/staff', {
    params: cleanParams({ branchId }),
    headers: buildOrgHeaders(orgId),
  });
}

export function fetchAddressSuggestions(input, country, sessionToken) {
  return apiClient.get('/address-autocomplete/suggestions', {
    params: cleanParams({ input, country, sessionToken }),
  });
}

export function fetchAddressDetails(placeId, sessionToken) {
  return apiClient.get('/address-autocomplete/details', {
    params: cleanParams({ placeId, sessionToken }),
  });
}

// ==================== Customer Portal Own Profile ====================

export function getPortalProfile() {
  return apiClient.get('/customer-portal/profile');
}

export function updatePortalProfile(payload) {
  return apiClient.patch('/customer-portal/profile', payload);
}

export function uploadPortalPhoto(file) {
  const form = new FormData();
  form.append('file', file);
  return apiClient.post('/customer-portal/profile/photo', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

export function createPortalAddress(payload) {
  return apiClient.post('/customer-portal/profile/addresses', payload);
}

export function updatePortalAddress(addressId, payload) {
  return apiClient.patch(`/customer-portal/profile/addresses/${addressId}`, payload);
}

export function deletePortalAddress(addressId) {
  return apiClient.delete(`/customer-portal/profile/addresses/${addressId}`);
}

export function lookupServices(orgId) {
  return apiClient.get('/services', {
    params: cleanParams({ status: 'active', limit: 100 }),
    headers: buildOrgHeaders(orgId),
  });
}

// ==================== Module 16 Customer CRM ====================

export function getCustomerTimeline(customerId, params = {}, orgId) {
  return apiClient.get(`/customers/${customerId}/timeline`, {
    params: cleanParams(params),
    headers: buildOrgHeaders(orgId),
  });
}

export function getCustomerTimelineEventDetails(customerId, eventId, orgId) {
  return apiClient.get(`/customers/${customerId}/timeline/${eventId}/details`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function getCustomerFavorites(customerId, orgId) {
  return apiClient.get(`/customers/${customerId}/favorites`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function addCustomerFavorite(customerId, payload, orgId) {
  return apiClient.post(`/customers/${customerId}/favorites`, payload, {
    headers: buildOrgHeaders(orgId),
  });
}

export function confirmCustomerFavoriteSuggestion(customerId, favoriteId, orgId) {
  return apiClient.post(`/customers/${customerId}/favorites/${favoriteId}/confirm`, {}, {
    headers: buildOrgHeaders(orgId),
  });
}

export function dismissCustomerFavoriteSuggestion(customerId, favoriteId, orgId) {
  return apiClient.post(`/customers/${customerId}/favorites/${favoriteId}/dismiss`, {}, {
    headers: buildOrgHeaders(orgId),
  });
}

export function removeCustomerFavorite(customerId, favoriteId, orgId) {
  return apiClient.delete(`/customers/${customerId}/favorites/${favoriteId}`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function getCustomerMetrics(customerId, orgId) {
  return apiClient.get(`/customers/${customerId}/metrics`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function recalculateCustomerMetrics(customerId, orgId) {
  return apiClient.post(`/customers/${customerId}/metrics/recalculate`, {}, {
    headers: buildOrgHeaders(orgId),
  });
}

export function listCrmSegments(params = {}, orgId) {
  return apiClient.get('/crm/segments', {
    params: cleanParams(params),
    headers: buildOrgHeaders(orgId),
  });
}

export function getCrmSegment(segmentId, orgId) {
  return apiClient.get(`/crm/segments/${segmentId}`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function createCrmSegment(payload, orgId) {
  return apiClient.post('/crm/segments', payload, {
    headers: buildOrgHeaders(orgId),
  });
}

export function updateCrmSegment(segmentId, payload, orgId) {
  return apiClient.patch(`/crm/segments/${segmentId}`, payload, {
    headers: buildOrgHeaders(orgId),
  });
}

export function recalculateCrmSegment(segmentId, orgId) {
  return apiClient.post(`/crm/segments/${segmentId}/recalculate`, {}, {
    headers: buildOrgHeaders(orgId),
  });
}

export function deleteCrmSegment(segmentId, orgId) {
  return apiClient.delete(`/crm/segments/${segmentId}`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function listCrmSegmentMembers(segmentId, params = {}, orgId) {
  return apiClient.get(`/crm/segments/${segmentId}/members`, {
    params: cleanParams(params),
    headers: buildOrgHeaders(orgId),
  });
}

export function addCrmSegmentMembers(segmentId, customerIds, orgId) {
  return apiClient.post(`/crm/segments/${segmentId}/members`, { customerIds }, {
    headers: buildOrgHeaders(orgId),
  });
}

export function removeCrmSegmentMember(segmentId, customerId, orgId) {
  return apiClient.delete(`/crm/segments/${segmentId}/members/${customerId}`, {
    headers: buildOrgHeaders(orgId),
  });
}

export function listQuarantinedRefunds(params = {}, orgId) {
  return apiClient.get('/crm/quarantine/refunds', {
    params: cleanParams(params),
    headers: buildOrgHeaders(orgId),
  });
}

export function resolveQuarantinedRefund(quarantineId, payload, orgId) {
  return apiClient.post(`/crm/quarantine/refunds/${quarantineId}/resolve`, payload, {
    headers: buildOrgHeaders(orgId),
  });
}

// Customer Portal CRM
export function getPortalCrmTimeline(params = {}) {
  return apiClient.get('/customer-portal/crm/timeline', {
    params: cleanParams(params),
  });
}

export function getPortalCrmTimelineDetail(eventId) {
  return apiClient.get(`/customer-portal/crm/timeline/${eventId}/details`);
}

export function getPortalCrmFavorites() {
  return apiClient.get('/customer-portal/crm/favorites');
}

export function getPortalFavoriteTargets() {
  return apiClient.get('/customer-portal/crm/favorites/targets');
}

export function addPortalCrmFavorite(payload) {
  return apiClient.post('/customer-portal/crm/favorites', payload);
}

export function confirmPortalCrmSuggestion(favoriteId) {
  return apiClient.post(`/customer-portal/crm/favorites/${favoriteId}/confirm`, {});
}

export function dismissPortalCrmSuggestion(favoriteId) {
  return apiClient.post(`/customer-portal/crm/favorites/${favoriteId}/dismiss`, {});
}

export function removePortalCrmFavorite(favoriteId) {
  return apiClient.delete(`/customer-portal/crm/favorites/${favoriteId}`);
}

export function getPortalCrmSummary() {
  return apiClient.get('/customer-portal/crm/summary');
}
