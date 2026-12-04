import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card } from '../../../components/shared/Card';
import { Button } from '../../../components/shared/Button';
import { Skeleton } from '../../../components/shared/Skeleton';
import { ErrorMessage } from '../../../components/shared/ErrorMessage';
import { useServicePackageDetail } from '../hooks/useServicePackages';
import { PackageEditForm } from '../components/PackageEditModal';

export default function PackageEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: pkg, isLoading, isError, error, refetch } = useServicePackageDetail(id);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-12 w-56 rounded-xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !pkg) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <ErrorMessage
          message={
            error?.response?.data?.error?.message ||
            error?.response?.data?.message ||
            'Unable to load service package for editing.'
          }
          onRetry={refetch}
        />
        <Button type="button" variant="secondary" onClick={() => navigate('/service-packages')}>
          Back to Catalog
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => navigate(`/service-packages/${id}`)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-primary-500 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Package Details
        </button>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Edit Service Package</h1>
      </div>

      <Card>
        <PackageEditForm
          key={pkg.id}
          pkg={pkg}
          showActions
          onCancel={() => navigate(`/service-packages/${id}`)}
          onSuccess={() => navigate(`/service-packages/${id}`)}
        />
      </Card>
    </div>
  );
}
