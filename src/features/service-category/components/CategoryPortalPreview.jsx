import React from 'react';
import { Sparkles, Calendar, ChevronRight, Layers, ArrowRight } from 'lucide-react';
import { renderCategoryIcon } from '../../../components/shared/IconPicker';

export const CategoryPortalPreview = ({
  category,
  thumbnailUrl,
  bannerUrl,
  customIconUrl,
}) => {
  if (!category) {
    return (
      <div className="p-8 rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] text-center text-xs text-[var(--text-muted)]">
        Select a category to view customer portal appearance preview
      </div>
    );
  }

  const effectiveThumb =
    thumbnailUrl ||
    category.media?.find((m) => m.mediaType === 'thumbnail')?.mediaUrl;
  const effectiveBanner =
    bannerUrl ||
    category.media?.find((m) => m.mediaType === 'banner')?.mediaUrl;
  const effectiveCustomIcon =
    customIconUrl ||
    category.media?.find((m) => m.mediaType === 'custom_icon')?.mediaUrl;

  return (
    <div className="space-y-6">
      {/* 1. Category Grid Card Preview (Browsing Menu) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-primary-500" />
            Portal Category Grid Card (Browsing View)
          </span>
          <span className="text-[11px] text-[var(--text-muted)] font-mono">Aspect Ratio 1:1</span>
        </div>

        <div className="w-full max-w-xs mx-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-hover)] shadow-sm overflow-hidden group transition-all duration-300">
          {/* Card Media Header */}
          <div className="relative aspect-square w-full bg-[var(--bg-app)] flex items-center justify-center overflow-hidden border-b border-[var(--border-color)]">
            {effectiveThumb ? (
              <img
                src={effectiveThumb}
                alt={category.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              /* Fallback to curated standard icon (PDF Requirement AC 10.3.2) */
              <div className="flex flex-col items-center justify-center gap-2 text-primary-500">
                <div className="w-16 h-16 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center">
                  {effectiveCustomIcon ? (
                    <img
                      src={effectiveCustomIcon}
                      alt={category.name}
                      className="w-10 h-10 object-contain"
                    />
                  ) : (
                    renderCategoryIcon(category.iconKey, 'w-8 h-8')
                  )}
                </div>
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Default Icon Tile
                </span>
              </div>
            )}

            {/* Service Count Overlay Tag */}
            <span className="absolute bottom-2.5 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/60 text-white backdrop-blur-md border border-white/10">
              {category.servicesCount || 0} Services
            </span>
          </div>

          {/* Card Body */}
          <div className="p-3.5">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-primary-500 transition-colors">
                {category.name}
              </h4>
              <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:translate-x-1 group-hover:text-primary-500 transition-all" />
            </div>
            {category.description && (
              <p className="text-xs text-[var(--text-muted)] line-clamp-1 mt-1">
                {category.description}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 2. Homepage Promotional Hero Banner Preview */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-primary-500" />
            Homepage Promotional Hero Banner
          </span>
          <span className="text-[11px] text-[var(--text-muted)] font-mono">Aspect Ratio 16:9 / 3:1</span>
        </div>

        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm overflow-hidden relative group">
          <div className="relative aspect-[3/1] min-h-[140px] w-full bg-[var(--bg-app)] flex items-center justify-center overflow-hidden">
            {effectiveBanner ? (
              <img
                src={effectiveBanner}
                alt={category.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
            ) : (
              /* Fallback to icon banner (PDF Requirement AC 10.3.2) */
              <div className="flex items-center gap-4 text-primary-500 px-6">
                <div className="w-14 h-14 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center">
                  {renderCategoryIcon(category.iconKey, 'w-8 h-8')}
                </div>
                <div>
                  <div className="text-base font-bold text-[var(--text-primary)]">{category.name}</div>
                  <div className="text-xs text-[var(--text-muted)]">
                    Featured Category • Booking Available Online
                  </div>
                </div>
              </div>
            )}

            {/* Dark Gradient Overlay for text contrast */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent flex items-center px-6">
              <div className="max-w-xs space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary-300 px-1.5 py-0.5 rounded bg-primary-500/20 border border-primary-500/30">
                  Featured Category
                </span>
                <h3 className="text-lg font-black text-white leading-tight">
                  {category.name}
                </h3>
                <div className="pt-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white px-3 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 transition shadow-md shadow-primary-500/20 cursor-pointer">
                    Book Now <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryPortalPreview;
