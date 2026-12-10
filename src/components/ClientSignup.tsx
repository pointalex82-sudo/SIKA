import React, { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { Category, ClientAccount, GenderPersona } from '../types';
import { Field, Sheet, UploadTile } from './ui';
import { fileToDataUrl, uid } from '../utils/storage';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (account: ClientAccount) => void;
  onSwitchToProvider: () => void;
}

const nameFromEmail = (email: string) => {
  const raw = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || 'Membre';
  const first = raw.split(' ')[0] || 'Membre';
  return first.charAt(0).toUpperCase() + first.slice(1);
};

export const ClientSignup: React.FC<Props> = ({ open, onClose, onCreated, onSwitchToProvider }) => {
  const [gender, setGender] = useState<GenderPersona>('femme');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState('');
  const [tried, setTried] = useState(false);

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const codeOk = password.trim().length >= 4;
  const photoOk = !!avatar;
  const infoOk = emailOk && codeOk && photoOk;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!infoOk) return;

    const cleanEmail = email.trim().toLowerCase();
    const defaultInterests: Category[] =
      gender === 'femme' ? ['couture', 'coiffure', 'maquillage'] : ['couture', 'barbier', 'coiffure'];

    onCreated({
      role: 'client',
      id: uid('cli'),
      firstName: nameFromEmail(cleanEmail),
      lastName: '',
      gender,
      email: cleanEmail,
      password: password.trim(),
      avatar,
      phone: '',
      city: 'Lomé',
      interests: defaultInterests,
      createdAt: new Date().toISOString(),
    });
    setEmail('');
    setPassword('');
    setAvatar('');
    setTried(false);
  };

  return (
    <Sheet open={open} onClose={onClose} size="lg" label="Inscription rapide SIKA">
      <div className="grid md:grid-cols-[0.85fr_1.15fr] min-h-[480px]">
        <div className="hidden md:flex flex-col justify-between bg-ink text-white p-8 lg:p-10 rounded-l-[28px]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-saffron text-ink flex items-center justify-center font-editorial italic text-xl font-bold">
                S
              </span>
              <span className="font-extrabold text-lg tracking-tight">SIKA</span>
            </div>

            <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-saffron">
              Inscription Express
            </p>
            <h3 className="mt-2 text-3xl font-extrabold leading-tight">
              Rejoignez SIKA en <span className="font-editorial italic font-normal text-saffron">30 secondes.</span>
            </h3>
            <p className="mt-4 text-sm text-white/70 leading-relaxed">
              Un e-mail, un code d’accès et une photo de vous suffisent pour activer votre compte immédiatement.
            </p>
          </div>

          <div className="space-y-3 text-xs text-white/70">
            <div className="flex items-center gap-2 text-saffron font-semibold">
              <Sparkles className="w-4 h-4" /> Activation instantanée sans attente
            </div>
            <div className="pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={onSwitchToProvider}
                className="text-xs text-white/80 hover:text-saffron underline underline-offset-4 text-left"
              >
                Vous êtes prestataire / Maison ? S’inscrire en Pro →
              </button>
            </div>
          </div>
        </div>

        <form onSubmit={submit} className="p-6 sm:p-10 flex flex-col justify-between">
          <div>
            <span className="eyebrow">Inscription Client</span>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
              Créer mon compte
            </h2>
            <p className="mt-1 text-sm text-muted">
              Renseignez votre e-mail, votre code et une photo de vous.
            </p>

            {/* Choix rapide vestiaire */}
            <div className="mt-5 flex gap-2">
              {(['femme', 'homme'] as GenderPersona[]).map((g) => (
                <button
                  key={g}
                  id={`gender-${g}`}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`chip flex-1 justify-center ${gender === g ? 'chip-active' : ''}`}
                >
                  {g === 'femme' ? 'Vestiaire Femme' : 'Vestiaire Homme'}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-4">
              <Field label="Adresse e-mail" required error={tried && !emailOk ? 'E-mail invalide' : undefined}>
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

              <Field label="Code / Mot de passe" required error={tried && !codeOk ? '4 caractères minimum' : undefined}>
                <input
                  id="cli-password"
                  type="password"
                  className="field"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 4 caractères"
                  autoComplete="new-password"
                />
              </Field>

              <div>
                <span className="field-label">
                  Photo de soi <span className="text-danger">*</span>
                </span>
                <UploadTile
                  label="Ajouter une photo de vous"
                  hint="Selfie ou portrait depuis votre appareil"
                  value={avatar}
                  aspect="aspect-[16/8]"
                  error={tried && !photoOk}
                  capture
                  onFile={async (f) => setAvatar(await fileToDataUrl(f, 600))}
                  onRemove={() => setAvatar('')}
                />
                {tried && !photoOk && (
                  <p className="mt-1.5 text-xs font-medium text-danger">Veuillez ajouter une photo de vous avant de vous inscrire.</p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-7 pt-5 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={onSwitchToProvider}
              className="md:hidden text-xs font-semibold text-muted underline"
            >
              Je suis un professionnel (Pro)
            </button>
            <button id="signup-submit" type="submit" className="btn-saffron w-full sm:w-auto ml-auto">
              S’inscrire sur SIKA <Check className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </Sheet>
  );
};
