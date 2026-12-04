import apiClient from '../../../services/apiClient';

const extract = (res) => (res?.data !== undefined ? res.data : res);

export const servicePackagesApi = {
  // ---------------------------------------------------------------------------
  // Catalog CRUD & Media (Task 12.1)
  // ---------------------------------------------------------------------------
  async listPackages(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    const res = await apiClient.get('/service-packages', { params: cleanParams });
    return res;
  },

  async checkSlug(slug, excludeId) {
    const res = await apiClient.get('/service-packages/check-slug', {
      params: { slug, ...(excludeId ? { excludeId } : {}) },
    });
    return extract(res);
  },

  async getPackageDetail(id) {
    const res = await apiClient.get(`/service-packages/${id}`);
    return extract(res);
  },

  async createPackage(payload) {
    const res = await apiClient.post('/service-packages', payload);
    return extract(res);
  },

  async updatePackage(id, payload) {
    const res = await apiClient.patch(`/service-packages/${id}`, payload);
    return extract(res);
  },

  async updatePackageStatus(id, status) {
    const res = await apiClient.patch(`/service-packages/${id}/status`, { status });
    return extract(res);
  },

  async uploadPackageMedia(id, file) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post(`/service-packages/${id}/media`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return extract(res);
  },

  async deletePackage(id) {
    const res = await apiClient.delete(`/service-packages/${id}`);
    return extract(res);
  },

  // ---------------------------------------------------------------------------
  // Package Service Composition (Task 12.2)
  // ---------------------------------------------------------------------------
  async getComposition(id) {
    const res = await apiClient.get(`/service-packages/${id}/composition`);
    return extract(res);
  },

  async replaceComposition(id, items) {
    const res = await apiClient.put(`/service-packages/${id}/composition`, { items });
    return extract(res);
  },

  async addItem(id, item) {
    const res = await apiClient.post(`/service-packages/${id}/items`, item);
    return extract(res);
  },

  async updateItem(id, itemId, quantityIncluded) {
    const res = await apiClient.patch(`/service-packages/${id}/items/${itemId}`, {
      quantityIncluded,
    });
    return extract(res);
  },

  async removeItem(id, itemId) {
    const res = await apiClient.delete(`/service-packages/${id}/items/${itemId}`);
    return extract(res);
  },

  // ---------------------------------------------------------------------------
  // Branch Availability (Task 12.3)
  // ---------------------------------------------------------------------------
  async getBranchAvailability(id) {
    const res = await apiClient.get(`/service-packages/${id}/branch-availability`);
    return extract(res);
  },

  async updateBranchAvailability(id, payload) {
    const res = await apiClient.put(`/service-packages/${id}/branch-availability`, payload);
    return extract(res);
  },

  // ---------------------------------------------------------------------------
  // Purchases, Redemption, Reversal & Cancellation (Task 12.4)
  // ---------------------------------------------------------------------------
  async sellPackage(id, payload) {
    const res = await apiClient.post(`/service-packages/${id}/sell`, payload);
    return extract(res);
  },

  async listPurchases(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    const res = await apiClient.get('/service-packages/purchases', { params: cleanParams });
    return res;
  },

  async listCustomerPurchases(customerId, params = {}) {
    const res = await apiClient.get(`/service-packages/customers/${customerId}/purchases`, {
      params,
    });
    return res;
  },

  async getPurchaseDetail(purchaseId) {
    const res = await apiClient.get(`/service-packages/purchases/${purchaseId}`);
    return extract(res);
  },

  async getCancellationPreview(purchaseId) {
    const res = await apiClient.get(`/service-packages/purchases/${purchaseId}/cancellation-preview`);
    return extract(res);
  },

  async cancelPurchase(purchaseId, payload) {
    const res = await apiClient.post(`/service-packages/purchases/${purchaseId}/cancel`, payload);
    return extract(res);
  },

  async redeemPackage(purchaseId, payload) {
    const res = await apiClient.post(`/service-packages/purchases/${purchaseId}/redeem`, payload);
    return extract(res);
  },

  async reverseRedemption(purchaseId, usageLogId, reason) {
    const res = await apiClient.post(
      `/service-packages/purchases/${purchaseId}/usage-logs/${usageLogId}/reverse`,
      { reason },
    );
    return extract(res);
  },

  async getEligiblePackages(customerId, serviceId, branchId) {
    const res = await apiClient.get(
      `/service-packages/customers/${customerId}/eligible-packages`,
      {
        params: { serviceId, ...(branchId ? { branchId } : {}) },
      },
    );
    return extract(res);
  },

  // ---------------------------------------------------------------------------
  // Expiry Alerts, Analytics & Lookups (Task 12.5)
  // ---------------------------------------------------------------------------
  async getExpiringPurchases(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    const res = await apiClient.get('/service-packages/purchases/expiring', {
      params: cleanParams,
    });
    return res;
  },

  async reconcileExpiredPurchases() {
    const res = await apiClient.post('/service-packages/purchases/reconcile-expiry');
    return extract(res);
  },

  async getAnalyticsSummary(params = {}) {
    const res = await apiClient.get('/service-packages/analytics/summary', { params });
    return extract(res);
  },

  async lookupCustomers(search = '') {
    const res = await apiClient.get('/service-packages/lookup/customers', {
      params: search ? { search } : {},
    });
    return extract(res);
  },

  async lookupStaff(branchId) {
    const res = await apiClient.get('/service-packages/lookup/staff', {
      params: branchId ? { branchId } : {},
    });
    return extract(res);
  },

  async lookupServices(params = { status: 'active', limit: 100 }) {
    const res = await apiClient.get('/services', { params });
    return res?.items || extract(res)?.items || extract(res) || [];
  },

  async lookupBranches() {
    const res = await apiClient.get('/branches', { params: { status: 'active', limit: 100 } });
    return res?.items || res?.branches || extract(res)?.items || extract(res) || [];
  },

  // ---------------------------------------------------------------------------
  // Customer Portal Endpoints
  // ---------------------------------------------------------------------------
  async initiateCustomerLink(payload) {
    const res = await apiClient.post('/customer-portal/packages/link/initiate', payload);
    return extract(res);
  },

  async verifyCustomerLink(payload) {
    const res = await apiClient.post('/customer-portal/packages/link/verify', payload);
    return extract(res);
  },

  async getMyPackages(params = {}) {
    const res = await apiClient.get('/customer-portal/packages/my', { params });
    return res;
  },

  async getMyPurchaseDetail(purchaseId) {
    const res = await apiClient.get(`/customer-portal/packages/my/${purchaseId}`);
    return extract(res);
  },
};
