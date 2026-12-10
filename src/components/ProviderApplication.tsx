import React, { useState } from 'react';
import { Brush, Check, CheckCircle2, Scissors, Sparkles } from 'lucide-react';
import { Category, ProviderApplication } from '../types';
import { Field, Sheet, UploadTile } from './ui';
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

const nameFromEmail = (email: string) => {
  const raw = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || 'Artisan';
  const first = raw.split(' ')[0] || 'Artisan';
  return first.charAt(0).toUpperCase() + first.slice(1);
};

export const ProviderApplicationFlow: React.FC<Props> = ({ open, onClose, onSubmit }) => {
  const [email, setEmail] = useState('');
  const [portrait, setPortrait] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState<Category>('couture');
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState<ProviderApplication | null>(null);

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!emailOk) return;

    const cleanEmail = email.trim().toLowerCase();
    const firstName = nameFromEmail(cleanEmail);
    const maisonName = businessName.trim() || `Maison ${firstName}`;

    const app: ProviderApplication = {
      id: uid('dos'),
      createdAt: new Date().toISOString(),
      status: 'verifie',
      firstName,
      lastName: '',
      gender: 'femme',
      birthDate: '',
      phone: '',
      whatsapp: '',
      email: cleanEmail,
      businessName: maisonName,
      category,
      clientele: 'mixte',
      yearsExperience: 1,
      bio: `${maisonName} — Espace professionnel sur SIKA.`,
      specialties: ['Sur-mesure'],
      basePriceEUR: 23,
      city: 'Lomé',
      district: '',
      address: 'Lomé',
      portrait,
    };

    onSubmit(app);
    setDone(app);
  };

  const close = () => {
    onClose();
    if (done) {
      setDone(null);
      setEmail('');
      setPortrait('');
      setBusinessName('');
      setCategory('couture');
      setTried(false);
    }
  };

  return (
    <Sheet open={open} onClose={close} size="lg" label="Inscription Maison Partenaire SIKA">
      {done ? (
        <div className="p-8 sm:p-12 text-center max-w-lg mx-auto">
          <div className="mx-auto w-20 h-20 rounded-full bg-[#232426] text-[#D8C194] flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold">Compte activé, {done.firstName} !</h2>
          <p className="mt-3 text-base text-muted leading-relaxed">
            Votre espace <strong className="text-ink">{done.businessName}</strong> est immédiatement actif et publié sur SIKA.
          </p>
          <div className="mt-6 card p-5 text-left text-sm space-y-1.5">
            <div>
              <span className="text-muted">Identifiant : </span>
              <strong className="text-ink">{done.email}</strong>
            </div>
            <div>
              <span className="text-muted">Statut : </span>
              <strong className="text-[#9B7D48]">Actif immédiatement</strong>
            </div>
          </div>
          <button onClick={close} className="btn-ink mt-8">
            Accéder à mon espace Pro
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-[0.85fr_1.15fr] min-h-[460px]">
          <div className="hidden md:flex flex-col justify-between bg-[#232426] text-white p-8 lg:p-10 rounded-l-[28px]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#B5945B] text-white flex items-center justify-center font-editorial italic text-xl font-bold">
                  S
                </span>
                <span className="font-extrabold text-lg tracking-tight">SIKA PRO</span>
              </div>

              <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-[#D8C194]">
                Accès Ouvert
              </p>
              <h3 className="mt-2 text-3xl font-extrabold leading-tight">
                Activez votre Maison <span className="font-editorial italic font-normal text-[#D8C194]">immédiatement.</span>
              </h3>
              <p className="mt-4 text-sm text-white/75 leading-relaxed">
                Aucun mot de passe ni justificatif requis pour le moment. Saisissez votre e-mail et personnalisez votre fiche Maison librement.
              </p>
            </div>

            <div className="pt-6 border-t border-white/10 text-xs text-white/65 space-y-1">
              <div className="font-bold text-[#D8C194]">Publication directe</div>
              <div>Vous pourrez modifier votre description, localisation et photos à tout moment.</div>
            </div>
          </div>

          <form onSubmit={submit} className="p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <span className="eyebrow">Inscription Prestataire · Sans mot de passe</span>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
                Ouvrir mon espace Pro
              </h2>
              <p className="mt-1 text-sm text-muted">
                Saisissez votre e-mail pour activer et personnaliser votre Maison.
              </p>

              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCategory(opt.value)}
                    className={`chip justify-center !px-3 ${category === opt.value ? 'chip-active' : ''}`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>

              <div className="mt-5 space-y-4">
                <Field label="Nom de la Maison (optionnel)">
                  <input
                    id="pro-business"
                    className="field"
                    placeholder="Ex : Maison Koffi"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                  />
                </Field>

                <Field label="Adresse e-mail" required error={tried && !emailOk ? 'E-mail invalide' : undefined}>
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

                <div>
                  <span className="field-label">Photo de soi (optionnelle)</span>
                  <UploadTile
                    label="Ajouter une photo de vous"
                    hint="Portrait ou selfie depuis votre appareil"
                    value={portrait}
                    aspect="aspect-[16/8]"
                    capture
                    onFile={async (f) => setPortrait(await fileToDataUrl(f, 600))}
                    onRemove={() => setPortrait('')}
                  />
                </div>
              </div>
            </div>

            <div className="mt-7 pt-5 border-t border-line flex justify-end">
              <button id="apply-submit" type="submit" className="btn-ink w-full sm:w-auto">
                Ouvrir mon espace Pro <Check className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </Sheet>
  );
};
