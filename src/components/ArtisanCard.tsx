import React from 'react';
import { Artisan, Category, Currency } from '../types';
import { formatPrice } from '../utils/currency';
import { ArrowUpRight, MapPin, ShieldCheck, Star } from 'lucide-react';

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

/** Carte Maison — Gris Minéral, Graphite & Or Brossé Mat (écrin éditorial valorisant même sans photo). */
export const ArtisanCard: React.FC<ArtisanCardProps> = ({ artisan, currentCurrency, distanceKm, onOpenProfile }) => {
  const district = artisan.address.split(',').slice(-2, -1)[0]?.replace('Quartier', '').trim() || artisan.city;
  const houseName = artisan.name.split('—')[0].trim();
  const displayImg = artisan.coverImage || artisan.instagramFeed[0]?.image;

  return (
    <button
      onClick={() => onOpenProfile(artisan)}
      className="group text-left w-full h-full flex flex-col rounded-[26px] bg-white border border-[#E0E0DB] overflow-hidden shadow-2xs hover:shadow-[0_14px_34px_rgba(35,36,38,0.08)] hover:-translate-y-0.5 hover:border-[#B5945B]/65 transition-all duration-300"
    >
      {/* Emplacement photo / écrin éditorial gris minéral & or brossé */}
      <div className="relative aspect-[4/3] w-full shrink-0 bg-[#EAEAE6] overflow-hidden border-b border-[#E0E0DB]">
        {displayImg ? (
          <img src={displayImg} alt={houseName} loading="lazy" className="w-full h-full object-cover img-zoom" />
        ) : (
          <div className="relative w-full h-full p-5 flex flex-col justify-between">
            {/* Filigrane architectural discret */}
            <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#D4D4CE]/80" />
            <span className="pointer-events-none absolute -right-3 -bottom-6 font-editorial italic text-[118px] leading-none text-[#1E1F21]/[0.045] select-none">
              {houseName[0] || 'S'}
            </span>

            <div className="h-6" />

            <div className="relative z-10 flex flex-col items-start gap-2.5">
              <div className="w-11 h-11 rounded-xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-2xl font-bold border border-[#B5945B]/40">
                {houseName[0] || 'S'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {artisan.specialties.slice(0, 2).map((spec) => (
                  <span
                    key={spec}
                    className="text-xs font-medium text-[#4A4C50] bg-white/88 border border-[#DCDCD6] px-2.5 py-0.5 rounded-full"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Badge catégorie discret en haut à gauche */}
        <span className="absolute top-3.5 left-3.5 bg-white/92 backdrop-blur-xs text-[#1E1F21] border border-[#DCDCD6] text-xs font-semibold px-3 py-1 rounded-full">
          {CAT_LABEL[artisan.category]}
        </span>

        {artisan.verified && (
          <span
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/92 border border-[#DCDCD6] text-[#B5945B] flex items-center justify-center"
            title="Maison vérifiée"
          >
            <ShieldCheck className="w-4 h-4" />
          </span>
        )}
      </div>

      {/* Informations de la Maison (Flexbox colonne pour alignement parfait en bas) */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-xl leading-snug text-[#1E1F21] truncate group-hover:text-[#9B7D48] transition-colors">
              {houseName}
            </h3>
            <p className="text-sm text-[#66686D] flex items-center gap-1.5 mt-1">
              <MapPin className="w-4 h-4 text-[#B5945B] shrink-0" />
              <span className="truncate">{district}, {artisan.city}</span>
              {typeof distanceKm === 'number' &&
                ` · ${distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}`}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-semibold shrink-0 text-[#1E1F21] bg-[#F4F4F2] border border-[#E0E0DB] px-2.5 py-1 rounded-full">
            <Star className="w-3.5 h-3.5 fill-[#B5945B] text-[#B5945B]" /> {artisan.rating.toFixed(1)}
          </span>
        </div>

        <div className="pt-3.5 border-t border-[#ECECE7] flex items-center justify-between">
          <div>
            <span className="text-xs text-[#66686D] block leading-none">À partir de</span>
            <span className="font-bold text-base text-[#1E1F21] mt-1 block">
              {formatPrice(artisan.basePriceEUR, currentCurrency)}
            </span>
          </div>
          <span className="w-9 h-9 rounded-full bg-[#F4F4F2] text-[#1E1F21] border border-[#E0E0DB] group-hover:bg-[#232426] group-hover:text-[#D8C194] group-hover:border-[#232426] flex items-center justify-center transition-colors">
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </button>
  );
};
