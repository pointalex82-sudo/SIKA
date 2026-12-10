import React, { useState } from 'react';
import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { Artisan, Currency, Product, ProductKind } from '../types';
import { formatPrice } from '../utils/currency';
import { PRODUCT_KIND_LABEL } from '../data/products';
import { Field, Sheet, UploadTile } from './ui';
import { fileToDataUrl, uid } from '../utils/storage';

interface Props {
  artisan: Artisan;
  products: Product[];
  currency: Currency;
  onSave: (p: Product) => void;
  onDelete: (id: string) => void;
}

const KINDS_BY_CAT: Record<string, ProductKind[]> = {
  couture: ['tissu', 'pret-a-porter', 'accessoire'],
  coiffure: ['soin', 'accessoire', 'outil'],
  maquillage: ['cosmetique', 'outil', 'soin'],
  barbier: ['soin', 'outil', 'accessoire'],
};

const XOF = 655.957;

export const ProductManager: React.FC<Props> = ({ artisan, products, currency, onSave, onDelete }) => {
  const mine = products.filter((p) => p.artisanId === artisan.id);
  const [edit, setEdit] = useState<Product | null>(null);
  const [tried, setTried] = useState(false);

  const blank = (): Product => ({
    id: uid('prd'),
    artisanId: artisan.id,
    name: '',
    kind: KINDS_BY_CAT[artisan.category][0],
    category: artisan.category,
    description: '',
    priceEUR: 0,
    unit: artisan.category === 'couture' ? 'le mètre' : 'la pièce',
    image: '',
    stock: 10,
    createdAt: new Date().toISOString(),
  });

  const save = () => {
    setTried(true);
    if (!edit || !edit.name.trim() || edit.priceEUR <= 0) return;
    onSave(edit);
    setEdit(null);
    setTried(false);
  };

  const stockValue = mine.reduce((s, p) => s + p.priceEUR * p.stock, 0);

  return (
    <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Ma boutique</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-2">Vendez vos produits</h2>
          <p className="text-muted mt-1">
            {mine.length} produit(s) en ligne · valeur du stock {formatPrice(stockValue, currency)}
          </p>
        </div>
        <button id="add-product" onClick={() => setEdit(blank())} className="btn-ink">
          <Plus className="w-4 h-4" /> Ajouter un produit
        </button>
      </div>

      {mine.length === 0 ? (
        <button onClick={() => setEdit(blank())} className="mt-8 w-full card p-14 text-center border-dashed border-2 hover:border-ink transition">
          <Package className="w-10 h-10 mx-auto text-muted" />
          <p className="mt-3 font-bold text-lg">Votre vitrine est vide</p>
          <p className="text-sm text-muted">Ajoutez vos {artisan.category === 'couture' ? 'tissus' : 'produits'} : les clients vous contactent par chat ou WhatsApp.</p>
        </button>
      ) : (
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {mine.map((p) => (
            <div key={p.id} className="card overflow-hidden group">
              <div className="relative aspect-[4/3] bg-paper border-b border-line">
                {p.image ? (
                  <img src={p.image} className="absolute inset-0 w-full h-full object-cover" alt={p.name} />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-muted gap-1">
                    <Package className="w-7 h-7 opacity-50" />
                    <span className="text-[11px]">Sans photo</span>
                  </div>
                )}
                <div className="absolute top-2 right-2 flex gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
                  <button onClick={() => setEdit(p)} className="w-8 h-8 rounded-full bg-white border border-line flex items-center justify-center" aria-label="Modifier">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => confirm('Supprimer ce produit ?') && onDelete(p.id)} className="w-8 h-8 rounded-full bg-white border border-line text-danger flex items-center justify-center" aria-label="Supprimer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="p-4">
                <div className="text-xs text-muted">{PRODUCT_KIND_LABEL[p.kind]} · stock {p.stock}</div>
                <div className="font-semibold truncate">{p.name}</div>
                <div className="font-extrabold mt-1">
                  {formatPrice(p.priceEUR, currency)} <span className="text-xs text-muted font-normal">{p.unit}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Sheet open={!!edit} onClose={() => setEdit(null)} size="lg" label="Produit">
        {edit && (
          <div className="p-6 sm:p-10">
            <p className="eyebrow">{mine.some((m) => m.id === edit.id) ? 'Modifier' : 'Nouveau produit'}</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-2">Fiche produit</h2>
            <div className="mt-6 grid sm:grid-cols-[1fr_1.2fr] gap-6">
              <div>
                <UploadTile
                  label="+ Photo du produit (optionnelle)"
                  hint="Vous pouvez ajouter ou retirer la photo à tout moment"
                  value={edit.image}
                  aspect="aspect-[4/5]"
                  onFile={async (f) => setEdit({ ...edit, image: await fileToDataUrl(f, 800) })}
                  onRemove={() => setEdit({ ...edit, image: '' })}
                />
              </div>
              <div className="space-y-4">
                <Field label="Nom" required error={tried && !edit.name.trim() ? 'Requis' : undefined}>
                  <input id="prd-name" className="field" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Wax hollandais — motif fleur" />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Type">
                    <select className="field" value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value as ProductKind })}>
                      {KINDS_BY_CAT[artisan.category].map((k) => (
                        <option key={k} value={k}>
                          {PRODUCT_KIND_LABEL[k]}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Stock">
                    <input type="number" min={0} className="field" value={edit.stock} onChange={(e) => setEdit({ ...edit, stock: +e.target.value })} />
                  </Field>
                  <Field label="Prix (FCFA)" required error={tried && edit.priceEUR <= 0 ? 'Requis' : undefined}>
                    <input
                      id="prd-price"
                      type="number"
                      step={100}
                      className="field"
                      value={edit.priceEUR ? Math.round(edit.priceEUR * XOF) : ''}
                      onChange={(e) => setEdit({ ...edit, priceEUR: +e.target.value / XOF })}
                      placeholder="5000"
                    />
                  </Field>
                  <Field label="Unité">
                    <input className="field" value={edit.unit} onChange={(e) => setEdit({ ...edit, unit: e.target.value })} placeholder="le mètre" />
                  </Field>
                </div>
                <Field label="Description">
                  <textarea rows={4} className="field resize-none" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} placeholder="Matière, origine, usage conseillé…" />
                </Field>
              </div>
            </div>
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setEdit(null)} className="btn-ghost">Annuler</button>
              <button id="prd-save" onClick={save} className="btn-ink">Publier</button>
            </div>
          </div>
        )}
      </Sheet>
    </section>
  );
};
