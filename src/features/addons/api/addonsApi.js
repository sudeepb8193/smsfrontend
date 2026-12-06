import apiClient from '../../../services/apiClient';

function toQueryString(params = {}) {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      qs.set(key, String(val));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const addonsApi = {
  // ---------------------------------------------------------------------------
  // Task 13.1 — Add-on Definition & Catalog Lookups
  // ---------------------------------------------------------------------------
  async listAddons(params = {}) {
    return apiClient.get(`/addons${toQueryString(params)}`);
  },

  async checkSlug(slug, excludeId) {
    return apiClient.get(
      `/addons/check-slug${toQueryString({ slug, excludeId })}`,
    );
  },

  async searchCatalogProducts(search = '') {
    return apiClient.get(
      `/addons/products/search${toQueryString({ search })}`,
    );
  },

  async searchCompatibleServices(search = '') {
    return apiClient.get(
      `/addons/services/search${toQueryString({ search })}`,
    );
  },

  async getEligibleAddons(params = {}) {
    return apiClient.get(`/addons/eligible${toQueryString(params)}`);
  },

  async getAddonById(id) {
    return apiClient.get(`/addons/${id}`);
  },

  async createAddon(payload) {
    return apiClient.post('/addons', payload);
  },

  async updateAddon(id, payload) {
    return apiClient.put(`/addons/${id}`, payload);
  },

  async updateAddonStatus(id, status) {
    return apiClient.patch(`/addons/${id}/status`, { status });
  },

  async uploadAddonImage(id, file) {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post(`/addons/${id}/image`, formData);
  },

  async deleteAddon(id) {
    return apiClient.delete(`/addons/${id}`);
  },

  // ---------------------------------------------------------------------------
  // Task 13.2 — Compatible Service Mapping
  // ---------------------------------------------------------------------------
  async getServiceMappings(id) {
    return apiClient.get(`/addons/${id}/services`);
  },

  async addServiceMappings(id, mappings) {
    return apiClient.post(`/addons/${id}/services`, { mappings });
  },

  async updateServiceMappingRecommended(id, serviceId, isRecommended) {
    return apiClient.patch(`/addons/${id}/services/${serviceId}`, {
      isRecommended,
    });
  },

  async removeServiceMapping(id, serviceId) {
    return apiClient.delete(`/addons/${id}/services/${serviceId}`);
  },

  // ---------------------------------------------------------------------------
  // Task 13.3 — Branch Availability & Stock Synchronization
  // ---------------------------------------------------------------------------
  async getBranchAvailability(id) {
    return apiClient.get(`/addons/${id}/branch-availability`);
  },

  async updateBranchAvailability(id, payload) {
    return apiClient.put(`/addons/${id}/branch-availability`, payload);
  },

  async getStockStatus(id) {
    return apiClient.get(`/addons/${id}/stock-status`);
  },

  // ---------------------------------------------------------------------------
  // Task 13.4 — Independent Commission Configuration
  // ---------------------------------------------------------------------------
  async getCommission(id) {
    return apiClient.get(`/addons/${id}/commission`);
  },

  async updateCommission(id, payload) {
    return apiClient.put(`/addons/${id}/commission`, payload);
  },

  async evaluateCommission(id, payload = {}) {
    return apiClient.post(`/addons/${id}/commission/evaluate`, payload);
  },
};

export default addonsApi;
