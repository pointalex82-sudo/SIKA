import React, { useState } from 'react';
import { Crosshair, Image as ImageIcon, Loader2, MapPin, Plus, Save, Trash2 } from 'lucide-react';
import { Artisan, Category, InstagramPost } from '../types';
import { Field, UploadTile } from './ui';
import { fileToDataUrl, uid } from '../utils/storage';

interface Props {
  artisan: Artisan;
  onSaveProfile: (updated: Partial<Artisan>) => void;
  onAddPhoto: (post: InstagramPost) => void;
  onRemovePhoto: (postId: string) => void;
}

const CATS: { value: Category; label: string }[] = [
  { value: 'couture', label: 'Couture' },
  { value: 'coiffure', label: 'Coiffure' },
  { value: 'maquillage', label: 'Make-up' },
  { value: 'barbier', label: 'Barbier' },
];

const XOF = 655.957;

export const ProviderProfileEditor: React.FC<Props> = ({
  artisan,
  onSaveProfile,
  onAddPhoto,
  onRemovePhoto,
}) => {
  const [name, setName] = useState(artisan.name);
  const [title, setTitle] = useState(artisan.title);
  const [category, setCategory] = useState<Category>(artisan.category);
  const [bio, setBio] = useState(artisan.bio);
  const [phone, setPhone] = useState(artisan.phone);
  const [whatsapp, setWhatsapp] = useState(artisan.whatsapp);
  const [city, setCity] = useState(artisan.city || 'Lomé');
  const [address, setAddress] = useState(artisan.address);
  const [lat, setLat] = useState(artisan.coordinates.lat);
  const [lng, setLng] = useState(artisan.coordinates.lng);
  const [basePriceFCFA, setBasePriceFCFA] = useState(Math.round((artisan.basePriceEUR * XOF) / 500) * 500);
  const [specialties, setSpecialties] = useState<string[]>(artisan.specialties || []);
  const [specInput, setSpecInput] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);

  // Nouvelle photo galerie
  const [newPhoto, setNewPhoto] = useState('');
  const [newPhotoTitle, setNewPhotoTitle] = useState('');

  const handleLocate = () => {
    setGpsLoading(true);
    const done = (nextLat: number, nextLng: number) => {
      setLat(nextLat);
      setLng(nextLng);
      setGpsLoading(false);
    };
    if (!navigator.geolocation) {
      done(6.1375, 1.2123);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => done(+p.coords.latitude.toFixed(5), +p.coords.longitude.toFixed(5)),
      () => done(6.1375, 1.2123),
      { timeout: 8000 }
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      name: name.trim() || artisan.name,
      title: title.trim() || 'Maison SIKA',
      category,
      bio: bio.trim(),
      phone: phone.trim(),
      whatsapp: (whatsapp || phone).replace(/\D/g, ''),
      city: city.trim() || 'Lomé',
      address: address.trim() || city.trim() || 'Lomé',
      coordinates: { lat: Number(lat) || 6.1375, lng: Number(lng) || 1.2123 },
      basePriceEUR: Math.max(1, basePriceFCFA / XOF),
      specialties: specialties.length ? specialties : ['Sur-mesure'],
    });
  };

  const handlePublishPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhoto) return;
    onAddPhoto({
      id: uid('ig'),
      image: newPhoto,
      title: newPhotoTitle.trim() || 'Réalisation',
      likes: 0,
      comments: 0,
      tag: CATS.find((c) => c.value === category)?.label || 'Galerie',
      isCoutureModel: category === 'couture',
    });
    setNewPhoto('');
    setNewPhotoTitle('');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* 1. Informations générales, description & localisation en Flexbox */}
      <form onSubmit={handleSave} className="flex flex-col lg:flex-row items-start gap-6">
        <div className="flex-1 w-full card p-6 sm:p-8 space-y-5">
          <div>
            <span className="eyebrow text-[#B5945B]">Identité & Description</span>
            <h2 className="text-2xl font-bold text-[#1F1B18] mt-1">Modifier ma Maison</h2>
            <p className="text-sm text-[#5C554E] mt-0.5">
              Toutes vos modifications sont publiées immédiatement sur votre fiche publique.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nom de la Maison / Studio" required>
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex : Maison Koffi" />
            </Field>
            <Field label="Discipline">
              <select className="field" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {CATS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Sous-titre / Savoir-faire" className="sm:col-span-2">
              <input
                className="field"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex : Couture sur-mesure, Kaba & Ensembles Sénateur"
              />
            </Field>
            <Field label="Description de votre atelier / salon" className="sm:col-span-2">
              <textarea
                rows={4}
                className="field resize-none"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Présentez votre savoir-faire, vos horaires, votre style…"
              />
            </Field>
            <Field label="Téléphone">
              <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+228 90 00 00 00" />
            </Field>
            <Field label="WhatsApp Clients">
              <input className="field" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+228 90 00 00 00" />
            </Field>
            <Field label="Tarif d’entrée (FCFA)">
              <input
                type="number"
                step={500}
                min={500}
                className="field"
                value={basePriceFCFA}
                onChange={(e) => setBasePriceFCFA(Number(e.target.value))}
              />
            </Field>
            <Field label="Spécialités" hint="Entrée pour ajouter">
              <div className="field flex flex-wrap gap-1.5 items-center !py-2">
                {specialties.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1 bg-[#EAE3D5] text-[#1F1B18] text-xs font-medium rounded-full px-2.5 py-1">
                    {s}
                    <button
                      type="button"
                      onClick={() => setSpecialties(specialties.filter((x) => x !== s))}
                      className="hover:text-danger font-bold"
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  className="flex-1 min-w-[100px] outline-none bg-transparent text-sm py-1"
                  value={specInput}
                  onChange={(e) => setSpecInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ',') && specInput.trim()) {
                      e.preventDefault();
                      if (!specialties.includes(specInput.trim())) setSpecialties([...specialties, specInput.trim()]);
                      setSpecInput('');
                    }
                  }}
                  placeholder="Ajouter…"
                />
              </div>
            </Field>
          </div>
        </div>

        {/* Colonne droite : Localisation & Photos de profil / couverture */}
        <div className="w-full lg:w-[360px] shrink-0 flex flex-col gap-6">
          <div className="card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="eyebrow text-[#B5945B]">Localisation</span>
                <h3 className="text-lg font-bold text-[#1F1B18] mt-0.5">Adresse & GPS</h3>
              </div>
              <button
                type="button"
                onClick={handleLocate}
                className="btn-ghost !py-2 !px-3.5 !text-xs"
              >
                {gpsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
                Ma position
              </button>
            </div>

            <Field label="Ville">
              <input className="field" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Lomé" />
            </Field>
            <Field label="Adresse & quartier">
              <input
                className="field"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ex : Boulevard du Haho, Hédzranawoé"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3 text-xs text-[#5C554E] bg-[#F7F4EF] p-3 rounded-xl border border-line">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#B5945B]" /> Lat : <strong className="text-[#1E1F21]">{lat}</strong>
              </div>
              <div>
                Lng : <strong className="text-[#1F1B18]">{lng}</strong>
              </div>
            </div>

            <button type="submit" className="btn-ink w-full mt-2">
              <Save className="w-4 h-4" /> Enregistrer mes modifications
            </button>
          </div>

          <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#1F1B18]">Photo de profil & Couverture</h3>
            <div className="grid grid-cols-2 gap-3">
              <UploadTile
                label="Photo de soi"
                hint="Portrait"
                value={artisan.avatar}
                aspect="aspect-square"
                onFile={async (f) => onSaveProfile({ avatar: await fileToDataUrl(f, 600) })}
                onRemove={artisan.avatar ? () => onSaveProfile({ avatar: '' }) : undefined}
              />
              <UploadTile
                label="Couverture"
                hint="Carte Maison"
                value={artisan.coverImage}
                aspect="aspect-square"
                onFile={async (f) => onSaveProfile({ coverImage: await fileToDataUrl(f, 900) })}
                onRemove={artisan.coverImage ? () => onSaveProfile({ coverImage: '' }) : undefined}
              />
            </div>
          </div>
        </div>
      </form>

      {/* 2. Galerie Photos de la Maison */}
      <section className="card p-6 sm:p-8 space-y-6">
        <div>
          <span className="eyebrow text-[#B5945B]">Galerie & Réalisations</span>
          <h3 className="text-xl font-bold text-[#1F1B18] mt-1">
            Mes photos ({artisan.instagramFeed.length})
          </h3>
          <p className="text-sm text-[#5C554E]">Ajoutez ou retirez vos réalisations à tout moment.</p>
        </div>

        <form onSubmit={handlePublishPhoto} className="grid sm:grid-cols-[200px_1fr] gap-5 p-4 rounded-2xl bg-[#F7F4EF] border border-line">
          <UploadTile
            label="+ Ajouter photo"
            hint="Importer"
            value={newPhoto}
            aspect="aspect-square"
            onFile={async (f) => setNewPhoto(await fileToDataUrl(f, 900))}
            onRemove={newPhoto ? () => setNewPhoto('') : undefined}
          />
          <div className="flex flex-col justify-between gap-4">
            <Field label="Légende / Titre de la photo (optionnel)">
              <input
                className="field"
                value={newPhotoTitle}
                onChange={(e) => setNewPhotoTitle(e.target.value)}
                placeholder="Ex : Ensemble Sénateur sur-mesure"
              />
            </Field>
            <div className="flex justify-end">
              <button type="submit" disabled={!newPhoto} className="btn-ink">
                <Plus className="w-4 h-4" /> Publier dans ma galerie
              </button>
            </div>
          </div>
        </form>

        {artisan.instagramFeed.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-dashed border-line text-[#5C554E]">
            <ImageIcon className="w-7 h-7 mx-auto mb-2 opacity-60" />
            <p className="text-sm font-medium text-[#1F1B18]">Aucune photo dans votre galerie pour le moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {artisan.instagramFeed.map((post) => (
              <div key={post.id} className="rounded-2xl overflow-hidden bg-white border border-line relative group">
                <div className="relative aspect-square bg-[#EAE3D5]">
                  {post.image && <img src={post.image} alt={post.title} className="w-full h-full object-cover" />}
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(post.id)}
                    className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-[#1F1B18]/85 hover:bg-danger text-white text-[11px] font-semibold flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3 h-3" /> Retirer
                  </button>
                </div>
                <div className="p-3 text-xs font-semibold text-[#1F1B18] truncate">{post.title}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

