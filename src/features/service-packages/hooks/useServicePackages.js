import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '../../../components/shared/Toast';
import { servicePackagesApi } from '../api/servicePackagesApi';

export const PACKAGE_KEYS = {
  all: ['servicePackages'],
  list: (params) => ['servicePackages', 'list', params],
  detail: (id) => ['servicePackages', 'detail', id],
  composition: (id) => ['servicePackages', 'composition', id],
  branchAvailability: (id) => ['servicePackages', 'branchAvailability', id],
  purchases: (params) => ['servicePackages', 'purchases', params],
  purchaseDetail: (purchaseId) => ['servicePackages', 'purchaseDetail', purchaseId],
  customerPurchases: (customerId, params) => ['servicePackages', 'customerPurchases', customerId, params],
  expiring: (params) => ['servicePackages', 'expiring', params],
  analytics: (params) => ['servicePackages', 'analytics', params],
  portalMy: (params) => ['customerPortalPackages', 'my', params],
  portalDetail: (purchaseId) => ['customerPortalPackages', 'detail', purchaseId],
};

const getErrorMessage = (error, fallback = 'Operation failed') =>
  error?.response?.data?.error?.message ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

export function useServicePackages(params, options = {}) {
  return useQuery({
    queryKey: PACKAGE_KEYS.list(params),
    queryFn: () => servicePackagesApi.listPackages(params),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useServicePackageDetail(id, options = {}) {
  return useQuery({
    queryKey: PACKAGE_KEYS.detail(id),
    queryFn: () => servicePackagesApi.getPackageDetail(id),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function usePackagePurchases(params, options = {}) {
  return useQuery({
    queryKey: PACKAGE_KEYS.purchases(params),
    queryFn: () => servicePackagesApi.listPurchases(params),
    staleTime: 15 * 1000,
    ...options,
  });
}

export function usePackagePurchaseDetail(purchaseId, options = {}) {
  return useQuery({
    queryKey: PACKAGE_KEYS.purchaseDetail(purchaseId),
    queryFn: () => servicePackagesApi.getPurchaseDetail(purchaseId),
    enabled: Boolean(purchaseId),
    staleTime: 10 * 1000,
    ...options,
  });
}

export function useCustomerPackagePurchases(customerId, params = {}, options = {}) {
  return useQuery({
    queryKey: PACKAGE_KEYS.customerPurchases(customerId, params),
    queryFn: () => servicePackagesApi.listCustomerPurchases(customerId, params),
    enabled: Boolean(customerId),
    staleTime: 15 * 1000,
    ...options,
  });
}

export function useExpiringPackages(params = {}, options = {}) {
  return useQuery({
    queryKey: PACKAGE_KEYS.expiring(params),
    queryFn: () => servicePackagesApi.getExpiringPurchases(params),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function usePackageAnalytics(params = {}, options = {}) {
  return useQuery({
    queryKey: PACKAGE_KEYS.analytics(params),
    queryFn: () => servicePackagesApi.getAnalyticsSummary(params),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useMyPortalPackages(params = {}, options = {}) {
  return useQuery({
    queryKey: PACKAGE_KEYS.portalMy(params),
    queryFn: () => servicePackagesApi.getMyPackages(params),
    staleTime: 15 * 1000,
    ...options,
  });
}

export function useMyPortalPurchaseDetail(purchaseId, options = {}) {
  return useQuery({
    queryKey: PACKAGE_KEYS.portalDetail(purchaseId),
    queryFn: () => servicePackagesApi.getMyPurchaseDetail(purchaseId),
    enabled: Boolean(purchaseId),
    staleTime: 10 * 1000,
    ...options,
  });
}

export function useCreateServicePackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => servicePackagesApi.createPackage(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      toast.success(
        res?.warning
          ? `Package created (${res.warning})`
          : 'Service package created successfully',
      );
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to create service package')),
  });
}

export function useUpdateServicePackage(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => servicePackagesApi.updatePackage(id, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      if (res?.warning) {
        toast.info(res.warning);
      } else {
        toast.success('Service package updated');
      }
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update service package')),
  });
}

export function useUpdatePackageStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => servicePackagesApi.updatePackageStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      toast.success('Package status updated');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update package status')),
  });
}

export function useDeleteServicePackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => servicePackagesApi.deletePackage(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      toast.success('Service package deleted');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Cannot delete service package')),
  });
}

export function useReplaceComposition(packageId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items) => servicePackagesApi.replaceComposition(packageId, items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.detail(packageId) });
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      toast.success('Package service composition updated (applies to future sales)');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update composition')),
  });
}

export function useUpdatePackageBranchAvailability(packageId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => servicePackagesApi.updateBranchAvailability(packageId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.detail(packageId) });
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      toast.success('Branch availability updated');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update branch availability')),
  });
}

export function useSellPackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ packageId, payload }) => servicePackagesApi.sellPackage(packageId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      toast.success(
        res?.idempotentReplay
          ? 'Existing package sale confirmed'
          : 'Package sold & customer balance activated',
      );
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to sell package')),
  });
}

export function useRedeemPackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ purchaseId, payload }) => servicePackagesApi.redeemPackage(purchaseId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      toast.success(
        res?.idempotentReplay
          ? 'Redemption already recorded for this request'
          : 'Service session redeemed from package',
      );
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to redeem package session')),
  });
}

export function useReverseRedemption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ purchaseId, usageLogId, reason }) =>
      servicePackagesApi.reverseRedemption(purchaseId, usageLogId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      toast.success('Redemption reversed and balance recalculated');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to reverse redemption')),
  });
}

export function useCancelPurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ purchaseId, payload }) => servicePackagesApi.cancelPurchase(purchaseId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      toast.success('Customer package purchase cancelled');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to cancel package purchase')),
  });
}

export function useReconcileExpiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => servicePackagesApi.reconcileExpiredPurchases(),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: PACKAGE_KEYS.all });
      toast.success(`Expiry check complete (${res?.expiredCount ?? 0} overdue purchase(s) updated)`);
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to sync package expiry')),
  });
}
