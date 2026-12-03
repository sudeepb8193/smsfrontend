import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/shared/Modal';
import { Input } from '../../../components/shared/Input';
import { Button } from '../../../components/shared/Button';
import {
  sanitizeDecimalInput,
  validatePrice,
} from '../utils/serviceValidation';

export const QuickEditPriceModal = ({
  isOpen,
  onClose,
  service,
  onSave,
  isLoading = false,
}) => {
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (service) {
      setPrice(service.basePriceAmount ? String(service.basePriceAmount) : '');
      setError('');
    }
  }, [service, isOpen]);

  const handleChange = (e) => {
    const cleaned = sanitizeDecimalInput(e.target.value);
    setPrice(cleaned);
    setError(cleaned ? validatePrice(cleaned, 'Base price') : '');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationError = validatePrice(price, 'Base price');
    if (validationError) {
      setError(validationError);
      return;
    }
    onSave(service.id, Number(price));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Quick Edit Price: ${service?.name || ''}`}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-[var(--text-muted)]">
          Update the organization-wide base price for this service. Branches using custom overrides will continue using their overrides.
        </p>

        <Input
          label="Base Price (₹) *"
          type="text"
          inputMode="decimal"
          placeholder="0.00"
          maxLength={11}
          value={price}
          onChange={handleChange}
          error={error}
          helperText={!error ? 'Maximum allowed amount is ₹99,999,999.99' : undefined}
          autoFocus
        />

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isLoading}>
            Save Price
          </Button>
        </div>
      </form>
    </Modal>
  );
};
