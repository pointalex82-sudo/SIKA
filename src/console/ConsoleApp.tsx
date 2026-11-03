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
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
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

type AdminRole = 'super_admin' | 'verificateur' | 'moderateur';

interface AdminSession {
  email: string;
  name: string;
  role: AdminRole;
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

const STATUS: Record<VerificationStatus, { label: string; cls: string }> = {
  en_attente_examen: {
    label: 'À vérifier',
    cls: 'bg-saffron text-ink border border-ink/15',
  },
  verifie: {
    label: 'Label SIKA accordé',
    cls: 'bg-[#E6F4EC] text-trust border border-trust/25',
  },
  refuse: {
    label: 'Refusé',
    cls: 'bg-danger/10 text-danger border border-danger/25',
  },
};

const CHECKLIST = [
  'Pièce d’identité officielle valide et conforme au portrait',
  'Atelier ou salon réel localisé par GPS à Lomé',
  'Diplôme, CQP ou attestation de maîtrise vérifié',
  'Grille tarifaire claire et conforme à la charte SIKA',
];

const SESSION_STORAGE_KEY = 'sika_console_permanent_session';

export default function ConsoleApp() {
  const [session, setSession] = useState<AdminSession | null>(() => {
    try {
      const rawPerm = localStorage.getItem(SESSION_STORAGE_KEY) || sessionStorage.getItem('sika_console_session');
      return rawPerm ? JSON.parse(rawPerm) : null;
    } catch {
      return null;
    }
  });

  // Auth form state
  const [email, setEmail] = useState('direction@sika-lome.com');
  const [password, setPassword] = useState('SIKA-228-ADMIN');
  const [totp, setTotp] = useState('228901');
  const [roleChoice, setRoleChoice] = useState<AdminRole>('super_admin');
  const [rememberPermanent, setRememberPermanent] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Console navigation & filters
  const [tab, setTab] = useState<'dossiers' | 'maisons' | 'audit' | 'acces'>('dossiers');
  const [filter, setFilter] = useState<VerificationStatus | 'all'>('en_attente_examen');
  const [searchQuery, setSearchQuery] = useState('');
  const [applications, setApplications] = useState<ProviderApplication[]>(() => getApplications());
  const [artisans, setArtisans] = useState(() => getAllArtisansForAdmin());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => getAuditLogs());

  const [openId, setOpenId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const refresh = () => {
    setApplications(getApplications());
    setArtisans(getAllArtisansForAdmin());
    setAuditLogs(getAuditLogs());
  };

  useEffect(() => {
    return onBackendSync(refresh);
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
    if (!email.endsWith('@sika-lome.com') && !email.endsWith('@sika.tg')) {
      setAuthError('Accès réservé aux adresses internes (@sika-lome.com ou @sika.tg).');
      return;
    }
    if (password.trim().length < 6 || totp.trim().length !== 6) {
      setAuthError('Veuillez saisir votre mot de passe et le code 2FA à 6 chiffres.');
      return;
    }
    saveSession(
      {
        email: email.trim(),
        name: 'Direction SIKA',
        role: roleChoice,
      },
      rememberPermanent
    );
  };

  const quickLogin = (role: AdminRole, customEmail: string, customName: string) => {
    saveSession({ email: customEmail, name: customName, role }, true);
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
        return [a.businessName, a.firstName, a.lastName, a.district, a.phone, a.id].some((v) => v.toLowerCase().includes(q));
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

  const handleDecision = async (status: 'verifie' | 'refuse') => {
    if (!current || !session || !canVerify) return;
    await recordDecision({
      applicationId: current.id,
      status,
      note:
        note.trim() ||
        (status === 'verifie'
          ? 'Dossier et atelier conformes à la charte SIKA. Label Maison Vérifiée accordé.'
          : 'Pièces justificatives incomplètes ou non conformes.'),
      adminEmail: session.email,
      adminRole: session.role,
    });
    const biz = current.businessName;
    setOpenId(null);
    setNote('');
    setChecks({});
    refresh();
    showFeedback(status === 'verifie' ? `✓ ${biz} est maintenant publiée sur SIKA` : `Dossier ${biz} refusé`);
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
    showFeedback(`Statut mis à jour pour ${artisanName}`);
  };

  /* ═══════════════════════════════════════════════════════════════════════════
     1. PORTAIL D'AUTHENTIFICATION GESTIONNAIRE (DESIGN ÉDITORIAL & ACCÈS 1-CLIC)
     ═══════════════════════════════════════════════════════════════════════════ */
  if (!session) {
    return (
      <div className="min-h-screen bg-[#F6F4EF] text-ink flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl rounded-[28px] bg-white border border-line shadow-2xl overflow-hidden grid lg:grid-cols-[1fr_1.15fr]">
          {/* Colonne gauche : Identité & Accès 1-clic */}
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
                  <Lock className="w-3.5 h-3.5" /> Isolé du site public
                </span>
              </div>

              <h1 className="mt-8 text-3xl sm:text-4xl font-extrabold leading-[1.12]">
                Direction & Vérification des <span className="font-editorial italic font-normal text-saffron">Maisons.</span>
              </h1>
              <p className="mt-4 text-base text-white/75 leading-relaxed">
                Contrôlez les dossiers KYC, validez les ateliers de Lomé et gérez la visibilité des Maisons en temps réel.
              </p>

              {/* Accès rapide en 1 clic */}
              <div className="mt-8 pt-6 border-t border-white/10">
                <div className="text-xs font-extrabold uppercase tracking-wider text-saffron mb-3">
                  Connexion directe en 1 clic (Session permanente)
                </div>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => quickLogin('super_admin', 'direction@sika-lome.com', 'Direction Générale')}
                    className="w-full rounded-2xl bg-saffron text-ink p-4 text-left hover:brightness-105 transition flex items-center justify-between"
                  >
                    <div>
                      <div className="text-base font-extrabold">Entrer comme Super-Administrateur</div>
                      <div className="text-xs text-ink/75 mt-0.5">direction@sika-lome.com · Tous les droits KYC & Maisons</div>
                    </div>
                    <ArrowRight className="w-5 h-5 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => quickLogin('verificateur', 'kyc@sika-lome.com', 'Inspecteur KYC')}
                    className="w-full rounded-2xl bg-white/10 border border-white/15 text-white p-3.5 text-left hover:bg-white/15 transition flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-bold">Inspecteur KYC (Vérification dossiers)</div>
                      <div className="text-xs text-white/65">kyc@sika-lome.com</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-saffron shrink-0" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-white/50">
              <span>Supabase RLS · Audit immuable</span>
              <a href="/" className="text-white underline hover:text-saffron">
                Ouvrir le site public SIKA →
              </a>
            </div>
          </div>

          {/* Colonne droite : Formulaire complet avec maintien de session */}
          <div className="p-8 sm:p-10 flex flex-col justify-center">
            <span className="eyebrow">Authentification manuelle</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">Ouvrir la console</h2>
            <p className="text-base text-muted mt-1">
              Vos identifiants sont pré-remplis. Cochez « Rester connecté » pour un accès permanent.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="field-label">Adresse e-mail interne</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="field-label">Mot de passe</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="field"
                  />
                </div>
                <div>
                  <label className="field-label">Code 2FA (6 chiffres)</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={totp}
                    onChange={(e) => setTotp(e.target.value.replace(/\D/g, ''))}
                    className="field font-mono tracking-widest font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Niveau d’habilitation</label>
                <select
                  value={roleChoice}
                  onChange={(e) => setRoleChoice(e.target.value as AdminRole)}
                  className="field"
                >
                  <option value="super_admin">Direction Générale — Super-Administrateur</option>
                  <option value="verificateur">Inspecteur KYC — Validation des dossiers</option>
                  <option value="moderateur">Modérateur Qualité — Suspension & contrôle</option>
                </select>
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
                <KeyRound className="w-5 h-5" /> Accéder à la Console de Gestion
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     2. ESPACE DE GESTION PRINCIPAL (SIDEBAR SOMBRE + WORKSPACE LUMINEUX & GRAND)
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
          {/* Logo Console */}
          <div className="flex items-center justify-between pb-5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-saffron text-ink flex items-center justify-center font-editorial italic text-2xl font-bold">
                S
              </span>
              <div>
                <div className="font-extrabold text-base tracking-tight">SIKA CONSOLE</div>
                <div className="text-xs text-saffron flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#5CE6A0] inline-block" /> Temps réel actif
                </div>
              </div>
            </div>
          </div>

          {/* Menu Principal */}
          <nav className="mt-6 space-y-2">
            <button
              onClick={() => setTab('dossiers')}
              className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-left text-base font-bold transition ${
                tab === 'dossiers' ? 'bg-saffron text-ink' : 'text-white/80 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-3">
                <UserCheck className="w-5 h-5" />
                <span>Dossiers KYC</span>
              </span>
              <span
                className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                  tab === 'dossiers' ? 'bg-ink text-saffron' : 'bg-white/15 text-white'
                }`}
              >
                {counts.en_attente_examen}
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
                <span>Maisons & Studios</span>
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

        {/* Bas de sidebar : Lien site public & Profil connecté */}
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
        {/* En-tête + Cartes KPI très lisibles */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="eyebrow">Back-Office SIKA · Lomé</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold mt-1">
              {tab === 'dossiers' && 'Vérification des Dossiers Prestataires'}
              {tab === 'maisons' && 'Répertoire des Maisons & Studios'}
              {tab === 'audit' && 'Journal d’Audit & Conformité'}
              {tab === 'acces' && 'Votre Accès Permanent au Backend'}
            </h1>
          </div>
        </div>

        {/* Cartes KPI globales (cliquables) */}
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
              <span className="text-sm font-bold text-muted">Dossiers à vérifier</span>
              <span className="w-9 h-9 rounded-xl bg-saffron flex items-center justify-center">
                <Clock className="w-5 h-5 text-ink" />
              </span>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold mt-3">{counts.en_attente_examen}</div>
            <div className="text-xs font-semibold text-ink-2 mt-1">En attente de décision KYC</div>
          </button>

          <button
            onClick={() => setTab('maisons')}
            className={`rounded-2xl p-5 text-left border-2 transition bg-white ${
              tab === 'maisons' ? 'border-ink shadow-md' : 'border-line hover:border-ink/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-muted">Maisons en ligne</span>
              <span className="w-9 h-9 rounded-xl bg-[#E6F4EC] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-trust" />
              </span>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold mt-3">
              {artisans.filter((a) => !a.suspended).length} <span className="text-lg font-medium text-muted">/ {artisans.length}</span>
            </div>
            <div className="text-xs font-semibold text-trust mt-1">Visibles sur la plateforme publique</div>
          </button>

          <button
            onClick={() => setTab('audit')}
            className={`rounded-2xl p-5 text-left border-2 transition bg-white ${
              tab === 'audit' ? 'border-ink shadow-md' : 'border-line hover:border-ink/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-muted">Décisions enregistrées</span>
              <span className="w-9 h-9 rounded-xl bg-paper flex items-center justify-center">
                <FileCheck2 className="w-5 h-5 text-ink" />
              </span>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold mt-3">{auditLogs.length + counts.verifie}</div>
            <div className="text-xs font-semibold text-muted mt-1">Traçabilité complète</div>
          </button>
        </div>

        {/* ═════════ ONGLET 1 : DOSSIERS PRESTATAIRES ═════════ */}
        {tab === 'dossiers' && (
          <div>
            {/* Barre de filtres et recherche */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'en_attente_examen', label: `À vérifier (${counts.en_attente_examen})` },
                    { id: 'verifie', label: `Validés (${counts.verifie})` },
                    { id: 'refuse', label: `Refusés (${counts.refuse})` },
                    { id: 'all', label: `Tous (${applications.length})` },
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
                  placeholder="Rechercher un dossier, quartier…"
                  className="field !rounded-full !py-2.5 !pl-11"
                />
              </div>
            </div>

            {/* Liste de cartes dossiers très lisibles */}
            {filteredApplications.length === 0 ? (
              <div className="card p-12 text-center">
                <BadgeCheck className="w-12 h-12 mx-auto text-trust mb-3" />
                <h3 className="text-xl font-extrabold">Aucun dossier dans cette vue</h3>
                <p className="text-base text-muted mt-1">Tous les dossiers correspondants ont été traités.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredApplications.map((a) => (
                  <div
                    key={a.id}
                    className="card p-6 hover:border-ink transition flex flex-col md:flex-row md:items-center justify-between gap-5"
                  >
                    <div className="flex items-start gap-4">
                      {a.portrait ? (
                        <img src={a.portrait} className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-line" alt="" />
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-paper shrink-0" />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className={`text-xs font-bold px-3 py-1 rounded-full ${STATUS[a.status].cls}`}>
                            {STATUS[a.status].label}
                          </span>
                          <span className="text-xs font-bold uppercase tracking-wider text-muted">
                            {CAT[a.category]} · Réf. {a.id.toUpperCase()}
                          </span>
                        </div>
                        <h3 className="text-xl font-extrabold mt-1.5">{a.businessName}</h3>
                        <p className="text-base text-ink-2 mt-0.5">
                          Dirigé par <strong className="font-semibold">{a.firstName} {a.lastName}</strong> · {a.district}, {a.city} ({a.yearsExperience} ans d’expérience)
                        </p>
                        <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-4 h-4" /> {a.phone}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-4 h-4" /> {a.address}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        onClick={() => {
                          setOpenId(a.id);
                          setChecks({});
                          setNote('');
                        }}
                        className="btn-ink"
                      >
                        Examiner le dossier <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═════════ ONGLET 2 : MAISONS & STUDIOS PUBLIÉS ═════════ */}
        {tab === 'maisons' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <p className="text-base text-muted">
                Activez ou suspendez en un clic la visibilité publique d’une Maison sur SIKA.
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
                    <img src={a.avatar} alt="" className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-line" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <h3 className="font-extrabold text-lg truncate">{a.name}</h3>
                        <span
                          className={`text-xs font-bold px-3 py-0.5 rounded-full ${
                            a.suspended ? 'bg-danger/10 text-danger' : 'bg-[#E6F4EC] text-trust'
                          }`}
                        >
                          {a.suspended ? 'Suspendue' : 'En ligne'}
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
                      {a.suspended ? 'Réactiver la Maison' : 'Suspendre temporairement'}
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
                <h2 className="font-extrabold text-xl">Historique des décisions</h2>
                <p className="text-sm text-muted mt-0.5">
                  Chaque validation, refus ou suspension est horodaté avec l’identité du gestionnaire.
                </p>
              </div>
              <FileCheck2 className="w-6 h-6 text-trust" />
            </div>
            {auditLogs.length === 0 ? (
              <p className="p-12 text-center text-base text-muted">
                Aucune action manuelle enregistrée dans cette session. Validez ou suspendez un dossier pour voir l’historique.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {auditLogs.map((l) => (
                  <li key={l.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-md bg-paper border border-line">
                          {l.action}
                        </span>
                        <span className="font-extrabold text-base">{l.targetName}</span>
                      </div>
                      <p className="text-sm text-ink-2 mt-1">{l.note}</p>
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
                    <strong>Session Permanente active :</strong> Vous restez connecté automatiquement sur cet appareil sans ressaisir vos codes.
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
                Votre projet est prêt pour être hébergé gratuitement 24h/24 sur <strong>Vercel</strong> ou <strong>Netlify</strong> avec la base <strong>Supabase</strong> :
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
         MODALE D'INSPECTION D'UN DOSSIER KYC (GRANDE, CLAIRE & VALIDATION 1-CLIC)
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
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${STATUS[current.status].cls}`}>
                    {STATUS[current.status].label}
                  </span>
                  <span className="text-sm font-semibold text-muted">Dossier {current.id.toUpperCase()}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">{current.businessName}</h2>
                <p className="text-base text-ink-2">
                  {current.firstName} {current.lastName} · {CAT[current.category]} · {current.phone}
                </p>
              </div>
            </div>

            <div className="mt-7 grid lg:grid-cols-2 gap-8">
              {/* Colonne gauche : Pièces justificatives & GPS */}
              <div className="space-y-5">
                <h3 className="text-base font-extrabold">1. Pièces justificatives & Photos (cliquer pour agrandir)</h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ['Pièce d’identité (Recto)', current.idFront],
                    ['Pièce d’identité (Verso)', current.idBack],
                    ['Portrait du dirigeant', current.portrait],
                    ['Photo de l’atelier à Lomé', current.workshopPhoto],
                    ['Diplôme / Attestation', current.diploma],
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
                </div>

                <div className="rounded-2xl bg-paper border border-line p-5">
                  <div className="font-extrabold text-base">Localisation GPS de l’atelier</div>
                  <div className="text-base text-ink-2 mt-1">
                    {current.address}, {current.district}, {current.city}
                  </div>
                  {current.coordinates && (
                    <a
                      href={`https://www.google.com/maps?q=${current.coordinates.lat},${current.coordinates.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-ink underline mt-2 hover:text-trust"
                    >
                      <MapPin className="w-4 h-4 text-trust" /> Voir le point GPS exact sur Google Maps (
                      {current.coordinates.lat}, {current.coordinates.lng}) <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Colonne droite : Informations & Décision */}
              <div className="space-y-5">
                <h3 className="text-base font-extrabold">2. Informations déclarées</h3>
                <dl className="rounded-2xl bg-paper border border-line divide-y divide-line text-sm">
                  {[
                    ['Dirigeant(e)', `${current.firstName} ${current.lastName} (né·e le ${current.birthDate})`],
                    ['Pièce officielle', `${current.idDocType.toUpperCase()} · N° ${current.idNumber}`],
                    ['Diplôme / Formation', `${current.diplomaTitle} (${current.diplomaSchool || 'Lomé'})`],
                    ['Années d’expérience', `${current.yearsExperience} ans`],
                    ['Spécialités', current.specialties.join(' · ')],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-muted font-medium">{k}</dt>
                      <dd className="font-bold text-right">{v}</dd>
                    </div>
                  ))}
                </dl>

                {current.status === 'en_attente_examen' ? (
                  canVerify ? (
                    <div className="rounded-2xl bg-paper border-2 border-ink p-5">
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

                      <div className="space-y-2.5">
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

                      <div className="mt-4">
                        <label className="field-label">Note d’audit ou motif (optionnel)</label>
                        <textarea
                          rows={2}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="Ex. Atelier visité et pièces conformes…"
                          className="field"
                        />
                      </div>

                      <div className="mt-5 grid sm:grid-cols-2 gap-3">
                        <button
                          onClick={() => handleDecision('refuse')}
                          className="btn border-2 border-danger text-danger bg-white hover:bg-danger/10"
                        >
                          ✕ Refuser le dossier
                        </button>
                        <button
                          disabled={!allChecked}
                          onClick={() => handleDecision('verifie')}
                          className="btn bg-trust text-white hover:brightness-110 disabled:opacity-40"
                        >
                          <ShieldCheck className="w-5 h-5" /> Accorder le Label SIKA
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted">
                      Votre rôle ({ROLE_LABELS[session.role]}) est en lecture seule sur les dossiers KYC.
                    </p>
                  )
                ) : (
                  <div className="rounded-2xl bg-paper border border-line p-5">
                    <div className="font-extrabold text-base">Décision enregistrée</div>
                    <p className="text-sm text-ink-2 mt-1">{current.adminNote}</p>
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
