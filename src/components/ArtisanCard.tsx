import React from 'react';
import { Artisan, Currency } from '../types';
import { formatPrice } from '../utils/currency';
import { MapPin, MessageCircle, ShieldCheck, Star } from 'lucide-react';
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

const CAT_LABEL: Record<string, string> = { couture: 'Couture', coiffure: 'Coiffure', maquillage: 'Maquillage', barbier: 'Barbier' };

export const ArtisanCard: React.FC<ArtisanCardProps> = ({ artisan, currentCurrency, distanceKm, onOpenProfile, onOpenChat, onOpenWhatsApp }) => {
  const district = artisan.address.split(',').slice(-2, -1)[0]?.trim() || artisan.city;
  const shots = artisan.instagramFeed.slice(0, 2);

  return (
    <article className="group">
      <div className="relative rounded-3xl overflow-hidden bg-line cursor-pointer" onClick={() => onOpenProfile(artisan)}>
        <div className="grid grid-cols-[2fr_1fr] gap-0.5 aspect-[4/3]">
          <img src={artisan.coverImage} alt={artisan.name} loading="lazy" className="w-full h-full object-cover img-zoom" />
          <div className="grid grid-rows-2 gap-0.5">
            {shots.map((s) => (
              <img key={s.id} src={s.image} alt={s.title} loading="lazy" className="w-full h-full object-cover" />
            ))}
          </div>
        </div>
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span className="bg-white/95 text-ink text-[11px] font-bold px-2.5 py-1 rounded-full">{CAT_LABEL[artisan.category]}</span>
          {artisan.verified && (
            <span className="bg-trust text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Vérifié
            </span>
          )}
        </div>
        <img src={artisan.avatar} alt="" className="absolute bottom-3 left-3 w-12 h-12 rounded-full object-cover ring-[3px] ring-white" />
      </div>

      <div className="mt-3.5 flex items-start justify-between gap-3">
        <button onClick={() => onOpenProfile(artisan)} className="text-left min-w-0">
          <h3 className="font-bold text-[16px] leading-snug truncate group-hover:underline underline-offset-4">{artisan.name}</h3>
          <p className="text-sm text-muted truncate">{artisan.title}</p>
          <p className="text-sm text-muted flex items-center gap-1 mt-0.5">
            <MapPin className="w-3.5 h-3.5" /> {district}
            {typeof distanceKm === 'number' && <span>· {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}</span>}
          </p>
        </button>
        <div className="flex items-center gap-1 text-sm font-semibold shrink-0">
          <Star className="w-3.5 h-3.5 fill-ink" /> {artisan.rating.toFixed(2)}
          <span className="text-muted font-normal">({artisan.reviewsCount})</span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-sm">
          <span className="text-muted">Dès </span>
          <span className="font-extrabold">{formatPrice(artisan.basePriceEUR, currentCurrency)}</span>
        </p>
        <div className="flex gap-1.5">
          <button onClick={() => onOpenChat(artisan)} aria-label="Discuter" className="w-10 h-10 rounded-full border border-line bg-white flex items-center justify-center hover:bg-ink hover:text-white hover:border-ink transition">
            <MessageCircle className="w-4 h-4" />
          </button>
          <button onClick={() => onOpenWhatsApp(artisan)} aria-label="WhatsApp" className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:brightness-95 transition">
            <WhatsAppIcon />
          </button>
        </div>
      </div>
    </article>
  );
};
