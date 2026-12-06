import { Sparkles, Package, Clock, ShoppingBag, ArrowRight } from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import { Button } from '../../../components/shared/Button';

export function AddonTypeSelectModal({ isOpen, onClose, onSelectType }) {
  const options = [
    {
      type: 'service_addon',
      title: 'Service Add-on',
      badge: 'Extends Appointment Time',
      description:
        'An extra service-like treatment added to a booking (e.g. Scalp Massage, Hair Wash, Express Booster). Requires duration in minutes.',
      icon: Sparkles,
      highlights: ['Mandatory duration (minutes)', 'Extends appointment slot', 'Configurable for online booking'],
    },
    {
      type: 'product_addon',
      title: 'Product Add-on',
      badge: 'Checkout / Retail Extra',
      description:
        'A small product upsell offered during booking or POS checkout (e.g. Premium Conditioner, Travel-size Hair Serum). Optional link to catalog product.',
      icon: Package,
      highlights: ['No appointment duration added', 'Optional catalog product link', 'Supports branch stock sync'],
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Select Add-on Type"
      size="large"
      footer={
        <div className="flex justify-end w-full">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-[var(--text-muted)]">
          Choose the type of add-on to create. Add-on type determines duration rules, product catalog linking, and stock synchronization behavior, and cannot be changed later.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {options.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.type}
                type="button"
                data-testid={`select-addon-type-${opt.type}`}
                onClick={() => onSelectType(opt.type)}
                className="group text-left p-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-app)] hover:border-primary-500 hover:bg-primary-500/5 transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                      {opt.badge}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] group-hover:text-primary-500 transition-colors">
                      {opt.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                      {opt.description}
                    </p>
                  </div>

                  <ul className="space-y-1.5 pt-1 text-xs text-[var(--text-secondary)]">
                    {opt.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        {opt.type === 'service_addon' ? (
                          <Clock className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                        ) : (
                          <ShoppingBag className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                        )}
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-end text-xs font-bold text-primary-500 gap-1">
                  <span>Continue with {opt.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}

export default AddonTypeSelectModal;
