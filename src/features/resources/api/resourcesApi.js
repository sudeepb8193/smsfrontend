import { apiClient } from '../../../services/apiClient';

function buildQuery(params = {}, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '' && val !== 'all') {
      query.set(key, String(val));
    }
  });
  if (organizationId) {
    query.set('organizationId', organizationId);
  }
  const str = query.toString();
  return str ? `?${str}` : '';
}

function unwrap(res) {
  return res;
}

// =============================================================================
// OVERVIEW & AVAILABILITY
// =============================================================================

export async function fetchResourceOverview({ branchId, organizationId } = {}) {
  const q = buildQuery({ branchId }, organizationId);
  return unwrap(await apiClient.get(`/resources/overview${q}`));
}

export async function fetchBranchResourcesAvailability(params = {}, organizationId) {
  const q = buildQuery(params, organizationId);
  return unwrap(await apiClient.get(`/resources/availability${q}`));
}

export async function fetchResourceAvailability(resourceId, params = {}, organizationId) {
  const q = buildQuery(params, organizationId);
  return unwrap(await apiClient.get(`/resources/${resourceId}/availability${q}`));
}

// =============================================================================
// TASK 14.1 — RESOURCE TYPES
// =============================================================================

export async function fetchResourceTypes(params = {}, organizationId) {
  const q = buildQuery(params, organizationId);
  return unwrap(await apiClient.get(`/resource-types${q}`));
}

export async function fetchResourceTypeById(id, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.get(`/resource-types/${id}${q}`));
}

export async function createResourceType(dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.post(`/resource-types${q}`, dto));
}

export async function updateResourceType(id, dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.put(`/resource-types/${id}${q}`, dto));
}

export async function updateResourceTypeStatus(id, status, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.patch(`/resource-types/${id}/status${q}`, { status }));
}

export async function deleteResourceType(id, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.delete(`/resource-types/${id}${q}`));
}

// =============================================================================
// TASK 14.2 — RESOURCE INSTANCES & BRANCH ASSIGNMENT
// =============================================================================

export async function fetchResources(params = {}, organizationId) {
  const q = buildQuery(params, organizationId);
  return unwrap(await apiClient.get(`/resources${q}`));
}

export async function fetchResourceById(id, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.get(`/resources/${id}${q}`));
}

export async function createResource(dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.post(`/resources${q}`, dto));
}

export async function bulkCreateResources(dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.post(`/resources/bulk${q}`, dto));
}

export async function updateResource(id, dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.put(`/resources/${id}${q}`, dto));
}

export async function updateResourceStatus(id, dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.patch(`/resources/${id}/status${q}`, dto));
}

export async function deleteResource(id, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.delete(`/resources/${id}${q}`));
}

// =============================================================================
// TASK 14.3 — RESOURCE BLOCKED TIME
// =============================================================================

export async function fetchResourceBlocks(params = {}, organizationId) {
  const q = buildQuery(params, organizationId);
  return unwrap(await apiClient.get(`/resource-blocks${q}`));
}

export async function checkResourceBlockConflicts(dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.post(`/resource-blocks/check-conflicts${q}`, dto));
}

export async function createResourceBlock(dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.post(`/resource-blocks${q}`, dto));
}

export async function bulkCreateResourceBlocks(dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.post(`/resource-blocks/bulk${q}`, dto));
}

export async function updateResourceBlock(id, dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.put(`/resource-blocks/${id}${q}`, dto));
}

export async function cancelResourceBlock(id, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.delete(`/resource-blocks/${id}${q}`));
}

// =============================================================================
// TASK 14.4 — RESOURCE MAINTENANCE
// =============================================================================

export async function fetchMaintenanceLogs(params = {}, organizationId) {
  const q = buildQuery(params, organizationId);
  return unwrap(await apiClient.get(`/resource-maintenance${q}`));
}

export async function fetchResourceMaintenanceHistory(resourceId, params = {}, organizationId) {
  const q = buildQuery(params, organizationId);
  return unwrap(await apiClient.get(`/resources/${resourceId}/maintenance${q}`));
}

export async function createMaintenanceLog(dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.post(`/resource-maintenance${q}`, dto));
}

export async function updateMaintenanceLog(id, dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.put(`/resource-maintenance/${id}${q}`, dto));
}

export async function updateMaintenanceStatus(id, dto, organizationId) {
  const q = buildQuery({}, organizationId);
  return unwrap(await apiClient.patch(`/resource-maintenance/${id}/status${q}`, dto));
}
