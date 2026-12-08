import React, { useState, useMemo } from 'react';
import {
  Scissors,
  Sparkles,
  Flower2,
  Leaf,
  Droplets,
  Brush,
  Palette,
  Flame,
  Eye,
  Smile,
  Sun,
  Heart,
  Gem,
  Crown,
  Feather,
  Footprints,
  Hand,
  Search,
  Check,
  HelpCircle,
  Armchair,
  DoorOpen,
  BedDouble,
  Cpu,
  Bath,
  Waves,
  Zap,
  Boxes,
  Sofa,
  LampDesk,
} from 'lucide-react';

/**
 * Master catalog of salon-relevant icon keys mapped to Lucide icon components
 * and searchable metadata keywords.
 */
export const SALON_ICON_CATALOG = [
  { key: 'scissors', label: 'Scissors / Shears', icon: Scissors, category: 'Hair', keywords: ['cut', 'hair', 'trim', 'styling', 'barber'] },
  { key: 'brush', label: 'Color Brush', icon: Brush, category: 'Hair', keywords: ['color', 'dye', 'balayage', 'highlight', 'bleach'] },
  { key: 'droplets', label: 'Hydration / Wash', icon: Droplets, category: 'Hair', keywords: ['shampoo', 'wash', 'hydrate', 'moisture', 'rinse'] },
  { key: 'sparkles', label: 'Glow / Glamour', icon: Sparkles, category: 'Beauty', keywords: ['beauty', 'glamour', 'glow', 'highlight', 'special'] },
  { key: 'flower', label: 'Floral / Facial', icon: Flower2, category: 'Skin', keywords: ['facial', 'botanical', 'skin', 'cleanse', 'herbal'] },
  { key: 'leaf', label: 'Organic / Spa Leaf', icon: Leaf, category: 'Spa', keywords: ['spa', 'organic', 'natural', 'ayurveda', 'detox'] },
  { key: 'flame', label: 'Hot Therapy', icon: Flame, category: 'Spa', keywords: ['hot stone', 'sauna', 'steam', 'warm', 'therapy'] },
  { key: 'palette', label: 'Makeup Palette', icon: Palette, category: 'Makeup', keywords: ['makeup', 'artistry', 'foundation', 'eyeshadow', 'contour'] },
  { key: 'eye', label: 'Lashes & Brows', icon: Eye, category: 'Eyes', keywords: ['lashes', 'brows', 'tinting', 'microblading', 'eyes'] },
  { key: 'hand', label: 'Manicure / Nails', icon: Hand, category: 'Nails', keywords: ['manicure', 'nail art', 'gel', 'acrylic', 'hands'] },
  { key: 'footprints', label: 'Pedicure / Feet', icon: Footprints, category: 'Nails', keywords: ['pedicure', 'feet', 'reflexology', 'foot care', 'callus'] },
  { key: 'feather', label: 'Delicate / Waxing', icon: Feather, category: 'Body', keywords: ['waxing', 'threading', 'gentle', 'laser', 'epilation'] },
  { key: 'sun', label: 'Tan / Sunshine', icon: Sun, category: 'Skin', keywords: ['tanning', 'bronze', 'glow', 'sun', 'brightening'] },
  { key: 'heart', label: 'Bridal & Wellness', icon: Heart, category: 'Packages', keywords: ['bridal', 'groom', 'wellness', 'love', 'pamper'] },
  { key: 'crown', label: 'VIP / Luxury', icon: Crown, category: 'Luxury', keywords: ['vip', 'royal', 'luxury', 'premium', 'executive'] },
  { key: 'gem', label: 'Diamond / Peels', icon: Gem, category: 'Luxury', keywords: ['diamond', 'microdermabrasion', 'crystals', 'exquisite'] },
  { key: 'smile', label: 'Smile / Esthetics', icon: Smile, category: 'Face', keywords: ['smile', 'face', 'teeth', 'whitening', 'express'] },
];

/**
 * Universal icon renderer for category cards, tree nodes, and preview panes.
 */
export const renderCategoryIcon = (iconKey, className = 'w-5 h-5') => {
  const match = SALON_ICON_CATALOG.find((item) => item.key === iconKey);
  if (match) {
    const IconComponent = match.icon;
    return <IconComponent className={className} />;
  }
  // Fallback to Scissors if iconKey is not recognized
  return <Scissors className={className} />;
};

/**
 * Curated catalog of physical salon resource icons for Module 14 (Resource Management).
 */
export const RESOURCE_ICON_CATALOG = [
  { key: 'armchair', label: 'Styling Chair', icon: Armchair, category: 'Chair', keywords: ['chair', 'styling', 'seat', 'station', 'barber'] },
  { key: 'door-open', label: 'Treatment Room', icon: DoorOpen, category: 'Room', keywords: ['room', 'cabin', 'suite', 'private', 'door'] },
  { key: 'bed', label: 'Spa Bed', icon: BedDouble, category: 'Bed', keywords: ['bed', 'spa', 'massage', 'facial', 'table'] },
  { key: 'palette', label: 'Makeup Station', icon: Palette, category: 'Makeup', keywords: ['makeup', 'vanity', 'artistry', 'mirror', 'station'] },
  { key: 'cpu', label: 'Laser / Device', icon: Cpu, category: 'Equipment', keywords: ['laser', 'machine', 'equipment', 'device', 'tech'] },
  { key: 'zap', label: 'Electro / Laser', icon: Zap, category: 'Equipment', keywords: ['laser', 'ipl', 'device', 'therapy', 'power'] },
  { key: 'bath', label: 'Wash / Hydro Basin', icon: Bath, category: 'Equipment', keywords: ['wash', 'shampoo', 'basin', 'hydro', 'bath'] },
  { key: 'waves', label: 'Steam / Sauna', icon: Waves, category: 'Room', keywords: ['steam', 'sauna', 'jacuzzi', 'hydrotherapy'] },
  { key: 'sofa', label: 'Lounge / Pedicure', icon: Sofa, category: 'Chair', keywords: ['pedicure', 'bench', 'lounge', 'sofa', 'seating'] },
  { key: 'lamp-desk', label: 'Nail / Lamp Desk', icon: LampDesk, category: 'Makeup', keywords: ['nail', 'manicure', 'desk', 'lamp', 'table'] },
  { key: 'sun', label: 'Tanning / UV Pod', icon: Sun, category: 'Equipment', keywords: ['tan', 'uv', 'light', 'pod', 'led'] },
  { key: 'sparkles', label: 'VIP Suite', icon: Sparkles, category: 'Room', keywords: ['vip', 'bridal', 'suite', 'luxury', 'room'] },
  { key: 'scissors', label: 'Barber / Hair Bay', icon: Scissors, category: 'Chair', keywords: ['hair', 'cut', 'barber', 'bay'] },
  { key: 'boxes', label: 'General Resource', icon: Boxes, category: 'Other', keywords: ['other', 'general', 'asset', 'unit'] },
];

export const renderResourceIcon = (iconKey, category = 'other', className = 'w-5 h-5') => {
  const match = RESOURCE_ICON_CATALOG.find((item) => item.key === iconKey);
  if (match) {
    const IconComponent = match.icon;
    return <IconComponent className={className} />;
  }
  const categoryDefaults = {
    chair: Armchair,
    room: DoorOpen,
    bed: BedDouble,
    makeup_station: Palette,
    equipment: Cpu,
    other: Boxes,
  };
  const FallbackIcon = categoryDefaults[category] || Boxes;
  return <FallbackIcon className={className} />;
};

/**
 * Curated salon icon picker component.
 *
 * @param {Object} props
 * @param {string} props.value - Currently selected icon key
 * @param {Function} props.onChange - Selection change callback (newKey)
 * @param {Array} [props.catalog] - Optional custom icon catalog (defaults to SALON_ICON_CATALOG)
 * @param {string} [props.className] - Container class overrides
 */
export const IconPicker = ({
  value = 'scissors',
  onChange,
  catalog = SALON_ICON_CATALOG,
  className = '',
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const set = new Set(catalog.map((i) => i.category));
    return ['All', ...Array.from(set)];
  }, [catalog]);

  const filteredIcons = useMemo(() => {
    return catalog.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCategory) return false;

      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase().trim();
      return (
        item.key.includes(term) ||
        item.label.toLowerCase().includes(term) ||
        item.keywords.some((k) => k.includes(term))
      );
    });
  }, [catalog, searchTerm, selectedCategory]);

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Search Input & Category Filter Chips */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search icons (e.g. hair, facial, spa, nails, wax)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-primary-500 transition"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-primary-500 text-white font-semibold shadow-xs'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-color)] hover:bg-[var(--bg-card)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Curated Salon Icons */}
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto pr-1">
        {filteredIcons.map((item) => {
          const IconComp = item.icon;
          const isSelected = value === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onChange?.(item.key)}
              title={`${item.label} (${item.key})`}
              className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all text-center group cursor-pointer relative ${
                isSelected
                  ? 'bg-primary-500/10 border-primary-500 text-primary-600 dark:text-primary-400 ring-2 ring-primary-500/20 font-semibold shadow-xs'
                  : 'bg-[var(--bg-surface)] border-[var(--border-color)] hover:border-primary-500/40 hover:bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <IconComp
                className={`w-5 h-5 mb-1.5 transition-transform group-hover:scale-110 ${
                  isSelected ? 'text-primary-500' : 'text-[var(--text-secondary)] group-hover:text-primary-500'
                }`}
              />
              <span className="text-[10px] font-medium truncate w-full px-0.5">
                {item.key}
              </span>

              {isSelected && (
                <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-primary-500 text-white flex items-center justify-center shadow-xs">
                  <Check className="w-2.5 h-2.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {filteredIcons.length === 0 && (
        <div className="py-6 text-center text-xs text-[var(--text-muted)] flex flex-col items-center gap-1.5">
          <HelpCircle className="w-5 h-5 text-[var(--text-muted)] opacity-60" />
          No salon icons match "{searchTerm}"
        </div>
      )}
    </div>
  );
};

export default IconPicker;
