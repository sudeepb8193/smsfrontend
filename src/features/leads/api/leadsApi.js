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

function buildRequestOptions(method, body, orgId) {
  const opts = { method };
  if (orgId) {
    opts.headers = { 'x-organization-id': orgId };
  }
  if (body !== undefined) {
    opts.body = JSON.stringify(body);
  }
  return opts;
}

export function getLeadDashboard(params = {}, orgId) {
  return apiClient.request(
    `/leads/dashboard${toQueryString(params)}`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function listLeads(params = {}, orgId) {
  return apiClient.request(
    `/leads${toQueryString(params)}`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function getLeadsKanban(params = {}, orgId) {
  return apiClient.request(
    `/leads/kanban${toQueryString(params)}`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function listMyLeads(params = {}, orgId) {
  return apiClient.request(
    `/leads/my-leads${toQueryString(params)}`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function getDueFollowUps(params = {}, orgId) {
  return apiClient.request(
    `/leads/due-followups${toQueryString(params)}`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function matchLeadCustomers(params = {}, orgId) {
  return apiClient.request(
    `/leads/customer-match${toQueryString(params)}`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function getLeadDetail(id, orgId) {
  return apiClient.request(
    `/leads/${id}`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function createLead(payload, orgId) {
  return apiClient.request(
    '/leads',
    buildRequestOptions('POST', payload, orgId),
  );
}

export function updateLead(id, payload, orgId) {
  return apiClient.request(
    `/leads/${id}`,
    buildRequestOptions('PATCH', payload, orgId),
  );
}

export function deleteLead(id, orgId) {
  return apiClient.request(
    `/leads/${id}`,
    buildRequestOptions('DELETE', undefined, orgId),
  );
}

export function assignLead(id, payload, orgId) {
  return apiClient.request(
    `/leads/${id}/assign`,
    buildRequestOptions('POST', payload, orgId),
  );
}

export function previewAssignCrossBranch(staffId, branchIds = [], orgId) {
  return apiClient.request(
    `/leads/assign-preview${toQueryString({
      staffId,
      branchIds: branchIds.filter(Boolean).join(','),
    })}`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function bulkAssignLeads(payload, orgId) {
  return apiClient.request(
    '/leads/bulk-assign',
    buildRequestOptions('POST', payload, orgId),
  );
}

export function getLeadAssignments(id, orgId) {
  return apiClient.request(
    `/leads/${id}/assignments`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function getLeadFollowUps(id, orgId) {
  return apiClient.request(
    `/leads/${id}/followups`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function logLeadFollowUp(id, payload, orgId) {
  return apiClient.request(
    `/leads/${id}/followups`,
    buildRequestOptions('POST', payload, orgId),
  );
}

export function transitionLeadStatus(id, payload, orgId) {
  return apiClient.request(
    `/leads/${id}/status`,
    buildRequestOptions('PATCH', payload, orgId),
  );
}

export function getLeadConversionPreview(id, orgId) {
  return apiClient.request(
    `/leads/${id}/conversion-preview`,
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function convertLeadToCustomer(id, payload, orgId) {
  return apiClient.request(
    `/leads/${id}/convert`,
    buildRequestOptions('POST', payload, orgId),
  );
}

export function markLeadLost(id, payload, orgId) {
  return apiClient.request(
    `/leads/${id}/mark-lost`,
    buildRequestOptions('POST', payload, orgId),
  );
}

export function reopenLead(id, payload = {}, orgId) {
  return apiClient.request(
    `/leads/${id}/reopen`,
    buildRequestOptions('POST', payload, orgId),
  );
}

export function getLeadSettings(orgId) {
  return apiClient.request(
    '/leads/settings',
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function updateLeadSettings(payload, orgId) {
  return apiClient.request(
    '/leads/settings',
    buildRequestOptions('PUT', payload, orgId),
  );
}

export function lookupLeadBranches(orgId) {
  return apiClient.request(
    '/leads/lookup/branches',
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function lookupLeadServices(orgId) {
  return apiClient.request(
    '/leads/lookup/services',
    buildRequestOptions('GET', undefined, orgId),
  );
}

export function lookupLeadStaff(branchId, orgId) {
  return apiClient.request(
    `/leads/lookup/staff${toQueryString({ branchId })}`,
    buildRequestOptions('GET', undefined, orgId),
  );
}
