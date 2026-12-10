import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  ShieldX,
  Smartphone,
  Store,
  UserCheck,
  X,
} from 'lucide-react';
import { ProviderApplication, VerificationStatus } from '../types';
import {
  AuditLogEntry,
  getAllArtisansForAdmin,
  getApplications,
  getAuditLogs,
  onBackendSync,
  recordDecision,
  toggleSuspendArtisan,
} from '../services/backendService';
import { subscribeFirestoreApplications, subscribeFirestoreArtisans } from '../services/firestoreService';

type AdminRole = 'super_admin' | 'verificateur' | 'moderateur';

interface AdminSession {
  email: string;
  name: string;
  role: AdminRole;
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
  verificateur: 'Inspecteur KYC & Conformité',
  moderateur: 'Modérateur Qualité',
};

const CAT: Record<string, string> = {
  couture: 'Maison de Couture',
  coiffure: 'Studio Capillaire',
  maquillage: 'Studio Beauté & Make-up',
  barbier: 'Barber Club',
};

const CHECKLIST = [
  'Photo de profil conforme et compte actif',
];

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
      email: 'direction@sika-lome.com',
      name: 'Direction SIKA',
      role: 'super_admin',
    };
  });

  // Auth form state (E-mail uniquement, sans mot de passe)
  const [email, setEmail] = useState('direction@sika-lome.com');
  const [rememberPermanent, setRememberPermanent] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Console navigation & filters
  const [tab, setTab] = useState<'dossiers' | 'maisons' | 'audit' | 'acces'>('dossiers');
  const [filter, setFilter] = useState<VerificationStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [applications, setApplications] = useState<ProviderApplication[]>(() => getApplications());
  const [artisans, setArtisans] = useState(() => getAllArtisansForAdmin());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => getAuditLogs());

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
  };

  useEffect(() => {
    const unsubLocal = onBackendSync(refresh);
    const unsubApps = subscribeFirestoreApplications((remoteApps) => {
      if (!remoteApps.length) return;
      try {
        const local = getApplications();
        const map = new Map<string, ProviderApplication>();
        local.forEach((a) => map.set(a.id, a));
        remoteApps.forEach((a) => map.set(a.id, a));
        const merged = Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        localStorage.setItem('sika_applications', JSON.stringify(merged));
        setApplications(merged);
      } catch {
        // ignore
      }
    });
    const unsubArtisans = subscribeFirestoreArtisans((remoteArtisans) => {
      if (!remoteArtisans.length) return;
      try {
        const raw = localStorage.getItem('sika_approved_artisans');
        const local = raw ? JSON.parse(raw) : [];
        const map = new Map<string, any>();
        local.forEach((a: any) => map.set(a.id, a));
        remoteArtisans.forEach((a) => map.set(a.id, a));
        localStorage.setItem('sika_approved_artisans', JSON.stringify(Array.from(map.values())));
        setArtisans(getAllArtisansForAdmin());
      } catch {
        // ignore
      }
    });
    return () => {
      unsubLocal();
      unsubApps();
      unsubArtisans();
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

  const handleLogout = () => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem('sika_console_session');
    setSession(null);
  };

  const counts = {
    en_attente_examen: applications.filter((a) => a.status === 'en_attente_examen').length,
    verifie: applications.filter((a) => a.status === 'verifie').length,
    refuse: applications.filter((a) => a.status === 'refuse').length,
  };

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
        ? 'Votre dossier et votre atelier sont conformes à la charte SIKA. Votre compte Maison Vérifiée est désormais actif sur le site.'
        : 'Pièces justificatives incomplètes ou non conformes aux critères de vérification SIKA.');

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

  /* ═══════════════════════════════════════════════════════════════════════════
     1. PORTAIL DE CONNEXION GESTIONNAIRE (E-MAIL & MOT DE PASSE UNIQUEMENT)
     ═══════════════════════════════════════════════════════════════════════════ */
  if (!session) {
    return (
      <div className="min-h-screen bg-[#F6F4EF] text-ink flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl rounded-[28px] bg-white border border-line shadow-2xl overflow-hidden grid lg:grid-cols-[0.95fr_1.15fr]">
          {/* Colonne gauche : Identité du Back-Office */}
          <div className="bg-ink text-white p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-saffron text-ink flex items-center justify-center font-editorial italic text-2xl font-bold">
                    S
                  </span>
                  <div>
                    <div className="font-extrabold text-base tracking-tight">SIKA · CONSOLE</div>
                    <div className="text-xs text-white/55">Portail Gestionnaire Indépendant</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-saffron bg-saffron/15 px-3 py-1 rounded-full">
                  <Lock className="w-3.5 h-3.5" /> Accès Privé
                </span>
              </div>

              <h1 className="mt-10 text-3xl sm:text-4xl font-extrabold leading-[1.12]">
                Administration & Validation des <span className="font-editorial italic font-normal text-saffron">Maisons.</span>
              </h1>
              <p className="mt-4 text-base text-white/75 leading-relaxed">
                Examinez les dossiers d’inscription, validez ou refusez les comptes prestataires et activez immédiatement leur visibilité sur la plateforme SIKA.
              </p>
            </div>

            <div className="mt-10 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-white/50">
              <span>Synchronisation en temps réel</span>
              <a href="/" className="text-white underline hover:text-saffron">
                Voir le site public SIKA →
              </a>
            </div>
          </div>

          {/* Colonne droite : Connexion rapide par E-mail (sans mot de passe) */}
          <div className="p-8 sm:p-10 flex flex-col justify-center">
            <span className="eyebrow">Accès Ouvert Gestionnaire</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">Se connecter au Backend</h2>
            <p className="text-base text-muted mt-1">
              Saisissez simplement votre adresse e-mail (aucun mot de passe requis).
            </p>

            <form onSubmit={handleLogin} className="mt-7 space-y-5">
              <div>
                <label className="field-label">Adresse e-mail</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="direction@sika-lome.com"
                  className="field"
                  autoComplete="email"
                />
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-xl bg-paper border border-line cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberPermanent}
                  onChange={(e) => setRememberPermanent(e.target.checked)}
                  className="w-5 h-5 accent-ink rounded"
                />
                <span className="text-sm font-medium text-ink">
                  Rester connecté en permanence sur cet appareil
                </span>
              </label>

              {authError && (
                <div className="p-4 rounded-xl bg-danger/10 border border-danger/25 text-sm font-medium text-danger">
                  {authError}
                </div>
              )}

              <button type="submit" className="btn-ink w-full !py-4 !text-base">
                <KeyRound className="w-5 h-5" /> Se connecter
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     2. ESPACE DE GESTION PRINCIPAL
     ═══════════════════════════════════════════════════════════════════════════ */
  return (
    <div className="min-h-screen bg-[#F6F4EF] text-ink flex flex-col lg:flex-row">
      {/* Toast feedback */}
      {feedback && (
        <div className="fixed bottom-6 right-6 z-50 bg-ink text-white px-5 py-3.5 rounded-2xl shadow-xl border border-white/15 flex items-center gap-2.5 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 text-saffron shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* ───────── SIDEBAR DE NAVIGATION (GAUCHE) ───────── */}
      <aside className="lg:w-72 bg-[#121210] text-white flex flex-col justify-between p-5 sm:p-6 shrink-0">
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-saffron text-ink flex items-center justify-center font-editorial italic text-2xl font-bold">
                S
              </span>
              <div>
                <div className="font-extrabold text-base tracking-tight">SIKA CONSOLE</div>
                <div className="text-xs text-saffron flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#5CE6A0] inline-block" /> Synchronisé au site
                </div>
              </div>
            </div>
          </div>

          <nav className="mt-6 space-y-2">
            <button
              onClick={() => setTab('dossiers')}
              className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-left text-base font-bold transition ${
                tab === 'dossiers' ? 'bg-saffron text-ink' : 'text-white/80 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-3">
                <UserCheck className="w-5 h-5" />
                <span>Comptes & Dossiers</span>
              </span>
              <span
                className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                  tab === 'dossiers' ? 'bg-ink text-saffron' : 'bg-white/15 text-white'
                }`}
              >
                {applications.length}
              </span>
            </button>

            <button
              onClick={() => setTab('maisons')}
              className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-left text-base font-bold transition ${
                tab === 'maisons' ? 'bg-saffron text-ink' : 'text-white/80 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-3">
                <Store className="w-5 h-5" />
                <span>Maisons Actives</span>
              </span>
              <span
                className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                  tab === 'maisons' ? 'bg-ink text-saffron' : 'bg-white/15 text-white'
                }`}
              >
                {artisans.length}
              </span>
            </button>

            <button
              onClick={() => setTab('audit')}
              className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-left text-base font-bold transition ${
                tab === 'audit' ? 'bg-saffron text-ink' : 'text-white/80 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-3">
                <FileCheck2 className="w-5 h-5" />
                <span>Journal d’Audit</span>
              </span>
              <span
                className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                  tab === 'audit' ? 'bg-ink text-saffron' : 'bg-white/15 text-white'
                }`}
              >
                {auditLogs.length}
              </span>
            </button>

            <button
              onClick={() => setTab('acces')}
              className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-left text-base font-bold transition ${
                tab === 'acces' ? 'bg-saffron text-ink' : 'text-white/80 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-3">
                <Bookmark className="w-5 h-5" />
                <span>Accès Permanent</span>
              </span>
            </button>
          </nav>
        </div>

        <div className="mt-8 pt-5 border-t border-white/10 space-y-4">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold transition"
          >
            <span>Voir le site public SIKA</span>
            <ExternalLink className="w-4 h-4 text-saffron" />
          </a>

          <div className="rounded-2xl bg-white/[0.06] p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-saffron">{ROLE_LABELS[session.role]}</div>
            <div className="text-sm font-semibold text-white truncate mt-0.5">{session.email}</div>
            <button
              onClick={handleLogout}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white/70 hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5" /> Se déconnecter
            </button>
          </div>
        </div>
      </aside>

      {/* ───────── ZONE DE TRAVAIL PRINCIPALE (DROITE) ───────── */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="eyebrow">Back-Office SIKA · Lomé</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold mt-1">
              {tab === 'dossiers' && 'Gestion des Comptes Prestataires'}
              {tab === 'maisons' && 'Maisons & Studios Publiés sur le Site'}
              {tab === 'audit' && 'Journal d’Audit & Notifications'}
              {tab === 'acces' && 'Votre Accès Permanent au Backend'}
            </h1>
          </div>
        </div>

        {/* BANNIÈRE DE NOTIFICATION CLAIRE QUAND UN COMPTE EST VALIDÉ OU REFUSÉ */}
        {decisionBanner && (
          <div
            className={`mb-7 rounded-2xl p-6 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md ${
              decisionBanner.status === 'verifie'
                ? 'bg-[#E6F4EC] border-trust text-ink'
                : 'bg-[#FFF5F5] border-danger text-ink'
            }`}
          >
            <div className="flex items-start gap-4">
              <span
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  decisionBanner.status === 'verifie' ? 'bg-trust text-white' : 'bg-danger text-white'
                }`}
              >
                {decisionBanner.status === 'verifie' ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : (
                  <ShieldX className="w-6 h-6" />
                )}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      decisionBanner.status === 'verifie' ? 'bg-trust text-white' : 'bg-danger text-white'
                    }`}
                  >
                    {decisionBanner.status === 'verifie'
                      ? '✓ Compte Validé & Activé sur le site'
                      : '✕ Compte Refusé & Non activé'}
                  </span>
                  <span className="text-xs font-semibold text-muted">à {decisionBanner.timestamp}</span>
                </div>
                <h3 className="text-xl font-extrabold mt-1.5">{decisionBanner.businessName}</h3>
                <p className="text-sm sm:text-base text-ink-2 mt-1 leading-relaxed">
                  {decisionBanner.status === 'verifie' ? (
                    <>
                      La Maison est <strong>immédiatement publiée sur le site SIKA</strong>. Le prestataire peut se connecter avec son e-mail (
                      <strong className="underline">{decisionBanner.email}</strong>) et son mot de passe d’inscription, et voit le message de validation :{' '}
                      <em>« {decisionBanner.note} »</em>
                    </>
                  ) : (
                    <>
                      Le compte n’a pas été activé. Lorsque le prestataire se connecte avec son e-mail (
                      <strong className="underline">{decisionBanner.email}</strong>), il voit la notification de rejet :{' '}
                      <em>« {decisionBanner.note} »</em>
                    </>
                  )}
                </p>
              </div>
            </div>

            <button
              onClick={() => setDecisionBanner(null)}
              className="self-end sm:self-center px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-xs font-bold border border-line shrink-0"
            >
              Fermer
            </button>
          </div>
        )}

        {/* 3 CARTES COMPTEURS PAR STATUT (EN ATTENTE / VALIDÉS / REFUSÉS) */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <button
            onClick={() => {
              setTab('dossiers');
              setFilter('en_attente_examen');
            }}
            className={`rounded-2xl p-5 text-left border-2 transition bg-white ${
              tab === 'dossiers' && filter === 'en_attente_examen' ? 'border-ink shadow-md' : 'border-line hover:border-ink/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-muted">1. En attente d’examen</span>
              <span className="w-10 h-10 rounded-xl bg-saffron flex items-center justify-center">
                <Clock className="w-5 h-5 text-ink" />
              </span>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold mt-3">{counts.en_attente_examen}</div>
            <div className="text-xs font-semibold text-ink-2 mt-1">Nouveaux dossiers à vérifier</div>
          </button>

          <button
            onClick={() => {
              setTab('dossiers');
              setFilter('verifie');
            }}
            className={`rounded-2xl p-5 text-left border-2 transition bg-white ${
              tab === 'dossiers' && filter === 'verifie' ? 'border-trust shadow-md' : 'border-line hover:border-trust/50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-trust">2. Comptes Validés & Actifs</span>
              <span className="w-10 h-10 rounded-xl bg-[#E6F4EC] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-trust" />
              </span>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold mt-3 text-trust">{counts.verifie}</div>
            <div className="text-xs font-semibold text-trust mt-1">Publiés sur le site & connexion active</div>
          </button>

          <button
            onClick={() => {
              setTab('dossiers');
              setFilter('refuse');
            }}
            className={`rounded-2xl p-5 text-left border-2 transition bg-white ${
              tab === 'dossiers' && filter === 'refuse' ? 'border-danger shadow-md' : 'border-line hover:border-danger/50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-danger">3. Comptes Refusés</span>
              <span className="w-10 h-10 rounded-xl bg-danger/10 flex items-center justify-center">
                <ShieldX className="w-5 h-5 text-danger" />
              </span>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold mt-3 text-danger">{counts.refuse}</div>
            <div className="text-xs font-semibold text-danger mt-1">Rejetés avec motif notifié</div>
          </button>
        </div>

        {/* ═════════ ONGLET 1 : COMPTES & DOSSIERS PRESTATAIRES ═════════ */}
        {tab === 'dossiers' && (
          <div>
            {/* Barre d'onglets de statut + recherche */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: `Tous les dossiers (${applications.length})` },
                    { id: 'en_attente_examen', label: `À vérifier (${counts.en_attente_examen})` },
                    { id: 'verifie', label: `✓ Comptes Validés (${counts.verifie})` },
                    { id: 'refuse', label: `✕ Comptes Refusés (${counts.refuse})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilter(f.id)}
                    className={`chip ${filter === f.id ? 'chip-active' : ''}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-80">
                <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nom, e-mail, quartier…"
                  className="field !rounded-full !py-2.5 !pl-11"
                />
              </div>
            </div>

            {/* Liste avec affichage très différencié selon Validé / Refusé / En attente */}
            {filteredApplications.length === 0 ? (
              <div className="card p-12 text-center">
                <BadgeCheck className="w-12 h-12 mx-auto text-muted mb-3" />
                <h3 className="text-xl font-extrabold">Aucun compte dans cette catégorie</h3>
                <p className="text-base text-muted mt-1">
                  Changez d’onglet ci-dessus pour voir les comptes en attente, validés ou refusés.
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
                      className={`rounded-2xl bg-white border-2 p-6 transition ${
                        isVerified
                          ? 'border-trust/40 bg-[#F9FDFB]'
                          : isRefused
                          ? 'border-danger/35 bg-[#FFF9F9]'
                          : 'border-saffron bg-white'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                        <div className="flex items-start gap-4">
                          {a.portrait ? (
                            <img
                              src={a.portrait}
                              className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-line"
                              alt=""
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-2xl bg-paper shrink-0" />
                          )}

                          <div>
                            {/* Badges de statut ultra-clairs */}
                            <div className="flex flex-wrap items-center gap-2">
                              {isPending && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-saffron text-ink">
                                  <Clock className="w-3.5 h-3.5" /> EN ATTENTE DE VÉRIFICATION
                                </span>
                              )}
                              {isVerified && (
                                <>
                                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-trust text-white">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> COMPTE VALIDÉ & ACTIF SUR LE SITE
                                  </span>
                                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#E6F4EC] text-trust">
                                    Connexion E-mail activée
                                  </span>
                                </>
                              )}
                              {isRefused && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-danger text-white">
                                  <ShieldX className="w-3.5 h-3.5" /> COMPTE REFUSÉ — NON PUBLIÉ
                                </span>
                              )}
                              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                                {CAT[a.category]} · Réf. {a.id.toUpperCase()}
                              </span>
                            </div>

                            <h3 className="text-2xl font-extrabold mt-2">{a.businessName}</h3>
                            <p className="text-base text-ink-2 mt-0.5">
                              Responsable : <strong className="font-semibold">{a.firstName} {a.lastName}</strong> · {a.district}, {a.city}
                            </p>

                            {/* Coordonnées & E-mail de connexion */}
                            <div className="flex flex-wrap items-center gap-4 mt-2.5 text-sm text-ink-2">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                                <Mail className="w-4 h-4 text-trust" /> Identifiant : {a.email}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Phone className="w-4 h-4 text-muted" /> {a.phone}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-4 h-4 text-muted" /> {a.address}
                              </span>
                            </div>

                            {/* Encadré du message de validation ou de refus envoyé au prestataire */}
                            {isVerified && (
                              <div className="mt-4 p-3.5 rounded-xl bg-[#E6F4EC] border border-trust/25 text-sm">
                                <div className="font-extrabold text-trust flex items-center gap-1.5">
                                  <Check className="w-4 h-4" /> Notification de validation envoyée au prestataire :
                                </div>
                                <p className="text-ink-2 mt-0.5">
                                  « {a.adminNote || 'Dossier validé. Votre compte Maison est actif sur SIKA.'} »
                                </p>
                                {a.reviewedAt && (
                                  <div className="text-xs text-muted mt-1">
                                    Validé le {new Date(a.reviewedAt).toLocaleString('fr-FR')} par {a.reviewedBy || session.email}
                                  </div>
                                )}
                              </div>
                            )}

                            {isRefused && (
                              <div className="mt-4 p-3.5 rounded-xl bg-danger/10 border border-danger/25 text-sm">
                                <div className="font-extrabold text-danger flex items-center gap-1.5">
                                  <ShieldX className="w-4 h-4" /> Motif de rejet notifié au prestataire :
                                </div>
                                <p className="text-ink mt-0.5">
                                  « {a.adminNote || 'Pièces justificatives non conformes.'} »
                                </p>
                                {a.reviewedAt && (
                                  <div className="text-xs text-muted mt-1">
                                    Refusé le {new Date(a.reviewedAt).toLocaleString('fr-FR')} par {a.reviewedBy || session.email}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Actions selon le statut */}
                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          {isPending && (
                            <button
                              onClick={() => {
                                setOpenId(a.id);
                                setChecks({});
                                setNote('');
                              }}
                              className="btn-ink"
                            >
                              Examiner & Décider <ArrowRight className="w-4 h-4" />
                            </button>
                          )}

                          {isVerified && (
                            <>
                              <button
                                onClick={() => {
                                  setOpenId(a.id);
                                  setNote(a.adminNote || '');
                                }}
                                className="btn-ghost"
                              >
                                Voir le dossier
                              </button>
                              <a href="/" target="_blank" rel="noreferrer" className="btn-ink">
                                Voir sur le site <ExternalLink className="w-4 h-4" />
                              </a>
                            </>
                          )}

                          {isRefused && (
                            <>
                              <button
                                onClick={() => {
                                  setOpenId(a.id);
                                  setNote(a.adminNote || '');
                                }}
                                className="btn-ghost"
                              >
                                Réexaminer le dossier
                              </button>
                              <button
                                onClick={() => handleDecision('verifie', a)}
                                className="btn bg-trust text-white hover:brightness-110"
                              >
                                <Check className="w-4 h-4" /> Valider & Activer
                              </button>
                            </>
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
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <p className="text-base text-muted">
                Toutes les Maisons ci-dessous sont validées. Vous pouvez suspendre ou réactiver leur visibilité en 1 clic.
              </p>
              <div className="relative w-full sm:w-80">
                <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrer une Maison…"
                  className="field !rounded-full !py-2.5 !pl-11"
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
                      <img src={a.avatar} alt="" className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-line" />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-ink text-saffron flex items-center justify-center font-editorial italic text-2xl font-bold shrink-0">
                        {a.name[0] || 'S'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <h3 className="font-extrabold text-lg truncate">{a.name}</h3>
                        <span
                          className={`text-xs font-bold px-3 py-0.5 rounded-full ${
                            a.suspended ? 'bg-danger/10 text-danger' : 'bg-[#E6F4EC] text-trust'
                          }`}
                        >
                          {a.suspended ? 'Suspendue' : 'Active sur le site'}
                        </span>
                      </div>
                      <p className="text-sm text-muted truncate mt-0.5">
                        {CAT[a.category]} · {a.address}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => handleToggleSuspend(a.id, a.name)}
                      className={a.suspended ? 'btn-ink' : 'btn-ghost'}
                    >
                      {a.suspended ? 'Réactiver sur le site' : 'Suspendre temporairement'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═════════ ONGLET 3 : JOURNAL D'AUDIT ═════════ */}
        {tab === 'audit' && (
          <div className="card overflow-hidden">
            <div className="p-6 border-b border-line flex items-center justify-between">
              <div>
                <h2 className="font-extrabold text-xl">Historique des validations & refus</h2>
                <p className="text-sm text-muted mt-0.5">
                  Chaque validation, refus ou suspension est horodaté avec le message envoyé au prestataire.
                </p>
              </div>
              <FileCheck2 className="w-6 h-6 text-trust" />
            </div>
            {auditLogs.length === 0 ? (
              <p className="p-12 text-center text-base text-muted">
                Aucune décision enregistrée dans cette session.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {auditLogs.map((l) => (
                  <li key={l.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-md ${
                            l.action === 'VALIDATION_DOSSIER'
                              ? 'bg-[#E6F4EC] text-trust'
                              : l.action === 'REFUS_DOSSIER'
                              ? 'bg-danger/10 text-danger'
                              : 'bg-paper border border-line'
                          }`}
                        >
                          {l.action}
                        </span>
                        <span className="font-extrabold text-base">{l.targetName}</span>
                      </div>
                      <p className="text-sm text-ink-2 mt-1">Message : « {l.note} »</p>
                    </div>
                    <div className="text-xs text-muted sm:text-right shrink-0">
                      <div className="font-semibold text-ink">{l.adminEmail}</div>
                      <div>{new Date(l.createdAt).toLocaleString('fr-FR')}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* ═════════ ONGLET 4 : GUIDE D'ACCÈS PERMANENT ═════════ */}
        {tab === 'acces' && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card p-7">
              <div className="w-11 h-11 rounded-2xl bg-saffron flex items-center justify-center mb-4">
                <Bookmark className="w-5 h-5 text-ink" />
              </div>
              <h2 className="text-xl font-extrabold">1. Accès direct sur votre ordinateur & téléphone</h2>
              <p className="text-base text-ink-2 mt-2 leading-relaxed">
                La console gestionnaire possède sa propre adresse dédiée, totalement invisible depuis le site des clients :
              </p>
              <div className="mt-4 p-4 rounded-xl bg-paper border border-line font-mono text-sm font-bold text-ink select-all">
                {window.location.origin}/console.html
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-ink-2">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-trust shrink-0 mt-1" />
                  <span>
                    <strong>Session Permanente active :</strong> Vous restez connecté automatiquement sur cet appareil sans ressaisir vos identifiants.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-trust shrink-0 mt-1" />
                  <span>
                    <strong>Sur iPhone / Android :</strong> Ouvrez cette page dans Safari ou Chrome puis appuyez sur <em>« Sur l’écran d’accueil »</em> pour avoir l’icône SIKA Console sur votre téléphone.
                  </span>
                </li>
              </ul>
            </div>

            <div className="card p-7">
              <div className="w-11 h-11 rounded-2xl bg-ink text-saffron flex items-center justify-center mb-4">
                <Globe className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold">2. Accès 24h/24 sur Internet (Déploiement Cloud)</h2>
              <p className="text-base text-ink-2 mt-2 leading-relaxed">
                Votre projet est prêt pour être hébergé 24h/24 sur <strong>Vercel</strong> ou <strong>Netlify</strong> avec la base <strong>Supabase</strong> :
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-ink-2">
                <li className="flex items-start gap-2">
                  <Smartphone className="w-4 h-4 text-ink shrink-0 mt-1" />
                  <span>
                    <strong>Site public :</strong> <code>https://sika-lome.com</code> (pour vos clients et prestataires)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Lock className="w-4 h-4 text-ink shrink-0 mt-1" />
                  <span>
                    <strong>Votre Console Privée :</strong> <code>https://sika-lome.com/console.html</code> (accessible partout dans le monde sur votre téléphone ou PC).
                  </span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </main>

      {/* ═══════════════════════════════════════════════════════════════════════════
         MODALE D'INSPECTION & DÉCISION D'UN DOSSIER KYC
         ═══════════════════════════════════════════════════════════════════════════ */}
      {current && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-[28px] bg-white border border-line p-6 sm:p-9 shadow-2xl">
            <button
              onClick={() => setOpenId(null)}
              className="absolute top-5 right-5 w-11 h-11 rounded-full bg-paper border border-line flex items-center justify-center hover:bg-ink hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>

            {/* En-tête du dossier */}
            <div className="flex items-center gap-4 pr-12 pb-6 border-b border-line">
              {current.portrait && (
                <img src={current.portrait} className="w-16 h-16 rounded-2xl object-cover border border-line" alt="" />
              )}
              <div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                      current.status === 'verifie'
                        ? 'bg-trust text-white'
                        : current.status === 'refuse'
                        ? 'bg-danger text-white'
                        : 'bg-saffron text-ink'
                    }`}
                  >
                    {current.status === 'verifie'
                      ? '✓ Compte Validé & Actif'
                      : current.status === 'refuse'
                      ? '✕ Compte Refusé'
                      : '⏳ À vérifier'}
                  </span>
                  <span className="text-sm font-semibold text-muted">Dossier {current.id.toUpperCase()}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">{current.businessName}</h2>
                <p className="text-base text-ink-2">
                  {current.firstName} {current.lastName} · E-mail : <strong>{current.email}</strong> · {current.phone}
                </p>
              </div>
            </div>

            <div className="mt-7 grid lg:grid-cols-2 gap-8">
              {/* Colonne gauche : Photo de profil & Localisation */}
              <div className="space-y-5">
                <h3 className="text-base font-extrabold">1. Photo du profil</h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ['Photo de profil', current.portrait],
                  ]
                    .filter(([, v]) => v)
                    .map(([l, v]) => (
                      <button
                        key={l}
                        onClick={() => setZoom(v!)}
                        className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-paper border border-line text-left"
                      >
                        <img src={v!} className="w-full h-full object-cover group-hover:scale-105 transition" alt={l!} />
                        <span className="absolute bottom-0 inset-x-0 bg-ink/85 text-white text-xs font-semibold px-3 py-1.5">
                          {l}
                        </span>
                      </button>
                    ))}
                  {!current.portrait && (
                    <div className="col-span-2 p-6 rounded-2xl bg-paper border border-line text-sm text-muted">
                      Aucune photo enregistrée pour ce compte.
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-paper border border-line p-5">
                  <div className="font-extrabold text-base">Localisation</div>
                  <div className="text-base text-ink-2 mt-1">
                    {[current.address, current.district, current.city].filter(Boolean).join(', ') || 'Lomé'}
                  </div>
                </div>
              </div>

              {/* Colonne droite : Informations & Décision */}
              <div className="space-y-5">
                <h3 className="text-base font-extrabold">2. Informations du compte</h3>
                <dl className="rounded-2xl bg-paper border border-line divide-y divide-line text-sm">
                  {[
                    ['Identifiant E-mail', current.email],
                    ['Code configuré', current.password ? 'Oui (Prêt pour connexion)' : 'Oui'],
                    ['Nom / Maison', current.businessName],
                    ['Catégorie', CAT[current.category] || current.category],
                    ['Spécialités', current.specialties?.length ? current.specialties.join(' · ') : '—'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-muted font-medium">{k}</dt>
                      <dd className="font-bold text-right">{v}</dd>
                    </div>
                  ))}
                </dl>

                {canVerify && (
                  <div className="rounded-2xl bg-paper border-2 border-ink p-5">
                    {current.status === 'en_attente_examen' && (
                      <>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <div className="text-sm font-extrabold uppercase tracking-wider text-ink flex items-center gap-2">
                            <UserCheck className="w-4 h-4 text-trust" /> 3. Points de contrôle
                          </div>
                          <button
                            type="button"
                            onClick={checkAllConformity}
                            className="text-xs font-bold underline hover:text-trust"
                          >
                            Tout cocher en 1 clic
                          </button>
                        </div>

                        <div className="space-y-2.5 mb-4">
                          {CHECKLIST.map((c) => (
                            <label
                              key={c}
                              className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-line cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                className="w-5 h-5 accent-ink rounded shrink-0"
                                checked={!!checks[c]}
                                onChange={(e) => setChecks((p) => ({ ...p, [c]: e.target.checked }))}
                              />
                              <span className="text-sm font-medium">{c}</span>
                            </label>
                          ))}
                        </div>
                      </>
                    )}

                    <div>
                      <label className="field-label">
                        Message transmis au prestataire (affiché à sa connexion)
                      </label>
                      <textarea
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Ex : Votre dossier est validé, bienvenue sur SIKA ! (Ou motif précis en cas de refus)…"
                        className="field"
                      />
                    </div>

                    <div className="mt-5 grid sm:grid-cols-2 gap-3">
                      <button
                        onClick={() => handleDecision('refuse')}
                        className="btn border-2 border-danger text-danger bg-white hover:bg-danger/10"
                      >
                        ✕ Refuser le compte
                      </button>
                      <button
                        disabled={current.status === 'en_attente_examen' && !allChecked}
                        onClick={() => handleDecision('verifie')}
                        className="btn bg-trust text-white hover:brightness-110 disabled:opacity-40"
                      >
                        <ShieldCheck className="w-5 h-5" /> Valider & Activer sur le site
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {zoom && (
        <div className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-6" onClick={() => setZoom(null)}>
          <img src={zoom} className="max-w-full max-h-full rounded-2xl" alt="Pièce justificative" />
        </div>
      )}
    </div>
  );
}
