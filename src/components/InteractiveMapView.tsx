import React, { useState } from 'react';
import { Artisan, Currency, Category } from '../types';
import { formatPrice } from '../utils/currency';
import { formatDistance } from '../utils/geo';
import {
  MapPin,
  Star,
  Navigation,
  Compass,
  CheckCircle,
  Phone,
  MessageSquare,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

interface InteractiveMapViewProps {
  artisans: Artisan[];
  currentCurrency: Currency;
  userCoords: { lat: number; lng: number } | null;
  onSelectArtisan: (artisan: Artisan) => void;
  onOpenChat: (artisan: Artisan) => void;
  onOpenWhatsApp: (artisan: Artisan) => void;
}

export const InteractiveMapView: React.FC<InteractiveMapViewProps> = ({
  artisans,
  currentCurrency,
  userCoords,
  onSelectArtisan,
  onOpenChat,
  onOpenWhatsApp,
}) => {
  const [selectedPin, setSelectedPin] = useState<Artisan | null>(artisans[0] || null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<Category | 'all'>('all');

  const filtered = activeCategoryFilter === 'all'
    ? artisans
    : artisans.filter((a) => a.category === activeCategoryFilter);

  // Approximate relative positioning on interactive Paris / Urban Canvas
  // Center: ~48.86, 2.34
  const centerLat = userCoords?.lat || 6.15;
  const centerLng = userCoords?.lng || 1.21;

  const getPinStyle = (artisan: Artisan) => {
    // Project lat/lng to percentage offset
    const dLat = (artisan.coordinates.lat - centerLat) * 600;
    const dLng = (artisan.coordinates.lng - centerLng) * 600;

    const left = Math.min(Math.max(50 + dLng, 12), 88);
    const top = Math.min(Math.max(50 - dLat, 12), 88);

    return { left: `${left}%`, top: `${top}%` };
  };

  return (
    <div className="relative w-full rounded-3xl overflow-hidden bg-[#201D1A] border border-[#3E352F] shadow-2xl flex flex-col h-[580px]">
      {/* Map Header Controls */}
      <div className="absolute top-4 inset-x-4 z-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pointer-events-none">
        <div className="bg-[#0E0E0C]/90 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 text-white shadow-lg pointer-events-auto flex items-center gap-2">
          <Navigation className="w-4 h-4 text-[#0F7A4C]" />
          <div>
            <span className="text-xs font-semibold block">Carte Interactive des Ateliers</span>
            <span className="text-[10px] text-[#C5B8AD]">
              {userCoords ? '📍 Position GPS client active' : '📍 Repère urbain Lomé'} · {filtered.length} artisans
            </span>
          </div>
        </div>

        {/* Category Pills on Map */}
        <div className="bg-[#0E0E0C]/90 backdrop-blur-md p-1.5 rounded-2xl border border-white/10 shadow-lg pointer-events-auto flex items-center gap-1 overflow-x-auto">
          {[
            { id: 'all', label: 'Tous' },
            { id: 'couture', label: '✂️ Couture' },
            { id: 'coiffure', label: '💇🏽‍♀️ Coiffure' },
            { id: 'maquillage', label: '💄 Makeup' },
            { id: 'barbier', label: '💈 Barbier' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategoryFilter(cat.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                activeCategoryFilter === cat.id
                  ? 'bg-[#0F7A4C] text-white font-semibold'
                  : 'text-[#D0C2B6] hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stylized Visual Map Canvas */}
      <div className="relative flex-1 w-full h-full overflow-hidden bg-[#1E1B18]">
        {/* Subtle Map Grid lines */}
        <div className="absolute inset-0 bg-[radial-gradient(#3E352F_1px,transparent_1px)] [background-size:32px_32px] opacity-40"></div>

        {/* Concentric distance radar rings around user center */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] rounded-full border border-dashed border-[#0F7A4C]/20 pointer-events-none"></div>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full border border-dashed border-white/10 pointer-events-none"></div>

        {/* User GPS Center Pin */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center pointer-events-none">
          <div className="relative">
            <div className="w-5 h-5 rounded-full bg-sky-500 border-2 border-white shadow-lg animate-pulse"></div>
            <div className="absolute -inset-2 rounded-full bg-sky-400/30 animate-ping"></div>
          </div>
          <span className="text-[10px] font-bold text-white bg-black/70 px-2 py-0.5 rounded-full mt-1">
            Vous êtes ici
          </span>
        </div>

        {/* Artisan Markers */}
        {filtered.map((artisan) => {
          const isSelected = selectedPin?.id === artisan.id;
          const pos = getPinStyle(artisan);

          return (
            <div
              key={artisan.id}
              style={{ left: pos.left, top: pos.top }}
              onClick={() => setSelectedPin(artisan)}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-15 cursor-pointer group transition-all"
            >
              <div
                className={`relative flex items-center justify-center rounded-full transition-all duration-300 bg-[#0E0E0C] text-[#FFC21A] font-bold ${
                  isSelected
                    ? 'w-14 h-14 ring-4 ring-[#0F7A4C] scale-110 shadow-2xl'
                    : 'w-11 h-11 ring-2 ring-white/60 hover:scale-110 shadow-lg'
                }`}
              >
                {artisan.avatar ? (
                  <img
                    src={artisan.avatar}
                    alt={artisan.name}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <span className="text-sm">{artisan.name[0] || 'S'}</span>
                )}
                <span className="absolute -bottom-1 -right-1 text-xs">
                  {artisan.category === 'couture'
                    ? '✂️'
                    : artisan.category === 'coiffure'
                    ? '💇🏽‍♀️'
                    : artisan.category === 'maquillage'
                    ? '💄'
                    : '💈'}
                </span>
              </div>

              {/* Pin tooltip label */}
              <div
                className={`absolute top-full left-1/2 -translate-x-1/2 mt-1 whitespace-nowrap text-[10px] font-semibold px-2 py-0.5 rounded-md shadow-md transition-all ${
                  isSelected
                    ? 'bg-[#0F7A4C] text-white opacity-100'
                    : 'bg-[#0E0E0C]/90 text-[#D8CCC4] opacity-0 group-hover:opacity-100'
                }`}
              >
                {artisan.name.split('—')[0]}
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Artisan Floating Summary Card */}
      {selectedPin && (
        <div className="absolute bottom-4 inset-x-4 sm:inset-x-auto sm:right-4 sm:max-w-md z-30 bg-[#F6F4EF] rounded-2xl p-4 border border-[#E6E2D9] shadow-2xl animate-fadeIn text-[#0E0E0C]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              {selectedPin.avatar ? (
                <img
                  src={selectedPin.avatar}
                  alt={selectedPin.name}
                  className="w-12 h-12 rounded-xl object-cover border border-[#0F7A4C]"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#0E0E0C] text-[#FFC21A] border border-[#0F7A4C] flex items-center justify-center font-bold text-lg shrink-0">
                  {selectedPin.name[0] || 'S'}
                </div>
              )}
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-serif-heading font-semibold text-sm text-[#0E0E0C]">
                    {selectedPin.name}
                  </h4>
                  {selectedPin.verified && (
                    <CheckCircle className="w-3.5 h-3.5 text-[#0F7A4C]" />
                  )}
                </div>
                <p className="text-[11px] text-[#786D65] line-clamp-1">
                  {selectedPin.address}
                </p>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#0B5A38] mt-0.5">
                  <span className="flex items-center gap-0.5">
                    <Star className="w-3 h-3 fill-[#0F7A4C] text-[#0F7A4C]" />
                    <span>{selectedPin.rating.toFixed(1)}</span>
                  </span>
                  <span>·</span>
                  <span>À partir de {formatPrice(selectedPin.basePriceEUR, currentCurrency)}</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedPin(null)}
              className="text-[#9C9086] hover:text-[#0E0E0C] text-xs font-bold p-1"
            >
              ✕
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-[#E8DFD6]">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${selectedPin.address}, ${selectedPin.city}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-lg bg-[#E7F4ED] border border-[#E6E2D9] text-[11px] font-semibold text-[#0B5A38] hover:bg-[#F5E2D4] flex items-center gap-1 transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Itinéraire</span>
            </a>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onOpenWhatsApp(selectedPin)}
                className="p-1.5 rounded-lg bg-[#25D366] text-white hover:bg-[#20BA5A] transition-colors"
                title="WhatsApp"
              >
                <Phone className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => onOpenChat(selectedPin)}
                className="p-1.5 rounded-lg bg-[#0E0E0C] text-white hover:bg-[#0F7A4C] transition-colors"
                title="Chat in-app"
              >
                <MessageSquare className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => onSelectArtisan(selectedPin)}
                className="px-3 py-1.5 rounded-lg bg-[#0F7A4C] hover:bg-[#0B5A38] text-white text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <span>Profil</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
