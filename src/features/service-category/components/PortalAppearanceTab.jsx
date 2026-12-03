import React, { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  Sparkles,
  Trash2,
  Info,
  Check,
  AlertCircle,
  ExternalLink,
  Save,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { MediaUpload } from '../../../components/shared/MediaUpload';
import { Input } from '../../../components/shared/Input';
import { Button } from '../../../components/shared/Button';
import { Badge } from '../../../components/shared/Badge';
import { Tooltip } from '../../../components/shared/Tooltip';
import { ConfirmDialog } from '../../../components/shared/ConfirmDialog';
import { CategoryPortalPreview } from './CategoryPortalPreview';
import {
  useUploadCategoryMedia,
  useUpdateCategoryMedia,
  useDeleteCategoryMedia,
} from '../hooks/useServiceCategories';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../config/queryClient';
import { uploadCategoryMedia as apiUploadCategoryMedia } from '../api/serviceCategoryApi';
import { toast } from '../../../components/shared/Toast';

export const PortalAppearanceTab = ({
  categories = [],
  organizationId,
  selectedCategory: initialCategory,
}) => {
  const queryClient = useQueryClient();
  const deleteMediaMutation = useDeleteCategoryMedia({ organizationId });

  const [selectedCatId, setSelectedCatId] = useState(() => {
    return initialCategory?.id || categories[0]?.id || '';
  });

  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [thumbnailAlt, setThumbnailAlt] = useState('');
  const [thumbnailFile, setThumbnailFile] = useState(null);

  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerAlt, setBannerAlt] = useState('');
  const [bannerFile, setBannerFile] = useState(null);

  const [customIconUrl, setCustomIconUrl] = useState('');
  const [deletingMedia, setDeletingMedia] = useState(null);

  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const activeCategory =
    categories.find((c) => c.id === selectedCatId) || categories[0] || null;

  // Flatten categories and subcategories for the selector dropdown
  const categoryOptions = categories.flatMap((cat) => [
    { value: cat.id, label: `${cat.name} (Top-Level)` },
    ...(cat.children || []).map((sub) => ({
      value: sub.id,
      label: `↳ ${sub.name} (${cat.name})`,
    })),
  ]);

  // Sync state when active category changes or initial load
  const resetToCategoryState = (cat) => {
    if (!cat) return;
    const thumb = cat.media?.find((m) => m.mediaType === 'thumbnail');
    const banner = cat.media?.find((m) => m.mediaType === 'banner');
    const icon = cat.media?.find((m) => m.mediaType === 'custom_icon');

    setThumbnailUrl(thumb?.mediaUrl || '');
    setThumbnailAlt(thumb?.altText || '');
    setThumbnailFile(null);

    setBannerUrl(banner?.mediaUrl || '');
    setBannerAlt(banner?.altText || '');
    setBannerFile(null);

    setCustomIconUrl(icon?.mediaUrl || '');
    setIsDirty(false);
  };

  useEffect(() => {
    resetToCategoryState(activeCategory);
  }, [activeCategory?.id]);

  const handleThumbnailChange = (url, fileInfo) => {
    setThumbnailUrl(url || '');
    setThumbnailFile(fileInfo?.file || null);
    setIsDirty(true);
  };

  const handleBannerChange = (url, fileInfo) => {
    setBannerUrl(url || '');
    setBannerFile(fileInfo?.file || null);
    setIsDirty(true);
  };

  // Main Save Appearance Handler
  const handleSaveAppearance = async () => {
    if (!activeCategory) return;
    setIsSaving(true);

    try {
      const savedThumb = activeCategory.media?.find((m) => m.mediaType === 'thumbnail');
      const savedBanner = activeCategory.media?.find((m) => m.mediaType === 'banner');

      // 1. Process Thumbnail
      if (thumbnailUrl) {
        if (
          thumbnailFile ||
          thumbnailUrl !== savedThumb?.mediaUrl ||
          thumbnailAlt !== savedThumb?.altText
        ) {
          if (thumbnailFile) {
            const fd = new FormData();
            fd.append('file', thumbnailFile);
            fd.append('mediaType', 'thumbnail');
            fd.append('altText', thumbnailAlt.trim() || `${activeCategory.name} thumbnail`);
            fd.append('displayOrder', '0');
            await apiUploadCategoryMedia(activeCategory.id, fd, { organizationId });
          } else {
            await apiUploadCategoryMedia(
              activeCategory.id,
              {
                mediaType: 'thumbnail',
                mediaUrl: thumbnailUrl,
                altText: thumbnailAlt.trim() || `${activeCategory.name} thumbnail`,
                displayOrder: 0,
              },
              { organizationId },
            );
          }
        }
      } else if (savedThumb) {
        // Thumbnail was cleared
        await deleteMediaMutation.mutateAsync({
          categoryId: activeCategory.id,
          mediaId: savedThumb.id,
        });
      }

      // 2. Process Hero Banner
      if (bannerUrl) {
        if (
          bannerFile ||
          bannerUrl !== savedBanner?.mediaUrl ||
          bannerAlt !== savedBanner?.altText
        ) {
          if (bannerFile) {
            const fd = new FormData();
            fd.append('file', bannerFile);
            fd.append('mediaType', 'banner');
            fd.append('altText', bannerAlt.trim() || `${activeCategory.name} promotional banner`);
            fd.append('displayOrder', '0');
            await apiUploadCategoryMedia(activeCategory.id, fd, { organizationId });
          } else {
            await apiUploadCategoryMedia(
              activeCategory.id,
              {
                mediaType: 'banner',
                mediaUrl: bannerUrl,
                altText: bannerAlt.trim() || `${activeCategory.name} promotional banner`,
                displayOrder: 0,
              },
              { organizationId },
            );
          }
        }
      } else if (savedBanner) {
        // Banner was cleared
        await deleteMediaMutation.mutateAsync({
          categoryId: activeCategory.id,
          mediaId: savedBanner.id,
        });
      }

      // Invalidate queries to refresh category tree and media previews
      await queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });

      setIsDirty(false);
      setThumbnailFile(null);
      setBannerFile(null);
      toast.success(`Portal appearance saved successfully for "${activeCategory.name}"`);
    } catch (err) {
      console.error('Failed to save category media appearance:', err);
      toast.error(err?.message || 'Failed to save portal presentation assets');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteMedia = async () => {
    if (!deletingMedia || !activeCategory) return;
    try {
      await deleteMediaMutation.mutateAsync({
        categoryId: activeCategory.id,
        mediaId: deletingMedia.id,
      });
      if (deletingMedia.mediaType === 'thumbnail') {
        setThumbnailUrl('');
        setThumbnailAlt('');
        setThumbnailFile(null);
      }
      if (deletingMedia.mediaType === 'banner') {
        setBannerUrl('');
        setBannerAlt('');
        setBannerFile(null);
      }
      if (deletingMedia.mediaType === 'custom_icon') setCustomIconUrl('');
      setDeletingMedia(null);
      setIsDirty(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.serviceCategories.all });
    } catch (err) {
      toast.error(err?.message || 'Failed to remove media');
    }
  };

  return (
    <div className="space-y-6">
      {/* Category Selector Bar & Primary Action Header */}
      <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary-500" />
              Portal Presentation & Media
            </h3>
            {isDirty && (
              <Badge variant="warning" size="small">
                Unsaved Changes
              </Badge>
            )}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Configure visual assets displayed on the customer booking portal and promotional campaigns.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="w-full sm:w-64">
            <CustomSelector
              options={categoryOptions}
              value={selectedCatId}
              onChange={(val) => {
                if (isDirty && !window.confirm('You have unsaved changes. Switch category anyway?')) {
                  return;
                }
                setSelectedCatId(val);
              }}
              placeholder="Select Category..."
            />
          </div>

          <Button
            variant="primary"
            onClick={handleSaveAppearance}
            disabled={!activeCategory || isSaving || !isDirty}
            className="flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
          >
            {isSaving ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isSaving ? 'Saving...' : 'Save Appearance'}</span>
          </Button>
        </div>
      </div>

      {/* Two-Column Workspace: Left = Media Dropzones, Right = Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Media Upload Form */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Category Thumbnail Card (Square 1:1) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  Category Thumbnail Image
                  <span className="text-[10px] font-normal text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-color)]">
                    1:1 Square
                  </span>
                </h4>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Displayed on the customer portal service catalog grid cards. Min 400x400 px.
                </p>
              </div>

              {thumbnailUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const media = activeCategory?.media?.find((m) => m.mediaType === 'thumbnail');
                    if (media) setDeletingMedia(media);
                    else {
                      setThumbnailUrl('');
                      setThumbnailFile(null);
                      setIsDirty(true);
                    }
                  }}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition"
                  title="Remove Thumbnail"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <MediaUpload
              value={thumbnailUrl}
              onChange={handleThumbnailChange}
              folder="services"
              aspectRatio="square"
              helperText="PNG, JPG, or WebP · Min 400x400 px · Max 5 MB"
            />

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Thumbnail Alt Text (Accessibility & SEO)
                </label>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  {thumbnailAlt.length}/150
                </span>
              </div>
              <Input
                value={thumbnailAlt}
                onChange={(e) => {
                  setThumbnailAlt(e.target.value);
                  setIsDirty(true);
                }}
                maxLength={150}
                placeholder={`e.g. ${activeCategory?.name || 'Category'} treatments thumbnail`}
                className="text-xs py-1.5"
              />
            </div>
          </div>

          {/* 2. Homepage Hero Banner Card (Wide 16:9 / 3:1) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  Promotional Hero Banner
                  <span className="text-[10px] font-normal text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-color)]">
                    16:9 / 3:1 Wide
                  </span>
                </h4>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Featured on the portal homepage header for seasonal promotions. Min 1200x400 px.
                </p>
              </div>

              {bannerUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const media = activeCategory?.media?.find((m) => m.mediaType === 'banner');
                    if (media) setDeletingMedia(media);
                    else {
                      setBannerUrl('');
                      setBannerFile(null);
                      setIsDirty(true);
                    }
                  }}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition"
                  title="Remove Banner"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <MediaUpload
              value={bannerUrl}
              onChange={handleBannerChange}
              folder="services"
              aspectRatio="wide"
              helperText="PNG, JPG, or WebP · Min 1200x400 px · Max 5 MB"
            />

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Banner Alt Text (Accessibility & SEO)
                </label>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  {bannerAlt.length}/150
                </span>
              </div>
              <Input
                value={bannerAlt}
                onChange={(e) => {
                  setBannerAlt(e.target.value);
                  setIsDirty(true);
                }}
                maxLength={150}
                placeholder={`e.g. ${activeCategory?.name || 'Category'} promotional banner`}
                className="text-xs py-1.5"
              />
            </div>
          </div>

          {/* Bottom Save Action Bar */}
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] flex items-center justify-between gap-3">
            <div className="text-xs text-[var(--text-muted)]">
              {isDirty ? (
                <span className="text-amber-500 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  You have unsaved appearance modifications.
                </span>
              ) : (
                <span className="text-emerald-500 font-medium flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  All media assets are saved and synchronized.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isDirty && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => resetToCategoryState(activeCategory)}
                  disabled={isSaving}
                  className="text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1" />
                  Discard
                </Button>
              )}

              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveAppearance}
                disabled={!isDirty || isSaving}
                className="flex items-center gap-1.5 shadow-sm"
              >
                {isSaving ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{isSaving ? 'Saving...' : 'Save Appearance'}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Dual-Preview Pane */}
        <div className="lg:col-span-5 sticky top-20">
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
            <div className="border-b border-[var(--border-color)] pb-2">
              <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary-500" />
                Live Customer Portal Mockup
              </h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Real-time preview of how "{activeCategory?.name || 'Category'}" renders to online customers.
              </p>
            </div>

            <CategoryPortalPreview
              category={activeCategory}
              thumbnailUrl={thumbnailUrl}
              bannerUrl={bannerUrl}
              customIconUrl={customIconUrl}
            />
          </div>
        </div>
      </div>

      {/* Delete Media Confirmation Dialog */}
      {deletingMedia && (
        <ConfirmDialog
          isOpen={Boolean(deletingMedia)}
          onClose={() => setDeletingMedia(null)}
          onConfirm={handleDeleteMedia}
          title="Remove Category Media?"
          message={`Are you sure you want to remove this ${deletingMedia.mediaType} asset? The customer portal will automatically fall back to the standard category icon.`}
          confirmText="Remove Media"
          confirmVariant="danger"
        />
      )}
    </div>
  );
};

export default PortalAppearanceTab;
