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
  ProviderAccount,
  ProviderApplication,
  ServiceItem,
} from './types';
import { INITIAL_ARTISANS, INITIAL_ORDERS, INITIAL_DIGITAL_MEASUREMENTS } from './data/mockArtisans';
import { calculateDistanceKm } from './utils/geo';
import { usePersisted, uid } from './utils/storage';
import {
  applyRemoteDeletions,
  broadcastBackendSync,
  ensureSeedApplications,
  getDeletedIds,
  getSuspendedArtisanIds,
  hydrateVisibilityFromCloud,
  mergeVisibleArtisans,
  onBackendSync,
  submitAndActivateProviderApplication,
} from './services/backendService';
import {
  checkGoogleRedirectResult,
  GoogleUserInfo,
  isFirebaseConfigured,
  onFirebaseAuthChange,
  signInWithGoogle,
  signOutFirebase,
  uploadDataUrlToStorage,
} from './services/firebase';
import {
  saveApplicationToFirestore,
  saveArtisanToFirestore,
  saveBookingToFirestore,
  saveUserToFirestore,
  subscribeFirestoreApplications,
  subscribeFirestoreArtisans,
  subscribeFirestoreReviews,
  subscribeFirestoreThreads,
  subscribeFirestoreUsers,
  subscribeFirestoreVisibility,
} from './services/firestoreService';
import { hydrateReviewsFromCloud, hydrateThreadsFromCloud } from './services/chatService';
import { GoogleButton } from './components/GoogleButton';
import { Header, View } from './components/Header';
import { PhotosManager } from './components/PhotosManager';
import { ProviderProfileEditor } from './components/ProviderProfileEditor';
import { ProviderMessages } from './components/ProviderMessages';
import { ClientProfile } from './components/ClientProfile';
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
import { Sheet, Toast } from './components/ui';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Mail,
  Map as MapIcon,
  Phone,
  Ruler,
  Search,
  ShieldCheck,
  ShieldX,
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
  const [deletedIds, setDeletedIds] = useState<string[]>(() => getDeletedIds());
  const [notifications, setNotifications] = usePersisted<AppNotification[]>('sika_notifications', []);
  const [savedMorpho, setSavedMorpho] = usePersisted<MorphoProfile | null>('sika_morpho', null);

  // Nettoyer les anciens produits mis en cache (fonctionnalité boutique supprimée)
  useEffect(() => {
    try {
      localStorage.removeItem('sika_products');
    } catch {
      // ignore
    }
  }, []);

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
        setDeletedIds(getDeletedIds());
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
  const [proSection, setProSection] = useState<'profile' | 'messages' | 'crm'>('profile');

  const [signupOpen, setSignupOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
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

  const requireAuth = useCallback((action: () => void) => {
    action();
  }, []);

  const navigate = (v: View) => {
    setView(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProfileSafe = (a: Artisan) => setProfile(a);
  const openScannerSafe = () => setScannerOpen(true);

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
  const allArtisans = useMemo(
    () => mergeVisibleArtisans(baseArtisans, approvedArtisans, deletedIds),
    [baseArtisans, approvedArtisans, deletedIds]
  );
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

  const login = useCallback((acc: Account) => {
    setAccounts((p) => (p.some((x) => x.id === acc.id) ? p.map((x) => (x.id === acc.id ? acc : x)) : [...p, acc]));
    setSessionId(acc.id);
    void saveUserToFirestore(acc);
  }, [setAccounts, setSessionId]);

  const completeGoogleLogin = useCallback(
    (info: GoogleUserInfo, navigateAfter = true) => {
      const cleanEmail = info.email.trim().toLowerCase();
      if (!cleanEmail) return;

      const matchedApp = applications.find((app) => app.email.trim().toLowerCase() === cleanEmail);
      if (matchedApp) {
        const proAccount: ProviderAccount = {
          role: 'provider',
          id: `pro-${matchedApp.id}`,
          applicationId: matchedApp.id,
          artisanId: `artisan-${matchedApp.id}`,
          firstName: matchedApp.firstName || info.firstName,
          businessName: matchedApp.businessName,
          email: cleanEmail,
          avatar: matchedApp.portrait || info.photoURL,
          category: matchedApp.category,
          createdAt: matchedApp.createdAt,
        };
        login(proAccount);
        setLoginOpen(false);
        setSignupOpen(false);
        setLoginError(null);
        if (navigateAfter) {
          setProSection('profile');
          setView('pro');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        showToast(`Connecté avec Google — ${matchedApp.businessName}`);
        return;
      }

      const matchedAcc = accounts.find(
        (acc) => acc.role !== 'admin' && acc.email?.trim().toLowerCase() === cleanEmail
      );
      if (matchedAcc) {
        const enriched =
          matchedAcc.role === 'client' && !matchedAcc.avatar && info.photoURL
            ? { ...matchedAcc, avatar: info.photoURL }
            : matchedAcc;
        login(enriched);
        setLoginOpen(false);
        setSignupOpen(false);
        setLoginError(null);
        if (navigateAfter) {
          if (enriched.role === 'provider') {
            setProSection('profile');
            setView('pro');
          } else {
            setView('client');
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        showToast(`Bienvenue ${enriched.firstName} !`);
        return;
      }

      const googleClient: ClientAccount = {
        role: 'client',
        id: `g-${info.uid}`,
        firstName: info.firstName,
        lastName: info.lastName,
        gender: guestGender || 'femme',
        email: cleanEmail,
        avatar: info.photoURL,
        phone: '',
        city: 'Lomé',
        interests: ['couture', 'coiffure', 'maquillage', 'barbier'],
        createdAt: new Date().toISOString(),
      };
      login(googleClient);
      setLoginOpen(false);
      setSignupOpen(false);
      setLoginError(null);
      if (navigateAfter) {
        setView('client');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      showToast(`Connecté avec Google — Bienvenue ${info.firstName} !`);
    },
    [applications, accounts, guestGender, login, showToast]
  );

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setLoginError(null);
    try {
      const info = await signInWithGoogle();
      if (info) {
        completeGoogleLogin(info, true);
      }
    } catch (err: any) {
      if (err?.message === 'FIREBASE_NOT_CONFIGURED') {
        setLoginError(
          'Firebase n’est pas encore relié à vos clés : ajoutez VITE_FIREBASE_* dans .env (local) ou Vercel → Settings → Environment Variables.'
        );
      } else if (err?.code === 'auth/popup-closed-by-user') {
        setLoginError(null);
      } else {
        setLoginError('Connexion Google interrompue. Vérifiez que Google Sign-In est activé dans Firebase Auth.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  // Synchronisation temps réel Cloud Firestore & retour redirection Google mobile
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    void checkGoogleRedirectResult().then((info) => {
      if (info) completeGoogleLogin(info, true);
    });

    const unsubs = [
      onFirebaseAuthChange((info) => {
        if (info && !sessionId) {
          completeGoogleLogin(info, false);
        }
      }),
      subscribeFirestoreVisibility((vis) => {
        hydrateVisibilityFromCloud(vis.suspendedIds, vis.deletedIds);
        setSuspendedIds(vis.suspendedIds);
        setDeletedIds(vis.deletedIds);
      }),
      subscribeFirestoreArtisans((remoteArtisans, removedIds) => {
        if (removedIds.length) {
          applyRemoteDeletions(removedIds);
          setDeletedIds(getDeletedIds());
          setApprovedArtisans((prev) => prev.filter((a) => !removedIds.includes(a.id)));
        }
        if (!remoteArtisans.length) return;
        const deleted = new Set(getDeletedIds());
        setApprovedArtisans((prev) => {
          const map = new Map<string, Artisan>();
          prev.forEach((a) => map.set(a.id, a));
          remoteArtisans.filter((a) => !deleted.has(a.id)).forEach((a) => map.set(a.id, a));
          return Array.from(map.values());
        });
      }),
      subscribeFirestoreApplications((remoteApps) => {
        if (!remoteApps.length) return;
        const deleted = new Set(getDeletedIds());
        setApplications((prev) => {
          const map = new Map<string, ProviderApplication>();
          prev.forEach((a) => map.set(a.id, a));
          remoteApps.filter((a) => !deleted.has(a.id)).forEach((a) => map.set(a.id, a));
          return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        });
      }),
      subscribeFirestoreUsers((remoteUsers) => {
        if (!remoteUsers.length) return;
        const deleted = new Set(getDeletedIds());
        setAccounts((prev) => {
          const map = new Map<string, Account>();
          prev.forEach((u) => map.set(u.id, u));
          remoteUsers.filter((u) => !deleted.has(u.id)).forEach((u) => map.set(u.id, u));
          return Array.from(map.values());
        });
      }),
      subscribeFirestoreThreads((threads) => hydrateThreadsFromCloud(threads)),
      subscribeFirestoreReviews((reviews) => hydrateReviewsFromCloud(reviews)),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [sessionId]);

  const handleEmailPasswordLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = loginEmail.trim().toLowerCase();

    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setLoginError('Veuillez renseigner une adresse e-mail valide.');
      return;
    }

    // 1. Recherche dans les dossiers prestataires (sans mot de passe requis)
    const matchedApp = applications.find((app) => app.email.trim().toLowerCase() === cleanEmail);
    if (matchedApp) {
      const proAccount: ProviderAccount = {
        role: 'provider',
        id: `pro-${matchedApp.id}`,
        applicationId: matchedApp.id,
        artisanId: `artisan-${matchedApp.id}`,
        firstName: matchedApp.firstName,
        businessName: matchedApp.businessName,
        email: matchedApp.email.trim().toLowerCase(),
        avatar: matchedApp.portrait || '',
        category: matchedApp.category,
        createdAt: matchedApp.createdAt,
      };
      login(proAccount);
      setLoginOpen(false);
      setLoginError(null);
      setLoginEmail('');
      setProSection('profile');
      setView('pro');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Bienvenue — ${matchedApp.businessName}`);
      return;
    }

    // 2. Recherche dans les comptes clients ou prestataires existants (sans mot de passe requis)
    const matchedAcc = accounts.find(
      (acc) => acc.role !== 'admin' && acc.email?.trim().toLowerCase() === cleanEmail
    );
    if (matchedAcc) {
      login(matchedAcc);
      setLoginOpen(false);
      setLoginError(null);
      setLoginEmail('');
      if (matchedAcc.role === 'provider') {
        setProSection('profile');
        setView('pro');
      } else {
        setView('client');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Bienvenue ${matchedAcc.firstName} !`);
      return;
    }

    // 3. Connexion directe ouverte : crée automatiquement un compte client sans mot de passe
    const rawName = cleanEmail.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || 'Membre';
    const first = rawName.split(' ')[0] || 'Membre';
    const displayFirst = first.charAt(0).toUpperCase() + first.slice(1);
    const instantClient: ClientAccount = {
      role: 'client',
      id: uid('cli'),
      firstName: displayFirst,
      lastName: '',
      gender: guestGender || 'femme',
      email: cleanEmail,
      phone: '',
      city: 'Lomé',
      interests: ['couture', 'coiffure', 'maquillage', 'barbier'],
      createdAt: new Date().toISOString(),
    };
    login(instantClient);
    setLoginOpen(false);
    setLoginError(null);
    setLoginEmail('');
    setView('client');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Bienvenue ${displayFirst} !`);
  };

  const handleClientCreated = (c: ClientAccount) => {
    login(c);
    setSignupOpen(false);
    setView('client');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify(c.id, `Bienvenue ${c.firstName}`, 'Votre compte SIKA est actif.', 'success');
    showToast(`Bienvenue ${c.firstName} !`);
  };

  const handleUpdateClientProfile = (updated: Partial<ClientAccount>) => {
    if (!account || account.role !== 'client') return;
    const nextAcc: ClientAccount = { ...account, ...updated };
    setAccounts((prev) =>
      prev.map((a) => (a.id === account.id && a.role === 'client' ? nextAcc : a))
    );
    void saveUserToFirestore(nextAcc);
    broadcastBackendSync();
    showToast('Profil client enregistré');
  };

  const handleUpdateProviderProfile = (artisanId: string, updated: Partial<Artisan>) => {
    setApprovedArtisans((prev) =>
      prev.map((a) => {
        if (a.id !== artisanId) return a;
        const nextArtisan = { ...a, ...updated };
        void saveArtisanToFirestore(nextArtisan);
        return nextArtisan;
      })
    );
    if (account?.role === 'provider') {
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id !== account.id || acc.role !== 'provider') return acc;
          const nextAcc: ProviderAccount = {
            ...acc,
            businessName: updated.name ? updated.name.split('—')[0].trim() : acc.businessName,
            avatar: updated.avatar !== undefined ? updated.avatar : acc.avatar,
            category: updated.category || acc.category,
          };
          void saveUserToFirestore(nextAcc);
          return nextAcc;
        })
      );
      setApplications((prev) =>
        prev.map((app) => {
          if (app.id !== account.applicationId) return app;
          const nextApp: ProviderApplication = {
            ...app,
            businessName: updated.name ? updated.name.split('—')[0].trim() : app.businessName,
            bio: updated.bio !== undefined ? updated.bio : app.bio,
            phone: updated.phone !== undefined ? updated.phone : app.phone,
            whatsapp: updated.whatsapp !== undefined ? updated.whatsapp : app.whatsapp,
            city: updated.city !== undefined ? updated.city : app.city,
            address: updated.address !== undefined ? updated.address : app.address,
            coordinates: updated.coordinates || app.coordinates,
            category: updated.category || app.category,
            portrait: updated.avatar !== undefined ? updated.avatar : app.portrait,
          };
          void saveApplicationToFirestore(nextApp);
          return nextApp;
        })
      );
    }
    broadcastBackendSync();
    showToast('Profil Maison enregistré');
  };

  const handleApplication = async (app: ProviderApplication) => {
    const res = await submitAndActivateProviderApplication(app);
    setApplications(res.applications);
    setApprovedArtisans(res.approvedArtisans);
    const acc: ProviderAccount = {
      role: 'provider',
      id: `pro-${res.app.id}`,
      applicationId: res.app.id,
      artisanId: res.artisan?.id,
      firstName: res.app.firstName,
      businessName: res.app.businessName,
      email: res.app.email.trim().toLowerCase(),
      password: res.app.password,
      avatar: res.app.portrait || '',
      category: res.app.category,
      createdAt: res.app.createdAt,
    };
    login(acc);
    setProSection('profile');
    setView('pro');
    notify(
      acc.id,
      res.autoValidated ? 'Maison validée automatiquement !' : 'Dossier enregistré',
      res.autoValidated
        ? `${res.app.businessName} est immédiatement en ligne sur SIKA.`
        : `Complétez les informations manquantes : ${res.missingFields.join(', ')}.`,
      'success'
    );
    showToast(
      res.autoValidated
        ? `Validation automatique réussie — ${res.app.businessName}`
        : `Dossier enregistré — ${res.app.businessName}`
    );
  };

  const handleUpdateAvatar = async (dataUrl: string) => {
    if (!account) return;
    const finalUrl = dataUrl
      ? await uploadDataUrlToStorage(`sika/avatars/${account.id}-${Date.now()}.jpg`, dataUrl)
      : '';
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.id !== account.id || a.role === 'admin') return a;
        const next = { ...a, avatar: finalUrl };
        void saveUserToFirestore(next);
        return next;
      })
    );
    if (account.role === 'provider') {
      const targetArtisanId = account.artisanId || `artisan-${account.applicationId}`;
      setApprovedArtisans((prev) =>
        prev.map((a) => {
          if (a.id !== targetArtisanId) return a;
          const next = { ...a, avatar: finalUrl };
          void saveArtisanToFirestore(next);
          return next;
        })
      );
      setApplications((prev) =>
        prev.map((app) => {
          if (app.id !== account.applicationId) return app;
          const next = { ...app, portrait: finalUrl };
          void saveApplicationToFirestore(next);
          return next;
        })
      );
    }
    broadcastBackendSync();
    showToast(finalUrl ? 'Photo de profil mise à jour' : 'Photo de profil retirée');
  };

  const handleUpdateCover = async (artisanId: string, dataUrl: string) => {
    const finalUrl = dataUrl
      ? await uploadDataUrlToStorage(`sika/covers/${artisanId}-${Date.now()}.jpg`, dataUrl)
      : '';
    setApprovedArtisans((prev) =>
      prev.map((a) => {
        if (a.id !== artisanId) return a;
        const next = { ...a, coverImage: finalUrl };
        void saveArtisanToFirestore(next);
        return next;
      })
    );
    broadcastBackendSync();
    showToast(finalUrl ? 'Photo de couverture mise à jour' : 'Photo de couverture retirée');
  };

  const handleAddPortfolioPhoto = async (artisanId: string, post: InstagramPost) => {
    const uploadedImage = post.image
      ? await uploadDataUrlToStorage(`sika/portfolio/${artisanId}/${post.id}.jpg`, post.image)
      : '';
    const finalPost = { ...post, image: uploadedImage };
    setApprovedArtisans((prev) =>
      prev.map((a) => {
        if (a.id !== artisanId) return a;
        const next = { ...a, instagramFeed: [finalPost, ...a.instagramFeed] };
        void saveArtisanToFirestore(next);
        return next;
      })
    );
    broadcastBackendSync();
    showToast('Photo ajoutée au portfolio');
  };

  const handleRemovePortfolioPhoto = (artisanId: string, postId: string) => {
    setApprovedArtisans((prev) =>
      prev.map((a) => {
        if (a.id !== artisanId) return a;
        const next = { ...a, instagramFeed: a.instagramFeed.filter((p) => p.id !== postId) };
        void saveArtisanToFirestore(next);
        return next;
      })
    );
    broadcastBackendSync();
    showToast('Photo retirée');
  };

  const logout = () => {
    void signOutFirebase();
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
    <div className="min-h-screen flex flex-col pb-24 md:pb-0">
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
        onOpenScanner={openScannerSafe}
      />

      {/* ═════════ ACCUEIL — GRIS MINÉRAL, GRAPHITE & OR BROSSÉ ═════════ */}
      {view === 'home' && (
        <main className="flex-1">
          {/* HERO ARCHITECTURAL SOBRE EN FLEXBOX (GRIS GALET, GRAPHITE & OR BROSSÉ MAT) */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-12 pb-10 sm:pb-12">
            <div className="rounded-[24px] sm:rounded-[28px] bg-[#EAEAE6] border border-[#DCDCD6] p-5 sm:p-11 lg:p-12">
              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-7 lg:gap-12">
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <div className="self-start inline-flex items-center gap-2 rounded-full bg-white border border-[#DCDCD6] px-3.5 py-1.5 text-xs sm:text-sm font-semibold tracking-wide text-[#3A3C40]">
                    <span className="w-2 h-2 rounded-full bg-[#B5945B]" />
                    <span>Maisons & Studios · Lomé</span>
                  </div>

                  <h1 className="mt-4 sm:mt-5 text-3xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.08] text-[#1E1F21]">
                    L’or du style, façonné à <span className="font-editorial italic font-normal text-[#9B7D48]">Lomé.</span>
                  </h1>

                  <p className="mt-3 sm:mt-4 text-sm sm:text-lg text-[#66686D] max-w-xl leading-relaxed">
                    Couture sur-mesure, coiffure, make-up et barbier : réservez directement auprès des meilleures adresses et partagez vos mesures IA.
                  </p>

                  {/* Barre de recherche adaptée téléphone & bureau */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      navigate('explore');
                    }}
                    className="mt-5 sm:mt-7 bg-white text-[#1E1F21] rounded-2xl sm:rounded-full border border-[#DCDCD6] p-1.5 sm:p-2 flex items-center gap-1.5 sm:gap-2 max-w-xl shadow-2xs"
                  >
                    <div className="flex-1 flex items-center gap-2 pl-2.5 sm:pl-4 min-w-0">
                      <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#66686D] shrink-0" />
                      <input
                        id="hero-search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Kaba, Sénateur, Tokoin…"
                        className="w-full py-2 bg-transparent outline-none text-sm sm:text-base placeholder:text-[#919398]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => requireAuth(locate)}
                      className="p-2 sm:p-2.5 rounded-full hover:bg-[#F4F4F2] text-[#66686D] hover:text-[#1E1F21] transition shrink-0"
                      title="Autour de moi"
                    >
                      <Crosshair className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                    <button type="submit" className="btn-ink !py-2 !px-3.5 sm:!py-2.5 sm:!px-5 !text-sm shrink-0">
                      <span className="hidden sm:inline">Rechercher</span>
                      <span className="sm:hidden">Voir</span>
                    </button>
                  </form>
                  {query.trim() && (
                    <p className="mt-2 ml-3 text-sm text-[#66686D]">
                      <strong className="text-[#1E1F21]">{visible.length}</strong> adresse(s) correspondante(s)
                    </p>
                  )}

                  {/* Filtres rapides scrollables sur téléphone */}
                  <div className="mt-4 sm:mt-6 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap -mx-1 px-1 pb-1">
                    {(['femme', 'homme'] as GenderPersona[]).map((g) => (
                      <button
                        key={g}
                        onClick={() => requireAuth(() => setGuestGender(gender === g ? null : g))}
                        className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium transition whitespace-nowrap border shrink-0 ${
                          gender === g
                            ? 'bg-[#232426] text-white border-[#232426]'
                            : 'bg-white text-[#66686D] border-[#DCDCD6] hover:border-[#232426] hover:text-[#1E1F21]'
                        }`}
                      >
                        {g === 'femme' ? 'Vestiaire Femme' : 'Vestiaire Homme'}
                      </button>
                    ))}
                    <span className="h-5 w-px bg-[#CFCFC8] mx-0.5 shrink-0" />
                    {cats.map((c) => (
                      <button
                        key={c}
                        onClick={() =>
                          requireAuth(() => {
                            setCategory(c);
                            navigate('explore');
                          })
                        }
                        className="px-3 py-2 rounded-full text-xs sm:text-sm font-medium text-[#66686D] bg-white/60 sm:bg-transparent border border-[#DCDCD6]/70 sm:border-transparent hover:text-[#1E1F21] transition whitespace-nowrap shrink-0"
                      >
                        {CATEGORY_META[c].label}
                      </button>
                    ))}
                  </div>

                  {/* Bandeau compact mobile (accès direct Mesures IA + compteur) */}
                  <div className="lg:hidden mt-5 rounded-2xl bg-[#232426] text-white px-4 py-3.5 flex items-center justify-between gap-3 border border-[#35373A]">
                    <div>
                      <div className="text-lg font-extrabold leading-none">{visible.length} Maisons</div>
                      <div className="text-[11px] text-[#D8C194] mt-1">Vérifiées & actives à Lomé</div>
                    </div>
                    <button
                      onClick={openScannerSafe}
                      className="px-3.5 py-2 rounded-full bg-[#B5945B] hover:bg-[#9D7F4B] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition"
                    >
                      <Ruler className="w-3.5 h-3.5" /> Mesures IA
                    </button>
                  </div>
                </div>

                {/* Encart éditorial Graphite & Or Brossé */}
                <div className="hidden lg:flex flex-col justify-between rounded-3xl bg-[#232426] text-[#F4F4F2] p-7 w-[340px] shrink-0 min-h-[320px] border border-[#35373A]">
                  <div className="flex items-center justify-between border-b border-white/12 pb-4">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D8C194]">
                      Artisanat · Lomé
                    </span>
                    <span className="font-editorial italic text-2xl text-[#D8C194]">Sika</span>
                  </div>

                  <div className="my-5 flex flex-col gap-4">
                    <div>
                      <div className="text-4xl font-bold text-white">{visible.length}</div>
                      <div className="text-xs uppercase tracking-[0.14em] text-white/70 mt-1">
                        Maisons & Studios actifs
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {(['couture', 'coiffure', 'maquillage', 'barbier'] as Category[]).map((c) => (
                        <button
                          key={c}
                          onClick={() =>
                            requireAuth(() => {
                              setCategory(c);
                              navigate('explore');
                            })
                          }
                          className="flex-1 min-w-[45%] text-left px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 transition"
                        >
                          <div className="text-sm font-semibold text-white">{CATEGORY_META[c].label}</div>
                          <div className="text-xs text-[#D8C194]/85">Explorer →</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={openScannerSafe}
                    className="w-full py-3 px-4 rounded-full bg-[#B5945B] hover:bg-[#9D7F4B] text-white text-sm font-semibold tracking-wide flex items-center justify-center gap-2 transition"
                  >
                    <Ruler className="w-4 h-4" /> Passeport Morpho IA
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* LES MAISONS & STUDIOS À LOMÉ */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <span className="eyebrow text-[#B5945B]">Sélection</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1E1F21] mt-1">Maisons & Studios à Lomé</h2>
                <p className="text-base text-[#66686D] mt-1">
                  Sélectionnez une adresse pour découvrir ses prestations, tarifs et réserver.
                </p>
              </div>
              <button onClick={() => navigate('explore')} className="text-base font-semibold text-[#1E1F21] underline underline-offset-4 hover:text-[#9B7D48] transition shrink-0">
                Tout voir ({visible.length})
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.slice(0, 6).map((a) => (
                <ArtisanCard key={a.id} artisan={a} currentCurrency={currency} distanceKm={a._d} onOpenProfile={openProfileSafe} />
              ))}
            </div>
          </section>

          {/* DEUX CARTES HARMONISÉES EN FLEXBOX : PASSEPORT IA & ESPACE PRO */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 flex flex-col md:flex-row gap-6">
            <div className="flex-1 rounded-3xl bg-white border border-[#E0E0DB] p-8 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] text-[#B5945B] flex items-center justify-center mb-5">
                  <Ruler className="w-5 h-5 stroke-[1.75]" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66686D]">
                  Sur-mesure
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-[#1E1F21] mt-1.5">Passeport Morphologique IA</h3>
                <p className="text-base text-[#66686D] mt-2 leading-relaxed">
                  Enregistrez vos mensurations une seule fois et partagez-les directement lors de vos rendez-vous couture.
                </p>
              </div>
              <div className="mt-7 flex items-center">
                <button onClick={openScannerSafe} className="btn-ink w-full sm:w-auto">
                  <Ruler className="w-4 h-4" /> {savedMorpho ? 'Voir mes mesures' : 'Calculer mes mesures'}
                </button>
              </div>
            </div>

            <div className="flex-1 rounded-3xl bg-[#EAEAE6] border border-[#DCDCD6] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-white border border-[#DCDCD6] text-[#232426] flex items-center justify-center mb-5">
                  <ShieldCheck className="w-5 h-5 stroke-[1.75]" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66686D]">
                  Espace Professionnel · Validation Automatique
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-[#1E1F21] mt-1.5">Vous dirigez un atelier ou un salon ?</h3>
                <p className="text-base text-[#66686D] mt-2 leading-relaxed">
                  Renseignez les informations de votre Maison : validation automatique immédiate et aperçu en direct bureau & téléphone.
                </p>
              </div>
              <div className="mt-7 flex items-center">
                <button onClick={() => setApplyOpen(true)} className="btn-saffron w-full sm:w-auto">
                  Inscrire ma Maison <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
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
                onSelectArtisan={openProfileSafe}
                onOpenChat={(a) => openChat(a)}
                onOpenWhatsApp={(a) => openWhatsApp(a)}
              />
            ) : visible.length ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {visible.map((a) => (
                  <ArtisanCard key={a.id} artisan={a} currentCurrency={currency} distanceKm={a._d} onOpenProfile={openProfileSafe} />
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

      {/* ═════════ ESPACE PROFIL CLIENT ═════════ */}
      {view === 'client' && account?.role === 'client' && (
        <ClientProfile
          client={account}
          artisans={publicArtisans}
          savedMorpho={savedMorpho}
          onSaveClient={handleUpdateClientProfile}
          onOpenChat={(a) => openChat(a)}
          onOpenWhatsApp={(a) => openWhatsApp(a)}
          onOpenProfile={openProfileSafe}
          onOpenScanner={openScannerSafe}
          onExplore={() => navigate('explore')}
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
                Connectez-vous simplement avec votre adresse e-mail (sans mot de passe), ou inscrivez votre Maison en quelques secondes.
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
              {/* Bannière officielle de validation automatique (Graphite & Or Brossé) */}
              <div className="bg-[#EAEAE6] border-b border-[#DCDCD6]">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#B5945B] shrink-0 mt-0.5 sm:mt-0" />
                    <div>
                      <div className="text-sm sm:text-base font-extrabold text-[#1E1F21]">
                        Validation automatique active — Votre Maison est en ligne sur SIKA
                      </div>
                      <p className="text-xs sm:text-sm text-[#66686D] mt-0.5">
                        {providerApp?.adminNote ||
                          'Toutes vos informations sont publiées et visibles sur ordinateur et téléphone.'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setProfile(providerArtisan)}
                    className="text-xs sm:text-sm font-bold text-[#1E1F21] hover:text-[#9B7D48] underline underline-offset-4 shrink-0 self-start sm:self-auto transition"
                  >
                    Voir ma fiche publique →
                  </button>
                </div>
              </div>

              <div className="bg-white border-b border-line">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                  <div className="flex items-center gap-3.5">
                    {providerArtisan.avatar ? (
                      <img src={providerArtisan.avatar} className="w-12 h-12 rounded-xl object-cover" alt="" />
                    ) : (
                      <span className="w-12 h-12 rounded-xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-xl font-bold">
                        {providerArtisan.name[0] || 'S'}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-base sm:text-lg truncate">{providerArtisan.name}</div>
                      <span className="verified-badge">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#B5945B]" /> Maison Validée SIKA
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                    <button
                      onClick={() => setProSection('profile')}
                      className={`chip shrink-0 ${proSection === 'profile' ? 'chip-active' : ''}`}
                    >
                      Profil & Aperçu direct
                    </button>
                    <button
                      onClick={() => setProSection('messages')}
                      className={`chip shrink-0 ${proSection === 'messages' ? 'chip-active' : ''}`}
                    >
                      Messages clients
                    </button>
                    <button
                      onClick={() => setProSection('crm')}
                      className={`chip shrink-0 ${proSection === 'crm' ? 'chip-active' : ''}`}
                    >
                      Commandes & Mesures
                    </button>
                  </div>
                </div>
              </div>
              {proSection === 'profile' ? (
                <ProviderProfileEditor
                  artisan={providerArtisan}
                  currentCurrency={currency}
                  onSaveProfile={(updated) => handleUpdateProviderProfile(providerArtisan.id, updated)}
                  onAddPhoto={(post) => handleAddPortfolioPhoto(providerArtisan.id, post)}
                  onRemovePhoto={(postId) => handleRemovePortfolioPhoto(providerArtisan.id, postId)}
                  onOpenPublicProfile={() => setProfile(providerArtisan)}
                />
              ) : proSection === 'messages' ? (
                <ProviderMessages artisan={providerArtisan} />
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

      {/* ═════════ PIED DE PAGE & CONTACTS — GRIS MINÉRAL, GRAPHITE & OR BROSSÉ ═════════ */}
      <footer id="contacts" className="mt-auto border-t border-[#E0E0DB] bg-[#EAEAE6]/70 text-[#66686D]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          {/* Identité SIKA */}
          <div className="space-y-2 max-w-sm">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-lg font-bold border border-[#B5945B]/35">
                S
              </span>
              <span className="font-bold text-lg text-[#1E1F21]">SIKA</span>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B5945B]">Lomé</span>
            </div>
            <p className="text-sm text-[#66686D] leading-relaxed">
              Maisons de couture, studios de coiffure, make-up et barbiers vérifiés à Lomé.
            </p>
          </div>

          {/* Section Contacts */}
          <div className="rounded-2xl bg-white border border-[#DCDCD6] px-5 py-4 flex flex-col gap-2.5 w-full md:w-auto">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#B5945B]">Contacts</span>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 text-sm">
              <a
                href="tel:+22893895722"
                className="inline-flex items-center gap-2 font-semibold text-[#1E1F21] hover:text-[#9B7D48] transition"
              >
                <span className="w-8 h-8 rounded-full bg-[#F4F4F2] border border-[#E0E0DB] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4 text-[#B5945B]" />
                </span>
                <span>+228 93895722</span>
              </a>
              <a
                href="mailto:pointalex82@gmail.com"
                className="inline-flex items-center gap-2 font-semibold text-[#1E1F21] hover:text-[#9B7D48] transition"
              >
                <span className="w-8 h-8 rounded-full bg-[#F4F4F2] border border-[#E0E0DB] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4 text-[#B5945B]" />
                </span>
                <span>pointalex82@gmail.com</span>
              </a>
            </div>
          </div>

          {/* Navigation rapide */}
          <div className="flex flex-wrap items-center gap-5 text-sm font-medium text-[#66686D]">
            <button onClick={() => navigate('explore')} className="hover:text-[#1E1F21] transition">
              Maisons
            </button>
            <button onClick={() => navigate('photos')} className="hover:text-[#1E1F21] transition">
              + Photos
            </button>
            <button onClick={() => setApplyOpen(true)} className="hover:text-[#1E1F21] transition">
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
        onGoogleLogin={handleGoogleLogin}
        googleLoading={googleLoading}
        googleError={loginError}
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
                  <div className="text-xs text-ink/75 mt-0.5">Réserver & enregistrer mes mesures IA</div>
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

          {/* Colonne droite : Connexion Google + E-mail rapide */}
          <div className="p-7 sm:p-9 flex flex-col justify-center">
            <span className="eyebrow text-[#B5945B]">
              {isFirebaseConfigured ? 'Firebase & Google actifs' : 'Accès Rapide · Google & E-mail'}
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold mt-1">Se connecter</h3>
            <p className="text-sm sm:text-base text-muted mt-1">
              Connectez-vous en un clic avec Google ou saisissez votre adresse e-mail.
            </p>

            <div className="mt-6 space-y-4">
              <GoogleButton
                label="Continuer avec Google"
                loading={googleLoading}
                onClick={() => void handleGoogleLogin()}
              />

              <div className="flex items-center gap-3 text-xs text-muted">
                <span className="h-px flex-1 bg-line" />
                <span>ou par e-mail (sans mot de passe)</span>
                <span className="h-px flex-1 bg-line" />
              </div>
            </div>

            <form onSubmit={handleEmailPasswordLogin} className="mt-4 space-y-4">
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

              {loginError && (
                <div className="p-3.5 rounded-xl bg-[#EAEAE6] border border-[#DCDCD6] text-xs sm:text-sm font-medium text-[#1E1F21]">
                  {loginError}
                </div>
              )}

              <button type="submit" className="btn-ink w-full !py-3.5 !text-base mt-2">
                Continuer <ArrowRight className="w-4 h-4" />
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
        clientId={account?.id}
        clientName={account && 'firstName' in account ? account.firstName : 'Client SIKA'}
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
        clientAccount={account?.role === 'client' ? account : null}
        onConfirmBooking={(o) => {
          setOrders((p) => [o, ...p]);
          void saveBookingToFirestore(o);
          showToast('Rendez-vous confirmé');
        }}
        onOpenWhatsApp={(a, msg) => openWhatsApp(a, msg)}
      />
      <MorphoPassportModal isOpen={passportOpen} onClose={() => setPassportOpen(false)} morpho={savedMorpho} />
    </div>
  );
}
