import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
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
import { Choice, Field, Sheet, Stepper, UploadTile } from './ui';
import { fileToDataUrl, uid } from '../utils/storage';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (app: ProviderApplication) => void;
}

const STEPS = ['Identité', 'Activité', 'Lieu de travail', 'Pièces justificatives', 'Vérification'];

const CAT_OPTIONS: { value: Category; label: string; sub: string; icon: React.ReactNode }[] = [
  { value: 'couture', label: 'Couture', sub: 'Tailleur, styliste', icon: <Scissors className="w-5 h-5" /> },
  { value: 'coiffure', label: 'Coiffure', sub: 'Tresses, salon', icon: <Sparkles className="w-5 h-5" /> },
  { value: 'maquillage', label: 'Maquillage', sub: 'Make-up artist', icon: <Brush className="w-5 h-5" /> },
  { value: 'barbier', label: 'Barbier', sub: 'Coupe, barbe', icon: <Scissors className="w-5 h-5 -scale-x-100" /> },
];

const empty = (): Omit<ProviderApplication, 'id' | 'createdAt' | 'status'> => ({
  firstName: '',
  lastName: '',
  gender: 'femme',
  birthDate: '',
  phone: '',
  whatsapp: '',
  email: '',
  businessName: '',
  category: 'couture',
  clientele: 'mixte',
  yearsExperience: 3,
  bio: '',
  specialties: [],
  basePriceEUR: 15,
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
  const [step, setStep] = useState(-1); // -1 = intro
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
    ].filter(Boolean) as string[],
    1: [!d.businessName.trim() && 'businessName', d.bio.trim().length < 40 && 'bio', d.specialties.length === 0 && 'specialties'].filter(Boolean) as string[],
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
    if (!navigator.geolocation) {
      setGps('error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        set('coordinates', { lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) });
        setGps('ok');
      },
      () => setGps('error'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const submit = () => {
    setTried(true);
    if (!d.consent) return;
    setSubmitting(true);
    setTimeout(() => {
      const app: ProviderApplication = { ...d, id: uid('dos'), createdAt: new Date().toISOString(), status: 'en_attente_examen' };
      onSubmit(app);
      setDone(app);
      setSubmitting(false);
    }, 1400);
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
    <Sheet open={open} onClose={close} size="lg" label="Devenir prestataire">
      {/* ───────── SUCCESS ───────── */}
      {done ? (
        <div className="p-6 sm:p-12 text-center">
          <div className="mx-auto w-20 h-20 rounded-full bg-trust text-white flex items-center justify-center animate-fadeUp">
            <Send className="w-8 h-8" />
          </div>
          <h2 className="mt-6 text-3xl sm:text-4xl font-extrabold animate-fadeUp delay-1">Dossier bien reçu, {done.firstName}.</h2>
          <p className="mt-3 text-muted max-w-md mx-auto animate-fadeUp delay-2">
            Votre demande a été transmise au comité de sélection SIKA. L’inspection prend <strong className="text-ink">2 à 3 jours ouvrés</strong>.
            Vous recevrez une notification dès la décision pour ouvrir votre Maison sur SIKA.
          </p>

          <div className="mt-8 card p-5 text-left max-w-md mx-auto animate-fadeUp delay-3">
            <div className="text-xs text-muted">Référence du dossier</div>
            <div className="font-mono font-bold text-lg">{done.id.toUpperCase()}</div>
            <ol className="mt-5 space-y-4">
              {[
                { t: 'Dossier soumis', s: 'Aujourd’hui', on: true },
                { t: 'Analyse des documents & du lieu', s: 'Sous 48 à 72 h', on: false },
                { t: 'Validation & ouverture de votre espace pro', s: 'Notification envoyée', on: false },
              ].map((x, i) => (
                <li key={i} className="flex gap-3">
                  <span className={`mt-0.5 w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-bold ${x.on ? 'bg-trust text-white' : 'bg-paper border border-line text-muted'}`}>
                    {x.on ? '✓' : i + 1}
                  </span>
                  <div>
                    <div className="text-sm font-semibold">{x.t}</div>
                    <div className="text-xs text-muted">{x.s}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <button onClick={close} className="btn-ink mt-8">
            Compris
          </button>
        </div>
      ) : step === -1 ? (
        /* ───────── INTRO TYPOGRAPHIQUE (SANS PHOTO IA) ───────── */
        <div className="grid md:grid-cols-[1fr_1.15fr]">
          <div className="relative hidden md:flex flex-col justify-between min-h-[560px] bg-ink text-white p-10 rounded-l-[28px] overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-saffron">
                <ShieldCheck className="w-4 h-4" /> Label SIKA Lomé
              </span>
              <span className="font-mono text-xs text-white/40">ÉDITION 228</span>
            </div>

            <div className="my-auto py-8">
              <p className="font-editorial italic text-3xl text-saffron">L’Or du savoir-faire.</p>
              <div className="mt-3 text-6xl font-black tracking-tight leading-[0.95]">
                1 maison
                <br />
                sur 3
              </div>
              <p className="text-white/70 text-sm mt-4 leading-relaxed max-w-xs">
                est retenue après contrôle de l’atelier à Lomé. Ce standard exigeant garantit à votre maison une clientèle qualifiée et fidèle.
              </p>
            </div>

            <div className="pt-6 border-t border-white/10 grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="font-bold text-white">0% commission</div>
                <div className="text-white/50 mt-0.5">Encaissement direct T-Money / Flooz</div>
              </div>
              <div>
                <div className="font-bold text-white">Scanner Morpho IA</div>
                <div className="text-white/50 mt-0.5">Mensurations clients avant RDV</div>
              </div>
            </div>
          </div>
          <div className="p-6 sm:p-10">
            <p className="eyebrow">Cercle des Maisons & Studios SIKA</p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold leading-[1.05]">
              Élevez votre atelier au rang de <span className="font-editorial italic font-normal">Maison Vérifiée.</span>
            </h2>
            <p className="mt-3 text-muted">
              Chaque maison partenaire est auditée avant publication. Les clients savent qu’ils peuvent vous confier leurs étoffes précieuses, leur coiffure et leurs grands événements.
            </p>
            <ul className="mt-7 space-y-4">
              {[
                { i: <BadgeCheck className="w-5 h-5" />, t: 'Pièce d’identité + photo de vous', s: 'CNI, passeport ou permis' },
                { i: <MapPin className="w-5 h-5" />, t: 'Localisation & photo de l’atelier', s: 'Position GPS du lieu de travail' },
                { i: <FileCheck2 className="w-5 h-5" />, t: 'Diplôme ou attestation de formation', s: 'CAP, certificat, attestation de maître' },
                { i: <Clock className="w-5 h-5" />, t: 'Réponse sous 2 à 3 jours', s: 'Notification à chaque étape' },
              ].map((x, k) => (
                <li key={k} className="flex gap-3.5">
                  <span className="w-10 h-10 rounded-xl bg-white border border-line flex items-center justify-center shrink-0">{x.i}</span>
                  <div>
                    <div className="font-semibold text-sm">{x.t}</div>
                    <div className="text-xs text-muted">{x.s}</div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center gap-2 text-xs text-muted">
              <Lock className="w-3.5 h-3.5" /> Vos documents sont chiffrés et uniquement visibles par l’équipe de vérification.
            </div>
            <button id="apply-start" onClick={() => setStep(0)} className="btn-ink w-full mt-5">
              Commencer ma demande · 8 min <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* ───────── STEPS ───────── */
        <div className="p-6 sm:p-10">
          <div className="pr-12">
            <Stepper steps={STEPS} current={step} />
          </div>

          {step === 0 && (
            <section className="mt-8 animate-fadeUp">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Qui êtes-vous ?</h2>
              <p className="text-sm text-muted mt-1">Tel qu’inscrit sur votre pièce d’identité.</p>
              <div className="mt-6 grid sm:grid-cols-2 gap-4">
                <Field label="Prénom(s)" required error={has('firstName') ? 'Requis' : undefined}>
                  <input id="pro-firstname" className="field" value={d.firstName} onChange={(e) => set('firstName', e.target.value)} />
                </Field>
                <Field label="Nom" required error={has('lastName') ? 'Requis' : undefined}>
                  <input id="pro-lastname" className="field" value={d.lastName} onChange={(e) => set('lastName', e.target.value)} />
                </Field>
                <Field label="Sexe" required>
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
                <Field label="Téléphone" required error={has('phone') ? 'Numéro invalide' : undefined}>
                  <input id="pro-phone" className="field" inputMode="tel" placeholder="+228 90 00 00 00" value={d.phone} onChange={(e) => set('phone', e.target.value)} />
                </Field>
                <Field label="WhatsApp" hint="Laissez vide si identique au téléphone">
                  <input id="pro-whatsapp" className="field" inputMode="tel" placeholder="+228 90 00 00 00" value={d.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} />
                </Field>
                <Field label="E-mail" required className="sm:col-span-2" error={has('email') ? 'E-mail invalide' : undefined} hint="Pour recevoir la décision de vérification">
                  <input id="pro-email" type="email" className="field" placeholder="vous@exemple.com" value={d.email} onChange={(e) => set('email', e.target.value)} />
                </Field>
              </div>
            </section>
          )}

          {step === 1 && (
            <section className="mt-8 animate-fadeUp">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Votre activité</h2>
              <p className="text-sm text-muted mt-1">Ce que verront les clients sur votre profil.</p>
              <div className="mt-6 space-y-5">
                <Field label="Métier" required>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <Choice<Category> cols={1} value={d.category} onChange={(v) => set('category', v)} options={[CAT_OPTIONS[0]]} />
                    <Choice<Category> cols={1} value={d.category} onChange={(v) => set('category', v)} options={[CAT_OPTIONS[1]]} />
                    <Choice<Category> cols={1} value={d.category} onChange={(v) => set('category', v)} options={[CAT_OPTIONS[2]]} />
                    <Choice<Category> cols={1} value={d.category} onChange={(v) => set('category', v)} options={[CAT_OPTIONS[3]]} />
                  </div>
                </Field>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Nom de l’atelier / salon" required error={has('businessName') ? 'Requis' : undefined}>
                    <input id="pro-business" className="field" placeholder="Atelier Mawuli Couture" value={d.businessName} onChange={(e) => set('businessName', e.target.value)} />
                  </Field>
                  <Field label="Années d’expérience" required>
                    <input id="pro-years" type="number" min={0} max={60} className="field" value={d.yearsExperience} onChange={(e) => set('yearsExperience', +e.target.value)} />
                  </Field>
                </div>
                <Field label="Clientèle" required>
                  <Choice<GenderTarget>
                    value={d.clientele}
                    onChange={(v) => set('clientele', v)}
                    options={[
                      { value: 'femme', label: 'Femmes' },
                      { value: 'homme', label: 'Hommes' },
                      { value: 'mixte', label: 'Mixte' },
                    ]}
                  />
                </Field>
                <Field label="Spécialités" required error={has('specialties') ? 'Ajoutez au moins une spécialité' : undefined} hint="Appuyez sur Entrée pour ajouter (ex : Bazin brodé, Knotless braids…)">
                  <div className="field flex flex-wrap gap-2 items-center !py-2.5">
                    {d.specialties.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1 bg-ink text-white text-xs font-semibold rounded-full pl-3 pr-1.5 py-1">
                        {s}
                        <button type="button" onClick={() => set('specialties', d.specialties.filter((x) => x !== s))} className="w-4 h-4 rounded-full hover:bg-white/20">
                          ×
                        </button>
                      </span>
                    ))}
                    <input
                      id="pro-specialty"
                      className="flex-1 min-w-[140px] outline-none bg-transparent text-[15px] py-1"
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
                      placeholder={d.specialties.length ? '' : 'Tapez une spécialité…'}
                    />
                  </div>
                </Field>
                <Field label="Présentation" required error={has('bio') ? `40 caractères minimum (${d.bio.trim().length}/40)` : undefined} hint={`${d.bio.length}/400`}>
                  <textarea
                    id="pro-bio"
                    rows={4}
                    maxLength={400}
                    className="field resize-none"
                    placeholder="Votre parcours, votre style, ce qui vous rend unique…"
                    value={d.bio}
                    onChange={(e) => set('bio', e.target.value)}
                  />
                </Field>
                <Field label="Prix de départ (en FCFA)" hint="Prix minimum d’une prestation, affiché sur votre profil">
                  <input
                    id="pro-price"
                    type="number"
                    step={500}
                    className="field"
                    value={Math.round((d.basePriceEUR * 655.957) / 500) * 500}
                    onChange={(e) => set('basePriceEUR', +e.target.value / 655.957)}
                  />
                </Field>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="mt-8 animate-fadeUp">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Votre lieu de travail</h2>
              <p className="text-sm text-muted mt-1">Nous vérifions que l’atelier existe. Les clients voient le quartier, pas l’adresse exacte, avant réservation.</p>
              <div className="mt-6 grid sm:grid-cols-2 gap-4">
                <Field label="Ville" required>
                  <select id="pro-city" className="field" value={d.city} onChange={(e) => set('city', e.target.value)}>
                    {['Lomé', 'Kara', 'Sokodé', 'Kpalimé', 'Atakpamé', 'Aného', 'Tsévié', 'Dapaong'].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Quartier" required error={has('district') ? 'Requis' : undefined}>
                  <input id="pro-district" className="field" placeholder="Bè, Tokoin, Adidogomé…" value={d.district} onChange={(e) => set('district', e.target.value)} />
                </Field>
                <Field label="Adresse / repère" required className="sm:col-span-2" error={has('address') ? 'Requis' : undefined} hint="Ex : Rue 125, à côté de la pharmacie du Marché">
                  <input id="pro-address" className="field" value={d.address} onChange={(e) => set('address', e.target.value)} />
                </Field>
              </div>

              <div className={`mt-5 rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 ${has('coordinates') ? 'border-danger bg-danger/5' : d.coordinates ? 'border-trust bg-trust-soft' : 'border-line bg-white'}`}>
                <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${d.coordinates ? 'bg-trust text-white' : 'bg-paper border border-line'}`}>
                  <Crosshair className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-sm">Position GPS de l’atelier</div>
                  <div className="text-xs text-muted">
                    {d.coordinates
                      ? `Position enregistrée : ${d.coordinates.lat}, ${d.coordinates.lng}`
                      : gps === 'error'
                      ? 'Impossible d’obtenir la position. Autorisez la localisation et réessayez sur place.'
                      : 'Faites-le depuis votre atelier pour une position exacte.'}
                  </div>
                </div>
                <button id="pro-gps" type="button" onClick={locate} className={d.coordinates ? 'btn-ghost' : 'btn-ink'}>
                  {gps === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                  {d.coordinates ? 'Actualiser' : 'Me localiser'}
                </button>
              </div>
              {gps === 'error' && !d.coordinates && (
                <button type="button" onClick={() => set('coordinates', { lat: 6.1375, lng: 1.2123 })} className="mt-2 text-xs underline text-muted">
                  Utiliser une position approximative (démo)
                </button>
              )}

              <div className="mt-5">
                <span className="field-label">Photo du lieu de travail <span className="text-danger">*</span></span>
                <UploadTile
                  label="Photo de l’atelier / du salon"
                  hint="Vue d’ensemble, bien éclairée, avec vos machines ou postes de travail"
                  value={d.workshopPhoto}
                  onFile={upload('workshopPhoto')}
                  aspect="aspect-[16/8]"
                  error={has('workshopPhoto')}
                  capture
                />
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="mt-8 animate-fadeUp">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Pièces justificatives</h2>
              <p className="text-sm text-muted mt-1">Photos nettes, sans reflet, les 4 coins visibles.</p>

              <div className="mt-6 grid sm:grid-cols-2 gap-4">
                <Field label="Type de pièce" required>
                  <select id="pro-iddoc" className="field" value={d.idDocType} onChange={(e) => set('idDocType', e.target.value as any)}>
                    <option value="cni">Carte nationale d’identité</option>
                    <option value="passeport">Passeport</option>
                    <option value="permis">Permis de conduire</option>
                  </select>
                </Field>
                <Field label="Numéro de la pièce" required error={has('idNumber') ? 'Requis' : undefined}>
                  <input id="pro-idnumber" className="field" value={d.idNumber} onChange={(e) => set('idNumber', e.target.value.toUpperCase())} />
                </Field>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <UploadTile label="Recto" hint="Face avec photo" value={d.idFront} onFile={upload('idFront')} error={has('idFront')} />
                {d.idDocType !== 'passeport' ? (
                  <UploadTile label="Verso" hint="Face arrière" value={d.idBack} onFile={upload('idBack')} error={has('idBack')} />
                ) : (
                  <div className="aspect-[4/3] rounded-2xl bg-white border border-line flex items-center justify-center text-xs text-muted p-4 text-center">Pas de verso pour un passeport</div>
                )}
              </div>

              <div className="mt-6 grid sm:grid-cols-[200px_1fr] gap-5 items-start">
                <div>
                  <span className="field-label">Photo de vous <span className="text-danger">*</span></span>
                  <UploadTile label="Selfie" hint="Visage dégagé, fond neutre" value={d.portrait} onFile={upload('portrait')} aspect="aspect-square" error={has('portrait')} />
                </div>
                <div className="rounded-2xl bg-white border border-line p-4 text-sm">
                  <div className="font-semibold">Pourquoi un selfie ?</div>
                  <p className="text-muted text-xs mt-1 leading-relaxed">
                    Nous le comparons à la photo de votre pièce d’identité. Il deviendra aussi votre photo de profil une fois validé.
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <span className="field-label">Diplôme / attestation de formation <span className="text-danger">*</span></span>
                <div className="grid sm:grid-cols-2 gap-4 mb-3">
                  <input id="pro-diploma-title" className={`field ${has('diplomaTitle') ? '!border-danger' : ''}`} placeholder="Intitulé (ex : CAP Couture)" value={d.diplomaTitle} onChange={(e) => set('diplomaTitle', e.target.value)} />
                  <input id="pro-diploma-school" className="field" placeholder="Établissement / maître d’apprentissage" value={d.diplomaSchool} onChange={(e) => set('diplomaSchool', e.target.value)} />
                </div>
                <UploadTile label="Diplôme" hint="Photo ou PDF du diplôme / attestation" accept="image/*,application/pdf" value={d.diploma} onFile={upload('diploma')} aspect="aspect-[16/6]" error={has('diploma')} />
              </div>
            </section>
          )}

          {step === 4 && (
            <section className="mt-8 animate-fadeUp">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Tout est bon ?</h2>
              <p className="text-sm text-muted mt-1">Relisez avant envoi à l’équipe de vérification.</p>

              <div className="mt-6 card overflow-hidden">
                <div className="relative h-36">
                  {d.workshopPhoto && <img src={d.workshopPhoto} className="absolute inset-0 w-full h-full object-cover" alt="" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                </div>
                <div className="px-5 pb-5 -mt-10 relative flex items-end gap-4">
                  {d.portrait && <img src={d.portrait} className="w-20 h-20 rounded-2xl object-cover ring-4 ring-white" alt="" />}
                  <div className="pb-1">
                    <div className="font-extrabold text-lg leading-tight">{d.businessName}</div>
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
                    ['GPS', d.coordinates ? 'Enregistré' : '—'],
                  ].map(([k, v]) => (
                    <div key={k} className="p-4 border-r border-line last:border-r-0">
                      <dt className="text-xs text-muted">{k}</dt>
                      <dd className="font-semibold truncate">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <label className={`mt-5 flex gap-3 items-start rounded-2xl border p-4 cursor-pointer ${has('consent') ? 'border-danger bg-danger/5' : 'border-line bg-white'}`}>
                <input id="pro-consent" type="checkbox" className="mt-1 w-4 h-4 accent-ink" checked={d.consent} onChange={(e) => set('consent', e.target.checked)} />
                <span className="text-sm text-ink-2 leading-relaxed">
                  Je certifie l’exactitude des informations et documents fournis, et j’accepte qu’ils soient examinés par le comité SIKA. Je m’engage à respecter la charte d’excellence (délais, finitions, transparence des tarifs).
                </span>
              </label>

              <div className="mt-4 flex items-center gap-2 text-xs text-muted">
                <ShieldCheck className="w-4 h-4 text-trust" /> Analyse sous 2 à 3 jours ouvrés. Notification envoyée à chaque étape.
              </div>
            </section>
          )}

          {/* nav */}
          <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
            <button onClick={() => setStep((s) => s - 1)} className="btn-ghost">
              <ArrowLeft className="w-4 h-4" /> Retour
            </button>
            {step < 4 ? (
              <button id="apply-next" onClick={next} className="btn-ink">
                Continuer <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button id="apply-submit" onClick={submit} disabled={submitting} className="btn-saffron">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {submitting ? 'Envoi sécurisé…' : 'Envoyer mon dossier'}
              </button>
            )}
          </div>
        </div>
      )}
    </Sheet>
  );
};
