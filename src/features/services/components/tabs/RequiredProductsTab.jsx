import React, { useState } from 'react';
import {
  Package,
  Plus,
  Trash2,
  Edit2,
  DollarSign,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../../../components/shared/Button';
import { Badge } from '../../../../components/shared/Badge';
import { Modal } from '../../../../components/shared/Modal';
import { Input } from '../../../../components/shared/Input';
import { CustomSelector } from '../../../../components/shared/CustomSelector';
import { Toggle } from '../../../../components/shared/Toggle';
import { ConfirmDialog } from '../../../../components/shared/ConfirmDialog';
import {
  useRequiredProducts,
  useAddRequiredProduct,
  useUpdateRequiredProduct,
  useDeleteRequiredProduct,
} from '../../hooks/useServices';
import { toast } from '../../../../components/shared/Toast';
import {
  sanitizeDecimalInput,
  validateProductQuantity,
} from '../../utils/serviceValidation';

export const RequiredProductsTab = ({ serviceId, organizationId }) => {
  const { data, isLoading } = useRequiredProducts(serviceId, organizationId);
  const addMutation = useAddRequiredProduct({ serviceId, organizationId });
  const updateMutation = useUpdateRequiredProduct({ serviceId, organizationId });
  const deleteMutation = useDeleteRequiredProduct({ serviceId, organizationId });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    productId: '',
    quantityPerService: '',
    unit: 'ml',
    isMandatory: true,
  });
  const [deletingId, setDeletingId] = useState(null);

  const items = data?.items || [];
  const basePrice = data?.basePriceAmount || 0;
  const estimatedCost = data?.totalEstimatedProductCost || 0;
  const estimatedMargin = data?.estimatedMargin || 0;
  const marginPercentage = data?.marginPercentage || 0;

  // Mock sample catalog items for Module 23 picker
  const sampleProductOptions = [
    { value: 'prod-uuid-1', label: 'L’Oréal Professional Lightener Bleach (500g)' },
    { value: 'prod-uuid-2', label: 'Olaplex No. 1 Bond Multiplier (525ml)' },
    { value: 'prod-uuid-3', label: 'Wella Koleston Perfect Developer 20 Vol (1000ml)' },
    { value: 'prod-uuid-4', label: 'Moroccanoil Treatment Oil (100ml)' },
    { value: 'prod-uuid-5', label: 'Kerastase Nutritive Mask (200ml)' },
    { value: 'prod-uuid-6', label: 'Disposable Biodegradable Towels (100 pack)' },
    { value: 'prod-uuid-7', label: 'Nitrile Salon Gloves Box (100 units)' },
  ];

  const unitOptions = [
    { value: 'ml', label: 'Milliliters (ml)' },
    { value: 'g', label: 'Grams (g)' },
    { value: 'units', label: 'Single Units (count)' },
    { value: 'bottle', label: 'Bottles' },
    { value: 'pack', label: 'Packs / Sachets' },
  ];

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      productId: sampleProductOptions[0].value,
      quantityPerService: '30',
      unit: 'ml',
      isMandatory: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingId(item.id);
    setForm({
      productId: item.productId,
      quantityPerService: String(item.quantityPerService),
      unit: item.unit,
      isMandatory: item.isMandatory,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const qtyError = validateProductQuantity(form.quantityPerService);
    if (qtyError) {
      toast.error(qtyError);
      return;
    }
    const qty = Number(form.quantityPerService);

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          mappingId: editingId,
          dto: {
            quantityPerService: qty,
            unit: form.unit,
            isMandatory: form.isMandatory,
          },
        });
      } else {
        await addMutation.mutateAsync({
          productId: form.productId,
          quantityPerService: qty,
          unit: form.unit,
          isMandatory: form.isMandatory,
        });
      }
      setIsModalOpen(false);
    } catch {
      // Handled in mutation onError
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await deleteMutation.mutateAsync(deletingId);
      setDeletingId(null);
    } catch {
      // Handled in mutation onError
    }
  };

  const getProductName = (id) => {
    const found = sampleProductOptions.find((p) => p.value === id);
    return found ? found.label : `Product ID: ${id.slice(0, 8)}...`;
  };

  return (
    <div className="space-y-6">
      {/* Top Margin Awareness Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm">
          <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            Estimated Product Cost
          </span>
          <div className="text-xl font-black text-rose-500 mt-1">
            ₹{estimatedCost}
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            Back-bar consumables per delivery
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm">
          <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            Service Base Price
          </span>
          <div className="text-xl font-black text-[var(--text-primary)] mt-1">
            ₹{basePrice}
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            Charged to customer
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm">
          <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            Estimated Service Margin
          </span>
          <div className="text-xl font-black text-emerald-500 mt-1">
            ₹{estimatedMargin} <span className="text-xs font-bold text-[var(--text-muted)]">({marginPercentage}%)</span>
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            Labor & overhead gross margin
          </span>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary-500">
              Bill of Materials (BOM)
            </span>
            <h3 className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
              Service Consumable Requirements
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Defines which back-bar and retail products are automatically logged or deducted when this service session completes (inventory consumption integration).
            </p>
          </div>

          <Button type="button" variant="primary" size="sm" onClick={handleOpenAdd}>
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Product Requirement
          </Button>
        </div>

        {/* BOM Items Table */}
        <div className="rounded-xl border border-[var(--border-color)] overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-app)] text-[var(--text-muted)] border-b border-[var(--border-color)] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Required Product</th>
                <th className="py-3 px-4">Consumption Quantity</th>
                <th className="py-3 px-4">Consumption Type</th>
                <th className="py-3 px-4">Estimated Unit Cost</th>
                <th className="py-3 px-4">Line Cost</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)] text-[var(--text-secondary)]">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[var(--text-muted)]">
                    No required products attached to this service yet. Add consumable bleach, developer, or oils to track gross service margin.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[var(--bg-app)] transition-colors">
                    <td className="py-3 px-4 font-bold text-[var(--text-primary)]">
                      {getProductName(item.productId)}
                    </td>

                    <td className="py-3 px-4 font-mono font-medium">
                      {item.quantityPerService} {item.unit}
                    </td>

                    <td className="py-3 px-4">
                      {item.isMandatory ? (
                        <Badge variant="primary" size="xs">
                          Mandatory (Auto-deducted)
                        </Badge>
                      ) : (
                        <Badge variant="outline" size="xs">
                          Optional (Situational)
                        </Badge>
                      )}
                    </td>

                    <td className="py-3 px-4 font-mono text-[var(--text-muted)]">
                      ₹{item.unitCost}/{item.unit}
                    </td>

                    <td className="py-3 px-4 font-mono font-bold text-rose-500">
                      ₹{item.estimatedLineCost}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-primary-500 hover:bg-primary-500/10 transition-colors"
                          title="Edit quantity"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(item.id)}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Remove product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT MODAL */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Product Requirement' : 'Add Required Product to Service'}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editingId && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--text-primary)]">
                Select Product from Catalog *
              </label>
              <CustomSelector
                options={sampleProductOptions}
                value={form.productId}
                onChange={(val) => setForm((prev) => ({ ...prev, productId: val }))}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Quantity Consumed *"
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              maxLength={9}
              value={form.quantityPerService}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  quantityPerService: sanitizeDecimalInput(e.target.value),
                }))
              }
              error={
                form.quantityPerService
                  ? validateProductQuantity(form.quantityPerService)
                  : ''
              }
              required
            />

            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--text-primary)]">
                Unit of Measurement *
              </label>
              <CustomSelector
                options={unitOptions}
                value={form.unit}
                onChange={(val) => setForm((prev) => ({ ...prev, unit: val }))}
              />
            </div>
          </div>

          <Toggle
            label="Mandatory Consumption"
            description="Mandatory products are automatically logged into inventory consumption upon service checkout. Optional products are added only when extra volume is consumed."
            checked={form.isMandatory}
            onChange={(val) => setForm((prev) => ({ ...prev, isMandatory: val }))}
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={addMutation.isPending || updateMutation.isPending}
            >
              {editingId ? 'Save Changes' : 'Add to BOM'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDeleteConfirm}
        title="Remove Required Product"
        message="Are you sure you want to remove this product from the service Bill of Materials?"
        confirmText="Remove Product"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};
