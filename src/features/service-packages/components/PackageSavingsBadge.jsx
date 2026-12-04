import { AlertTriangle, Sparkles } from 'lucide-react';
import { Badge } from '../../../components/shared/Badge';
import { formatCurrency } from '../utils/packageValidation';

export function PackageSavingsBadge({ metrics, size = 'small', className = '' }) {
  if (!metrics) return null;

  const {
    savingsAmount = 0,
    savingsPercentage = 0,
    isCatalogLowerThanPackagePrice = false,
  } = metrics;

  if (isCatalogLowerThanPackagePrice) {
    return (
      <Badge
        variant="warning"
        size={size}
        className={className}
        title="Package price is higher than total individual catalog value"
      >
        <AlertTriangle className="w-3 h-3" />
        Above Catalog ({formatCurrency(Math.abs(savingsAmount))} premium)
      </Badge>
    );
  }

  if (savingsAmount <= 0) {
    return null;
  }

  return (
    <Badge variant="success" size={size} className={className}>
      <Sparkles className="w-3 h-3" />
      Save {formatCurrency(savingsAmount)} ({savingsPercentage}%)
    </Badge>
  );
}
