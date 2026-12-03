import { apiClient } from '../../../services/apiClient';

/**
 * Service Management API Client
 * Uses centralized apiClient with automatic authentication, organization scoping,
 * token refreshing, and base URL resolution.
 */

// -----------------------------------------------------------------------------
// CORE SERVICES
// -----------------------------------------------------------------------------

export async function fetchServices(params = {}, organizationId) {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.categoryId) query.set('categoryId', params.categoryId);
  if (params.branchId) query.set('branchId', params.branchId);
  if (params.status) query.set('status', params.status);
  if (params.onlineBookingEnabled !== undefined && params.onlineBookingEnabled !== '') {
    query.set('onlineBookingEnabled', String(params.onlineBookingEnabled));
  }
  if (params.sortBy) query.set('sortBy', params.sortBy);
  if (params.sortOrder) query.set('sortOrder', params.sortOrder);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  if (organizationId) query.set('organizationId', organizationId);

  const queryString = query.toString();
  const endpoint = `/services${queryString ? `?${queryString}` : ''}`;
  const res = await apiClient.get(endpoint);
  return res?.data !== undefined ? res.data : res;
}

export async function checkSlugAvailability(slug, excludeId, organizationId) {
  const query = new URLSearchParams({ slug });
  if (excludeId) query.set('excludeId', excludeId);
  if (organizationId) query.set('organizationId', organizationId);

  const res = await apiClient.get(`/services/check-slug?${query.toString()}`);
  return res?.data !== undefined ? res.data : res;
}

export async function fetchServiceById(id, organizationId, branchId) {
  const query = new URLSearchParams();
  if (organizationId) query.set('organizationId', organizationId);
  if (branchId) query.set('branchId', branchId);
  const qStr = query.toString();
  const endpoint = `/services/${id}${qStr ? `?${qStr}` : ''}`;
  const res = await apiClient.get(endpoint);
  return res?.data !== undefined ? res.data : res;
}

export async function createService(dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.post(`/services${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

export async function updateService(id, dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.put(`/services/${id}${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

export async function quickEditPrice(id, price, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.patch(`/services/${id}/quick-price${query}`, {
    basePriceAmount: Number(price),
  });
  return res?.data !== undefined ? res.data : res;
}

export async function quickEditStatus(id, status, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.patch(`/services/${id}/quick-status${query}`, { status });
  return res?.data !== undefined ? res.data : res;
}

export async function deleteService(id, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.delete(`/services/${id}${query}`);
  return res?.data !== undefined ? res.data : res;
}

// -----------------------------------------------------------------------------
// PRICING & BRANCH OVERRIDES (TASK 11.2)
// -----------------------------------------------------------------------------

export async function fetchBranchPricing(serviceId, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.get(`/services/${serviceId}/pricing${query}`);
  return res?.data !== undefined ? res.data : res;
}

export async function createBranchPricing(serviceId, dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.post(`/services/${serviceId}/pricing${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

export async function updateBranchPricing(serviceId, overrideId, dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.put(`/services/${serviceId}/pricing/${overrideId}${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

export async function deleteBranchPricing(serviceId, overrideId, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.delete(`/services/${serviceId}/pricing/${overrideId}${query}`);
  return res?.data !== undefined ? res.data : res;
}

export async function resolvePrice(serviceId, branchId, date) {
  const query = new URLSearchParams({ serviceId, branchId });
  if (date) query.set('date', date);
  const res = await apiClient.get(`/services/resolve-price?${query.toString()}`);
  return res?.data !== undefined ? res.data : res;
}

export async function bulkAdjustPrices(dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.post(`/services/bulk-price-adjustment${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

// -----------------------------------------------------------------------------
// MEDIA (TASK 11.3)
// -----------------------------------------------------------------------------

export async function uploadServiceMedia(serviceId, file, dto = {}, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const formData = new FormData();
  if (file) formData.append('file', file);
  if (dto.mediaType) formData.append('mediaType', dto.mediaType);
  if (dto.altText) formData.append('altText', dto.altText);
  if (dto.mediaUrl) formData.append('mediaUrl', dto.mediaUrl);
  if (dto.displayOrder !== undefined) formData.append('displayOrder', String(dto.displayOrder));

  const res = await apiClient.post(`/services/${serviceId}/media${query}`, formData);
  return res?.data !== undefined ? res.data : res;
}

export async function updateServiceMedia(serviceId, mediaId, dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.patch(`/services/${serviceId}/media/${mediaId}${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

export async function deleteServiceMedia(serviceId, mediaId, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.delete(`/services/${serviceId}/media/${mediaId}${query}`);
  return res?.data !== undefined ? res.data : res;
}

export async function reorderGallery(serviceId, mediaIds, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.patch(`/services/${serviceId}/media/reorder${query}`, { mediaIds });
  return res?.data !== undefined ? res.data : res;
}

// -----------------------------------------------------------------------------
// BRANCH AVAILABILITY (TASK 11.4)
// -----------------------------------------------------------------------------

export async function fetchBranchAvailability(serviceId, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.get(`/services/${serviceId}/branch-availability${query}`);
  return res?.data !== undefined ? res.data : res;
}

export async function updateBranchAvailability(serviceId, dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.put(`/services/${serviceId}/branch-availability${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

// -----------------------------------------------------------------------------
// COMMISSION CONFIGURATION (TASK 11.5)
// -----------------------------------------------------------------------------

export async function fetchCommissionDefaults(serviceId, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.get(`/services/${serviceId}/commission${query}`);
  return res?.data !== undefined ? res.data : res;
}

export async function updateCommissionDefaults(serviceId, dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.put(`/services/${serviceId}/commission${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

// -----------------------------------------------------------------------------
// REQUIRED PRODUCTS / BOM (TASK 11.6)
// -----------------------------------------------------------------------------

export async function fetchRequiredProducts(serviceId, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.get(`/services/${serviceId}/required-products${query}`);
  return res?.data !== undefined ? res.data : res;
}

export async function addRequiredProduct(serviceId, dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.post(`/services/${serviceId}/required-products${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

export async function updateRequiredProduct(serviceId, mappingId, dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.put(`/services/${serviceId}/required-products/${mappingId}${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

export async function deleteRequiredProduct(serviceId, mappingId, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.delete(`/services/${serviceId}/required-products/${mappingId}${query}`);
  return res?.data !== undefined ? res.data : res;
}

// -----------------------------------------------------------------------------
// REQUIRED RESOURCES (TASK 11.7)
// -----------------------------------------------------------------------------

export async function fetchRequiredResources(serviceId, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.get(`/services/${serviceId}/required-resources${query}`);
  return res?.data !== undefined ? res.data : res;
}

export async function addRequiredResource(serviceId, dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.post(`/services/${serviceId}/required-resources${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

export async function updateRequiredResource(serviceId, mappingId, dto, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.put(`/services/${serviceId}/required-resources/${mappingId}${query}`, dto);
  return res?.data !== undefined ? res.data : res;
}

export async function deleteRequiredResource(serviceId, mappingId, organizationId) {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.delete(`/services/${serviceId}/required-resources/${mappingId}${query}`);
  return res?.data !== undefined ? res.data : res;
}
