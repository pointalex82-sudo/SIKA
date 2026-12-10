import React, { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { Category, ClientAccount, GenderPersona } from '../types';
import { Field, Sheet, UploadTile } from './ui';
import { GoogleButton } from './GoogleButton';
import { fileToDataUrl, uid } from '../utils/storage';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (account: ClientAccount) => void;
  onGoogleLogin?: () => Promise<void>;
  googleLoading?: boolean;
  googleError?: string | null;
  onSwitchToProvider: () => void;
}

const nameFromEmail = (email: string) => {
  const raw = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || 'Membre';
  const first = raw.split(' ')[0] || 'Membre';
  return first.charAt(0).toUpperCase() + first.slice(1);
};

export const ClientSignup: React.FC<Props> = ({
  open,
  onClose,
  onCreated,
  onGoogleLogin,
  googleLoading,
  googleError,
  onSwitchToProvider,
}) => {
  const [gender, setGender] = useState<GenderPersona>('femme');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('');
  const [tried, setTried] = useState(false);

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!emailOk) return;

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
      avatar,
      phone: '',
      city: 'Lomé',
      interests: defaultInterests,
      createdAt: new Date().toISOString(),
    });
    setEmail('');
    setAvatar('');
    setTried(false);
  };

  return (
    <Sheet open={open} onClose={onClose} size="lg" label="Inscription rapide SIKA">
      <div className="grid md:grid-cols-[0.85fr_1.15fr] min-h-[440px]">
        <div className="hidden md:flex flex-col justify-between bg-[#232426] text-white p-8 lg:p-10 rounded-l-[28px]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#B5945B] text-white flex items-center justify-center font-editorial italic text-xl font-bold">
                S
              </span>
              <span className="font-extrabold text-lg tracking-tight">SIKA</span>
            </div>

            <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-[#D8C194]">
              Accès Ouvert
            </p>
            <h3 className="mt-2 text-3xl font-extrabold leading-tight">
              Rejoignez SIKA <span className="font-editorial italic font-normal text-[#D8C194]">instantanément.</span>
            </h3>
            <p className="mt-4 text-sm text-white/75 leading-relaxed">
              Aucun mot de passe requis pour le moment. Saisissez simplement votre adresse e-mail pour ouvrir votre espace client.
            </p>
          </div>

          <div className="space-y-3 text-xs text-white/70">
            <div className="flex items-center gap-2 text-[#D8C194] font-semibold">
              <Sparkles className="w-4 h-4" /> Accès direct sans mot de passe
            </div>
            <div className="pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={onSwitchToProvider}
                className="text-xs text-white/80 hover:text-[#D8C194] underline underline-offset-4 text-left"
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
              Connectez-vous en 1 clic avec Google ou saisissez simplement votre e-mail.
            </p>

            {onGoogleLogin && (
              <div className="mt-5 space-y-3">
                <GoogleButton
                  label="Continuer avec Google"
                  loading={googleLoading}
                  onClick={() => void onGoogleLogin()}
                />
                {googleError && (
                  <div className="p-3 rounded-xl bg-[#EAEAE6] border border-[#DCDCD6] text-xs text-[#3A3C40]">
                    {googleError}
                  </div>
                )}
                <div className="flex items-center gap-3 text-xs text-muted">
                  <span className="h-px flex-1 bg-line" />
                  <span>ou par e-mail</span>
                  <span className="h-px flex-1 bg-line" />
                </div>
              </div>
            )}

            <div className="mt-4 flex gap-2">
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

              <div>
                <span className="field-label">Photo de soi (optionnelle)</span>
                <UploadTile
                  label="Ajouter une photo de vous"
                  hint="Selfie ou portrait depuis votre appareil"
                  value={avatar}
                  aspect="aspect-[16/8]"
                  capture
                  onFile={async (f) => setAvatar(await fileToDataUrl(f, 600))}
                  onRemove={() => setAvatar('')}
                />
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
            <button id="signup-submit" type="submit" className="btn-ink w-full sm:w-auto ml-auto">
              Ouvrir mon espace <Check className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </Sheet>
  );
};
