import React, { useState } from 'react';
import {
  Image as ImageIcon,
  Sparkles,
  Trash2,
  ArrowUp,
  ArrowDown,
  Layers,
  Info,
  CheckCircle2,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { MediaUpload } from '../../../../components/shared/MediaUpload';
import { Input } from '../../../../components/shared/Input';
import { Button } from '../../../../components/shared/Button';
import { ConfirmDialog } from '../../../../components/shared/ConfirmDialog';
import {
  useUploadServiceMedia,
  useUpdateServiceMedia,
  useDeleteServiceMedia,
  useReorderGallery,
} from '../../hooks/useServices';
import { toast } from '../../../../components/shared/Toast';

export const MediaTab = ({ service, organizationId }) => {
  const serviceId = service?.id;
  const uploadMutation = useUploadServiceMedia({ serviceId, organizationId });
  const updateMutation = useUpdateServiceMedia({ serviceId, organizationId });
  const deleteMutation = useDeleteServiceMedia({ serviceId, organizationId });
  const reorderMutation = useReorderGallery({ serviceId, organizationId });

  const [thumbnailAlt, setThumbnailAlt] = useState('');
  const [galleryAlt, setGalleryAlt] = useState('');
  const [deletingMediaId, setDeletingMediaId] = useState(null);

  const mediaList = service?.serviceMedia || [];
  const thumbnail = mediaList.find((m) => m.mediaType === 'thumbnail');
  const gallery = mediaList
    .filter((m) => m.mediaType === 'gallery')
    .sort((a, b) => a.displayOrder - b.displayOrder);

  // Category thumbnail fallback
  const categoryThumb =
    service?.category?.serviceCategoryMedia?.find((m) => m.mediaType === 'thumbnail')?.mediaUrl ||
    service?.category?.media?.find((m) => m.mediaType === 'thumbnail')?.mediaUrl ||
    '';

  const handleThumbnailChange = async (url, fileInfo) => {
    try {
      await uploadMutation.mutateAsync({
        file: fileInfo?.file,
        dto: {
          mediaType: 'thumbnail',
          mediaUrl: url,
          altText: thumbnailAlt || `${service?.name} thumbnail`,
        },
      });
    } catch {
      // Handled in mutation onError
    }
  };

  const handleGalleryAdd = async (url, fileInfo) => {
    try {
      await uploadMutation.mutateAsync({
        file: fileInfo?.file,
        dto: {
          mediaType: 'gallery',
          mediaUrl: url,
          altText: galleryAlt || `${service?.name} gallery photo`,
        },
      });
      setGalleryAlt('');
    } catch {
      // Handled in mutation onError
    }
  };

  const handleMoveGalleryItem = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= gallery.length) return;

    const newOrder = [...gallery];
    const [moved] = newOrder.splice(index, 1);
    newOrder.splice(targetIndex, 0, moved);

    const mediaIds = newOrder.map((m) => m.id);
    await reorderMutation.mutateAsync(mediaIds);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingMediaId) return;
    try {
      await deleteMutation.mutateAsync(deletingMediaId);
      setDeletingMediaId(null);
    } catch {
      // Handled in mutation onError
    }
  };

  return (
    <div className="space-y-8">
      {/* SECTION 1: THUMBNAIL (1:1 Aspect Ratio) */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-primary-500" />
              Service Primary Thumbnail
            </h3>
            <span className="text-[11px] text-[var(--text-muted)] font-mono">
              Recommended: 400x400px (1:1 Ratio)
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Displayed on search results, category menus, customer booking cards, and POS selection tiles.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-5">
            <MediaUpload
              value={thumbnail?.mediaUrl || ''}
              onChange={handleThumbnailChange}
              label="Upload Thumbnail Image"
              helperText="Min 400x400px · PNG, JPG, WebP"
              folder="services"
              aspectRatio="square"
            />
          </div>

          <div className="md:col-span-7 space-y-3">
            <Input
              label="Thumbnail Alt Text (Accessibility & SEO)"
              placeholder="e.g. Master stylist applying balayage highlights"
              value={thumbnailAlt || thumbnail?.altText || ''}
              onChange={(e) => setThumbnailAlt(e.target.value)}
              maxLength={150}
              showCharCount={true}
              onBlur={() => {
                if (thumbnail && thumbnailAlt && thumbnailAlt !== thumbnail.altText) {
                  updateMutation.mutate({
                    mediaId: thumbnail.id,
                    dto: { altText: thumbnailAlt },
                  });
                }
              }}
              helperText="Describe the image content for screen readers and SEO"
            />

            {!thumbnail && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-600 dark:text-amber-400 flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Automatic Media Fallback:</strong> Because no direct service thumbnail has been uploaded, the booking portal will automatically display the parent category's thumbnail{' '}
                  {categoryThumb ? (
                    <span className="underline font-bold">(Category image available)</span>
                  ) : (
                    <span>(or default system placeholder)</span>
                  )}.
                </div>
              </div>
            )}

            {thumbnail && (
              <div className="flex items-center gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setDeletingMediaId(thumbnail.id)}
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1 text-rose-500" />
                  Remove Thumbnail
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 2: GALLERY IMAGES (Detail Page Carousel) */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary-500" />
              Service Showcase Gallery
            </h3>
            <span className="text-[11px] text-[var(--text-muted)] font-mono">
              Recommended: 800x600px+ (4:3 or 16:9)
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Display before/after results and treatment photos on the customer portal service detail page. Reorder items to change carousel display sequence.
          </p>
        </div>

        {/* Upload New Gallery Photo Dropzone */}
        <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
          <MediaUpload
            value=""
            onChange={handleGalleryAdd}
            label="Add Image to Gallery"
            helperText="Min 800x600px · PNG, JPG, WebP"
            folder="services"
            aspectRatio="wide"
          />
        </div>

        {/* Gallery Grid & Reordering */}
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Active Gallery Images ({gallery.length})
          </h4>

          {gallery.length === 0 ? (
            <div className="p-8 text-center rounded-xl border border-dashed border-[var(--border-color)] text-xs text-[var(--text-muted)]">
              No gallery images added yet. Upload treatment images to build customer confidence before booking.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {gallery.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] overflow-hidden shadow-sm flex flex-col justify-between"
                >
                  <div className="relative aspect-[4/3] bg-black/5 flex items-center justify-center overflow-hidden">
                    <img
                      src={item.mediaUrl}
                      alt={item.altText || 'Gallery image'}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/60 text-white backdrop-blur-md">
                      #{idx + 1}
                    </span>
                  </div>

                  <div className="p-3 space-y-2">
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {item.altText || 'No alt text provided'}
                    </p>

                    <div className="flex items-center justify-between pt-1 border-t border-[var(--border-color)]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0 || reorderMutation.isPending}
                          onClick={() => handleMoveGalleryItem(idx, -1)}
                          className="p-1 rounded-md text-[var(--text-muted)] hover:text-primary-500 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Move left/up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === gallery.length - 1 || reorderMutation.isPending}
                          onClick={() => handleMoveGalleryItem(idx, 1)}
                          className="p-1 rounded-md text-[var(--text-muted)] hover:text-primary-500 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Move right/down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDeletingMediaId(item.id)}
                        className="p-1 rounded-md text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                        title="Delete photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(deletingMediaId)}
        onClose={() => setDeletingMediaId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Image"
        message="Are you sure you want to remove this media image from the service catalog?"
        confirmText="Delete Image"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};
