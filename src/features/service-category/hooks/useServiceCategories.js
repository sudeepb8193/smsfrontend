import {
  keepPreviousData,
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import {
  fetchCategoryTree,
  fetchCategoryById,
  createCategory,
  updateCategory,
  updateCategoryStatus,
  deleteCategory,
  reorderCategories,
  updateBranchSettings,
  uploadCategoryMedia,
  updateCategoryMedia,
  deleteCategoryMedia,
} from '../api/serviceCategoryApi';
import { queryKeys } from '../../../config/queryClient';
import { toast } from '../../../components/shared/Toast';

export const useCategoryTree = ({
  organizationId,
  branchId,
  includeInactive = true,
  status = 'all',
  search = '',
  page = 1,
  limit = 10,
  enabled = true,
} = {}) => {
  return useQuery({
    queryKey: queryKeys.serviceCategories.tree(organizationId, branchId, {
      includeInactive,
      status,
      search,
      page,
      limit,
    }),
    queryFn: () =>
      fetchCategoryTree({
        organizationId,
        branchId,
        includeInactive,
        status,
        search,
        page,
        limit,
      }),
    enabled: Boolean(enabled),
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });
};

export const useServiceCategories = ({
  organizationId,
  branchId,
  includeInactive = true,
  status = 'all',
  search = '',
  limit = 100,
  enabled = true,
} = {}) => {
  return useQuery({
    queryKey: queryKeys.serviceCategories.tree(organizationId, branchId, {
      includeInactive,
      status,
      search,
      page: 1,
      limit,
      mode: 'flat-array',
    }),
    queryFn: async () => {
      const res = await fetchCategoryTree({
        organizationId,
        branchId,
        includeInactive,
        status,
        search,
        page: 1,
        limit,
      });
      return res.items || [];
    },
    enabled: Boolean(enabled),
    staleTime: 60 * 1000,
  });
};

export const useCategory = (id, { organizationId, enabled = true } = {}) => {
  return useQuery({
    queryKey: queryKeys.serviceCategories.detail(organizationId, id),
    queryFn: () => fetchCategoryById(id, { organizationId }),
    enabled: Boolean(enabled && id),
    staleTime: 60 * 1000,
  });
};

export const useCreateCategory = ({ organizationId } = {}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => createCategory(data, { organizationId }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
      toast.success(`Category "${data.name}" created successfully`);
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to create category');
    },
  });
};

export const useUpdateCategory = ({ organizationId } = {}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => updateCategory(id, data, { organizationId }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
      toast.success(`Category "${data.name}" updated successfully`);
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to update category');
    },
  });
};

export const useUpdateCategoryStatus = ({ organizationId } = {}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }) =>
      updateCategoryStatus(id, status, { organizationId }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
      toast.success(res?.message || 'Category status updated');
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to update category status');
    },
  });
};

export const useDeleteCategory = ({ organizationId } = {}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => deleteCategory(id, { organizationId }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
      toast.success(res?.message || 'Category deleted successfully');
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to delete category');
    },
  });
};

export const useReorderCategories = ({ organizationId } = {}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (items) => reorderCategories(items, { organizationId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
      toast.success('Category order saved');
    },
    onError: (err) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
      toast.error(err?.message || 'Failed to save category order');
    },
  });
};

export const useUpdateBranchSettings = ({ organizationId } = {}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, branchId, data }) =>
      updateBranchSettings(categoryId, branchId, data, { organizationId }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
      toast.success(res?.message || 'Branch visibility updated');
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to update branch settings');
    },
  });
};

export const useUploadCategoryMedia = ({ organizationId } = {}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, formData }) =>
      uploadCategoryMedia(categoryId, formData, { organizationId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
      toast.success('Category media uploaded successfully');
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to upload category media');
    },
  });
};

export const useUpdateCategoryMedia = ({ organizationId } = {}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, mediaId, data }) =>
      updateCategoryMedia(categoryId, mediaId, data, { organizationId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
      toast.success('Media details updated');
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to update media details');
    },
  });
};

export const useDeleteCategoryMedia = ({ organizationId } = {}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, mediaId }) =>
      deleteCategoryMedia(categoryId, mediaId, { organizationId }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
      toast.success(res?.message || 'Media removed successfully');
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to remove media');
    },
  });
};
