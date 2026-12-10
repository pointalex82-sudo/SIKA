import React, { useMemo, useState } from 'react';
import { Brush, Check, CheckCircle2, MapPin, Scissors, ShieldCheck, Sparkles } from 'lucide-react';
import { Category, ProviderApplication } from '../types';
import { Field, Sheet, UploadTile } from './ui';
import { GoogleButton } from './GoogleButton';
import { signInWithGoogle } from '../services/firebase';
import { fileToDataUrl, uid } from '../utils/storage';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (app: ProviderApplication) => void;
}

const CAT_OPTIONS: { value: Category; label: string; icon: React.ReactNode }[] = [
  { value: 'couture', label: 'Couture', icon: <Scissors className="w-4 h-4" /> },
  { value: 'coiffure', label: 'Coiffure', icon: <Sparkles className="w-4 h-4" /> },
  { value: 'maquillage', label: 'Make-up', icon: <Brush className="w-4 h-4" /> },
  { value: 'barbier', label: 'Barbier', icon: <Scissors className="w-4 h-4 -scale-x-100" /> },
];

const LOME_DISTRICTS = ['Tokoin', 'Hédzranawoé', 'Nyékonakpoè', 'Bè', 'Agoè', 'Kégué', 'Adidogomé', 'Baguida'];

const DEFAULT_SPECIALTIES: Record<Category, string[]> = {
  couture: ['Sur-mesure', 'Kaba & Sénateur'],
  coiffure: ['Tresses & Knotless', 'Soin Capillaire'],
  maquillage: ['Make-up Mariée', 'Glow Éditorial'],
  barbier: ['Dégradé Précision', 'Sculpture Barbe'],
};

const XOF = 655.957;

export const ProviderApplicationFlow: React.FC<Props> = ({ open, onClose, onSubmit }) => {
  const [category, setCategory] = useState<Category>('couture');
  const [businessName, setBusinessName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('Tokoin');
  const [address, setAddress] = useState('');
  const [bio, setBio] = useState('');
  const [basePriceFCFA, setBasePriceFCFA] = useState(15000);
  const [portrait, setPortrait] = useState('');
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState<ProviderApplication | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);

  const handlePrefillGoogle = async () => {
    setGoogleLoading(true);
    setGoogleNotice(null);
    try {
      const info = await signInWithGoogle();
      if (info) {
        if (info.email) setEmail(info.email);
        if (info.displayName && !firstName.trim()) setFirstName(info.displayName);
        if (info.photoURL && !portrait) setPortrait(info.photoURL);
      }
    } catch (err: any) {
      if (err?.message === 'FIREBASE_NOT_CONFIGURED') {
        setGoogleNotice('Ajoutez vos clés Firebase (VITE_FIREBASE_*) dans .env ou Vercel pour activer Google.');
      } else if (err?.code !== 'auth/popup-closed-by-user') {
        setGoogleNotice('Impossible de pré-remplir avec Google pour le moment.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const checks = useMemo(() => {
    const businessOk = businessName.trim().length >= 2;
    const ownerOk = firstName.trim().length >= 2;
    const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
    const phoneOk = phone.replace(/\D/g, '').length >= 6;
    const locationOk = district.trim().length >= 2 && address.trim().length >= 3;
    const bioOk = bio.trim().length >= 10;
    const items = [
      { key: 'business', label: 'Nom de la Maison', ok: businessOk },
      { key: 'owner', label: 'Nom du responsable', ok: ownerOk },
      { key: 'email', label: 'Adresse e-mail', ok: emailOk },
      { key: 'phone', label: 'Téléphone / WhatsApp', ok: phoneOk },
      { key: 'location', label: 'Quartier & adresse', ok: locationOk },
      { key: 'bio', label: 'Description', ok: bioOk },
    ];
    const completed = items.filter((i) => i.ok).length;
    return {
      businessOk,
      ownerOk,
      emailOk,
      phoneOk,
      locationOk,
      bioOk,
      items,
      completed,
      total: items.length,
      allComplete: completed === items.length,
    };
  }, [businessName, firstName, email, phone, district, address, bio]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!checks.allComplete) return;

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const parts = firstName.trim().split(/\s+/);
    const fName = parts[0] || firstName.trim();
    const lName = parts.slice(1).join(' ');

    const app: ProviderApplication = {
      id: uid('dos'),
      createdAt: new Date().toISOString(),
      status: 'verifie',
      firstName: fName,
      lastName: lName,
      gender: 'femme',
      birthDate: '',
      phone: cleanPhone,
      whatsapp: cleanPhone.replace(/\D/g, ''),
      email: cleanEmail,
      businessName: businessName.trim(),
      category,
      clientele: 'mixte',
      yearsExperience: 2,
      bio: bio.trim(),
      specialties: DEFAULT_SPECIALTIES[category],
      basePriceEUR: Math.max(1, Math.round((basePriceFCFA / XOF) * 100) / 100),
      city: 'Lomé',
      district: district.trim(),
      address: address.trim(),
      portrait,
    };

    onSubmit(app);
    setDone(app);
  };

  const close = () => {
    onClose();
    if (done) {
      setDone(null);
      setBusinessName('');
      setFirstName('');
      setEmail('');
      setPhone('');
      setDistrict('Tokoin');
      setAddress('');
      setBio('');
      setBasePriceFCFA(15000);
      setPortrait('');
      setCategory('couture');
      setTried(false);
    }
  };

  const progressPct = Math.round((checks.completed / checks.total) * 100);

  return (
    <Sheet open={open} onClose={close} size="xl" label="Inscription Maison Partenaire SIKA">
      {done ? (
        <div className="p-7 sm:p-12 text-center max-w-lg mx-auto">
          <div className="mx-auto w-20 h-20 rounded-full bg-[#232426] text-[#D8C194] flex items-center justify-center border border-[#B5945B]/40">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <span className="inline-flex items-center gap-1.5 mt-5 px-3.5 py-1 rounded-full bg-[#EAEAE6] border border-[#DCDCD6] text-xs font-bold text-[#1E1F21]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#B5945B]" /> Validation automatique effectuée
          </span>
          <h2 className="mt-3 text-3xl font-extrabold text-[#1E1F21]">Maison publiée, {done.firstName} !</h2>
          <p className="mt-2.5 text-base text-[#66686D] leading-relaxed">
            Toutes vos informations sont complètes : <strong className="text-[#1E1F21]">{done.businessName}</strong> est
            validée automatiquement et immédiatement visible sur SIKA.
          </p>
          <div className="mt-6 card p-5 text-left text-sm space-y-2">
            <div className="flex justify-between gap-2">
              <span className="text-[#66686D]">Maison</span>
              <strong className="text-[#1E1F21] text-right">{done.businessName}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#66686D]">Identifiant</span>
              <strong className="text-[#1E1F21] text-right truncate">{done.email}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#66686D]">Localisation</span>
              <strong className="text-[#1E1F21] text-right">{done.district}, Lomé</strong>
            </div>
            <div className="flex justify-between gap-2 pt-2 border-t border-line">
              <span className="text-[#66686D]">Statut</span>
              <strong className="text-[#9B7D48]">Validée automatiquement ✓</strong>
            </div>
          </div>
          <button onClick={close} className="btn-ink mt-7 w-full sm:w-auto">
            Ouvrir mon espace & aperçu Pro
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[0.78fr_1.22fr]">
          {/* Colonne gauche éditoriale */}
          <div className="hidden lg:flex flex-col justify-between bg-[#232426] text-white p-8 xl:p-10 rounded-l-[28px]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-lg bg-[#B5945B] text-white flex items-center justify-center font-editorial italic text-xl font-bold">
                  S
                </span>
                <span className="font-extrabold text-lg tracking-tight">SIKA PRO</span>
              </div>

              <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-[#D8C194]">
                Validation Automatique
              </p>
              <h3 className="mt-2 text-3xl font-extrabold leading-tight">
                Renseignez votre fiche, publication{' '}
                <span className="font-editorial italic font-normal text-[#D8C194]">immédiate.</span>
              </h3>
              <p className="mt-4 text-sm text-white/75 leading-relaxed">
                Dès que toutes les informations de votre Maison sont renseignées, votre compte est validé automatiquement
                sans délai ni mot de passe.
              </p>

              {/* Checklist dynamique */}
              <div className="mt-7 space-y-2.5">
                {checks.items.map((item) => (
                  <div key={item.key} className="flex items-center gap-2.5 text-sm">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        item.ok
                          ? 'bg-[#B5945B] text-white'
                          : 'bg-white/10 text-white/40 border border-white/15'
                      }`}
                    >
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                    <span className={item.ok ? 'text-white font-medium' : 'text-white/55'}>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-white/10 text-xs text-white/65 space-y-1">
              <div className="font-bold text-[#D8C194]">Aperçu Bureau & Téléphone inclus</div>
              <div>Visualisez en direct le rendu de votre fiche sur ordinateur et smartphone dans votre espace Pro.</div>
            </div>
          </div>

          {/* Formulaire complet */}
          <form onSubmit={submit} className="p-5 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pr-10">
                <span className="eyebrow text-[#B5945B]">Inscription Prestataire · Sans mot de passe</span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${
                    checks.allComplete
                      ? 'bg-[#232426] text-[#D8C194] border-[#232426]'
                      : 'bg-[#EAEAE6] text-[#3A3C40] border-[#DCDCD6]'
                  }`}
                >
                  {checks.allComplete ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" /> Validation auto prête
                    </>
                  ) : (
                    `${checks.completed}/${checks.total} renseignés`
                  )}
                </span>
              </div>

              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E1F21]">
                Inscrire ma Maison
              </h2>

              {/* Barre de progression auto-validation */}
              <div className="mt-3">
                <div className="h-1.5 w-full rounded-full bg-[#EAEAE6] overflow-hidden">
                  <div
                    className="h-full bg-[#B5945B] transition-all duration-300 rounded-full"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-[#66686D]">
                  {checks.allComplete
                    ? 'Toutes les informations sont renseignées : votre Maison sera validée et publiée automatiquement.'
                    : 'Complétez les informations ci-dessous pour déclencher la validation automatique immédiate.'}
                </p>
              </div>

              {/* Pré-remplissage rapide avec Google */}
              <div className="mt-4 space-y-2">
                <GoogleButton
                  label="Pré-remplir avec Google"
                  loading={googleLoading}
                  onClick={() => void handlePrefillGoogle()}
                  className="!py-2.5 !text-sm"
                />
                {googleNotice && (
                  <p className="text-xs text-[#66686D] bg-[#EAEAE6] border border-[#DCDCD6] rounded-xl px-3 py-2">
                    {googleNotice}
                  </p>
                )}
              </div>

              {/* Catégorie */}
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCategory(opt.value)}
                    className={`chip justify-center !px-3 !py-2.5 ${category === opt.value ? 'chip-active' : ''}`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>

              <div className="mt-5 grid sm:grid-cols-2 gap-4">
                <Field
                  label="Nom de la Maison / Atelier"
                  required
                  error={tried && !checks.businessOk ? 'Indiquez le nom de votre Maison' : undefined}
                >
                  <input
                    id="pro-business"
                    className="field"
                    placeholder="Ex : Maison Koffi Couture"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                  />
                </Field>

                <Field
                  label="Prénom & Nom du responsable"
                  required
                  error={tried && !checks.ownerOk ? 'Indiquez votre nom' : undefined}
                >
                  <input
                    id="pro-owner"
                    className="field"
                    placeholder="Ex : Afi Mensah"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </Field>

                <Field
                  label="Adresse e-mail"
                  required
                  error={tried && !checks.emailOk ? 'Adresse e-mail invalide' : undefined}
                >
                  <input
                    id="pro-email"
                    type="email"
                    className="field"
                    placeholder="contact@votre-maison.tg"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </Field>

                <Field
                  label="Téléphone / WhatsApp"
                  required
                  error={tried && !checks.phoneOk ? 'Numéro de téléphone requis' : undefined}
                >
                  <input
                    id="pro-phone"
                    type="tel"
                    className="field"
                    placeholder="+228 90 00 00 00"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </Field>

                <Field label="Quartier à Lomé" required>
                  <select
                    id="pro-district"
                    className="field"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                  >
                    {LOME_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Adresse / Repère précis"
                  required
                  error={tried && !checks.locationOk ? 'Précisez votre adresse ou repère' : undefined}
                >
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#B5945B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="pro-address"
                      className="field !pl-10"
                      placeholder="Ex : Boulevard du Haho, près de…"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </div>
                </Field>

                <Field
                  label="Présentation de votre savoir-faire"
                  required
                  className="sm:col-span-2"
                  error={tried && !checks.bioOk ? 'Décrivez votre activité en quelques mots (min. 10 caractères)' : undefined}
                >
                  <textarea
                    id="pro-bio"
                    rows={3}
                    className="field resize-none"
                    placeholder="Ex : Atelier spécialisé en Kaba sur-mesure, ensembles Sénateur et tenues de cérémonie à Lomé…"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </Field>

                <Field label="Tarif d’entrée estimé (FCFA)">
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    className="field"
                    value={basePriceFCFA}
                    onChange={(e) => setBasePriceFCFA(Number(e.target.value))}
                  />
                </Field>

                <div>
                  <span className="field-label">Photo de soi ou logo (optionnel)</span>
                  <UploadTile
                    label="Ajouter une photo"
                    hint="Modifiable à tout moment"
                    value={portrait}
                    aspect="aspect-[16/7]"
                    capture
                    onFile={async (f) => setPortrait(await fileToDataUrl(f, 600))}
                    onRemove={() => setPortrait('')}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-[#66686D]">
                {checks.allComplete ? (
                  <span className="font-semibold text-[#1E1F21]">
                    ✓ Prêt pour la validation automatique
                  </span>
                ) : (
                  'Tous les champs marqués * sont requis pour la validation automatique.'
                )}
              </div>
              <button
                id="apply-submit"
                type="submit"
                className={`${checks.allComplete ? 'btn-saffron' : 'btn-ink'} w-full sm:w-auto`}
              >
                Valider & publier automatiquement <Check className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </Sheet>
  );
};
