import { useEffect, useRef, useState } from 'react';
import { MapPin, Search, Loader2 } from 'lucide-react';
import { Input } from '../../../components/shared/Input';
import { fetchAddressDetails, fetchAddressSuggestions } from '../api/customersApi';

function createSessionToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

export default function AddressAutocompleteInput({
  countryCode = '',
  onSelectAddress,
  placeholder = 'Search street address via Google Places...',
}) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const sessionTokenRef = useRef('');

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      return undefined;
    }
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = createSessionToken();
    }
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await fetchAddressSuggestions(
          q,
          countryCode,
          sessionTokenRef.current,
        );
        const list = res?.predictions || res?.suggestions || res || [];
        setSuggestions(Array.isArray(list) ? list : []);
        setOpen(true);
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query, countryCode]);

  const handleQueryChange = (value) => {
    setQuery(value);
    if (value.trim().length < 3) {
      setSuggestions([]);
      setOpen(false);
    }
  };

  const handlePick = async (item) => {
    try {
      setLoading(true);
      const placeId = item.placeId || item.place_id;
      const details = await fetchAddressDetails(
        placeId,
        sessionTokenRef.current || createSessionToken(),
      );
      const d = details?.address || details || {};
      onSelectAddress?.({
        addressLine1: d.addressLine1 || d.streetAddress || item.description || '',
        addressLine2: d.addressLine2 || '',
        city: d.city || '',
        state: d.state || '',
        postalCode: d.postalCode || d.zipCode || '',
        countryCode: (d.countryCode || countryCode || 'IN').toUpperCase().slice(0, 2),
      });
      setQuery(item.description || d.addressLine1 || '');
      setOpen(false);
      sessionTokenRef.current = createSessionToken();
    } catch {
      setOpen(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        <Input
          label="Address Lookup (Optional)"
          value={query}
          icon={Search}
          onChange={(e) => handleQueryChange(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder={placeholder}
        />
        {loading && (
          <Loader2
            size={15}
            className="animate-spin absolute right-3 top-8 text-primary-500 pointer-events-none"
          />
        )}
      </div>

      {open && suggestions.length > 0 && (
        <div className="absolute z-40 mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-xl max-h-56 overflow-y-auto">
          {suggestions.map((item, idx) => (
            <button
              key={item.placeId || item.place_id || idx}
              type="button"
              onClick={() => handlePick(item)}
              className="w-full text-left px-3 py-2.5 text-xs hover:bg-primary-500/10 flex items-start gap-2 border-b last:border-b-0 border-[var(--border-color)]"
            >
              <MapPin size={14} className="text-primary-500 mt-0.5 shrink-0" />
              <span className="text-[var(--text-primary)]">
                {item.description || item.formattedAddress}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
