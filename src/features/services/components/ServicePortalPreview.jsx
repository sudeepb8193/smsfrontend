import React from 'react';
import {
  Sparkles,
  Clock,
  Tag,
  CheckCircle2,
  AlertCircle,
  Scissors,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '../../../components/shared/Badge';

export const ServicePortalPreview = ({
  name = 'Service Name',
  categoryName = 'Category',
  description = '',
  basePrice = 0,
  durationMinutes = 30,
  defaultDiscount = 0,
  onlineBookingEnabled = true,
  status = 'active',
  thumbnailUrl = '',
  categoryThumbnailUrl = '',
}) => {
  const effectiveThumb = thumbnailUrl || categoryThumbnailUrl || '';
  const priceNum = Number(basePrice) || 0;
  const discountNum = Number(defaultDiscount) || 0;
  const hasDiscount = discountNum > 0 && discountNum <= 100;
  const discountedPrice = hasDiscount
    ? Math.round(priceNum * (1 - discountNum / 100) * 100) / 100
    : priceNum;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary-500" />
          Live Customer Portal Preview
        </span>
        <span className="text-[10px] text-[var(--text-muted)] font-mono">
          Customer Portal Card
        </span>
      </div>

      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm hover:shadow-md overflow-hidden transition-all duration-300">
        {/* Card Header Media */}
        <div className="relative aspect-[16/9] w-full bg-[var(--bg-app)] flex items-center justify-center overflow-hidden border-b border-[var(--border-color)]">
          {effectiveThumb ? (
            <img
              src={effectiveThumb}
              alt={name}
              className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 text-primary-500/70 p-4">
              <div className="w-12 h-12 rounded-xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center">
                <Scissors className="w-6 h-6 text-primary-500" />
              </div>
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                {categoryThumbnailUrl ? 'Category Thumbnail Fallback' : 'Standard Fallback Placeholder'}
              </span>
            </div>
          )}

          {/* Badges Overlay */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/60 text-white backdrop-blur-md border border-white/10">
              {categoryName || 'General'}
            </span>
            {hasDiscount && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white shadow-sm">
                -{discountNum}% OFF
              </span>
            )}
          </div>

          {/* Status Overlay */}
          <div className="absolute top-2.5 right-2.5">
            {status === 'discontinued' ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600/90 text-white backdrop-blur-md">
                Discontinued
              </span>
            ) : status === 'inactive' ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-600/90 text-white backdrop-blur-md">
                Inactive
              </span>
            ) : null}
          </div>
        </div>

        {/* Card Body */}
        <div className="p-4 space-y-3">
          <div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] line-clamp-1">
              {name || 'Untitled Service'}
            </h4>
            {description ? (
              <p className="text-xs text-[var(--text-muted)] line-clamp-2 mt-1">
                {description}
              </p>
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic mt-1">
                No description provided yet.
              </p>
            )}
          </div>

          {/* Meta & Duration */}
          <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] pt-1 border-t border-[var(--border-color)]">
            <div className="flex items-center gap-1 font-medium">
              <Clock className="w-3.5 h-3.5 text-primary-500" />
              <span>{durationMinutes || 30} mins</span>
            </div>

            <div className="flex items-center gap-1 font-medium">
              {onlineBookingEnabled ? (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Online Booking</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[var(--text-muted)]">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Walk-in / POS Only</span>
                </span>
              )}
            </div>
          </div>

          {/* Price & Book Button */}
          <div className="flex items-center justify-between pt-2">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-base font-black text-[var(--text-primary)]">
                  ₹{discountedPrice}
                </span>
                {hasDiscount && (
                  <span className="text-xs text-[var(--text-muted)] line-through">
                    ₹{priceNum}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">
                Base price
              </span>
            </div>

            <button
              type="button"
              disabled={!onlineBookingEnabled || status !== 'active'}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
                onlineBookingEnabled && status === 'active'
                  ? 'bg-primary-500 text-white hover:bg-primary-600 shadow-sm'
                  : 'bg-[var(--bg-app)] text-[var(--text-muted)] cursor-not-allowed border border-[var(--border-color)]'
              }`}
            >
              <span>{onlineBookingEnabled && status === 'active' ? 'Book Now' : 'Unavailable'}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
