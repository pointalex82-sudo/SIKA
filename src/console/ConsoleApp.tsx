import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageSquareWarning,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShieldX,
  Smartphone,
  Star,
  Store,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Account, Artisan, Category, GenderPersona, OrderCRM, ProviderApplication, VerificationStatus } from '../types';
import {
  AuditLogEntry,
  applyRemoteDeletions,
  deleteHousePermanently,
  getAllArtisansForAdmin,
  getApplications,
  getAuditLogs,
  getDeletedIds,
  hydrateAuditLogsFromCloud,
  hydrateVisibilityFromCloud,
  importArtisansFromCSV,
  logReviewModeration,
  onBackendSync,
  recordDecision,
  toggleSuspendArtisan,
  upsertArtisanFromAdmin,
} from '../services/backendService';
import {
  deleteBookingFromFirestore,
  saveBookingToFirestore,
  subscribeFirestoreApplications,
  subscribeFirestoreArtisans,
  subscribeFirestoreAuditLogs,
  subscribeFirestoreBookings,
  subscribeFirestoreReviews,
  subscribeFirestoreUsers,
  subscribeFirestoreVisibility,
} from '../services/firestoreService';
import {
  getAllReviews,
  hydrateReviewsFromCloud,
  removeArtisanReview,
  StoredReview,
} from '../services/chatService';
import {
  ADMIN_EMAIL,
  checkGoogleRedirectResult,
  isFirebaseConfigured,
  onFirebaseAuthChange,
  signInWithGoogle,
  signOutFirebase,
  uploadDataUrlToStorage,
} from '../services/firebase';
import { GoogleButton } from '../components/GoogleButton';
import { UploadTile } from '../components/ui';
import { fileToDataUrl, uid } from '../utils/storage';

type AdminRole = 'super_admin' | 'verificateur' | 'moderateur';
type ConsoleTab = 'maisons' | 'dossiers' | 'clients' | 'avis' | 'audit' | 'acces';

interface AdminSession {
  email: string;
  name: string;
  role: AdminRole;
  avatar?: string;
}

interface DecisionBanner {
  status: 'verifie' | 'refuse';
  businessName: string;
  email: string;
  note: string;
  timestamp: string;
}

const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Direction Générale (Super-Admin)',
  verificateur: 'Inspecteur Conformité',
  moderateur: 'Modérateur Qualité',
};

const CAT: Record<Category, string> = {
  couture: 'Couture',
  coiffure: 'Coiffure',
  maquillage: 'Make-up',
  barbier: 'Barbier',
};

const BOOKING_STATUS_LABELS: Record<OrderCRM['status'], string> = {
  en_attente: 'En attente',
  en_confection: 'En cours',
  pret_essayage: 'Prêt / Essayage',
  livre: 'Terminé',
};

const XOF = 655.957;
const CHECKLIST = ['Informations de la Maison complètes et vérifiées'];

const CSV_TEMPLATE = [
  'nom;responsable;categorie;quartier;adresse;telephone;email;tarif_fcfa;bio',
  'Maison Akossiwa;Akossiwa K.;couture;Tokoin;Boulevard du 13 Janvier;+228 90 11 22 33;akossiwa@exemple.tg;25000;Atelier de couture sur-mesure Kaba et tenues de cérémonie à Lomé.',
  'Studio Bella Lomé;Bella A.;coiffure;Hédzranawoé;Rue des Cocotiers;+228 91 44 55 66;bella@exemple.tg;15000;Tresses Knotless, soins capillaires et coiffures mariée.',
].join('\n');

interface MaisonFormState {
  id?: string;
  name: string;
  title: string;
  category: Category;
  genderTarget: GenderPersona | 'mixte';
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  basePriceFCFA: number;
  bio: string;
  specialtiesText: string;
  avatar: string;
  coverImage: string;
}

const EMPTY_MAISON_FORM: MaisonFormState = {
  name: '',
  title: '',
  category: 'couture',
  genderTarget: 'mixte',
  phone: '+228 ',
  whatsapp: '',
  address: '',
  city: 'Lomé',
  basePriceFCFA: 15000,
  bio: '',
  specialtiesText: 'Sur-mesure',
  avatar: '',
  coverImage: '',
};

export default function ConsoleApp() {
  // Sécurité Pack 3 : verrouillé sur le compte Google admin (pointalex82@gmail.com)
  const [authChecking, setAuthChecking] = useState<boolean>(isFirebaseConfigured);
  const [session, setSession] = useState<AdminSession | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Navigation & données
  const [tab, setTab] = useState<ConsoleTab>('maisons');
  const [filter, setFilter] = useState<VerificationStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [applications, setApplications] = useState<ProviderApplication[]>(() => getApplications());
  const [artisans, setArtisans] = useState(() => getAllArtisansForAdmin());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => getAuditLogs());
  const [reviews, setReviews] = useState<StoredReview[]>(() => getAllReviews());
  const [users, setUsers] = useState<Account[]>(() => {
    try {
      const raw = localStorage.getItem('sika_accounts');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [bookings, setBookings] = useState<OrderCRM[]>([]);

  // Modales & états d'édition
  const [openId, setOpenId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [decisionBanner, setDecisionBanner] = useState<DecisionBanner | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ artisanId: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modale Créer / Modifier une Maison (Pack 2)
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingOriginal, setEditingOriginal] = useState<Artisan | null>(null);
  const [form, setForm] = useState<MaisonFormState>(EMPTY_MAISON_FORM);
  const [savingMaison, setSavingMaison] = useState(false);

  // Modale Import CSV (Pack 2)
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const refresh = () => {
    setApplications(getApplications());
    setArtisans(getAllArtisansForAdmin());
    setAuditLogs(getAuditLogs());
    setReviews(getAllReviews());
    try {
      const rawUsers = localStorage.getItem('sika_accounts');
      if (rawUsers) setUsers(JSON.parse(rawUsers));
    } catch {
      // ignore
    }
  };

  // Vérification automatique de la session Google Administrateur
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setSession({ email: ADMIN_EMAIL, name: 'Direction SIKA', role: 'super_admin' });
      setAuthChecking(false);
      return;
    }

    void checkGoogleRedirectResult().then((info) => {
      if (!info) return;
      if (info.email === ADMIN_EMAIL) {
        setSession({
          email: info.email,
          name: info.displayName || 'Direction SIKA',
          role: 'super_admin',
          avatar: info.photoURL,
        });
        setAuthError(null);
      } else {
        void signOutFirebase();
        setAuthError(`Accès refusé pour ${info.email}. Seul le compte administrateur (${ADMIN_EMAIL}) est autorisé.`);
      }
    });

    const unsubAuth = onFirebaseAuthChange((info) => {
      if (info && info.email === ADMIN_EMAIL) {
        setSession({
          email: info.email,
          name: info.displayName || 'Direction SIKA',
          role: 'super_admin',
          avatar: info.photoURL,
        });
        setAuthError(null);
      } else if (info && info.email !== ADMIN_EMAIL) {
        void signOutFirebase();
        setSession(null);
        setAuthError(`Accès refusé (${info.email}). Connectez-vous avec ${ADMIN_EMAIL}.`);
      } else {
        setSession(null);
      }
      setAuthChecking(false);
    });

    return () => unsubAuth();
  }, []);

  // Synchronisation Cloud Firestore temps réel (actif dès que l'admin est connecté)
  useEffect(() => {
    if (!session) return;
    const unsubLocal = onBackendSync(refresh);

    const unsubVis = subscribeFirestoreVisibility((vis) => {
      hydrateVisibilityFromCloud(vis.suspendedIds, vis.deletedIds);
      setArtisans(getAllArtisansForAdmin());
      setApplications(getApplications());
    });

    const unsubApps = subscribeFirestoreApplications((remoteApps) => {
      try {
        const deleted = new Set(getDeletedIds());
        const filtered = remoteApps.filter((a) => !deleted.has(a.id));
        if (filtered.length) {
          const local = getApplications();
          const map = new Map<string, ProviderApplication>();
          local.forEach((a) => {
            if (!deleted.has(a.id)) map.set(a.id, a);
          });
          filtered.forEach((a) => map.set(a.id, a));
          const merged = Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          localStorage.setItem('sika_applications', JSON.stringify(merged));
          setApplications(merged);
        }
      } catch {
        // ignore
      }
    });

    const unsubArtisans = subscribeFirestoreArtisans((remoteArtisans, removedIds) => {
      try {
        if (removedIds.length) applyRemoteDeletions(removedIds);
        if (remoteArtisans.length) {
          const deleted = new Set(getDeletedIds());
          const raw = localStorage.getItem('sika_approved_artisans');
          const local = raw ? JSON.parse(raw) : [];
          const map = new Map<string, Artisan>();
          local.forEach((a: Artisan) => {
            if (!deleted.has(a.id)) map.set(a.id, a);
          });
          remoteArtisans.filter((a) => !deleted.has(a.id)).forEach((a) => map.set(a.id, a));
          localStorage.setItem('sika_approved_artisans', JSON.stringify(Array.from(map.values())));
        }
        setArtisans(getAllArtisansForAdmin());
        setApplications(getApplications());
      } catch {
        // ignore
      }
    });

    const unsubUsers = subscribeFirestoreUsers((remoteUsers) => {
      if (!remoteUsers.length) return;
      setUsers((prev) => {
        const map = new Map<string, Account>();
        prev.forEach((u) => map.set(u.id, u));
        remoteUsers.forEach((u) => map.set(u.id, u));
        return Array.from(map.values());
      });
    });

    const unsubBookings = subscribeFirestoreBookings((remoteBookings) => {
      setBookings(remoteBookings);
    });

    const unsubReviews = subscribeFirestoreReviews((remoteReviews) => {
      hydrateReviewsFromCloud(remoteReviews);
      setReviews(remoteReviews);
    });

    const unsubAudit = subscribeFirestoreAuditLogs((remoteLogs) => {
      hydrateAuditLogsFromCloud(remoteLogs);
      setAuditLogs(getAuditLogs());
    });

    return () => {
      unsubLocal();
      unsubVis();
      unsubApps();
      unsubArtisans();
      unsubUsers();
      unsubBookings();
      unsubReviews();
      unsubAudit();
    };
  }, [session]);

  const handleGoogleAdminLogin = async () => {
    setGoogleLoading(true);
    setAuthError(null);
    try {
      const info = await signInWithGoogle();
      if (info) {
        if (info.email === ADMIN_EMAIL) {
          setSession({
            email: info.email,
            name: info.displayName || 'Direction SIKA',
            role: 'super_admin',
            avatar: info.photoURL,
          });
        } else {
          await signOutFirebase();
          setAuthError(`Accès refusé (${info.email}). Utilisez le compte administrateur ${ADMIN_EMAIL}.`);
        }
      }
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError('Connexion Google interrompue. Réessayez avec le compte administrateur.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogout = () => {
    void signOutFirebase();
    setSession(null);
  };

  const counts = {
    en_attente_examen: applications.filter((a) => a.status === 'en_attente_examen').length,
    verifie: applications.filter((a) => a.status === 'verifie').length,
    refuse: applications.filter((a) => a.status === 'refuse').length,
  };

  const categoryStats = useMemo(() => {
    const active = artisans.filter((a) => !a.suspended);
    return (['couture', 'coiffure', 'maquillage', 'barbier'] as Category[]).map((c) => ({
      cat: c,
      label: CAT[c],
      count: active.filter((a) => a.category === c).length,
    }));
  }, [artisans]);

  const clientAccounts = useMemo(() => users.filter((u) => u.role === 'client'), [users]);

  const filteredApplications = useMemo(() => {
    return applications
      .filter((a) => filter === 'all' || a.status === filter)
      .filter((a) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return [a.businessName, a.firstName, a.lastName, a.district, a.phone, a.email, a.id].some((v) =>
          (v || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [applications, filter, searchQuery]);

  const filteredArtisans = useMemo(() => {
    if (!searchQuery.trim()) return artisans;
    const q = searchQuery.toLowerCase();
    return artisans.filter((a) => [a.name, a.title, a.address, a.category].some((v) => v.toLowerCase().includes(q)));
  }, [artisans, searchQuery]);

  const current = applications.find((a) => a.id === openId) || null;
  const allChecked = CHECKLIST.every((c) => checks[c]);
  const canVerify = session?.role === 'super_admin' || session?.role === 'verificateur';

  const checkAllConformity = () => {
    const next: Record<string, boolean> = {};
    CHECKLIST.forEach((c) => {
      next[c] = true;
    });
    setChecks(next);
  };

  const handleDecision = async (status: 'verifie' | 'refuse', targetApp?: ProviderApplication) => {
    const appToUpdate = targetApp || current;
    if (!appToUpdate || !session || !canVerify) return;

    const finalNote =
      note.trim() ||
      (status === 'verifie'
        ? 'Votre dossier est conforme. Votre Maison est active et visible sur SIKA.'
        : 'Informations incomplètes. Merci de mettre à jour votre fiche Maison.');

    await recordDecision({
      applicationId: appToUpdate.id,
      status,
      note: finalNote,
      adminEmail: session.email,
      adminRole: session.role,
    });

    setDecisionBanner({
      status,
      businessName: appToUpdate.businessName,
      email: appToUpdate.email,
      note: finalNote,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    });

    setOpenId(null);
    setNote('');
    setChecks({});
    refresh();
    setFilter(status);
  };

  const handleToggleSuspend = (artisanId: string, artisanName: string) => {
    if (!session) return;
    toggleSuspendArtisan({
      artisanId,
      artisanName,
      adminEmail: session.email,
      adminRole: session.role,
    });
    refresh();
    showFeedback(`Visibilité synchronisée sur le Cloud pour ${artisanName}`);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || !session) return;
    setDeleting(true);

    const { cloudDeleted } = await deleteHousePermanently({
      artisanId: deleteTarget.artisanId,
      artisanName: deleteTarget.name,
      adminEmail: session.email,
      adminRole: session.role,
    });

    setDeleting(false);
    if (!cloudDeleted) {
      showFeedback('Erreur Cloud : vérifiez les règles Firestore publiées.');
      return;
    }

    if (openId && openId.replace(/^dos-?/, '') === deleteTarget.artisanId.replace(/^artisan-/, '')) {
      setOpenId(null);
    }
    showFeedback(`« ${deleteTarget.name} » supprimée sur tous les appareils.`);
    setDeleteTarget(null);
    refresh();
  };

  // Ouverture modale Création / Édition Maison
  const openCreateMaison = () => {
    setEditingOriginal(null);
    setForm(EMPTY_MAISON_FORM);
    setEditorOpen(true);
  };

  const openEditMaison = (a: Artisan) => {
    setEditingOriginal(a);
    setForm({
      id: a.id,
      name: a.name,
      title: a.title,
      category: a.category,
      genderTarget: a.genderTarget || 'mixte',
      phone: a.phone,
      whatsapp: a.whatsapp,
      address: a.address,
      city: a.city || 'Lomé',
      basePriceFCFA: Math.round((a.basePriceEUR * XOF) / 500) * 500,
      bio: a.bio,
      specialtiesText: (a.specialties || []).join(', '),
      avatar: a.avatar || '',
      coverImage: a.coverImage || '',
    });
    setEditorOpen(true);
  };

  const handleSaveMaison = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !form.name.trim()) return;
    setSavingMaison(true);

    const targetId = editingOriginal?.id || uid('artisan-admin');
    const uploadedAvatar = form.avatar?.startsWith('data:')
      ? await uploadDataUrlToStorage(`sika/avatars/${targetId}-${Date.now()}.jpg`, form.avatar)
      : form.avatar;
    const uploadedCover = form.coverImage?.startsWith('data:')
      ? await uploadDataUrlToStorage(`sika/covers/${targetId}-${Date.now()}.jpg`, form.coverImage)
      : form.coverImage;

    const priceEUR = Math.max(1, Math.round((form.basePriceFCFA / XOF) * 100) / 100);
    const specialties = form.specialtiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const nextArtisan: Artisan = editingOriginal
      ? {
          ...editingOriginal,
          name: form.name.trim(),
          title: form.title.trim() || editingOriginal.title,
          category: form.category,
          genderTarget: form.genderTarget,
          phone: form.phone.trim(),
          whatsapp: (form.whatsapp || form.phone).replace(/\D/g, ''),
          address: form.address.trim() || form.city.trim() || 'Lomé',
          city: form.city.trim() || 'Lomé',
          basePriceEUR: priceEUR,
          bio: form.bio.trim(),
          specialties: specialties.length ? specialties : ['Sur-mesure'],
          avatar: uploadedAvatar,
          coverImage: uploadedCover,
        }
      : {
          id: targetId,
          name: form.name.trim(),
          title: form.title.trim() || `Maison ${CAT[form.category]} à Lomé`,
          category: form.category,
          genderTarget: form.genderTarget,
          rating: 5,
          reviewsCount: 1,
          verified: true,
          verificationStatus: 'verifie',
          verificationDossier: {
            idCardUploaded: false,
            portraitUploaded: !!uploadedAvatar,
            portraitUrl: uploadedAvatar,
            workshopPhotoUploaded: false,
            diplomaUploaded: false,
            yearsExperience: 3,
            legalStatus: 'Maison Vérifiée SIKA · Lomé',
            submittedAt: new Date().toLocaleDateString('fr-FR'),
            adminFeedback: 'Publiée depuis la Console Admin.',
          },
          avatar: uploadedAvatar,
          coverImage: uploadedCover,
          bio: form.bio.trim() || `${form.name.trim()} — Adresse partenaire vérifiée sur SIKA à Lomé.`,
          phone: form.phone.trim(),
          whatsapp: (form.whatsapp || form.phone).replace(/\D/g, ''),
          address: form.address.trim() || form.city.trim() || 'Lomé',
          city: form.city.trim() || 'Lomé',
          country: 'Togo',
          coordinates: { lat: 6.1375, lng: 1.2123 },
          basePriceEUR: priceEUR,
          specialties: specialties.length ? specialties : ['Sur-mesure'],
          stats: { posts: 0, clients: 0, rating: 5 },
          services: [
            {
              id: uid('srv'),
              name: specialties[0] || 'Prestation Signature',
              description: 'Prestation sur-mesure',
              durationMinutes: 60,
              priceEUR,
            },
          ],
          instagramFeed: [],
        };

    await upsertArtisanFromAdmin({
      artisan: nextArtisan,
      isNew: !editingOriginal,
      adminEmail: session.email,
      adminRole: session.role,
    });

    setSavingMaison(false);
    setEditorOpen(false);
    refresh();
    showFeedback(editingOriginal ? `Fiche « ${nextArtisan.name} » mise à jour.` : `Maison « ${nextArtisan.name} » publiée !`);
  };

  // Import CSV
  const handleDownloadCsvTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modele-prestataires-sika.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async () => {
    if (!session || !csvText.trim()) return;
    setImportingCsv(true);
    const { created, skipped } = await importArtisansFromCSV({
      csvText,
      adminEmail: session.email,
      adminRole: session.role,
    });
    setImportingCsv(false);
    setCsvOpen(false);
    setCsvText('');
    refresh();
    showFeedback(`${created.length} Maison(s) importée(s) dans Firestore${skipped ? ` (${skipped} ignorée(s))` : ''}.`);
  };

  // Gestion statut réservation
  const handleUpdateBookingStatus = async (order: OrderCRM, nextStatus: OrderCRM['status']) => {
    const updated: OrderCRM = { ...order, status: nextStatus };
    setBookings((prev) => prev.map((b) => (b.id === order.id ? updated : b)));
    await saveBookingToFirestore(updated);
    showFeedback(`RDV ${order.id} → ${BOOKING_STATUS_LABELS[nextStatus]}`);
  };

  const handleDeleteBooking = async (order: OrderCRM) => {
    const ok = await deleteBookingFromFirestore(order.id);
    if (ok) {
      setBookings((prev) => prev.filter((b) => b.id !== order.id));
      showFeedback(`Réservation ${order.id} supprimée.`);
    }
  };

  // Modération avis client
  const handleDeleteReview = async (rev: StoredReview) => {
    if (!session) return;
    const ok = await removeArtisanReview(rev.id);
    if (ok) {
      logReviewModeration({
        reviewId: rev.id,
        author: rev.author,
        adminEmail: session.email,
        adminRole: session.role,
      });
      setReviews((prev) => prev.filter((r) => r.id !== rev.id));
      showFeedback(`Avis de ${rev.author} supprimé.`);
      refresh();
    } else {
      showFeedback('Impossible de supprimer l’avis : vérifiez votre connexion admin.');
    }
  };

  const NAV_ITEMS: { id: ConsoleTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'maisons', label: 'Maisons Actives', icon: <Store className="w-4 h-4" />, badge: artisans.length },
    { id: 'dossiers', label: 'Dossiers Pro', icon: <UserCheck className="w-4 h-4" />, badge: applications.length },
    {
      id: 'clients',
      label: 'Clients & RDV',
      icon: <Users className="w-4 h-4" />,
      badge: clientAccounts.length + bookings.length,
    },
    { id: 'avis', label: 'Avis Clients', icon: <MessageSquareWarning className="w-4 h-4" />, badge: reviews.length },
    { id: 'audit', label: 'Journal d’Audit', icon: <FileCheck2 className="w-4 h-4" />, badge: auditLogs.length },
    { id: 'acces', label: 'Cloud & Sécurité', icon: <Bookmark className="w-4 h-4" /> },
  ];

  /* ═══════════════════════════════════════════════════════════════════════════
     1. PORTAIL VERROUILLÉ GOOGLE ADMIN (pointalex82@gmail.com uniquement)
     ═══════════════════════════════════════════════════════════════════════════ */
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F4F4F2] text-[#1E1F21] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-semibold text-[#66686D]">
          <Loader2 className="w-5 h-5 animate-spin text-[#B5945B]" />
          <span>Vérification de la session administrateur…</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#F4F4F2] text-[#1E1F21] flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl rounded-[28px] bg-white border border-[#E0E0DB] shadow-xl overflow-hidden grid lg:grid-cols-[0.92fr_1.08fr]">
          <div className="bg-[#232426] text-white p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#B5945B] text-white flex items-center justify-center font-editorial italic text-2xl font-bold">
                    S
                  </span>
                  <div>
                    <div className="font-extrabold text-base tracking-tight">SIKA · CONSOLE</div>
                    <div className="text-xs text-[#D8C194]">Lomé · Administration</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D8C194] bg-white/10 border border-white/10 px-3 py-1 rounded-full">
                  <Lock className="w-3.5 h-3.5" /> Privé
                </span>
              </div>

              <h1 className="mt-10 text-3xl sm:text-4xl font-extrabold leading-[1.1]">
                Accès réservé à la <span className="font-editorial italic font-normal text-[#D8C194]">Direction SIKA.</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-white/75 leading-relaxed">
                Cette console est protégée par Google Auth. Seul le compte administrateur officiel peut gérer les Maisons, importer des prestataires, modérer les avis ou supprimer une fiche.
              </p>
            </div>

            <div className="mt-10 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
              <span>Firebase sika-15164 · Sécurisé</span>
              <a href="/" className="text-white underline hover:text-[#D8C194] transition">
                Retour au site SIKA →
              </a>
            </div>
          </div>

          <div className="p-7 sm:p-10 flex flex-col justify-center space-y-5">
            <div>
              <span className="eyebrow text-[#B5945B]">Authentification Administrateur</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-1 text-[#1E1F21]">Ouvrir le Back-Office</h2>
              <p className="text-sm sm:text-base text-[#66686D] mt-1.5 leading-relaxed">
                Connectez-vous avec votre compte Google administrateur (<strong className="text-[#1E1F21]">{ADMIN_EMAIL}</strong>).
              </p>
            </div>

            <GoogleButton
              label="Se connecter avec Google (Admin)"
              loading={googleLoading}
              onClick={() => void handleGoogleAdminLogin()}
            />

            {authError && (
              <div className="p-4 rounded-2xl bg-[#9E3B3B]/10 border border-[#9E3B3B]/25 text-sm font-medium text-[#9E3B3B]">
                {authError}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] text-xs text-[#66686D] leading-relaxed">
              Une fois connecté sur votre Mac ou votre téléphone, votre session Google reste active automatiquement sans rien ressaisir.
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     2. ESPACE DE GESTION PRINCIPAL
     ═══════════════════════════════════════════════════════════════════════════ */
  return (
    <div className="min-h-screen bg-[#F4F4F2] text-[#1E1F21] flex flex-col lg:flex-row">
      {feedback && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#232426] text-white px-5 py-3.5 rounded-2xl shadow-xl border border-[#B5945B]/40 flex items-center gap-2.5 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 text-[#D8C194] shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* EN-TÊTE MOBILE */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#F4F4F2]/92 backdrop-blur-md border-b border-[#E0E0DB]">
        <div className="px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-xl font-bold border border-[#B5945B]/35">
              S
            </span>
            <div>
              <div className="font-bold text-base leading-none text-[#1E1F21]">SIKA Console</div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B5945B] mt-0.5">
                Admin Sécurisé
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={openCreateMaison} className="px-3 py-1.5 rounded-full bg-[#B5945B] text-white text-xs font-semibold inline-flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Maison
            </button>
            <button
              onClick={handleLogout}
              aria-label="Se déconnecter"
              className="w-9 h-9 rounded-full bg-[#232426] text-[#D8C194] flex items-center justify-center"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`chip !py-1.5 !px-3.5 !text-xs shrink-0 ${active ? 'chip-active' : ''}`}
              >
                {item.icon}
                <span>{item.label}</span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      active ? 'bg-white/15 text-[#D8C194]' : 'bg-[#EAEAE6] text-[#1E1F21]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* SIDEBAR DESKTOP */}
      <aside className="hidden lg:flex lg:w-72 bg-[#232426] text-white flex-col justify-between p-6 shrink-0 border-r border-[#35373A]">
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-white/12">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#B5945B] text-white flex items-center justify-center font-editorial italic text-2xl font-bold">
                S
              </span>
              <div>
                <div className="font-bold text-lg tracking-tight text-white leading-none">SIKA</div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D8C194] mt-1">
                  Lomé · Console
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 px-3.5 py-2.5 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-white/85 font-medium">
              <span className="w-2 h-2 rounded-full bg-[#B5945B] inline-block" />
              Cloud Firestore
            </span>
            <span className="text-[#D8C194] font-semibold">Live</span>
          </div>

          <nav className="mt-6 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-left text-sm font-semibold transition ${
                    active ? 'bg-[#B5945B] text-white shadow-xs' : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && (
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        active ? 'bg-[#232426] text-[#D8C194]' : 'bg-white/12 text-white/85'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-8 pt-5 border-t border-white/12 space-y-3.5">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-between px-4 py-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-sm font-semibold transition"
          >
            <span>Ouvrir le site public</span>
            <ExternalLink className="w-4 h-4 text-[#D8C194]" />
          </a>

          <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#D8C194] flex items-center gap-1.5">
              <Lock className="w-3 h-3" /> {ROLE_LABELS[session.role]}
            </div>
            <div className="text-sm font-semibold text-white truncate mt-1">{session.email}</div>
            <button
              onClick={handleLogout}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white/70 hover:text-white transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Se déconnecter
            </button>
          </div>
        </div>
      </aside>

      {/* ZONE DE TRAVAIL PRINCIPALE */}
      <main className="flex-1 p-4 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto space-y-7">
        {/* En-tête éditorial + boutons d'action rapides */}
        <div className="rounded-[24px] bg-[#EAEAE6] border border-[#DCDCD6] p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="eyebrow text-[#B5945B]">Back-Office SIKA · Lomé · Cloud Sync</span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#1E1F21] mt-1 tracking-tight">
              {tab === 'maisons' && (
                <>
                  Maisons & Studios <span className="font-editorial italic font-normal text-[#9B7D48]">Publiés.</span>
                </>
              )}
              {tab === 'dossiers' && (
                <>
                  Dossiers <span className="font-editorial italic font-normal text-[#9B7D48]">Prestataires.</span>
                </>
              )}
              {tab === 'clients' && (
                <>
                  Clients & <span className="font-editorial italic font-normal text-[#9B7D48]">Réservations.</span>
                </>
              )}
              {tab === 'avis' && (
                <>
                  Modération des <span className="font-editorial italic font-normal text-[#9B7D48]">Avis Clients.</span>
                </>
              )}
              {tab === 'audit' && (
                <>
                  Journal d’Audit <span className="font-editorial italic font-normal text-[#9B7D48]">Cloud.</span>
                </>
              )}
              {tab === 'acces' && (
                <>
                  Cloud, Storage & <span className="font-editorial italic font-normal text-[#9B7D48]">Sécurité.</span>
                </>
              )}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button onClick={openCreateMaison} className="btn-saffron !py-2.5 !px-4 !text-sm">
              <Plus className="w-4 h-4" /> Ajouter une Maison
            </button>
            <button onClick={() => setCsvOpen(true)} className="btn-ghost !py-2.5 !px-4 !text-sm">
              <Upload className="w-4 h-4 text-[#B5945B]" /> Importer CSV
            </button>
          </div>
        </div>

        {/* KPIs & Répartition par discipline */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#66686D]">Maisons actives</div>
            <div className="text-3xl font-extrabold text-[#1E1F21] mt-2">
              {artisans.filter((a) => !a.suspended).length}
              <span className="text-sm font-semibold text-[#66686D]"> / {artisans.length}</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {categoryStats.map((s) => (
                <span key={s.cat} className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#EAEAE6] text-[#1E1F21]">
                  {s.label}: {s.count}
                </span>
              ))}
            </div>
          </div>

          <button onClick={() => setTab('clients')} className="card p-5 text-left hover:border-[#B5945B] transition">
            <div className="text-xs font-bold uppercase tracking-wider text-[#66686D]">Réservations</div>
            <div className="text-3xl font-extrabold text-[#1E1F21] mt-2">{bookings.length}</div>
            <div className="text-xs text-[#9B7D48] font-semibold mt-1">Synchronisées Firestore</div>
          </button>

          <button onClick={() => setTab('clients')} className="card p-5 text-left hover:border-[#B5945B] transition">
            <div className="text-xs font-bold uppercase tracking-wider text-[#66686D]">Clients inscrits</div>
            <div className="text-3xl font-extrabold text-[#1E1F21] mt-2">{clientAccounts.length}</div>
            <div className="text-xs text-[#66686D] mt-1">Google & accès rapide</div>
          </button>

          <button onClick={() => setTab('avis')} className="card p-5 text-left hover:border-[#B5945B] transition">
            <div className="text-xs font-bold uppercase tracking-wider text-[#66686D]">Avis clients</div>
            <div className="text-3xl font-extrabold text-[#1E1F21] mt-2">{reviews.length}</div>
            <div className="text-xs text-[#66686D] mt-1">Modération en 1 clic</div>
          </button>
        </div>

        {decisionBanner && (
          <div className="rounded-3xl p-5 bg-white border border-[#B5945B]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  decisionBanner.status === 'verifie' ? 'bg-[#232426] text-[#D8C194]' : 'bg-[#9E3B3B] text-white'
                }`}
              >
                {decisionBanner.status === 'verifie' ? <CheckCircle2 className="w-5 h-5" /> : <ShieldX className="w-5 h-5" />}
              </span>
              <div>
                <div className="text-sm font-bold text-[#1E1F21]">
                  {decisionBanner.businessName} ·{' '}
                  {decisionBanner.status === 'verifie' ? 'Validée & publiée' : 'Refusée'} ({decisionBanner.timestamp})
                </div>
                <p className="text-xs text-[#66686D] mt-0.5">« {decisionBanner.note} »</p>
              </div>
            </div>
            <button onClick={() => setDecisionBanner(null)} className="btn-ghost !py-1.5 !px-3.5 !text-xs">
              Fermer
            </button>
          </div>
        )}

        {/* ═════════ ONGLET 1 : MAISONS ACTIVES (CRÉATION, ÉDITION, SUSPENSION CLOUD, SUPPRESSION) ═════════ */}
        {tab === 'maisons' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-[#66686D]">
                Chaque modification, suspension ou suppression est synchronisée immédiatement sur tous les téléphones.
              </p>
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#66686D]" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher une Maison…"
                  className="field !rounded-full !py-2.5 !pl-10"
                />
              </div>
            </div>

            <div className="space-y-3">
              {filteredArtisans.map((a) => (
                <div key={a.id} className="card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {a.avatar ? (
                      <img src={a.avatar} alt="" className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-[#E0E0DB]" />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-2xl font-bold shrink-0">
                        {a.name[0] || 'S'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-lg text-[#1E1F21] truncate">{a.name}</h3>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            a.suspended
                              ? 'bg-[#9E3B3B]/10 text-[#9E3B3B]'
                              : 'bg-[#EAEAE6] text-[#1E1F21] border border-[#DCDCD6]'
                          }`}
                        >
                          {a.suspended ? 'Suspendue (Cloud)' : 'Active sur SIKA'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#66686D] mt-1">
                        <span>{CAT[a.category]}</span>
                        <span>· {a.address}</span>
                        {a.phone && <span>· {a.phone}</span>}
                        <span className="inline-flex items-center gap-1 text-[#1E1F21] font-semibold">
                          <Star className="w-3.5 h-3.5 fill-[#B5945B] text-[#B5945B]" /> {a.rating.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button onClick={() => openEditMaison(a)} className="btn-ghost !py-2 !px-3.5 !text-xs">
                      <Pencil className="w-3.5 h-3.5 text-[#B5945B]" /> Modifier
                    </button>
                    <button
                      onClick={() => handleToggleSuspend(a.id, a.name)}
                      className={a.suspended ? 'btn-ink !py-2 !px-3.5 !text-xs' : 'btn-ghost !py-2 !px-3.5 !text-xs'}
                    >
                      {a.suspended ? 'Réactiver' : 'Suspendre'}
                    </button>
                    <button
                      onClick={() => setDeleteTarget({ artisanId: a.id, name: a.name.split('—')[0].trim() })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#9E3B3B]/50 bg-white px-3.5 py-2 text-xs font-semibold text-[#9E3B3B] hover:bg-[#9E3B3B] hover:text-white transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═════════ ONGLET 2 : DOSSIERS PRESTATAIRES ═════════ */}
        {tab === 'dossiers' && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
                {(
                  [
                    { id: 'all', label: `Tous (${applications.length})` },
                    { id: 'en_attente_examen', label: `En attente (${counts.en_attente_examen})` },
                    { id: 'verifie', label: `Validés (${counts.verifie})` },
                    { id: 'refuse', label: `Refusés (${counts.refuse})` },
                  ] as const
                ).map((f) => (
                  <button key={f.id} onClick={() => setFilter(f.id)} className={`chip shrink-0 ${filter === f.id ? 'chip-active' : ''}`}>
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#66686D]" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nom, e-mail, quartier…"
                  className="field !rounded-full !py-2.5 !pl-10"
                />
              </div>
            </div>

            {filteredApplications.length === 0 ? (
              <div className="card p-12 text-center">
                <BadgeCheck className="w-11 h-11 mx-auto text-[#B5945B] mb-3" />
                <h3 className="text-xl font-bold text-[#1E1F21]">Aucun dossier dans cette vue</h3>
                <p className="text-sm text-[#66686D] mt-1">
                  Les inscriptions faites sur le site apparaissent ici en temps réel.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredApplications.map((a) => {
                  const isVerified = a.status === 'verifie';
                  const isRefused = a.status === 'refuse';
                  const isPending = a.status === 'en_attente_examen';
                  return (
                    <div key={a.id} className="card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                      <div className="flex items-start gap-4 min-w-0">
                        {a.portrait ? (
                          <img src={a.portrait} className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-[#E0E0DB]" alt="" />
                        ) : (
                          <div className="w-16 h-16 rounded-2xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-2xl font-bold shrink-0">
                            {(a.businessName || 'S')[0]}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {isPending && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#EAEAE6] text-[#1E1F21]">
                                <Clock className="w-3.5 h-3.5 text-[#B5945B]" /> À VÉRIFIER
                              </span>
                            )}
                            {isVerified && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#232426] text-[#D8C194]">
                                <CheckCircle2 className="w-3.5 h-3.5" /> VALIDÉE & EN LIGNE
                              </span>
                            )}
                            {isRefused && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#9E3B3B] text-white">
                                <ShieldX className="w-3.5 h-3.5" /> REFUSÉE
                              </span>
                            )}
                            <span className="text-xs font-semibold uppercase tracking-wider text-[#66686D]">
                              {CAT[a.category]} · {a.id.toUpperCase()}
                            </span>
                          </div>
                          <h3 className="text-xl font-extrabold text-[#1E1F21] mt-2">{a.businessName}</h3>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-sm text-[#66686D]">
                            <span className="inline-flex items-center gap-1.5">
                              <Mail className="w-4 h-4 text-[#B5945B]" /> {a.email}
                            </span>
                            {a.phone && (
                              <span className="inline-flex items-center gap-1.5">
                                <Phone className="w-4 h-4 text-[#B5945B]" /> {a.phone}
                              </span>
                            )}
                            {a.address && (
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="w-4 h-4 text-[#B5945B]" /> {a.address}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            setOpenId(a.id);
                            setNote(a.adminNote || '');
                          }}
                          className="btn-ghost !py-2 !px-3.5 !text-xs"
                        >
                          Détails <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        {isRefused && (
                          <button onClick={() => handleDecision('verifie', a)} className="btn-ink !py-2 !px-3.5 !text-xs">
                            <Check className="w-3.5 h-3.5 text-[#D8C194]" /> Réactiver
                          </button>
                        )}
                        <button
                          onClick={() => setDeleteTarget({ artisanId: `artisan-${a.id}`, name: a.businessName })}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#9E3B3B]/50 bg-white px-3.5 py-2 text-xs font-semibold text-[#9E3B3B] hover:bg-[#9E3B3B] hover:text-white transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Supprimer
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═════════ ONGLET 3 : CLIENTS & GESTION DES RÉSERVATIONS ═════════ */}
        {tab === 'clients' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="eyebrow text-[#B5945B]">Comptes Clients</span>
                  <h2 className="text-xl font-bold text-[#1E1F21] mt-0.5">Membres ({clientAccounts.length})</h2>
                </div>
                <Users className="w-5 h-5 text-[#B5945B]" />
              </div>

              {clientAccounts.length === 0 ? (
                <p className="text-sm text-[#66686D] py-6 text-center bg-[#F4F4F2] rounded-2xl border border-[#E0E0DB]">
                  Aucun compte client enregistré pour le moment.
                </p>
              ) : (
                <ul className="divide-y divide-[#ECECE7]">
                  {clientAccounts.map((c) => (
                    <li key={c.id} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {c.role === 'client' && c.avatar ? (
                          <img src={c.avatar} alt="" className="w-10 h-10 rounded-full object-cover border border-[#E0E0DB]" />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-[#232426] text-[#D8C194] flex items-center justify-center font-bold text-sm shrink-0">
                            {('firstName' in c && c.firstName[0]) || 'C'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#1E1F21] truncate">
                            {'firstName' in c ? `${c.firstName} ${'lastName' in c ? c.lastName : ''}` : 'Client'}
                          </div>
                          <div className="text-xs text-[#66686D] truncate">{c.email}</div>
                        </div>
                      </div>
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#EAEAE6] text-[#1E1F21] shrink-0">
                        {c.role === 'client' ? c.city || 'Lomé' : 'Client'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="eyebrow text-[#B5945B]">Agenda Firestore</span>
                  <h2 className="text-xl font-bold text-[#1E1F21] mt-0.5">Réservations ({bookings.length})</h2>
                </div>
                <Calendar className="w-5 h-5 text-[#B5945B]" />
              </div>

              {bookings.length === 0 ? (
                <p className="text-sm text-[#66686D] py-6 text-center bg-[#F4F4F2] rounded-2xl border border-[#E0E0DB]">
                  Les réservations confirmées sur le site apparaîtront ici en direct.
                </p>
              ) : (
                <ul className="divide-y divide-[#ECECE7]">
                  {bookings.map((b) => (
                    <li key={b.id} className="py-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm text-[#1E1F21]">{b.serviceName}</div>
                          <div className="text-xs text-[#66686D] mt-0.5">
                            Client : <strong className="text-[#1E1F21]">{b.clientName}</strong> · {b.clientPhone}
                          </div>
                          <div className="text-xs text-[#9B7D48] font-semibold mt-0.5">{b.deliveryDate}</div>
                        </div>
                        <button
                          onClick={() => void handleDeleteBooking(b)}
                          aria-label="Supprimer réservation"
                          className="p-2 rounded-full text-[#66686D] hover:text-[#9E3B3B] hover:bg-[#F4F4F2] transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['en_attente', 'en_confection', 'pret_essayage', 'livre'] as OrderCRM['status'][]).map((st) => (
                          <button
                            key={st}
                            onClick={() => void handleUpdateBookingStatus(b, st)}
                            className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                              b.status === st
                                ? 'bg-[#232426] text-[#D8C194] border-[#232426]'
                                : 'bg-[#F4F4F2] text-[#66686D] border-[#E0E0DB] hover:text-[#1E1F21]'
                            }`}
                          >
                            {BOOKING_STATUS_LABELS[st]}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* ═════════ ONGLET 4 : MODÉRATION DES AVIS CLIENTS ═════════ */}
        {tab === 'avis' && (
          <div className="card overflow-hidden">
            <div className="p-6 border-b border-[#E0E0DB] flex items-center justify-between">
              <div>
                <h2 className="font-bold text-xl text-[#1E1F21]">Avis publiés sur SIKA ({reviews.length})</h2>
                <p className="text-sm text-[#66686D] mt-0.5">
                  Supprimez en 1 clic tout avis abusif ou spam — retrait immédiat sur Firestore.
                </p>
              </div>
              <MessageSquareWarning className="w-6 h-6 text-[#B5945B]" />
            </div>

            {reviews.length === 0 ? (
              <p className="p-12 text-center text-sm text-[#66686D]">
                Aucun avis client enregistré dans Firestore pour le moment.
              </p>
            ) : (
              <ul className="divide-y divide-[#ECECE7]">
                {reviews.map((rev) => {
                  const targetMaison = artisans.find((a) => a.id === rev.artisanId)?.name || rev.artisanId;
                  return (
                    <li key={rev.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-sm text-[#1E1F21]">{rev.author}</strong>
                          <span className="inline-flex items-center gap-0.5">
                            {Array.from({ length: rev.rating }).map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-[#B5945B] text-[#B5945B]" />
                            ))}
                          </span>
                          <span className="text-xs text-[#66686D]">sur {targetMaison}</span>
                        </div>
                        <p className="text-sm text-[#3A3C40]">« {rev.comment} »</p>
                        <div className="text-xs text-[#66686D]">{rev.date}</div>
                      </div>
                      <button
                        onClick={() => void handleDeleteReview(rev)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#9E3B3B]/50 bg-white px-4 py-2 text-xs font-semibold text-[#9E3B3B] hover:bg-[#9E3B3B] hover:text-white transition shrink-0 self-start sm:self-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Supprimer l’avis
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* ═════════ ONGLET 5 : JOURNAL D'AUDIT CLOUD ═════════ */}
        {tab === 'audit' && (
          <div className="card overflow-hidden">
            <div className="p-6 border-b border-[#E0E0DB] flex items-center justify-between">
              <div>
                <h2 className="font-bold text-xl text-[#1E1F21]">Journal d’Audit synchronisé (Mac & Téléphone)</h2>
                <p className="text-sm text-[#66686D] mt-0.5">
                  Historique Cloud Firestore de toutes vos actions d’administration.
                </p>
              </div>
              <FileCheck2 className="w-6 h-6 text-[#B5945B]" />
            </div>
            {auditLogs.length === 0 ? (
              <p className="p-12 text-center text-sm text-[#66686D]">Aucune action enregistrée pour le moment.</p>
            ) : (
              <ul className="divide-y divide-[#ECECE7]">
                {auditLogs.map((l) => (
                  <li key={l.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-full ${
                            l.action === 'VALIDATION_DOSSIER' || l.action === 'CREATION_MAISON' || l.action === 'IMPORT_CSV'
                              ? 'bg-[#232426] text-[#D8C194]'
                              : l.action === 'REFUS_DOSSIER' || l.action === 'SUPPRESSION_MAISON' || l.action === 'MODERATION_AVIS'
                              ? 'bg-[#9E3B3B]/10 text-[#9E3B3B]'
                              : 'bg-[#EAEAE6] text-[#1E1F21]'
                          }`}
                        >
                          {l.action}
                        </span>
                        <span className="font-bold text-base text-[#1E1F21]">{l.targetName}</span>
                      </div>
                      <p className="text-sm text-[#66686D] mt-1">{l.note}</p>
                    </div>
                    <div className="text-xs text-[#66686D] sm:text-right shrink-0">
                      <div className="font-semibold text-[#1E1F21]">{l.adminEmail}</div>
                      <div>{new Date(l.createdAt).toLocaleString('fr-FR')}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* ═════════ ONGLET 6 : INFRASTRUCTURE CLOUD & SÉCURITÉ ═════════ */}
        {tab === 'acces' && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card p-6 sm:p-7 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#232426] text-[#D8C194] flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-[#1E1F21]">1. Sécurité Admin Active</h2>
              <p className="text-sm text-[#66686D] leading-relaxed">
                La console est protégée par Google Auth exclusivement pour <strong className="text-[#1E1F21]">{ADMIN_EMAIL}</strong>.
              </p>
              <div className="p-3.5 rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] font-mono text-xs sm:text-sm font-bold text-[#1E1F21] select-all break-all">
                {window.location.origin}/console.html
              </div>
              <div className="text-sm text-[#3A3C40] flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#B5945B]" />
                <span>Contacts SIKA : +228 93895722 · {ADMIN_EMAIL}</span>
              </div>
            </div>

            <div className="card p-6 sm:p-7 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#EAEAE6] border border-[#DCDCD6] text-[#1E1F21] flex items-center justify-center">
                <Globe className="w-5 h-5 text-[#B5945B]" />
              </div>
              <h2 className="text-xl font-bold text-[#1E1F21]">2. Firebase Cloud (sika-15164)</h2>
              <dl className="rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] divide-y divide-[#E0E0DB] text-xs sm:text-sm">
                <div className="flex justify-between gap-3 px-4 py-3">
                  <dt className="text-[#66686D]">Base temps réel</dt>
                  <dd className="font-bold text-[#9B7D48]">Cloud Firestore</dd>
                </div>
                <div className="flex justify-between gap-3 px-4 py-3">
                  <dt className="text-[#66686D]">Visibilité & Audit</dt>
                  <dd className="font-bold text-[#1E1F21]">Synchronisés multi-appareils</dd>
                </div>
                <div className="flex justify-between gap-3 px-4 py-3">
                  <dt className="text-[#66686D]">Photos Cloud</dt>
                  <dd className="font-bold text-[#1E1F21]">Firebase Storage branché</dd>
                </div>
                <div className="flex justify-between gap-3 px-4 py-3">
                  <dt className="text-[#66686D]">Production Vercel</dt>
                  <dd className="font-bold text-[#1E1F21] truncate">sika-alex-f936.vercel.app</dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </main>

      {/* ═════════ MODALE CRÉATION / ÉDITION MAISON ═════════ */}
      {editorOpen && (
        <div className="fixed inset-0 z-[75] bg-[#1E1F21]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={(e) => void handleSaveMaison(e)}
            className="relative w-full max-w-2xl max-h-[94vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white border border-[#E0E0DB] p-6 sm:p-8 shadow-2xl space-y-5"
          >
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#F4F4F2] border border-[#E0E0DB] flex items-center justify-center hover:bg-[#232426] hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="eyebrow text-[#B5945B]">{editingOriginal ? 'Modifier une fiche' : 'Nouvelle Maison'}</span>
              <h3 className="text-2xl font-extrabold text-[#1E1F21] mt-1">
                {editingOriginal ? editingOriginal.name : 'Ajouter une Maison sur SIKA'}
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="field-label">Nom de la Maison *</label>
                <input
                  required
                  className="field"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex : Maison Koffi — Maître Koffi"
                />
              </div>
              <div>
                <label className="field-label">Catégorie</label>
                <select
                  className="field"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
                >
                  {(['couture', 'coiffure', 'maquillage', 'barbier'] as Category[]).map((c) => (
                    <option key={c} value={c}>
                      {CAT[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="field-label">Sous-titre / Savoir-faire</label>
                <input
                  className="field"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ex : Haute Couture Sur-Mesure & Ensembles Sénateur"
                />
              </div>
              <div>
                <label className="field-label">Téléphone</label>
                <input
                  className="field"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+228 90 00 00 00"
                />
              </div>
              <div>
                <label className="field-label">Tarif d’entrée (FCFA)</label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  className="field"
                  value={form.basePriceFCFA}
                  onChange={(e) => setForm({ ...form, basePriceFCFA: Number(e.target.value) })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="field-label">Adresse & Quartier à Lomé</label>
                <input
                  className="field"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Ex : Boulevard du Haho, Quartier Hédzranawoé, Lomé"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="field-label">Spécialités (séparées par des virgules)</label>
                <input
                  className="field"
                  value={form.specialtiesText}
                  onChange={(e) => setForm({ ...form, specialtiesText: e.target.value })}
                  placeholder="Kaba, Ensemble Sénateur, Tenues de mariage"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="field-label">Présentation / Bio</label>
                <textarea
                  rows={3}
                  className="field resize-none"
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Décrivez le savoir-faire de cette Maison…"
                />
              </div>

              <UploadTile
                label="Photo de profil"
                hint="Portrait / Logo"
                value={form.avatar}
                aspect="aspect-[4/3]"
                onFile={async (f) => setForm({ ...form, avatar: await fileToDataUrl(f, 700) })}
                onRemove={form.avatar ? () => setForm({ ...form, avatar: '' }) : undefined}
              />
              <UploadTile
                label="Couverture"
                hint="Image carte"
                value={form.coverImage}
                aspect="aspect-[4/3]"
                onFile={async (f) => setForm({ ...form, coverImage: await fileToDataUrl(f, 900) })}
                onRemove={form.coverImage ? () => setForm({ ...form, coverImage: '' }) : undefined}
              />
            </div>

            <div className="pt-4 border-t border-[#E0E0DB] flex justify-end gap-3">
              <button type="button" onClick={() => setEditorOpen(false)} className="btn-ghost">
                Annuler
              </button>
              <button type="submit" disabled={savingMaison} className="btn-ink">
                {savingMaison ? 'Publication…' : editingOriginal ? 'Enregistrer (Cloud)' : 'Publier la Maison'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ═════════ MODALE IMPORT CSV EN 1 CLIC ═════════ */}
      {csvOpen && (
        <div className="fixed inset-0 z-[75] bg-[#1E1F21]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white border border-[#E0E0DB] p-6 sm:p-8 shadow-2xl space-y-5">
            <button
              onClick={() => setCsvOpen(false)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#F4F4F2] border border-[#E0E0DB] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="eyebrow text-[#B5945B]">Import Base Prestataires</span>
              <h3 className="text-2xl font-extrabold text-[#1E1F21] mt-1">Importer une liste CSV</h3>
              <p className="text-sm text-[#66686D] mt-1">
                Colonnes attendues : <code>nom;responsable;categorie;quartier;adresse;telephone;email;tarif_fcfa;bio</code>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleDownloadCsvTemplate} className="btn-ghost !py-2 !px-4 !text-xs">
                <Download className="w-3.5 h-3.5 text-[#B5945B]" /> Télécharger le modèle CSV
              </button>
              <label className="btn-ghost !py-2 !px-4 !text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#B5945B]" /> Charger un fichier .csv
                <input
                  type="file"
                  accept=".csv,text/csv,text/plain"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setCsvText(await f.text());
                  }}
                />
              </label>
            </div>

            <textarea
              rows={7}
              className="field font-mono !text-xs"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={CSV_TEMPLATE}
            />

            <div className="flex justify-end gap-3">
              <button onClick={() => setCsvOpen(false)} className="btn-ghost">
                Annuler
              </button>
              <button
                disabled={!csvText.trim() || importingCsv}
                onClick={() => void handleImportCsv()}
                className="btn-saffron"
              >
                {importingCsv ? 'Import en cours…' : 'Importer & Publier dans Firestore'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE DÉTAIL DOSSIER */}
      {current && (
        <div className="fixed inset-0 z-50 bg-[#1E1F21]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="relative w-full max-w-3xl max-h-[94vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white border border-[#E0E0DB] p-6 sm:p-8 shadow-2xl space-y-5">
            <button
              onClick={() => setOpenId(null)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#F4F4F2] border border-[#E0E0DB] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h2 className="text-2xl font-extrabold text-[#1E1F21]">{current.businessName}</h2>
              <p className="text-sm text-[#66686D]">
                {current.firstName} {current.lastName} · {current.email} · {current.phone}
              </p>
            </div>

            <div className="rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] p-4 text-sm text-[#3A3C40] space-y-1">
              <div>
                <strong>Adresse :</strong> {[current.address, current.district, current.city].filter(Boolean).join(', ')}
              </div>
              <div>
                <strong>Présentation :</strong> {current.bio}
              </div>
            </div>

            {canVerify && (
              <div className="space-y-3">
                {current.status === 'en_attente_examen' && (
                  <div className="space-y-2">
                    <button type="button" onClick={checkAllConformity} className="text-xs font-semibold underline text-[#9B7D48]">
                      Tout cocher
                    </button>
                    {CHECKLIST.map((c) => (
                      <label key={c} className="flex items-center gap-3 p-3 rounded-xl bg-[#F4F4F2] border border-[#E0E0DB] cursor-pointer">
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-[#232426]"
                          checked={!!checks[c]}
                          onChange={(e) => setChecks((p) => ({ ...p, [c]: e.target.checked }))}
                        />
                        <span className="text-sm font-medium">{c}</span>
                      </label>
                    ))}
                  </div>
                )}

                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Message administrateur…"
                  className="field"
                />

                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => void handleDecision('refuse')}
                    className="btn border border-[#9E3B3B] text-[#9E3B3B] bg-white hover:bg-[#9E3B3B]/10"
                  >
                    Refuser / Désactiver
                  </button>
                  <button
                    disabled={current.status === 'en_attente_examen' && !allChecked}
                    onClick={() => void handleDecision('verifie')}
                    className="btn-saffron disabled:opacity-40"
                  >
                    <ShieldCheck className="w-4 h-4" /> Valider & Publier
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONFIRMATION SUPPRESSION DÉFINITIVE */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[80] bg-[#1E1F21]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-white border border-[#E0E0DB] p-6 sm:p-8 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#9E3B3B]/10 text-[#9E3B3B] flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-[#1E1F21]">Supprimer « {deleteTarget.name} » ?</h3>
            <p className="mt-2 text-sm text-[#66686D] leading-relaxed">
              La fiche publique, le dossier prestataire et le compte seront <strong className="text-[#1E1F21]">supprimés sur tous les appareils</strong> et dans Firebase.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button onClick={() => setDeleteTarget(null)} disabled={deleting} className="btn-ghost !py-3">
                Annuler
              </button>
              <button
                onClick={() => void confirmDelete()}
                disabled={deleting}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#9E3B3B] hover:bg-[#853131] text-white font-semibold px-5 py-3 transition"
              >
                <Trash2 className="w-4 h-4" /> {deleting ? 'Suppression…' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {zoom && (
        <div className="fixed inset-0 z-[90] bg-black/90 flex items-center justify-center p-6" onClick={() => setZoom(null)}>
          <img src={zoom} className="max-w-full max-h-full rounded-2xl" alt="Aperçu photo" />
        </div>
      )}
    </div>
  );
}
