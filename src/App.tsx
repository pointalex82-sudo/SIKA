import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { ensureSeedApplications, getSuspendedArtisanIds, onBackendSync } from './services/backendService';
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
import { Shop } from './components/Shop';
import { ProductManager } from './components/ProductManager';
import { Sheet, Toast } from './components/ui';
import {
  ArrowRight,
  Clock,
  LayoutGrid,
  Map as MapIcon,
  Ruler,
  Search,
  ShieldCheck,
  ShieldX,
  Store,
  ClipboardList,
  Crosshair,
} from 'lucide-react';

const CATEGORY_META: Record<Category, { label: string; desc: string }> = {
  couture: { label: 'Couture', desc: 'Sur-mesure, Kaba, Sénateur & mariage' },
  coiffure: { label: 'Coiffure', desc: 'Knotless, tresses & soins capillaires' },
  maquillage: { label: 'Make-up', desc: 'Mise en beauté mariée, dot & Gele' },
  barbier: { label: 'Barbier', desc: 'Dégradé précision, waves & barbe' },
};

const LOME_DISTRICTS = ['Tous', 'Adawlato', 'Hédzranawoé', 'Tokoin', 'Nyékonakpoè', 'Agoè', 'Adidogomé'];

const catsFor = (g: GenderPersona | null): Category[] =>
  g === 'femme'
    ? ['couture', 'coiffure', 'maquillage']
    : g === 'homme'
    ? ['couture', 'barbier', 'coiffure']
    : ['couture', 'coiffure', 'maquillage', 'barbier'];

export default function App() {
  /* ───────── Persisted state ───────── */
  const [currency] = usePersisted<Currency>('sika_currency', 'XOF');
  const [accounts, setAccounts] = usePersisted<Account[]>('sika_accounts', []);
  const [sessionId, setSessionId] = usePersisted<string | null>('sika_session', null);
  const [guestGender, setGuestGender] = usePersisted<GenderPersona | null>('sika_guest_gender', null);
  const [applications, setApplications] = usePersisted<ProviderApplication[]>('sika_applications', () => ensureSeedApplications());
  const [approvedArtisans, setApprovedArtisans] = usePersisted<Artisan[]>('sika_approved_artisans', []);
  const [suspendedIds, setSuspendedIds] = useState<string[]>(() => getSuspendedArtisanIds());
  const [products, setProducts] = usePersisted<Product[]>('sika_products', SEED_PRODUCTS);
  const [notifications, setNotifications] = usePersisted<AppNotification[]>('sika_notifications', []);
  const [savedMorpho, setSavedMorpho] = usePersisted<MorphoProfile | null>('sika_morpho', null);

  // Synchronisation temps réel avec la Console de Gestion séparée (/console.html)
  useEffect(() => {
    return onBackendSync(() => {
      try {
        const rawApps = localStorage.getItem('sika_applications');
        if (rawApps) setApplications(JSON.parse(rawApps));
        const rawApproved = localStorage.getItem('sika_approved_artisans');
        if (rawApproved) setApprovedArtisans(JSON.parse(rawApproved));
        const rawNotifs = localStorage.getItem('sika_notifications');
        if (rawNotifs) setNotifications(JSON.parse(rawNotifs));
        setSuspendedIds(getSuspendedArtisanIds());
      } catch {
        // ignore
      }
    });
  }, [setApplications, setApprovedArtisans, setNotifications]);

  const account = accounts.find((a) => a.id === sessionId && a.role !== 'admin') || null;
  const gender: GenderPersona | null = account?.role === 'client' ? account.gender : guestGender;

  /* ───────── Session state ───────── */
  const [view, setView] = useState<View>('home');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('Tous');
  const [query, setQuery] = useState('');
  const [displayMode, setDisplayMode] = useState<'grid' | 'map'>('grid');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [baseArtisans] = useState<Artisan[]>(INITIAL_ARTISANS);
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
    setTimeout(() => setToast(null), 3000);
  }, []);

  const navigate = (v: View) => {
    setView(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const notify = (to: string, title: string, body: string, tone: AppNotification['tone'] = 'info') =>
    setNotifications((p) => [{ id: uid('ntf'), to, title, body, createdAt: new Date().toISOString(), read: false, tone }, ...p]);

  const myNotifications = useMemo(
    () =>
      account
        ? notifications.filter((n) => n.to === account.id || (account.role === 'provider' && n.to === 'all_providers'))
        : [],
    [notifications, account]
  );

  /* ───────── Artisans visibles ───────── */
  const allArtisans = useMemo(() => [...baseArtisans, ...approvedArtisans], [baseArtisans, approvedArtisans]);
  const publicArtisans = useMemo(
    () => allArtisans.filter((a) => a.verified && a.verificationStatus !== 'en_attente_examen' && !suspendedIds.includes(a.id)),
    [allArtisans, suspendedIds]
  );

  const visible = useMemo(() => {
    let l = publicArtisans;
    if (gender) l = l.filter((a) => !a.genderTarget || a.genderTarget === 'mixte' || a.genderTarget === gender);
    if (gender === 'homme') l = l.filter((a) => a.category !== 'maquillage');
    if (gender === 'femme') l = l.filter((a) => a.category !== 'barbier');
    if (category !== 'all') l = l.filter((a) => a.category === category);
    if (districtFilter !== 'Tous') {
      l = l.filter((a) => a.address.toLowerCase().includes(districtFilter.toLowerCase()));
    }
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
  }, [publicArtisans, gender, category, districtFilter, query, userCoords]);

  /* ───────── Actions ───────── */
  const locate = () => {
    const fallback = () => {
      setUserCoords({ lat: 6.1375, lng: 1.2123 });
      showToast('Position : Lomé Centre');
    };
    if (!navigator.geolocation) return fallback();
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setUserCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
        showToast('Trié par proximité');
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
    let text = custom || `Bonjour ${a.name.split('—')[0].trim()}, je vous contacte via SIKA. J’aimerais convenir d’un rendez-vous.`;
    if (!custom && a.category === 'couture' && savedMorpho) {
      const m = savedMorpho.measurements;
      text += `\n\n📐 Mes mesures SIKA : épaules ${m.shoulders} cm · poitrine ${m.bust} cm · taille ${m.waist} cm · hanches ${m.hips} cm · stature ${m.height} cm`;
    }
    window.open(`https://wa.me/${a.whatsapp}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const productAsPost = (p: Product): InstagramPost => ({
    id: p.id,
    image: p.image,
    title: p.name,
    likes: 0,
    comments: 0,
    priceEUR: p.priceEUR,
    tag: p.kind,
  });

  const login = (acc: Account) => {
    setAccounts((p) => (p.some((x) => x.id === acc.id) ? p : [...p, acc]));
    setSessionId(acc.id);
  };

  const loginDemo = (kind: 'femme' | 'homme' | 'pro') => {
    if (kind === 'femme') {
      login({
        role: 'client',
        id: 'demo-cli-femme',
        firstName: 'Sena',
        lastName: 'Dogbé',
        gender: 'femme',
        phone: '+228 91 12 90 45',
        city: 'Lomé',
        interests: ['couture', 'coiffure', 'maquillage'],
        createdAt: new Date().toISOString(),
      });
      setLoginOpen(false);
      showToast('Connectée : Sena');
    } else if (kind === 'homme') {
      login({
        role: 'client',
        id: 'demo-cli-homme',
        firstName: 'Mawuli',
        lastName: 'Olympio',
        gender: 'homme',
        phone: '+228 90 45 78 91',
        city: 'Lomé',
        interests: ['couture', 'barbier'],
        createdAt: new Date().toISOString(),
      });
      setLoginOpen(false);
      showToast('Connecté : Mawuli');
    } else {
      login({
        role: 'provider',
        id: 'demo-pro-koffi',
        applicationId: 'dos-koffi',
        artisanId: 'artisan-1',
        firstName: 'Maître Koffi',
        businessName: 'Maison Koffi Sartorial',
        category: 'couture',
        createdAt: new Date().toISOString(),
      });
      setLoginOpen(false);
      navigate('pro');
      showToast('Espace Maison Koffi');
    }
  };

  const handleClientCreated = (c: ClientAccount) => {
    login(c);
    setSignupOpen(false);
    notify(c.id, `Bienvenue ${c.firstName}`, 'Votre compte SIKA est actif.', 'success');
    showToast(`Bienvenue ${c.firstName} !`);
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
    notify(acc.id, 'Dossier transmis', `Votre dossier ${app.id.toUpperCase()} est en cours d’examen (48 à 72 h).`, 'info');
  };

  const logout = () => {
    setSessionId(null);
    navigate('home');
    showToast('Déconnecté');
  };

  /* ───────── Provider context ───────── */
  const providerApp = account?.role === 'provider' ? applications.find((a) => a.id === account.applicationId) : undefined;
  const providerArtisan =
    account?.role === 'provider'
      ? allArtisans.find((a) => a.id === account.artisanId || a.id === `artisan-${account.applicationId}`)
      : undefined;

  const cats = catsFor(gender);

  /* ═════════════════════════ RENDER (SITE ÉPURÉ, TYPO RÉDUITE) ═════════════════════════ */
  return (
    <div className="min-h-screen flex flex-col pb-16 md:pb-0">
      <Toast message={toast} />
      <Header
        view={view}
        onNavigate={navigate}
        account={account}
        notifications={myNotifications}
        onReadNotifications={() =>
          setNotifications((p) => p.map((n) => (myNotifications.some((m) => m.id === n.id) ? { ...n, read: true } : n)))
        }
        onLogin={() => setLoginOpen(true)}
        onLogout={logout}
        onOpenScanner={() => setScannerOpen(true)}
      />

      {/* ═════════ ACCUEIL ÉPURÉ ═════════ */}
      {view === 'home' && (
        <main className="flex-1">
          {/* HERO COMPACT & CLAIR */}
          <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-white border border-line px-3 py-1 text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-trust" />
              <span>Maisons & Studios vérifiés sur place à Lomé</span>
            </div>

            <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] max-w-2xl">
              L’or du style, façonné à <span className="font-editorial italic font-normal">Lomé.</span>
            </h1>

            <p className="mt-3 text-sm sm:text-base text-muted max-w-xl">
              Couture sur-mesure, coiffure, make-up et barbier : réservez auprès d’adresses contrôlées et commandez leurs étoffes en direct.
            </p>

            {/* Barre de recherche unique */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate('explore');
              }}
              className="mt-6 bg-white rounded-full border border-line p-1.5 flex items-center gap-1 max-w-lg shadow-xs"
            >
              <div className="flex-1 flex items-center gap-2 pl-3.5 min-w-0">
                <Search className="w-4 h-4 text-muted shrink-0" />
                <input
                  id="hero-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Kaba, Sénateur, Knotless, Tokoin…"
                  className="w-full py-1.5 bg-transparent outline-none text-sm placeholder:text-[#A9A69E]"
                />
              </div>
              <button
                type="button"
                onClick={locate}
                className="p-2 rounded-full hover:bg-paper text-muted hover:text-ink"
                title="Autour de moi"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              <button type="submit" className="btn-ink !py-2 !px-4">
                Rechercher
              </button>
            </form>

            {/* Filtres rapides : Vestiaire + Métiers sur une seule ligne claire */}
            <div className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {(['femme', 'homme'] as GenderPersona[]).map((g) => (
                <button
                  key={g}
                  onClick={() => setGuestGender(gender === g ? null : g)}
                  className={`chip ${gender === g ? 'chip-active' : ''}`}
                >
                  {g === 'femme' ? 'Femme' : 'Homme'}
                </button>
              ))}
              <span className="h-4 w-px bg-line mx-1 shrink-0" />
              {cats.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    setCategory(c);
                    navigate('explore');
                  }}
                  className="chip"
                >
                  {CATEGORY_META[c].label}
                </button>
              ))}
            </div>
          </section>

          {/* LES MAISONS & STUDIOS À LOMÉ */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Maisons & Studios à Lomé</h2>
                <p className="text-xs sm:text-sm text-muted">Sélectionnez une adresse pour voir ses créations, tarifs et réserver.</p>
              </div>
              <button onClick={() => navigate('explore')} className="text-xs sm:text-sm font-semibold underline underline-offset-4 shrink-0">
                Tout voir ({visible.length})
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.slice(0, 6).map((a) => (
                <ArtisanCard key={a.id} artisan={a} currentCurrency={currency} distanceKm={a._d} onOpenProfile={setProfile} />
              ))}
            </div>
          </section>

          {/* BANDEAU COMPACT : MESURES IA & DEVENIR PARTENAIRE */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 grid md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-saffron p-6 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink/70">Sur-mesure</span>
                <h3 className="text-lg sm:text-xl font-bold mt-1">Passeport Morphologique IA</h3>
                <p className="text-xs sm:text-sm text-ink-2 mt-1">
                  Enregistrez vos mensurations une seule fois et joignez-les à vos commandes couture ou inspirations Pinterest.
                </p>
              </div>
              <div className="mt-5">
                <button onClick={() => setScannerOpen(true)} className="btn-ink">
                  <Ruler className="w-4 h-4" /> {savedMorpho ? 'Voir mes mesures' : 'Calculer mes mesures'}
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-ink text-white p-6 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-saffron">Espace Professionnel</span>
                <h3 className="text-lg sm:text-xl font-bold mt-1">Vous dirigez un atelier ou un salon ?</h3>
                <p className="text-xs sm:text-sm text-white/70 mt-1">
                  Obtenez le badge Vérifié SIKA après contrôle de votre atelier à Lomé et vendez vos étoffes ou prestations.
                </p>
              </div>
              <div className="mt-5">
                <button onClick={() => setApplyOpen(true)} className="btn-saffron">
                  Inscrire ma Maison <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>

          {/* APERÇU BOUTIQUE */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Étoffes & soins des Maisons</h2>
                <p className="text-xs sm:text-sm text-muted">Bazin Getzner, Pagne tissé de Kpalimé, Vlisco, Karité de Sokodé.</p>
              </div>
              <button onClick={() => navigate('shop')} className="text-xs sm:text-sm font-semibold underline underline-offset-4 shrink-0">
                Voir la boutique
              </button>
            </div>
            <Shop
              compact
              products={products}
              artisans={allArtisans}
              currency={currency}
              gender={gender}
              onOpenArtisan={setProfile}
              onChat={(a, p) => openChat(a, productAsPost(p))}
              onWhatsApp={(a, p) =>
                openWhatsApp(a, `Bonjour, je souhaite commander « ${p.name} » (${formatPrice(p.priceEUR, currency)} ${p.unit}) vu sur SIKA.`)
              }
            />
          </section>
        </main>
      )}

      {/* ═════════ EXPLORE (MAISONS) ═════════ */}
      {view === 'explore' && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">
                {category === 'all' ? 'Maisons & Studios Vérifiés' : CATEGORY_META[category].label}
              </h1>
              <p className="text-xs sm:text-sm text-muted mt-0.5">{visible.length} adresse(s) à Lomé</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  className="field !rounded-full !py-2 !pl-9 text-sm"
                  placeholder="Rechercher…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="flex rounded-full border border-line bg-white p-0.5">
                <button
                  onClick={() => setDisplayMode('grid')}
                  aria-label="Grille"
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${displayMode === 'grid' ? 'bg-ink text-white' : ''}`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDisplayMode('map')}
                  aria-label="Carte"
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${displayMode === 'map' ? 'bg-ink text-white' : ''}`}
                >
                  <MapIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Filtres épurés */}
          <div className="mt-5 flex gap-1.5 overflow-x-auto no-scrollbar">
            <button onClick={() => setCategory('all')} className={`chip ${category === 'all' ? 'chip-active' : ''}`}>
              Tous
            </button>
            {cats.map((c) => (
              <button key={c} onClick={() => setCategory(c)} className={`chip ${category === c ? 'chip-active' : ''}`}>
                {CATEGORY_META[c].label}
              </button>
            ))}
            <span className="h-4 w-px bg-line mx-1 self-center shrink-0" />
            {LOME_DISTRICTS.map((d) => (
              <button
                key={d}
                onClick={() => setDistrictFilter(d)}
                className={`chip ${districtFilter === d ? 'chip-active' : ''}`}
              >
                {d === 'Tous' ? 'Tout Lomé' : d}
              </button>
            ))}
          </div>

          <div className="mt-6">
            {displayMode === 'map' ? (
              <InteractiveMapView
                artisans={visible}
                currentCurrency={currency}
                userCoords={userCoords}
                onSelectArtisan={setProfile}
                onOpenChat={(a) => openChat(a)}
                onOpenWhatsApp={(a) => openWhatsApp(a)}
              />
            ) : visible.length ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {visible.map((a) => (
                  <ArtisanCard key={a.id} artisan={a} currentCurrency={currency} distanceKm={a._d} onOpenProfile={setProfile} />
                ))}
              </div>
            ) : (
              <div className="card p-10 text-center">
                <p className="font-semibold">Aucune Maison ne correspond.</p>
                <button
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                    setDistrictFilter('Tous');
                  }}
                  className="btn-ink mt-3"
                >
                  Réinitialiser
                </button>
              </div>
            )}
          </div>
        </main>
      )}

      {/* ═════════ BOUTIQUE ═════════ */}
      {view === 'shop' && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          <h1 className="text-2xl sm:text-3xl font-bold">Boutique des Maisons</h1>
          <p className="text-xs sm:text-sm text-muted mt-1 mb-6">
            Étoffes nobles, soins capillaires et accessoires vendus directement par les artisans vérifiés.
          </p>
          <Shop
            products={products}
            artisans={allArtisans}
            currency={currency}
            gender={gender}
            onOpenArtisan={setProfile}
            onChat={(a, p) => openChat(a, productAsPost(p))}
            onWhatsApp={(a, p) =>
              openWhatsApp(a, `Bonjour, je suis intéressé(e) par « ${p.name} » (${formatPrice(p.priceEUR, currency)} ${p.unit}) vu sur SIKA.`)
            }
          />
        </main>
      )}

      {/* ═════════ ESPACE PRO ═════════ */}
      {view === 'pro' && (
        <main className="flex-1">
          {account?.role !== 'provider' ? (
            <div className="max-w-md mx-auto px-4 py-20 text-center">
              <ShieldCheck className="w-10 h-10 mx-auto text-trust" />
              <h1 className="text-2xl font-bold mt-3">Espace Maison Partenaire</h1>
              <p className="text-sm text-muted mt-2">
                L’espace professionnel s’ouvre après vérification de votre atelier par l’équipe SIKA.
              </p>
              <div className="mt-6 flex justify-center gap-2.5">
                <button onClick={() => setApplyOpen(true)} className="btn-ink">
                  Inscrire ma Maison
                </button>
                <button onClick={() => loginDemo('pro')} className="btn-ghost">
                  Démo Maison Koffi
                </button>
              </div>
            </div>
          ) : providerArtisan ? (
            <>
              <div className="bg-white border-b border-line">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                  <div className="flex items-center gap-3">
                    <img src={providerArtisan.avatar} className="w-11 h-11 rounded-xl object-cover" alt="" />
                    <div>
                      <div className="font-bold text-base">{providerArtisan.name}</div>
                      <span className="verified-badge">
                        <ShieldCheck className="w-3 h-3" /> Maison Vérifiée SIKA
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => setProTab('shop')} className={`chip ${proTab === 'shop' ? 'chip-active' : ''}`}>
                      <Store className="w-3.5 h-3.5" /> Produits
                    </button>
                    <button onClick={() => setProTab('crm')} className={`chip ${proTab === 'crm' ? 'chip-active' : ''}`}>
                      <ClipboardList className="w-3.5 h-3.5" /> Commandes & Mesures
                    </button>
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
                    showToast('Article enregistré');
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
                  onAddFeedPost={(aid, post) =>
                    setApprovedArtisans((p) => p.map((a) => (a.id === aid ? { ...a, instagramFeed: [post, ...a.instagramFeed] } : a)))
                  }
                  onUpdateArtisanServices={(aid, services) =>
                    setApprovedArtisans((p) => p.map((a) => (a.id === aid ? { ...a, services } : a)))
                  }
                  onUpdateArtisanLocation={(aid, address, lat, lng) =>
                    setApprovedArtisans((p) => p.map((a) => (a.id === aid ? { ...a, address, coordinates: { lat, lng } } : a)))
                  }
                  currentCurrency={currency}
                  onBackToClient={() => navigate('home')}
                />
              )}
            </>
          ) : (
            <div className="max-w-lg mx-auto px-4 py-16">
              {providerApp?.status === 'refuse' ? (
                <div className="text-center">
                  <span className="w-12 h-12 rounded-full bg-danger/10 text-danger inline-flex items-center justify-center">
                    <ShieldX className="w-6 h-6" />
                  </span>
                  <h1 className="text-2xl font-bold mt-4">Dossier non retenu</h1>
                  <p className="text-sm text-muted mt-2">{providerApp.adminNote}</p>
                  <button onClick={() => setApplyOpen(true)} className="btn-ink mt-6">
                    Soumettre une nouvelle demande
                  </button>
                </div>
              ) : (
                <div className="card p-6">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-saffron inline-flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5" />
                    </span>
                    <div>
                      <h1 className="text-xl font-bold">Dossier en cours de vérification</h1>
                      <p className="text-xs text-muted">Réf. {providerApp?.id.toUpperCase()} · Délai : 48 à 72 h</p>
                    </div>
                  </div>
                  <p className="text-sm text-muted mt-4 leading-relaxed">
                    Merci {account.firstName}. Vos pièces justificatives et les coordonnées de votre atelier ont été transmises à notre équipe de vérification. Votre espace pro s’ouvrira automatiquement dès validation.
                  </p>
                </div>
              )}
            </div>
          )}
        </main>
      )}

      {/* ═════════ PIED DE PAGE ÉPURÉ (SANS AUCUNE TRACE ADMIN) ═════════ */}
      <footer className="mt-auto border-t border-line bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-ink text-saffron flex items-center justify-center font-editorial italic text-sm">
              S
            </span>
            <span className="font-bold text-ink">SIKA</span>
            <span>· Maisons & Studios vérifiés à Lomé · Paiements T-Money & Flooz</span>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('explore')} className="hover:text-ink">
              Maisons
            </button>
            <button onClick={() => navigate('shop')} className="hover:text-ink">
              Boutique
            </button>
            <button onClick={() => setApplyOpen(true)} className="hover:text-ink">
              Devenir partenaire
            </button>
          </div>
        </div>
      </footer>

      {/* ═════════ MODALS ═════════ */}
      <ClientSignup
        open={signupOpen}
        onClose={() => setSignupOpen(false)}
        onCreated={handleClientCreated}
        onSwitchToProvider={() => {
          setSignupOpen(false);
          setApplyOpen(true);
        }}
      />
      <ProviderApplicationFlow
        open={applyOpen}
        onClose={() => {
          setApplyOpen(false);
          if (account?.role === 'provider') navigate('pro');
        }}
        onSubmit={handleApplication}
      />

      {/* CONNEXION SIMPLIFIÉE (CLIENT & PRESTATAIRE UNIQUEMENT) */}
      <Sheet open={loginOpen} onClose={() => setLoginOpen(false)} size="sm" label="Connexion">
        <div className="p-6">
          <h2 className="text-xl font-bold">Connexion à SIKA</h2>
          <p className="text-xs text-muted mt-1">Choisissez un profil ou créez votre compte.</p>

          <div className="mt-5 space-y-2">
            <button
              onClick={() => loginDemo('femme')}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-line bg-white hover:border-ink text-left text-sm"
            >
              <div>
                <div className="font-semibold">Sena Dogbé (Cliente)</div>
                <div className="text-xs text-muted">Couture, Coiffure & Make-up</div>
              </div>
              <span className="text-xs text-muted">→</span>
            </button>

            <button
              onClick={() => loginDemo('homme')}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-line bg-white hover:border-ink text-left text-sm"
            >
              <div>
                <div className="font-semibold">Mawuli Olympio (Client)</div>
                <div className="text-xs text-muted">Tailleur Sénateur & Barbier</div>
              </div>
              <span className="text-xs text-muted">→</span>
            </button>

            <button
              onClick={() => loginDemo('pro')}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-ink bg-ink text-white text-left text-sm"
            >
              <div>
                <div className="font-semibold text-saffron">Maison Koffi (Espace Pro)</div>
                <div className="text-xs text-white/70">Gérer la boutique & les commandes</div>
              </div>
              <span className="text-xs text-saffron">→</span>
            </button>
          </div>

          <div className="mt-5 pt-4 border-t border-line flex flex-col gap-2">
            <button
              onClick={() => {
                setLoginOpen(false);
                setSignupOpen(true);
              }}
              className="btn-ink w-full"
            >
              Créer un compte client
            </button>
            <button
              onClick={() => {
                setLoginOpen(false);
                setApplyOpen(true);
              }}
              className="btn-ghost w-full"
            >
              Inscrire ma Maison (Pro)
            </button>
          </div>
        </div>
      </Sheet>

      <MorphoScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        savedMorpho={savedMorpho}
        onSaveMorpho={(m) => {
          setSavedMorpho(m);
          showToast(`Mesures enregistrées (${m.silhouette})`);
        }}
        onAttachToChat={(m, a) => {
          setSavedMorpho(m);
          openChat(a || publicArtisans.find((x) => x.category === 'couture')!);
        }}
        coutureArtisans={publicArtisans.filter((a) => a.category === 'couture')}
        onOpenPassport={() => setPassportOpen(true)}
      />
      <ArtisanProfileModal
        artisan={profile}
        isOpen={!!profile}
        onClose={() => setProfile(null)}
        currentCurrency={currency}
        savedMorpho={savedMorpho}
        onOpenChat={(a, m) => {
          setProfile(null);
          openChat(a, m);
        }}
        onOpenWhatsApp={(a, msg) => openWhatsApp(a, msg)}
        onBookService={(a, s) => {
          setBookingArtisan(a);
          setBookingService(s);
          setBookingOpen(true);
          setProfile(null);
        }}
      />
      <ChatDrawer
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        activeArtisan={chatArtisan}
        currentCurrency={currency}
        savedMorpho={savedMorpho}
        onOpenScanner={() => {
          setChatOpen(false);
          setScannerOpen(true);
        }}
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
        onConfirmBooking={(o) => {
          setOrders((p) => [o, ...p]);
          showToast('Rendez-vous confirmé');
        }}
        onOpenWhatsApp={(a, msg) => openWhatsApp(a, msg)}
      />
      <MorphoPassportModal isOpen={passportOpen} onClose={() => setPassportOpen(false)} morpho={savedMorpho} />
    </div>
  );
}
