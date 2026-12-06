import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '../../../components/shared/Toast';
import { addonsApi } from '../api/addonsApi';

export const ADDON_KEYS = {
  all: ['addons'],
  lists: () => ['addons', 'list'],
  list: (params) => ['addons', 'list', params],
  details: () => ['addons', 'detail'],
  detail: (id) => ['addons', 'detail', id],
  services: (id) => ['addons', 'services', id],
  branchAvailability: (id) => ['addons', 'branchAvailability', id],
  stockStatus: (id) => ['addons', 'stockStatus', id],
  commission: (id) => ['addons', 'commission', id],
  productSearch: (search) => ['addons', 'productSearch', search],
  serviceSearch: (search) => ['addons', 'serviceSearch', search],
};

const getErrorMessage = (error, fallback = 'Operation failed') =>
  error?.message ||
  error?.data?.error?.message ||
  error?.data?.message ||
  fallback;

export function useAddonsList(params = {}, options = {}) {
  return useQuery({
    queryKey: ADDON_KEYS.list(params),
    queryFn: () => addonsApi.listAddons(params),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useAddonDetail(id, options = {}) {
  return useQuery({
    queryKey: ADDON_KEYS.detail(id),
    queryFn: () => addonsApi.getAddonById(id),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useSearchCatalogProducts(search = '', options = {}) {
  return useQuery({
    queryKey: ADDON_KEYS.productSearch(search),
    queryFn: () => addonsApi.searchCatalogProducts(search),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useSearchCompatibleServices(search = '', options = {}) {
  return useQuery({
    queryKey: ADDON_KEYS.serviceSearch(search),
    queryFn: () => addonsApi.searchCompatibleServices(search),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useCreateAddon({ onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => addonsApi.createAddon(payload),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ADDON_KEYS.lists() });
      toast.success(`Add-on "${data.name}" created successfully`);
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to create add-on'));
    },
  });
}

export function useUpdateAddon(id, { onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => addonsApi.updateAddon(id, payload),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ADDON_KEYS.lists() });
      qc.invalidateQueries({ queryKey: ADDON_KEYS.detail(id) });
      toast.success(`Add-on "${data.name}" updated successfully`);
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to update add-on'));
    },
  });
}

export function useUpdateAddonStatus({ onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => addonsApi.updateAddonStatus(id, status),
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ADDON_KEYS.detail(id) });
      const prevDetail = qc.getQueryData(ADDON_KEYS.detail(id));
      if (prevDetail) {
        qc.setQueryData(ADDON_KEYS.detail(id), { ...prevDetail, status });
      }
      return { prevDetail };
    },
    onSuccess: (data, vars) => {
      qc.invalidateQueries({ queryKey: ADDON_KEYS.lists() });
      qc.invalidateQueries({ queryKey: ADDON_KEYS.detail(vars.id) });
      toast.success(
        `Add-on ${data.status === 'active' ? 'activated' : 'deactivated'}`,
      );
      onSuccess?.(data);
    },
    onError: (err, vars, ctx) => {
      if (ctx?.prevDetail) {
        qc.setQueryData(ADDON_KEYS.detail(vars.id), ctx.prevDetail);
      }
      toast.error(getErrorMessage(err, 'Failed to update add-on status'));
    },
  });
}

export function useDeleteAddon({ onSuccess, onError } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => addonsApi.deleteAddon(id),
    onSuccess: (data, id) => {
      qc.invalidateQueries({ queryKey: ADDON_KEYS.lists() });
      qc.removeQueries({ queryKey: ADDON_KEYS.detail(id) });
      toast.success(data?.message || 'Add-on deleted successfully');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to delete add-on'));
      onError?.(err);
    },
  });
}

// -----------------------------------------------------------------------------
// Task 13.2 — Compatible Service Mapping Hooks
// -----------------------------------------------------------------------------

export function useAddonServiceMappings(addonId, options = {}) {
  return useQuery({
    queryKey: ADDON_KEYS.services(addonId),
    queryFn: () => addonsApi.getServiceMappings(addonId),
    enabled: Boolean(addonId),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useAddAddonServiceMappings(addonId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mappings) => addonsApi.addServiceMappings(addonId, mappings),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ADDON_KEYS.services(addonId) });
      qc.invalidateQueries({ queryKey: ADDON_KEYS.detail(addonId) });
      qc.invalidateQueries({ queryKey: ADDON_KEYS.lists() });
      toast.success('Compatible services mapped successfully');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to map compatible services'));
    },
  });
}

export function useToggleMappingRecommended(addonId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ serviceId, isRecommended }) =>
      addonsApi.updateServiceMappingRecommended(
        addonId,
        serviceId,
        isRecommended,
      ),
    onMutate: async ({ serviceId, isRecommended }) => {
      await qc.cancelQueries({ queryKey: ADDON_KEYS.services(addonId) });
      const previous = qc.getQueryData(ADDON_KEYS.services(addonId));
      if (previous?.items) {
        qc.setQueryData(ADDON_KEYS.services(addonId), {
          ...previous,
          items: previous.items.map((item) =>
            item.serviceId === serviceId ? { ...item, isRecommended } : item,
          ),
        });
      }
      return { previous };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ADDON_KEYS.services(addonId) });
      toast.success('Recommendation status updated');
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(ADDON_KEYS.services(addonId), ctx.previous);
      }
      toast.error(getErrorMessage(err, 'Failed to update recommendation'));
    },
  });
}

export function useRemoveAddonServiceMapping(addonId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (serviceId) =>
      addonsApi.removeServiceMapping(addonId, serviceId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ADDON_KEYS.services(addonId) });
      qc.invalidateQueries({ queryKey: ADDON_KEYS.detail(addonId) });
      qc.invalidateQueries({ queryKey: ADDON_KEYS.lists() });
      toast.success(res?.message || 'Service mapping removed');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to remove service mapping'));
    },
  });
}

// -----------------------------------------------------------------------------
// Task 13.3 — Branch Availability & Stock Sync Hooks
// -----------------------------------------------------------------------------

export function useAddonBranchAvailability(addonId, options = {}) {
  return useQuery({
    queryKey: ADDON_KEYS.branchAvailability(addonId),
    queryFn: () => addonsApi.getBranchAvailability(addonId),
    enabled: Boolean(addonId),
    staleTime: 20 * 1000,
    ...options,
  });
}

export function useUpdateAddonBranchAvailability(addonId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      addonsApi.updateBranchAvailability(addonId, payload),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ADDON_KEYS.branchAvailability(addonId),
      });
      qc.invalidateQueries({ queryKey: ADDON_KEYS.detail(addonId) });
      qc.invalidateQueries({ queryKey: ADDON_KEYS.lists() });
      toast.success('Branch availability updated successfully');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to update branch availability'));
    },
  });
}

// -----------------------------------------------------------------------------
// Task 13.4 — Commission Hooks
// -----------------------------------------------------------------------------

export function useAddonCommission(addonId, options = {}) {
  return useQuery({
    queryKey: ADDON_KEYS.commission(addonId),
    queryFn: () => addonsApi.getCommission(addonId),
    enabled: Boolean(addonId),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useUpdateAddonCommission(addonId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => addonsApi.updateCommission(addonId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ADDON_KEYS.commission(addonId) });
      qc.invalidateQueries({ queryKey: ADDON_KEYS.detail(addonId) });
      qc.invalidateQueries({ queryKey: ADDON_KEYS.lists() });
      toast.success('Add-on commission configuration saved');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to update commission'));
    },
  });
}
