import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical } from 'lucide-react';

export function ResourceActionMenu({ items = [], ariaLabel = 'Actions' }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const visibleItems = items.filter(Boolean);

  const computeCoords = useCallback(
    (menuHeight) => {
      if (!buttonRef.current) return null;
      const rect = buttonRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const estimatedHeight = menuHeight || Math.max(96, visibleItems.length * 40);
      const openUpward =
        spaceBelow < estimatedHeight + 12 && rect.top > estimatedHeight + 12;

      return {
        top: openUpward ? rect.top - 6 : rect.bottom + 6,
        right: Math.max(8, window.innerWidth - rect.right),
        openUpward,
      };
    },
    [visibleItems.length],
  );

  useLayoutEffect(() => {
    if (!open || !menuRef.current) return;
    const actualHeight = menuRef.current.getBoundingClientRect().height;
    const refined = computeCoords(actualHeight);
    if (refined) {
      setCoords((prev) =>
        prev &&
        prev.top === refined.top &&
        prev.right === refined.right &&
        prev.openUpward === refined.openUpward
          ? prev
          : refined,
      );
    }
  }, [open, computeCoords]);

  useEffect(() => {
    if (!open) return;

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

    const handleScrollOrResize = (e) => {
      if (menuRef.current?.contains(e.target)) return;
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

  if (visibleItems.length === 0) return null;

  const handleToggle = (e) => {
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    const nextCoords = computeCoords();
    if (nextCoords) {
      setCoords(nextCoords);
      setOpen(true);
    }
  };

  return (
    <div
      className="relative inline-block text-left"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
          open
            ? 'bg-primary-500/15 text-primary-500 ring-2 ring-primary-500/30'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
        }`}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords.top,
              right: coords.right,
              transform: coords.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="w-48 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl py-1.5 z-[9999] text-left"
          >
            {visibleItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Fragment key={item.label}>
                  {item.danger && idx > 0 && (
                    <div className="my-1 border-t border-[var(--border-color)]" />
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (item.disabled) return;
                      setOpen(false);
                      item.onClick?.();
                    }}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-left transition-colors ${
                      item.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                    } ${
                      item.danger
                        ? 'text-rose-500 hover:bg-rose-500/10'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-app)]'
                    }`}
                  >
                    {Icon && (
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${item.iconClass || ''}`}
                      />
                    )}
                    <span>{item.label}</span>
                  </button>
                </Fragment>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}

export default ResourceActionMenu;
