import React, { useMemo, useState } from 'react';
import { BadgeCheck, Clock, ExternalLink, MapPin, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { ProviderApplication, VerificationStatus } from '../types';
import { Sheet } from './ui';

interface Props {
  applications: ProviderApplication[];
  onDecide: (id: string, status: Exclude<VerificationStatus, 'en_attente_examen'>, note: string) => void;
  onExit: () => void;
}

const CAT: Record<string, string> = { couture: 'Couture', coiffure: 'Coiffure', maquillage: 'Maquillage', barbier: 'Barbier' };
const STATUS: Record<VerificationStatus, { label: string; cls: string }> = {
  en_attente_examen: { label: 'À examiner', cls: 'bg-saffron/25 text-[#7A5A00]' },
  verifie: { label: 'Validé', cls: 'bg-trust-soft text-trust' },
  refuse: { label: 'Refusé', cls: 'bg-danger/10 text-danger' },
};

const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

export const AdminPanel: React.FC<Props> = ({ applications, onDecide, onExit }) => {
  const [filter, setFilter] = useState<VerificationStatus | 'all'>('en_attente_examen');
  const [openId, setOpenId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [checks, setChecks] = useState<Record<string, boolean>>({});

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
  const CHECKLIST = ['Identité conforme au selfie', 'Pièce valide & lisible', 'Atelier réel et équipé', 'Diplôme / attestation crédible'];
  const allChecked = CHECKLIST.every((c) => checks[c]);

  const decide = (status: 'verifie' | 'refuse') => {
    if (!current) return;
    onDecide(current.id, status, note.trim() || (status === 'verifie' ? 'Dossier conforme aux standards d’excellence. Bienvenue sur SIKA !' : 'Dossier incomplet ou non conforme.'));
    setOpenId(null);
    setNote('');
    setChecks({});
  };

  return (
    <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Administration · Qualité</p>
          <h1 className="text-4xl sm:text-5xl font-extrabold mt-2">Vérification des prestataires</h1>
          <p className="text-muted mt-2">Examinez chaque dossier. Objectif : réponse sous 72 h.</p>
        </div>
        <button onClick={onExit} className="btn-ghost">Quitter l’admin</button>
      </div>

      <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { k: 'en_attente_examen', l: 'À examiner', v: counts.en_attente_examen, i: <Clock className="w-5 h-5" />, c: 'bg-saffron text-ink' },
          { k: 'verifie', l: 'Validés', v: counts.verifie, i: <ShieldCheck className="w-5 h-5" />, c: 'bg-trust text-white' },
          { k: 'refuse', l: 'Refusés', v: counts.refuse, i: <ShieldAlert className="w-5 h-5" />, c: 'bg-ink text-white' },
        ].map((s) => (
          <button key={s.k} onClick={() => setFilter(s.k as VerificationStatus)} className={`card p-4 sm:p-6 text-left transition ${filter === s.k ? 'ring-2 ring-ink' : 'hover:border-ink'}`}>
            <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.c}`}>{s.i}</span>
            <div className="text-3xl sm:text-4xl font-extrabold mt-4">{s.v}</div>
            <div className="text-sm text-muted">{s.l}</div>
          </button>
        ))}
      </div>

      <div className="mt-8 card overflow-hidden">
        <div className="flex items-center gap-2 p-4 border-b border-line overflow-x-auto no-scrollbar">
          {(['en_attente_examen', 'verifie', 'refuse', 'all'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`chip ${filter === f ? 'chip-active' : ''}`}>
              {f === 'all' ? 'Tous' : STATUS[f].label}
            </button>
          ))}
        </div>
        {list.length === 0 ? (
          <div className="p-16 text-center text-muted">
            <BadgeCheck className="w-10 h-10 mx-auto text-line" />
            <p className="mt-3 font-semibold text-ink">Aucun dossier ici.</p>
            <p className="text-sm">Les nouvelles candidatures prestataires apparaîtront automatiquement.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((a) => (
              <li key={a.id}>
                <button onClick={() => setOpenId(a.id)} className="w-full flex items-center gap-4 p-4 sm:px-6 hover:bg-paper text-left transition">
                  {a.portrait ? (
                    <img src={a.portrait} className="w-12 h-12 rounded-xl object-cover" alt="" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-paper" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-bold truncate">{a.businessName}</div>
                    <div className="text-sm text-muted truncate">
                      {a.firstName} {a.lastName} · {CAT[a.category]} · {a.district}, {a.city}
                    </div>
                  </div>
                  <div className="hidden sm:block text-xs text-muted text-right">
                    {new Date(a.createdAt).toLocaleDateString('fr-FR')}
                    <br />
                    {a.status === 'en_attente_examen' && <span className={daysSince(a.createdAt) >= 2 ? 'text-danger font-semibold' : ''}>J+{daysSince(a.createdAt)}</span>}
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${STATUS[a.status].cls}`}>{STATUS[a.status].label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Dossier */}
      <Sheet open={!!current} onClose={() => setOpenId(null)} size="xl" label="Dossier prestataire">
        {current && (
          <div className="p-6 sm:p-10">
            <div className="flex items-start gap-4 pr-12">
              {current.portrait && <img src={current.portrait} className="w-16 h-16 rounded-2xl object-cover" alt="" />}
              <div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${STATUS[current.status].cls}`}>{STATUS[current.status].label}</span>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-2">{current.businessName}</h2>
                <p className="text-muted text-sm">
                  Dossier {current.id.toUpperCase()} · soumis le {new Date(current.createdAt).toLocaleString('fr-FR')}
                </p>
              </div>
            </div>

            <div className="mt-8 grid lg:grid-cols-[1.3fr_1fr] gap-6">
              <div className="space-y-6">
                <div>
                  <h3 className="eyebrow mb-3">Documents</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[
                      ['Pièce — recto', current.idFront],
                      ['Pièce — verso', current.idBack],
                      ['Selfie', current.portrait],
                      ['Atelier', current.workshopPhoto],
                      ['Diplôme', current.diploma],
                    ]
                      .filter(([, v]) => v)
                      .map(([l, v]) => (
                        <button key={l} onClick={() => setZoom(v!)} className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-paper border border-line">
                          {v!.startsWith('data:application/pdf') ? (
                            <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold">PDF</div>
                          ) : (
                            <img src={v!} className="absolute inset-0 w-full h-full object-cover img-zoom" alt={l!} />
                          )}
                          <span className="absolute bottom-0 inset-x-0 bg-ink/75 text-white text-[11px] font-semibold px-2 py-1 text-left">{l}</span>
                        </button>
                      ))}
                  </div>
                </div>

                <div className="card p-5">
                  <h3 className="eyebrow mb-3">Lieu de travail</h3>
                  <p className="font-semibold">{current.address}</p>
                  <p className="text-sm text-muted">
                    {current.district}, {current.city}
                  </p>
                  {current.coordinates && (
                    <a
                      href={`https://www.google.com/maps?q=${current.coordinates.lat},${current.coordinates.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
                    >
                      <MapPin className="w-4 h-4" /> Voir {current.coordinates.lat}, {current.coordinates.lng} sur Google Maps <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <dl className="card divide-y divide-line text-sm">
                  {[
                    ['Nom complet', `${current.firstName} ${current.lastName}`],
                    ['Sexe · naissance', `${current.gender === 'femme' ? 'Femme' : 'Homme'} · ${current.birthDate}`],
                    ['Téléphone', current.phone],
                    ['WhatsApp', current.whatsapp || current.phone],
                    ['E-mail', current.email],
                    ['Métier', `${CAT[current.category]} · clientèle ${current.clientele}`],
                    ['Expérience', `${current.yearsExperience} ans`],
                    ['Pièce', `${current.idDocType.toUpperCase()} n° ${current.idNumber}`],
                    ['Diplôme', `${current.diplomaTitle}${current.diplomaSchool ? ` — ${current.diplomaSchool}` : ''}`],
                    ['Spécialités', current.specialties.join(', ')],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 px-5 py-3">
                      <dt className="text-muted shrink-0">{k}</dt>
                      <dd className="font-semibold text-right break-words">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="card p-5 text-sm text-ink-2 leading-relaxed">{current.bio}</div>

                {current.status === 'en_attente_examen' ? (
                  <div className="card p-5">
                    <h3 className="eyebrow mb-3">Contrôle qualité</h3>
                    <div className="space-y-2">
                      {CHECKLIST.map((c) => (
                        <label key={c} className="flex items-center gap-3 text-sm cursor-pointer">
                          <input type="checkbox" className="w-4 h-4 accent-ink" checked={!!checks[c]} onChange={(e) => setChecks((p) => ({ ...p, [c]: e.target.checked }))} />
                          {c}
                        </label>
                      ))}
                    </div>
                    <textarea
                      rows={3}
                      className="field mt-4 resize-none text-sm"
                      placeholder="Message au prestataire (motif en cas de refus)…"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <button id="admin-refuse" onClick={() => decide('refuse')} className="btn-ghost !text-danger">
                        <X className="w-4 h-4" /> Refuser
                      </button>
                      <button id="admin-approve" disabled={!allChecked} onClick={() => decide('verifie')} className="btn-ink !bg-trust">
                        <ShieldCheck className="w-4 h-4" /> Valider
                      </button>
                    </div>
                    {!allChecked && <p className="text-xs text-muted mt-2">Cochez les 4 contrôles pour valider.</p>}
                  </div>
                ) : (
                  <div className="card p-5 text-sm">
                    <div className="font-semibold">Décision du {current.reviewedAt && new Date(current.reviewedAt).toLocaleDateString('fr-FR')}</div>
                    <p className="text-muted mt-1">{current.adminNote}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Sheet>

      {zoom && (
        <div className="fixed inset-0 z-[80] bg-ink/90 flex items-center justify-center p-6 animate-fadeIn" onClick={() => setZoom(null)}>
          {zoom.startsWith('data:application/pdf') ? (
            <iframe src={zoom} className="w-full max-w-3xl h-[85vh] bg-white rounded-xl" title="Document" />
          ) : (
            <img src={zoom} className="max-w-full max-h-full rounded-xl" alt="Document" />
          )}
        </div>
      )}
    </main>
  );
};
