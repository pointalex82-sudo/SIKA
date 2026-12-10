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
import {
  broadcastBackendSync,
  ensureSeedApplications,
  getSuspendedArtisanIds,
  onBackendSync,
  submitAndActivateProviderApplication,
} from './services/backendService';
import { Header, View } from './components/Header';
import { PhotosManager } from './components/PhotosManager';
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
  CheckCircle2,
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
        const rawAccounts = localStorage.getItem('sika_accounts');
        if (rawAccounts) setAccounts(JSON.parse(rawAccounts));
        setSuspendedIds(getSuspendedArtisanIds());
      } catch {
        // ignore
      }
    });
  }, [setApplications, setApprovedArtisans, setNotifications, setAccounts]);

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
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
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
    setAccounts((p) => (p.some((x) => x.id === acc.id) ? p.map((x) => (x.id === acc.id ? acc : x)) : [...p, acc]));
    setSessionId(acc.id);
  };

  const handleEmailPasswordLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanPassword = loginPassword.trim();

    if (!cleanEmail || !cleanPassword) {
      setLoginError('Veuillez renseigner votre adresse e-mail et votre mot de passe.');
      return;
    }

    // 1. Recherche dans les dossiers prestataires (inscrits via le formulaire Maison)
    const matchedApp = applications.find(
      (app) => app.email.trim().toLowerCase() === cleanEmail && (!app.password || app.password === cleanPassword)
    );
    if (matchedApp) {
      const proAccount: ProviderAccount = {
        role: 'provider',
        id: `pro-${matchedApp.id}`,
        applicationId: matchedApp.id,
        artisanId: matchedApp.status === 'verifie' ? `artisan-${matchedApp.id}` : undefined,
        firstName: matchedApp.firstName,
        businessName: matchedApp.businessName,
        email: matchedApp.email.trim().toLowerCase(),
        password: matchedApp.password,
        category: matchedApp.category,
        createdAt: matchedApp.createdAt,
      };
      login(proAccount);
      setLoginOpen(false);
      setLoginError(null);
      setLoginEmail('');
      setLoginPassword('');
      navigate('pro');
      showToast(
        matchedApp.status === 'verifie'
          ? `Bienvenue — ${matchedApp.businessName} (Compte Validé)`
          : `Connecté — Dossier ${matchedApp.businessName}`
      );
      return;
    }

    // 2. Recherche dans les comptes clients ou prestataires existants
    const matchedAcc = accounts.find(
      (acc) =>
        acc.role !== 'admin' &&
        acc.email?.trim().toLowerCase() === cleanEmail &&
        (!acc.password || acc.password === cleanPassword)
    );
    if (matchedAcc) {
      login(matchedAcc);
      setLoginOpen(false);
      setLoginError(null);
      setLoginEmail('');
      setLoginPassword('');
      if (matchedAcc.role === 'provider') {
        navigate('pro');
      }
      showToast(`Bienvenue ${matchedAcc.firstName} !`);
      return;
    }

    setLoginError('E-mail ou mot de passe incorrect. Vérifiez vos identifiants ou créez votre compte.');
  };

  const handleClientCreated = (c: ClientAccount) => {
    login(c);
    setSignupOpen(false);
    notify(c.id, `Bienvenue ${c.firstName}`, 'Votre compte SIKA est actif.', 'success');
    showToast(`Bienvenue ${c.firstName} !`);
  };

  const handleApplication = async (app: ProviderApplication) => {
    const res = await submitAndActivateProviderApplication(app);
    setApplications(res.applications);
    setApprovedArtisans(res.approvedArtisans);
    const acc: ProviderAccount = {
      role: 'provider',
      id: `pro-${res.app.id}`,
      applicationId: res.app.id,
      artisanId: res.artisan.id,
      firstName: res.app.firstName,
      businessName: res.app.businessName,
      email: res.app.email.trim().toLowerCase(),
      password: res.app.password,
      avatar: res.app.portrait || '',
      category: res.app.category,
      createdAt: res.app.createdAt,
    };
    login(acc);
    notify(acc.id, 'Compte activé !', `${res.app.businessName} est maintenant en ligne sur SIKA.`, 'success');
    showToast(`Compte activé — ${res.app.businessName}`);
  };

  const handleUpdateAvatar = (dataUrl: string) => {
    if (!account) return;
    setAccounts((prev) =>
      prev.map((a) => (a.id === account.id && a.role !== 'admin' ? { ...a, avatar: dataUrl } : a))
    );
    if (account.role === 'provider') {
      const targetArtisanId = account.artisanId || `artisan-${account.applicationId}`;
      setApprovedArtisans((prev) =>
        prev.map((a) => (a.id === targetArtisanId ? { ...a, avatar: dataUrl } : a))
      );
      setApplications((prev) =>
        prev.map((app) => (app.id === account.applicationId ? { ...app, portrait: dataUrl } : app))
      );
    }
    broadcastBackendSync();
    showToast(dataUrl ? 'Photo de profil mise à jour' : 'Photo de profil retirée');
  };

  const handleUpdateCover = (artisanId: string, dataUrl: string) => {
    setApprovedArtisans((prev) => prev.map((a) => (a.id === artisanId ? { ...a, coverImage: dataUrl } : a)));
    broadcastBackendSync();
    showToast(dataUrl ? 'Photo de couverture mise à jour' : 'Photo de couverture retirée');
  };

  const handleAddPortfolioPhoto = (artisanId: string, post: InstagramPost) => {
    setApprovedArtisans((prev) =>
      prev.map((a) => (a.id === artisanId ? { ...a, instagramFeed: [post, ...a.instagramFeed] } : a))
    );
    broadcastBackendSync();
    showToast('Photo ajoutée au portfolio');
  };

  const handleRemovePortfolioPhoto = (artisanId: string, postId: string) => {
    setApprovedArtisans((prev) =>
      prev.map((a) =>
        a.id === artisanId ? { ...a, instagramFeed: a.instagramFeed.filter((p) => p.id !== postId) } : a
      )
    );
    broadcastBackendSync();
    showToast('Photo retirée');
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

      {/* ═════════ ACCUEIL ÉPURÉ & HARMONIEUX (TYPOGRAPHIE CONFORTABLE) ═════════ */}
      {view === 'home' && (
        <main className="flex-1">
          {/* HERO LISIBLE & HARMONIEUX */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-12">
            <div className="inline-flex items-center gap-2 rounded-full bg-white border border-line px-4 py-1.5 text-sm font-semibold">
              <ShieldCheck className="w-4 h-4 text-trust" />
              <span>Maisons & Studios vérifiés sur place à Lomé</span>
            </div>

            <h1 className="mt-5 text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.06] max-w-3xl">
              L’or du style, façonné à <span className="font-editorial italic font-normal">Lomé.</span>
            </h1>

            <p className="mt-4 text-base sm:text-lg text-muted max-w-2xl leading-relaxed">
              Couture sur-mesure, coiffure, make-up et barbier : réservez auprès d’adresses contrôlées et commandez leurs étoffes en direct.
            </p>

            {/* Barre de recherche unique & confortable */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate('explore');
              }}
              className="mt-7 bg-white rounded-full border border-line p-2 flex items-center gap-1.5 max-w-xl shadow-xs"
            >
              <div className="flex-1 flex items-center gap-2.5 pl-4 min-w-0">
                <Search className="w-5 h-5 text-muted shrink-0" />
                <input
                  id="hero-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Kaba, Sénateur, Knotless, Tokoin…"
                  className="w-full py-2 bg-transparent outline-none text-base placeholder:text-[#A9A69E]"
                />
              </div>
              <button
                type="button"
                onClick={locate}
                className="p-2.5 rounded-full hover:bg-paper text-muted hover:text-ink"
                title="Autour de moi"
              >
                <Crosshair className="w-5 h-5" />
              </button>
              <button type="submit" className="btn-ink !py-2.5 !px-5">
                Rechercher
              </button>
            </form>

            {/* Filtres rapides : Vestiaire + Métiers sur une seule ligne claire */}
            <div className="mt-6 flex items-center gap-2.5 overflow-x-auto no-scrollbar">
              {(['femme', 'homme'] as GenderPersona[]).map((g) => (
                <button
                  key={g}
                  onClick={() => setGuestGender(gender === g ? null : g)}
                  className={`chip ${gender === g ? 'chip-active' : ''}`}
                >
                  {g === 'femme' ? 'Vestiaire Femme' : 'Vestiaire Homme'}
                </button>
              ))}
              <span className="h-5 w-px bg-line mx-1 shrink-0" />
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
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">Maisons & Studios à Lomé</h2>
                <p className="text-sm sm:text-base text-muted mt-1">
                  Sélectionnez une adresse pour voir ses créations, tarifs et réserver.
                </p>
              </div>
              <button onClick={() => navigate('explore')} className="text-sm sm:text-base font-bold underline underline-offset-4 shrink-0">
                Tout voir ({visible.length})
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.slice(0, 6).map((a) => (
                <ArtisanCard key={a.id} artisan={a} currentCurrency={currency} distanceKm={a._d} onOpenProfile={setProfile} />
              ))}
            </div>
          </section>

          {/* BANDEAU HARMONIEUX : MESURES IA & DEVENIR PARTENAIRE */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 grid md:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-saffron p-7 sm:p-8 flex flex-col justify-between">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-ink/75">Sur-mesure</span>
                <h3 className="text-2xl sm:text-3xl font-extrabold mt-2">Passeport Morphologique IA</h3>
                <p className="text-sm sm:text-base text-ink-2 mt-2 leading-relaxed">
                  Enregistrez vos mensurations une seule fois et joignez-les à vos commandes couture ou inspirations Pinterest.
                </p>
              </div>
              <div className="mt-6">
                <button onClick={() => setScannerOpen(true)} className="btn-ink">
                  <Ruler className="w-4 h-4" /> {savedMorpho ? 'Voir mes mesures' : 'Calculer mes mesures'}
                </button>
              </div>
            </div>

            <div className="rounded-3xl bg-ink text-white p-7 sm:p-8 flex flex-col justify-between">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-saffron">Espace Professionnel</span>
                <h3 className="text-2xl sm:text-3xl font-extrabold mt-2">Vous dirigez un atelier ou un salon ?</h3>
                <p className="text-sm sm:text-base text-white/75 mt-2 leading-relaxed">
                  Obtenez le badge Vérifié SIKA après contrôle de votre atelier à Lomé et vendez vos étoffes ou prestations.
                </p>
              </div>
              <div className="mt-6">
                <button onClick={() => setApplyOpen(true)} className="btn-saffron">
                  Inscrire ma Maison <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>

          {/* APERÇU BOUTIQUE */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">Étoffes & soins des Maisons</h2>
                <p className="text-sm sm:text-base text-muted mt-1">
                  Bazin Getzner, Pagne tissé de Kpalimé, Vlisco, Karité de Sokodé.
                </p>
              </div>
              <button onClick={() => navigate('shop')} className="text-sm sm:text-base font-bold underline underline-offset-4 shrink-0">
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
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold">
                {category === 'all' ? 'Maisons & Studios Vérifiés' : CATEGORY_META[category].label}
              </h1>
              <p className="text-sm sm:text-base text-muted mt-1">{visible.length} adresse(s) vérifiée(s) à Lomé</p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  className="field !rounded-full !py-2.5 !pl-10 text-base"
                  placeholder="Rechercher une Maison…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="flex rounded-full border border-line bg-white p-1">
                <button
                  onClick={() => setDisplayMode('grid')}
                  aria-label="Grille"
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${displayMode === 'grid' ? 'bg-ink text-white' : ''}`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDisplayMode('map')}
                  aria-label="Carte"
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${displayMode === 'map' ? 'bg-ink text-white' : ''}`}
                >
                  <MapIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Filtres épurés */}
          <div className="mt-6 flex gap-2 overflow-x-auto no-scrollbar">
            <button onClick={() => setCategory('all')} className={`chip ${category === 'all' ? 'chip-active' : ''}`}>
              Tous
            </button>
            {cats.map((c) => (
              <button key={c} onClick={() => setCategory(c)} className={`chip ${category === c ? 'chip-active' : ''}`}>
                {CATEGORY_META[c].label}
              </button>
            ))}
            <span className="h-5 w-px bg-line mx-1 self-center shrink-0" />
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

          <div className="mt-7">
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
              <div className="card p-12 text-center">
                <p className="text-lg font-bold">Aucune Maison ne correspond à votre recherche.</p>
                <button
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                    setDistrictFilter('Tous');
                  }}
                  className="btn-ink mt-4"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            )}
          </div>
        </main>
      )}

      {/* ═════════ BOUTIQUE ═════════ */}
      {view === 'shop' && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">
          <h1 className="text-3xl sm:text-4xl font-extrabold">Boutique des Maisons</h1>
          <p className="text-sm sm:text-base text-muted mt-1.5 mb-7">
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

      {/* ═════════ ONGLET + (GESTION DES PHOTOS) ═════════ */}
      {view === 'photos' && (
        <PhotosManager
          account={account}
          providerArtisan={providerArtisan}
          onLogin={() => setLoginOpen(true)}
          onUpdateAvatar={handleUpdateAvatar}
          onUpdateCover={handleUpdateCover}
          onAddPortfolioPhoto={handleAddPortfolioPhoto}
          onRemovePortfolioPhoto={handleRemovePortfolioPhoto}
        />
      )}

      {/* ═════════ ESPACE PRO ═════════ */}
      {view === 'pro' && (
        <main className="flex-1">
          {account?.role !== 'provider' ? (
            <div className="max-w-lg mx-auto px-4 py-20 text-center">
              <ShieldCheck className="w-12 h-12 mx-auto text-trust" />
              <h1 className="text-3xl font-extrabold mt-4">Espace Maison Partenaire</h1>
              <p className="text-base text-muted mt-2 leading-relaxed">
                Connectez-vous avec l’adresse e-mail et le mot de passe renseignés lors de votre inscription, ou déposez le dossier de votre établissement.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <button onClick={() => setLoginOpen(true)} className="btn-ink">
                  Se connecter à ma Maison
                </button>
                <button onClick={() => setApplyOpen(true)} className="btn-ghost">
                  Inscrire ma Maison
                </button>
              </div>
            </div>
          ) : providerArtisan ? (
            <>
              {/* Bannière officielle de notification de compte validé et actif */}
              <div className="bg-[#E6F4EC] border-b border-trust/25">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3">
                    <CheckCircle2 className="w-6 h-6 text-trust shrink-0 mt-0.5 sm:mt-0" />
                    <div>
                      <div className="text-sm sm:text-base font-extrabold text-trust">
                        Compte Validé & Activé — Votre Maison est en ligne sur SIKA
                      </div>
                      <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
                        {providerApp?.adminNote
                          ? `Message de validation : « ${providerApp.adminNote} »`
                          : 'Votre profil et vos créations sont désormais visibles par tous les clients.'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setProfile(providerArtisan)}
                    className="text-xs sm:text-sm font-bold text-trust underline underline-offset-4 shrink-0"
                  >
                    Voir ma fiche publique →
                  </button>
                </div>
              </div>

              <div className="bg-white border-b border-line">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                  <div className="flex items-center gap-3.5">
                    {providerArtisan.avatar ? (
                      <img src={providerArtisan.avatar} className="w-12 h-12 rounded-xl object-cover" alt="" />
                    ) : (
                      <span className="w-12 h-12 rounded-xl bg-ink text-saffron flex items-center justify-center font-editorial italic text-xl font-bold">
                        {providerArtisan.name[0] || 'S'}
                      </span>
                    )}
                    <div>
                      <div className="font-bold text-lg">{providerArtisan.name}</div>
                      <span className="verified-badge">
                        <ShieldCheck className="w-3.5 h-3.5" /> Maison Vérifiée SIKA
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setProTab('shop')} className={`chip ${proTab === 'shop' ? 'chip-active' : ''}`}>
                      <Store className="w-4 h-4" /> Produits
                    </button>
                    <button onClick={() => setProTab('crm')} className={`chip ${proTab === 'crm' ? 'chip-active' : ''}`}>
                      <ClipboardList className="w-4 h-4" /> Commandes & Mesures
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
                  onAddFeedPost={handleAddPortfolioPhoto}
                  onRemoveFeedPost={handleRemovePortfolioPhoto}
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
            <div className="max-w-xl mx-auto px-4 py-16">
              {providerApp?.status === 'refuse' ? (
                <div className="card p-8 border-2 border-danger/30">
                  <div className="flex items-center gap-3.5">
                    <span className="w-12 h-12 rounded-2xl bg-danger/10 text-danger inline-flex items-center justify-center shrink-0">
                      <ShieldX className="w-6 h-6" />
                    </span>
                    <div>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-danger">
                        Décision du comité · Dossier rejeté
                      </span>
                      <h1 className="text-2xl font-extrabold mt-0.5">{providerApp.businessName}</h1>
                    </div>
                  </div>

                  <div className="mt-5 p-4 rounded-2xl bg-danger/5 border border-danger/20">
                    <div className="text-xs font-bold uppercase tracking-wider text-danger">
                      Motif communiqué par le gestionnaire SIKA :
                    </div>
                    <p className="text-base font-medium text-ink mt-1">
                      « {providerApp.adminNote || 'Pièces justificatives incomplètes ou non conformes.'} »
                    </p>
                  </div>

                  <p className="text-sm text-muted mt-4 leading-relaxed">
                    Votre compte n’est pas encore activé sur le site public. Vous pouvez mettre à jour vos pièces justificatives et soumettre une nouvelle demande.
                  </p>

                  <button onClick={() => setApplyOpen(true)} className="btn-ink mt-6 w-full sm:w-auto">
                    Soumettre un nouveau dossier corrigé
                  </button>
                </div>
              ) : (
                <div className="card p-8">
                  <div className="flex items-center gap-3.5">
                    <span className="w-12 h-12 rounded-2xl bg-saffron inline-flex items-center justify-center shrink-0">
                      <Clock className="w-6 h-6" />
                    </span>
                    <div>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-ink-2">
                        En attente de validation
                      </span>
                      <h1 className="text-2xl font-extrabold">Dossier en cours d’examen</h1>
                      <p className="text-sm text-muted">
                        Réf. {providerApp?.id.toUpperCase()} · Compte : {providerApp?.email || account.email}
                      </p>
                    </div>
                  </div>
                  <p className="text-base text-ink-2 mt-5 leading-relaxed">
                    Merci <strong>{account.firstName}</strong>. Votre candidature pour{' '}
                    <strong>{providerApp?.businessName || account.businessName}</strong> a bien été reçue. Dès que le gestionnaire valide votre compte dans le backend, votre fiche sera publiée directement sur SIKA et un message de confirmation s’affichera ici.
                  </p>
                </div>
              )}
            </div>
          )}
        </main>
      )}

      {/* ═════════ PIED DE PAGE ÉPURÉ (SANS AUCUNE TRACE ADMIN) ═════════ */}
      <footer className="mt-auto border-t border-line bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-9 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-ink text-saffron flex items-center justify-center font-editorial italic text-base">
              S
            </span>
            <span className="font-bold text-ink">SIKA</span>
            <span>· Maisons & Studios vérifiés à Lomé · Paiements T-Money & Flooz</span>
          </div>
          <div className="flex items-center gap-5 font-medium">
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

      {/* CONNEXION PAR E-MAIL & MOT DE PASSE (SANS BOUTONS DÉMO) */}
      <Sheet open={loginOpen} onClose={() => setLoginOpen(false)} size="lg" label="Connexion & Inscription">
        <div className="grid md:grid-cols-[1fr_1.15fr] min-h-[480px]">
          {/* Colonne gauche : Créer un compte Client ou Maison */}
          <div className="bg-ink text-white p-7 sm:p-9 flex flex-col justify-between md:rounded-l-[24px]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-saffron">
                <ShieldCheck className="w-4 h-4" />
                <span>SIKA · Lomé</span>
              </div>
              <h2 className="text-3xl font-extrabold mt-5 leading-tight">
                Nouveau sur <span className="font-editorial italic font-normal text-saffron">SIKA ?</span>
              </h2>
              <p className="text-base text-white/75 mt-2 leading-relaxed">
                Créez votre profil client ou déposez le dossier d’inscription de votre Maison pour obtenir le label Vérifié.
              </p>
            </div>

            <div className="mt-8 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setLoginOpen(false);
                  setSignupOpen(true);
                }}
                className="w-full rounded-2xl bg-saffron text-ink p-4 text-left hover:brightness-105 transition flex items-center justify-between"
              >
                <div>
                  <div className="text-base font-extrabold">Créer mon compte Client</div>
                  <div className="text-xs text-ink/75 mt-0.5">Réserver, enregistrer mes mesures & commander</div>
                </div>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginOpen(false);
                  setApplyOpen(true);
                }}
                className="w-full rounded-2xl bg-white/10 border border-white/15 text-white p-4 text-left hover:bg-white/15 transition flex items-center justify-between"
              >
                <div>
                  <div className="text-base font-bold text-saffron">Inscrire ma Maison (Pro)</div>
                  <div className="text-xs text-white/70 mt-0.5">Couture, coiffure, make-up ou barbier à Lomé</div>
                </div>
                <ArrowRight className="w-5 h-5 text-saffron shrink-0" />
              </button>
            </div>
          </div>

          {/* Colonne droite : Connexion E-mail & Mot de passe */}
          <div className="p-7 sm:p-9 flex flex-col justify-center">
            <span className="eyebrow">Espace Membre & Partenaire</span>
            <h3 className="text-2xl sm:text-3xl font-extrabold mt-1">Se connecter</h3>
            <p className="text-sm sm:text-base text-muted mt-1">
              Saisissez l’adresse e-mail et le mot de passe renseignés lors de votre inscription.
            </p>

            <form onSubmit={handleEmailPasswordLogin} className="mt-6 space-y-4">
              <div>
                <label className="field-label">Adresse e-mail</label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value);
                    setLoginError(null);
                  }}
                  placeholder="vous@exemple.com"
                  className="field"
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="field-label">Code / Mot de passe</label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    setLoginError(null);
                  }}
                  placeholder="Votre code ou mot de passe"
                  className="field"
                  autoComplete="current-password"
                />
              </div>

              {loginError && (
                <div className="p-3.5 rounded-xl bg-danger/10 border border-danger/25 text-sm font-medium text-danger">
                  {loginError}
                </div>
              )}

              <button type="submit" className="btn-ink w-full !py-3.5 !text-base mt-2">
                Se connecter <ArrowRight className="w-4 h-4" />
              </button>
            </form>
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
