import React from 'react';
import { Artisan, Currency } from '../types';
import { formatPrice } from '../utils/currency';
import { ArrowUpRight, MapPin, MessageCircle, ShieldCheck, Star } from 'lucide-react';
import { WhatsAppIcon } from './Shop';

interface ArtisanCardProps {
  artisan: Artisan;
  currentCurrency: Currency;
  distanceKm?: number;
  isGpsActive?: boolean;
  onOpenProfile: (artisan: Artisan) => void;
  onOpenChat: (artisan: Artisan) => void;
  onOpenWhatsApp: (artisan: Artisan) => void;
}

const CAT_LABEL: Record<string, string> = {
  couture: 'Maison de Couture',
  coiffure: 'Studio Capillaire',
  maquillage: 'Studio Beauté',
  barbier: 'Barber Club',
};

export const ArtisanCard: React.FC<ArtisanCardProps> = ({
  artisan,
  currentCurrency,
  distanceKm,
  onOpenProfile,
  onOpenChat,
  onOpenWhatsApp,
}) => {
  const district = artisan.address.split(',').slice(-2, -1)[0]?.replace('Quartier', '').trim() || artisan.city;
  const [houseName, masterName] = artisan.name.split('—').map((s) => s.trim());

  return (
    <article className="group bg-white rounded-3xl border border-line hover:border-ink transition-all duration-300 overflow-hidden flex flex-col justify-between shadow-[0_4px_20px_rgba(14,14,12,0.03)] hover:shadow-[0_14px_40px_rgba(14,14,12,0.09)]">
      <div>
        {/* Editorial Header Band — Strong Typography first */}
        <div
          onClick={() => onOpenProfile(artisan)}
          className="p-5 sm:p-6 pb-4 cursor-pointer flex items-start justify-between gap-3 border-b border-line/70"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
                {CAT_LABEL[artisan.category] || artisan.category}
              </span>
              <span className="text-line">•</span>
              <span className="text-[11px] font-semibold text-ink-2 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-trust" /> {district}
                {typeof distanceKm === 'number' && (
                  <span className="text-muted">
                    ({distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`})
                  </span>
                )}
              </span>
            </div>

            <h3 className="mt-2 font-black text-xl sm:text-2xl tracking-tight leading-tight text-ink group-hover:underline underline-offset-4">
              {houseName}
            </h3>
            {masterName && (
              <p className="font-editorial italic text-base text-muted mt-0.5">
                Direction artistique : {masterName}
              </p>
            )}
          </div>

          <div className="flex flex-col items-end shrink-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-ink text-white px-2.5 py-1 text-xs font-bold">
              <Star className="w-3 h-3 fill-saffron text-saffron" /> {artisan.rating.toFixed(2)}
            </span>
            <span className="text-[10px] text-muted mt-1">{artisan.reviewsCount} avis</span>
          </div>
        </div>

        {/* Single Curated Real Photography Frame (Less clutter, higher prestige) */}
        <div
          className="relative aspect-[16/10] overflow-hidden bg-ink cursor-pointer"
          onClick={() => onOpenProfile(artisan)}
        >
          <img
            src={artisan.coverImage}
            alt={artisan.name}
            loading="lazy"
            className="w-full h-full object-cover img-zoom opacity-95"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-transparent" />

          {artisan.verified && (
            <span className="absolute top-3 left-3 bg-white/95 backdrop-blur text-ink text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-trust" /> Maison Vérifiée SIKA
            </span>
          )}

          <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-ink flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
            <ArrowUpRight className="w-4 h-4" />
          </span>

          {/* Specialties Typographic Pills */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {artisan.specialties.slice(0, 2).map((sp) => (
              <span
                key={sp}
                className="bg-black/65 backdrop-blur-md text-white border border-white/15 text-[11px] font-medium px-2.5 py-1 rounded-full whitespace-nowrap"
              >
                {sp}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Info & Concierge Actions */}
      <div className="p-5 sm:p-6 pt-4 bg-white flex items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted block">
            Sur-mesure & prestations dès
          </span>
          <span className="font-black text-lg text-ink">
            {formatPrice(artisan.basePriceEUR, currentCurrency)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onOpenProfile(artisan)}
            className="px-3.5 py-2 rounded-full border border-line text-xs font-bold hover:border-ink transition"
          >
            La Maison
          </button>
          <button
            onClick={() => onOpenChat(artisan)}
            aria-label="Discuter"
            title="Conciergerie & Pinterest"
            className="w-9 h-9 rounded-full border border-line bg-white flex items-center justify-center hover:bg-ink hover:text-white hover:border-ink transition"
          >
            <MessageCircle className="w-4 h-4" />
          </button>
          <button
            onClick={() => onOpenWhatsApp(artisan)}
            aria-label="WhatsApp"
            title="WhatsApp Direct"
            className="w-9 h-9 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:brightness-95 transition"
          >
            <WhatsAppIcon />
          </button>
        </div>
      </div>
    </article>
  );
};
