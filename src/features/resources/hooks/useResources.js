import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../config/queryClient';
import { toast } from '../../../components/shared/Toast';
import * as api from '../api/resourcesApi';

// =============================================================================
// OVERVIEW & AVAILABILITY
// =============================================================================

export function useResourceOverview(organizationId, branchId, enabled = true) {
  return useQuery({
    queryKey: queryKeys.resources.overview(organizationId, branchId),
    queryFn: () => api.fetchResourceOverview({ branchId, organizationId }),
    enabled: Boolean(organizationId && enabled),
  });
}

export function useBranchResourcesAvailability(organizationId, params, enabled = true) {
  return useQuery({
    queryKey: queryKeys.resources.availability(organizationId, params?.branchId, params),
    queryFn: () => api.fetchBranchResourcesAvailability(params, organizationId),
    enabled: Boolean(organizationId && params?.branchId && params?.date && enabled),
  });
}

// =============================================================================
// TASK 14.1 — RESOURCE TYPES
// =============================================================================

export function useResourceTypes(organizationId, params = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.resources.types(organizationId, params),
    queryFn: () => api.fetchResourceTypes(params, organizationId),
    enabled: Boolean(organizationId && enabled),
  });
}

export function useResourceTypeDetail(organizationId, id) {
  return useQuery({
    queryKey: queryKeys.resources.typeDetail(organizationId, id),
    queryFn: () => api.fetchResourceTypeById(id, organizationId),
    enabled: Boolean(organizationId && id),
  });
}

export function useCreateResourceType(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.createResourceType(dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success(`Resource type "${data.name}" created successfully`);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to create resource type');
    },
  });
}

export function useUpdateResourceType(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }) => api.updateResourceType(id, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success(`Resource type "${data.name}" updated successfully`);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update resource type');
    },
  });
}

export function useUpdateResourceTypeStatus(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => api.updateResourceTypeStatus(id, status, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success(
        `Resource type "${data.name}" ${data.status === 'active' ? 'activated' : 'deactivated'}`,
      );
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update resource type status');
    },
  });
}

export function useDeleteResourceType(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.deleteResourceType(id, organizationId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success(res?.message || 'Resource type deleted');
    },
    onError: (err) => {
      toast.error(err.message || 'Cannot delete resource type');
    },
  });
}

// =============================================================================
// TASK 14.2 — RESOURCE INSTANCES
// =============================================================================

export function useResourcesList(organizationId, branchId, params = {}, enabled = true) {
  const effectiveParams = { ...params, ...(branchId ? { branchId } : {}) };
  return useQuery({
    queryKey: queryKeys.resources.list(organizationId, branchId, effectiveParams),
    queryFn: () => api.fetchResources(effectiveParams, organizationId),
    enabled: Boolean(organizationId && enabled),
  });
}

export function useResourceDetail(organizationId, id) {
  return useQuery({
    queryKey: queryKeys.resources.detail(organizationId, id),
    queryFn: () => api.fetchResourceById(id, organizationId),
    enabled: Boolean(organizationId && id),
  });
}

export function useCreateResource(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.createResource(dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success(`Resource "${data.label}" created successfully`);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to create resource');
    },
  });
}

export function useBulkCreateResources(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.bulkCreateResources(dto, organizationId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success(res?.message || `${res?.count || 0} resource(s) created`);
    },
    onError: (err) => {
      toast.error(err.message || 'Bulk resource creation failed');
    },
  });
}

export function useUpdateResource(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }) => api.updateResource(id, dto, organizationId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success(`Resource "${data.label}" updated`);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update resource');
    },
  });
}

export function useUpdateResourceStatus(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }) => api.updateResourceStatus(id, dto, organizationId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      const label = res?.resource?.label || 'Resource';
      const status = res?.resource?.status || '';
      toast.success(`${label} status updated to ${status.replace('_', ' ')}`);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update resource status');
    },
  });
}

export function useDeleteResource(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.deleteResource(id, organizationId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success(res?.message || 'Resource deleted');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to delete resource');
    },
  });
}

// =============================================================================
// TASK 14.3 — RESOURCE BLOCKS
// =============================================================================

export function useResourceBlocks(organizationId, branchId, params = {}, enabled = true) {
  const effectiveParams = { ...params, ...(branchId ? { branchId } : {}) };
  return useQuery({
    queryKey: queryKeys.resources.blocks(organizationId, branchId, effectiveParams),
    queryFn: () => api.fetchResourceBlocks(effectiveParams, organizationId),
    enabled: Boolean(organizationId && enabled),
  });
}

export function useCreateResourceBlock(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.createResourceBlock(dto, organizationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success('Resource block created successfully');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to create resource block');
    },
  });
}

export function useBulkCreateResourceBlocks(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.bulkCreateResourceBlocks(dto, organizationId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success(res?.message || 'Resources blocked successfully');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to bulk-block resources');
    },
  });
}

export function useUpdateResourceBlock(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }) => api.updateResourceBlock(id, dto, organizationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success('Resource block updated');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update resource block');
    },
  });
}

export function useCancelResourceBlock(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.cancelResourceBlock(id, organizationId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      toast.success(res?.message || 'Resource block cancelled');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to cancel resource block');
    },
  });
}

// =============================================================================
// TASK 14.4 — RESOURCE MAINTENANCE
// =============================================================================

export function useMaintenanceLogs(organizationId, branchId, params = {}, enabled = true) {
  const effectiveParams = { ...params, ...(branchId ? { branchId } : {}) };
  return useQuery({
    queryKey: queryKeys.resources.maintenance(organizationId, branchId, effectiveParams),
    queryFn: () => api.fetchMaintenanceLogs(effectiveParams, organizationId),
    enabled: Boolean(organizationId && enabled),
  });
}

export function useResourceMaintenanceHistory(organizationId, resourceId, params = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.resources.resourceMaintenance(organizationId, resourceId, params),
    queryFn: () => api.fetchResourceMaintenanceHistory(resourceId, params, organizationId),
    enabled: Boolean(organizationId && resourceId && enabled),
  });
}

export function useCreateMaintenanceLog(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => api.createMaintenanceLog(dto, organizationId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      if (res?.resourceStatusUpdatedTo === 'under_maintenance') {
        toast.success('Maintenance logged and resource set to Under Maintenance');
      } else {
        toast.success('Maintenance event logged successfully');
      }
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to log maintenance event');
    },
  });
}

export function useUpdateMaintenanceLog(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }) => api.updateMaintenanceLog(id, dto, organizationId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      if (res?.resourceStatusUpdatedTo === 'active') {
        toast.success('Maintenance completed and resource returned to Active');
      } else {
        toast.success('Maintenance record updated');
      }
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update maintenance record');
    },
  });
}

export function useUpdateMaintenanceStatus(organizationId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }) => api.updateMaintenanceStatus(id, dto, organizationId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources.all });
      if (res?.resourceStatusUpdatedTo === 'active') {
        toast.success('Maintenance completed and resource reactivated');
      } else {
        toast.success('Maintenance status updated');
      }
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update maintenance status');
    },
  });
}
