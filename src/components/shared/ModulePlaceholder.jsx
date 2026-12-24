import Card from './Card';
import PageHeader from '../layout/PageHeader/PageHeader';

export default function ModulePlaceholder({ title, description, icon: Icon }) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <Card>
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary-500/15 text-primary-500 flex items-center justify-center mb-4">
            <Icon size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">{title}</h2>
          <p className="text-sm text-slate-500 dark:text-[#8E7A86] max-w-md">
            {description || 'This feature module is ready for business logic integration.'}
          </p>
        </div>
      </Card>
    </div>
  );
}
