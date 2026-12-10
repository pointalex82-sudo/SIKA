import React, { useState } from 'react';
import { Compass, MapPin, MessageSquare, Phone, Ruler, Save } from 'lucide-react';
import { Artisan, ClientAccount, GenderPersona, MorphoProfile } from '../types';
import { Field, UploadTile } from './ui';
import { fileToDataUrl } from '../utils/storage';

interface Props {
  client: ClientAccount;
  artisans: Artisan[];
  savedMorpho: MorphoProfile | null;
  onSaveClient: (updated: Partial<ClientAccount>) => void;
  onOpenChat: (artisan: Artisan) => void;
  onOpenWhatsApp: (artisan: Artisan) => void;
  onOpenProfile: (artisan: Artisan) => void;
  onOpenScanner: () => void;
  onExplore: () => void;
}

export const ClientProfile: React.FC<Props> = ({
  client,
  artisans,
  savedMorpho,
  onSaveClient,
  onOpenChat,
  onOpenWhatsApp,
  onOpenProfile,
  onOpenScanner,
  onExplore,
}) => {
  const [firstName, setFirstName] = useState(client.firstName);
  const [lastName, setLastName] = useState(client.lastName);
  const [gender, setGender] = useState<GenderPersona>(client.gender);
  const [phone, setPhone] = useState(client.phone);
  const [city, setCity] = useState(client.city || 'Lomé');
  const [address, setAddress] = useState(client.address || '');
  const [bio, setBio] = useState(client.bio || '');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveClient({
      firstName: firstName.trim() || client.firstName,
      lastName: lastName.trim(),
      gender,
      phone: phone.trim(),
      city: city.trim() || 'Lomé',
      address: address.trim(),
      bio: bio.trim(),
    });
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* En-tête Espace Client */}
      <div className="rounded-3xl bg-[#EAEAE6] border border-[#DCDCD6] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {client.avatar ? (
            <img src={client.avatar} alt={client.firstName} className="w-16 h-16 rounded-2xl object-cover border border-[#DCDCD6]" />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-2xl font-bold border border-[#B5945B]/40">
              {client.firstName[0] || 'C'}
            </div>
          )}
          <div>
            <span className="eyebrow text-[#B5945B]">Mon Espace Client</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1F21] mt-0.5">
              Bonjour, {client.firstName} {client.lastName}
            </h1>
            <p className="text-sm text-[#66686D]">{client.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button onClick={onOpenScanner} className="btn-ghost !py-2.5 !px-4 !text-sm">
            <Ruler className="w-4 h-4 text-[#B5945B]" /> {savedMorpho ? 'Mes mesures IA' : 'Calculer mes mesures'}
          </button>
          <button onClick={onExplore} className="btn-ink !py-2.5 !px-4 !text-sm">
            <Compass className="w-4 h-4" /> Explorer les Maisons
          </button>
        </div>
      </div>

      {/* Formulaire Profil Client éditable en Flexbox */}
      <form onSubmit={handleSave} className="flex flex-col lg:flex-row items-start gap-6">
        <div className="flex-1 w-full card p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#1F1B18]">Modifier mon profil</h2>
            <p className="text-sm text-[#5C554E]">Personnalisez vos informations, votre localisation et vos préférences.</p>
          </div>

          <div className="flex gap-2">
            {(['femme', 'homme'] as GenderPersona[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`chip flex-1 justify-center ${gender === g ? 'chip-active' : ''}`}
              >
                {g === 'femme' ? 'Vestiaire Femme' : 'Vestiaire Homme'}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Prénom">
              <input className="field" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </Field>
            <Field label="Nom">
              <input className="field" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Optionnel" />
            </Field>
            <Field label="Téléphone / WhatsApp">
              <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+228 90 00 00 00" />
            </Field>
            <Field label="Ville">
              <input className="field" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Lomé" />
            </Field>
            <Field label="Quartier / Adresse" className="sm:col-span-2">
              <input className="field" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Ex : Tokoin, Hédzranawoé…" />
            </Field>
            <Field label="Description & préférences de style" className="sm:col-span-2">
              <textarea
                rows={3}
                className="field resize-none"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ex : Je recherche des tenues sur-mesure en lin ou bazin, coiffures sans tension…"
              />
            </Field>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="btn-ink">
              <Save className="w-4 h-4" /> Enregistrer mon profil
            </button>
          </div>
        </div>

        {/* Photo de soi */}
        <div className="w-full lg:w-[360px] shrink-0 card p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-[#1F1B18]">Ma photo de profil</h2>
          <p className="text-sm text-[#5C554E]">Ajoutez, modifiez ou retirez votre photo à tout moment.</p>
          <UploadTile
            label={client.avatar ? 'Photo de profil' : '+ Ajouter ma photo'}
            hint="Depuis votre appareil"
            value={client.avatar || ''}
            aspect="aspect-[4/3]"
            capture
            onFile={async (f) => onSaveClient({ avatar: await fileToDataUrl(f, 600) })}
            onRemove={client.avatar ? () => onSaveClient({ avatar: '' }) : undefined}
          />
        </div>
      </form>

      {/* Parler directement avec les prestataires */}
      <section className="card p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="eyebrow text-[#B5945B]">Messagerie Directe</span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1E1F21] mt-1">Parler avec un prestataire</h2>
            <p className="text-sm text-[#66686D]">
              Échangez directement par chat intégré ou WhatsApp avec les Maisons de Lomé.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {artisans.map((a) => (
            <div key={a.id} className="rounded-2xl bg-[#F4F4F2] border border-[#E0E0DB] p-4 flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3">
                {a.avatar ? (
                  <img src={a.avatar} alt={a.name} className="w-11 h-11 rounded-xl object-cover shrink-0 border border-line" />
                ) : (
                  <span className="w-11 h-11 rounded-xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-xl font-bold shrink-0">
                    {a.name[0] || 'S'}
                  </span>
                )}
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(a)}
                    className="font-bold text-sm text-[#1E1F21] hover:text-[#9B7D48] text-left truncate block w-full"
                  >
                    {a.name.split('—')[0].trim()}
                  </button>
                  <p className="text-xs text-[#66686D] flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3 h-3 text-[#B5945B] shrink-0" />
                    <span className="truncate">{a.city}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenChat(a)}
                  className="flex-1 py-2 px-3 rounded-full bg-[#232426] hover:bg-[#35373A] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#D8C194]" /> Discuter
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWhatsApp(a)}
                  className="py-2 px-3 rounded-full bg-white border border-[#DCDCD6] hover:border-[#232426] text-[#1E1F21] text-xs font-semibold flex items-center justify-center gap-1 transition"
                  title="WhatsApp"
                >
                  <Phone className="w-3.5 h-3.5 text-[#66686D]" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
};

