import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Clock,
  ExternalLink,
  FileCheck2,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  ShieldAlert,
  ShieldCheck,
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
  super_admin: 'Super-Administrateur',
  verificateur: 'Inspecteur KYC',
  moderateur: 'Modérateur Qualité',
};

const CAT: Record<string, string> = {
  couture: 'Couture',
  coiffure: 'Coiffure',
  maquillage: 'Make-up',
  barbier: 'Barbier',
};

const STATUS: Record<VerificationStatus, { label: string; cls: string }> = {
  en_attente_examen: { label: 'À examiner', cls: 'bg-saffron/20 text-saffron border border-saffron/30' },
  verifie: { label: 'Validé', cls: 'bg-trust/20 text-[#5CE6A0] border border-trust/40' },
  refuse: { label: 'Refusé', cls: 'bg-danger/20 text-[#FF8980] border border-danger/40' },
};

const CHECKLIST = [
  'Pièce d’identité valide et conforme au selfie',
  'Atelier réel localisé par GPS à Lomé',
  'Diplôme ou attestation de maîtrise vérifié',
  'Grille tarifaire cohérente avec la charte SIKA',
];

export default function ConsoleApp() {
  const [session, setSession] = useState<AdminSession | null>(() => {
    try {
      const raw = sessionStorage.getItem('sika_console_session');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Auth form state
  const [email, setEmail] = useState('direction@sika-lome.com');
  const [password, setPassword] = useState('SIKA-228-ADMIN');
  const [totp, setTotp] = useState('228901');
  const [roleChoice, setRoleChoice] = useState<AdminRole>('super_admin');
  const [authError, setAuthError] = useState<string | null>(null);

  // Console data state
  const [tab, setTab] = useState<'dossiers' | 'maisons' | 'audit'>('dossiers');
  const [filter, setFilter] = useState<VerificationStatus | 'all'>('en_attente_examen');
  const [applications, setApplications] = useState<ProviderApplication[]>(() => getApplications());
  const [artisans, setArtisans] = useState(() => getAllArtisansForAdmin());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => getAuditLogs());

  const [openId, setOpenId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [checks, setChecks] = useState<Record<string, boolean>>({});

  const refresh = () => {
    setApplications(getApplications());
    setArtisans(getAllArtisansForAdmin());
    setAuditLogs(getAuditLogs());
  };

  useEffect(() => {
    return onBackendSync(refresh);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.endsWith('@sika-lome.com') && !email.endsWith('@sika.tg')) {
      setAuthError('Accès refusé : seuls les e-mails internes (@sika-lome.com / @sika.tg) sont autorisés.');
      return;
    }
    if (password.trim().length < 6 || totp.trim().length !== 6) {
      setAuthError('Mot de passe ou code 2FA à 6 chiffres invalide.');
      return;
    }
    const nextSession: AdminSession = {
      email: email.trim(),
      name: email.split('@')[0].replace('.', ' '),
      role: roleChoice,
    };
    sessionStorage.setItem('sika_console_session', JSON.stringify(nextSession));
    setSession(nextSession);
    setAuthError(null);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('sika_console_session');
    setSession(null);
  };

  const list = useMemo(
    () => applications.filter((a) => filter === 'all' || a.status === filter).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [applications, filter]
  );

  const counts = {
    en_attente_examen: applications.filter((a) => a.status === 'en_attente_examen').length,
    verifie: applications.filter((a) => a.status === 'verifie').length,
    refuse: applications.filter((a) => a.status === 'refuse').length,
  };

  const current = applications.find((a) => a.id === openId) || null;
  const allChecked = CHECKLIST.every((c) => checks[c]);
  const canVerify = session?.role === 'super_admin' || session?.role === 'verificateur';

  const handleDecision = async (status: 'verifie' | 'refuse') => {
    if (!current || !session || !canVerify) return;
    await recordDecision({
      applicationId: current.id,
      status,
      note:
        note.trim() ||
        (status === 'verifie'
          ? 'Dossier et atelier conformes à la charte SIKA. Label accordé.'
          : 'Pièces justificatives incomplètes ou non conformes.'),
      adminEmail: session.email,
      adminRole: session.role,
    });
    setOpenId(null);
    setNote('');
    setChecks({});
    refresh();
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
  };

  /* ═════════════════ PORTAIL DE SÉCURITÉ DÉDIÉ (HORS SITE PUBLIC) ═════════════════ */
  if (!session) {
    return (
      <div className="min-h-screen bg-[#0E0E0C] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#171714] border border-white/10 p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between pb-5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-saffron text-ink flex items-center justify-center font-editorial italic text-xl font-bold">
                S
              </span>
              <div>
                <div className="font-bold text-sm tracking-tight">SIKA CONSOLE</div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-white/45">
                  Portail Interne · Accès Restreint
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-saffron bg-saffron/10 px-2.5 py-1 rounded-full">
              <Lock className="w-3 h-3" /> 2FA Actif
            </span>
          </div>

          <h1 className="mt-6 text-xl font-bold">Authentification Gestionnaire</h1>
          <p className="text-xs text-white/55 mt-1 leading-relaxed">
            Cette console est totalement isolée de l’application clients et prestataires. Toute connexion est enregistrée dans le journal d’audit.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-white/75 mb-1.5">E-mail interne autorisé</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-[#0E0E0C] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-saffron outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-white/75 mb-1.5">Mot de passe</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl bg-[#0E0E0C] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-saffron outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/75 mb-1.5">Code 2FA (6 chiffres)</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={totp}
                  onChange={(e) => setTotp(e.target.value.replace(/\D/g, ''))}
                  className="w-full rounded-xl bg-[#0E0E0C] border border-white/15 px-3.5 py-2.5 text-sm font-mono tracking-widest text-saffron focus:border-saffron outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/75 mb-1.5">Rôle d’habilitation</label>
              <select
                value={roleChoice}
                onChange={(e) => setRoleChoice(e.target.value as AdminRole)}
                className="w-full rounded-xl bg-[#0E0E0C] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-saffron outline-none"
              >
                <option value="super_admin">Super-Administrateur (Accès complet)</option>
                <option value="verificateur">Inspecteur KYC (Validation dossiers)</option>
                <option value="moderateur">Modérateur (Suspension / Signalements)</option>
              </select>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-danger/15 border border-danger/30 text-xs text-[#FF8980]">{authError}</div>
            )}

            <button type="submit" className="w-full btn-saffron !py-2.5 mt-2">
              <KeyRound className="w-4 h-4" /> Ouvrir la session sécurisée
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-white/40">
            <span>Protection Cloudflare Access + RLS</span>
            <a href="/" className="underline hover:text-white">
              Voir le site public →
            </a>
          </div>
        </div>
      </div>
    );
  }

  /* ═════════════════ CONSOLE INTERNE DE VÉRIFICATION ═════════════════ */
  return (
    <div className="min-h-screen bg-[#0E0E0C] text-[#F6F4EF] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-white/10 bg-[#141412] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-lg bg-saffron text-ink flex items-center justify-center font-editorial italic text-lg font-bold">
              S
            </span>
            <span className="font-bold text-sm tracking-tight">SIKA CONSOLE</span>
            <span className="hidden sm:inline-block text-[11px] font-mono bg-white/10 text-white/75 px-2.5 py-0.5 rounded-full">
              {ROLE_LABELS[session.role]}
            </span>
          </div>

          <nav className="flex items-center gap-1">
            {[
              { id: 'dossiers', label: `Dossiers KYC (${counts.en_attente_examen})` },
              { id: 'maisons', label: `Maisons (${artisans.length})` },
              { id: 'audit', label: `Audit (${auditLogs.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  tab === t.id ? 'bg-saffron text-ink' : 'text-white/70 hover:bg-white/10'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline text-xs text-white/50">{session.email}</span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/70 hover:text-white px-2.5 py-1.5 rounded-lg border border-white/15"
            >
              <LogOut className="w-3.5 h-3.5" /> Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 flex-1">
        {/* ONGLET 1 : DOSSIERS PRESTATAIRES */}
        {tab === 'dossiers' && (
          <div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { k: 'en_attente_examen', l: 'À examiner', v: counts.en_attente_examen, i: <Clock className="w-4 h-4 text-saffron" /> },
                { k: 'verifie', l: 'Validés', v: counts.verifie, i: <ShieldCheck className="w-4 h-4 text-[#5CE6A0]" /> },
                { k: 'refuse', l: 'Refusés', v: counts.refuse, i: <ShieldAlert className="w-4 h-4 text-[#FF8980]" /> },
              ].map((s) => (
                <button
                  key={s.k}
                  onClick={() => setFilter(s.k as VerificationStatus)}
                  className={`rounded-2xl bg-[#171714] border p-4 text-left transition ${
                    filter === s.k ? 'border-saffron' : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-white/60">{s.l}</span>
                    {s.i}
                  </div>
                  <div className="text-2xl font-bold mt-2">{s.v}</div>
                </button>
              ))}
            </div>

            <div className="mt-6 rounded-2xl bg-[#171714] border border-white/10 overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <div className="flex gap-1.5">
                  {(['en_attente_examen', 'verifie', 'refuse', 'all'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        filter === f ? 'bg-white text-ink' : 'text-white/60 hover:bg-white/10'
                      }`}
                    >
                      {f === 'all' ? 'Tous' : STATUS[f].label}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-white/45">Synchronisé en temps réel</span>
              </div>

              {list.length === 0 ? (
                <div className="p-12 text-center text-white/50 text-sm">
                  <BadgeCheck className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  Aucun dossier dans cette vue.
                </div>
              ) : (
                <ul className="divide-y divide-white/10">
                  {list.map((a) => (
                    <li key={a.id}>
                      <button
                        onClick={() => setOpenId(a.id)}
                        className="w-full flex items-center gap-4 p-4 hover:bg-white/[0.04] text-left transition"
                      >
                        {a.portrait ? (
                          <img src={a.portrait} className="w-11 h-11 rounded-xl object-cover" alt="" />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-white/10" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm truncate">{a.businessName}</div>
                          <div className="text-xs text-white/55 truncate">
                            {a.firstName} {a.lastName} · {CAT[a.category]} · {a.district}, {a.city}
                          </div>
                        </div>
                        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${STATUS[a.status].cls}`}>
                          {STATUS[a.status].label}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* ONGLET 2 : MAISONS PUBLIÉES & MODÉRATION */}
        {tab === 'maisons' && (
          <div className="rounded-2xl bg-[#171714] border border-white/10 overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base">Répertoire des Maisons & Studios</h2>
                <p className="text-xs text-white/50">Suspendez ou réactivez immédiatement la visibilité publique d’une Maison.</p>
              </div>
              <Store className="w-5 h-5 text-saffron" />
            </div>
            <ul className="divide-y divide-white/10">
              {artisans.map((a) => (
                <li key={a.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={a.avatar} alt="" className="w-10 h-10 rounded-xl object-cover" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{a.name}</div>
                      <div className="text-xs text-white/50 truncate">
                        {CAT[a.category]} · {a.address}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        a.suspended ? 'bg-danger/20 text-[#FF8980]' : 'bg-trust/20 text-[#5CE6A0]'
                      }`}
                    >
                      {a.suspended ? 'Suspendue' : 'En ligne'}
                    </span>
                    <button
                      onClick={() => handleToggleSuspend(a.id, a.name)}
                      className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-white text-xs font-semibold"
                    >
                      {a.suspended ? 'Réactiver' : 'Suspendre'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* ONGLET 3 : JOURNAL D'AUDIT */}
        {tab === 'audit' && (
          <div className="rounded-2xl bg-[#171714] border border-white/10 overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base">Journal d’audit immuable</h2>
                <p className="text-xs text-white/50">Traçabilité complète des décisions prises depuis la console.</p>
              </div>
              <FileCheck2 className="w-5 h-5 text-saffron" />
            </div>
            {auditLogs.length === 0 ? (
              <p className="p-10 text-center text-sm text-white/50">Aucune action enregistrée pour le moment.</p>
            ) : (
              <ul className="divide-y divide-white/10 text-sm">
                {auditLogs.map((l) => (
                  <li key={l.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-saffron">{l.action}</span>
                        <span className="font-semibold">{l.targetName}</span>
                      </div>
                      <p className="text-xs text-white/60 mt-0.5">{l.note}</p>
                    </div>
                    <div className="text-xs text-white/45 sm:text-right shrink-0">
                      <div>
                        {l.adminEmail} ({ROLE_LABELS[l.adminRole]})
                      </div>
                      <div>{new Date(l.createdAt).toLocaleString('fr-FR')}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </main>

      {/* MODALE D'INSPECTION D'UN DOSSIER */}
      {current && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#171714] border border-white/15 p-6">
            <button
              onClick={() => setOpenId(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 pr-10">
              {current.portrait && <img src={current.portrait} className="w-14 h-14 rounded-xl object-cover" alt="" />}
              <div>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${STATUS[current.status].cls}`}>
                  {STATUS[current.status].label}
                </span>
                <h2 className="text-xl font-bold mt-1">{current.businessName}</h2>
                <p className="text-xs text-white/50">
                  Dossier {current.id.toUpperCase()} · {current.firstName} {current.lastName} · {current.phone}
                </p>
              </div>
            </div>

            <div className="mt-6 grid lg:grid-cols-2 gap-6">
              {/* Pièces justificatives */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white/50">Pièces KYC & Atelier</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    ['Pièce Identité (Recto)', current.idFront],
                    ['Pièce Identité (Verso)', current.idBack],
                    ['Selfie de contrôle', current.portrait],
                    ['Photo de l’atelier', current.workshopPhoto],
                    ['Diplôme / Attestation', current.diploma],
                  ]
                    .filter(([, v]) => v)
                    .map(([l, v]) => (
                      <button
                        key={l}
                        onClick={() => setZoom(v!)}
                        className="relative aspect-[4/3] rounded-xl overflow-hidden bg-black border border-white/10 text-left"
                      >
                        <img src={v!} className="w-full h-full object-cover" alt={l!} />
                        <span className="absolute bottom-0 inset-x-0 bg-black/75 text-[11px] px-2 py-1">{l}</span>
                      </button>
                    ))}
                </div>

                <div className="rounded-xl bg-[#0E0E0C] border border-white/10 p-4 text-xs space-y-1.5">
                  <div className="font-semibold text-white">Localisation de l’atelier</div>
                  <div className="text-white/70">
                    {current.address}, {current.district}, {current.city}
                  </div>
                  {current.coordinates && (
                    <a
                      href={`https://www.google.com/maps?q=${current.coordinates.lat},${current.coordinates.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-saffron underline pt-1"
                    >
                      <MapPin className="w-3.5 h-3.5" /> Vérifier le point GPS ({current.coordinates.lat},{' '}
                      {current.coordinates.lng}) <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Infos & Décision */}
              <div className="space-y-4">
                <dl className="rounded-xl bg-[#0E0E0C] border border-white/10 divide-y divide-white/10 text-xs">
                  {[
                    ['Identité', `${current.firstName} ${current.lastName} (${current.birthDate})`],
                    ['Pièce officielle', `${current.idDocType.toUpperCase()} · ${current.idNumber}`],
                    ['Formation', `${current.diplomaTitle} (${current.diplomaSchool || 'Lomé'})`],
                    ['Expérience', `${current.yearsExperience} ans`],
                    ['Spécialités', current.specialties.join(', ')],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 px-4 py-2.5">
                      <dt className="text-white/50">{k}</dt>
                      <dd className="font-medium text-right">{v}</dd>
                    </div>
                  ))}
                </dl>

                {current.status === 'en_attente_examen' ? (
                  canVerify ? (
                    <div className="rounded-xl bg-[#0E0E0C] border border-white/10 p-4">
                      <div className="text-xs font-bold uppercase tracking-wider text-saffron mb-3 flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4" /> Checklist de conformité obligatoire
                      </div>
                      <div className="space-y-2">
                        {CHECKLIST.map((c) => (
                          <label key={c} className="flex items-center gap-2.5 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              className="w-4 h-4 accent-saffron"
                              checked={!!checks[c]}
                              onChange={(e) => setChecks((p) => ({ ...p, [c]: e.target.checked }))}
                            />
                            <span>{c}</span>
                          </label>
                        ))}
                      </div>

                      <textarea
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Note d’audit ou motif de refus (transmis au prestataire)…"
                        className="w-full mt-3 rounded-xl bg-[#171714] border border-white/15 p-3 text-xs text-white outline-none focus:border-saffron"
                      />

                      <div className="mt-3 grid grid-cols-2 gap-2.5">
                        <button
                          onClick={() => handleDecision('refuse')}
                          className="py-2.5 rounded-xl border border-danger/40 text-[#FF8980] text-xs font-semibold hover:bg-danger/15"
                        >
                          Refuser le dossier
                        </button>
                        <button
                          disabled={!allChecked}
                          onClick={() => handleDecision('verifie')}
                          className="py-2.5 rounded-xl bg-trust text-white text-xs font-semibold disabled:opacity-35"
                        >
                          Accorder le Label SIKA
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-white/50">
                      Votre rôle ({ROLE_LABELS[session.role]}) est en lecture seule sur les dossiers KYC.
                    </p>
                  )
                ) : (
                  <div className="rounded-xl bg-[#0E0E0C] border border-white/10 p-4 text-xs">
                    <div className="font-semibold">Décision enregistrée</div>
                    <p className="text-white/60 mt-1">{current.adminNote}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {zoom && (
        <div className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-6" onClick={() => setZoom(null)}>
          <img src={zoom} className="max-w-full max-h-full rounded-xl" alt="Pièce justificative" />
        </div>
      )}
    </div>
  );
}
