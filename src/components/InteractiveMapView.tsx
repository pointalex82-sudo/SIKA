import React, { useMemo, useState } from 'react';
import { Artisan, Category, Currency } from '../types';
import { formatPrice } from '../utils/currency';
import {
  ArrowRight,
  ExternalLink,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  ShieldCheck,
  Star,
} from 'lucide-react';

interface InteractiveMapViewProps {
  artisans: Artisan[];
  currentCurrency: Currency;
  userCoords: { lat: number; lng: number } | null;
  onSelectArtisan: (artisan: Artisan) => void;
  onOpenChat: (artisan: Artisan) => void;
  onOpenWhatsApp: (artisan: Artisan) => void;
}

const CATS: { id: Category | 'all'; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'couture', label: 'Couture' },
  { id: 'coiffure', label: 'Coiffure' },
  { id: 'maquillage', label: 'Make-up' },
  { id: 'barbier', label: 'Barbier' },
];

export const InteractiveMapView: React.FC<InteractiveMapViewProps> = ({
  artisans,
  currentCurrency,
  userCoords,
  onSelectArtisan,
  onOpenChat,
  onOpenWhatsApp,
}) => {
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<Category | 'all'>('all');

  const filtered = useMemo(
    () =>
      activeCategoryFilter === 'all'
        ? artisans
        : artisans.filter((a) => a.category === activeCategoryFilter),
    [artisans, activeCategoryFilter]
  );

  const [selectedId, setSelectedId] = useState<string>(artisans[0]?.id || '');
  const selectedPin = filtered.find((a) => a.id === selectedId) || filtered[0] || null;

  const lat = selectedPin?.coordinates.lat || userCoords?.lat || 6.1375;
  const lng = selectedPin?.coordinates.lng || userCoords?.lng || 1.2123;
  const delta = 0.015;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}&layer=mapnik&marker=${lat}%2C${lng}`;

  return (
    <div className="rounded-3xl bg-white border border-[#E0E0DB] overflow-hidden shadow-xs flex flex-col lg:flex-row min-h-[560px]">
      {/* Colonne gauche : Filtres + liste des Maisons */}
      <div className="lg:w-[360px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E0E0DB] flex flex-col bg-[#F4F4F2]/60">
        <div className="p-4 border-b border-[#E0E0DB] bg-white space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E1F21]">
            <Navigation className="w-4 h-4 text-[#B5945B]" />
            <span>Carte de Lomé · {filtered.length} adresse(s)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATS.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategoryFilter(cat.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                  activeCategoryFilter === cat.id
                    ? 'bg-[#232426] text-white'
                    : 'bg-[#F4F4F2] text-[#66686D] hover:text-[#1E1F21] border border-[#E0E0DB]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto max-h-[300px] lg:max-h-[480px] divide-y divide-[#E0E0DB]">
          {filtered.map((a) => {
            const active = selectedPin?.id === a.id;
            const houseName = a.name.split('—')[0].trim();
            return (
              <button
                key={a.id}
                onClick={() => setSelectedId(a.id)}
                className={`w-full text-left p-4 transition flex items-start gap-3 ${
                  active ? 'bg-white border-l-2 border-l-[#B5945B]' : 'hover:bg-white/70'
                }`}
              >
                {a.avatar ? (
                  <img src={a.avatar} alt={houseName} className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[#E0E0DB]" />
                ) : (
                  <span className="w-10 h-10 rounded-xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-lg font-bold shrink-0">
                    {houseName[0] || 'S'}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#1E1F21] truncate">{houseName}</span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#1E1F21] shrink-0">
                      <Star className="w-3 h-3 fill-[#B5945B] text-[#B5945B]" /> {a.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-[#66686D] truncate mt-0.5">{a.address}</p>
                  <div className="text-xs font-semibold text-[#1E1F21] mt-1">
                    Dès {formatPrice(a.basePriceEUR, currentCurrency)}
                  </div>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="p-8 text-center text-sm text-[#66686D]">Aucune Maison dans cette catégorie.</p>
          )}
        </div>
      </div>

      {/* Colonne droite : Vraie carte OpenStreetMap + fiche flottante */}
      <div className="relative flex-1 min-h-[420px] bg-[#EAEAE6] flex flex-col">
        <iframe
          title={`Carte OpenStreetMap — ${selectedPin?.name || 'Lomé'}`}
          src={osmEmbedUrl}
          className="w-full h-full flex-1 border-0 grayscale-[20%] contrast-[1.02]"
          loading="lazy"
        />

        {selectedPin && (
          <div className="absolute bottom-4 inset-x-4 sm:left-auto sm:right-4 sm:w-[380px] z-20 bg-white/96 backdrop-blur-md rounded-2xl p-4 border border-[#E0E0DB] shadow-xl">
            <div className="flex items-start gap-3">
              {selectedPin.avatar ? (
                <img
                  src={selectedPin.avatar}
                  alt={selectedPin.name}
                  className="w-12 h-12 rounded-xl object-cover border border-[#E0E0DB] shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-xl font-bold shrink-0">
                  {selectedPin.name[0] || 'S'}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h4 className="font-bold text-sm text-[#1E1F21] truncate">
                    {selectedPin.name.split('—')[0].trim()}
                  </h4>
                  {selectedPin.verified && <ShieldCheck className="w-3.5 h-3.5 text-[#B5945B] shrink-0" />}
                </div>
                <p className="text-xs text-[#66686D] flex items-center gap-1 mt-0.5 truncate">
                  <MapPin className="w-3 h-3 text-[#B5945B] shrink-0" />
                  <span className="truncate">{selectedPin.address}</span>
                </p>
                <div className="text-xs font-semibold text-[#1E1F21] mt-1">
                  Dès {formatPrice(selectedPin.basePriceEUR, currentCurrency)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 mt-3.5 pt-3 border-t border-[#ECECE7]">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${selectedPin.coordinates.lat},${selectedPin.coordinates.lng}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-full bg-[#F4F4F2] border border-[#E0E0DB] text-xs font-medium text-[#1E1F21] hover:border-[#232426] flex items-center gap-1 transition"
              >
                <ExternalLink className="w-3 h-3" /> Itinéraire
              </a>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onOpenWhatsApp(selectedPin)}
                  className="p-2 rounded-full bg-[#F4F4F2] border border-[#E0E0DB] text-[#1E1F21] hover:border-[#232426] transition"
                  title="WhatsApp"
                >
                  <Phone className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onOpenChat(selectedPin)}
                  className="p-2 rounded-full bg-[#F4F4F2] border border-[#E0E0DB] text-[#1E1F21] hover:border-[#232426] transition"
                  title="Discuter"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onSelectArtisan(selectedPin)}
                  className="px-3.5 py-1.5 rounded-full bg-[#232426] hover:bg-[#35373A] text-white text-xs font-semibold flex items-center gap-1 transition"
                >
                  <span>Voir</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
