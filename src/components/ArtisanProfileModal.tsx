import React, { useEffect, useState } from 'react';
import { Artisan, Currency, InstagramPost, ServiceItem, MorphoProfile } from '../types';
import { formatPrice } from '../utils/currency';
import { addArtisanReview, getReviewsForArtisan } from '../services/chatService';
import {
  X,
  Star,
  MapPin,
  CheckCircle,
  Heart,
  MessageCircle,
  Share2,
  Calendar,
  Phone,
  MessageSquare,
  Scissors,
  Sparkles,
  ExternalLink,
  Clock,
  ChevronRight,
  Info,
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
  const [activeTab, setActiveTab] = useState<'feed' | 'services' | 'map' | 'reviews'>('feed');
  const [selectedPost, setSelectedPost] = useState<InstagramPost | null>(null);
  const [likesState, setLikesState] = useState<Record<string, { count: number; liked: boolean }>>({});
  const DEFAULT_REVIEWS = [
    {
      id: 'rev-1',
      author: 'Sena K.',
      rating: 5,
      date: 'Il y a 3 jours',
      comment: 'Confection exceptionnelle. Grâce au Passeport Morphologique SIKA, les épaules et la taille tombaient au millimètre dès le premier essayage !',
      service: 'Sur-mesure',
    },
    {
      id: 'rev-2',
      author: 'Mawuli D.',
      rating: 5,
      date: 'La semaine dernière',
      comment: 'Une Maison d’une rare exigence à Lomé. L’accueil privé et le choix des étoffes sont dignes des plus grands salons.',
      service: 'Sartorial & Coupe',
    },
  ];
  const [customReviews, setCustomReviews] = useState<Array<{ id: string; author: string; rating: number; date: string; comment: string; service: string }>>(DEFAULT_REVIEWS);

  useEffect(() => {
    if (!artisan) return;
    const stored = getReviewsForArtisan(artisan.id);
    setCustomReviews([...stored, ...DEFAULT_REVIEWS]);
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

  const getPostLikes = (post: InstagramPost) => {
    return likesState[post.id] ? likesState[post.id].count : post.likes;
  };

  const isPostLiked = (post: InstagramPost) => {
    return likesState[post.id]?.liked || false;
  };

  // Google Maps embed URL
  const googleMapsUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    `${artisan.address}, ${artisan.city}`
  )}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6 animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-[#F4F4F2] rounded-3xl shadow-2xl border border-[#E0E0DB] overflow-hidden flex flex-col max-h-[94vh]">
        {/* Modal Top Bar */}
        <div className="sticky top-0 z-20 bg-[#F4F4F2]/95 backdrop-blur-md border-b border-[#E0E0DB] px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#6E6C66]">
            <span className="font-semibold text-[#1E1F21]">{artisan.city}</span>
            <span>·</span>
            <span className="capitalize">{artisan.category}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-[#6E6C66] hover:text-[#1E1F21] hover:bg-[#EAE1D7] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Container */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-8 space-y-8">
          {/* INSTAGRAM PROFILE HEADER */}
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-10 pb-6 border-b border-[#E8DFD6]">
            {/* Avatar with luxury ring */}
            <div className="relative shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 bg-gradient-to-tr from-[#232426] via-[#B5945B] to-[#1E1F21]">
                {artisan.avatar ? (
                  <img
                    src={artisan.avatar}
                    alt={artisan.name}
                    className="w-full h-full object-cover rounded-full border-2 border-white"
                  />
                ) : (
                  <div className="w-full h-full rounded-full border-2 border-white bg-[#1E1F21] text-[#B5945B] flex items-center justify-center font-editorial italic text-3xl font-bold">
                    {artisan.name[0] || 'S'}
                  </div>
                )}
              </div>
              {artisan.verified && (
                <div
                  className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-[#232426] text-white flex items-center justify-center border-2 border-white"
                  title="Artisan Vérifié"
                >
                  <CheckCircle className="w-4 h-4" />
                </div>
              )}
            </div>

            {/* Profile Info & Metrics */}
            <div className="flex-1 text-center md:text-left space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center justify-center md:justify-start gap-2">
                    <h2 className="font-serif-heading text-2xl sm:text-3xl font-bold text-[#1E1F21]">
                      {artisan.name}
                    </h2>
                  </div>
                  <p className="text-sm text-[#84786F] font-medium">{artisan.title}</p>
                </div>

                {/* Primary Dual Actions: In-App Chat (with Pinterest) & WhatsApp */}
                <div className="flex flex-wrap items-center justify-center md:justify-end gap-2">
                  <button
                    onClick={() =>
                      onOpenChat(artisan, {
                        id: `pin-req-${Date.now()}`,
                        image: artisan.coverImage,
                        title: 'Modèle d’inspiration Pinterest',
                        likes: 0,
                        comments: 0,
                        tag: 'Pinterest',
                      })
                    }
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B5945B] hover:bg-[#9D7F4B] text-[#1E1F21] text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <span>📌 J’ai un modèle Pinterest</span>
                  </button>

                  <button
                    onClick={() => onOpenChat(artisan)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E1F21] hover:bg-[#2A2624] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Conciergerie</span>
                  </button>

                  <button
                    onClick={() => onOpenWhatsApp(artisan)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#20BA5A] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>

              {/* Instagram Stats Row */}
              <div className="flex items-center justify-center md:justify-start gap-6 sm:gap-10 text-xs sm:text-sm">
                <div>
                  <strong className="text-base sm:text-lg font-bold text-[#1E1F21] block">
                    {artisan.stats.posts}
                  </strong>
                  <span className="text-[#84786F]">publications</span>
                </div>
                <div>
                  <strong className="text-base sm:text-lg font-bold text-[#1E1F21] block">
                    {artisan.stats.clients}+
                  </strong>
                  <span className="text-[#84786F]">clients servis</span>
                </div>
                <div>
                  <strong className="text-base sm:text-lg font-bold text-[#1E1F21] flex items-center gap-1">
                    <Star className="w-4 h-4 fill-[#232426] text-[#232426]" />
                    <span>{artisan.rating.toFixed(1)}</span>
                  </strong>
                  <span className="text-[#84786F]">{artisan.reviewsCount} avis certifiés</span>
                </div>
              </div>

              {/* Bio & Specialties */}
              <div className="space-y-2 text-xs sm:text-sm text-[#4E4640] max-w-xl">
                <p className="leading-relaxed">{artisan.bio}</p>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 text-xs text-[#847971]">
                  <MapPin className="w-3.5 h-3.5 text-[#232426]" />
                  <span>{artisan.address}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs (Feed / Services / Maps) */}
          <div className="flex items-center justify-center gap-8 border-b border-[#E8DFD6] text-xs uppercase tracking-wider font-semibold">
            <button
              onClick={() => setActiveTab('feed')}
              className={`pb-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'feed'
                  ? 'border-[#1E1F21] text-[#1E1F21]'
                  : 'border-transparent text-[#968C83] hover:text-[#1E1F21]'
              }`}
            >
              <span>Feed Réalisations</span>
              <span className="text-[10px] bg-[#EAE1D7] px-1.5 py-0.5 rounded-full">
                {artisan.instagramFeed.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('services')}
              className={`pb-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'services'
                  ? 'border-[#1E1F21] text-[#1E1F21]'
                  : 'border-transparent text-[#968C83] hover:text-[#1E1F21]'
              }`}
            >
              <span>Grille Tarifaire ({artisan.services.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('map')}
              className={`pb-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'map'
                  ? 'border-[#1E1F21] text-[#1E1F21]'
                  : 'border-transparent text-[#968C83] hover:text-[#1E1F21]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Atelier & Carte Maps</span>
            </button>

            <button
              onClick={() => setActiveTab('reviews')}
              className={`pb-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'reviews'
                  ? 'border-[#1E1F21] text-[#1E1F21]'
                  : 'border-transparent text-[#968C83] hover:text-[#1E1F21]'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Avis Vérifiés ({customReviews.length})</span>
            </button>
          </div>

          {/* TAB 1: INSTAGRAM 3-COLUMN FEED */}
          {activeTab === 'feed' && (
            <div className="space-y-6">
              {isCouture && savedMorpho && (
                <div className="bg-[#EAEAE6] border border-[#E9D5C8] rounded-xl p-3.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-[#35373A]">
                    <Sparkles className="w-4 h-4 text-[#232426]" />
                    <span>
                      <strong>Votre Fiche Morpho IA ({savedMorpho.silhouette})</strong> est prête : commandez n'importe quel modèle ci-dessous à vos mesures exactes.
                    </span>
                  </div>
                </div>
              )}

              {artisan.instagramFeed.length === 0 ? (
                <div className="p-10 text-center rounded-2xl bg-white border border-[#E0E0DB] text-xs text-[#6E6C66]">
                  Aucune photo publiée pour le moment. Les réalisations ajoutées depuis l’onglet + apparaîtront ici.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-4">
                  {artisan.instagramFeed.map((post) => (
                    <div
                      key={post.id}
                      onClick={() => setSelectedPost(post)}
                      className="group relative aspect-square rounded-xl overflow-hidden bg-[#E2D8CF] cursor-pointer shadow-xs hover:shadow-md transition-all"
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

                    {/* Dark gradient overlay on hover */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-3 text-white text-center">
                      <div className="flex items-center gap-4 text-xs font-bold mb-2">
                        <span className="flex items-center gap-1">
                          <Heart className="w-4 h-4 fill-white" />
                          <span>{getPostLikes(post)}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageCircle className="w-4 h-4 fill-white" />
                          <span>{post.comments}</span>
                        </span>
                      </div>
                      <p className="text-[11px] font-medium line-clamp-2 px-1">
                        {post.title}
                      </p>
                      {post.priceEUR && (
                        <div className="mt-2 text-xs font-bold bg-[#232426] text-white px-2 py-0.5 rounded">
                          {formatPrice(post.priceEUR, currentCurrency)}
                        </div>
                      )}
                    </div>

                    {/* Couture exclusive pill tag */}
                    {isCouture && post.isCoutureModel && (
                      <div className="absolute bottom-2 left-2 text-[9px] font-bold uppercase tracking-wider bg-black/80 backdrop-blur-xs text-white px-2 py-0.5 rounded flex items-center gap-1">
                        <Scissors className="w-2.5 h-2.5 text-[#232426]" />
                        <span>Sur-mesure</span>
                      </div>
                    )}
                  </div>
                ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SERVICES & TARIFFS */}
          {activeTab === 'services' && (
            <div className="space-y-4 max-w-2xl mx-auto">
              <div className="text-center pb-2">
                <h4 className="font-serif-heading text-xl font-bold text-[#1E1F21]">
                  Prestations & Tarifs Officiels
                </h4>
                <p className="text-xs text-[#6E6C66]">
                  Tarifs garantis convertis en temps réel dans votre devise sélectionnée.
                </p>
              </div>

              <div className="space-y-3">
                {artisan.services.map((service) => (
                  <div
                    key={service.id}
                    className="p-5 rounded-2xl bg-white border border-[#E0E0DB] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-[#232426] transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h5 className="font-serif-heading text-base font-semibold text-[#1E1F21]">
                          {service.name}
                        </h5>
                      </div>
                      <p className="text-xs text-[#6F665F] leading-relaxed max-w-md">
                        {service.description}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#9A8F85] pt-1">
                        <Clock className="w-3.5 h-3.5 text-[#232426]" />
                        <span>Durée estimée : {service.durationMinutes} min</span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto shrink-0 gap-3">
                      <div className="text-right">
                        <span className="font-serif-heading text-xl font-bold text-[#1E1F21] block">
                          {formatPrice(service.priceEUR, currentCurrency)}
                        </span>
                        <span className="text-[10px] text-[#8C8075]">Tout compris</span>
                      </div>

                      <button
                        onClick={() => onBookService(artisan, service)}
                        className="px-4 py-2 rounded-xl bg-[#1E1F21] hover:bg-[#232426] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Réserver
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: LOCATION & MAPS */}
          {activeTab === 'map' && (
            <div className="space-y-4 max-w-2xl mx-auto">
              <div className="p-4 rounded-2xl bg-white border border-[#E0E0DB] flex items-center justify-between">
                <div>
                  <h4 className="font-serif-heading text-base font-semibold text-[#1E1F21]">
                    {artisan.name}
                  </h4>
                  <p className="text-xs text-[#6F665F]">{artisan.address}</p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${artisan.address}, ${artisan.city}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F4F2] border border-[#DCD7CC] text-xs font-medium text-[#1E1F21] hover:border-[#232426]"
                >
                  <span>Ouvrir Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Embedded Google Maps iFrame */}
              <div className="w-full h-80 rounded-2xl overflow-hidden border border-[#E0E0DB] shadow-xs relative bg-[#EFE9DF]">
                <iframe
                  title={`Localisation Maps de ${artisan.name}`}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  allowFullScreen
                  src={googleMapsUrl}
                ></iframe>
              </div>
            </div>
          )}

          {/* TAB 4: REVIEWS & TESTIMONIALS */}
          {activeTab === 'reviews' && (
            <div className="space-y-6 max-w-2xl mx-auto">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-[#E0E0DB]">
                <div>
                  <h4 className="font-serif-heading text-xl font-bold text-[#1E1F21]">
                    Avis & Retours d'Expérience
                  </h4>
                  <p className="text-xs text-[#786D65]">
                    Clients certifiés ayant fait confectionner ou réaliser leurs prestations chez {artisan.name}.
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-[#EAEAE6] px-3.5 py-2 rounded-xl text-center">
                  <Star className="w-5 h-5 fill-[#232426] text-[#232426]" />
                  <div>
                    <span className="font-serif-heading font-bold text-lg text-[#1E1F21]">
                      {artisan.rating.toFixed(1)} / 5
                    </span>
                    <span className="text-[10px] text-[#8C8075] block">
                      {artisan.reviewsCount} avis au total
                    </span>
                  </div>
                </div>
              </div>

              {/* Leave Review Form */}
              <div className="p-5 rounded-2xl bg-[#EAEAE6] border border-[#ECD9CC] space-y-3">
                <h5 className="font-serif-heading font-bold text-sm text-[#1E1F21]">
                  Laisser un avis certifié
                </h5>
                <form onSubmit={handleAddReview} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Votre nom / prénom..."
                      value={newReviewAuthor}
                      onChange={(e) => setNewReviewAuthor(e.target.value)}
                      className="px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg focus:outline-none"
                    />
                    <div className="flex items-center gap-2 bg-white px-3 py-2 border border-[#DCD7CC] rounded-lg">
                      <span className="text-[#7A6F66]">Note :</span>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          type="button"
                          key={s}
                          onClick={() => setNewReviewRating(s)}
                          className="focus:outline-none"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              s <= newReviewRating
                                ? 'fill-[#232426] text-[#232426]'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    required
                    placeholder="Partagez votre expérience sur la coupe, le tombé du vêtement ou le service..."
                    value={newReviewComment}
                    onChange={(e) => setNewReviewComment(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg focus:outline-none"
                  ></textarea>

                  <div className="flex items-center justify-between">
                    {showReviewSuccess ? (
                      <span className="text-emerald-700 font-semibold text-xs">
                        ✓ Merci ! Votre avis a été publié.
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#8C8075]">
                        Avis certifié par SIKA
                      </span>
                    )}

                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#232426] hover:bg-[#35373A] text-white font-semibold rounded-lg text-xs"
                    >
                      Publier l'Avis
                    </button>
                  </div>
                </form>
              </div>

              {/* Reviews List */}
              <div className="space-y-3">
                {customReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-xl bg-white border border-[#E0E0DB] shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#1E1F21] text-[#F4F4F2] font-serif-heading font-bold flex items-center justify-center text-xs">
                          {rev.author[0]}
                        </div>
                        <div>
                          <span className="font-semibold text-xs text-[#1E1F21] block">
                            {rev.author}
                          </span>
                          <span className="text-[10px] text-[#9A8F85]">{rev.service}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-[#232426] text-[#232426]" />
                        ))}
                      </div>
                    </div>

                    <p className="text-xs text-[#524943] leading-relaxed">
                      "{rev.comment}"
                    </p>
                    <span className="text-[10px] text-[#A69B92] block">{rev.date}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* LIGHTBOX FOR SINGLE INSTAGRAM POST */}
      {selectedPost && (
        <div className="fixed inset-0 z-60 bg-black/90 flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="relative max-w-3xl w-full bg-[#1E1F21] text-[#F4F4F2] rounded-2xl overflow-hidden border border-[#3E352F] flex flex-col md:flex-row max-h-[85vh]">
            <button
              onClick={() => setSelectedPost(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/90 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Photo side */}
            {selectedPost.image && (
              <div className="md:w-3/5 bg-black flex items-center justify-center">
                <img
                  src={selectedPost.image}
                  alt={selectedPost.title}
                  className="max-h-[50vh] md:max-h-[85vh] w-full object-contain"
                />
              </div>
            )}

            {/* Content & Action side */}
            <div className={`${selectedPost.image ? 'md:w-2/5' : 'w-full'} p-6 flex flex-col justify-between space-y-4`}>
              <div className="space-y-4">
                <div className="flex items-center gap-3 border-b border-[#312924] pb-3">
                  {artisan.avatar ? (
                    <img
                      src={artisan.avatar}
                      alt={artisan.name}
                      className="w-10 h-10 rounded-full object-cover border border-[#232426]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#1C1A18] text-[#B5945B] border border-[#232426] flex items-center justify-center font-bold text-sm shrink-0">
                      {artisan.name[0] || 'S'}
                    </div>
                  )}
                  <div>
                    <h5 className="font-serif-heading font-semibold text-white text-sm">
                      {artisan.name}
                    </h5>
                    <span className="text-[11px] text-[#A6998E]">{selectedPost.tag}</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-serif-heading text-lg font-normal text-white mb-1">
                    {selectedPost.title}
                  </h4>
                  {selectedPost.priceEUR && (
                    <div className="text-xl font-bold font-serif-heading text-[#B5945B]">
                      {formatPrice(selectedPost.priceEUR, currentCurrency)}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-[#B5A89E] pt-2">
                  <button
                    onClick={() => handleToggleLike(selectedPost)}
                    className="flex items-center gap-1.5 hover:text-white transition-colors"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isPostLiked(selectedPost)
                          ? 'fill-rose-500 text-rose-500'
                          : 'text-[#D0C2B6]'
                      }`}
                    />
                    <span>{getPostLikes(selectedPost)} mentions J'aime</span>
                  </button>
                  <span className="flex items-center gap-1.5">
                    <MessageCircle className="w-4 h-4" />
                    <span>{selectedPost.comments} avis</span>
                  </span>
                </div>
              </div>

              {/* SPECIFIC COUTURE ACTION: "Commander ce modèle à mes mesures" */}
              <div className="space-y-2 pt-4 border-t border-[#312924]">
                {isCouture ? (
                  <button
                    onClick={() => {
                      onOpenChat(artisan, selectedPost);
                      setSelectedPost(null);
                    }}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#232426] to-[#35373A] hover:from-[#35373A] hover:to-[#232426] text-white text-xs font-bold uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <Scissors className="w-4 h-4" />
                    <span>Commander ce modèle à mes mesures</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      onOpenChat(artisan, selectedPost);
                      setSelectedPost(null);
                    }}
                    className="w-full py-3 rounded-xl bg-[#F4F4F2] hover:bg-white text-[#1E1F21] text-xs font-bold uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <MessageSquare className="w-4 h-4 text-[#232426]" />
                    <span>Demander cette réalisation</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    const msg = `Bonjour ${artisan.name}, j'ai vu votre création "${selectedPost.title}" sur SIKA (${formatPrice(selectedPost.priceEUR || 0, currentCurrency)}). Est-elle disponible ?`;
                    onOpenWhatsApp(artisan, msg);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#25D366]/20 hover:bg-[#25D366] text-[#69E89D] hover:text-white border border-[#25D366]/40 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Discuter de ce modèle sur WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
