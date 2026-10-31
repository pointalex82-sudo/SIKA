import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Scissors, Sparkles, Brush, Crown } from 'lucide-react';
import { Category, ClientAccount, GenderPersona } from '../types';
import { Field, Sheet } from './ui';
import { uid } from '../utils/storage';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (account: ClientAccount) => void;
  onSwitchToProvider: () => void;
}

const PERSONA_CARDS: Record<
  GenderPersona,
  {
    num: string;
    title: string;
    subtitle: string;
    editorial: string;
    tags: string[];
  }
> = {
  femme: {
    num: '01',
    title: 'Femme',
    subtitle: 'Haute Parure & Beauté',
    editorial: 'Kaba d’apparat, robes de dot, tresses sans tension & mise en beauté.',
    tags: ['Couture & Corsetterie', 'Haute Coiffure', 'Make-up & Gele'],
  },
  homme: {
    num: '02',
    title: 'Homme',
    subtitle: 'Sartorial & Grooming Club',
    editorial: 'Ensembles Sénateur, Agbadas royaux, costumes sur-mesure & barbering.',
    tags: ['Tailleur Sur-Mesure', 'Barber Club', 'Soins & Waves'],
  },
};

const INTERESTS: Record<
  GenderPersona,
  { id: Category; code: string; label: string; desc: string; icon: React.ReactNode }[]
> = {
  femme: [
    {
      id: 'couture',
      code: 'I',
      label: 'Haute Couture & Kaba',
      desc: 'Robes de dot, Vlisco, corsets & sur-mesure',
      icon: <Scissors className="w-4 h-4" />,
    },
    {
      id: 'coiffure',
      code: 'II',
      label: 'Tresses & Spa Capillaire',
      desc: 'Knotless boho, soins karité & chébé',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      id: 'maquillage',
      code: 'III',
      label: 'Make-up & Gele Royal',
      desc: 'Teint velours 16h, mariée & réceptions',
      icon: <Brush className="w-4 h-4" />,
    },
  ],
  homme: [
    {
      id: 'couture',
      code: 'I',
      label: 'Tailleur & Sénateur',
      desc: 'Ensembles Goodluck, Agbada Bazin & costumes',
      icon: <Scissors className="w-4 h-4" />,
    },
    {
      id: 'barbier',
      code: 'II',
      label: 'Barber Club & Barbe',
      desc: 'Skin fade chirurgical, vapeur & coupe-chou',
      icon: <Crown className="w-4 h-4" />,
    },
    {
      id: 'coiffure',
      code: 'III',
      label: 'Waves, Locks & Soins',
      desc: 'Waves 360, entretien locks & cuir chevelu',
      icon: <Sparkles className="w-4 h-4" />,
    },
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
    <Sheet open={open} onClose={onClose} size="lg" label="Membre SIKA">
      {step === 0 && (
        <div className="p-6 sm:p-10">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Cercle SIKA · Étape 01 / 03</p>
            <span className="text-xs font-mono uppercase tracking-widest text-muted">Lomé · 228</span>
          </div>
          <h2 className="mt-3 text-3xl sm:text-5xl font-black tracking-tight leading-[1.02]">
            Quel vestiaire vous <span className="font-editorial italic font-normal">inspire</span> ?
          </h2>
          <p className="mt-3 text-muted max-w-lg text-sm sm:text-base">
            Votre sélection compose une édition sur-mesure de maisons de couture, studios privés et étoffes vérifiés à Lomé.
          </p>

          {/* 100% Typographic Editorial Cards — Zero AI Photo */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {(['femme', 'homme'] as GenderPersona[]).map((g) => {
              const active = gender === g;
              const meta = PERSONA_CARDS[g];
              return (
                <button
                  key={g}
                  id={`gender-${g}`}
                  onClick={() => setGender(g)}
                  className={`group relative rounded-3xl p-6 sm:p-8 text-left transition-all duration-300 border flex flex-col justify-between min-h-[260px] ${
                    active
                      ? 'bg-ink text-white border-ink shadow-2xl scale-[1.01]'
                      : 'bg-white text-ink border-line hover:border-ink'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span
                        className={`text-xs font-mono tracking-widest uppercase ${
                          active ? 'text-saffron' : 'text-muted'
                        }`}
                      >
                        Édition {meta.num} · {meta.subtitle}
                      </span>
                      <div className="mt-2 text-4xl sm:text-5xl font-black tracking-tight flex items-baseline gap-2">
                        <span>{meta.title}</span>
                        <span className="font-editorial italic font-normal text-2xl opacity-70">
                          Sika
                        </span>
                      </div>
                    </div>

                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center border transition ${
                        active
                          ? 'bg-saffron text-ink border-saffron'
                          : 'border-line text-transparent group-hover:border-ink'
                      }`}
                    >
                      <Check className="w-4 h-4" strokeWidth={3} />
                    </span>
                  </div>

                  <p
                    className={`mt-6 text-sm leading-relaxed ${
                      active ? 'text-white/75' : 'text-muted'
                    }`}
                  >
                    {meta.editorial}
                  </p>

                  <div className="mt-6 pt-4 border-t border-current/10 flex flex-wrap gap-1.5">
                    {meta.tags.map((t) => (
                      <span
                        key={t}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                          active
                            ? 'bg-white/10 text-white'
                            : 'bg-paper text-ink-2'
                        }`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col-reverse sm:flex-row items-center justify-between gap-4">
            <button onClick={onSwitchToProvider} className="text-sm text-muted hover:text-ink underline underline-offset-4">
              Vous dirigez un atelier ou un salon ? Rejoindre SIKA Pro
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
          <p className="eyebrow mt-5">Cercle SIKA · Étape 02 / 03</p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black">Vos coordonnées privées.</h2>
          <p className="mt-2 text-muted text-sm">Utilisées uniquement pour vos confirmations de rendez-vous et votre passeport morphologique.</p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Prénom" required error={tried && !firstName.trim() ? 'Requis' : undefined}>
              <input id="cli-firstname" className="field" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Sena" autoComplete="given-name" />
            </Field>
            <Field label="Nom" required error={tried && !lastName.trim() ? 'Requis' : undefined}>
              <input id="cli-lastname" className="field" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Olympio" autoComplete="family-name" />
            </Field>
            <Field label="Téléphone / WhatsApp" required error={tried && !phoneOk ? 'Numéro invalide' : undefined} hint="Format : +228 90 00 00 00">
              <input id="cli-phone" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+228 90 00 00 00" inputMode="tel" autoComplete="tel" />
            </Field>
            <Field label="E-mail" hint="Optionnel">
              <input id="cli-email" className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="sena@mail.com" autoComplete="email" />
            </Field>
            <Field label="Ville" required>
              <select id="cli-city" className="field" value={city} onChange={(e) => setCity(e.target.value)}>
                {['Lomé', 'Kpalimé', 'Aného', 'Atakpamé', 'Kara', 'Sokodé', 'Tsévié', 'Dapaong', 'Autre'].map((c) => (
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
          <p className="eyebrow mt-5">Cercle SIKA · Étape 03 / 03</p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black">
            Vos maisons de prédilection, <span className="font-editorial italic font-normal">{firstName}</span>.
          </h2>
          <p className="mt-2 text-muted text-sm">Sélectionnez un ou plusieurs savoir-faire pour personnaliser votre accueil.</p>

          {/* Typographic Architectural Cards instead of AI images */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {INTERESTS[gender].map((it) => {
              const on = interests.includes(it.id);
              return (
                <button
                  key={it.id}
                  onClick={() => setInterests((p) => (on ? p.filter((x) => x !== it.id) : [...p, it.id]))}
                  className={`group relative rounded-3xl p-6 text-left border transition-all flex flex-col justify-between min-h-[190px] ${
                    on
                      ? 'bg-ink text-white border-ink shadow-xl'
                      : 'bg-white text-ink border-line hover:border-ink'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-editorial italic text-2xl ${on ? 'text-saffron' : 'text-muted'}`}>
                      {it.code}.
                    </span>
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        on ? 'bg-saffron text-ink' : 'bg-paper text-ink'
                      }`}
                    >
                      {on ? <Check className="w-4 h-4" strokeWidth={3} /> : it.icon}
                    </span>
                  </div>
                  <div className="mt-6">
                    <div className="font-extrabold text-lg leading-snug">{it.label}</div>
                    <p className={`text-xs mt-1.5 leading-relaxed ${on ? 'text-white/70' : 'text-muted'}`}>
                      {it.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-muted">Accès immédiat aux tarifs officiels, au scanner morpho et à la conciergerie WhatsApp.</p>
            <button id="signup-submit" onClick={submit} className="btn-saffron w-full sm:w-auto">
              Entrer sur SIKA <Check className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
};
