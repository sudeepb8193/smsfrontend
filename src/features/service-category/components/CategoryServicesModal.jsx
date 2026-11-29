import React, { useState, useMemo } from 'react';
import {
  Scissors,
  Clock,
  Search,
  CheckCircle2,
  XCircle,
  Globe,
  AlertCircle,
  Tag,
  ArrowRight,
} from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import { Badge } from '../../../components/shared/Badge';
import { Button } from '../../../components/shared/Button';
import { SearchInput } from '../../../components/shared/SearchInput';
import { renderCategoryIcon } from '../../../components/shared/IconPicker';

export const CategoryServicesModal = ({
  isOpen,
  onClose,
  category,
  branchName,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const services = useMemo(() => {
    return category?.services || [];
  }, [category]);

  const filteredServices = useMemo(() => {
    if (!searchTerm.trim()) return services;
    const term = searchTerm.toLowerCase();
    return services.filter(
      (s) =>
        s.name?.toLowerCase().includes(term) ||
        s.slug?.toLowerCase().includes(term),
    );
  }, [services, searchTerm]);

  if (!category) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary-500/10 border border-primary-500/20 text-primary-500 flex items-center justify-center shrink-0">
            {renderCategoryIcon(category.iconKey, 'w-4 h-4')}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {category.name}
              </h2>
              <Badge variant="primary" size="small">
                {services.length} Service{services.length === 1 ? '' : 's'}
              </Badge>
              {branchName && (
                <Badge variant="neutral" size="small">
                  {branchName}
                </Badge>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)] font-normal mt-0.5">
              Assigned salon services in this category
            </p>
          </div>
        </div>
      }
      size="large"
    >
      <div className="space-y-4">
        {/* Category Description & Slug Context */}
        <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Tag className="w-3.5 h-3.5 text-primary-500 shrink-0" />
            <span className="text-[var(--text-muted)]">Slug:</span>
            <code className="px-1.5 py-0.5 rounded bg-[var(--bg-app)] border border-[var(--border-color)] font-mono text-[var(--text-secondary)] font-semibold">
              {category.slug}
            </code>
            {category.description && (
              <span className="text-[var(--text-muted)] truncate max-w-xs sm:max-w-md hidden sm:inline">
                • {category.description}
              </span>
            )}
          </div>
          <div className="text-[var(--text-muted)] text-[11px] shrink-0">
            Status: <span className="font-semibold text-emerald-500 capitalize">{category.status}</span>
          </div>
        </div>

        {/* Search Bar if multiple services */}
        {services.length > 3 && (
          <div className="w-full">
            <SearchInput
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter services by name or slug..."
            />
          </div>
        )}

        {/* Services List / Table */}
        {filteredServices.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-2 rounded-xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-color)]">
            <Scissors className="w-8 h-8 text-[var(--text-muted)] mx-auto opacity-40" />
            <p className="text-sm font-semibold text-[var(--text-secondary)]">
              {searchTerm ? 'No matching services found' : 'No services in this category yet'}
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
              {searchTerm
                ? `No services match "${searchTerm}". Try another search keyword.`
                : `Services configured under "${category.name}" in Module 11 (Service Management) will automatically appear here with their prices, durations, and staff allocations.`}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-color)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-surface)] border-b border-[var(--border-color)] text-[var(--text-muted)] font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 px-3.5">Service Name</th>
                    <th className="py-2.5 px-3.5">Duration</th>
                    <th className="py-2.5 px-3.5">Base Price</th>
                    <th className="py-2.5 px-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] bg-[var(--bg-card)]">
                  {filteredServices.map((srv) => (
                    <tr
                      key={srv.id}
                      className="hover:bg-[var(--bg-surface)]/70 transition-colors"
                    >
                      {/* Name & Slug */}
                      <td className="py-3 px-3.5 font-medium text-[var(--text-primary)]">
                        <div className="flex items-center gap-2">
                          <Scissors className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                          <div>
                            <span className="font-semibold">{srv.name}</span>
                            <div className="font-mono text-[10px] text-[var(--text-muted)]">
                              {srv.slug}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Duration */}
                      <td className="py-3 px-3.5 text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-color)] text-[11px] font-medium">
                          <Clock className="w-3 h-3 text-[var(--text-muted)]" />
                          {srv.baseDurationMinutes} mins
                        </span>
                      </td>

                      {/* Price */}
                      <td className="py-3 px-3.5 text-[var(--text-primary)] font-semibold font-mono">
                        ₹{Number(srv.basePriceAmount || 0).toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3.5 text-center">
                        <Badge
                          variant={srv.status === 'active' ? 'success' : 'neutral'}
                          size="small"
                        >
                          {srv.status === 'active' ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer Info Notice */}
        <div className="p-3 rounded-xl bg-primary-500/5 border border-primary-500/20 text-xs text-[var(--text-secondary)] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-primary-500 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-semibold text-[var(--text-primary)]">
              Service Catalog Relationship:
            </span>
            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
              Services are categorized here in Module 10 (Service Category Management). Advanced service pricing, staff allocations, consumable formulas, and multi-branch pricing tiers are configured in Module 11 (Service Management).
            </p>
          </div>
        </div>

        {/* Close Button */}
        <div className="flex justify-end pt-1">
          <Button variant="ghost" onClick={onClose} size="sm">
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default CategoryServicesModal;
