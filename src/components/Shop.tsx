import React, { useMemo, useState } from 'react';
import { MessageCircle, Search, ShieldCheck, Star } from 'lucide-react';
import { Artisan, Category, Currency, GenderPersona, Product } from '../types';
import { formatPrice } from '../utils/currency';
import { PRODUCT_KIND_LABEL } from '../data/products';
import { Sheet } from './ui';

const CATS: { id: Category | 'all'; label: string }[] = [
  { id: 'all', label: 'Tout' },
  { id: 'couture', label: 'Tissus & couture' },
  { id: 'coiffure', label: 'Coiffure' },
  { id: 'maquillage', label: 'Maquillage' },
  { id: 'barbier', label: 'Barbier' },
];

export const WhatsAppIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
    <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" />
  </svg>
);

interface ShopProps {
  products: Product[];
  artisans: Artisan[];
  currency: Currency;
  gender: GenderPersona | null;
  onOpenArtisan: (a: Artisan) => void;
  onChat: (a: Artisan, p: Product) => void;
  onWhatsApp: (a: Artisan, p: Product) => void;
  compact?: boolean;
}

export const ProductCard: React.FC<{ p: Product; artisan?: Artisan; currency: Currency; onOpen: () => void }> = ({ p, artisan, currency, onOpen }) => (
  <button onClick={onOpen} className="group text-left">
    {p.image ? (
      <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-line">
        <img src={p.image} alt={p.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover img-zoom" />
        <span className="absolute top-3 left-3 bg-white/95 text-ink text-xs font-bold px-3 py-1 rounded-full">{PRODUCT_KIND_LABEL[p.kind]}</span>
        {p.stock <= 10 && <span className="absolute top-3 right-3 bg-saffron text-ink text-xs font-bold px-3 py-1 rounded-full">Plus que {p.stock}</span>}
      </div>
    ) : (
      <div className="relative rounded-2xl border border-line bg-white p-5 flex flex-col justify-between min-h-[130px] group-hover:border-ink transition">
        <div className="flex items-center justify-between gap-2">
          <span className="bg-paper text-ink text-xs font-bold px-3 py-1 rounded-full border border-line">{PRODUCT_KIND_LABEL[p.kind]}</span>
          {p.stock <= 10 && <span className="bg-saffron text-ink text-xs font-bold px-2.5 py-1 rounded-full">Stock {p.stock}</span>}
        </div>
        <div className="mt-4 text-xs text-muted line-clamp-2">{p.description}</div>
      </div>
    )}
    <div className="mt-3.5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="font-bold text-base leading-snug line-clamp-2 group-hover:underline underline-offset-4">{p.name}</h3>
        {artisan && (
          <p className="text-sm text-muted mt-1 flex items-center gap-1.5 truncate">
            {artisan.verified && <ShieldCheck className="w-4 h-4 text-trust shrink-0" />}
            {artisan.name.split('—')[0].trim()}
          </p>
        )}
      </div>
      <div className="text-right shrink-0">
        <div className="font-extrabold text-[15px]">{formatPrice(p.priceEUR, currency)}</div>
        <div className="text-xs text-muted">{p.unit}</div>
      </div>
    </div>
  </button>
);

export const Shop: React.FC<ShopProps> = ({ products, artisans, currency, gender, onOpenArtisan, onChat, onWhatsApp, compact }) => {
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'recent' | 'asc' | 'desc'>('recent');
  const [open, setOpen] = useState<Product | null>(null);

  const byId = useMemo(() => Object.fromEntries(artisans.map((a) => [a.id, a])), [artisans]);

  const list = useMemo(() => {
    let l = products.filter((p) => byId[p.artisanId]?.verified !== false);
    if (gender === 'homme') l = l.filter((p) => p.category !== 'maquillage');
    if (gender === 'femme') l = l.filter((p) => p.category !== 'barbier');
    if (cat !== 'all') l = l.filter((p) => p.category === cat);
    if (q.trim()) {
      const s = q.toLowerCase();
      l = l.filter((p) => p.name.toLowerCase().includes(s) || p.description.toLowerCase().includes(s));
    }
    l = [...l].sort((a, b) => (sort === 'asc' ? a.priceEUR - b.priceEUR : sort === 'desc' ? b.priceEUR - a.priceEUR : b.createdAt.localeCompare(a.createdAt)));
    return compact ? l.slice(0, 8) : l;
  }, [products, byId, cat, q, sort, gender, compact]);

  const cats = CATS.filter((c) => !(gender === 'homme' && c.id === 'maquillage') && !(gender === 'femme' && c.id === 'barbier'));
  const seller = open ? byId[open.artisanId] : undefined;

  return (
    <>
      {!compact && (
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            {cats.map((c) => (
              <button key={c.id} onClick={() => setCat(c.id)} className={`chip ${cat === c.id ? 'chip-active' : ''}`}>
                {c.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1 lg:w-72">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input id="shop-search" className="field !rounded-full !py-2.5 !pl-10 text-sm" placeholder="Bazin, karité, palette…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <select className="field !rounded-full !py-2.5 !w-auto text-sm" value={sort} onChange={(e) => setSort(e.target.value as any)}>
              <option value="recent">Nouveautés</option>
              <option value="asc">Prix ↑</option>
              <option value="desc">Prix ↓</option>
            </select>
          </div>
        </div>
      )}

      <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 ${compact ? '' : 'mt-8'}`}>
        {list.map((p) => (
          <ProductCard key={p.id} p={p} artisan={byId[p.artisanId]} currency={currency} onOpen={() => setOpen(p)} />
        ))}
      </div>
      {list.length === 0 && <p className="text-center text-muted py-16">Aucun produit ne correspond.</p>}

      <Sheet open={!!open} onClose={() => setOpen(null)} size="lg" label="Produit">
        {open && seller && (
          <div className={open.image ? 'grid md:grid-cols-2' : ''}>
            {open.image && (
              <div className="relative aspect-square md:aspect-auto md:min-h-[520px] bg-line">
                <img src={open.image} alt={open.name} className="absolute inset-0 w-full h-full object-cover md:rounded-l-[28px]" />
              </div>
            )}
            <div className="p-6 sm:p-8 flex flex-col">
              <span className="eyebrow">{PRODUCT_KIND_LABEL[open.kind]}</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-2 pr-10">{open.name}</h2>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold">{formatPrice(open.priceEUR, currency)}</span>
                <span className="text-muted text-sm">{open.unit}</span>
              </div>
              <p className="mt-4 text-ink-2 leading-relaxed">{open.description}</p>
              <p className="mt-3 text-sm">
                {open.stock > 0 ? <span className="text-trust font-semibold">● En stock</span> : <span className="text-danger font-semibold">● Rupture</span>}
                <span className="text-muted"> · {open.stock} disponible(s)</span>
              </p>

              <button onClick={() => { setOpen(null); onOpenArtisan(seller); }} className="mt-6 flex items-center gap-3 p-3 rounded-2xl border border-line bg-white hover:border-ink transition text-left">
                {seller.avatar ? (
                  <img src={seller.avatar} className="w-12 h-12 rounded-xl object-cover" alt="" />
                ) : (
                  <span className="w-12 h-12 rounded-xl bg-ink text-saffron flex items-center justify-center font-editorial italic text-xl font-bold shrink-0">
                    {seller.name[0] || 'S'}
                  </span>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{seller.name}</div>
                  <div className="text-xs text-muted flex items-center gap-2">
                    <span className="flex items-center gap-0.5"><Star className="w-3 h-3 fill-ink" /> {seller.rating.toFixed(1)}</span>
                    {seller.verified && <span className="verified-badge"><ShieldCheck className="w-3 h-3" /> Vérifié</span>}
                  </div>
                </div>
                <span className="text-xs font-semibold underline">Profil</span>
              </button>

              <div className="mt-auto pt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button id="product-chat" onClick={() => { onChat(seller, open); setOpen(null); }} className="btn-ink">
                  <MessageCircle className="w-4 h-4" /> Discuter
                </button>
                <button id="product-whatsapp" onClick={() => onWhatsApp(seller, open)} className="btn-wa">
                  <WhatsAppIcon /> WhatsApp
                </button>
              </div>
              <p className="text-[11px] text-muted mt-3 text-center">Paiement à la remise ou via T-Money / Flooz, directement avec le vendeur.</p>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
};
