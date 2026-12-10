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

/** Carte épurée avec typographie lisible et harmonieuse : toute la carte est cliquable. */
export const ArtisanCard: React.FC<ArtisanCardProps> = ({ artisan, currentCurrency, distanceKm, onOpenProfile }) => {
  const district = artisan.address.split(',').slice(-2, -1)[0]?.replace('Quartier', '').trim() || artisan.city;
  const houseName = artisan.name.split('—')[0].trim();
  const displayImg = artisan.coverImage || artisan.instagramFeed[0]?.image;

  return (
    <button onClick={() => onOpenProfile(artisan)} className="group text-left w-full">
      {displayImg ? (
        <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-line">
          <img src={displayImg} alt={houseName} loading="lazy" className="w-full h-full object-cover img-zoom" />
          {artisan.verified && (
            <span className="absolute top-3 left-3 bg-white/95 text-ink text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-trust" /> Vérifié
            </span>
          )}
        </div>
      ) : (
        <div className="relative rounded-3xl border border-line bg-white p-6 flex flex-col justify-between min-h-[150px] group-hover:border-ink transition">
          <div className="flex items-center justify-between gap-2">
            <span className="w-11 h-11 rounded-2xl bg-ink text-saffron flex items-center justify-center font-editorial italic text-2xl font-bold">
              {houseName[0] || 'S'}
            </span>
            {artisan.verified && (
              <span className="verified-badge">
                <ShieldCheck className="w-3.5 h-3.5" /> Vérifié
              </span>
            )}
          </div>
          <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted">
            {CAT_LABEL[artisan.category]} · {district}
          </div>
        </div>
      )}
      <div className="mt-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-bold text-lg leading-snug truncate group-hover:underline underline-offset-4">{houseName}</h3>
          <p className="text-sm text-muted flex items-center gap-1.5 mt-1">
            <span className="font-medium text-ink-2">{CAT_LABEL[artisan.category]}</span> · <MapPin className="w-3.5 h-3.5" /> {district}
            {typeof distanceKm === 'number' && ` · ${distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}`}
          </p>
        </div>
        <span className="flex items-center gap-1 text-sm font-bold shrink-0 mt-0.5">
          <Star className="w-4 h-4 fill-ink" /> {artisan.rating.toFixed(1)}
        </span>
      </div>
      <p className="mt-1.5 text-[15px]">
        <span className="text-muted">Dès </span>
        <span className="font-extrabold">{formatPrice(artisan.basePriceEUR, currentCurrency)}</span>
      </p>
    </button>
  );
};
