import React from 'react';
import { Artisan, Currency } from '../types';
import { formatPrice } from '../utils/currency';
import { MapPin, ShieldCheck, Star } from 'lucide-react';

interface ArtisanCardProps {
  artisan: Artisan;
  currentCurrency: Currency;
  distanceKm?: number;
  onOpenProfile: (artisan: Artisan) => void;
}

const CAT_LABEL: Record<string, string> = {
  couture: 'Couture',
  coiffure: 'Coiffure',
  maquillage: 'Make-up',
  barbier: 'Barbier',
};

/** Carte épurée : toute la carte est cliquable, les actions sont sur la fiche de la Maison. */
export const ArtisanCard: React.FC<ArtisanCardProps> = ({ artisan, currentCurrency, distanceKm, onOpenProfile }) => {
  const district = artisan.address.split(',').slice(-2, -1)[0]?.replace('Quartier', '').trim() || artisan.city;
  const houseName = artisan.name.split('—')[0].trim();

  return (
    <button onClick={() => onOpenProfile(artisan)} className="group text-left w-full">
      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-line">
        <img src={artisan.coverImage} alt={houseName} loading="lazy" className="w-full h-full object-cover img-zoom" />
        {artisan.verified && (
          <span className="absolute top-2.5 left-2.5 bg-white/95 text-ink text-[11px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-trust" /> Vérifié
          </span>
        )}
      </div>
      <div className="mt-2.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-[15px] leading-snug truncate group-hover:underline underline-offset-4">{houseName}</h3>
          <p className="text-[13px] text-muted flex items-center gap-1 mt-0.5">
            {CAT_LABEL[artisan.category]} · <MapPin className="w-3 h-3" /> {district}
            {typeof distanceKm === 'number' && ` · ${distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}`}
          </p>
        </div>
        <span className="flex items-center gap-1 text-[13px] font-semibold shrink-0">
          <Star className="w-3 h-3 fill-ink" /> {artisan.rating.toFixed(1)}
        </span>
      </div>
      <p className="mt-1 text-[13px]">
        <span className="text-muted">Dès </span>
        <span className="font-semibold">{formatPrice(artisan.basePriceEUR, currentCurrency)}</span>
      </p>
    </button>
  );
};
