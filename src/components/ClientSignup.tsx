import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Category, ClientAccount, GenderPersona } from '../types';
import { Field, Sheet } from './ui';
import { uid } from '../utils/storage';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (account: ClientAccount) => void;
  onSwitchToProvider: () => void;
}

const INTERESTS: Record<GenderPersona, { id: Category; label: string; img: string }[]> = {
  femme: [
    { id: 'couture', label: 'Couture & robes', img: '/images/hero-femme.png' },
    { id: 'coiffure', label: 'Tresses & coiffure', img: '/images/coiffeuse.png' },
    { id: 'maquillage', label: 'Maquillage', img: 'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=400&auto=format&fit=crop&q=80' },
  ],
  homme: [
    { id: 'couture', label: 'Tailleur & costumes', img: '/images/tailleur.png' },
    { id: 'barbier', label: 'Barbier', img: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=400&auto=format&fit=crop&q=80' },
    { id: 'coiffure', label: 'Coupe homme', img: 'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=400&auto=format&fit=crop&q=80' },
  ],
};

export const ClientSignup: React.FC<Props> = ({ open, onClose, onCreated, onSwitchToProvider }) => {
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState<GenderPersona | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Lomé');
  const [birthYear, setBirthYear] = useState('');
  const [interests, setInterests] = useState<Category[]>([]);
  const [tried, setTried] = useState(false);

  const phoneOk = /^\+?\d[\d\s]{7,}$/.test(phone.trim());
  const infoOk = firstName.trim() && lastName.trim() && phoneOk && city.trim();

  const submit = () => {
    if (!gender) return;
    onCreated({
      role: 'client',
      id: uid('cli'),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      phone: phone.trim(),
      email: email.trim() || undefined,
      city: city.trim(),
      birthYear: birthYear || undefined,
      interests: interests.length ? interests : INTERESTS[gender].map((i) => i.id),
      createdAt: new Date().toISOString(),
    });
    setStep(0);
  };

  return (
    <Sheet open={open} onClose={onClose} size="lg" label="Inscription client">
      {step === 0 && (
        <div className="p-6 sm:p-10">
          <p className="eyebrow">Créer mon compte · 1/3</p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold leading-[1.05]">
            Pour qui on <span className="font-editorial italic font-normal">personnalise</span> ?
          </h2>
          <p className="mt-3 text-muted max-w-md">
            Votre choix adapte les artisans, les coupes et les produits qu’on vous montre. Modifiable à tout moment.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5">
            {(['femme', 'homme'] as GenderPersona[]).map((g) => {
              const active = gender === g;
              return (
                <button
                  key={g}
                  id={`gender-${g}`}
                  onClick={() => setGender(g)}
                  className={`group relative aspect-[3/4] rounded-3xl overflow-hidden text-left transition-all duration-300 ${
                    active ? 'ring-4 ring-ink ring-offset-4 ring-offset-paper' : 'hover:-translate-y-1'
                  }`}
                >
                  <img
                    src={g === 'femme' ? '/images/hero-femme.png' : '/images/homme.png'}
                    alt={g === 'femme' ? 'Femme' : 'Homme'}
                    className="absolute inset-0 w-full h-full object-cover img-zoom"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
                  <div className="absolute bottom-0 inset-x-0 p-4 sm:p-6 text-white">
                    <div className="text-2xl sm:text-3xl font-extrabold">{g === 'femme' ? 'Femme' : 'Homme'}</div>
                    <div className="text-xs sm:text-sm text-white/75 mt-1">
                      {g === 'femme' ? 'Robes, tresses, make-up' : 'Costumes, barbier, coupes'}
                    </div>
                  </div>
                  <span
                    className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center transition ${
                      active ? 'bg-saffron text-ink scale-100' : 'bg-white/30 backdrop-blur text-transparent scale-90'
                    }`}
                  >
                    <Check className="w-4 h-4" strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col-reverse sm:flex-row items-center justify-between gap-4">
            <button onClick={onSwitchToProvider} className="text-sm text-muted hover:text-ink underline underline-offset-4">
              Vous êtes prestataire ? Demander l’accès pro
            </button>
            <button id="signup-next-1" disabled={!gender} onClick={() => setStep(1)} className="btn-ink w-full sm:w-auto">
              Continuer <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {step === 1 && gender && (
        <div className="p-6 sm:p-10">
          <button onClick={() => setStep(0)} className="text-sm text-muted hover:text-ink flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Retour
          </button>
          <p className="eyebrow mt-5">Vos informations · 2/3</p>
          <h2 className="mt-3 text-3xl font-extrabold">Faisons connaissance.</h2>
          <p className="mt-2 text-muted text-sm">Votre numéro sert aux artisans pour confirmer vos rendez-vous. Jamais revendu.</p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Prénom" required error={tried && !firstName.trim() ? 'Requis' : undefined}>
              <input id="cli-firstname" className="field" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Afi" autoComplete="given-name" />
            </Field>
            <Field label="Nom" required error={tried && !lastName.trim() ? 'Requis' : undefined}>
              <input id="cli-lastname" className="field" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Mensah" autoComplete="family-name" />
            </Field>
            <Field label="Téléphone / WhatsApp" required error={tried && !phoneOk ? 'Numéro invalide' : undefined} hint="Format : +228 90 00 00 00">
              <input id="cli-phone" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+228 90 00 00 00" inputMode="tel" autoComplete="tel" />
            </Field>
            <Field label="E-mail" hint="Optionnel">
              <input id="cli-email" className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="afi@mail.com" autoComplete="email" />
            </Field>
            <Field label="Ville" required>
              <select id="cli-city" className="field" value={city} onChange={(e) => setCity(e.target.value)}>
                {['Lomé', 'Kara', 'Sokodé', 'Kpalimé', 'Atakpamé', 'Aného', 'Tsévié', 'Dapaong', 'Autre'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Année de naissance" hint="Optionnel">
              <input id="cli-birth" className="field" value={birthYear} onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="1998" inputMode="numeric" />
            </Field>
          </div>

          <div className="mt-8 flex justify-end">
            <button
              id="signup-next-2"
              onClick={() => {
                setTried(true);
                if (infoOk) setStep(2);
              }}
              className="btn-ink w-full sm:w-auto"
            >
              Continuer <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {step === 2 && gender && (
        <div className="p-6 sm:p-10">
          <button onClick={() => setStep(1)} className="text-sm text-muted hover:text-ink flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Retour
          </button>
          <p className="eyebrow mt-5">Vos envies · 3/3</p>
          <h2 className="mt-3 text-3xl font-extrabold">Qu’est-ce qui vous amène, {firstName} ?</h2>
          <p className="mt-2 text-muted text-sm">Choisissez un ou plusieurs univers.</p>

          <div className="mt-8 grid grid-cols-3 gap-3">
            {INTERESTS[gender].map((it) => {
              const on = interests.includes(it.id);
              return (
                <button
                  key={it.id}
                  onClick={() => setInterests((p) => (on ? p.filter((x) => x !== it.id) : [...p, it.id]))}
                  className={`group relative aspect-square rounded-2xl overflow-hidden transition ${on ? 'ring-4 ring-ink ring-offset-2 ring-offset-paper' : ''}`}
                >
                  <img src={it.img} alt={it.label} className="absolute inset-0 w-full h-full object-cover img-zoom" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
                  <span className="absolute bottom-3 left-3 right-3 text-left text-white text-sm font-bold leading-tight">{it.label}</span>
                  {on && (
                    <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-saffron text-ink flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-muted">En créant un compte, vous acceptez nos conditions d’utilisation.</p>
            <button id="signup-submit" onClick={submit} className="btn-saffron w-full sm:w-auto">
              Créer mon compte <Check className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
};
