import React, { useCallback, useMemo, useState } from 'react';
import {
  Artisan,
  Account,
  AppNotification,
  Category,
  ClientAccount,
  Currency,
  DigitalMeasurementEntry,
  GenderPersona,
  InstagramPost,
  MorphoProfile,
  OrderCRM,
  Product,
  ProviderAccount,
  ProviderApplication,
  ServiceItem,
} from './types';
import { INITIAL_ARTISANS, INITIAL_ORDERS, INITIAL_DIGITAL_MEASUREMENTS } from './data/mockArtisans';
import { SEED_PRODUCTS } from './data/products';
import { calculateDistanceKm } from './utils/geo';
import { formatPrice } from './utils/currency';
import { usePersisted, uid } from './utils/storage';
import { Header, View } from './components/Header';
import { ArtisanCard } from './components/ArtisanCard';
import { ArtisanProfileModal } from './components/ArtisanProfileModal';
import { MorphoScannerModal } from './components/MorphoScannerModal';
import { ChatDrawer } from './components/ChatDrawer';
import { ProCRM } from './components/ProCRM';
import { BookingModal } from './components/BookingModal';
import { MorphoPassportModal } from './components/MorphoPassportModal';
import { InteractiveMapView } from './components/InteractiveMapView';
import { ClientSignup } from './components/ClientSignup';
import { ProviderApplicationFlow } from './components/ProviderApplication';
import { AdminPanel } from './components/AdminPanel';
import { Shop } from './components/Shop';
import { ProductManager } from './components/ProductManager';
import { Sheet, Toast } from './components/ui';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Clock,
  FileCheck2,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Ruler,
  Search,
  ShieldCheck,
  ShieldX,
  Store,
  ClipboardList,
  Crosshair,
} from 'lucide-react';

const CATEGORY_META: Record<Category, { label: string; tagF: string; tagH: string; img: string }> = {
  couture: { label: 'Couture', tagF: 'Robes, kaba, mariage', tagH: 'Costumes, boubous, chemises', img: '/images/tailleur.png' },
  coiffure: { label: 'Coiffure', tagF: 'Tresses, tissages, soins', tagH: 'Coupes, dreadlocks', img: '/images/coiffeuse.png' },
  maquillage: { label: 'Maquillage', tagF: 'Mariage, shooting, soirée', tagH: '', img: 'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=800&auto=format&fit=crop&q=80' },
  barbier: { label: 'Barbier', tagF: '', tagH: 'Dégradés, barbe, waves', img: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80' },
};

const catsFor = (g: GenderPersona | null): Category[] =>
  g === 'femme' ? ['couture', 'coiffure', 'maquillage'] : g === 'homme' ? ['couture', 'barbier', 'coiffure'] : ['couture', 'coiffure', 'maquillage', 'barbier'];

export default function App() {
  /* ───────── Persisted state ───────── */
  const [currency, setCurrency] = usePersisted<Currency>('fa_currency', 'XOF');
  const [accounts, setAccounts] = usePersisted<Account[]>('fa_accounts', []);
  const [sessionId, setSessionId] = usePersisted<string | null>('fa_session', null);
  const [guestGender, setGuestGender] = usePersisted<GenderPersona | null>('fa_guest_gender', null);
  const [applications, setApplications] = usePersisted<ProviderApplication[]>('fa_applications', []);
  const [approvedArtisans, setApprovedArtisans] = usePersisted<Artisan[]>('fa_approved_artisans', []);
  const [products, setProducts] = usePersisted<Product[]>('fa_products', SEED_PRODUCTS);
  const [notifications, setNotifications] = usePersisted<AppNotification[]>('fa_notifications', []);
  const [savedMorpho, setSavedMorpho] = usePersisted<MorphoProfile | null>('fitadvisor_morpho', null);

  const account = accounts.find((a) => a.id === sessionId) || null;
  const gender: GenderPersona | null = account?.role === 'client' ? account.gender : guestGender;

  /* ───────── Session state ───────── */
  const [view, setView] = useState<View>('home');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [query, setQuery] = useState('');
  const [displayMode, setDisplayMode] = useState<'grid' | 'map'>('grid');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [baseArtisans, setBaseArtisans] = useState<Artisan[]>(INITIAL_ARTISANS);
  const [orders, setOrders] = useState<OrderCRM[]>(INITIAL_ORDERS);
  const [measurements, setMeasurements] = useState<DigitalMeasurementEntry[]>(INITIAL_DIGITAL_MEASUREMENTS);
  const [proTab, setProTab] = useState<'shop' | 'crm'>('shop');

  const [signupOpen, setSignupOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [profile, setProfile] = useState<Artisan | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatArtisan, setChatArtisan] = useState<Artisan | null>(INITIAL_ARTISANS[0]);
  const [chatModel, setChatModel] = useState<InstagramPost | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingArtisan, setBookingArtisan] = useState<Artisan | null>(null);
  const [bookingService, setBookingService] = useState<ServiceItem | null>(null);
  const [passportOpen, setPassportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 3200);
  }, []);

  const navigate = (v: View) => {
    setView(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const notify = (to: string, title: string, body: string, tone: AppNotification['tone'] = 'info') =>
    setNotifications((p) => [{ id: uid('ntf'), to, title, body, createdAt: new Date().toISOString(), read: false, tone }, ...p]);

  const myNotifications = useMemo(
    () => (account ? notifications.filter((n) => n.to === account.id || (account.role === 'admin' && n.to === 'admin')) : []),
    [notifications, account]
  );

  /* ───────── Artisans visibles ───────── */
  const allArtisans = useMemo(() => [...baseArtisans, ...approvedArtisans], [baseArtisans, approvedArtisans]);
  const publicArtisans = useMemo(() => allArtisans.filter((a) => a.verified && a.verificationStatus !== 'en_attente_examen'), [allArtisans]);

  const visible = useMemo(() => {
    let l = publicArtisans;
    if (gender) l = l.filter((a) => !a.genderTarget || a.genderTarget === 'mixte' || a.genderTarget === gender);
    if (gender === 'homme') l = l.filter((a) => a.category !== 'maquillage');
    if (gender === 'femme') l = l.filter((a) => a.category !== 'barbier');
    if (category !== 'all') l = l.filter((a) => a.category === category);
    if (query.trim()) {
      const q = query.toLowerCase();
      l = l.filter((a) => [a.name, a.title, a.city, a.address, ...a.specialties].some((s) => s.toLowerCase().includes(q)));
    }
    if (userCoords) {
      l = l
        .map((a) => ({ ...a, _d: calculateDistanceKm(userCoords.lat, userCoords.lng, a.coordinates.lat, a.coordinates.lng) }))
        .sort((a, b) => a._d - b._d);
    }
    return l as (Artisan & { _d?: number })[];
  }, [publicArtisans, gender, category, query, userCoords]);

  /* ───────── Actions ───────── */
  const locate = () => {
    const fallback = () => {
      setUserCoords({ lat: 6.1375, lng: 1.2123 });
      showToast('Position approximative : Lomé centre');
    };
    if (!navigator.geolocation) return fallback();
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setUserCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
        showToast('Artisans triés par proximité');
      },
      fallback,
      { timeout: 8000 }
    );
  };

  const openChat = (a: Artisan, model?: InstagramPost) => {
    setChatArtisan(a);
    setChatModel(model || null);
    setChatOpen(true);
  };

  const openWhatsApp = (a: Artisan, custom?: string) => {
    let text = custom || `Bonjour ${a.name.split('—')[0].trim()}, je vous contacte via FitAdvisor. J’aimerais échanger sur vos disponibilités.`;
    if (!custom && a.category === 'couture' && savedMorpho) {
      const m = savedMorpho.measurements;
      text += `\n\n📐 Mes mesures : épaules ${m.shoulders} cm · poitrine ${m.bust} cm · taille ${m.waist} cm · hanches ${m.hips} cm · stature ${m.height} cm`;
    }
    window.open(`https://wa.me/${a.whatsapp}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const productAsPost = (p: Product): InstagramPost => ({ id: p.id, image: p.image, title: p.name, likes: 0, comments: 0, priceEUR: p.priceEUR, tag: p.kind });

  const login = (acc: Account) => {
    setAccounts((p) => (p.some((x) => x.id === acc.id) ? p : [...p, acc]));
    setSessionId(acc.id);
  };

  const handleClientCreated = (c: ClientAccount) => {
    login(c);
    setSignupOpen(false);
    notify(c.id, `Bienvenue ${c.firstName} 👋`, `Votre espace est configuré pour un profil ${c.gender === 'femme' ? 'Femme' : 'Homme'}. Tous les artisans affichés sont vérifiés.`, 'success');
    showToast(`Compte créé — bienvenue ${c.firstName} !`);
    navigate('explore');
  };

  const handleApplication = (app: ProviderApplication) => {
    setApplications((p) => [app, ...p]);
    const acc: ProviderAccount = {
      role: 'provider',
      id: uid('pro'),
      applicationId: app.id,
      firstName: app.firstName,
      businessName: app.businessName,
      category: app.category,
      createdAt: app.createdAt,
    };
    login(acc);
    notify(acc.id, 'Demande de vérification soumise', `Votre dossier ${app.id.toUpperCase()} est en cours d’analyse (2 à 3 jours ouvrés). Vous serez notifié(e) de la décision pour finaliser votre inscription.`, 'info');
    notify('admin', 'Nouveau dossier prestataire', `${app.businessName} (${app.category}, ${app.city}) attend votre examen.`, 'warning');
  };

  const handleDecision = (id: string, status: 'verifie' | 'refuse', note: string) => {
    const app = applications.find((a) => a.id === id);
    if (!app) return;
    const reviewedAt = new Date().toISOString();
    setApplications((p) => p.map((a) => (a.id === id ? { ...a, status, adminNote: note, reviewedAt } : a)));
    const owner = accounts.find((a) => a.role === 'provider' && a.applicationId === id) as ProviderAccount | undefined;

    if (status === 'verifie') {
      const artisanId = `artisan-${id}`;
      const artisan: Artisan = {
        id: artisanId,
        name: `${app.businessName} — ${app.firstName}`,
        title: app.specialties.slice(0, 2).join(' · ') || CATEGORY_META[app.category].label,
        category: app.category,
        genderTarget: app.clientele,
        rating: 5,
        reviewsCount: 0,
        verified: true,
        verificationStatus: 'verifie',
        verificationDossier: {
          idCardUploaded: true,
          portraitUploaded: true,
          portraitUrl: app.portrait,
          workshopPhotoUploaded: true,
          workshopPhotoUrl: app.workshopPhoto,
          diplomaUploaded: true,
          diplomaName: app.diplomaTitle,
          yearsExperience: app.yearsExperience,
          legalStatus: 'Prestataire vérifié FitAdvisor',
          submittedAt: new Date(app.createdAt).toLocaleDateString('fr-FR'),
          adminFeedback: note,
        },
        avatar: app.portrait || '',
        coverImage: app.workshopPhoto || '',
        bio: app.bio,
        phone: app.phone,
        whatsapp: (app.whatsapp || app.phone).replace(/\D/g, ''),
        address: `${app.address}, ${app.district}, ${app.city}`,
        city: app.city,
        country: 'Togo',
        coordinates: app.coordinates || { lat: 6.1375, lng: 1.2123 },
        basePriceEUR: app.basePriceEUR,
        specialties: app.specialties,
        stats: { posts: 0, clients: 0, rating: 5 },
        services: [{ id: uid('srv'), name: app.specialties[0] || 'Prestation', description: 'Prestation de base', durationMinutes: 60, priceEUR: app.basePriceEUR }],
        instagramFeed: [
          { id: uid('ig'), image: app.workshopPhoto || '', title: 'Notre atelier', likes: 0, comments: 0, tag: 'atelier' },
          { id: uid('ig'), image: app.portrait || '', title: 'Portrait', likes: 0, comments: 0, tag: 'équipe' },
        ],
      };
      setApprovedArtisans((p) => [...p.filter((a) => a.id !== artisanId), artisan]);
      if (owner) {
        setAccounts((p) => p.map((a) => (a.id === owner.id ? { ...owner, artisanId } : a)));
        notify(owner.id, '🎉 Profil vérifié — finalisez votre inscription', `Félicitations ! Votre badge « Vérifié » est actif. Ajoutez vos produits et prestations dans votre espace pro. Note de l’équipe : ${note}`, 'success');
      }
      showToast(`${app.businessName} validé et publié`);
    } else {
      if (owner) notify(owner.id, 'Dossier non validé', `Votre dossier n’a pas pu être validé. Motif : ${note} Vous pouvez soumettre une nouvelle demande.`, 'warning');
      showToast(`Dossier ${app.businessName} refusé`);
    }
  };

  const adminLogin = () => {
    const code = window.prompt('Code d’accès administrateur (démo : admin)');
    if (code?.trim().toLowerCase() !== 'admin') return code !== null && showToast('Code incorrect');
    login({ role: 'admin', id: 'admin-root', firstName: 'Admin' });
    navigate('admin');
  };

  const logout = () => {
    setSessionId(null);
    navigate('home');
    showToast('Déconnecté');
  };

  /* ───────── Provider context ───────── */
  const providerApp = account?.role === 'provider' ? applications.find((a) => a.id === account.applicationId) : undefined;
  const providerArtisan = account?.role === 'provider' && account.artisanId ? allArtisans.find((a) => a.id === account.artisanId) : undefined;

  const heroImg = gender === 'homme' ? '/images/homme.png' : '/images/hero-femme.png';
  const cats = catsFor(gender);

  /* ═════════════════════════ RENDER ═════════════════════════ */
  return (
    <div className="min-h-screen flex flex-col">
      <Toast message={toast} />
      <Header
        view={view}
        onNavigate={navigate}
        account={account}
        currency={currency}
        onCurrency={setCurrency}
        notifications={myNotifications}
        onReadNotifications={() => setNotifications((p) => p.map((n) => (myNotifications.some((m) => m.id === n.id) ? { ...n, read: true } : n)))}
        onSignup={() => setSignupOpen(true)}
        onBecomePro={() => setApplyOpen(true)}
        onLogout={logout}
        onOpenChat={() => setChatOpen(true)}
        onOpenScanner={() => setScannerOpen(true)}
        onAdminLogin={adminLogin}
      />

      {/* ═════════ HOME ═════════ */}
      {view === 'home' && (
        <main className="flex-1">
          {/* HERO */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-16 grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white border border-line pl-1.5 pr-3.5 py-1.5 text-xs font-semibold animate-fadeUp">
                <span className="bg-trust text-white rounded-full px-2 py-0.5 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> 100 %
                </span>
                des prestataires vérifiés à la main
              </div>
              <h1 className="mt-6 text-[44px] leading-[0.98] sm:text-7xl lg:text-[84px] font-black tracking-[-0.045em] animate-fadeUp delay-1">
                Votre style,
                <br />
                entre de <span className="font-editorial italic font-normal tracking-normal">bonnes</span>{' '}
                <span className="relative inline-block">
                  mains.
                  <svg className="absolute -bottom-2 left-0 w-full" height="12" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden>
                    <path d="M2 9 C 50 2, 150 2, 198 8" stroke="#FFC21A" strokeWidth="6" fill="none" strokeLinecap="round" />
                  </svg>
                </span>
              </h1>
              <p className="mt-6 text-lg text-muted max-w-lg animate-fadeUp delay-2">
                {gender === 'homme'
                  ? 'Tailleurs, barbiers et coiffeurs contrôlés à Lomé. Réservez, discutez, achetez vos tissus — au même endroit.'
                  : gender === 'femme'
                  ? 'Couturières, tresseuses et make-up artists contrôlées à Lomé. Réservez, discutez, achetez vos tissus — au même endroit.'
                  : 'Couturiers, coiffeurs, make-up artists et barbiers contrôlés au Togo. Réservez, discutez, achetez — au même endroit.'}
              </p>

              {/* Search */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  navigate('explore');
                }}
                className="mt-8 bg-white rounded-full border border-line shadow-[0_8px_30px_rgba(14,14,12,.08)] p-2 flex items-center gap-1 max-w-xl animate-fadeUp delay-3"
              >
                <div className="flex-1 flex items-center gap-2.5 pl-4 min-w-0">
                  <Search className="w-5 h-5 text-muted shrink-0" />
                  <input
                    id="hero-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={gender === 'homme' ? 'Costume, dégradé, boubou…' : 'Robe de mariée, knotless, make-up…'}
                    className="w-full py-2.5 bg-transparent outline-none text-[15px] placeholder:text-[#A9A69E]"
                  />
                </div>
                <button type="button" onClick={locate} className="hidden sm:flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold hover:bg-paper" title="Près de moi">
                  <Crosshair className="w-4 h-4" /> {userCoords ? 'Localisé' : 'Près de moi'}
                </button>
                <button type="submit" className="btn-ink !py-3">
                  Rechercher
                </button>
              </form>

              {!account && (
                <div className="mt-6 flex items-center gap-3 text-sm animate-fadeUp delay-3">
                  <span className="text-muted">Je cherche pour :</span>
                  {(['femme', 'homme'] as GenderPersona[]).map((g) => (
                    <button key={g} onClick={() => setGuestGender(guestGender === g ? null : g)} className={`chip !py-1.5 ${guestGender === g ? 'chip-active' : ''}`}>
                      {g === 'femme' ? 'Femme' : 'Homme'}
                    </button>
                  ))}
                </div>
              )}

              <dl className="mt-10 grid grid-cols-3 max-w-md gap-6">
                {[
                  [publicArtisans.length + '+', 'artisans vérifiés'],
                  ['4,9', 'note moyenne'],
                  ['72 h', 'pour valider un pro'],
                ].map(([v, l]) => (
                  <div key={l}>
                    <dt className="text-2xl sm:text-3xl font-black">{v}</dt>
                    <dd className="text-xs text-muted mt-0.5">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative">
              <div className="relative aspect-[4/5] rounded-[32px] overflow-hidden">
                <img key={heroImg} src={heroImg} alt="Client FitAdvisor à Lomé" className="absolute inset-0 w-full h-full object-cover animate-fadeIn" />
              </div>
              {/* floating cards */}
              {publicArtisans[1] && (
                <button
                  onClick={() => setProfile(publicArtisans[gender === 'homme' ? 0 : 1])}
                  className="absolute -left-4 sm:-left-10 bottom-10 bg-white rounded-2xl shadow-2xl p-3 pr-5 flex items-center gap-3 animate-fadeUp delay-2 hover:-translate-y-1 transition"
                >
                  <img src={publicArtisans[gender === 'homme' ? 0 : 1].avatar} className="w-12 h-12 rounded-xl object-cover" alt="" />
                  <div className="text-left">
                    <div className="text-sm font-bold">{publicArtisans[gender === 'homme' ? 0 : 1].name.split('—')[0]}</div>
                    <div className="verified-badge mt-1">
                      <ShieldCheck className="w-3 h-3" /> Identité & atelier vérifiés
                    </div>
                  </div>
                </button>
              )}
              <div className="absolute -right-2 sm:-right-6 top-10 bg-ink text-white rounded-2xl shadow-2xl px-4 py-3 animate-fadeUp delay-3">
                <div className="text-[11px] text-white/60">Réservé aujourd’hui</div>
                <div className="text-sm font-bold">Kaba en wax · {formatPrice(38, currency)}</div>
              </div>
            </div>
          </section>

          {/* Marquee */}
          <div className="border-y border-line bg-white overflow-hidden py-4">
            <div className="flex w-max animate-marquee gap-12 text-sm font-semibold text-muted whitespace-nowrap">
              {Array.from({ length: 2 }).flatMap((_, k) =>
                ['Bazin brodé', 'Knotless braids', 'Robe de mariée', 'Dégradé américain', 'Kaba & slit', 'Make-up mariage', 'Costume 3 pièces', 'Locks', 'Kente', 'Gele'].map((t) => (
                  <span key={t + k} className="flex items-center gap-12">
                    {t} <span className="w-1.5 h-1.5 rounded-full bg-saffron" />
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Categories */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Explorer</p>
                <h2 className="text-4xl sm:text-5xl font-black mt-2">Par métier</h2>
              </div>
              <button onClick={() => navigate('explore')} className="hidden sm:flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
                Tout voir <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className={`mt-8 grid grid-cols-2 ${cats.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-3 sm:gap-5`}>
              {cats.map((c, i) => {
                const meta = CATEGORY_META[c];
                const n = publicArtisans.filter((a) => a.category === c).length;
                return (
                  <button
                    key={c}
                    onClick={() => {
                      setCategory(c);
                      navigate('explore');
                    }}
                    className={`group relative rounded-3xl overflow-hidden text-left ${i === 0 && cats.length === 3 ? 'col-span-2 lg:col-span-1' : ''} aspect-[4/5]`}
                  >
                    <img src={meta.img} alt={meta.label} className="absolute inset-0 w-full h-full object-cover img-zoom" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-white flex items-end justify-between gap-3">
                      <div>
                        <div className="text-2xl sm:text-3xl font-black">{meta.label}</div>
                        <div className="text-sm text-white/75">{(gender === 'homme' ? meta.tagH : meta.tagF) || meta.tagF || meta.tagH}</div>
                        <div className="text-xs text-white/60 mt-1">{n} pro(s) vérifié(s)</div>
                      </div>
                      <span className="w-11 h-11 rounded-full bg-white text-ink flex items-center justify-center shrink-0 group-hover:bg-saffron transition">
                        <ArrowUpRight className="w-5 h-5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Top artisans */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Les mieux notés</p>
                <h2 className="text-4xl sm:text-5xl font-black mt-2">Artisans à Lomé</h2>
              </div>
              <button onClick={() => navigate('explore')} className="btn-ghost !py-2.5">
                Voir les {visible.length}
              </button>
            </div>
            <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
              {visible.slice(0, 6).map((a) => (
                <ArtisanCard key={a.id} artisan={a} currentCurrency={currency} distanceKm={a._d} onOpenProfile={setProfile} onOpenChat={(x) => openChat(x)} onOpenWhatsApp={(x) => openWhatsApp(x)} />
              ))}
            </div>
          </section>

          {/* Trust */}
          <section className="bg-ink text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 grid lg:grid-cols-[1fr_1.2fr] gap-14 items-center">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-saffron">La confiance, d’abord</p>
                <h2 className="text-4xl sm:text-6xl font-black mt-4 leading-[1]">
                  Personne n’entre
                  <br />
                  <span className="font-editorial italic font-normal">sans être vérifié.</span>
                </h2>
                <p className="mt-6 text-white/65 text-lg max-w-md">
                  Vous confiez vos tissus, vos cheveux, votre grand jour. Alors chaque prestataire passe un contrôle humain avant d’être visible.
                </p>
                <button onClick={() => setApplyOpen(true)} className="btn-saffron mt-8">
                  Je suis prestataire <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <ol className="grid sm:grid-cols-2 gap-4">
                {[
                  { i: <BadgeCheck className="w-6 h-6" />, t: 'Pièce d’identité', s: 'CNI ou passeport comparé à un selfie en direct.' },
                  { i: <MapPin className="w-6 h-6" />, t: 'Atelier localisé', s: 'Position GPS + photo du lieu de travail réel.' },
                  { i: <FileCheck2 className="w-6 h-6" />, t: 'Formation prouvée', s: 'Diplôme, CAP ou attestation de maître d’apprentissage.' },
                  { i: <ShieldCheck className="w-6 h-6" />, t: 'Validation humaine', s: 'Examen par notre équipe sous 72 h. 1 dossier sur 3 accepté.' },
                ].map((x, k) => (
                  <li key={k} className="rounded-3xl bg-white/[0.06] border border-white/10 p-6 hover:bg-white/[0.09] transition">
                    <div className="flex items-center justify-between">
                      <span className="w-12 h-12 rounded-2xl bg-saffron text-ink flex items-center justify-center">{x.i}</span>
                      <span className="text-5xl font-black text-white/10">0{k + 1}</span>
                    </div>
                    <div className="mt-5 text-lg font-bold">{x.t}</div>
                    <p className="text-sm text-white/60 mt-1">{x.s}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Shop preview */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Boutique</p>
                <h2 className="text-4xl sm:text-5xl font-black mt-2">Tissus & produits des pros</h2>
                <p className="text-muted mt-2">Achetez directement à l’artisan. Chat intégré ou WhatsApp.</p>
              </div>
              <button onClick={() => navigate('shop')} className="btn-ghost !py-2.5 shrink-0">
                <Store className="w-4 h-4" /> La boutique
              </button>
            </div>
            <div className="mt-8">
              <Shop
                compact
                products={products}
                artisans={allArtisans}
                currency={currency}
                gender={gender}
                onOpenArtisan={setProfile}
                onChat={(a, p) => openChat(a, productAsPost(p))}
                onWhatsApp={(a, p) => openWhatsApp(a, `Bonjour, je suis intéressé(e) par « ${p.name} » (${formatPrice(p.priceEUR, currency)} ${p.unit}) vu sur FitAdvisor. Est-il disponible ?`)}
              />
            </div>
          </section>

          {/* Morpho band */}
          {gender !== null || true ? (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
              <div className="rounded-[32px] bg-saffron overflow-hidden grid md:grid-cols-[1.3fr_1fr] items-center">
                <div className="p-8 sm:p-14">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em]">Couture sur-mesure</p>
                  <h2 className="text-4xl sm:text-5xl font-black mt-3 leading-[1]">
                    Vos mesures en 2 photos.
                    <br />
                    <span className="font-editorial italic font-normal">Fini les retouches.</span>
                  </h2>
                  <p className="mt-4 text-ink-2 max-w-md">Le scanner morphologique calcule vos mensurations et les envoie à votre couturier, en un clic.</p>
                  <button onClick={() => setScannerOpen(true)} className="btn-ink mt-7">
                    <Ruler className="w-4 h-4" /> {savedMorpho ? 'Voir mes mesures' : 'Scanner ma silhouette'}
                  </button>
                </div>
                <img src="/images/morphologies.png" alt="Morphologies" className="w-full h-full object-cover max-h-[420px]" />
              </div>
            </section>
          ) : null}
        </main>
      )}

      {/* ═════════ EXPLORE ═════════ */}
      {view === 'explore' && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="eyebrow">{gender ? `Sélection ${gender === 'femme' ? 'Femme' : 'Homme'}` : 'Tous les artisans'}</p>
              <h1 className="text-4xl sm:text-5xl font-black mt-2">
                {category === 'all' ? 'Artisans vérifiés' : CATEGORY_META[category].label}
              </h1>
              <p className="text-muted mt-1">
                {visible.length} résultat(s){userCoords && ' · triés par distance'}
              </p>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 lg:w-80">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input id="explore-search" className="field !rounded-full !py-2.5 !pl-10 text-sm" placeholder="Nom, spécialité, quartier…" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <button onClick={locate} className={`chip ${userCoords ? 'chip-active' : ''}`} title="Près de moi">
                <Crosshair className="w-4 h-4" />
              </button>
              <div className="flex rounded-full border border-line bg-white p-1">
                <button onClick={() => setDisplayMode('grid')} aria-label="Grille" className={`w-9 h-9 rounded-full flex items-center justify-center ${displayMode === 'grid' ? 'bg-ink text-white' : ''}`}>
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button onClick={() => setDisplayMode('map')} aria-label="Carte" className={`w-9 h-9 rounded-full flex items-center justify-center ${displayMode === 'map' ? 'bg-ink text-white' : ''}`}>
                  <MapIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <button onClick={() => setCategory('all')} className={`chip ${category === 'all' ? 'chip-active' : ''}`}>Tous</button>
            {cats.map((c) => (
              <button key={c} onClick={() => setCategory(c)} className={`chip ${category === c ? 'chip-active' : ''}`}>
                {CATEGORY_META[c].label}
              </button>
            ))}
            {category === 'couture' && (
              <button onClick={() => setScannerOpen(true)} className="chip !bg-saffron !border-saffron">
                <Ruler className="w-4 h-4" /> Scanner mes mesures
              </button>
            )}
          </div>

          <div className="mt-8">
            {displayMode === 'map' ? (
              <InteractiveMapView artisans={visible} currentCurrency={currency} userCoords={userCoords} onSelectArtisan={setProfile} onOpenChat={(a) => openChat(a)} onOpenWhatsApp={(a) => openWhatsApp(a)} />
            ) : visible.length ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
                {visible.map((a) => (
                  <ArtisanCard key={a.id} artisan={a} currentCurrency={currency} distanceKm={a._d} onOpenProfile={setProfile} onOpenChat={(x) => openChat(x)} onOpenWhatsApp={(x) => openWhatsApp(x)} />
                ))}
              </div>
            ) : (
              <div className="card p-14 text-center">
                <p className="font-bold text-lg">Aucun artisan ne correspond.</p>
                <button onClick={() => { setQuery(''); setCategory('all'); }} className="btn-ink mt-4">Réinitialiser</button>
              </div>
            )}
          </div>
        </main>
      )}

      {/* ═════════ SHOP ═════════ */}
      {view === 'shop' && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <p className="eyebrow">Boutique</p>
          <h1 className="text-4xl sm:text-5xl font-black mt-2 mb-8">Achetez aux artisans</h1>
          <Shop
            products={products}
            artisans={allArtisans}
            currency={currency}
            gender={gender}
            onOpenArtisan={setProfile}
            onChat={(a, p) => openChat(a, productAsPost(p))}
            onWhatsApp={(a, p) => openWhatsApp(a, `Bonjour, je suis intéressé(e) par « ${p.name} » (${formatPrice(p.priceEUR, currency)} ${p.unit}) vu sur FitAdvisor. Est-il disponible ?`)}
          />
        </main>
      )}

      {/* ═════════ PRO ═════════ */}
      {view === 'pro' && (
        <main className="flex-1">
          {account?.role !== 'provider' ? (
            <div className="max-w-xl mx-auto px-4 py-24 text-center">
              <ShieldCheck className="w-12 h-12 mx-auto" />
              <h1 className="text-4xl font-black mt-4">Espace réservé aux prestataires vérifiés</h1>
              <p className="text-muted mt-3">Pour la sécurité des clients, l’espace pro s’ouvre uniquement après validation de votre dossier.</p>
              <button onClick={() => setApplyOpen(true)} className="btn-ink mt-8">Demander mon accès</button>
            </div>
          ) : providerArtisan ? (
            <>
              <div className="bg-white border-b border-line">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                  <div className="flex items-center gap-4">
                    <img src={providerArtisan.avatar} className="w-14 h-14 rounded-2xl object-cover" alt="" />
                    <div>
                      <div className="font-black text-xl">{providerArtisan.name}</div>
                      <span className="verified-badge"><ShieldCheck className="w-3 h-3" /> Prestataire vérifié</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setProTab('shop')} className={`chip ${proTab === 'shop' ? 'chip-active' : ''}`}><Store className="w-4 h-4" /> Ma boutique</button>
                    <button onClick={() => setProTab('crm')} className={`chip ${proTab === 'crm' ? 'chip-active' : ''}`}><ClipboardList className="w-4 h-4" /> Commandes & clients</button>
                    <button onClick={() => setProfile(providerArtisan)} className="chip">Voir mon profil public</button>
                  </div>
                </div>
              </div>
              {proTab === 'shop' ? (
                <ProductManager
                  artisan={providerArtisan}
                  products={products}
                  currency={currency}
                  onSave={(p) => {
                    setProducts((l) => (l.some((x) => x.id === p.id) ? l.map((x) => (x.id === p.id ? p : x)) : [p, ...l]));
                    showToast('Produit publié dans la boutique');
                  }}
                  onDelete={(id) => setProducts((l) => l.filter((x) => x.id !== id))}
                />
              ) : (
                <ProCRM
                  artisans={[providerArtisan]}
                  activeArtisanId={providerArtisan.id}
                  onSelectArtisan={() => {}}
                  orders={orders}
                  onUpdateOrderStatus={(id, s) => setOrders((p) => p.map((o) => (o.id === id ? { ...o, status: s } : o)))}
                  onAddOrder={(o) => setOrders((p) => [o, ...p])}
                  measurements={measurements}
                  onAddMeasurement={(m) => setMeasurements((p) => [m, ...p])}
                  onAddFeedPost={(aid, post) => setApprovedArtisans((p) => p.map((a) => (a.id === aid ? { ...a, instagramFeed: [post, ...a.instagramFeed] } : a)))}
                  onUpdateArtisanServices={(aid, services) => setApprovedArtisans((p) => p.map((a) => (a.id === aid ? { ...a, services } : a)))}
                  onUpdateArtisanLocation={(aid, address, lat, lng) => setApprovedArtisans((p) => p.map((a) => (a.id === aid ? { ...a, address, coordinates: { lat, lng } } : a)))}
                  currentCurrency={currency}
                  onBackToClient={() => navigate('home')}
                />
              )}
            </>
          ) : (
            /* Pending / refused */
            <div className="max-w-2xl mx-auto px-4 py-16 sm:py-24">
              {providerApp?.status === 'refuse' ? (
                <div className="text-center">
                  <span className="w-16 h-16 rounded-full bg-danger/10 text-danger inline-flex items-center justify-center"><ShieldX className="w-7 h-7" /></span>
                  <h1 className="text-4xl font-black mt-5">Dossier non validé</h1>
                  <p className="text-muted mt-3">{providerApp.adminNote}</p>
                  <button onClick={() => setApplyOpen(true)} className="btn-ink mt-8">Soumettre une nouvelle demande</button>
                </div>
              ) : (
                <div>
                  <span className="w-16 h-16 rounded-full bg-saffron inline-flex items-center justify-center"><Clock className="w-7 h-7" /></span>
                  <h1 className="text-4xl sm:text-5xl font-black mt-5">Votre dossier est en analyse.</h1>
                  <p className="text-muted mt-3 text-lg">
                    Merci {account.firstName}. Notre équipe examine vos documents et votre lieu de travail. Comptez <strong className="text-ink">2 à 3 jours ouvrés</strong> — vous serez notifié(e) dès la décision.
                  </p>
                  <div className="mt-10 card p-6">
                    <div className="text-xs text-muted">Dossier</div>
                    <div className="font-mono font-bold">{providerApp?.id.toUpperCase()}</div>
                    <div className="mt-6 relative">
                      <div className="absolute left-3 top-3 bottom-3 w-px bg-line" />
                      {[
                        { t: 'Dossier soumis', s: providerApp && new Date(providerApp.createdAt).toLocaleString('fr-FR'), state: 'done' },
                        { t: 'Analyse des documents', s: 'En cours', state: 'current' },
                        { t: 'Vérification du lieu de travail', s: 'À venir', state: 'todo' },
                        { t: 'Ouverture de l’espace pro & boutique', s: 'À venir', state: 'todo' },
                      ].map((x) => (
                        <div key={x.t} className="relative flex gap-4 pb-6 last:pb-0">
                          <span className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-xs ${x.state === 'done' ? 'bg-trust text-white' : x.state === 'current' ? 'bg-saffron ring-4 ring-saffron/30' : 'bg-white border border-line'}`}>
                            {x.state === 'done' && '✓'}
                          </span>
                          <div>
                            <div className="font-semibold">{x.t}</div>
                            <div className="text-sm text-muted">{x.s}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-muted mt-6">Démo : connectez-vous en administrateur (pied de page) pour examiner ce dossier.</p>
                </div>
              )}
            </div>
          )}
        </main>
      )}

      {/* ═════════ ADMIN ═════════ */}
      {view === 'admin' &&
        (account?.role === 'admin' ? (
          <AdminPanel applications={applications} onDecide={handleDecision} onExit={logout} />
        ) : (
          <main className="flex-1 max-w-md mx-auto px-4 py-24 text-center">
            <h1 className="text-3xl font-black">Accès restreint</h1>
            <button onClick={adminLogin} className="btn-ink mt-6">Se connecter en admin</button>
          </main>
        ))}

      {/* ═════════ FOOTER ═════════ */}
      <footer className="mt-auto bg-ink text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-saffron text-ink flex items-center justify-center font-black">F</span>
              <span className="font-extrabold text-xl">FitAdvisor</span>
            </div>
            <p className="text-white/55 text-sm mt-4 max-w-xs">Les artisans de la mode et de la beauté, vérifiés un par un. Fait à Lomé.</p>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-white/40">Clients</div>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><button onClick={() => navigate('explore')} className="hover:text-white">Trouver un artisan</button></li>
              <li><button onClick={() => navigate('shop')} className="hover:text-white">Boutique</button></li>
              <li><button onClick={() => setScannerOpen(true)} className="hover:text-white">Scanner morphologique</button></li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-white/40">Prestataires</div>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><button onClick={() => setApplyOpen(true)} className="hover:text-white">Devenir prestataire</button></li>
              <li><button onClick={() => navigate('pro')} className="hover:text-white">Espace pro</button></li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-white/40">Compte</div>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><button onClick={() => setLoginOpen(true)} className="hover:text-white">Se connecter</button></li>
              <li><button id="admin-access" onClick={adminLogin} className="hover:text-white">Accès administrateur</button></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-white/40">© {new Date().getFullYear()} FitAdvisor · Paiements T-Money & Flooz acceptés par nos artisans</div>
      </footer>

      {/* ═════════ MODALS ═════════ */}
      <ClientSignup open={signupOpen} onClose={() => setSignupOpen(false)} onCreated={handleClientCreated} onSwitchToProvider={() => { setSignupOpen(false); setApplyOpen(true); }} />
      <ProviderApplicationFlow
        open={applyOpen}
        onClose={() => {
          setApplyOpen(false);
          if (account?.role === 'provider') navigate('pro');
        }}
        onSubmit={handleApplication}
      />

      <Sheet open={loginOpen} onClose={() => setLoginOpen(false)} size="sm" label="Connexion">
        <div className="p-6 sm:p-8">
          <h2 className="text-2xl font-black">Se connecter</h2>
          <p className="text-sm text-muted mt-1">Comptes enregistrés sur cet appareil.</p>
          <ul className="mt-6 space-y-2">
            {accounts.length === 0 && <li className="text-sm text-muted">Aucun compte pour l’instant.</li>}
            {accounts.map((a) => (
              <li key={a.id}>
                <button
                  onClick={() => {
                    setSessionId(a.id);
                    setLoginOpen(false);
                    navigate(a.role === 'admin' ? 'admin' : a.role === 'provider' ? 'pro' : 'explore');
                  }}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl border border-line bg-white hover:border-ink text-left"
                >
                  <span className="w-9 h-9 rounded-full bg-ink text-white text-sm font-bold flex items-center justify-center">{a.firstName[0]}</span>
                  <div>
                    <div className="font-semibold text-sm">{a.firstName}{a.role === 'provider' && ` · ${a.businessName}`}</div>
                    <div className="text-xs text-muted">{a.role === 'client' ? 'Client' : a.role === 'provider' ? 'Prestataire' : 'Administrateur'}</div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
          <button onClick={() => { setLoginOpen(false); setSignupOpen(true); }} className="btn-ink w-full mt-6">Créer un compte</button>
        </div>
      </Sheet>

      <MorphoScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        savedMorpho={savedMorpho}
        onSaveMorpho={(m) => { setSavedMorpho(m); showToast(`Mesures enregistrées (${m.silhouette})`); }}
        onAttachToChat={(m, a) => { setSavedMorpho(m); openChat(a || publicArtisans.find((x) => x.category === 'couture')!); }}
        coutureArtisans={publicArtisans.filter((a) => a.category === 'couture')}
        onOpenPassport={() => setPassportOpen(true)}
      />
      <ArtisanProfileModal
        artisan={profile}
        isOpen={!!profile}
        onClose={() => setProfile(null)}
        currentCurrency={currency}
        savedMorpho={savedMorpho}
        onOpenChat={(a, m) => { setProfile(null); openChat(a, m); }}
        onOpenWhatsApp={(a, msg) => openWhatsApp(a, msg)}
        onBookService={(a, s) => { setBookingArtisan(a); setBookingService(s); setBookingOpen(true); setProfile(null); }}
      />
      <ChatDrawer
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        activeArtisan={chatArtisan}
        currentCurrency={currency}
        savedMorpho={savedMorpho}
        onOpenScanner={() => { setChatOpen(false); setScannerOpen(true); }}
        initialModelAttachment={chatModel}
        initialServiceAttachment={null}
      />
      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        artisan={bookingArtisan}
        selectedService={bookingService}
        currentCurrency={currency}
        savedMorpho={savedMorpho}
        onConfirmBooking={(o) => { setOrders((p) => [o, ...p]); showToast('Rendez-vous confirmé'); }}
        onOpenWhatsApp={(a, msg) => openWhatsApp(a, msg)}
      />
      <MorphoPassportModal isOpen={passportOpen} onClose={() => setPassportOpen(false)} morpho={savedMorpho} />
    </div>
  );
}
