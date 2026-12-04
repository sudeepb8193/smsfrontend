import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card } from '../../../components/shared/Card';
import { PackageCreateForm } from '../components/PackageCreateModal';

export default function PackageCreateWizardPage() {
  const navigate = useNavigate();

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => navigate('/service-packages')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-primary-500 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Service Packages
        </button>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Create Service Package</h1>
        <p className="text-xs text-[var(--text-muted)]">
          Define bundle identity, assign included services & session quotas, and configure pricing & branch availability.
        </p>
      </div>

      <Card>
        <PackageCreateForm
          onCancel={() => navigate('/service-packages')}
          onSuccess={(created) => navigate(`/service-packages/${created.id}`)}
        />
      </Card>
    </div>
  );
}
