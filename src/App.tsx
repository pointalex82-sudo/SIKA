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
  Sparkles,
} from 'lucide-react';

const CATEGORY_META: Record<
  Category,
  {
    num: string;
    label: string;
    houseLabel: string;
    tagF: string;
    tagH: string;
    editorial: string;
  }
> = {
  couture: {
    num: '01',
    label: 'Haute Couture & Tailleur',
    houseLabel: 'Maisons de Couture',
    tagF: 'Kaba d’apparat, robes de dot, Vlisco & corsetterie',
    tagH: 'Ensembles Sénateur, Agbadas Bazin & costumes sartoriaux',
    editorial: 'Coupes sur-mesure, étoffes nobles et finitions main.',
  },
  coiffure: {
    num: '02',
    label: 'Haute Coiffure & Spa',
    houseLabel: 'Studios Capillaires',
    tagF: 'Goddess Knotless, Boho braids, soins chébé & karité',
    tagH: 'Locks, waves 360 & rituels cuir chevelu',
    editorial: 'Tressage indolore haute précision et rituels botaniques.',
  },
  maquillage: {
    num: '03',
    label: 'Make-up & Gele Royal',
    houseLabel: 'Studios Beauté',
    tagF: 'Teint velours 16h, mariée, dot & pliage Gele Aso-Oke',
    tagH: '',
    editorial: 'Sublimation haute définition pensée pour le climat côtier.',
  },
  barbier: {
    num: '04',
    label: 'Barber Club & Grooming',
    houseLabel: 'Barber Clubs',
    tagF: '',
    tagH: 'Skin fade chirurgical, barbe vapeur & serviette chaude',
    editorial: 'Précision au coupe-chou et rituels masculins en club privé.',
  },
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
  const [currency, setCurrency] = usePersisted<Currency>('sika_currency', 'XOF');
  const [accounts, setAccounts] = usePersisted<Account[]>('sika_accounts', []);
  const [sessionId, setSessionId] = usePersisted<string | null>('sika_session', null);
  const [guestGender, setGuestGender] = usePersisted<GenderPersona | null>('sika_guest_gender', null);
  const [applications, setApplications] = usePersisted<ProviderApplication[]>('sika_applications', []);
  const [approvedArtisans, setApprovedArtisans] = usePersisted<Artisan[]>('sika_approved_artisans', []);
  const [products, setProducts] = usePersisted<Product[]>('sika_products', SEED_PRODUCTS);
  const [notifications, setNotifications] = usePersisted<AppNotification[]>('sika_notifications', []);
  const [savedMorpho, setSavedMorpho] = usePersisted<MorphoProfile | null>('sika_morpho', null);

  const account = accounts.find((a) => a.id === sessionId) || null;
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
  const [pinQuickUrl, setPinQuickUrl] = useState('');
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
        showToast('Maisons triées par proximité');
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
      text += `\n\n📐 Mon Passeport Morpho SIKA : épaules ${m.shoulders} cm · poitrine ${m.bust} cm · taille ${m.waist} cm · hanches ${m.hips} cm · stature ${m.height} cm`;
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
      const acc: ClientAccount = {
        role: 'client',
        id: 'demo-cli-femme',
        firstName: 'Sena',
        lastName: 'Dogbé',
        gender: 'femme',
        phone: '+228 91 12 90 45',
        city: 'Lomé',
        interests: ['couture', 'coiffure', 'maquillage'],
        createdAt: new Date().toISOString(),
      };
      login(acc);
      setLoginOpen(false);
      showToast('Connectée en tant que Sena (Profil Femme)');
    } else if (kind === 'homme') {
      const acc: ClientAccount = {
        role: 'client',
        id: 'demo-cli-homme',
        firstName: 'Mawuli',
        lastName: 'Olympio',
        gender: 'homme',
        phone: '+228 90 45 78 91',
        city: 'Lomé',
        interests: ['couture', 'barbier'],
        createdAt: new Date().toISOString(),
      };
      login(acc);
      setLoginOpen(false);
      showToast('Connecté en tant que Mawuli (Profil Homme)');
    } else {
      const acc: ProviderAccount = {
        role: 'provider',
        id: 'demo-pro-koffi',
        applicationId: 'dos-koffi',
        artisanId: 'artisan-1',
        firstName: 'Maître Koffi',
        businessName: 'Maison Koffi Sartorial',
        category: 'couture',
        createdAt: new Date().toISOString(),
      };
      login(acc);
      setLoginOpen(false);
      navigate('pro');
      showToast('Bienvenue dans l’espace Maison Koffi Sartorial');
    }
  };

  const handleClientCreated = (c: ClientAccount) => {
    login(c);
    setSignupOpen(false);
    notify(
      c.id,
      `Bienvenue dans le Cercle SIKA, ${c.firstName}`,
      `Votre édition ${c.gender === 'femme' ? 'Femme' : 'Homme'} est prête. Toutes les Maisons présentées sont auditées à Lomé.`,
      'success'
    );
    showToast(`Bienvenue sur SIKA, ${c.firstName} !`);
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
    notify(
      acc.id,
      'Dossier transmis au Comité SIKA',
      `Votre dossier ${app.id.toUpperCase()} est en cours d’inspection (2 à 3 jours ouvrés).`,
      'info'
    );
    notify('admin', 'Nouvelle candidature Maison', `${app.businessName} (${app.category}, ${app.city}) attend votre examen.`, 'warning');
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
        reviewsCount: 1,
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
          legalStatus: 'Maison Vérifiée SIKA · Lomé',
          submittedAt: new Date(app.createdAt).toLocaleDateString('fr-FR'),
          adminFeedback: note,
        },
        avatar: app.portrait || '',
        coverImage: app.workshopPhoto || '',
        bio: app.bio,
        phone: app.phone,
        whatsapp: (app.whatsapp || app.phone).replace(/\D/g, ''),
        address: `${app.address}, Quartier ${app.district}, ${app.city}`,
        city: app.city,
        country: 'Togo',
        coordinates: app.coordinates || { lat: 6.1375, lng: 1.2123 },
        basePriceEUR: app.basePriceEUR,
        specialties: app.specialties,
        stats: { posts: 2, clients: 10, rating: 5 },
        services: [
          {
            id: uid('srv'),
            name: app.specialties[0] || 'Prestation Signature',
            description: 'Prestation sur-mesure en atelier',
            durationMinutes: 60,
            priceEUR: app.basePriceEUR,
          },
        ],
        instagramFeed: [
          { id: uid('ig'), image: app.workshopPhoto || '', title: 'Notre showroom', likes: 12, comments: 2, tag: 'atelier' },
          { id: uid('ig'), image: app.portrait || '', title: 'Direction artistique', likes: 19, comments: 4, tag: 'équipe' },
        ],
      };
      setApprovedArtisans((p) => [...p.filter((a) => a.id !== artisanId), artisan]);
      if (owner) {
        setAccounts((p) => p.map((a) => (a.id === owner.id ? { ...owner, artisanId } : a)));
        notify(
          owner.id,
          'Label SIKA accordé !',
          `Félicitations ! Votre Maison est désormais publiée sur SIKA. Note du comité : ${note}`,
          'success'
        );
      }
      showToast(`${app.businessName} validé et publié sur SIKA`);
    } else {
      if (owner) notify(owner.id, 'Dossier non retenu', `Motif : ${note}`, 'warning');
      showToast(`Dossier ${app.businessName} refusé`);
    }
  };

  const adminLogin = () => {
    const code = window.prompt('Code Comité SIKA (démo : admin)');
    if (code?.trim().toLowerCase() !== 'admin') return code !== null && showToast('Code incorrect');
    login({ role: 'admin', id: 'admin-root', firstName: 'Comité SIKA' });
    navigate('admin');
  };

  const logout = () => {
    setSessionId(null);
    navigate('home');
    showToast('Déconnecté');
  };

  const handleQuickPinterestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetArtisan = publicArtisans.find((a) => (gender === 'homme' ? a.genderTarget === 'homme' : a.genderTarget === 'femme')) || publicArtisans[0];
    const isDirect = /\.(jpg|jpeg|png|webp|avif)/i.test(pinQuickUrl) || pinQuickUrl.includes('pinimg.com');
    openChat(targetArtisan, {
      id: `pin-${Date.now()}`,
      image: isDirect ? pinQuickUrl.trim() : targetArtisan.coverImage,
      title: pinQuickUrl.trim() ? `Inspiration Pinterest (${pinQuickUrl.trim()})` : 'Modèle d’inspiration Pinterest',
      likes: 0,
      comments: 0,
      tag: 'Pinterest',
    });
    setPinQuickUrl('');
  };

  /* ───────── Provider context ───────── */
  const providerApp = account?.role === 'provider' ? applications.find((a) => a.id === account.applicationId) : undefined;
  const providerArtisan = account?.role === 'provider' && account.artisanId ? allArtisans.find((a) => a.id === account.artisanId) : undefined;

  const featuredArtisan = gender === 'homme' ? publicArtisans[0] : publicArtisans[1] || publicArtisans[0];
  const cats = catsFor(gender);

  /* ═════════════════════════ RENDER ═════════════════════════ */
  return (
    <div className="min-h-screen flex flex-col pb-16 md:pb-0">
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
        onLogin={() => setLoginOpen(true)}
        onBecomePro={() => setApplyOpen(true)}
        onLogout={logout}
        onOpenChat={() => setChatOpen(true)}
        onOpenScanner={() => setScannerOpen(true)}
        onAdminLogin={adminLogin}
      />

      {/* ═════════ HOME ═════════ */}
      {view === 'home' && (
        <main className="flex-1">
          {/* EDITORIAL TYPOGRAPHIC HERO */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-16 grid lg:grid-cols-[1.25fr_0.95fr] gap-10 lg:gap-14 items-center">
            <div>
              <div className="inline-flex items-center gap-2.5 rounded-full bg-white border border-line pl-2 pr-4 py-1.5 text-xs font-semibold animate-fadeUp">
                <span className="bg-ink text-saffron rounded-full px-2.5 py-0.5 flex items-center gap-1 font-bold tracking-wider uppercase text-[10px]">
                  <ShieldCheck className="w-3 h-3" /> Label SIKA
                </span>
                <span>Les Maisons & Studios vérifiés de Lomé</span>
              </div>

              <h1 className="mt-6 text-[46px] leading-[0.95] sm:text-7xl lg:text-[86px] font-black tracking-[-0.045em] animate-fadeUp delay-1">
                L’or du style,
                <br />
                façonné à{' '}
                <span className="font-editorial italic font-normal tracking-normal">Lomé.</span>
              </h1>

              <p className="mt-6 text-base sm:text-lg text-muted max-w-xl leading-relaxed animate-fadeUp delay-2">
                {gender === 'homme'
                  ? 'Maîtres tailleurs sartoriaux, Barber Clubs privés et étoffes d’exception (Bazin Getzner, Pagne tissé de Kpalimé, Laine Super 130s). Audités un par un.'
                  : gender === 'femme'
                  ? 'Maisons de Haute Parure, Kaba & Slit, studios Knotless sans tension et Make-up Artists Haute Définition. Audités un par un.'
                  : 'SIKA réunit les meilleures maisons de couture sur-mesure, studios de coiffure, make-up artists et maîtres barbiers du Togo.'}
              </p>

              {/* Search Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  navigate('explore');
                }}
                className="mt-8 bg-white rounded-full border border-line shadow-[0_8px_30px_rgba(14,14,12,.06)] p-2 flex items-center gap-1 max-w-xl animate-fadeUp delay-3"
              >
                <div className="flex-1 flex items-center gap-2.5 pl-4 min-w-0">
                  <Search className="w-5 h-5 text-muted shrink-0" />
                  <input
                    id="hero-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                      gender === 'homme'
                        ? 'Ensemble Sénateur, Skin Fade, Agbada, Adawlato…'
                        : 'Kaba Vlisco, Boho Knotless, Make-up Dot, Tokoin…'
                    }
                    className="w-full py-2.5 bg-transparent outline-none text-[15px] placeholder:text-[#A9A69E]"
                  />
                </div>
                <button
                  type="button"
                  onClick={locate}
                  className="hidden sm:flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-paper"
                  title="Trier par distance"
                >
                  <Crosshair className="w-4 h-4 text-trust" /> {userCoords ? 'Localisé' : 'Autour de moi'}
                </button>
                <button type="submit" className="btn-ink !py-3">
                  Explorer
                </button>
              </form>

              {/* Persona Switcher */}
              <div className="mt-6 flex flex-wrap items-center gap-2.5 text-sm animate-fadeUp delay-3">
                <span className="text-xs font-bold uppercase tracking-widest text-muted mr-1">Vestiaire :</span>
                {(['femme', 'homme'] as GenderPersona[]).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGuestGender(guestGender === g ? null : g)}
                    className={`chip !py-1.5 ${gender === g ? 'chip-active' : ''}`}
                  >
                    {g === 'femme' ? 'Édition Femme' : 'Édition Homme'}
                  </button>
                ))}
                {gender && (
                  <button onClick={() => setGuestGender(null)} className="text-xs text-muted underline hover:text-ink ml-1">
                    Tout voir
                  </button>
                )}
              </div>

              {/* Typographic Key Metrics */}
              <dl className="mt-10 pt-8 border-t border-line grid grid-cols-3 max-w-lg gap-6">
                {[
                  ['0' + publicArtisans.length, 'Maisons & Studios'],
                  ['4.96 ★', 'Excellence moyenne'],
                  ['100 %', 'Audités à Lomé'],
                ].map(([v, l]) => (
                  <div key={l}>
                    <dt className="text-2xl sm:text-3xl font-black tracking-tight">{v}</dt>
                    <dd className="text-xs text-muted mt-0.5">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* EDITORIAL MAGAZINE SHOWCASE CARD (Real photography + Strong Typography) */}
            {featuredArtisan && (
              <div className="relative animate-fadeUp delay-2">
                <div className="bg-ink text-white rounded-[32px] p-6 sm:p-8 shadow-2xl border border-ink">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-white/60 pb-4 border-b border-white/10">
                    <span>MAISON À LA UNE · LOMÉ 228</span>
                    <span className="text-saffron">6° 08&apos; N, 1° 13&apos; E</span>
                  </div>

                  <div className="mt-5">
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">
                      {CATEGORY_META[featuredArtisan.category].houseLabel}
                    </span>
                    <h2 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight">
                      {featuredArtisan.name.split('—')[0].trim()}
                    </h2>
                    <p className="font-editorial italic text-lg text-white/75">
                      {featuredArtisan.title}
                    </p>
                  </div>

                  {/* Single Curated Real Photo */}
                  <div
                    onClick={() => setProfile(featuredArtisan)}
                    className="mt-5 relative aspect-[16/10] rounded-2xl overflow-hidden cursor-pointer group"
                  >
                    <img
                      src={featuredArtisan.coverImage}
                      alt={featuredArtisan.name}
                      className="w-full h-full object-cover img-zoom"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs">
                      <span className="bg-white/95 text-ink font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-trust" /> Atelier contrôlé
                      </span>
                      <span className="bg-saffron text-ink font-black px-3 py-1 rounded-full">
                        Dès {formatPrice(featuredArtisan.basePriceEUR, currency)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                    <div className="text-xs text-white/70 truncate">
                      📍 {featuredArtisan.address}
                    </div>
                    <button
                      onClick={() => setProfile(featuredArtisan)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-saffron hover:underline shrink-0"
                    >
                      Découvrir la Maison <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Marquee */}
          <div className="border-y border-line bg-white overflow-hidden py-4">
            <div className="flex w-max animate-marquee gap-12 text-xs font-bold uppercase tracking-[0.18em] text-ink-2 whitespace-nowrap">
              {Array.from({ length: 2 }).flatMap((_, k) =>
                [
                  'Bazin Riche Getzner',
                  'Kaba & Slit Haute Parure',
                  'Ensemble Sénateur Sur-Mesure',
                  'Pagne Tissé d’Agomé-Palimé',
                  'Goddess Knotless Braids',
                  'Vlisco Super-Wax',
                  'Skin Fade & Coupe-Chou',
                  'Make-up Mariée & Gele Aso-Oke',
                  'Karité Pur de Sokodé',
                ].map((t) => (
                  <span key={t + k} className="flex items-center gap-12">
                    {t} <span className="w-1.5 h-1.5 rounded-full bg-saffron" />
                  </span>
                ))
              )}
            </div>
          </div>

          {/* 100% TYPOGRAPHIC ARCHITECTURAL CATEGORIES (No AI Photos) */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Répertoire Officiel · Lomé</p>
                <h2 className="text-4xl sm:text-5xl font-black mt-2">
                  Quatre disciplines <span className="font-editorial italic font-normal">d’excellence.</span>
                </h2>
              </div>
              <button
                onClick={() => navigate('explore')}
                className="inline-flex items-center gap-1.5 text-sm font-bold underline underline-offset-4"
              >
                Explorer tout le répertoire <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className={`mt-10 grid grid-cols-1 sm:grid-cols-2 ${cats.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4 sm:gap-5`}>
              {cats.map((c) => {
                const meta = CATEGORY_META[c];
                const n = publicArtisans.filter((a) => a.category === c).length;
                return (
                  <button
                    key={c}
                    onClick={() => {
                      setCategory(c);
                      navigate('explore');
                    }}
                    className="group relative rounded-3xl bg-white border border-line hover:bg-ink hover:text-white hover:border-ink transition-all duration-300 p-7 text-left flex flex-col justify-between min-h-[290px]"
                  >
                    <div className="flex items-start justify-between">
                      <span className="font-editorial italic text-5xl sm:text-6xl leading-none text-saffron-deep group-hover:text-saffron">
                        {meta.num}
                      </span>
                      <span className="w-10 h-10 rounded-full border border-line group-hover:border-white/20 group-hover:bg-saffron group-hover:text-ink flex items-center justify-center transition">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </div>

                    <div className="my-6">
                      <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted group-hover:text-white/60">
                        {meta.houseLabel}
                      </div>
                      <h3 className="text-2xl font-black mt-1 tracking-tight leading-snug">
                        {meta.label}
                      </h3>
                      <p className="text-xs text-muted group-hover:text-white/75 mt-2 leading-relaxed">
                        {(gender === 'homme' ? meta.tagH : meta.tagF) || meta.tagF || meta.tagH}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-line group-hover:border-white/15 flex items-center justify-between text-xs font-semibold">
                      <span>{n} Maison(s) vérifiée(s)</span>
                      <span className="font-editorial italic text-sm">Lomé →</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* TOP LOCAL MAISONS */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Sélection SIKA 228</p>
                <h2 className="text-4xl sm:text-5xl font-black mt-2">
                  Maisons & Studios <span className="font-editorial italic font-normal">de référence</span>
                </h2>
              </div>
              <button onClick={() => navigate('explore')} className="btn-ghost !py-2.5 self-start sm:self-auto">
                Voir les {visible.length} adresses
              </button>
            </div>

            {/* Quick District Bar */}
            <div className="mt-6 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-muted shrink-0 mr-1">Quartiers :</span>
              {LOME_DISTRICTS.map((d) => (
                <button
                  key={d}
                  onClick={() => setDistrictFilter(d)}
                  className={`chip !py-1.5 !text-xs ${districtFilter === d ? 'chip-active' : ''}`}
                >
                  {d === 'Tous' ? 'Tout Lomé' : d}
                </button>
              ))}
            </div>

            <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.slice(0, 6).map((a) => (
                <ArtisanCard
                  key={a.id}
                  artisan={a}
                  currentCurrency={currency}
                  distanceKm={a._d}
                  onOpenProfile={setProfile}
                  onOpenChat={(x) => openChat(x)}
                  onOpenWhatsApp={(x) => openWhatsApp(x)}
                />
              ))}
            </div>
          </section>

          {/* PINTEREST CONCIERGE BANNER */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
            <div className="rounded-[32px] bg-white border-2 border-ink p-8 sm:p-12 grid lg:grid-cols-[1.2fr_1fr] gap-8 items-center">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-saffron px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
                  📌 Conciergerie Pinterest × SIKA
                </span>
                <h2 className="text-3xl sm:text-5xl font-black mt-4 leading-[1.02]">
                  Vous avez repéré une tenue ou une coiffure sur <span className="font-editorial italic font-normal">Pinterest</span> ?
                </h2>
                <p className="mt-3 text-muted max-w-xl">
                  Collez le lien de votre épingle Pinterest (ou décrivez le modèle) : nous l’attachons directement à votre Passeport Morpho pour que nos Maisons de Lomé vous chiffrent la réalisation sur-mesure.
                </p>
              </div>
              <form onSubmit={handleQuickPinterestSubmit} className="bg-paper rounded-2xl p-5 border border-line space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-ink">
                  Lien de l’épingle Pinterest ou description du look
                </label>
                <input
                  type="text"
                  value={pinQuickUrl}
                  onChange={(e) => setPinQuickUrl(e.target.value)}
                  placeholder="https://pin.it/... ou ex: Kaba corset doré en Bazin..."
                  className="field !bg-white"
                />
                <button type="submit" className="btn-ink w-full">
                  Envoyer ce modèle à une Maison Vérifiée <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </section>

          {/* TRUST MANIFESTO */}
          <section className="bg-ink text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 grid lg:grid-cols-[1fr_1.2fr] gap-14 items-center">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-saffron">Charte d’Excellence SIKA</p>
                <h2 className="text-4xl sm:text-6xl font-black mt-4 leading-[1]">
                  Aucune Maison n’entre
                  <br />
                  <span className="font-editorial italic font-normal text-saffron">sans audit sur place.</span>
                </h2>
                <p className="mt-6 text-white/65 text-lg max-w-md">
                  Vous confiez vos pagnes Vlisco, vos Bazin Getzner, vos cheveux et votre mariage. Chaque adresse SIKA fait l’objet d’une vérification rigoureuse à Lomé.
                </p>
                <button onClick={() => setApplyOpen(true)} className="btn-saffron mt-8">
                  Candidater au Label SIKA <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <ol className="grid sm:grid-cols-2 gap-4">
                {[
                  { i: <BadgeCheck className="w-6 h-6" />, t: 'Identité & Maîtrise', s: 'Pièce d’identité officielle et vérification du maître d’atelier.' },
                  { i: <MapPin className="w-6 h-6" />, t: 'Showroom & Atelier GPS', s: 'Inspection de l’atelier réel à Lomé (propreté, équipement, accueil).' },
                  { i: <FileCheck2 className="w-6 h-6" />, t: 'Diplôme & Portfolio', s: 'Chambre des Métiers, diplôme de couture/coiffure et finitions contrôlées.' },
                  { i: <ShieldCheck className="w-6 h-6" />, t: 'Tarifs Transparents', s: 'Grille officielle en FCFA sans surprise. Paiement T-Money & Flooz.' },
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

          {/* SHOP PREVIEW */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Galerie Marchande SIKA</p>
                <h2 className="text-4xl sm:text-5xl font-black mt-2">
                  Étoffes nobles & <span className="font-editorial italic font-normal">élixirs</span>
                </h2>
                <p className="text-muted mt-2">
                  Commandez directement auprès des Maisons de Lomé : Bazin Getzner, Pagne tissé de Kpalimé, Vlisco, Karité de Sokodé.
                </p>
              </div>
              <button onClick={() => navigate('shop')} className="btn-ghost !py-2.5 shrink-0">
                <Store className="w-4 h-4" /> Toute la galerie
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
                onWhatsApp={(a, p) =>
                  openWhatsApp(
                    a,
                    `Bonjour, je souhaite commander « ${p.name} » (${formatPrice(p.priceEUR, currency)} ${p.unit}) vu sur SIKA. Est-il disponible ?`
                  )
                }
              />
            </div>
          </section>

          {/* TYPOGRAPHIC MORPHO PASSPORT BAND (Zero AI Photo) */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
            <div className="rounded-[32px] bg-saffron overflow-hidden grid lg:grid-cols-[1.2fr_1fr] items-stretch border border-ink/10">
              <div className="p-8 sm:p-14 flex flex-col justify-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink">Passeport Morphologique SIKA</p>
                <h2 className="text-4xl sm:text-5xl font-black mt-3 leading-[1]">
                  Vos mensurations exactes.
                  <br />
                  <span className="font-editorial italic font-normal">Zéro retouche inutile.</span>
                </h2>
                <p className="mt-4 text-ink-2 max-w-md leading-relaxed">
                  Notre outil d’analyse calcule vos mesures sartoriales (épaules, poitrine, taille, bassin, longueur Kaba ou Sénateur) et les transmet en un clic à votre maître tailleur.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button onClick={() => setScannerOpen(true)} className="btn-ink">
                    <Ruler className="w-4 h-4" /> {savedMorpho ? 'Mettre à jour mes mesures' : 'Créer mon Passeport Morpho'}
                  </button>
                  {savedMorpho && (
                    <button onClick={() => setPassportOpen(true)} className="btn-ghost">
                      Afficher mon Certificat
                    </button>
                  )}
                </div>
              </div>

              {/* Architectural Typographic Measurement Spec Panel instead of AI image */}
              <div className="bg-ink text-white p-8 sm:p-10 flex flex-col justify-between">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-saffron block">
                      STANDARD SARTORIAL SIKA-228
                    </span>
                    <span className="font-bold text-lg">
                      {savedMorpho ? `Profil : ${savedMorpho.silhouette}` : 'Spécimen de Fiche Tailleur'}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-trust text-white text-[10px] font-bold uppercase tracking-wider">
                    Précision 98.4%
                  </span>
                </div>

                <div className="my-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[
                    ['ÉPAULES', `${savedMorpho?.measurements.shoulders || 45} cm`],
                    ['POITRINE', `${savedMorpho?.measurements.bust || 96} cm`],
                    ['TAILLE', `${savedMorpho?.measurements.waist || 76} cm`],
                    ['BASSIN', `${savedMorpho?.measurements.hips || 98} cm`],
                    ['STATURE', `${savedMorpho?.measurements.height || 176} cm`],
                    ['BRAS', `${savedMorpho?.measurements.armLength || 62} cm`],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
                      <div className="text-[10px] font-mono text-white/50">{k}</div>
                      <div className="text-xl font-black font-mono text-saffron mt-1">{v}</div>
                    </div>
                  ))}
                </div>

                <div className="text-xs text-white/60 flex items-center justify-between pt-3 border-t border-white/10">
                  <span>Compatible avec toutes les Maisons de Couture SIKA</span>
                  <span className="font-mono text-white">LOMÉ · TG</span>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* ═════════ EXPLORE ═════════ */}
      {view === 'explore' && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="eyebrow">
                {gender ? `Édition ${gender === 'femme' ? 'Femme' : 'Homme'} · Lomé` : 'Répertoire Officiel SIKA · Lomé'}
              </p>
              <h1 className="text-4xl sm:text-5xl font-black mt-2">
                {category === 'all' ? 'Maisons & Studios Vérifiés' : CATEGORY_META[category].label}
              </h1>
              <p className="text-muted mt-1">
                {visible.length} adresse(s) d’excellence
                {districtFilter !== 'Tous' && ` · Quartier ${districtFilter}`}
                {userCoords && ' · triées par proximité'}
              </p>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 lg:w-80">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="explore-search"
                  className="field !rounded-full !py-2.5 !pl-10 text-sm"
                  placeholder="Maison, spécialité, quartier…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <button onClick={locate} className={`chip ${userCoords ? 'chip-active' : ''}`} title="Près de moi">
                <Crosshair className="w-4 h-4" />
              </button>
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

          {/* Discipline Filter */}
          <div className="mt-6 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <button onClick={() => setCategory('all')} className={`chip ${category === 'all' ? 'chip-active' : ''}`}>
              Toutes les Maisons
            </button>
            {cats.map((c) => (
              <button key={c} onClick={() => setCategory(c)} className={`chip ${category === c ? 'chip-active' : ''}`}>
                {CATEGORY_META[c].label}
              </button>
            ))}
            {category === 'couture' && (
              <button onClick={() => setScannerOpen(true)} className="chip !bg-saffron !border-saffron font-bold">
                <Ruler className="w-4 h-4" /> Passeport Morpho IA
              </button>
            )}
          </div>

          {/* District Filter */}
          <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-xs font-bold uppercase tracking-wider text-muted shrink-0">Quartier :</span>
            {LOME_DISTRICTS.map((d) => (
              <button
                key={d}
                onClick={() => setDistrictFilter(d)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition whitespace-nowrap ${
                  districtFilter === d ? 'bg-ink text-white border-ink' : 'bg-white/70 border-line text-muted hover:text-ink'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="mt-8">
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
                  <ArtisanCard
                    key={a.id}
                    artisan={a}
                    currentCurrency={currency}
                    distanceKm={a._d}
                    onOpenProfile={setProfile}
                    onOpenChat={(x) => openChat(x)}
                    onOpenWhatsApp={(x) => openWhatsApp(x)}
                  />
                ))}
              </div>
            ) : (
              <div className="card p-14 text-center">
                <p className="font-bold text-lg">Aucune Maison ne correspond à ces critères.</p>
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

      {/* ═════════ SHOP ═════════ */}
      {view === 'shop' && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <p className="eyebrow">Galerie Marchande SIKA · Lomé</p>
          <h1 className="text-4xl sm:text-5xl font-black mt-2 mb-3">
            Étoffes nobles & <span className="font-editorial italic font-normal">soins d’atelier</span>
          </h1>
          <p className="text-muted mb-8 max-w-2xl">
            Bazin Riche Getzner, Pagne tissé d’Agomé-Palimé, Vlisco Super-Wax, Gele Aso-Oke et Karité pur du Togo — vendus en direct par nos Maisons vérifiées.
          </p>
          <Shop
            products={products}
            artisans={allArtisans}
            currency={currency}
            gender={gender}
            onOpenArtisan={setProfile}
            onChat={(a, p) => openChat(a, productAsPost(p))}
            onWhatsApp={(a, p) =>
              openWhatsApp(
                a,
                `Bonjour, je suis intéressé(e) par « ${p.name} » (${formatPrice(p.priceEUR, currency)} ${p.unit}) vu sur SIKA. Est-il disponible ?`
              )
            }
          />
        </main>
      )}

      {/* ═════════ PRO ═════════ */}
      {view === 'pro' && (
        <main className="flex-1">
          {account?.role !== 'provider' ? (
            <div className="max-w-xl mx-auto px-4 py-24 text-center">
              <ShieldCheck className="w-12 h-12 mx-auto text-trust" />
              <h1 className="text-4xl font-black mt-4">Espace réservé aux Maisons SIKA</h1>
              <p className="text-muted mt-3">
                Pour garantir l’excellence du répertoire, l’espace pro s’ouvre après validation de votre atelier par le comité SIKA Lomé.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <button onClick={() => setApplyOpen(true)} className="btn-ink">
                  Candidater au Label SIKA
                </button>
                <button onClick={() => loginDemo('pro')} className="btn-ghost">
                  Explorer la démo Maison Koffi
                </button>
              </div>
            </div>
          ) : providerArtisan ? (
            <>
              <div className="bg-white border-b border-line">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                  <div className="flex items-center gap-4">
                    <img src={providerArtisan.avatar} className="w-14 h-14 rounded-2xl object-cover" alt="" />
                    <div>
                      <div className="font-black text-xl">{providerArtisan.name}</div>
                      <span className="verified-badge">
                        <ShieldCheck className="w-3 h-3" /> Maison Vérifiée SIKA
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={() => setProTab('shop')} className={`chip ${proTab === 'shop' ? 'chip-active' : ''}`}>
                      <Store className="w-4 h-4" /> Mes Étoffes & Produits
                    </button>
                    <button onClick={() => setProTab('crm')} className={`chip ${proTab === 'crm' ? 'chip-active' : ''}`}>
                      <ClipboardList className="w-4 h-4" /> Commandes & Mensurations
                    </button>
                    <button onClick={() => setProfile(providerArtisan)} className="chip">
                      Voir ma page publique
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
                    showToast('Article publié dans la galerie SIKA');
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
            /* Pending / refused */
            <div className="max-w-2xl mx-auto px-4 py-16 sm:py-24">
              {providerApp?.status === 'refuse' ? (
                <div className="text-center">
                  <span className="w-16 h-16 rounded-full bg-danger/10 text-danger inline-flex items-center justify-center">
                    <ShieldX className="w-7 h-7" />
                  </span>
                  <h1 className="text-4xl font-black mt-5">Dossier non retenu</h1>
                  <p className="text-muted mt-3">{providerApp.adminNote}</p>
                  <button onClick={() => setApplyOpen(true)} className="btn-ink mt-8">
                    Soumettre une nouvelle candidature
                  </button>
                </div>
              ) : (
                <div>
                  <span className="w-16 h-16 rounded-full bg-saffron inline-flex items-center justify-center">
                    <Clock className="w-7 h-7" />
                  </span>
                  <h1 className="text-4xl sm:text-5xl font-black mt-5">Votre dossier est en audit.</h1>
                  <p className="text-muted mt-3 text-lg">
                    Merci {account.firstName}. Le comité SIKA examine vos pièces et votre atelier à Lomé. Comptez{' '}
                    <strong className="text-ink">2 à 3 jours ouvrés</strong>.
                  </p>
                  <div className="mt-10 card p-6">
                    <div className="text-xs text-muted">Référence Dossier</div>
                    <div className="font-mono font-bold">{providerApp?.id.toUpperCase()}</div>
                    <div className="mt-6 relative">
                      <div className="absolute left-3 top-3 bottom-3 w-px bg-line" />
                      {[
                        { t: 'Candidature déposée', s: providerApp && new Date(providerApp.createdAt).toLocaleString('fr-FR'), state: 'done' },
                        { t: 'Audit des qualifications', s: 'En cours', state: 'current' },
                        { t: 'Vérification de l’atelier à Lomé', s: 'À venir', state: 'todo' },
                        { t: 'Attribution du Label SIKA Vérifié', s: 'À venir', state: 'todo' },
                      ].map((x) => (
                        <div key={x.t} className="relative flex gap-4 pb-6 last:pb-0">
                          <span
                            className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                              x.state === 'done'
                                ? 'bg-trust text-white'
                                : x.state === 'current'
                                ? 'bg-saffron ring-4 ring-saffron/30'
                                : 'bg-white border border-line'
                            }`}
                          >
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
                  <p className="text-xs text-muted mt-6">
                    Astuce démo : connectez-vous au Comité SIKA (pied de page, code : admin) pour approuver ce dossier en direct.
                  </p>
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
            <h1 className="text-3xl font-black">Comité SIKA</h1>
            <button onClick={adminLogin} className="btn-ink mt-6">
              Accéder à la console
            </button>
          </main>
        ))}

      {/* ═════════ FOOTER ═════════ */}
      <footer className="mt-auto bg-ink text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-saffron text-ink flex items-center justify-center font-editorial italic text-2xl">
                S
              </span>
              <div>
                <span className="font-black text-xl tracking-tight block leading-none">SIKA</span>
                <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-white/50">Lomé · Togo</span>
              </div>
            </div>
            <p className="text-white/55 text-sm mt-4 max-w-xs">
              L’or du savoir-faire artisanal : Maisons de couture, studios capillaires, make-up et Barber Clubs vérifiés à Lomé.
            </p>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-white/40">Cercle Client</div>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <button onClick={() => navigate('explore')} className="hover:text-white">
                  Maisons & Studios
                </button>
              </li>
              <li>
                <button onClick={() => navigate('shop')} className="hover:text-white">
                  Galerie d’étoffes & soins
                </button>
              </li>
              <li>
                <button onClick={() => setScannerOpen(true)} className="hover:text-white">
                  Passeport Morphologique IA
                </button>
              </li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-white/40">Maisons Partenaires</div>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <button onClick={() => setApplyOpen(true)} className="hover:text-white">
                  Candidater au Label SIKA
                </button>
              </li>
              <li>
                <button onClick={() => navigate('pro')} className="hover:text-white">
                  Espace Maison Pro
                </button>
              </li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-white/40">Accès</div>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <button onClick={() => setLoginOpen(true)} className="hover:text-white">
                  Se connecter / Démo 1-clic
                </button>
              </li>
              <li>
                <button id="admin-access" onClick={adminLogin} className="hover:text-white">
                  Comité de vérification
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-white/40">
          © {new Date().getFullYear()} SIKA Lomé · Paiements T-Money, Flooz & espèces acceptés directement auprès de nos Maisons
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

      {/* TYPOGRAPHIC LOGIN & 1-CLICK DEMO SHEET (Zero AI Photos) */}
      <Sheet open={loginOpen} onClose={() => setLoginOpen(false)} size="sm" label="Connexion SIKA">
        <div className="p-6 sm:p-8">
          <p className="eyebrow">Cercle SIKA · Lomé</p>
          <h2 className="text-3xl font-black mt-1">Accéder à mon espace</h2>
          <p className="text-sm text-muted mt-1">
            Retrouvez votre Passeport Morpho, vos favoris et vos échanges avec les Maisons.
          </p>

          {/* 1-Click Demo Profiles for effortless testing */}
          <div className="mt-6">
            <div className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-saffron-deep" /> Accès rapide Démo (1 clic)
            </div>
            <div className="space-y-2">
              <button
                onClick={() => loginDemo('femme')}
                className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-line bg-white hover:border-ink transition text-left"
              >
                <div>
                  <div className="font-bold text-sm">Sena Dogbé · Édition Femme</div>
                  <div className="text-xs text-muted">Cliente Lomé · Couture Kaba, Coiffure & Make-up</div>
                </div>
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-paper">01 →</span>
              </button>

              <button
                onClick={() => loginDemo('homme')}
                className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-line bg-white hover:border-ink transition text-left"
              >
                <div>
                  <div className="font-bold text-sm">Mawuli Olympio · Édition Homme</div>
                  <div className="text-xs text-muted">Client Lomé · Tailleur Sénateur & Barber Club</div>
                </div>
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-paper">02 →</span>
              </button>

              <button
                onClick={() => loginDemo('pro')}
                className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-ink bg-ink text-white hover:bg-ink-2 transition text-left"
              >
                <div>
                  <div className="font-bold text-sm text-saffron">Maison Koffi Sartorial (Espace Pro)</div>
                  <div className="text-xs text-white/70">Gérer la boutique d’étoffes, le CRM & les mesures clients</div>
                </div>
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-white/10 text-saffron">PRO →</span>
              </button>
            </div>
          </div>

          {accounts.length > 0 && (
            <div className="mt-6 pt-6 border-t border-line">
              <div className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2.5">
                Comptes enregistrés sur cet appareil
              </div>
              <ul className="space-y-2">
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
                      <span className="w-9 h-9 rounded-full bg-ink text-saffron text-sm font-bold flex items-center justify-center">
                        {a.firstName[0]}
                      </span>
                      <div>
                        <div className="font-semibold text-sm">
                          {a.firstName}
                          {a.role === 'provider' && ` · ${a.businessName}`}
                        </div>
                        <div className="text-xs text-muted">
                          {a.role === 'client' ? 'Membre SIKA' : a.role === 'provider' ? 'Maison Partenaire' : 'Comité SIKA'}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            onClick={() => {
              setLoginOpen(false);
              setSignupOpen(true);
            }}
            className="btn-ghost w-full mt-6"
          >
            Créer un nouveau compte membre
          </button>
        </div>
      </Sheet>

      <MorphoScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        savedMorpho={savedMorpho}
        onSaveMorpho={(m) => {
          setSavedMorpho(m);
          showToast(`Passeport Morpho enregistré (${m.silhouette})`);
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
          showToast('Rendez-vous confirmé auprès de la Maison');
        }}
        onOpenWhatsApp={(a, msg) => openWhatsApp(a, msg)}
      />
      <MorphoPassportModal isOpen={passportOpen} onClose={() => setPassportOpen(false)} morpho={savedMorpho} />
    </div>
  );
}
