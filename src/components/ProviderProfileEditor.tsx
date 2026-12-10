import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crosshair,
  Eye,
  Image as ImageIcon,
  Loader2,
  MapPin,
  MessageSquare,
  Monitor,
  Phone,
  Plus,
  Save,
  ShieldCheck,
  Smartphone,
  Star,
  Trash2,
} from 'lucide-react';
import { Artisan, Category, Currency, InstagramPost, ServiceItem } from '../types';
import { ArtisanCard } from './ArtisanCard';
import { Field, UploadTile } from './ui';
import { formatPrice } from '../utils/currency';
import { fileToDataUrl, uid } from '../utils/storage';

interface Props {
  artisan: Artisan;
  currentCurrency?: Currency;
  onSaveProfile: (updated: Partial<Artisan>) => void;
  onAddPhoto: (post: InstagramPost) => void;
  onRemovePhoto: (postId: string) => void;
  onOpenPublicProfile?: () => void;
}

const CATS: { value: Category; label: string }[] = [
  { value: 'couture', label: 'Couture' },
  { value: 'coiffure', label: 'Coiffure' },
  { value: 'maquillage', label: 'Make-up' },
  { value: 'barbier', label: 'Barbier' },
];

const CAT_LABEL: Record<Category, string> = {
  couture: 'Couture',
  coiffure: 'Coiffure',
  maquillage: 'Make-up',
  barbier: 'Barbier',
};

const XOF = 655.957;

export const ProviderProfileEditor: React.FC<Props> = ({
  artisan,
  currentCurrency = 'XOF',
  onSaveProfile,
  onAddPhoto,
  onRemovePhoto,
  onOpenPublicProfile,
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
  const [services, setServices] = useState<ServiceItem[]>(artisan.services || []);
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcDuration, setNewSvcDuration] = useState(60);
  const [newSvcPriceFCFA, setNewSvcPriceFCFA] = useState(15000);
  const [gpsLoading, setGpsLoading] = useState(false);

  // Contrôles de l'aperçu prestataire (Bureau & Téléphone)
  const [previewDevice, setPreviewDevice] = useState<'phone' | 'desktop'>('phone');
  const [previewView, setPreviewView] = useState<'profile' | 'card'>('profile');
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');

  // Nouvelle photo galerie
  const [newPhoto, setNewPhoto] = useState('');
  const [newPhotoTitle, setNewPhotoTitle] = useState('');

  // Aperçu en temps réel de l'artisan
  const draftArtisan: Artisan = useMemo(
    () => ({
      ...artisan,
      name: name.trim() || artisan.name,
      title: title.trim() || 'Maison SIKA',
      category,
      bio: bio.trim() || artisan.bio,
      phone: phone.trim(),
      whatsapp: (whatsapp || phone).replace(/\D/g, ''),
      city: city.trim() || 'Lomé',
      address: address.trim() || city.trim() || 'Lomé',
      coordinates: { lat: Number(lat) || 6.1375, lng: Number(lng) || 1.2123 },
      basePriceEUR: Math.max(1, basePriceFCFA / XOF),
      specialties: specialties.length ? specialties : ['Sur-mesure'],
      services: services.length ? services : artisan.services,
    }),
    [artisan, name, title, category, bio, phone, whatsapp, city, address, lat, lng, basePriceFCFA, specialties, services]
  );

  // Vérification de complétude (validation automatique)
  const completeness = useMemo(() => {
    const missing: string[] = [];
    if (!name.trim()) missing.push('Nom');
    if (!bio.trim() || bio.trim().length < 10) missing.push('Description');
    if (!phone.trim() || phone.replace(/\D/g, '').length < 6) missing.push('Téléphone');
    if (!address.trim()) missing.push('Adresse');
    return {
      isComplete: missing.length === 0,
      missing,
    };
  }, [name, bio, phone, address]);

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
      name: draftArtisan.name,
      title: draftArtisan.title,
      category: draftArtisan.category,
      bio: draftArtisan.bio,
      phone: draftArtisan.phone,
      whatsapp: draftArtisan.whatsapp,
      city: draftArtisan.city,
      address: draftArtisan.address,
      coordinates: draftArtisan.coordinates,
      basePriceEUR: draftArtisan.basePriceEUR,
      specialties: draftArtisan.specialties,
      services: draftArtisan.services,
    });
  };

  const handleAddService = () => {
    if (!newSvcName.trim()) return;
    const item: ServiceItem = {
      id: uid('srv'),
      name: newSvcName.trim(),
      description: 'Prestation sur-mesure en atelier / salon',
      durationMinutes: Math.max(15, Number(newSvcDuration) || 60),
      priceEUR: Math.max(1, (Number(newSvcPriceFCFA) || 10000) / XOF),
    };
    const next = [...services, item];
    setServices(next);
    onSaveProfile({ services: next });
    setNewSvcName('');
  };

  const handleRemoveService = (id: string) => {
    const next = services.filter((s) => s.id !== id);
    setServices(next);
    onSaveProfile({ services: next });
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

  const houseName = draftArtisan.name.split('—')[0].trim();
  const displayCover = draftArtisan.coverImage || draftArtisan.instagramFeed[0]?.image;

  /* ───────── Rendu de l'aperçu fiche prestataire (partagé Téléphone & Bureau) ───────── */
  const renderProfilePreviewContent = (compact: boolean) => (
    <div className="bg-[#F4F4F2] text-[#1E1F21] flex flex-col min-h-full">
      {/* Bannière / Couverture */}
      <div className={`relative w-full ${compact ? 'h-32' : 'h-44'} bg-[#EAEAE6] border-b border-[#E0E0DB] overflow-hidden shrink-0`}>
        {displayCover ? (
          <img src={displayCover} alt={houseName} className="w-full h-full object-cover" />
        ) : (
          <div className="relative w-full h-full flex items-center justify-center">
            <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#D4D4CE]/80" />
            <span className="font-editorial italic text-[92px] leading-none text-[#1E1F21]/[0.06] select-none">
              {houseName[0] || 'S'}
            </span>
          </div>
        )}
        <span className="absolute top-3 left-3 bg-white/92 backdrop-blur-xs text-[#1E1F21] border border-[#DCDCD6] text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
          {CAT_LABEL[draftArtisan.category]}
        </span>
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 bg-[#232426]/90 text-[#D8C194] text-[10px] font-semibold px-2.5 py-1 rounded-full">
          <ShieldCheck className="w-3 h-3" /> Vérifiée
        </span>
      </div>

      {/* Corps de la fiche */}
      <div className={`${compact ? 'px-4 pb-20' : 'px-6 pb-6'} flex-1 space-y-4`}>
        {/* Avatar + Identité */}
        <div className="flex items-end gap-3 -mt-7 relative z-10">
          <div className="w-16 h-16 rounded-2xl p-0.5 bg-white shadow-md border border-[#E0E0DB] shrink-0 overflow-hidden">
            {draftArtisan.avatar ? (
              <img src={draftArtisan.avatar} alt={houseName} className="w-full h-full object-cover rounded-[14px]" />
            ) : (
              <div className="w-full h-full rounded-[14px] bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-2xl font-bold">
                {houseName[0] || 'S'}
              </div>
            )}
          </div>
          <div className="min-w-0 pt-7">
            <h4 className="font-bold text-base leading-tight text-[#1E1F21] truncate">{houseName}</h4>
            <p className="text-xs text-[#66686D] truncate mt-0.5">{draftArtisan.title}</p>
          </div>
        </div>

        {/* Métriques rapides en Flexbox */}
        <div className="flex items-center justify-between gap-2 bg-white border border-[#E0E0DB] rounded-2xl px-3.5 py-2.5 text-center">
          <div className="flex-1">
            <div className="text-xs font-bold text-[#1E1F21] flex items-center justify-center gap-1">
              <Star className="w-3.5 h-3.5 fill-[#B5945B] text-[#B5945B]" />
              {draftArtisan.rating.toFixed(1)}
            </div>
            <div className="text-[10px] text-[#66686D]">Note</div>
          </div>
          <span className="h-6 w-px bg-[#E0E0DB]" />
          <div className="flex-1">
            <div className="text-xs font-bold text-[#1E1F21]">{draftArtisan.instagramFeed.length}</div>
            <div className="text-[10px] text-[#66686D]">Photos</div>
          </div>
          <span className="h-6 w-px bg-[#E0E0DB]" />
          <div className="flex-1">
            <div className="text-xs font-bold text-[#9B7D48] truncate">
              {formatPrice(draftArtisan.basePriceEUR, currentCurrency)}
            </div>
            <div className="text-[10px] text-[#66686D]">Dès</div>
          </div>
        </div>

        {/* Bio + Localisation */}
        <div className="space-y-2">
          <p className="text-xs text-[#3A3C40] leading-relaxed">{draftArtisan.bio}</p>
          <div className="flex items-start gap-1.5 text-[11px] text-[#66686D]">
            <MapPin className="w-3.5 h-3.5 text-[#B5945B] shrink-0 mt-0.5" />
            <span>{draftArtisan.address}</span>
          </div>
          {draftArtisan.phone && (
            <div className="flex items-center gap-1.5 text-[11px] text-[#66686D]">
              <Phone className="w-3.5 h-3.5 text-[#B5945B] shrink-0" />
              <span>{draftArtisan.phone}</span>
            </div>
          )}
        </div>

        {/* Spécialités */}
        <div className="flex flex-wrap gap-1.5">
          {draftArtisan.specialties.slice(0, 4).map((s) => (
            <span
              key={s}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#EAEAE6] text-[#1E1F21] border border-[#DCDCD6]"
            >
              {s}
            </span>
          ))}
        </div>

        {/* Prestations */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#66686D]">
            Prestations ({draftArtisan.services.length})
          </div>
          {draftArtisan.services.slice(0, 3).map((srv) => (
            <div
              key={srv.id}
              className="p-3 rounded-xl bg-white border border-[#E0E0DB] flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#1E1F21] truncate">{srv.name}</div>
                <div className="text-[10px] text-[#66686D] flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3 text-[#B5945B]" /> {srv.durationMinutes} min
                </div>
              </div>
              <span className="text-xs font-bold text-[#1E1F21] shrink-0">
                {formatPrice(srv.priceEUR, currentCurrency)}
              </span>
            </div>
          ))}
        </div>

        {/* Mini-galerie */}
        {draftArtisan.instagramFeed.length > 0 && (
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#66686D]">
              Galerie ({draftArtisan.instagramFeed.length})
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {draftArtisan.instagramFeed.slice(0, 6).map((p) => (
                <div key={p.id} className="aspect-square rounded-lg overflow-hidden bg-[#EAEAE6] border border-[#E0E0DB]">
                  {p.image && <img src={p.image} alt={p.title} className="w-full h-full object-cover" />}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Barre d'action basse (aperçu téléphone) */}
      {compact && (
        <div className="sticky bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#E0E0DB] px-3.5 py-2.5 flex items-center gap-2">
          <span className="flex-1 py-2 rounded-full bg-[#232426] text-white text-xs font-semibold text-center">
            Réserver
          </span>
          <span className="px-3 py-2 rounded-full bg-[#EAEAE6] text-[#1E1F21] text-xs font-semibold inline-flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5 text-[#B5945B]" /> Chat
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Barre supérieure : Statut validation auto + bascule Mobile Édition/Aperçu */}
      <div className="card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#232426] text-[#D8C194] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </span>
          <div>
            <div className="text-sm sm:text-base font-bold text-[#1E1F21]">
              {completeness.isComplete
                ? 'Fiche complète · Validation automatique active'
                : `Complétez (${completeness.missing.join(', ')}) pour une fiche optimale`}
            </div>
            <p className="text-xs text-[#66686D]">
              Prévisualisez votre espace prestataire en direct sur ordinateur et sur téléphone avant d’enregistrer.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Switcher Édition / Aperçu sur mobile */}
          <div className="flex lg:hidden rounded-full bg-[#EAEAE6] p-1 border border-[#DCDCD6] w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setMobilePane('edit')}
              className={`flex-1 sm:flex-none px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                mobilePane === 'edit' ? 'bg-[#232426] text-white' : 'text-[#66686D]'
              }`}
            >
              Modifier
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('preview')}
              className={`flex-1 sm:flex-none px-4 py-1.5 rounded-full text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 ${
                mobilePane === 'preview' ? 'bg-[#232426] text-white' : 'text-[#66686D]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Aperçu direct
            </button>
          </div>

          {onOpenPublicProfile && (
            <button
              type="button"
              onClick={onOpenPublicProfile}
              className="hidden sm:inline-flex btn-ghost !py-2 !px-4 !text-xs"
            >
              <Eye className="w-3.5 h-3.5 text-[#B5945B]" /> Fiche publique
            </button>
          )}
        </div>
      </div>

      {/* Grille principale : Formulaire à gauche + Aperçu Prestataire (Téléphone / Bureau) à droite */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* COLONNE ÉDITION */}
        <div className={`flex-1 w-full space-y-6 ${mobilePane === 'preview' ? 'hidden lg:block' : 'block'}`}>
          <form onSubmit={handleSave} className="space-y-6">
            {/* Identité & Description */}
            <div className="card p-5 sm:p-7 space-y-5">
              <div>
                <span className="eyebrow text-[#B5945B]">Identité & Description</span>
                <h2 className="text-xl sm:text-2xl font-bold text-[#1E1F21] mt-1">Modifier ma Maison</h2>
                <p className="text-sm text-[#66686D] mt-0.5">
                  L’aperçu se met à jour en temps réel pendant votre saisie.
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
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 bg-[#EAEAE6] text-[#1E1F21] border border-[#DCDCD6] text-xs font-medium rounded-full px-2.5 py-1"
                      >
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
                      className="flex-1 min-w-[90px] outline-none bg-transparent text-sm py-1"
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

            {/* Localisation + Photos Profil / Couverture */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="eyebrow text-[#B5945B]">Localisation</span>
                    <h3 className="text-lg font-bold text-[#1E1F21] mt-0.5">Adresse & GPS</h3>
                  </div>
                  <button type="button" onClick={handleLocate} className="btn-ghost !py-2 !px-3 !text-xs">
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
                <div className="grid grid-cols-2 gap-3 text-xs text-[#66686D] bg-[#F4F4F2] p-3 rounded-xl border border-line">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#B5945B]" /> Lat : <strong className="text-[#1E1F21]">{lat}</strong>
                  </div>
                  <div>
                    Lng : <strong className="text-[#1E1F21]">{lng}</strong>
                  </div>
                </div>
              </div>

              <div className="card p-5 sm:p-6 flex flex-col justify-between space-y-4">
                <div>
                  <span className="eyebrow text-[#B5945B]">Visuels</span>
                  <h3 className="text-lg font-bold text-[#1E1F21] mt-0.5">Profil & Couverture</h3>
                </div>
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
                    hint="Bannière"
                    value={artisan.coverImage}
                    aspect="aspect-square"
                    onFile={async (f) => onSaveProfile({ coverImage: await fileToDataUrl(f, 900) })}
                    onRemove={artisan.coverImage ? () => onSaveProfile({ coverImage: '' }) : undefined}
                  />
                </div>
                <button type="submit" className="btn-ink w-full">
                  <Save className="w-4 h-4" /> Enregistrer mes modifications
                </button>
              </div>
            </div>
          </form>

          {/* Prestations & Tarifs rapides */}
          <section className="card p-5 sm:p-7 space-y-5">
            <div>
              <span className="eyebrow text-[#B5945B]">Grille Tarifaire</span>
              <h3 className="text-xl font-bold text-[#1E1F21] mt-1">Mes prestations ({services.length})</h3>
            </div>

            <div className="grid sm:grid-cols-[1fr_110px_130px_auto] gap-3 items-end p-4 rounded-2xl bg-[#F4F4F2] border border-line">
              <Field label="Prestation">
                <input
                  className="field !py-2.5"
                  value={newSvcName}
                  onChange={(e) => setNewSvcName(e.target.value)}
                  placeholder="Ex : Ensemble Sénateur Brodé"
                />
              </Field>
              <Field label="Durée (min)">
                <input
                  type="number"
                  min={15}
                  step={15}
                  className="field !py-2.5"
                  value={newSvcDuration}
                  onChange={(e) => setNewSvcDuration(Number(e.target.value))}
                />
              </Field>
              <Field label="Tarif (FCFA)">
                <input
                  type="number"
                  min={1000}
                  step={500}
                  className="field !py-2.5"
                  value={newSvcPriceFCFA}
                  onChange={(e) => setNewSvcPriceFCFA(Number(e.target.value))}
                />
              </Field>
              <button
                type="button"
                onClick={handleAddService}
                disabled={!newSvcName.trim()}
                className="btn-ink !py-2.5 !px-4"
              >
                <Plus className="w-4 h-4" /> Ajouter
              </button>
            </div>

            <div className="space-y-2.5">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className="p-3.5 rounded-2xl bg-white border border-line flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#1E1F21] truncate">{srv.name}</div>
                    <div className="text-xs text-[#66686D]">{srv.durationMinutes} min</div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-bold text-[#1E1F21]">{formatPrice(srv.priceEUR, currentCurrency)}</span>
                    {services.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveService(srv.id)}
                        className="p-2 rounded-full hover:bg-[#F4F4F2] text-[#66686D] hover:text-danger transition"
                        aria-label="Retirer la prestation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Galerie Photos de la Maison */}
          <section className="card p-5 sm:p-7 space-y-5">
            <div>
              <span className="eyebrow text-[#B5945B]">Galerie & Réalisations</span>
              <h3 className="text-xl font-bold text-[#1E1F21] mt-1">
                Mes photos ({artisan.instagramFeed.length})
              </h3>
              <p className="text-sm text-[#66686D]">Ajoutez ou retirez vos réalisations à tout moment.</p>
            </div>

            <form
              onSubmit={handlePublishPhoto}
              className="grid sm:grid-cols-[180px_1fr] gap-4 p-4 rounded-2xl bg-[#F4F4F2] border border-line"
            >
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
                  <button type="submit" disabled={!newPhoto} className="btn-ink w-full sm:w-auto">
                    <Plus className="w-4 h-4" /> Publier dans ma galerie
                  </button>
                </div>
              </div>
            </form>

            {artisan.instagramFeed.length === 0 ? (
              <div className="p-7 text-center rounded-2xl border border-dashed border-line text-[#66686D]">
                <ImageIcon className="w-7 h-7 mx-auto mb-2 opacity-60" />
                <p className="text-sm font-medium text-[#1E1F21]">Aucune photo dans votre galerie pour le moment.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {artisan.instagramFeed.map((post) => (
                  <div key={post.id} className="rounded-2xl overflow-hidden bg-white border border-line relative group">
                    <div className="relative aspect-square bg-[#EAEAE6]">
                      {post.image && <img src={post.image} alt={post.title} className="w-full h-full object-cover" />}
                      <button
                        type="button"
                        onClick={() => onRemovePhoto(post.id)}
                        className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-[#232426]/85 hover:bg-danger text-white text-[11px] font-semibold flex items-center gap-1 transition"
                      >
                        <Trash2 className="w-3 h-3" /> Retirer
                      </button>
                    </div>
                    <div className="p-3 text-xs font-semibold text-[#1E1F21] truncate">{post.title}</div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* COLONNE DROITE STICKY : APERÇU PRESTATAIRE EN DIRECT (TÉLÉPHONE & BUREAU) */}
        <aside
          className={`w-full lg:w-[410px] shrink-0 lg:sticky lg:top-24 space-y-4 ${
            mobilePane === 'edit' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="eyebrow text-[#B5945B]">Aperçu en direct</span>
                <h3 className="text-lg font-bold text-[#1E1F21]">Rendu client</h3>
              </div>

              {/* Bascule Téléphone / Bureau */}
              <div className="flex items-center rounded-full bg-[#EAEAE6] p-1 border border-[#DCDCD6]">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('phone')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    previewDevice === 'phone' ? 'bg-[#232426] text-white' : 'text-[#66686D] hover:text-[#1E1F21]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" /> Téléphone
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    previewDevice === 'desktop' ? 'bg-[#232426] text-white' : 'text-[#66686D] hover:text-[#1E1F21]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" /> Bureau
                </button>
              </div>
            </div>

            {/* Bascule Fiche / Carte */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPreviewView('profile')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                  previewView === 'profile'
                    ? 'bg-[#232426] text-white border-[#232426]'
                    : 'bg-[#F4F4F2] text-[#66686D] border-[#E0E0DB] hover:text-[#1E1F21]'
                }`}
              >
                Fiche Maison
              </button>
              <button
                type="button"
                onClick={() => setPreviewView('card')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                  previewView === 'card'
                    ? 'bg-[#232426] text-white border-[#232426]'
                    : 'bg-[#F4F4F2] text-[#66686D] border-[#E0E0DB] hover:text-[#1E1F21]'
                }`}
              >
                Carte Catalogue
              </button>
            </div>

            {/* ZONE D'APERÇU */}
            {previewDevice === 'phone' ? (
              <div className="flex justify-center pt-1">
                {/* Cadre smartphone réaliste */}
                <div className="w-full max-w-[330px] rounded-[40px] border-[9px] border-[#232426] bg-[#F4F4F2] shadow-2xl overflow-hidden flex flex-col">
                  {/* Barre d'état téléphone */}
                  <div className="bg-[#232426] text-white px-5 pt-2 pb-2 flex items-center justify-between text-[10px] font-semibold">
                    <span>9:41</span>
                    <span className="w-16 h-3.5 rounded-full bg-black/70" />
                    <span className="tracking-wider">5G · 100%</span>
                  </div>

                  {/* Contenu écran téléphone scrollable */}
                  <div className="h-[520px] overflow-y-auto no-scrollbar">
                    {previewView === 'card' ? (
                      <div className="p-3.5 space-y-3">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-xs font-bold text-[#1E1F21]">SIKA · Lomé</span>
                          <span className="text-[10px] text-[#66686D]">Vue Mobile</span>
                        </div>
                        <ArtisanCard
                          artisan={draftArtisan}
                          currentCurrency={currentCurrency}
                          onOpenProfile={() => setPreviewView('profile')}
                        />
                      </div>
                    ) : (
                      renderProfilePreviewContent(true)
                    )}
                  </div>

                  {/* Indicateur home iOS/Android */}
                  <div className="bg-white py-2 flex justify-center border-t border-[#E0E0DB]">
                    <span className="w-24 h-1 rounded-full bg-[#232426]/25" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#DCDCD6] bg-[#F4F4F2] overflow-hidden shadow-sm">
                {/* Barre navigateur bureau */}
                <div className="bg-[#EAEAE6] border-b border-[#DCDCD6] px-3.5 py-2 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C8C8C0]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C8C8C0]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C8C8C0]" />
                  <span className="ml-2 flex-1 text-[10px] text-[#66686D] bg-white border border-[#E0E0DB] rounded-full px-3 py-0.5 truncate">
                    sika-lome.com/maison/{houseName.toLowerCase().replace(/\s+/g, '-')}
                  </span>
                </div>

                <div className="max-h-[540px] overflow-y-auto">
                  {previewView === 'card' ? (
                    <div className="p-4">
                      <ArtisanCard
                        artisan={draftArtisan}
                        currentCurrency={currentCurrency}
                        onOpenProfile={() => setPreviewView('profile')}
                      />
                    </div>
                  ) : (
                    renderProfilePreviewContent(false)
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
