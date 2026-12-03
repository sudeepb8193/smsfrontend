import React, { useState, useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { Button } from '../../../components/shared/Button';

export const QuickEditStatusModal = ({
  isOpen,
  onClose,
  service,
  onSave,
  isLoading = false,
}) => {
  const [status, setStatus] = useState('active');

  useEffect(() => {
    if (service) {
      setStatus(service.status || 'active');
    }
  }, [service, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(service.id, status);
  };

  const statusOptions = [
    { value: 'active', label: 'Active (Available for booking & staff assignment)' },
    { value: 'inactive', label: 'Inactive (Temporarily hidden from catalog)' },
    { value: 'discontinued', label: 'Discontinued (Permanently blocked from new bookings & staff assignments)' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Update Status: ${service?.name || ''}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-bold text-[var(--text-primary)]">
            Service Status
          </label>
          <CustomSelector
            options={statusOptions}
            value={status}
            onChange={setStatus}
          />
        </div>

        {status === 'discontinued' && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Discontinued Notice:</strong> Setting this service to Discontinued will preserve all past appointment and billing history, but will immediately prevent new staff assignments and bookings.
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isLoading}>
            Update Status
          </Button>
        </div>
      </form>
    </Modal>
  );
};
