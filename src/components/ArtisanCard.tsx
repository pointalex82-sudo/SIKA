import React from 'react';
import { Artisan, Category, Currency } from '../types';
import { formatPrice } from '../utils/currency';
import { MapPin, ShieldCheck, Star } from 'lucide-react';

interface ArtisanCardProps {
  artisan: Artisan;
  currentCurrency: Currency;
  distanceKm?: number;
  onOpenProfile: (artisan: Artisan) => void;
}

const CAT_LABEL: Record<Category, string> = {
  couture: 'Couture',
  coiffure: 'Coiffure',
  maquillage: 'Make-up',
  barbier: 'Barbier',
};

/** Carte application lumineuse et professionnelle (Blanc, Émeraude Royal & accent doré). */
export const ArtisanCard: React.FC<ArtisanCardProps> = ({ artisan, currentCurrency, distanceKm, onOpenProfile }) => {
  const district = artisan.address.split(',').slice(-2, -1)[0]?.replace('Quartier', '').trim() || artisan.city;
  const houseName = artisan.name.split('—')[0].trim();
  const displayImg = artisan.coverImage || artisan.instagramFeed[0]?.image;

  return (
    <button
      onClick={() => onOpenProfile(artisan)}
      className="group text-left w-full rounded-3xl bg-white border border-line p-3 shadow-xs hover:shadow-xl hover:-translate-y-0.5 hover:border-[#0D7A5F]/60 transition-all duration-300"
    >
      {displayImg ? (
        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-trust-soft">
          <img src={displayImg} alt={houseName} loading="lazy" className="w-full h-full object-cover img-zoom" />
          {artisan.verified && (
            <span className="absolute top-3 left-3 bg-white/95 text-ink text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0D7A5F]" /> Vérifié
            </span>
          )}
        </div>
      ) : (
        <div className="relative rounded-2xl bg-gradient-to-br from-[#E6F6F1] via-[#D8F1E9] to-[#EDF9F5] p-5 flex flex-col justify-between min-h-[156px] overflow-hidden border border-[#C6E6DC]">
          <div className="pointer-events-none absolute -right-8 -top-8 w-32 h-32 rounded-full bg-[#0D7A5F]/10" />

          <div className="relative flex items-center justify-between gap-2">
            <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0D7A5F] to-[#139E7C] text-white flex items-center justify-center font-editorial italic text-2xl font-bold shadow-sm">
              {houseName[0] || 'S'}
            </span>
            {artisan.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white text-[#0D7A5F] border border-[#C6E6DC] text-[11px] font-bold px-3 py-1 shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0D7A5F]" /> Vérifié
              </span>
            )}
          </div>

          <div className="relative mt-5">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D7A5F]">
              {CAT_LABEL[artisan.category]} · {district}
            </div>
            <div className="text-lg font-extrabold leading-snug line-clamp-1 mt-0.5 text-ink">
              {houseName}
            </div>
          </div>
        </div>
      )}

      <div className="px-1.5 pt-3.5 pb-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-base leading-snug truncate group-hover:text-[#0D7A5F] transition-colors">
              {houseName}
            </h3>
            <p className="text-xs text-muted flex items-center gap-1.5 mt-1">
              <span className="font-semibold px-2.5 py-0.5 rounded-full text-[11px] bg-trust-soft text-[#0D7A5F]">
                {CAT_LABEL[artisan.category]}
              </span>
              <MapPin className="w-3.5 h-3.5 text-[#0D7A5F] shrink-0" />
              <span className="truncate">{district}</span>
              {typeof distanceKm === 'number' &&
                ` · ${distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}`}
            </p>
          </div>
          <span className="flex items-center gap-1 text-sm font-bold shrink-0 mt-0.5 text-ink">
            <Star className="w-4 h-4 fill-[#F2B705] text-[#F2B705]" /> {artisan.rating.toFixed(1)}
          </span>
        </div>

        <p className="mt-2.5 pt-2.5 border-t border-line/80 text-sm flex items-center justify-between">
          <span className="text-muted text-xs">À partir de</span>
          <span className="font-extrabold text-[#0D7A5F]">{formatPrice(artisan.basePriceEUR, currentCurrency)}</span>
        </p>
      </div>
    </button>
  );
};
