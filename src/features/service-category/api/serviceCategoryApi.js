import { apiClient } from '../../../services/apiClient';

/**
 * Service Category API client methods
 */

export const fetchCategoryTree = async ({
  organizationId,
  branchId,
  includeInactive = true,
  status = 'all',
  search = '',
  page = 1,
  limit = 10,
} = {}) => {
  const query = new URLSearchParams();
  if (branchId) query.append('branchId', branchId);
  if (includeInactive) query.append('includeInactive', 'true');
  if (status && status !== 'all') query.append('status', status);
  if (search?.trim()) query.append('search', search.trim());
  if (organizationId) query.append('organizationId', organizationId);
  query.append('page', String(page));
  query.append('limit', String(limit));

  const endpoint = `/service-categories/tree?${query.toString()}`;
  const res = await apiClient.request(endpoint);
  const payload = res.data || res;

  if (Array.isArray(payload)) {
    return {
      items: payload,
      meta: {
        total: payload.length,
        page: 1,
        limit: payload.length || limit,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
  }

  return {
    items: Array.isArray(payload?.items) ? payload.items : [],
    meta: payload?.meta || {
      total: Array.isArray(payload?.items) ? payload.items.length : 0,
      page,
      limit,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: page > 1,
    },
  };
};

export const fetchCategoryById = async (id, { organizationId } = {}) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.request(`/service-categories/${id}${query}`);
  return res.data || res;
};

export const checkSlugAvailability = async ({
  slug,
  excludeId,
  organizationId,
}) => {
  const query = new URLSearchParams();
  query.append('slug', slug);
  if (excludeId) query.append('excludeId', excludeId);
  if (organizationId) query.append('organizationId', organizationId);

  const res = await apiClient.request(`/service-categories/check-slug?${query.toString()}`);
  return res.data || res;
};

export const createCategory = async (data, { organizationId } = {}) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.request(`/service-categories${query}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res.data || res;
};

export const updateCategory = async (id, data, { organizationId } = {}) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.request(`/service-categories/${id}${query}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return res.data || res;
};

export const updateCategoryStatus = async (id, status, { organizationId } = {}) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.request(`/service-categories/${id}/status${query}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return res.data || res;
};

export const deleteCategory = async (id, { organizationId } = {}) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.request(`/service-categories/${id}${query}`, {
    method: 'DELETE',
  });
  return res.data || res;
};

export const reorderCategories = async (items, { organizationId } = {}) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.request(`/service-categories/reorder${query}`, {
    method: 'PATCH',
    body: JSON.stringify({ items }),
  });
  return res.data || res;
};

export const fetchBranchSettings = async (categoryId, branchId, { organizationId } = {}) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.request(
    `/service-categories/${categoryId}/branches/${branchId}${query}`,
  );
  return res.data || res;
};

export const updateBranchSettings = async (
  categoryId,
  branchId,
  data,
  { organizationId } = {},
) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.request(
    `/service-categories/${categoryId}/branches/${branchId}${query}`,
    {
      method: 'PUT',
      body: JSON.stringify(data),
    },
  );
  return res;
};

export const uploadCategoryMedia = async (
  categoryId,
  payload,
  { organizationId } = {},
) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const isFormData = payload instanceof FormData;
  const res = await apiClient.request(`/service-categories/${categoryId}/media${query}`, {
    method: 'POST',
    body: isFormData ? payload : JSON.stringify(payload),
  });
  return res.data || res;
};

export const updateCategoryMedia = async (
  categoryId,
  mediaId,
  data,
  { organizationId } = {},
) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.request(
    `/service-categories/${categoryId}/media/${mediaId}${query}`,
    {
      method: 'PATCH',
      body: JSON.stringify(data),
    },
  );
  return res.data || res;
};

export const deleteCategoryMedia = async (
  categoryId,
  mediaId,
  { organizationId } = {},
) => {
  const query = organizationId ? `?organizationId=${organizationId}` : '';
  const res = await apiClient.request(
    `/service-categories/${categoryId}/media/${mediaId}${query}`,
    {
      method: 'DELETE',
    },
  );
  return res.data || res;
};
