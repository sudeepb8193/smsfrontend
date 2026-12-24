import { Route } from 'react-router-dom';
import ModulePlaceholder from '../components/shared/ModulePlaceholder';
import {
  ShoppingBag,
  Boxes,
  Receipt,
  BarChart3,
  Settings as SettingsIcon,
} from 'lucide-react';

export const OperationsRoutes = [
  <Route key="products" path="/products" element={<ModulePlaceholder title="Product Catalog" description="Retail haircare and beauty products inventory." icon={ShoppingBag} />} />,
  <Route key="inventory" path="/inventory" element={<ModulePlaceholder title="Inventory & Stock" description="Stock levels, reorder alerts, and supplier logs." icon={Boxes} />} />,
  <Route key="billing" path="/billing" element={<ModulePlaceholder title="Billing & POS" description="Point-of-sale checkout, invoices, and payment processing." icon={Receipt} />} />,
  <Route key="reports" path="/reports" element={<ModulePlaceholder title="Business Reports" description="Revenue analytics, staff performance, and tax reports." icon={BarChart3} />} />,
  <Route key="settings" path="/settings" element={<ModulePlaceholder title="System Settings" description="General salon preferences, security policies, and scopes." icon={SettingsIcon} />} />,
];
