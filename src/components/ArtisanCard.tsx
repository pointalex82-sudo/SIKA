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

const CAT_STYLE: Record<Category, { label: string; gradient: string; badge: string; accent: string }> = {
  couture: {
    label: 'Couture',
    gradient: 'from-[#0B4F37] via-[#0F7A52] to-[#1D9A6C]',
    badge: 'bg-[#E0F5EC] text-[#0B4F37]',
    accent: 'bg-[#FFC21A] text-[#121614]',
  },
  coiffure: {
    label: 'Coiffure',
    gradient: 'from-[#9E3A1C] via-[#C8532A] to-[#E58A3C]',
    badge: 'bg-[#FFE8DB] text-[#9E3A1C]',
    accent: 'bg-[#FFF3D6] text-[#9E3A1C]',
  },
  maquillage: {
    label: 'Make-up',
    gradient: 'from-[#7A2048] via-[#B83B5E] to-[#E06482]',
    badge: 'bg-[#FDE4EC] text-[#8F2046]',
    accent: 'bg-[#FFC21A] text-[#121614]',
  },
  barbier: {
    label: 'Barbier',
    gradient: 'from-[#162447] via-[#1F4068] to-[#2E5B88]',
    badge: 'bg-[#E2ECFA] text-[#162447]',
    accent: 'bg-[#FFC21A] text-[#121614]',
  },
};

/** Carte vibrante et colorée par métier : toute la carte est cliquable. */
export const ArtisanCard: React.FC<ArtisanCardProps> = ({ artisan, currentCurrency, distanceKm, onOpenProfile }) => {
  const district = artisan.address.split(',').slice(-2, -1)[0]?.replace('Quartier', '').trim() || artisan.city;
  const houseName = artisan.name.split('—')[0].trim();
  const displayImg = artisan.coverImage || artisan.instagramFeed[0]?.image;
  const theme = CAT_STYLE[artisan.category] || CAT_STYLE.couture;

  return (
    <button
      onClick={() => onOpenProfile(artisan)}
      className="group text-left w-full rounded-3xl bg-white border border-line/90 p-3 shadow-xs hover:shadow-xl hover:-translate-y-0.5 hover:border-trust/50 transition-all duration-300"
    >
      {displayImg ? (
        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-line">
          <img src={displayImg} alt={houseName} loading="lazy" className="w-full h-full object-cover img-zoom" />
          {artisan.verified && (
            <span className="absolute top-3 left-3 bg-white/95 text-ink text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-trust" /> Vérifié
            </span>
          )}
        </div>
      ) : (
        <div
          className={`relative rounded-2xl bg-gradient-to-br ${theme.gradient} text-white p-5 flex flex-col justify-between min-h-[162px] overflow-hidden`}
        >
          {/* Accent décoratif chaleureux */}
          <div className="pointer-events-none absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -left-6 -bottom-10 w-28 h-28 rounded-full bg-[#FFC21A]/15" />

          <div className="relative flex items-center justify-between gap-2">
            <span
              className={`w-12 h-12 rounded-2xl ${theme.accent} flex items-center justify-center font-editorial italic text-2xl font-bold shadow-md`}
            >
              {houseName[0] || 'S'}
            </span>
            {artisan.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/95 text-ink text-xs font-bold px-3 py-1 shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-trust" /> Vérifié
              </span>
            )}
          </div>

          <div className="relative mt-5">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/80">
              {theme.label} · {district}
            </div>
            <div className="text-lg font-extrabold leading-snug line-clamp-1 mt-0.5 text-white">
              {houseName}
            </div>
          </div>
        </div>
      )}

      <div className="px-1.5 pt-3.5 pb-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-base leading-snug truncate group-hover:text-trust transition-colors">
              {houseName}
            </h3>
            <p className="text-xs text-muted flex items-center gap-1.5 mt-1">
              <span className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${theme.badge}`}>
                {theme.label}
              </span>
              <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" />
              <span className="truncate">{district}</span>
              {typeof distanceKm === 'number' &&
                ` · ${distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}`}
            </p>
          </div>
          <span className="flex items-center gap-1 text-sm font-bold shrink-0 mt-0.5 text-ink">
            <Star className="w-4 h-4 fill-[#FFC21A] text-[#E5A000]" /> {artisan.rating.toFixed(1)}
          </span>
        </div>

        <p className="mt-2.5 pt-2.5 border-t border-line/70 text-sm flex items-center justify-between">
          <span className="text-muted text-xs">À partir de</span>
          <span className="font-extrabold text-trust">{formatPrice(artisan.basePriceEUR, currentCurrency)}</span>
        </p>
      </div>
    </button>
  );
};
