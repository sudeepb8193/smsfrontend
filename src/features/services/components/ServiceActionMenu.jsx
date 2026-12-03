import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical, Eye, Edit2, DollarSign, RefreshCw, Trash2 } from 'lucide-react';

/**
 * Three-dot action menu for service list rows and grid cards.
 * Uses a fixed-position portal so the dropdown never clips inside overflow containers.
 */
export const ServiceActionMenu = ({
  service,
  onView,
  onEdit,
  onQuickPrice,
  onQuickStatus,
  onDelete,
}) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, right: 0, openUpward: false });
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedMenuHeight = 220;
    const openUpward = spaceBelow < estimatedMenuHeight && rect.top > estimatedMenuHeight;

    setCoords({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      right: Math.max(8, window.innerWidth - rect.right),
      openUpward,
    });
  };

  useEffect(() => {
    if (!open) return;

    updatePosition();

    const handleClickOutside = (e) => {
      if (
        buttonRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    const handleScrollOrResize = () => {
      setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open]);

  const items = [
    {
      label: 'View Details',
      icon: Eye,
      iconClass: 'text-primary-500',
      onClick: () => onView(service),
    },
    {
      label: 'Edit Service',
      icon: Edit2,
      iconClass: 'text-primary-500',
      onClick: () => onEdit(service),
    },
    {
      label: 'Quick Edit Price',
      icon: DollarSign,
      iconClass: 'text-emerald-500',
      onClick: () => onQuickPrice(service),
    },
    {
      label: 'Change Status',
      icon: RefreshCw,
      iconClass: 'text-amber-500',
      onClick: () => onQuickStatus(service),
    },
    {
      label: 'Delete Service',
      icon: Trash2,
      danger: true,
      iconClass: 'text-rose-500',
      onClick: () => onDelete(service),
    },
  ];

  return (
    <div className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
          open
            ? 'bg-primary-500/15 text-primary-500 ring-2 ring-primary-500/30'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
        }`}
        aria-label={`Actions for ${service.name}`}
        aria-expanded={open}
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords.top,
              right: coords.right,
              transform: coords.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="w-48 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl py-1.5 z-[9999] text-left"
          >
            {items.map((item, idx) => {
              const Icon = item.icon;
              return (
                <React.Fragment key={item.label}>
                  {item.danger && idx > 0 && (
                    <div className="my-1 border-t border-[var(--border-color)]" />
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpen(false);
                      item.onClick();
                    }}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-left transition-colors cursor-pointer ${
                      item.danger
                        ? 'text-rose-500 hover:bg-rose-500/10'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-app)]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${item.iconClass}`} />
                    <span>{item.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
};

export default ServiceActionMenu;
