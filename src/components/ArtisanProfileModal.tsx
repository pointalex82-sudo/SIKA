import React, { useEffect, useState } from 'react';
import { Artisan, Category, Currency, InstagramPost, ServiceItem, MorphoProfile } from '../types';
import { formatPrice } from '../utils/currency';
import { addArtisanReview, getReviewsForArtisan } from '../services/chatService';
import {
  X,
  Star,
  MapPin,
  ShieldCheck,
  Heart,
  MessageCircle,
  Calendar,
  Phone,
  MessageSquare,
  Scissors,
  Sparkles,
  ExternalLink,
  Clock,
  Image as ImageIcon,
} from 'lucide-react';

interface ArtisanProfileModalProps {
  artisan: Artisan | null;
  isOpen: boolean;
  onClose: () => void;
  currentCurrency: Currency;
  savedMorpho: MorphoProfile | null;
  onOpenChat: (artisan: Artisan, modelAttachment?: InstagramPost) => void;
  onOpenWhatsApp: (artisan: Artisan, customMessage?: string) => void;
  onBookService: (artisan: Artisan, service: ServiceItem) => void;
}

const CAT_LABEL: Record<Category, string> = {
  couture: 'Maison de Couture',
  coiffure: 'Studio Capillaire',
  maquillage: 'Studio Make-up',
  barbier: 'Barber Club',
};

export const ArtisanProfileModal: React.FC<ArtisanProfileModalProps> = ({
  artisan,
  isOpen,
  onClose,
  currentCurrency,
  savedMorpho,
  onOpenChat,
  onOpenWhatsApp,
  onBookService,
}) => {
  const [activeTab, setActiveTab] = useState<'feed' | 'services' | 'map' | 'reviews'>('services');
  const [selectedPost, setSelectedPost] = useState<InstagramPost | null>(null);
  const [likesState, setLikesState] = useState<Record<string, { count: number; liked: boolean }>>({});

  const DEFAULT_REVIEWS = [
    {
      id: 'rev-1',
      author: 'Sena K.',
      rating: 5,
      date: 'Il y a 3 jours',
      comment:
        'Confection exceptionnelle. Grâce au Passeport Morphologique SIKA, les épaules et la taille tombaient au millimètre dès le premier essayage !',
      service: 'Sur-mesure',
    },
    {
      id: 'rev-2',
      author: 'Mawuli D.',
      rating: 5,
      date: 'La semaine dernière',
      comment:
        'Une Maison d’une rare exigence à Lomé. L’accueil privé et la qualité des finitions sont remarquables.',
      service: 'Prestation Signature',
    },
  ];
  const [customReviews, setCustomReviews] =
    useState<Array<{ id: string; author: string; rating: number; date: string; comment: string; service: string }>>(
      DEFAULT_REVIEWS
    );

  useEffect(() => {
    if (!artisan) return;
    const stored = getReviewsForArtisan(artisan.id);
    setCustomReviews([...stored, ...DEFAULT_REVIEWS]);
    setActiveTab(artisan.instagramFeed.length > 0 ? 'feed' : 'services');
  }, [artisan?.id]);

  const [newReviewAuthor, setNewReviewAuthor] = useState('');
  const [newReviewComment, setNewReviewComment] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [showReviewSuccess, setShowReviewSuccess] = useState(false);

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!artisan || !newReviewAuthor.trim() || !newReviewComment.trim()) return;

    const stored = addArtisanReview({
      id: `rev-${Date.now()}`,
      artisanId: artisan.id,
      author: newReviewAuthor.trim(),
      rating: newReviewRating,
      date: "Aujourd'hui",
      comment: newReviewComment.trim(),
      service: 'Expérience Client Vérifiée',
    });
    setCustomReviews([...stored, ...DEFAULT_REVIEWS]);

    setNewReviewAuthor('');
    setNewReviewComment('');
    setShowReviewSuccess(true);
    setTimeout(() => setShowReviewSuccess(false), 3000);
  };

  if (!isOpen || !artisan) return null;

  const isCouture = artisan.category === 'couture';
  const nameParts = artisan.name.split('—').map((s) => s.trim());
  const houseName = nameParts[0] || artisan.name;
  const masterName = nameParts[1] || '';
  const district = artisan.address.split(',').slice(-2, -1)[0]?.replace('Quartier', '').trim() || artisan.city;
  const displayCover = artisan.coverImage || artisan.instagramFeed[0]?.image;
  const primaryService = artisan.services[0];

  const handleToggleLike = (post: InstagramPost) => {
    const current = likesState[post.id] || { count: post.likes, liked: false };
    setLikesState({
      ...likesState,
      [post.id]: {
        count: current.liked ? current.count - 1 : current.count + 1,
        liked: !current.liked,
      },
    });
  };

  const getPostLikes = (post: InstagramPost) => (likesState[post.id] ? likesState[post.id].count : post.likes);
  const isPostLiked = (post: InstagramPost) => likesState[post.id]?.liked || false;

  const googleMapsUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    `${artisan.address}, ${artisan.city}`
  )}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="fixed inset-0 z-50 bg-[#1E1F21]/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-[#F4F4F2] rounded-t-[28px] sm:rounded-3xl shadow-2xl border border-[#E0E0DB] overflow-hidden flex flex-col max-h-[96vh] sm:max-h-[92vh]">
        {/* Poignée mobile */}
        <div className="sm:hidden pt-2.5 pb-1 bg-[#F4F4F2] flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-[#CFCFC8]" />
        </div>

        {/* Barre supérieure sticky */}
        <div className="sticky top-0 z-20 bg-[#F4F4F2]/95 backdrop-blur-md border-b border-[#E0E0DB] px-4 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#66686D] min-w-0">
            <span className="font-bold text-[#1E1F21] truncate">{houseName}</span>
            <span>·</span>
            <span className="truncate">{artisan.city}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer la fiche"
            className="w-9 h-9 rounded-full bg-white border border-[#E0E0DB] text-[#1E1F21] hover:border-[#232426] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contenu scrollable */}
        <div className="overflow-y-auto flex-1">
          {/* BANNIÈRE COUVERTURE ARCHITECTURALE */}
          <div className="relative h-32 sm:h-44 w-full bg-[#EAEAE6] border-b border-[#E0E0DB] overflow-hidden">
            {displayCover ? (
              <img src={displayCover} alt={houseName} className="w-full h-full object-cover" />
            ) : (
              <div className="relative w-full h-full flex items-center justify-center">
                <div className="pointer-events-none absolute inset-4 rounded-2xl border border-[#D4D4CE]/80" />
                <span className="pointer-events-none font-editorial italic text-[116px] sm:text-[148px] leading-none text-[#1E1F21]/[0.05] select-none">
                  {houseName[0] || 'S'}
                </span>
              </div>
            )}
            <div className="absolute top-3.5 left-4 sm:left-6 right-4 sm:right-6 flex flex-wrap items-center justify-between gap-2">
              <span className="bg-white/94 backdrop-blur-xs text-[#1E1F21] border border-[#DCDCD6] text-xs font-semibold px-3 py-1 rounded-full">
                {CAT_LABEL[artisan.category]}
              </span>
              {artisan.verified && (
                <span className="inline-flex items-center gap-1 bg-[#232426]/92 text-[#D8C194] text-xs font-semibold px-3 py-1 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5" /> Maison Vérifiée
                </span>
              )}
            </div>
          </div>

          <div className="px-4 sm:px-8 pb-8 space-y-6">
            {/* CARTE D'IDENTITÉ PRESTATAIRE BIEN POSITIONNÉE (SANS CHEVAUCHEMENT) */}
            <div className="bg-white rounded-2xl border border-[#E0E0DB] p-5 sm:p-6 -mt-8 relative z-10 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex items-start gap-4 min-w-0">
                  {/* Avatar / Monogramme encadré proprement */}
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl p-1 bg-[#F4F4F2] border border-[#E0E0DB] shrink-0 overflow-hidden">
                    {artisan.avatar ? (
                      <img
                        src={artisan.avatar}
                        alt={houseName}
                        className="w-full h-full object-cover rounded-xl"
                      />
                    ) : (
                      <div className="w-full h-full rounded-xl bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-2xl sm:text-3xl font-bold">
                        {houseName[0] || 'S'}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E1F21] leading-tight">
                      {houseName}
                    </h2>
                    {masterName && (
                      <p className="text-xs sm:text-sm font-semibold text-[#9B7D48]">{masterName}</p>
                    )}
                    <p className="text-sm text-[#66686D] leading-snug">{artisan.title}</p>
                  </div>
                </div>

                {/* Actions Desktop / Tablette bien alignées */}
                <div className="hidden sm:flex flex-wrap items-center gap-2 shrink-0">
                  {primaryService && (
                    <button
                      onClick={() => onBookService(artisan, primaryService)}
                      className="btn-saffron !py-2.5 !px-4 !text-sm"
                    >
                      <Calendar className="w-4 h-4" /> Réserver
                    </button>
                  )}
                  <button
                    onClick={() => onOpenChat(artisan)}
                    className="btn-ink !py-2.5 !px-4 !text-sm"
                  >
                    <MessageSquare className="w-4 h-4" /> Conciergerie
                  </button>
                  <button
                    onClick={() => onOpenWhatsApp(artisan)}
                    className="btn-ghost !py-2.5 !px-4 !text-sm"
                  >
                    <Phone className="w-4 h-4 text-[#B5945B]" /> WhatsApp
                  </button>
                </div>
              </div>

              {/* Barre de chiffres clés équilibrée en 4 colonnes */}
              <div className="mt-5 pt-4 border-t border-[#ECECE7] grid grid-cols-2 sm:grid-cols-4 gap-3 text-center sm:text-left">
                <div className="rounded-xl bg-[#F4F4F2] px-3.5 py-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66686D]">Note</div>
                  <div className="text-base font-extrabold text-[#1E1F21] flex items-center justify-center sm:justify-start gap-1 mt-0.5">
                    <Star className="w-4 h-4 fill-[#B5945B] text-[#B5945B]" />
                    <span>{artisan.rating.toFixed(1)}</span>
                    <span className="text-xs font-medium text-[#66686D]">({artisan.reviewsCount})</span>
                  </div>
                </div>

                <div className="rounded-xl bg-[#F4F4F2] px-3.5 py-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66686D]">Tarif d’entrée</div>
                  <div className="text-base font-extrabold text-[#9B7D48] mt-0.5 truncate">
                    {formatPrice(artisan.basePriceEUR, currentCurrency)}
                  </div>
                </div>

                <div className="rounded-xl bg-[#F4F4F2] px-3.5 py-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66686D]">Quartier</div>
                  <div className="text-sm font-bold text-[#1E1F21] mt-1 truncate">
                    {district}, {artisan.city}
                  </div>
                </div>

                <div className="rounded-xl bg-[#F4F4F2] px-3.5 py-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66686D]">Clients servis</div>
                  <div className="text-base font-extrabold text-[#1E1F21] mt-0.5">
                    {artisan.stats.clients > 0 ? `${artisan.stats.clients}+` : 'Nouveau'}
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION À PROPOS + INFOS PRATIQUES STRUCTURÉES */}
            <div className="flex flex-col lg:flex-row gap-5 items-stretch">
              <div className="flex-1 bg-white rounded-2xl border border-[#E0E0DB] p-5 space-y-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B5945B]">
                    À propos de la Maison
                  </span>
                  <p className="mt-2 text-sm sm:text-base text-[#3A3C40] leading-relaxed">{artisan.bio}</p>
                </div>

                <div className="pt-2 border-t border-[#ECECE7] space-y-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#66686D] block">
                    Spécialités & Savoir-faire
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {artisan.specialties.map((spec) => (
                      <span
                        key={spec}
                        className="text-xs font-medium px-3 py-1 rounded-full bg-[#EAEAE6] text-[#1E1F21] border border-[#DCDCD6]"
                      >
                        {spec}
                      </span>
                    ))}
                    {isCouture && (
                      <button
                        onClick={() =>
                          onOpenChat(artisan, {
                            id: `pin-req-${Date.now()}`,
                            image: artisan.coverImage,
                            title: 'Modèle d’inspiration personnel',
                            likes: 0,
                            comments: 0,
                            tag: 'Inspiration',
                          })
                        }
                        className="text-xs font-semibold px-3 py-1 rounded-full bg-[#232426] text-[#D8C194] hover:bg-[#35373A] transition inline-flex items-center gap-1.5"
                      >
                        <Scissors className="w-3 h-3" /> Envoyer un modèle d’inspiration
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Bloc Infos pratiques bien aligné */}
              <div className="lg:w-[310px] shrink-0 bg-white rounded-2xl border border-[#E0E0DB] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3.5">
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B5945B] block">
                    Infos pratiques
                  </span>

                  <div className="flex items-start gap-2.5 text-sm">
                    <MapPin className="w-4 h-4 text-[#B5945B] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-[#1E1F21] leading-snug">{artisan.address}</div>
                      <div className="text-xs text-[#66686D]">{artisan.city}, {artisan.country}</div>
                    </div>
                  </div>

                  {artisan.phone && (
                    <a
                      href={`tel:${artisan.phone.replace(/\s+/g, '')}`}
                      className="flex items-center gap-2.5 text-sm font-semibold text-[#1E1F21] hover:text-[#9B7D48] transition"
                    >
                      <Phone className="w-4 h-4 text-[#B5945B] shrink-0" />
                      <span>{artisan.phone}</span>
                    </a>
                  )}

                  {artisan.verificationDossier?.yearsExperience ? (
                    <div className="flex items-center gap-2.5 text-sm text-[#3A3C40]">
                      <ShieldCheck className="w-4 h-4 text-[#B5945B] shrink-0" />
                      <span>{artisan.verificationDossier.yearsExperience} ans d’expérience</span>
                    </div>
                  ) : null}
                </div>

                <div className="pt-3 border-t border-[#ECECE7] flex items-center gap-2">
                  <button
                    onClick={() => onOpenWhatsApp(artisan)}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#F4F4F2] hover:bg-[#EAEAE6] border border-[#DCDCD6] text-xs font-semibold text-[#1E1F21] transition text-center"
                  >
                    WhatsApp direct
                  </button>
                  <button
                    onClick={() => setActiveTab('map')}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#F4F4F2] hover:bg-[#EAEAE6] border border-[#DCDCD6] text-xs font-semibold text-[#1E1F21] transition text-center"
                  >
                    Voir la carte
                  </button>
                </div>
              </div>
            </div>

            {/* ONGLETS SCROLLABLES SUR TÉLÉPHONE */}
            <div className="flex items-center gap-6 overflow-x-auto no-scrollbar border-b border-[#E0E0DB] text-xs sm:text-sm uppercase tracking-wider font-semibold -mx-4 px-4 sm:mx-0 sm:px-0">
              <button
                onClick={() => setActiveTab('services')}
                className={`pb-3 border-b-2 transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'services'
                    ? 'border-[#B5945B] text-[#1E1F21]'
                    : 'border-transparent text-[#66686D] hover:text-[#1E1F21]'
                }`}
              >
                <span>Prestations ({artisan.services.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('feed')}
                className={`pb-3 border-b-2 transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'feed'
                    ? 'border-[#B5945B] text-[#1E1F21]'
                    : 'border-transparent text-[#66686D] hover:text-[#1E1F21]'
                }`}
              >
                <span>Galerie</span>
                <span className="text-[11px] bg-[#EAEAE6] border border-[#DCDCD6] px-2 py-0.5 rounded-full">
                  {artisan.instagramFeed.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('map')}
                className={`pb-3 border-b-2 transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'map'
                    ? 'border-[#B5945B] text-[#1E1F21]'
                    : 'border-transparent text-[#66686D] hover:text-[#1E1F21]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Localisation</span>
              </button>

              <button
                onClick={() => setActiveTab('reviews')}
                className={`pb-3 border-b-2 transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'reviews'
                    ? 'border-[#B5945B] text-[#1E1F21]'
                    : 'border-transparent text-[#66686D] hover:text-[#1E1F21]'
                }`}
              >
                <Star className="w-3.5 h-3.5" />
                <span>Avis ({customReviews.length})</span>
              </button>
            </div>

            {/* TAB 1 : PRESTATIONS & TARIFS */}
            {activeTab === 'services' && (
              <div className="space-y-3.5">
                {isCouture && savedMorpho && (
                  <div className="bg-[#EAEAE6] border border-[#DCDCD6] rounded-2xl p-3.5 flex items-center gap-2.5 text-xs sm:text-sm text-[#1E1F21]">
                    <Sparkles className="w-4 h-4 text-[#B5945B] shrink-0" />
                    <span>
                      <strong>Passeport Morpho IA ({savedMorpho.silhouette})</strong> prêt : vos mesures seront jointes
                      automatiquement à votre réservation.
                    </span>
                  </div>
                )}

                {artisan.services.map((service) => (
                  <div
                    key={service.id}
                    className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E0E0DB] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#B5945B]/65 transition"
                  >
                    <div className="space-y-1 min-w-0">
                      <h5 className="text-base sm:text-lg font-bold text-[#1E1F21]">{service.name}</h5>
                      <p className="text-xs sm:text-sm text-[#66686D] leading-relaxed">{service.description}</p>
                      <div className="flex items-center gap-1.5 text-xs text-[#66686D] pt-0.5">
                        <Clock className="w-3.5 h-3.5 text-[#B5945B]" />
                        <span>Durée estimée : {service.durationMinutes} min</span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto shrink-0 gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#ECECE7]">
                      <div className="sm:text-right">
                        <span className="text-lg sm:text-xl font-extrabold text-[#1E1F21] block">
                          {formatPrice(service.priceEUR, currentCurrency)}
                        </span>
                        <span className="text-[11px] text-[#66686D]">Tarif indicatif</span>
                      </div>

                      <button
                        onClick={() => onBookService(artisan, service)}
                        className="btn-ink !py-2 !px-4 !text-sm"
                      >
                        Réserver
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 2 : GALERIE RÉALISATIONS */}
            {activeTab === 'feed' && (
              <div className="space-y-4">
                {artisan.instagramFeed.length === 0 ? (
                  <div className="p-10 text-center rounded-2xl bg-white border border-[#E0E0DB] text-sm text-[#66686D]">
                    <ImageIcon className="w-7 h-7 mx-auto mb-2 text-[#B5945B] opacity-70" />
                    <p className="font-medium text-[#1E1F21]">Aucune photo publiée pour le moment.</p>
                    <p className="text-xs mt-1">Les réalisations ajoutées depuis l’espace Pro ou l’onglet + apparaîtront ici.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
                    {artisan.instagramFeed.map((post) => (
                      <button
                        type="button"
                        key={post.id}
                        onClick={() => setSelectedPost(post)}
                        className="group relative aspect-square rounded-2xl overflow-hidden bg-[#EAEAE6] border border-[#E0E0DB] text-left"
                      >
                        {post.image ? (
                          <img
                            src={post.image}
                            alt={post.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs font-semibold text-[#1E1F21]">
                            {post.title}
                          </div>
                        )}
                        <div className="absolute inset-0 bg-[#1E1F21]/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-3 text-white text-center">
                          <div className="flex items-center gap-3 text-xs font-bold mb-1.5">
                            <span className="flex items-center gap-1">
                              <Heart className="w-3.5 h-3.5 fill-white" /> {getPostLikes(post)}
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageCircle className="w-3.5 h-3.5 fill-white" /> {post.comments}
                            </span>
                          </div>
                          <p className="text-xs font-medium line-clamp-2">{post.title}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3 : LOCALISATION & CARTE */}
            {activeTab === 'map' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-white border border-[#E0E0DB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-base font-bold text-[#1E1F21]">{houseName}</h4>
                    <p className="text-sm text-[#66686D]">{artisan.address}</p>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${artisan.address}, ${artisan.city}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost !py-2 !px-4 !text-xs self-start sm:self-auto"
                  >
                    <span>Ouvrir dans Maps</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#B5945B]" />
                  </a>
                </div>

                <div className="w-full h-72 sm:h-80 rounded-2xl overflow-hidden border border-[#E0E0DB] bg-[#EAEAE6]">
                  <iframe
                    title={`Localisation Maps de ${artisan.name}`}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    allowFullScreen
                    src={googleMapsUrl}
                  />
                </div>
              </div>
            )}

            {/* TAB 4 : AVIS VÉRIFIÉS */}
            {activeTab === 'reviews' && (
              <div className="space-y-5">
                <div className="p-4 sm:p-5 rounded-2xl bg-[#EAEAE6] border border-[#DCDCD6] space-y-3">
                  <h5 className="font-bold text-sm sm:text-base text-[#1E1F21]">Laisser un avis</h5>
                  <form onSubmit={handleAddReview} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Votre prénom / nom…"
                        value={newReviewAuthor}
                        onChange={(e) => setNewReviewAuthor(e.target.value)}
                        className="field !py-2.5 !text-sm"
                      />
                      <div className="flex items-center gap-2 bg-white px-3.5 py-2.5 border border-[#E0E0DB] rounded-2xl text-sm">
                        <span className="text-[#66686D]">Note :</span>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button type="button" key={s} onClick={() => setNewReviewRating(s)}>
                            <Star
                              className={`w-4 h-4 ${
                                s <= newReviewRating ? 'fill-[#B5945B] text-[#B5945B]' : 'text-[#D4D4CE]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      required
                      placeholder="Partagez votre expérience chez cette Maison…"
                      value={newReviewComment}
                      onChange={(e) => setNewReviewComment(e.target.value)}
                      className="field !py-2.5 !text-sm resize-none"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {showReviewSuccess ? (
                        <span className="text-[#9B7D48] font-semibold text-xs">
                          ✓ Merci ! Votre avis a été publié.
                        </span>
                      ) : (
                        <span className="text-xs text-[#66686D]">Avis certifié SIKA</span>
                      )}
                      <button type="submit" className="btn-ink !py-2 !px-4 !text-xs">
                        Publier l’avis
                      </button>
                    </div>
                  </form>
                </div>

                <div className="space-y-3">
                  {customReviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-2xl bg-white border border-[#E0E0DB] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#232426] text-[#D8C194] font-bold flex items-center justify-center text-xs shrink-0">
                            {rev.author[0]}
                          </div>
                          <div>
                            <span className="font-semibold text-sm text-[#1E1F21] block leading-tight">
                              {rev.author}
                            </span>
                            <span className="text-xs text-[#66686D]">{rev.service}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-[#B5945B] text-[#B5945B]" />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-[#3A3C40] leading-relaxed">« {rev.comment} »</p>
                      <span className="text-xs text-[#66686D] block">{rev.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* BARRE BASSE STICKY SPÉCIALE TÉLÉPHONE */}
        <div className="sm:hidden sticky bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur-md border-t border-[#E0E0DB] px-4 py-3 safe-bottom flex items-center justify-between gap-2.5 shrink-0">
          <div className="min-w-0">
            <span className="text-[11px] text-[#66686D] block leading-none">À partir de</span>
            <span className="text-sm font-extrabold text-[#1E1F21] truncate block mt-0.5">
              {formatPrice(artisan.basePriceEUR, currentCurrency)}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onOpenChat(artisan)}
              className="px-3.5 py-2.5 rounded-full bg-[#EAEAE6] text-[#1E1F21] text-xs font-semibold inline-flex items-center gap-1.5 border border-[#DCDCD6]"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#B5945B]" /> Chat
            </button>
            {primaryService ? (
              <button
                onClick={() => onBookService(artisan, primaryService)}
                className="px-4 py-2.5 rounded-full bg-[#232426] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-[#D8C194]" /> Réserver
              </button>
            ) : (
              <button
                onClick={() => onOpenWhatsApp(artisan)}
                className="px-4 py-2.5 rounded-full bg-[#232426] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-[#D8C194]" /> Contacter
              </button>
            )}
          </div>
        </div>
      </div>

      {/* LIGHTBOX PHOTO */}
      {selectedPost && (
        <div className="fixed inset-0 z-60 bg-black/90 flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="relative max-w-3xl w-full bg-[#1E1F21] text-[#F4F4F2] rounded-2xl overflow-hidden border border-white/10 flex flex-col md:flex-row max-h-[88vh]">
            <button
              onClick={() => setSelectedPost(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/90 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {selectedPost.image && (
              <div className="md:w-3/5 bg-black flex items-center justify-center">
                <img
                  src={selectedPost.image}
                  alt={selectedPost.title}
                  className="max-h-[45vh] md:max-h-[85vh] w-full object-contain"
                />
              </div>
            )}

            <div className={`${selectedPost.image ? 'md:w-2/5' : 'w-full'} p-5 sm:p-6 flex flex-col justify-between gap-4`}>
              <div className="space-y-3">
                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  {artisan.avatar ? (
                    <img src={artisan.avatar} alt={artisan.name} className="w-9 h-9 rounded-full object-cover" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#232426] text-[#D8C194] flex items-center justify-center font-bold text-sm">
                      {houseName[0] || 'S'}
                    </div>
                  )}
                  <div>
                    <h5 className="font-semibold text-white text-sm">{houseName}</h5>
                    <span className="text-xs text-white/60">{selectedPost.tag}</span>
                  </div>
                </div>

                <div>
                  <h4 className="text-base font-semibold text-white">{selectedPost.title}</h4>
                  {selectedPost.priceEUR && (
                    <div className="text-lg font-bold text-[#D8C194] mt-1">
                      {formatPrice(selectedPost.priceEUR, currentCurrency)}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-white/70">
                  <button
                    onClick={() => handleToggleLike(selectedPost)}
                    className="flex items-center gap-1.5 hover:text-white transition"
                  >
                    <Heart
                      className={`w-4 h-4 ${isPostLiked(selectedPost) ? 'fill-[#B5945B] text-[#B5945B]' : 'text-white/70'}`}
                    />
                    <span>{getPostLikes(selectedPost)} J’aime</span>
                  </button>
                  <span className="flex items-center gap-1.5">
                    <MessageCircle className="w-4 h-4" /> {selectedPost.comments} avis
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-white/10">
                <button
                  onClick={() => {
                    onOpenChat(artisan, selectedPost);
                    setSelectedPost(null);
                  }}
                  className="w-full py-3 rounded-xl bg-[#B5945B] hover:bg-[#9D7F4B] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition"
                >
                  {isCouture ? <Scissors className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
                  <span>{isCouture ? 'Commander à mes mesures' : 'Demander cette réalisation'}</span>
                </button>
                <button
                  onClick={() => {
                    const msg = `Bonjour ${houseName}, j’ai vu votre création "${selectedPost.title}" sur SIKA. Est-elle disponible ?`;
                    onOpenWhatsApp(artisan, msg);
                  }}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
                >
                  <Phone className="w-3.5 h-3.5 text-[#D8C194]" /> Discuter sur WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
