import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Globe,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  ShieldX,
  Smartphone,
  Star,
  Store,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Account, OrderCRM, ProviderApplication, VerificationStatus } from '../types';
import {
  AuditLogEntry,
  applyRemoteDeletions,
  deleteHousePermanently,
  getAllArtisansForAdmin,
  getApplications,
  getAuditLogs,
  getDeletedIds,
  onBackendSync,
  recordDecision,
  toggleSuspendArtisan,
} from '../services/backendService';
import {
  subscribeFirestoreApplications,
  subscribeFirestoreArtisans,
  subscribeFirestoreBookings,
  subscribeFirestoreUsers,
} from '../services/firestoreService';
import { ensureAdminGoogleAuth, isFirebaseConfigured, signInWithGoogle, signOutFirebase } from '../services/firebase';
import { GoogleButton } from '../components/GoogleButton';

type AdminRole = 'super_admin' | 'verificateur' | 'moderateur';
type ConsoleTab = 'dossiers' | 'maisons' | 'clients' | 'audit' | 'acces';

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

const CAT: Record<string, string> = {
  couture: 'Maison de Couture',
  coiffure: 'Studio Capillaire',
  maquillage: 'Studio Beauté & Make-up',
  barbier: 'Barber Club',
};

const CHECKLIST = ['Informations de la Maison complètes et vérifiées'];
const SESSION_STORAGE_KEY = 'sika_console_permanent_session';

export default function ConsoleApp() {
  const [session, setSession] = useState<AdminSession | null>(() => {
    try {
      const rawPerm = localStorage.getItem(SESSION_STORAGE_KEY) || sessionStorage.getItem('sika_console_session');
      if (rawPerm) return JSON.parse(rawPerm);
    } catch {
      // ignore
    }
    return {
      email: 'pointalex82@gmail.com',
      name: 'Direction SIKA',
      role: 'super_admin',
    };
  });

  // Auth form state (Google + E-mail sans mot de passe)
  const [email, setEmail] = useState('pointalex82@gmail.com');
  const [rememberPermanent, setRememberPermanent] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Navigation & filtres
  const [tab, setTab] = useState<ConsoleTab>('dossiers');
  const [filter, setFilter] = useState<VerificationStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [applications, setApplications] = useState<ProviderApplication[]>(() => getApplications());
  const [artisans, setArtisans] = useState(() => getAllArtisansForAdmin());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => getAuditLogs());
  const [users, setUsers] = useState<Account[]>(() => {
    try {
      const raw = localStorage.getItem('sika_accounts');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [bookings, setBookings] = useState<OrderCRM[]>([]);

  const [openId, setOpenId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [decisionBanner, setDecisionBanner] = useState<DecisionBanner | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const refresh = () => {
    setApplications(getApplications());
    setArtisans(getAllArtisansForAdmin());
    setAuditLogs(getAuditLogs());
    try {
      const rawUsers = localStorage.getItem('sika_accounts');
      if (rawUsers) setUsers(JSON.parse(rawUsers));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const unsubLocal = onBackendSync(refresh);
    const unsubApps = subscribeFirestoreApplications((remoteApps) => {
      if (!remoteApps.length) return;
      try {
        const deleted = new Set(getDeletedIds());
        const local = getApplications();
        const map = new Map<string, ProviderApplication>();
        local.forEach((a) => map.set(a.id, a));
        remoteApps.filter((a) => !deleted.has(a.id)).forEach((a) => map.set(a.id, a));
        const merged = Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        localStorage.setItem('sika_applications', JSON.stringify(merged));
        setApplications(merged);
      } catch {
        // ignore
      }
    });
    const unsubArtisans = subscribeFirestoreArtisans((remoteArtisans, removedIds) => {
      try {
        if (removedIds.length) {
          applyRemoteDeletions(removedIds);
        }
        if (remoteArtisans.length) {
          const deleted = new Set(getDeletedIds());
          const raw = localStorage.getItem('sika_approved_artisans');
          const local = raw ? JSON.parse(raw) : [];
          const map = new Map<string, any>();
          local.forEach((a: any) => map.set(a.id, a));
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
      if (remoteBookings.length) setBookings(remoteBookings);
    });

    return () => {
      unsubLocal();
      unsubApps();
      unsubArtisans();
      unsubUsers();
      unsubBookings();
    };
  }, []);

  const saveSession = (nextSession: AdminSession, permanent: boolean) => {
    if (permanent) {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
    } else {
      sessionStorage.setItem('sika_console_session', JSON.stringify(nextSession));
    }
    setSession(nextSession);
    setAuthError(null);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setAuthError('Veuillez saisir une adresse e-mail valide.');
      return;
    }
    saveSession(
      {
        email: email.trim().toLowerCase(),
        name: 'Direction SIKA',
        role: 'super_admin',
      },
      rememberPermanent
    );
  };

  const handleGoogleAdminLogin = async () => {
    setGoogleLoading(true);
    setAuthError(null);
    try {
      const info = await signInWithGoogle();
      if (info) {
        saveSession(
          {
            email: info.email,
            name: info.displayName || 'Direction SIKA',
            role: 'super_admin',
            avatar: info.photoURL,
          },
          rememberPermanent
        );
      }
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError('Impossible de finaliser la connexion Google pour le moment.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogout = () => {
    void signOutFirebase();
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem('sika_console_session');
    setSession(null);
  };

  const counts = {
    en_attente_examen: applications.filter((a) => a.status === 'en_attente_examen').length,
    verifie: applications.filter((a) => a.status === 'verifie').length,
    refuse: applications.filter((a) => a.status === 'refuse').length,
  };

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
    return artisans.filter((a) => [a.name, a.title, a.address].some((v) => v.toLowerCase().includes(q)));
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
    showFeedback(`Visibilité mise à jour pour ${artisanName}`);
  };

  /* ───── Suppression définitive d'une Maison (fiche + dossier + compte) ───── */
  const [deleteTarget, setDeleteTarget] = useState<{ artisanId: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const canDelete = session?.role === 'super_admin';

  const confirmDelete = async () => {
    if (!deleteTarget || !session || !canDelete) return;
    setDeleting(true);

    // Les suppressions Cloud exigent la connexion Google du compte administrateur.
    const authed = await ensureAdminGoogleAuth();
    if (!authed) {
      showFeedback('Connexion Google administrateur requise (pointalex82@gmail.com) pour supprimer.');
      setDeleting(false);
      return;
    }

    const { cloudDeleted } = await deleteHousePermanently({
      artisanId: deleteTarget.artisanId,
      artisanName: deleteTarget.name,
      adminEmail: session.email,
      adminRole: session.role,
    });

    setDeleting(false);
    if (!cloudDeleted) {
      showFeedback('Suppression Cloud refusée : reconnectez-vous avec Google (compte administrateur).');
      return;
    }

    if (openId && openId.replace(/^dos-?/, '') === deleteTarget.artisanId.replace(/^artisan-/, '')) {
      setOpenId(null);
    }
    showFeedback(`« ${deleteTarget.name} » a été supprimée définitivement.`);
    setDeleteTarget(null);
    refresh();
  };

  const NAV_ITEMS: { id: ConsoleTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dossiers', label: 'Comptes & Dossiers', icon: <UserCheck className="w-4 h-4" />, badge: applications.length },
    { id: 'maisons', label: 'Maisons Actives', icon: <Store className="w-4 h-4" />, badge: artisans.length },
    {
      id: 'clients',
      label: 'Clients & RDV',
      icon: <Users className="w-4 h-4" />,
      badge: clientAccounts.length + bookings.length,
    },
    { id: 'audit', label: 'Journal d’Audit', icon: <FileCheck2 className="w-4 h-4" />, badge: auditLogs.length },
    { id: 'acces', label: 'Firebase & Accès', icon: <Bookmark className="w-4 h-4" /> },
  ];

  /* ═══════════════════════════════════════════════════════════════════════════
     1. PORTAIL DE CONNEXION GESTIONNAIRE (HARMONISÉ GRIS MINÉRAL, GRAPHITE & OR)
     ═══════════════════════════════════════════════════════════════════════════ */
  if (!session) {
    return (
      <div className="min-h-screen bg-[#F4F4F2] text-[#1E1F21] flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl rounded-[28px] bg-white border border-[#E0E0DB] shadow-xl overflow-hidden grid lg:grid-cols-[0.92fr_1.08fr]">
          {/* Colonne gauche : Identité Graphite & Or Brossé */}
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
                  <ShieldCheck className="w-3.5 h-3.5" /> Back-Office
                </span>
              </div>

              <h1 className="mt-10 text-3xl sm:text-4xl font-extrabold leading-[1.1]">
                Gestion des <span className="font-editorial italic font-normal text-[#D8C194]">Maisons & Studios.</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-white/75 leading-relaxed">
                Supervisez les inscriptions prestataires, activez ou suspendez les fiches publiques et suivez les données Cloud Firestore en temps réel.
              </p>
            </div>

            <div className="mt-10 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
              <span>{isFirebaseConfigured ? 'Firebase sika-15164 actif' : 'Mode local actif'}</span>
              <a href="/" className="text-white underline hover:text-[#D8C194] transition">
                Ouvrir le site SIKA →
              </a>
            </div>
          </div>

          {/* Colonne droite : Connexion Google + E-mail sans mot de passe */}
          <div className="p-7 sm:p-10 flex flex-col justify-center">
            <span className="eyebrow text-[#B5945B]">Accès Gestionnaire</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1 text-[#1E1F21]">Ouvrir la Console</h2>
            <p className="text-sm sm:text-base text-[#66686D] mt-1">
              Connectez-vous avec Google ou saisissez simplement votre e-mail administrateur.
            </p>

            <div className="mt-6 space-y-4">
              <GoogleButton
                label="Continuer avec Google"
                loading={googleLoading}
                onClick={() => void handleGoogleAdminLogin()}
              />
              <div className="flex items-center gap-3 text-xs text-[#66686D]">
                <span className="h-px flex-1 bg-[#E0E0DB]" />
                <span>ou par e-mail (sans mot de passe)</span>
                <span className="h-px flex-1 bg-[#E0E0DB]" />
              </div>
            </div>

            <form onSubmit={handleLogin} className="mt-4 space-y-4">
              <div>
                <label className="field-label">Adresse e-mail</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pointalex82@gmail.com"
                  className="field"
                  autoComplete="email"
                />
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberPermanent}
                  onChange={(e) => setRememberPermanent(e.target.checked)}
                  className="w-4 h-4 accent-[#232426] rounded"
                />
                <span className="text-sm font-medium text-[#1E1F21]">
                  Rester connecté sur cet appareil
                </span>
              </label>

              {authError && (
                <div className="p-3.5 rounded-xl bg-[#EAEAE6] border border-[#DCDCD6] text-sm font-medium text-[#1E1F21]">
                  {authError}
                </div>
              )}

              <button type="submit" className="btn-ink w-full !py-3.5 !text-base">
                <KeyRound className="w-4 h-4 text-[#D8C194]" /> Accéder au Backend
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     2. ESPACE DE GESTION PRINCIPAL (DESIGN HARMONISÉ AU SITE SIKA)
     ═══════════════════════════════════════════════════════════════════════════ */
  return (
    <div className="min-h-screen bg-[#F4F4F2] text-[#1E1F21] flex flex-col lg:flex-row">
      {/* Toast feedback */}
      {feedback && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#232426] text-white px-5 py-3.5 rounded-2xl shadow-xl border border-[#B5945B]/40 flex items-center gap-2.5 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 text-[#D8C194] shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* ───────── EN-TÊTE MOBILE COMPACT (ÉCRANS < LG) ───────── */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#F4F4F2]/92 backdrop-blur-md border-b border-[#E0E0DB]">
        <div className="px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-xl font-bold border border-[#B5945B]/35">
              S
            </span>
            <div>
              <div className="font-bold text-base leading-none text-[#1E1F21]">SIKA Console</div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B5945B] mt-0.5">
                {isFirebaseConfigured ? 'Firestore Live' : 'Local Sync'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-full bg-white border border-[#DCDCD6] text-xs font-semibold text-[#1E1F21] inline-flex items-center gap-1"
            >
              Site <ExternalLink className="w-3 h-3 text-[#B5945B]" />
            </a>
            <button
              onClick={handleLogout}
              aria-label="Se déconnecter"
              className="w-9 h-9 rounded-full bg-[#232426] text-[#D8C194] flex items-center justify-center"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Onglets horizontaux scrollables sur mobile */}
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

      {/* ───────── SIDEBAR DE NAVIGATION DESKTOP (GRAPHITE & OR BROSSÉ) ───────── */}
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
              {isFirebaseConfigured ? 'Firebase sika-15164' : 'Synchronisation locale'}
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
                    active
                      ? 'bg-[#B5945B] text-white shadow-xs'
                      : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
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
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#D8C194]">
              {ROLE_LABELS[session.role]}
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

      {/* ───────── ZONE DE TRAVAIL PRINCIPALE (DROITE) ───────── */}
      <main className="flex-1 p-4 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto space-y-7">
        {/* En-tête éditorial harmonisé avec le Hero du site */}
        <div className="rounded-[24px] bg-[#EAEAE6] border border-[#DCDCD6] p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="eyebrow text-[#B5945B]">Back-Office SIKA · Lomé</span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#1E1F21] mt-1 tracking-tight">
              {tab === 'dossiers' && (
                <>
                  Comptes & Dossiers <span className="font-editorial italic font-normal text-[#9B7D48]">Prestataires.</span>
                </>
              )}
              {tab === 'maisons' && (
                <>
                  Maisons & Studios <span className="font-editorial italic font-normal text-[#9B7D48]">Publiés.</span>
                </>
              )}
              {tab === 'clients' && (
                <>
                  Clients & <span className="font-editorial italic font-normal text-[#9B7D48]">Réservations.</span>
                </>
              )}
              {tab === 'audit' && (
                <>
                  Journal d’Audit & <span className="font-editorial italic font-normal text-[#9B7D48]">Décisions.</span>
                </>
              )}
              {tab === 'acces' && (
                <>
                  Firebase, Vercel & <span className="font-editorial italic font-normal text-[#9B7D48]">Accès.</span>
                </>
              )}
            </h1>
            <p className="text-sm text-[#66686D] mt-1.5">
              Interface alignée au site public SIKA · Synchronisation temps réel Firestore & local.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a href="/" target="_blank" rel="noreferrer" className="btn-ink !py-2.5 !px-5 !text-sm">
              Voir le site <ExternalLink className="w-4 h-4 text-[#D8C194]" />
            </a>
          </div>
        </div>

        {/* BANNIÈRE DE NOTIFICATION DÉCISION */}
        {decisionBanner && (
          <div className="rounded-3xl p-5 sm:p-6 bg-white border border-[#B5945B]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-start gap-4">
              <span
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  decisionBanner.status === 'verifie'
                    ? 'bg-[#232426] text-[#D8C194]'
                    : 'bg-[#9E3B3B] text-white'
                }`}
              >
                {decisionBanner.status === 'verifie' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <ShieldX className="w-5 h-5" />
                )}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xs font-bold uppercase tracking-wider px-3 py-0.5 rounded-full ${
                      decisionBanner.status === 'verifie'
                        ? 'bg-[#EAEAE6] text-[#1E1F21] border border-[#DCDCD6]'
                        : 'bg-[#9E3B3B]/10 text-[#9E3B3B]'
                    }`}
                  >
                    {decisionBanner.status === 'verifie'
                      ? '✓ Maison Validée & Publiée'
                      : '✕ Compte Refusé'}
                  </span>
                  <span className="text-xs font-medium text-[#66686D]">à {decisionBanner.timestamp}</span>
                </div>
                <h3 className="text-lg font-extrabold text-[#1E1F21] mt-1">{decisionBanner.businessName}</h3>
                <p className="text-sm text-[#66686D] mt-0.5 leading-relaxed">
                  {decisionBanner.status === 'verifie' ? (
                    <>
                      Publiée immédiatement sur SIKA · Connexion directe par e-mail (
                      <strong className="text-[#1E1F21]">{decisionBanner.email}</strong>) ou Google. Note : «{' '}
                      {decisionBanner.note} »
                    </>
                  ) : (
                    <>
                      Compte désactivé pour <strong className="text-[#1E1F21]">{decisionBanner.email}</strong> : «{' '}
                      {decisionBanner.note} »
                    </>
                  )}
                </p>
              </div>
            </div>

            <button
              onClick={() => setDecisionBanner(null)}
              className="btn-ghost !py-2 !px-4 !text-xs self-end sm:self-center shrink-0"
            >
              Fermer
            </button>
          </div>
        )}

        {/* 3 CARTES COMPTEURS PAR STATUT (HARMONISÉES GRIS, GRAPHITE & OR) */}
        <div className="grid sm:grid-cols-3 gap-4">
          <button
            onClick={() => {
              setTab('dossiers');
              setFilter('en_attente_examen');
            }}
            className={`rounded-3xl p-5 text-left border transition bg-white ${
              tab === 'dossiers' && filter === 'en_attente_examen'
                ? 'border-[#B5945B] shadow-md'
                : 'border-[#E0E0DB] hover:border-[#B5945B]/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#66686D]">En attente</span>
              <span className="w-10 h-10 rounded-xl bg-[#EAEAE6] border border-[#DCDCD6] flex items-center justify-center">
                <Clock className="w-5 h-5 text-[#B5945B]" />
              </span>
            </div>
            <div className="text-3xl font-extrabold text-[#1E1F21] mt-3">{counts.en_attente_examen}</div>
            <div className="text-xs text-[#66686D] mt-1">Dossiers à compléter / vérifier</div>
          </button>

          <button
            onClick={() => {
              setTab('dossiers');
              setFilter('verifie');
            }}
            className={`rounded-3xl p-5 text-left border transition bg-white ${
              tab === 'dossiers' && filter === 'verifie'
                ? 'border-[#232426] shadow-md'
                : 'border-[#E0E0DB] hover:border-[#232426]/50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#1E1F21]">Validés & Actifs</span>
              <span className="w-10 h-10 rounded-xl bg-[#232426] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-[#D8C194]" />
              </span>
            </div>
            <div className="text-3xl font-extrabold text-[#1E1F21] mt-3">{counts.verifie}</div>
            <div className="text-xs text-[#9B7D48] font-medium mt-1">Validation automatique & manuelle</div>
          </button>

          <button
            onClick={() => {
              setTab('dossiers');
              setFilter('refuse');
            }}
            className={`rounded-3xl p-5 text-left border transition bg-white ${
              tab === 'dossiers' && filter === 'refuse'
                ? 'border-[#9E3B3B] shadow-md'
                : 'border-[#E0E0DB] hover:border-[#9E3B3B]/50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#9E3B3B]">Refusés / Suspendus</span>
              <span className="w-10 h-10 rounded-xl bg-[#9E3B3B]/10 flex items-center justify-center">
                <ShieldX className="w-5 h-5 text-[#9E3B3B]" />
              </span>
            </div>
            <div className="text-3xl font-extrabold text-[#9E3B3B] mt-3">{counts.refuse}</div>
            <div className="text-xs text-[#66686D] mt-1">Retirés du catalogue public</div>
          </button>
        </div>

        {/* ═════════ ONGLET 1 : COMPTES & DOSSIERS PRESTATAIRES ═════════ */}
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
                  <button
                    key={f.id}
                    onClick={() => setFilter(f.id)}
                    className={`chip shrink-0 ${filter === f.id ? 'chip-active' : ''}`}
                  >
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
                  Les nouvelles inscriptions réalisées sur le site ou sur téléphone apparaîtront ici en direct.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredApplications.map((a) => {
                  const isVerified = a.status === 'verifie';
                  const isRefused = a.status === 'refuse';
                  const isPending = a.status === 'en_attente_examen';

                  return (
                    <div
                      key={a.id}
                      className={`rounded-3xl bg-white border p-5 sm:p-6 transition ${
                        isVerified
                          ? 'border-[#E0E0DB]'
                          : isRefused
                          ? 'border-[#9E3B3B]/35'
                          : 'border-[#B5945B]'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                        <div className="flex items-start gap-4 min-w-0">
                          {a.portrait ? (
                            <img
                              src={a.portrait}
                              className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-[#E0E0DB]"
                              alt=""
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-2xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-2xl font-bold shrink-0">
                              {(a.businessName || 'S')[0]}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {isPending && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#EAEAE6] text-[#1E1F21] border border-[#DCDCD6]">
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
                                {CAT[a.category] || a.category} · {a.id.toUpperCase()}
                              </span>
                            </div>

                            <h3 className="text-xl sm:text-2xl font-extrabold text-[#1E1F21] mt-2">
                              {a.businessName}
                            </h3>
                            <p className="text-sm sm:text-base text-[#66686D] mt-0.5">
                              Responsable : <strong className="text-[#1E1F21]">{a.firstName} {a.lastName}</strong> ·{' '}
                              {a.district ? `${a.district}, ` : ''}
                              {a.city || 'Lomé'}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5 text-sm text-[#3A3C40]">
                              <span className="inline-flex items-center gap-1.5 font-medium">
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

                            {(isVerified || isRefused) && a.adminNote && (
                              <div className="mt-3.5 p-3.5 rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] text-xs sm:text-sm text-[#3A3C40]">
                                <span className="font-bold text-[#1E1F21]">Note : </span>« {a.adminNote} »
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          {isPending && (
                            <button
                              onClick={() => {
                                setOpenId(a.id);
                                setChecks({});
                                setNote('');
                              }}
                              className="btn-saffron !py-2.5 !px-4 !text-sm"
                            >
                              Examiner <ArrowRight className="w-4 h-4" />
                            </button>
                          )}

                          {isVerified && (
                            <>
                              <button
                                onClick={() => {
                                  setOpenId(a.id);
                                  setNote(a.adminNote || '');
                                }}
                                className="btn-ghost !py-2.5 !px-4 !text-sm"
                              >
                                Gérer le dossier
                              </button>
                              <a href="/" target="_blank" rel="noreferrer" className="btn-ink !py-2.5 !px-4 !text-sm">
                                Voir sur le site <ExternalLink className="w-4 h-4 text-[#D8C194]" />
                              </a>
                            </>
                          )}

                          {isRefused && (
                            <button
                              onClick={() => handleDecision('verifie', a)}
                              className="btn-ink !py-2.5 !px-4 !text-sm"
                            >
                              <Check className="w-4 h-4 text-[#D8C194]" /> Réactiver
                            </button>
                          )}

                          {canDelete && (
                            <button
                              onClick={() =>
                                setDeleteTarget({ artisanId: `artisan-${a.id}`, name: a.businessName })
                              }
                              aria-label={`Supprimer ${a.businessName}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#9E3B3B]/50 bg-white px-4 py-2.5 text-sm font-semibold text-[#9E3B3B] hover:bg-[#9E3B3B] hover:text-white transition"
                            >
                              <Trash2 className="w-4 h-4" /> Supprimer
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═════════ ONGLET 2 : MAISONS & STUDIOS PUBLIÉS ═════════ */}
        {tab === 'maisons' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm sm:text-base text-[#66686D]">
                Toutes les Maisons actives sur le site et Firestore. Suspendre ou réactiver en 1 clic.
              </p>
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#66686D]" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrer une Maison…"
                  className="field !rounded-full !py-2.5 !pl-10"
                />
              </div>
            </div>

            <div className="space-y-3">
              {filteredArtisans.map((a) => (
                <div
                  key={a.id}
                  className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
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
                          {a.suspended ? 'Suspendue' : 'Active sur SIKA'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#66686D] mt-1">
                        <span>{CAT[a.category]}</span>
                        <span>· {a.address}</span>
                        <span className="inline-flex items-center gap-1 text-[#1E1F21] font-semibold">
                          <Star className="w-3.5 h-3.5 fill-[#B5945B] text-[#B5945B]" /> {a.rating.toFixed(1)}
                        </span>
                        <span>· {a.instagramFeed.length} photo(s)</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => handleToggleSuspend(a.id, a.name)}
                      className={a.suspended ? 'btn-ink !py-2.5 !px-4 !text-sm' : 'btn-ghost !py-2.5 !px-4 !text-sm'}
                    >
                      {a.suspended ? 'Réactiver sur le site' : 'Suspendre'}
                    </button>
                    {canDelete && (
                      <button
                        onClick={() => setDeleteTarget({ artisanId: a.id, name: a.name.split('—')[0].trim() })}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#9E3B3B]/50 bg-white px-4 py-2.5 text-sm font-semibold text-[#9E3B3B] hover:bg-[#9E3B3B] hover:text-white transition"
                      >
                        <Trash2 className="w-4 h-4" /> Supprimer
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═════════ ONGLET 3 : CLIENTS & RÉSERVATIONS (FIRESTORE LIVE) ═════════ */}
        {tab === 'clients' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="eyebrow text-[#B5945B]">Comptes Clients</span>
                  <h2 className="text-xl font-bold text-[#1E1F21] mt-0.5">
                    Membres inscrits ({clientAccounts.length})
                  </h2>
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
                  <h2 className="text-xl font-bold text-[#1E1F21] mt-0.5">
                    Réservations ({bookings.length})
                  </h2>
                </div>
                <Calendar className="w-5 h-5 text-[#B5945B]" />
              </div>

              {bookings.length === 0 ? (
                <p className="text-sm text-[#66686D] py-6 text-center bg-[#F4F4F2] rounded-2xl border border-[#E0E0DB]">
                  Les nouvelles réservations confirmées sur le site apparaîtront ici en direct.
                </p>
              ) : (
                <ul className="divide-y divide-[#ECECE7]">
                  {bookings.map((b) => (
                    <li key={b.id} className="py-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#1E1F21]">{b.serviceName}</span>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#232426] text-[#D8C194]">
                          {b.id}
                        </span>
                      </div>
                      <div className="text-xs text-[#66686D]">
                        Client : <strong className="text-[#1E1F21]">{b.clientName}</strong> · {b.deliveryDate}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* ═════════ ONGLET 4 : JOURNAL D'AUDIT ═════════ */}
        {tab === 'audit' && (
          <div className="card overflow-hidden">
            <div className="p-6 border-b border-[#E0E0DB] flex items-center justify-between">
              <div>
                <h2 className="font-bold text-xl text-[#1E1F21]">Historique des validations & décisions</h2>
                <p className="text-sm text-[#66686D] mt-0.5">
                  Traçabilité complète des validations automatiques, manuelles et suspensions.
                </p>
              </div>
              <FileCheck2 className="w-6 h-6 text-[#B5945B]" />
            </div>
            {auditLogs.length === 0 ? (
              <p className="p-12 text-center text-sm text-[#66686D]">
                Aucune décision enregistrée pour le moment.
              </p>
            ) : (
              <ul className="divide-y divide-[#ECECE7]">
                {auditLogs.map((l) => (
                  <li key={l.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-full ${
                            l.action === 'VALIDATION_DOSSIER'
                              ? 'bg-[#232426] text-[#D8C194]'
                              : l.action === 'REFUS_DOSSIER' || l.action === 'SUPPRESSION_MAISON'
                              ? 'bg-[#9E3B3B]/10 text-[#9E3B3B]'
                              : 'bg-[#EAEAE6] text-[#1E1F21]'
                          }`}
                        >
                          {l.action}
                        </span>
                        <span className="font-bold text-base text-[#1E1F21]">{l.targetName}</span>
                      </div>
                      <p className="text-sm text-[#66686D] mt-1">Note : « {l.note} »</p>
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

        {/* ═════════ ONGLET 5 : INFRASTRUCTURE FIREBASE, VERCEL & CONTACTS ═════════ */}
        {tab === 'acces' && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card p-6 sm:p-7 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#232426] text-[#D8C194] flex items-center justify-center">
                <Bookmark className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-[#1E1F21]">1. Accès Console & Mobile</h2>
              <p className="text-sm text-[#66686D] leading-relaxed">
                Adresse directe de votre espace de gestion, accessible sur ordinateur et téléphone :
              </p>
              <div className="p-3.5 rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] font-mono text-xs sm:text-sm font-bold text-[#1E1F21] select-all break-all">
                {window.location.origin}/console.html
              </div>
              <ul className="space-y-2.5 text-sm text-[#3A3C40]">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#B5945B] shrink-0 mt-0.5" />
                  <span>
                    <strong>Session Permanente active :</strong> accès direct sur cet appareil.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Smartphone className="w-4 h-4 text-[#B5945B] shrink-0 mt-0.5" />
                  <span>
                    <strong>Contacts SIKA :</strong> +228 93895722 · pointalex82@gmail.com
                  </span>
                </li>
              </ul>
            </div>

            <div className="card p-6 sm:p-7 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#EAEAE6] border border-[#DCDCD6] text-[#1E1F21] flex items-center justify-center">
                <Globe className="w-5 h-5 text-[#B5945B]" />
              </div>
              <h2 className="text-xl font-bold text-[#1E1F21]">2. Cloud Firebase & Vercel</h2>
              <p className="text-sm text-[#66686D] leading-relaxed">
                Architecture connectée en production :
              </p>
              <dl className="rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] divide-y divide-[#E0E0DB] text-xs sm:text-sm">
                <div className="flex justify-between gap-3 px-4 py-3">
                  <dt className="text-[#66686D]">Projet Firebase</dt>
                  <dd className="font-bold text-[#1E1F21]">sika-15164</dd>
                </div>
                <div className="flex justify-between gap-3 px-4 py-3">
                  <dt className="text-[#66686D]">Base temps réel</dt>
                  <dd className="font-bold text-[#9B7D48]">Cloud Firestore</dd>
                </div>
                <div className="flex justify-between gap-3 px-4 py-3">
                  <dt className="text-[#66686D]">Authentification</dt>
                  <dd className="font-bold text-[#1E1F21]">Google + E-mail ouvert</dd>
                </div>
                <div className="flex justify-between gap-3 px-4 py-3">
                  <dt className="text-[#66686D]">Hébergement public</dt>
                  <dd className="font-bold text-[#1E1F21] truncate">sika-alex-f936.vercel.app</dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </main>

      {/* ═══════════════════════════════════════════════════════════════════════════
         MODALE D'INSPECTION & DÉCISION D'UN DOSSIER PRESTATAIRE
         ═══════════════════════════════════════════════════════════════════════════ */}
      {current && (
        <div className="fixed inset-0 z-50 bg-[#1E1F21]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="relative w-full max-w-4xl max-h-[94vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white border border-[#E0E0DB] p-5 sm:p-8 shadow-2xl">
            <button
              onClick={() => setOpenId(null)}
              aria-label="Fermer"
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#F4F4F2] border border-[#E0E0DB] flex items-center justify-center hover:bg-[#232426] hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-4 pr-12 pb-5 border-b border-[#E0E0DB]">
              {current.portrait ? (
                <img src={current.portrait} className="w-16 h-16 rounded-2xl object-cover border border-[#E0E0DB]" alt="" />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-2xl font-bold shrink-0">
                  {(current.businessName || 'S')[0]}
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      current.status === 'verifie'
                        ? 'bg-[#232426] text-[#D8C194]'
                        : current.status === 'refuse'
                        ? 'bg-[#9E3B3B] text-white'
                        : 'bg-[#EAEAE6] text-[#1E1F21] border border-[#DCDCD6]'
                    }`}
                  >
                    {current.status === 'verifie'
                      ? '✓ Validée & Active'
                      : current.status === 'refuse'
                      ? '✕ Refusée'
                      : 'À vérifier'}
                  </span>
                  <span className="text-xs font-semibold text-[#66686D]">{current.id.toUpperCase()}</span>
                </div>
                <h2 className="text-2xl font-extrabold text-[#1E1F21] mt-1">{current.businessName}</h2>
                <p className="text-sm text-[#66686D]">
                  {current.firstName} {current.lastName} · <strong className="text-[#1E1F21]">{current.email}</strong>
                  {current.phone ? ` · ${current.phone}` : ''}
                </p>
              </div>
            </div>

            <div className="mt-6 grid lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#B5945B]">Photo & Localisation</h3>
                {current.portrait ? (
                  <button
                    onClick={() => setZoom(current.portrait!)}
                    className="group relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#F4F4F2] border border-[#E0E0DB] text-left"
                  >
                    <img src={current.portrait} className="w-full h-full object-cover group-hover:scale-105 transition" alt="Portrait" />
                  </button>
                ) : (
                  <div className="p-6 rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] text-sm text-[#66686D]">
                    Aucune photo ajoutée pour cette Maison.
                  </div>
                )}

                <div className="rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] p-4 space-y-1">
                  <div className="font-bold text-sm text-[#1E1F21]">Adresse à Lomé</div>
                  <div className="text-sm text-[#66686D]">
                    {[current.address, current.district, current.city].filter(Boolean).join(', ') || 'Lomé'}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#B5945B]">Fiche complète</h3>
                <dl className="rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] divide-y divide-[#E0E0DB] text-sm">
                  {[
                    ['Identifiant E-mail', current.email],
                    ['Téléphone', current.phone || '—'],
                    ['Nom / Maison', current.businessName],
                    ['Catégorie', CAT[current.category] || current.category],
                    ['Spécialités', current.specialties?.length ? current.specialties.join(' · ') : '—'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-[#66686D] font-medium">{k}</dt>
                      <dd className="font-bold text-[#1E1F21] text-right">{v}</dd>
                    </div>
                  ))}
                </dl>

                {canVerify && (
                  <div className="rounded-2xl bg-[#F4F4F2] border border-[#DCDCD6] p-5 space-y-4">
                    {current.status === 'en_attente_examen' && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-bold uppercase tracking-wider text-[#1E1F21]">
                            Contrôle rapide
                          </div>
                          <button
                            type="button"
                            onClick={checkAllConformity}
                            className="text-xs font-semibold underline text-[#9B7D48]"
                          >
                            Tout cocher
                          </button>
                        </div>

                        {CHECKLIST.map((c) => (
                          <label
                            key={c}
                            className="flex items-center gap-3 p-3 rounded-xl bg-white border border-[#E0E0DB] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              className="w-4 h-4 accent-[#232426] rounded shrink-0"
                              checked={!!checks[c]}
                              onChange={(e) => setChecks((p) => ({ ...p, [c]: e.target.checked }))}
                            />
                            <span className="text-sm font-medium text-[#1E1F21]">{c}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    <div>
                      <label className="field-label">Note / Message administrateur</label>
                      <textarea
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Message affiché au prestataire dans son espace…"
                        className="field"
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <button
                        onClick={() => handleDecision('refuse')}
                        className="btn border border-[#9E3B3B] text-[#9E3B3B] bg-white hover:bg-[#9E3B3B]/10"
                      >
                        Refuser / Désactiver
                      </button>
                      <button
                        disabled={current.status === 'en_attente_examen' && !allChecked}
                        onClick={() => handleDecision('verifie')}
                        className="btn-saffron disabled:opacity-40"
                      >
                        <ShieldCheck className="w-4 h-4" /> Valider & Publier
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────── CONFIRMATION DE SUPPRESSION DÉFINITIVE ───────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[80] bg-[#1E1F21]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-white border border-[#E0E0DB] p-6 sm:p-8 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#9E3B3B]/10 text-[#9E3B3B] flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-[#1E1F21]">
              Supprimer « {deleteTarget.name} » ?
            </h3>
            <p className="mt-2 text-sm text-[#66686D] leading-relaxed">
              La fiche publique, le dossier prestataire et le compte de connexion de cette Maison seront
              <strong className="text-[#1E1F21]"> effacés définitivement</strong> du site, de l’application et de la base
              Firebase. Cette action est irréversible.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="btn-ghost !py-3 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={() => void confirmDelete()}
                disabled={deleting}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#9E3B3B] hover:bg-[#853131] text-white font-semibold px-5 py-3 transition disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" /> {deleting ? 'Suppression…' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {zoom && (
        <div className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-6" onClick={() => setZoom(null)}>
          <img src={zoom} className="max-w-full max-h-full rounded-2xl" alt="Aperçu photo" />
        </div>
      )}
    </div>
  );
}
