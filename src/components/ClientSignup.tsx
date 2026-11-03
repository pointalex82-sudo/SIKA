import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Ruler, ShieldCheck, Sparkles } from 'lucide-react';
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
    desc: string;
    tags: string[];
  }
> = {
  femme: {
    num: '01',
    title: 'Vestiaire Femme',
    subtitle: 'Couture, Coiffure & Make-up',
    desc: 'Kaba d’apparat, robes de dot et de mariage, tresses Knotless sans tension et mise en beauté.',
    tags: ['Haute Couture & Kaba', 'Knotless & Soins', 'Make-up & Gele'],
  },
  homme: {
    num: '02',
    title: 'Vestiaire Homme',
    subtitle: 'Tailleur Sartorial & Barber Club',
    desc: 'Ensembles Sénateur sur-mesure, Agbadas en Bazin Getzner, costumes et soins barbe.',
    tags: ['Tailleur & Sénateur', 'Barber Club', 'Waves & Soins'],
  },
};

export const ClientSignup: React.FC<Props> = ({ open, onClose, onCreated, onSwitchToProvider }) => {
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState<GenderPersona | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Lomé');
  const [tried, setTried] = useState(false);

  const phoneOk = /^\+?\d[\d\s]{7,}$/.test(phone.trim());
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const passwordOk = password.trim().length >= 6;
  const infoOk = firstName.trim() && lastName.trim() && phoneOk && emailOk && passwordOk;

  const submit = () => {
    if (!gender) return;
    const defaultInterests: Category[] =
      gender === 'femme' ? ['couture', 'coiffure', 'maquillage'] : ['couture', 'barbier', 'coiffure'];
    onCreated({
      role: 'client',
      id: uid('cli'),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      email: email.trim().toLowerCase(),
      password: password.trim(),
      phone: phone.trim(),
      city: city.trim(),
      interests: defaultInterests,
      createdAt: new Date().toISOString(),
    });
    setStep(0);
  };

  return (
    <Sheet open={open} onClose={onClose} size="lg" label="Créer mon compte SIKA">
      <div className="grid md:grid-cols-[0.85fr_1.25fr] min-h-[540px]">
        {/* Colonne Éditoriale Gauche (Identité & Avantages) */}
        <div className="hidden md:flex flex-col justify-between bg-ink text-white p-8 lg:p-10 rounded-l-[28px]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-saffron text-ink flex items-center justify-center font-editorial italic text-xl font-bold">
                S
              </span>
              <span className="font-extrabold text-lg tracking-tight">SIKA</span>
            </div>

            <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-saffron">
              Cercle Membre · Étape {step + 1} sur 2
            </p>
            <h3 className="mt-2 text-3xl font-extrabold leading-tight">
              L’excellence artisanale de Lomé, <span className="font-editorial italic font-normal text-saffron">à portée de main.</span>
            </h3>
          </div>

          <ul className="my-8 space-y-4 text-sm">
            {[
              {
                icon: <ShieldCheck className="w-4 h-4 text-saffron" />,
                title: '100 % d’adresses vérifiées',
                desc: 'Chaque atelier et salon est contrôlé sur place à Lomé.',
              },
              {
                icon: <Ruler className="w-4 h-4 text-saffron" />,
                title: 'Passeport Morphologique',
                desc: 'Vos mensurations enregistrées et partagées en 1 clic.',
              },
              {
                icon: <Sparkles className="w-4 h-4 text-saffron" />,
                title: 'Tarifs clairs en FCFA',
                desc: 'Réservation directe et paiement T-Money ou Flooz.',
              },
            ].map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  {item.icon}
                </span>
                <div>
                  <div className="font-bold text-white">{item.title}</div>
                  <div className="text-xs text-white/65 mt-0.5">{item.desc}</div>
                </div>
              </li>
            ))}
          </ul>

          <div className="pt-5 border-t border-white/10">
            <button
              type="button"
              onClick={onSwitchToProvider}
              className="text-xs text-white/75 hover:text-saffron underline underline-offset-4 text-left"
            >
              Vous dirigez une Maison ou un Salon ? Inscrire mon établissement →
            </button>
          </div>
        </div>

        {/* Colonne Formulaire Droite */}
        <div className="p-6 sm:p-10 flex flex-col justify-between">
          {step === 0 ? (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <span className="eyebrow">Inscription Client · 1 / 2</span>
                  <span className="text-xs font-semibold text-muted">Gratuit · 30 sec</span>
                </div>
                <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Choisissez votre vestiaire
                </h2>
                <p className="mt-1.5 text-sm sm:text-base text-muted">
                  Personnalise immédiatement les Maisons, les coupes et la boutique qui vous sont présentées.
                </p>

                <div className="mt-6 space-y-3.5">
                  {(['femme', 'homme'] as GenderPersona[]).map((g) => {
                    const active = gender === g;
                    const meta = PERSONA_CARDS[g];
                    return (
                      <button
                        key={g}
                        id={`gender-${g}`}
                        type="button"
                        onClick={() => setGender(g)}
                        className={`w-full rounded-2xl p-5 sm:p-6 text-left border-2 transition-all flex flex-col gap-3 ${
                          active
                            ? 'bg-ink text-white border-ink shadow-xl'
                            : 'bg-white text-ink border-line hover:border-ink'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`font-editorial italic text-xl ${active ? 'text-saffron' : 'text-muted'}`}>
                                {meta.num}.
                              </span>
                              <span className="text-xl font-extrabold">{meta.title}</span>
                            </div>
                            <div className={`text-xs font-semibold mt-0.5 ${active ? 'text-saffron' : 'text-ink-2'}`}>
                              {meta.subtitle}
                            </div>
                          </div>

                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center border shrink-0 ${
                              active ? 'bg-saffron text-ink border-saffron' : 'border-line'
                            }`}
                          >
                            {active && <Check className="w-4 h-4" strokeWidth={3} />}
                          </span>
                        </div>

                        <p className={`text-sm leading-relaxed ${active ? 'text-white/80' : 'text-muted'}`}>
                          {meta.desc}
                        </p>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {meta.tags.map((t) => (
                            <span
                              key={t}
                              className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                                active ? 'bg-white/15 text-white' : 'bg-paper text-ink-2'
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
              </div>

              <div className="mt-8 pt-5 border-t border-line flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={onSwitchToProvider}
                  className="md:hidden text-xs font-semibold text-muted underline"
                >
                  Je suis un professionnel
                </button>
                <button
                  id="signup-next-1"
                  type="button"
                  disabled={!gender}
                  onClick={() => setStep(1)}
                  className="btn-ink ml-auto w-full sm:w-auto"
                >
                  Continuer <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"
                >
                  <ArrowLeft className="w-4 h-4" /> Changer de vestiaire
                </button>

                <div className="mt-4">
                  <span className="eyebrow">Inscription Client · 2 / 2</span>
                  <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Vos coordonnées
                  </h2>
                  <p className="mt-1 text-sm sm:text-base text-muted">
                    Utilisées uniquement pour confirmer vos rendez-vous et sauvegarder vos mesures.
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Prénom" required error={tried && !firstName.trim() ? 'Prénom requis' : undefined}>
                    <input
                      id="cli-firstname"
                      className="field"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Ex : Sena"
                      autoComplete="given-name"
                    />
                  </Field>
                  <Field label="Nom" required error={tried && !lastName.trim() ? 'Nom requis' : undefined}>
                    <input
                      id="cli-lastname"
                      className="field"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Ex : Olympio"
                      autoComplete="family-name"
                    />
                  </Field>
                  <Field
                    label="Adresse e-mail"
                    required
                    error={tried && !emailOk ? 'E-mail invalide' : undefined}
                  >
                    <input
                      id="cli-email"
                      type="email"
                      className="field"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="vous@exemple.com"
                      autoComplete="email"
                    />
                  </Field>
                  <Field
                    label="Mot de passe"
                    required
                    error={tried && !passwordOk ? '6 caractères minimum' : undefined}
                  >
                    <input
                      id="cli-password"
                      type="password"
                      className="field"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 caractères"
                      autoComplete="new-password"
                    />
                  </Field>
                  <Field
                    label="Numéro WhatsApp / Téléphone"
                    required
                    className="sm:col-span-2"
                    error={tried && !phoneOk ? 'Veuillez entrer un numéro valide (ex: +228 90 00 00 00)' : undefined}
                    hint="Pour recevoir la confirmation directe de l’artisan"
                  >
                    <input
                      id="cli-phone"
                      className="field"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+228 90 00 00 00"
                      inputMode="tel"
                      autoComplete="tel"
                    />
                  </Field>

                  <div className="sm:col-span-2">
                    <span className="field-label">Votre ville</span>
                    <div className="flex flex-wrap gap-2">
                      {['Lomé', 'Kpalimé', 'Aného', 'Atakpamé', 'Kara', 'Sokodé'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCity(c)}
                          className={`chip ${city === c ? 'chip-active' : ''}`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-line flex items-center justify-end">
                <button
                  id="signup-submit"
                  type="button"
                  onClick={() => {
                    setTried(true);
                    if (infoOk) submit();
                  }}
                  className="btn-saffron w-full sm:w-auto"
                >
                  Créer mon compte SIKA <Check className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Sheet>
  );
};
