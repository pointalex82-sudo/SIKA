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

const PERSONA_CARDS: Record<GenderPersona, { title: string; subtitle: string; desc: string }> = {
  femme: {
    title: 'Femme',
    subtitle: 'Couture, Coiffure & Make-up',
    desc: 'Kaba & Slit, robes de dot, tresses sans tension et mise en beauté.',
  },
  homme: {
    title: 'Homme',
    subtitle: 'Tailleur & Barber Club',
    desc: 'Ensembles Sénateur, Agbadas Bazin, costumes et soins barbe.',
  },
};

export const ClientSignup: React.FC<Props> = ({ open, onClose, onCreated, onSwitchToProvider }) => {
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState<GenderPersona | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Lomé');
  const [tried, setTried] = useState(false);

  const phoneOk = /^\+?\d[\d\s]{7,}$/.test(phone.trim());
  const infoOk = firstName.trim() && lastName.trim() && phoneOk;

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
      phone: phone.trim(),
      city: city.trim(),
      interests: defaultInterests,
      createdAt: new Date().toISOString(),
    });
    setStep(0);
  };

  return (
    <Sheet open={open} onClose={onClose} size="md" label="Créer un compte SIKA">
      {step === 0 && (
        <div className="p-6 sm:p-8">
          <p className="eyebrow">Étape 1 / 2</p>
          <h2 className="mt-2 text-2xl font-bold">Quel vestiaire souhaitez-vous voir ?</h2>
          <p className="mt-1 text-sm text-muted">Adapte automatiquement les Maisons et les prestations affichées.</p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(['femme', 'homme'] as GenderPersona[]).map((g) => {
              const active = gender === g;
              const meta = PERSONA_CARDS[g];
              return (
                <button
                  key={g}
                  id={`gender-${g}`}
                  onClick={() => setGender(g)}
                  className={`rounded-2xl p-5 text-left border transition flex flex-col justify-between ${
                    active ? 'bg-ink text-white border-ink' : 'bg-white text-ink border-line hover:border-ink'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold">{meta.title}</span>
                    {active && (
                      <span className="w-6 h-6 rounded-full bg-saffron text-ink flex items-center justify-center">
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <div className={`text-xs font-medium mt-1 ${active ? 'text-saffron' : 'text-ink-2'}`}>{meta.subtitle}</div>
                  <p className={`text-xs mt-3 leading-relaxed ${active ? 'text-white/75' : 'text-muted'}`}>{meta.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button onClick={onSwitchToProvider} className="text-xs text-muted hover:text-ink underline">
              Je suis un professionnel
            </button>
            <button disabled={!gender} onClick={() => setStep(1)} className="btn-ink">
              Continuer <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {step === 1 && gender && (
        <div className="p-6 sm:p-8">
          <button onClick={() => setStep(0)} className="text-xs text-muted hover:text-ink flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Retour
          </button>
          <p className="eyebrow mt-4">Étape 2 / 2</p>
          <h2 className="mt-1 text-2xl font-bold">Vos coordonnées</h2>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="Prénom" required error={tried && !firstName.trim() ? 'Requis' : undefined}>
              <input className="field" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Sena" />
            </Field>
            <Field label="Nom" required error={tried && !lastName.trim() ? 'Requis' : undefined}>
              <input className="field" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Olympio" />
            </Field>
            <Field label="Téléphone WhatsApp" required error={tried && !phoneOk ? 'Numéro invalide' : undefined}>
              <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+228 90 00 00 00" inputMode="tel" />
            </Field>
            <Field label="Ville" required>
              <select className="field" value={city} onChange={(e) => setCity(e.target.value)}>
                {['Lomé', 'Kpalimé', 'Aného', 'Atakpamé', 'Kara', 'Sokodé'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={() => {
                setTried(true);
                if (infoOk) submit();
              }}
              className="btn-ink w-full sm:w-auto"
            >
              Créer mon compte <Check className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
};
