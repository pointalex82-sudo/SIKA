import { Product } from '../types';

const u = (id: string) => `https://images.unsplash.com/${id}?w=700&auto=format&fit=crop&q=80`;

/** Produits de démonstration — chaque prestataire peut vendre ses articles. */
export const SEED_PRODUCTS: Product[] = [
  // Couture — tissus
  { id: 'p-1', artisanId: 'artisan-1', name: 'Bazin riche Getzner — ébène', kind: 'tissu', category: 'couture', description: 'Bazin damassé teint main, brillance profonde. Idéal grand boubou et ensembles de cérémonie.', priceEUR: 23, unit: 'le mètre', image: u('photo-1618221195710-dd6b41faaea6'), stock: 40, createdAt: '2026-10-01' },
  { id: 'p-2', artisanId: 'artisan-6', name: 'Kente tissé main — Bonwire', kind: 'tissu', category: 'couture', description: 'Bande Kente authentique soie & coton, motifs symboliques. Pièce de dignitaire.', priceEUR: 38, unit: 'le mètre', image: u('photo-1544441893-675973e31985'), stock: 12, createdAt: '2026-10-03' },
  { id: 'p-3', artisanId: 'artisan-2', name: 'Dentelle perlée de mariage', kind: 'tissu', category: 'couture', description: 'Dentelle brodée de perles de verre pour robes de mariée et bustiers.', priceEUR: 55, unit: 'le mètre', image: u('photo-1519741497674-611481863552'), stock: 8, createdAt: '2026-10-05' },
  { id: 'p-4', artisanId: 'artisan-2', name: 'Soie duchesse ivoire', kind: 'tissu', category: 'couture', description: 'Soie lourde au tombé fluide, reflets changeants. Robes du soir.', priceEUR: 42, unit: 'le mètre', image: u('photo-1566174053879-31528523f8ae'), stock: 15, createdAt: '2026-10-06' },
  { id: 'p-5', artisanId: 'artisan-1', name: 'Lin lavé naturel', kind: 'tissu', category: 'couture', description: 'Lin respirant pour chemises et ensembles d’été. Se froisse joliment.', priceEUR: 14, unit: 'le mètre', image: u('photo-1509631179647-0177331693ae'), stock: 60, createdAt: '2026-10-07' },
  { id: 'p-6', artisanId: 'artisan-6', name: 'Laine Super 130s — anthracite', kind: 'tissu', category: 'couture', description: 'Drap de laine peignée pour costumes structurés.', priceEUR: 48, unit: 'le mètre', image: u('photo-1594938298603-c8148c4dae35'), stock: 20, createdAt: '2026-10-08' },
  // Coiffure
  { id: 'p-7', artisanId: 'artisan-3', name: 'Huile de croissance karité & ricin', kind: 'soin', category: 'coiffure', description: 'Huile maison pour cuir chevelu, fortifie les cheveux crépus et protège les tresses.', priceEUR: 9, unit: 'le flacon 100 ml', image: u('photo-1608571423902-eed4a5ad8108'), stock: 35, createdAt: '2026-10-02' },
  { id: 'p-8', artisanId: 'artisan-3', name: 'Mèches X-pression — pack 6', kind: 'accessoire', category: 'coiffure', description: 'Mèches pré-étirées pour knotless braids. Couleurs 1B, 2, 4, 27.', priceEUR: 12, unit: 'le pack', image: u('photo-1522337360788-8b13dee7a37e'), stock: 50, createdAt: '2026-10-04' },
  { id: 'p-9', artisanId: 'artisan-3', name: 'Beurre de karité fouetté', kind: 'soin', category: 'coiffure', description: 'Karité pur du Nord-Togo, fouetté à la main. Cheveux et peau.', priceEUR: 6, unit: 'le pot 200 g', image: u('photo-1556228720-195a672e8a03'), stock: 80, createdAt: '2026-10-09' },
  // Maquillage
  { id: 'p-10', artisanId: 'artisan-4', name: 'Palette teint peaux mates & noires', kind: 'cosmetique', category: 'maquillage', description: '12 teintes correcteur & fond de teint calibrées pour carnations foncées.', priceEUR: 28, unit: 'la palette', image: u('photo-1512496015851-a90fb38ba796'), stock: 18, createdAt: '2026-10-02' },
  { id: 'p-11', artisanId: 'artisan-4', name: 'Kit pinceaux pro — 10 pièces', kind: 'outil', category: 'maquillage', description: 'Poils synthétiques doux, étui en cuir végan.', priceEUR: 22, unit: 'le kit', image: u('photo-1596462502278-27bfdc403348'), stock: 25, createdAt: '2026-10-05' },
  // Barbier
  { id: 'p-12', artisanId: 'artisan-5', name: 'Huile à barbe cèdre & vétiver', kind: 'soin', category: 'barbier', description: 'Nourrit et discipline la barbe, parfum boisé discret.', priceEUR: 11, unit: 'le flacon 30 ml', image: u('photo-1621607512214-68297480165e'), stock: 30, createdAt: '2026-10-03' },
  { id: 'p-13', artisanId: 'artisan-5', name: 'Cire coiffante mate', kind: 'soin', category: 'barbier', description: 'Tenue forte, fini naturel, idéale pour waves et coupes texturées.', priceEUR: 8, unit: 'le pot', image: u('photo-1503951914875-452162b0f3f1'), stock: 40, createdAt: '2026-10-06' },
];

export const PRODUCT_KIND_LABEL: Record<string, string> = {
  tissu: 'Tissu',
  soin: 'Soin',
  accessoire: 'Accessoire',
  cosmetique: 'Cosmétique',
  outil: 'Outil',
  'pret-a-porter': 'Prêt-à-porter',
};
