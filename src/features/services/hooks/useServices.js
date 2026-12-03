import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as api from '../api/servicesApi';
import { toast } from '../../../components/shared/Toast';

export const serviceQueryKeys = {
  all: ['services'],
  lists: () => [...serviceQueryKeys.all, 'list'],
  list: (params, orgId) => [...serviceQueryKeys.lists(), { params, orgId }],
  details: () => [...serviceQueryKeys.all, 'detail'],
  detail: (id, orgId, branchId) => [...serviceQueryKeys.details(), id, orgId, branchId],
  pricing: (id, orgId) => [...serviceQueryKeys.detail(id, orgId), 'pricing'],
  availability: (id, orgId) => [...serviceQueryKeys.detail(id, orgId), 'availability'],
  commission: (id, orgId) => [...serviceQueryKeys.detail(id, orgId), 'commission'],
  products: (id, orgId) => [...serviceQueryKeys.detail(id, orgId), 'products'],
  resources: (id, orgId) => [...serviceQueryKeys.detail(id, orgId), 'resources'],
};

// -----------------------------------------------------------------------------
// CORE HOOKS
// -----------------------------------------------------------------------------

export function useServicesList(params = {}, organizationId) {
  return useQuery({
    queryKey: serviceQueryKeys.list(params, organizationId),
    queryFn: () => api.fetchServices(params, organizationId),
    staleTime: 30 * 1000,
  });
}

export function useServiceDetails(id, organizationId, branchId) {
  return useQuery({
    queryKey: serviceQueryKeys.detail(id, organizationId, branchId),
    queryFn: () => api.fetchServiceById(id, organizationId, branchId),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

export function useCreateService({ organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.createService(dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.lists() });
      toast.success(`Service "${data.name}" created successfully`);
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to create service');
    },
  });
}

export function useUpdateService({ organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }) => api.updateService(id, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.lists() });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(data.id, organizationId) });
      toast.success(`Service "${data.name}" updated successfully`);
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update service');
    },
  });
}

export function useQuickEditPrice({ organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, price }) => api.quickEditPrice(id, price, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.lists() });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(data.id, organizationId) });
      toast.success('Price updated successfully');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update price');
    },
  });
}

export function useQuickEditStatus({ organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => api.quickEditStatus(id, status, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.lists() });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(data.id, organizationId) });
      toast.success(`Status updated to ${data.status}`);
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update status');
    },
  });
}

export function useDeleteService({ organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.deleteService(id, organizationId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.lists() });
      toast.success(res?.message || 'Service deleted successfully');
      onSuccess?.(res);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to delete service');
    },
  });
}

// -----------------------------------------------------------------------------
// PRICING HOOKS (TASK 11.2)
// -----------------------------------------------------------------------------

export function useBranchPricing(serviceId, organizationId) {
  return useQuery({
    queryKey: serviceQueryKeys.pricing(serviceId, organizationId),
    queryFn: () => api.fetchBranchPricing(serviceId, organizationId),
    enabled: Boolean(serviceId),
  });
}

export function useCreateBranchPricing({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.createBranchPricing(serviceId, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.pricing(serviceId, organizationId) });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(serviceId, organizationId) });
      toast.success('Branch price override added successfully');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to add branch price override');
    },
  });
}

export function useUpdateBranchPricing({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ overrideId, dto }) => api.updateBranchPricing(serviceId, overrideId, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.pricing(serviceId, organizationId) });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(serviceId, organizationId) });
      toast.success('Branch price override updated');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update branch override');
    },
  });
}

export function useDeleteBranchPricing({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (overrideId) => api.deleteBranchPricing(serviceId, overrideId, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.pricing(serviceId, organizationId) });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(serviceId, organizationId) });
      toast.success('Price override removed');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to remove price override');
    },
  });
}

export function useBulkPriceAdjust({ organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.bulkAdjustPrices(dto, organizationId),
    onSuccess: (data) => {
      if (!data.previewOnly) {
        qc.invalidateQueries({ queryKey: serviceQueryKeys.all });
        toast.success(`Bulk price adjustment applied to ${data.appliedCount} branch price item(s)`);
      }
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to adjust prices');
    },
  });
}

// -----------------------------------------------------------------------------
// MEDIA HOOKS (TASK 11.3)
// -----------------------------------------------------------------------------

export function useUploadServiceMedia({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, dto }) => api.uploadServiceMedia(serviceId, file, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(serviceId, organizationId) });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.lists() });
      toast.success('Media uploaded successfully');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to upload media');
    },
  });
}

export function useUpdateServiceMedia({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ mediaId, dto }) => api.updateServiceMedia(serviceId, mediaId, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(serviceId, organizationId) });
      toast.success('Media details updated');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update media details');
    },
  });
}

export function useDeleteServiceMedia({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mediaId) => api.deleteServiceMedia(serviceId, mediaId, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(serviceId, organizationId) });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.lists() });
      toast.success('Media removed successfully');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to remove media');
    },
  });
}

export function useReorderGallery({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mediaIds) => api.reorderGallery(serviceId, mediaIds, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(serviceId, organizationId) });
      toast.success('Gallery order updated');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update gallery order');
    },
  });
}

// -----------------------------------------------------------------------------
// BRANCH AVAILABILITY HOOKS (TASK 11.4)
// -----------------------------------------------------------------------------

export function useBranchAvailability(serviceId, organizationId) {
  return useQuery({
    queryKey: serviceQueryKeys.availability(serviceId, organizationId),
    queryFn: () => api.fetchBranchAvailability(serviceId, organizationId),
    enabled: Boolean(serviceId),
  });
}

export function useUpdateBranchAvailability({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.updateBranchAvailability(serviceId, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.availability(serviceId, organizationId) });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(serviceId, organizationId) });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.lists() });
      toast.success(data.message || 'Branch availability updated');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update branch availability');
    },
  });
}

// -----------------------------------------------------------------------------
// COMMISSION HOOKS (TASK 11.5)
// -----------------------------------------------------------------------------

export function useCommissionDefaults(serviceId, organizationId) {
  return useQuery({
    queryKey: serviceQueryKeys.commission(serviceId, organizationId),
    queryFn: () => api.fetchCommissionDefaults(serviceId, organizationId),
    enabled: Boolean(serviceId),
  });
}

export function useUpdateCommissionDefaults({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.updateCommissionDefaults(serviceId, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.commission(serviceId, organizationId) });
      qc.invalidateQueries({ queryKey: serviceQueryKeys.detail(serviceId, organizationId) });
      toast.success('Commission defaults saved');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to save commission defaults');
    },
  });
}

// -----------------------------------------------------------------------------
// REQUIRED PRODUCTS HOOKS (TASK 11.6)
// -----------------------------------------------------------------------------

export function useRequiredProducts(serviceId, organizationId) {
  return useQuery({
    queryKey: serviceQueryKeys.products(serviceId, organizationId),
    queryFn: () => api.fetchRequiredProducts(serviceId, organizationId),
    enabled: Boolean(serviceId),
  });
}

export function useAddRequiredProduct({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.addRequiredProduct(serviceId, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.products(serviceId, organizationId) });
      toast.success('Product added to service requirements');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to add product');
    },
  });
}

export function useUpdateRequiredProduct({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ mappingId, dto }) => api.updateRequiredProduct(serviceId, mappingId, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.products(serviceId, organizationId) });
      toast.success('Product requirement updated');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update requirement');
    },
  });
}

export function useDeleteRequiredProduct({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mappingId) => api.deleteRequiredProduct(serviceId, mappingId, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.products(serviceId, organizationId) });
      toast.success('Product requirement removed');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to remove requirement');
    },
  });
}

// -----------------------------------------------------------------------------
// REQUIRED RESOURCES HOOKS (TASK 11.7)
// -----------------------------------------------------------------------------

export function useRequiredResources(serviceId, organizationId) {
  return useQuery({
    queryKey: serviceQueryKeys.resources(serviceId, organizationId),
    queryFn: () => api.fetchRequiredResources(serviceId, organizationId),
    enabled: Boolean(serviceId),
  });
}

export function useAddRequiredResource({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.addRequiredResource(serviceId, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.resources(serviceId, organizationId) });
      toast.success('Resource requirement added');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to add resource');
    },
  });
}

export function useUpdateRequiredResource({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ mappingId, dto }) => api.updateRequiredResource(serviceId, mappingId, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.resources(serviceId, organizationId) });
      toast.success('Resource requirement updated');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update resource requirement');
    },
  });
}

export function useDeleteRequiredResource({ serviceId, organizationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mappingId) => api.deleteRequiredResource(serviceId, mappingId, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: serviceQueryKeys.resources(serviceId, organizationId) });
      toast.success('Resource requirement removed');
      onSuccess?.(data);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to remove resource requirement');
    },
  });
}
