import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  Clock,
  Crosshair,
  FileCheck2,
  Loader2,
  Lock,
  MapPin,
  Scissors,
  ShieldCheck,
  Sparkles,
  Brush,
  Send,
} from 'lucide-react';
import { Category, GenderPersona, GenderTarget, ProviderApplication } from '../types';
import { Choice, Field, Sheet, UploadTile } from './ui';
import { fileToDataUrl, uid } from '../utils/storage';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (app: ProviderApplication) => void;
}

const STEPS = [
  { title: 'Identité', sub: 'Responsable de l’atelier' },
  { title: 'Maison & Savoir-faire', sub: 'Métier, spécialités & tarifs' },
  { title: 'Atelier à Lomé', sub: 'Adresse, GPS & photo du lieu' },
  { title: 'Pièces & Diplôme', sub: 'Identité, selfie & formation' },
  { title: 'Confirmation', sub: 'Relecture et envoi au comité' },
];

const CAT_OPTIONS: { value: Category; label: string; sub: string; icon: React.ReactNode }[] = [
  { value: 'couture', label: 'Couture', sub: 'Tailleur, styliste', icon: <Scissors className="w-5 h-5" /> },
  { value: 'coiffure', label: 'Coiffure', sub: 'Tresses, studio', icon: <Sparkles className="w-5 h-5" /> },
  { value: 'maquillage', label: 'Make-up', sub: 'Mise en beauté', icon: <Brush className="w-5 h-5" /> },
  { value: 'barbier', label: 'Barbier', sub: 'Coupe & barbe', icon: <Scissors className="w-5 h-5 -scale-x-100" /> },
];

const empty = (): Omit<ProviderApplication, 'id' | 'createdAt' | 'status'> => ({
  firstName: '',
  lastName: '',
  gender: 'femme',
  birthDate: '',
  phone: '',
  whatsapp: '',
  email: '',
  password: '',
  businessName: '',
  category: 'couture',
  clientele: 'mixte',
  yearsExperience: 5,
  bio: '',
  specialties: [],
  basePriceEUR: 23,
  city: 'Lomé',
  district: '',
  address: '',
  idDocType: 'cni',
  idNumber: '',
  diplomaTitle: '',
  diplomaSchool: '',
  consent: false,
});

export const ProviderApplicationFlow: React.FC<Props> = ({ open, onClose, onSubmit }) => {
  const [step, setStep] = useState(-1); // -1 = écran d'accueil
  const [d, setD] = useState(empty);
  const [specialtyInput, setSpecialtyInput] = useState('');
  const [tried, setTried] = useState(false);
  const [gps, setGps] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<ProviderApplication | null>(null);

  const set = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => setD((p) => ({ ...p, [k]: v }));
  const upload = (k: 'idFront' | 'idBack' | 'portrait' | 'workshopPhoto' | 'diploma') => async (f: File) =>
    set(k, await fileToDataUrl(f));

  const phoneOk = (p: string) => /^\+?\d[\d\s]{7,}$/.test(p.trim());

  const errors: Record<number, string[]> = {
    0: [
      !d.firstName.trim() && 'firstName',
      !d.lastName.trim() && 'lastName',
      !d.birthDate && 'birthDate',
      !phoneOk(d.phone) && 'phone',
      !/^\S+@\S+\.\S+$/.test(d.email) && 'email',
      (!d.password || d.password.trim().length < 6) && 'password',
    ].filter(Boolean) as string[],
    1: [!d.businessName.trim() && 'businessName', d.specialties.length === 0 && 'specialties'].filter(Boolean) as string[],
    2: [!d.district.trim() && 'district', !d.address.trim() && 'address', !d.coordinates && 'coordinates', !d.workshopPhoto && 'workshopPhoto'].filter(Boolean) as string[],
    3: [
      !d.idNumber.trim() && 'idNumber',
      !d.idFront && 'idFront',
      d.idDocType !== 'passeport' && !d.idBack && 'idBack',
      !d.portrait && 'portrait',
      !d.diploma && 'diploma',
      !d.diplomaTitle.trim() && 'diplomaTitle',
    ].filter(Boolean) as string[],
    4: d.consent ? [] : ['consent'],
  };
  const has = (k: string) => tried && errors[step]?.includes(k);

  const next = () => {
    setTried(true);
    if (errors[step]?.filter(Boolean).length) return;
    setTried(false);
    setStep((s) => s + 1);
    document.querySelector('[role=dialog] > div:last-child')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const locate = () => {
    setGps('loading');
    const fallbackLome = () => {
      set('coordinates', { lat: 6.1375, lng: 1.2123 });
      setGps('ok');
    };
    if (!navigator.geolocation) {
      fallbackLome();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        set('coordinates', { lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) });
        setGps('ok');
      },
      fallbackLome,
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const submit = () => {
    setTried(true);
    if (!d.consent) return;
    setSubmitting(true);
    setTimeout(() => {
      const autoBio =
        d.bio.trim() ||
        `${d.businessName} — Maison spécialisée en ${d.specialties.join(', ')} située à ${d.district}, ${d.city}.`;
      const app: ProviderApplication = {
        ...d,
        bio: autoBio,
        email: d.email.trim().toLowerCase(),
        password: d.password?.trim(),
        id: uid('dos'),
        createdAt: new Date().toISOString(),
        status: 'en_attente_examen',
      };
      onSubmit(app);
      setDone(app);
      setSubmitting(false);
    }, 800);
  };

  const close = () => {
    onClose();
    if (done) {
      setDone(null);
      setStep(-1);
      setD(empty());
    }
  };

  return (
    <Sheet open={open} onClose={close} size="xl" label="Candidature Maison Partenaire SIKA">
      {done ? (
        /* ───────── CONFIRMATION D'ENVOI ───────── */
        <div className="p-8 sm:p-14 text-center max-w-xl mx-auto">
          <div className="mx-auto w-20 h-20 rounded-full bg-trust text-white flex items-center justify-center">
            <Send className="w-8 h-8" />
          </div>
          <h2 className="mt-6 text-3xl sm:text-4xl font-extrabold">Dossier transmis, {done.firstName}.</h2>
          <p className="mt-3 text-base text-muted leading-relaxed">
            Votre candidature pour <strong className="text-ink">{done.businessName}</strong> est entre les mains de notre équipe de vérification à Lomé. Réponse sous <strong className="text-ink">48 à 72 h</strong>.
          </p>

          <div className="mt-8 card p-6 text-left">
            <div className="text-xs font-bold uppercase tracking-wider text-muted">Référence du dossier & Identifiant</div>
            <div className="font-mono font-bold text-xl mt-1">{done.id.toUpperCase()}</div>
            <div className="text-sm text-ink-2 mt-1">
              Identifiant de connexion : <strong className="font-semibold text-ink">{done.email}</strong>
            </div>
            <ol className="mt-5 space-y-3.5 text-sm">
              {[
                { t: 'Candidature enregistrée', s: 'Aujourd’hui', on: true },
                { t: 'Contrôle des pièces & de l’atelier par le gestionnaire', s: 'En cours', on: false },
                { t: 'Connexion & activation directe sur le site dès validation', s: 'Avec votre e-mail & mot de passe', on: false },
              ].map((x, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span
                    className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-bold ${
                      x.on ? 'bg-trust text-white' : 'bg-paper border border-line text-muted'
                    }`}
                  >
                    {x.on ? '✓' : i + 1}
                  </span>
                  <div className="flex-1 flex items-center justify-between">
                    <span className="font-semibold">{x.t}</span>
                    <span className="text-xs text-muted">{x.s}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <button onClick={close} className="btn-ink mt-8">
            Terminer
          </button>
        </div>
      ) : step === -1 ? (
        /* ───────── ÉCRAN D'INTRODUCTION ───────── */
        <div className="grid md:grid-cols-[0.95fr_1.15fr] min-h-[560px]">
          <div className="hidden md:flex flex-col justify-between bg-ink text-white p-10 rounded-l-[28px]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-saffron">
                <ShieldCheck className="w-4 h-4" /> Label SIKA Lomé
              </span>
              <span className="font-mono text-xs text-white/45">ÉDITION 228</span>
            </div>

            <div className="my-auto py-8">
              <p className="font-editorial italic text-3xl text-saffron">L’Or du savoir-faire.</p>
              <div className="mt-2 text-5xl font-black tracking-tight leading-none">
                Devenez une Maison Vérifiée.
              </div>
              <p className="text-white/75 text-base mt-4 leading-relaxed">
                Les clients de Lomé et de la diaspora choisissent SIKA pour confier leurs étoffes précieuses, leur coiffure et leur mariage en toute sérénité.
              </p>
            </div>

            <div className="pt-6 border-t border-white/10 grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="font-bold text-saffron">0 % de commission</div>
                <div className="text-xs text-white/60 mt-0.5">Encaissement direct T-Money & Flooz</div>
              </div>
              <div>
                <div className="font-bold text-saffron">Boutique & CRM inclus</div>
                <div className="text-xs text-white/60 mt-0.5">Vendez vos tissus, soins et prestations</div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <p className="eyebrow">Programme Partenaires SIKA</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold leading-tight">
                Comment fonctionne la vérification ?
              </h2>
              <p className="mt-2 text-base text-muted">
                Préparez ces 3 éléments pour compléter votre demande en quelques minutes :
              </p>

              <ul className="mt-7 space-y-4">
                {[
                  { i: <BadgeCheck className="w-5 h-5 text-trust" />, t: '1. Pièce d’identité & Selfie', s: 'CNI, passeport ou permis en cours de validité' },
                  { i: <MapPin className="w-5 h-5 text-trust" />, t: '2. Localisation & Photo de l’atelier', s: 'Position GPS de votre salon ou atelier et vue d’ensemble' },
                  { i: <FileCheck2 className="w-5 h-5 text-trust" />, t: '3. Diplôme ou Attestation', s: 'CAP, brevet Chambre des Métiers ou attestation de maître' },
                  { i: <Clock className="w-5 h-5 text-trust" />, t: '4. Audit sous 48 à 72 h', s: 'Votre badge « Maison Vérifiée SIKA » est activé dès validation' },
                ].map((x, k) => (
                  <li key={k} className="flex items-start gap-4 p-3.5 rounded-2xl bg-white border border-line">
                    <span className="w-10 h-10 rounded-xl bg-paper flex items-center justify-center shrink-0">{x.i}</span>
                    <div>
                      <div className="font-bold text-base">{x.t}</div>
                      <div className="text-sm text-muted">{x.s}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 pt-5 border-t border-line">
              <div className="flex items-center gap-2 text-xs text-muted mb-4">
                <Lock className="w-3.5 h-3.5 shrink-0" /> Vos justificatifs sont strictement confidentiels et réservés à l’audit de vérification.
              </div>
              <button id="apply-start" onClick={() => setStep(0)} className="btn-ink w-full">
                Démarrer l’inscription de ma Maison <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ───────── ÉTAPES 1 À 5 AVEC COLONNE DE PROGRESSION LATÉRALE ───────── */
        <div className="grid lg:grid-cols-[270px_1fr] min-h-[600px]">
          {/* Barre latérale des étapes sur grand écran */}
          <aside className="hidden lg:flex flex-col justify-between bg-ink text-white p-8 rounded-l-[28px]">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-saffron text-ink flex items-center justify-center font-editorial italic text-lg font-bold">
                  S
                </span>
                <span className="font-bold text-base">SIKA PRO</span>
              </div>

              <ol className="mt-8 space-y-5">
                {STEPS.map((s, idx) => {
                  const doneStep = idx < step;
                  const activeStep = idx === step;
                  return (
                    <li key={s.title} className="flex items-start gap-3">
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                          doneStep
                            ? 'bg-trust text-white'
                            : activeStep
                            ? 'bg-saffron text-ink'
                            : 'bg-white/10 text-white/50'
                        }`}
                      >
                        {doneStep ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : idx + 1}
                      </span>
                      <div>
                        <div className={`text-sm font-bold ${activeStep ? 'text-white' : doneStep ? 'text-white/80' : 'text-white/45'}`}>
                          {s.title}
                        </div>
                        <div className="text-xs text-white/45">{s.sub}</div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 text-xs text-white/70 leading-relaxed">
              <strong className="text-saffron block mb-1">Besoin d’aide ?</strong>
              Prenez des photos bien éclairées. Vous pourrez modifier vos prestations et tarifs à tout moment depuis votre espace pro.
            </div>
          </aside>

          {/* Contenu de l'étape */}
          <div className="p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pr-12">
                <span className="eyebrow">
                  Étape {step + 1} sur {STEPS.length} · {STEPS[step].title}
                </span>
                <span className="text-xs font-bold text-muted">{Math.round(((step + 1) / STEPS.length) * 100)} %</span>
              </div>

              {step === 0 && (
                <section className="mt-4 animate-fadeUp">
                  <h2 className="text-2xl sm:text-3xl font-extrabold">Identité du responsable</h2>
                  <p className="text-base text-muted mt-1">Tel qu’inscrit sur votre pièce d’identité officielle.</p>
                  <div className="mt-6 grid sm:grid-cols-2 gap-4">
                    <Field label="Prénom(s)" required error={has('firstName') ? 'Requis' : undefined}>
                      <input id="pro-firstname" className="field" placeholder="Koffi" value={d.firstName} onChange={(e) => set('firstName', e.target.value)} />
                    </Field>
                    <Field label="Nom" required error={has('lastName') ? 'Requis' : undefined}>
                      <input id="pro-lastname" className="field" placeholder="Amégah" value={d.lastName} onChange={(e) => set('lastName', e.target.value)} />
                    </Field>
                    <Field label="Civilité" required>
                      <Choice<GenderPersona>
                        cols={2}
                        value={d.gender}
                        onChange={(v) => set('gender', v)}
                        options={[
                          { value: 'femme', label: 'Femme' },
                          { value: 'homme', label: 'Homme' },
                        ]}
                      />
                    </Field>
                    <Field label="Date de naissance" required error={has('birthDate') ? 'Requise' : undefined}>
                      <input id="pro-birth" type="date" className="field" value={d.birthDate} onChange={(e) => set('birthDate', e.target.value)} />
                    </Field>
                    <Field label="Téléphone principal" required error={has('phone') ? 'Numéro invalide' : undefined}>
                      <input id="pro-phone" className="field" inputMode="tel" placeholder="+228 90 00 00 00" value={d.phone} onChange={(e) => set('phone', e.target.value)} />
                    </Field>
                    <Field label="Numéro WhatsApp Clients" hint="Laissez vide si identique">
                      <input id="pro-whatsapp" className="field" inputMode="tel" placeholder="+228 90 00 00 00" value={d.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} />
                    </Field>
                    <Field label="E-mail de connexion" required error={has('email') ? 'E-mail invalide' : undefined} hint="Identifiant de votre Espace Maison">
                      <input id="pro-email" type="email" className="field" placeholder="contact@votre-maison.tg" value={d.email} onChange={(e) => set('email', e.target.value)} />
                    </Field>
                    <Field label="Mot de passe de connexion" required error={has('password') ? '6 caractères minimum' : undefined} hint="Pour vous connecter une fois votre compte validé">
                      <input id="pro-password" type="password" className="field" placeholder="Minimum 6 caractères" value={d.password || ''} onChange={(e) => set('password', e.target.value)} />
                    </Field>
                  </div>
                </section>
              )}

              {step === 1 && (
                <section className="mt-4 animate-fadeUp">
                  <h2 className="text-2xl sm:text-3xl font-extrabold">Votre Maison & Savoir-faire</h2>
                  <p className="text-base text-muted mt-1">Présentez l’identité et l’expertise de votre établissement.</p>
                  <div className="mt-6 space-y-5">
                    <Field label="Discipline" required>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {CAT_OPTIONS.map((opt) => (
                          <Choice<Category> key={opt.value} cols={1} value={d.category} onChange={(v) => set('category', v)} options={[opt]} />
                        ))}
                      </div>
                    </Field>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <Field label="Nom de la Maison / du Studio" required error={has('businessName') ? 'Requis' : undefined}>
                        <input id="pro-business" className="field" placeholder="Ex : Maison Koffi Sartorial" value={d.businessName} onChange={(e) => set('businessName', e.target.value)} />
                      </Field>
                      <Field label="Années d’expérience" required>
                        <input id="pro-years" type="number" min={0} max={60} className="field" value={d.yearsExperience} onChange={(e) => set('yearsExperience', +e.target.value)} />
                      </Field>
                    </div>
                    <Field label="Clientèle accueillie" required>
                      <Choice<GenderTarget>
                        value={d.clientele}
                        onChange={(v) => set('clientele', v)}
                        options={[
                          { value: 'femme', label: 'Femmes' },
                          { value: 'homme', label: 'Hommes' },
                          { value: 'mixte', label: 'Mixte (Femmes & Hommes)' },
                        ]}
                      />
                    </Field>
                    <Field label="Vos spécialités" required error={has('specialties') ? 'Ajoutez au moins une spécialité' : undefined} hint="Tapez une spécialité puis appuyez sur Entrée (ex : Kaba Vlisco, Sénateur, Knotless…)">
                      <div className="field flex flex-wrap gap-2 items-center !py-2.5">
                        {d.specialties.map((s) => (
                          <span key={s} className="inline-flex items-center gap-1.5 bg-ink text-white text-xs font-semibold rounded-full pl-3 pr-2 py-1">
                            {s}
                            <button type="button" onClick={() => set('specialties', d.specialties.filter((x) => x !== s))} className="hover:text-saffron">
                              ×
                            </button>
                          </span>
                        ))}
                        <input
                          id="pro-specialty"
                          className="flex-1 min-w-[160px] outline-none bg-transparent text-base py-1"
                          value={specialtyInput}
                          onChange={(e) => setSpecialtyInput(e.target.value)}
                          onKeyDown={(e) => {
                            if ((e.key === 'Enter' || e.key === ',') && specialtyInput.trim()) {
                              e.preventDefault();
                              if (!d.specialties.includes(specialtyInput.trim())) set('specialties', [...d.specialties, specialtyInput.trim()]);
                              setSpecialtyInput('');
                            }
                          }}
                          onBlur={() => {
                            if (specialtyInput.trim() && !d.specialties.includes(specialtyInput.trim())) set('specialties', [...d.specialties, specialtyInput.trim()]);
                            setSpecialtyInput('');
                          }}
                          placeholder={d.specialties.length ? 'Ajouter une autre…' : 'Ex : Ensemble Sénateur, Kaba & Slit…'}
                        />
                      </div>
                    </Field>
                    <Field label="Tarif d’entrée indicatif (en FCFA)">
                      <input
                        id="pro-price"
                        type="number"
                        step={1000}
                        className="field"
                        value={Math.round((d.basePriceEUR * 655.957) / 1000) * 1000}
                        onChange={(e) => set('basePriceEUR', +e.target.value / 655.957)}
                      />
                    </Field>
                  </div>
                </section>
              )}

              {step === 2 && (
                <section className="mt-4 animate-fadeUp">
                  <h2 className="text-2xl sm:text-3xl font-extrabold">Localisation de l’atelier</h2>
                  <p className="text-base text-muted mt-1">Indispensable pour certifier votre adresse à Lomé.</p>
                  <div className="mt-6 grid sm:grid-cols-2 gap-4">
                    <Field label="Ville" required>
                      <select id="pro-city" className="field" value={d.city} onChange={(e) => set('city', e.target.value)}>
                        {['Lomé', 'Kpalimé', 'Aného', 'Atakpamé', 'Kara', 'Sokodé', 'Tsévié', 'Dapaong'].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Quartier" required error={has('district') ? 'Requis' : undefined}>
                      <input id="pro-district" className="field" placeholder="Ex : Tokoin, Hédzranawoé, Adawlato…" value={d.district} onChange={(e) => set('district', e.target.value)} />
                    </Field>
                    <Field label="Adresse & point de repère" required className="sm:col-span-2" error={has('address') ? 'Requis' : undefined}>
                      <input id="pro-address" className="field" placeholder="Ex : Boulevard du Haho, face à la pharmacie…" value={d.address} onChange={(e) => set('address', e.target.value)} />
                    </Field>
                  </div>

                  <div className={`mt-5 rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center gap-4 ${has('coordinates') ? 'border-danger bg-danger/5' : d.coordinates ? 'border-trust bg-trust-soft' : 'border-line bg-white'}`}>
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${d.coordinates ? 'bg-trust text-white' : 'bg-paper border border-line'}`}>
                      <Crosshair className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-base">Coordonnées GPS de l’établissement</div>
                      <div className="text-sm text-muted">
                        {d.coordinates
                          ? `Point GPS validé : ${d.coordinates.lat}, ${d.coordinates.lng}`
                          : 'Cliquez pour enregistrer la position exacte de votre atelier.'}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button id="pro-gps" type="button" onClick={locate} className={d.coordinates ? 'btn-ghost' : 'btn-ink'}>
                        {gps === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                        {d.coordinates ? 'Actualiser la position' : 'Capturer la position GPS'}
                      </button>
                    </div>
                  </div>

                  <div className="mt-5">
                    <span className="field-label">Photo de votre atelier ou showroom <span className="text-danger">*</span></span>
                    <UploadTile
                      label="Ajouter une photo de l’intérieur de l’atelier"
                      hint="Espace de travail, machines ou fauteuils visibles"
                      value={d.workshopPhoto}
                      onFile={upload('workshopPhoto')}
                      aspect="aspect-[16/7]"
                      error={has('workshopPhoto')}
                      capture
                    />
                  </div>
                </section>
              )}

              {step === 3 && (
                <section className="mt-4 animate-fadeUp">
                  <h2 className="text-2xl sm:text-3xl font-extrabold">Pièces & Qualification</h2>
                  <p className="text-base text-muted mt-1">Ces pièces restent privées et servent uniquement à délivrer votre badge Vérifié.</p>

                  <div className="mt-6 grid sm:grid-cols-2 gap-4">
                    <Field label="Type de document" required>
                      <select id="pro-iddoc" className="field" value={d.idDocType} onChange={(e) => set('idDocType', e.target.value as any)}>
                        <option value="cni">Carte Nationale d’Identité (CNI)</option>
                        <option value="passeport">Passeport</option>
                        <option value="permis">Permis de conduire</option>
                      </select>
                    </Field>
                    <Field label="Numéro du document" required error={has('idNumber') ? 'Requis' : undefined}>
                      <input id="pro-idnumber" className="field" placeholder="TG-..." value={d.idNumber} onChange={(e) => set('idNumber', e.target.value.toUpperCase())} />
                    </Field>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <UploadTile label="Pièce — Recto" hint="Face avec photo" value={d.idFront} onFile={upload('idFront')} error={has('idFront')} />
                    {d.idDocType !== 'passeport' ? (
                      <UploadTile label="Pièce — Verso" hint="Dos de la carte" value={d.idBack} onFile={upload('idBack')} error={has('idBack')} />
                    ) : (
                      <div className="aspect-[4/3] rounded-2xl bg-white border border-line flex items-center justify-center text-sm text-muted p-4 text-center">
                        Aucun verso requis pour un passeport
                      </div>
                    )}
                  </div>

                  <div className="mt-5 grid sm:grid-cols-2 gap-4">
                    <div>
                      <span className="field-label">Portrait / Selfie du maître d’atelier <span className="text-danger">*</span></span>
                      <UploadTile label="Votre portrait" hint="Visage bien éclairé" value={d.portrait} onFile={upload('portrait')} aspect="aspect-[4/3]" error={has('portrait')} />
                    </div>
                    <div>
                      <span className="field-label">Diplôme ou Attestation <span className="text-danger">*</span></span>
                      <UploadTile label="Diplôme / Certificat" hint="Photo ou PDF" accept="image/*,application/pdf" value={d.diploma} onFile={upload('diploma')} aspect="aspect-[4/3]" error={has('diploma')} />
                    </div>
                  </div>

                  <div className="mt-4 grid sm:grid-cols-2 gap-4">
                    <Field label="Intitulé du diplôme / certificat" required error={has('diplomaTitle') ? 'Requis' : undefined}>
                      <input id="pro-diploma-title" className="field" placeholder="Ex : Brevet de Maîtrise Couture" value={d.diplomaTitle} onChange={(e) => set('diplomaTitle', e.target.value)} />
                    </Field>
                    <Field label="École / Chambre des Métiers">
                      <input id="pro-diploma-school" className="field" placeholder="Ex : Chambre Régionale de Métiers de Lomé" value={d.diplomaSchool} onChange={(e) => set('diplomaSchool', e.target.value)} />
                    </Field>
                  </div>
                </section>
              )}

              {step === 4 && (
                <section className="mt-4 animate-fadeUp">
                  <h2 className="text-2xl sm:text-3xl font-extrabold">Validation finale</h2>
                  <p className="text-base text-muted mt-1">Vérifiez le récapitulatif de votre Maison avant envoi.</p>

                  <div className="mt-6 card overflow-hidden">
                    <div className="p-6 flex items-center gap-4">
                      {d.portrait && <img src={d.portrait} className="w-16 h-16 rounded-2xl object-cover" alt="" />}
                      <div>
                        <div className="font-extrabold text-xl">{d.businessName}</div>
                        <div className="text-sm text-muted">
                          {d.firstName} {d.lastName} · {CAT_OPTIONS.find((c) => c.value === d.category)?.label} · {d.district}, {d.city}
                        </div>
                      </div>
                    </div>
                    <dl className="grid grid-cols-2 sm:grid-cols-4 border-t border-line text-sm">
                      {[
                        ['Pièce', d.idDocType.toUpperCase()],
                        ['Expérience', `${d.yearsExperience} ans`],
                        ['Diplôme', d.diplomaTitle],
                        ['GPS', d.coordinates ? 'Validé ✓' : '—'],
                      ].map(([k, v]) => (
                        <div key={k} className="p-4 border-r border-line last:border-r-0">
                          <dt className="text-xs text-muted">{k}</dt>
                          <dd className="font-bold truncate mt-0.5">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  <label className={`mt-5 flex gap-3.5 items-start rounded-2xl border p-5 cursor-pointer ${has('consent') ? 'border-danger bg-danger/5' : 'border-line bg-white'}`}>
                    <input id="pro-consent" type="checkbox" className="mt-1 w-5 h-5 accent-ink" checked={d.consent} onChange={(e) => set('consent', e.target.checked)} />
                    <span className="text-sm sm:text-base text-ink-2 leading-relaxed">
                      Je certifie l’exactitude des informations et documents fournis, et j’engage ma Maison à respecter la charte SIKA (ponctualité des rendez-vous, qualité des finitions, transparence des tarifs).
                    </span>
                  </label>
                </section>
              )}
            </div>

            {/* Barre de navigation bas de formulaire */}
            <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-6">
              <button type="button" onClick={() => setStep((s) => s - 1)} className="btn-ghost">
                <ArrowLeft className="w-4 h-4" /> Retour
              </button>
              {step < 4 ? (
                <button id="apply-next" type="button" onClick={next} className="btn-ink">
                  Étape suivante <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button id="apply-submit" type="button" onClick={submit} disabled={submitting} className="btn-saffron">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Soumettre mon dossier au Comité SIKA
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </Sheet>
  );
};
