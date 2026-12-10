import React, { useState } from 'react';
import {
  Artisan,
  Currency,
  OrderCRM,
  DigitalMeasurementEntry,
  InstagramPost,
  ServiceItem,
} from '../types';
import { formatPrice } from '../utils/currency';
import { fileToDataUrl } from '../utils/storage';
import { UploadTile } from './ui';
import {
  Briefcase,
  Users,
  Clock,
  CheckCircle2,
  Plus,
  Scissors,
  MapPin,
  Image as ImageIcon,
  DollarSign,
  TrendingUp,
  Search,
  ExternalLink,
  Save,
  Trash2,
  Eye,
  X,
  Phone,
  FileText,
  Sliders,
  ChevronRight,
  ShieldCheck,
  Star,
} from 'lucide-react';

interface ProCRMProps {
  artisans: Artisan[];
  activeArtisanId: string;
  onSelectArtisan: (id: string) => void;
  orders: OrderCRM[];
  onUpdateOrderStatus: (orderId: string, newStatus: OrderCRM['status']) => void;
  onAddOrder: (order: OrderCRM) => void;
  measurements: DigitalMeasurementEntry[];
  onAddMeasurement: (entry: DigitalMeasurementEntry) => void;
  onAddFeedPost: (artisanId: string, post: InstagramPost) => void;
  onRemoveFeedPost?: (artisanId: string, postId: string) => void;
  onUpdateArtisanServices: (artisanId: string, services: ServiceItem[]) => void;
  onUpdateArtisanLocation: (artisanId: string, address: string, lat: number, lng: number) => void;
  currentCurrency: Currency;
  onBackToClient: () => void;
}

export const ProCRM: React.FC<ProCRMProps> = ({
  artisans,
  activeArtisanId,
  onSelectArtisan,
  orders,
  onUpdateOrderStatus,
  onAddOrder,
  measurements,
  onAddMeasurement,
  onAddFeedPost,
  onRemoveFeedPost,
  onUpdateArtisanServices,
  onUpdateArtisanLocation,
  currentCurrency,
  onBackToClient,
}) => {
  const [activeTab, setActiveTab] = useState<'kanban' | 'measurements' | 'portfolio' | 'settings'>('kanban');
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<OrderCRM | null>(null);
  const [measurementSearch, setMeasurementSearch] = useState<string>('');

  // Modals
  const [showAddMeasurementModal, setShowAddMeasurementModal] = useState<boolean>(false);
  const [showAddPostModal, setShowAddPostModal] = useState<boolean>(false);
  const [showAddServiceModal, setShowAddServiceModal] = useState<boolean>(false);

  // Forms states
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newSilhouette, setNewSilhouette] = useState('Sablier (X)');
  const [newShoulders, setNewShoulders] = useState(44);
  const [newBust, setNewBust] = useState(96);
  const [newWaist, setNewWaist] = useState(74);
  const [newHips, setNewHips] = useState(98);
  const [newHeight, setNewHeight] = useState(175);
  const [newArmLength, setNewArmLength] = useState(62);
  const [newPantLength, setNewPantLength] = useState(102);
  const [newNotes, setNewNotes] = useState('');
  const [newFabricPref, setNewFabricPref] = useState('Bazin riche & Laine');

  // Post form
  const [postTitle, setPostTitle] = useState('');
  const [postImageUrl, setPostImageUrl] = useState('');
  const [postPriceEUR, setPostPriceEUR] = useState(350);
  const [postTag, setPostTag] = useState('Sur-Mesure');
  const [isCoutureModel, setIsCoutureModel] = useState(true);

  // Address & Maps form
  const activeArtisan = artisans.find((a) => a.id === activeArtisanId) || artisans[0];
  const [studioAddress, setStudioAddress] = useState(activeArtisan.address);
  const [studioLat, setStudioLat] = useState(activeArtisan.coordinates.lat);
  const [studioLng, setStudioLng] = useState(activeArtisan.coordinates.lng);
  const [locationSavedNotice, setLocationSavedNotice] = useState(false);

  // New service form
  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceDesc, setNewServiceDesc] = useState('');
  const [newServicePrice, setNewServicePrice] = useState(120);
  const [newServiceDuration, setNewServiceDuration] = useState(90);

  // Status mapping
  const STATUSES: { id: OrderCRM['status']; label: string; color: string; bg: string }[] = [
    { id: 'en_attente', label: 'En attente', color: 'text-amber-800', bg: 'bg-amber-50 border-amber-200' },
    { id: 'en_confection', label: 'En confection / RDV confirmé', color: 'text-blue-800', bg: 'bg-blue-50 border-blue-200' },
    { id: 'pret_essayage', label: 'Prêt pour essayage', color: 'text-purple-800', bg: 'bg-purple-50 border-purple-200' },
    { id: 'livre', label: 'Livré / Terminé', color: 'text-emerald-800', bg: 'bg-emerald-50 border-emerald-200' },
  ];

  const handleSaveLocation = () => {
    onUpdateArtisanLocation(activeArtisan.id, studioAddress, studioLat, studioLng);
    setLocationSavedNotice(true);
    setTimeout(() => setLocationSavedNotice(false), 3000);
  };

  const handleCreateMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName) return;

    const entry: DigitalMeasurementEntry = {
      id: `MES-${Date.now().toString().slice(-4)}`,
      clientName: newClientName,
      clientPhone: newClientPhone || '+33 6 00 00 00 00',
      date: new Date().toLocaleDateString('fr-FR'),
      silhouette: newSilhouette,
      measurements: {
        shoulders: Number(newShoulders),
        bust: Number(newBust),
        waist: Number(newWaist),
        hips: Number(newHips),
        height: Number(newHeight),
        armLength: Number(newArmLength),
        pantLength: Number(newPantLength),
      },
      garmentNotes: newNotes,
      fabricPreference: newFabricPref,
    };

    onAddMeasurement(entry);
    setShowAddMeasurementModal(false);
    setNewClientName('');
    setNewNotes('');
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle || !postImageUrl) return;

    const post: InstagramPost = {
      id: `post-${Date.now()}`,
      image: postImageUrl,
      title: postTitle,
      likes: 12,
      comments: 1,
      isCoutureModel,
      priceEUR: Number(postPriceEUR),
      tag: postTag || 'Nouvelle Création',
    };

    onAddFeedPost(activeArtisan.id, post);
    setShowAddPostModal(false);
    setPostTitle('');
    setPostImageUrl('');
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName) return;

    const newService: ServiceItem = {
      id: `s-${Date.now()}`,
      name: newServiceName,
      description: newServiceDesc,
      durationMinutes: Number(newServiceDuration),
      priceEUR: Number(newServicePrice),
    };

    onUpdateArtisanServices(activeArtisan.id, [...activeArtisan.services, newService]);
    setShowAddServiceModal(false);
    setNewServiceName('');
    setNewServiceDesc('');
  };

  const handleDeleteService = (serviceId: string) => {
    const updated = activeArtisan.services.filter((s) => s.id !== serviceId);
    onUpdateArtisanServices(activeArtisan.id, updated);
  };

  // Filter measurements
  const filteredMeasurements = measurements.filter((m) =>
    m.clientName.toLowerCase().includes(measurementSearch.toLowerCase()) ||
    m.silhouette.toLowerCase().includes(measurementSearch.toLowerCase())
  );

  // Financial statistics
  const totalRevenueEUR = orders.reduce((sum, o) => sum + o.amountEUR, 0);
  const activeOrdersCount = orders.filter((o) => o.status !== 'livre').length;

  return (
    <div className="min-h-screen bg-[#F4F4F2] py-8 px-4 sm:px-6 lg:px-8 space-y-8 animate-fadeIn">
      {/* CRM TOP BAR */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E0E0DB]">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#1E1F21] text-[#F4F4F2] px-2.5 py-1 rounded">
              Espace Professionnel
            </span>
            <span className="text-xs text-[#7B7067]">Tableau de bord de gestion artisanale</span>
          </div>
          <h1 className="font-serif-heading text-2xl sm:text-3xl font-bold text-[#1E1F21] mt-1">
            SIKA Pro · Maison & Studio
          </h1>
        </div>

        {/* Profile Switcher & Back Button */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-[#E0E0DB]">
            {activeArtisan.avatar ? (
              <img
                src={activeArtisan.avatar}
                alt={activeArtisan.name}
                className="w-7 h-7 rounded-full object-cover"
              />
            ) : (
              <span className="w-7 h-7 rounded-full bg-[#1E1F21] text-[#B5945B] flex items-center justify-center text-xs font-bold">
                {activeArtisan.name[0] || 'S'}
              </span>
            )}
            <select
              aria-label="Sélectionner l'atelier artisan"
              value={activeArtisanId}
              onChange={(e) => onSelectArtisan(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#1E1F21] focus:outline-none cursor-pointer"
            >
              {artisans.map((artisan) => (
                <option key={artisan.id} value={artisan.id}>
                  {artisan.name.split('—')[0]} ({artisan.category})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={onBackToClient}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-white border border-[#E0E0DB] text-[#1E1F21] hover:border-[#232426] transition-colors"
          >
            Retour Vue Client
          </button>
        </div>
      </div>

      {/* METRICS ROW */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#E0E0DB] shadow-xs">
          <span className="text-xs text-[#6E6C66] block">Chiffre d'Affaires Confection</span>
          <span className="font-serif-heading text-2xl font-bold text-[#1E1F21] block mt-1">
            {formatPrice(totalRevenueEUR, currentCurrency)}
          </span>
          <div className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Converti en temps réel ({currentCurrency})</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E0E0DB] shadow-xs">
          <span className="text-xs text-[#6E6C66] block">Commandes en Cours</span>
          <span className="font-serif-heading text-2xl font-bold text-[#232426] block mt-1">
            {activeOrdersCount} actives
          </span>
          <span className="text-[11px] text-[#6E6C66] mt-1 block">
            {orders.length} commandes au total
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E0E0DB] shadow-xs">
          <span className="text-xs text-[#6E6C66] block">Fiches Mensurations Enregistrées</span>
          <span className="font-serif-heading text-2xl font-bold text-[#1E1F21] block mt-1">
            {measurements.length} profils
          </span>
          <span className="text-[11px] text-[#6E6C66] mt-1 block">
            Standardisées en centimètres
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E0E0DB] shadow-xs">
          <span className="text-xs text-[#6E6C66] block">Note Client & Visibilité</span>
          <span className="font-serif-heading text-2xl font-bold text-[#1E1F21] flex items-center gap-1 mt-1">
            <span>{activeArtisan.rating.toFixed(2)}</span>
            <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
          </span>
          <span className="text-[11px] text-[#6E6C66] mt-1 block">
            {activeArtisan.reviewsCount} avis certifiés
          </span>
        </div>
      </div>

      {/* 4 FUNCTIONAL CRM TABS */}
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#E0E0DB]">
          <button
            onClick={() => setActiveTab('kanban')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'kanban'
                ? 'bg-[#1E1F21] text-[#F4F4F2] shadow-sm'
                : 'bg-white text-[#6E645D] hover:text-[#1E1F21] border border-[#E0E0DB]'
            }`}
          >
            <Clock className="w-4 h-4 text-[#232426]" />
            <span>1. Commandes & Suivi (CRM)</span>
            <span className="text-[10px] bg-[#232426] text-white px-2 py-0.5 rounded-full font-bold">
              {orders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('measurements')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'measurements'
                ? 'bg-[#1E1F21] text-[#F4F4F2] shadow-sm'
                : 'bg-white text-[#6E645D] hover:text-[#1E1F21] border border-[#E0E0DB]'
            }`}
          >
            <Scissors className="w-4 h-4 text-[#232426]" />
            <span>2. Carnet de Mesures Digital</span>
            <span className="text-[10px] bg-[#EAE1D7] text-[#1E1F21] px-2 py-0.5 rounded-full font-bold">
              {measurements.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('portfolio')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'portfolio'
                ? 'bg-[#1E1F21] text-[#F4F4F2] shadow-sm'
                : 'bg-white text-[#6E645D] hover:text-[#1E1F21] border border-[#E0E0DB]'
            }`}
          >
            <ImageIcon className="w-4 h-4 text-[#232426]" />
            <span>3. Mon Portfolio (Feed Instagram)</span>
            <span className="text-[10px] bg-[#EAE1D7] text-[#1E1F21] px-2 py-0.5 rounded-full font-bold">
              {activeArtisan.instagramFeed.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'settings'
                ? 'bg-[#1E1F21] text-[#F4F4F2] shadow-sm'
                : 'bg-white text-[#6E645D] hover:text-[#1E1F21] border border-[#E0E0DB]'
            }`}
          >
            <MapPin className="w-4 h-4 text-[#232426]" />
            <span>4. Tarifs & Localisation Maps</span>
          </button>
        </div>

        {/* TAB 1: COMMANDES & SUIVI (KANBAN CRM) */}
        {activeTab === 'kanban' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-serif-heading text-xl font-bold text-[#1E1F21]">
                  Tableau Kanban des Commandes en Atelier
                </h3>
                <p className="text-xs text-[#6E6C66]">
                  Glissez ou changez le statut des confections en direct. Cliquez sur une carte pour voir les mensurations complètes.
                </p>
              </div>

              <button
                onClick={() => {
                  const newOrd: OrderCRM = {
                    id: `CMD-${Math.floor(1000 + Math.random() * 9000)}`,
                    clientName: 'Nouveau Client Atelier',
                    clientPhone: '+33 6 12 34 56 78',
                    clientAvatar: '',
                    serviceName: 'Costume Sur-Mesure 2 Pièces',
                    category: activeArtisan.category,
                    date: new Date().toLocaleDateString('fr-FR'),
                    deliveryDate: 'Fin du mois',
                    amountEUR: 320,
                    status: 'en_attente',
                    notes: 'Prise de mesures en cours',
                  };
                  onAddOrder(newOrd);
                }}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#232426] hover:bg-[#35373A] text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nouvelle Commande</span>
              </button>
            </div>

            {/* Kanban Columns */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {STATUSES.map((statusItem) => {
                const columnOrders = orders.filter((o) => o.status === statusItem.id);
                return (
                  <div
                    key={statusItem.id}
                    className="bg-[#F5EFE8] rounded-2xl p-4 border border-[#E0E0DB] flex flex-col min-h-[500px]"
                  >
                    {/* Column Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-[#E0E0DB] mb-3">
                      <span className="font-serif-heading text-sm font-bold text-[#1E1F21]">
                        {statusItem.label}
                      </span>
                      <span className="text-xs font-bold bg-white text-[#1E1F21] px-2 py-0.5 rounded-full border border-[#E0E0DB]">
                        {columnOrders.length}
                      </span>
                    </div>

                    {/* Orders in Column */}
                    <div className="flex-1 space-y-3 overflow-y-auto">
                      {columnOrders.map((order) => (
                        <div
                          key={order.id}
                          className="p-4 bg-white rounded-xl border border-[#E0E0DB] hover:border-[#232426] shadow-xs space-y-3 transition-all cursor-pointer group"
                          onClick={() => setSelectedOrderDetails(order)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-mono text-[#8C8075] block">
                                {order.id}
                              </span>
                              <h5 className="font-serif-heading font-semibold text-sm text-[#1E1F21] group-hover:text-[#232426]">
                                {order.clientName}
                              </h5>
                            </div>
                            <span className="font-serif-heading font-bold text-xs text-[#1E1F21]">
                              {formatPrice(order.amountEUR, currentCurrency)}
                            </span>
                          </div>

                          <p className="text-xs text-[#6F665F] line-clamp-1">
                            {order.serviceName}
                          </p>

                          {order.morphoSheet && (
                            <div className="bg-[#EAEAE6] text-[#35373A] text-[10px] font-semibold px-2 py-1 rounded flex items-center justify-between">
                              <span className="flex items-center gap-1">
                                <Scissors className="w-3 h-3 text-[#232426]" />
                                <span>Fiche Morpho : {order.morphoSheet.silhouette}</span>
                              </span>
                              <span>✓</span>
                            </div>
                          )}

                          <div className="pt-2 border-t border-[#F2ECE4] flex items-center justify-between text-[11px] text-[#9A8F85]">
                            <span>Livr. : {order.deliveryDate}</span>

                            {/* Status mover select */}
                            <select
                              value={order.status}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                onUpdateOrderStatus(
                                  order.id,
                                  e.target.value as OrderCRM['status']
                                )
                              }
                              className="bg-[#F4F4F2] border border-[#DCD7CC] text-[10px] font-semibold text-[#1E1F21] rounded px-1.5 py-0.5"
                            >
                              <option value="en_attente">En attente</option>
                              <option value="en_confection">En confection</option>
                              <option value="pret_essayage">Prêt essayage</option>
                              <option value="livre">Livré</option>
                            </select>
                          </div>
                        </div>
                      ))}

                      {columnOrders.length === 0 && (
                        <div className="h-32 flex items-center justify-center border-2 border-dashed border-[#E0E0DB] rounded-xl text-xs text-[#A89E96]">
                          Aucune commande
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: CARNET DE MESURES DIGITAL */}
        {activeTab === 'measurements' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-serif-heading text-xl font-bold text-[#1E1F21]">
                  Carnet de Mesures Digital des Clients
                </h3>
                <p className="text-xs text-[#6E6C66]">
                  Fiches anatomiques sauvegardées avec mensurations exactes en centimètres, coupes préférentielles et notes d'étoffes.
                </p>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-[#9A8F85]" />
                  <input
                    type="text"
                    placeholder="Rechercher client..."
                    value={measurementSearch}
                    onChange={(e) => setMeasurementSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-[#E0E0DB] rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#232426]"
                  />
                </div>

                <button
                  onClick={() => setShowAddMeasurementModal(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#232426] hover:bg-[#35373A] text-white text-xs font-semibold rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter Mesure</span>
                </button>
              </div>
            </div>

            {/* Measurements Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMeasurements.map((mes) => (
                <div
                  key={mes.id}
                  className="p-5 rounded-2xl bg-white border border-[#E0E0DB] shadow-xs space-y-4 hover:border-[#232426] transition-all"
                >
                  <div className="flex items-start justify-between border-b border-[#F0EAE1] pb-3">
                    <div>
                      <span className="text-[10px] font-mono text-[#8C8075]">{mes.id} · {mes.date}</span>
                      <h4 className="font-serif-heading font-semibold text-base text-[#1E1F21]">
                        {mes.clientName}
                      </h4>
                      <p className="text-xs text-[#7B7067] flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-[#232426]" />
                        <span>{mes.clientPhone}</span>
                      </p>
                    </div>

                    <span className="text-xs font-bold bg-[#EAEAE6] text-[#35373A] px-2.5 py-1 rounded-md">
                      {mes.silhouette}
                    </span>
                  </div>

                  {/* Measurements 3x2 Matrix */}
                  <div className="grid grid-cols-3 gap-2 bg-[#F4F4F2] p-3 rounded-xl text-xs">
                    <div>
                      <span className="text-[10px] text-[#847970] block">Épaules</span>
                      <strong className="font-mono text-[#1E1F21]">{mes.measurements.shoulders} cm</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#847970] block">Poitrine</span>
                      <strong className="font-mono text-[#1E1F21]">{mes.measurements.bust} cm</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#847970] block">Taille</span>
                      <strong className="font-mono text-[#1E1F21]">{mes.measurements.waist} cm</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#847970] block">Hanches</span>
                      <strong className="font-mono text-[#1E1F21]">{mes.measurements.hips} cm</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#847970] block">Hauteur</span>
                      <strong className="font-mono text-[#1E1F21]">{mes.measurements.height} cm</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#847970] block">Bras</span>
                      <strong className="font-mono text-[#1E1F21]">{mes.measurements.armLength || 62} cm</strong>
                    </div>
                  </div>

                  {mes.garmentNotes && (
                    <div className="text-xs text-[#5D544E] bg-[#F7F3EE] p-2.5 rounded-lg">
                      <span className="font-semibold text-[#1E1F21] block mb-0.5 text-[11px]">Notes Confection :</span>
                      {mes.garmentNotes}
                    </div>
                  )}

                  {mes.fabricPreference && (
                    <div className="text-[11px] text-[#35373A]">
                      <strong>Tissus :</strong> {mes.fabricPreference}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: MON PORTFOLIO (FEED INSTAGRAM ARTISAN) */}
        {activeTab === 'portfolio' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-serif-heading text-xl font-bold text-[#1E1F21]">
                  Gestion du Portfolio (Feed Instagram)
                </h3>
                <p className="text-xs text-[#6E6C66]">
                  Publiez vos dernières confections et modèles. Ces photos s'affichent instantanément dans votre profil client.
                </p>
              </div>

              <button
                onClick={() => setShowAddPostModal(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#232426] hover:bg-[#35373A] text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Publier une Réalisation</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {activeArtisan.instagramFeed.map((post) => (
                <div
                  key={post.id}
                  className="rounded-2xl overflow-hidden bg-white border border-[#E0E0DB] shadow-xs group"
                >
                  <div className="relative aspect-square overflow-hidden bg-[#EAE2D8]">
                    {post.image ? (
                      <img
                        src={post.image}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#8C8075]">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                    )}
                    {onRemoveFeedPost && (
                      <button
                        type="button"
                        onClick={() => onRemoveFeedPost(activeArtisan.id, post.id)}
                        className="absolute top-2 left-2 bg-black/80 hover:bg-rose-600 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1 transition-colors cursor-pointer"
                        title="Retirer cette photo"
                      >
                        <Trash2 className="w-3 h-3" /> Retirer
                      </button>
                    )}
                    <div className="absolute top-2 right-2 bg-black/75 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                      ❤️ {post.likes}
                    </div>
                  </div>
                  <div className="p-3 space-y-1">
                    <h5 className="font-serif-heading font-semibold text-xs text-[#1E1F21] line-clamp-1">
                      {post.title}
                    </h5>
                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-[#6E6C66]">{post.tag}</span>
                      {post.priceEUR && (
                        <span className="font-bold text-[#232426]">
                          {formatPrice(post.priceEUR, currentCurrency)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: TARIFS & LOCALISATION MAPS */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Services & Prices Editor */}
            <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-[#E0E0DB] shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-[#F0EAE1] pb-4">
                <div>
                  <h4 className="font-serif-heading text-lg font-bold text-[#1E1F21]">
                    Grille des Prestations & Tarifs
                  </h4>
                  <p className="text-xs text-[#6E6C66]">
                    Les tarifs sont saisis en base EUR et automatiquement convertis pour les clients du monde entier.
                  </p>
                </div>

                <button
                  onClick={() => setShowAddServiceModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1E1F21] hover:bg-[#232426] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ajouter</span>
                </button>
              </div>

              <div className="space-y-3">
                {activeArtisan.services.map((srv) => (
                  <div
                    key={srv.id}
                    className="p-4 rounded-xl bg-[#F4F4F2] border border-[#E0E0DB] flex items-center justify-between gap-4"
                  >
                    <div>
                      <h5 className="font-serif-heading font-semibold text-sm text-[#1E1F21]">
                        {srv.name}
                      </h5>
                      <p className="text-xs text-[#756B63]">{srv.description}</p>
                      <span className="text-[11px] text-[#9A8F85] mt-1 block">
                        Durée : {srv.durationMinutes} min
                      </span>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="font-serif-heading font-bold text-base text-[#1E1F21]">
                        {formatPrice(srv.priceEUR, currentCurrency)}
                      </span>
                      <button
                        onClick={() => handleDeleteService(srv.id)}
                        className="text-[#B0A49B] hover:text-rose-600 transition-colors p-1"
                        title="Supprimer la prestation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Studio Maps & GPS Coordinates */}
            <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-[#E0E0DB] shadow-xs space-y-5">
              <div className="border-b border-[#F0EAE1] pb-3">
                <h4 className="font-serif-heading text-lg font-bold text-[#1E1F21]">
                  Localisation Atelier Google Maps
                </h4>
                <p className="text-xs text-[#6E6C66]">
                  Configurez l'adresse précise et les coordonnées GPS pour le calcul de distance réel.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#1E1F21] block mb-1">
                    Adresse complète du salon / atelier
                  </label>
                  <input
                    type="text"
                    value={studioAddress}
                    onChange={(e) => setStudioAddress(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#F4F4F2] border border-[#DCD7CC] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#232426]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#1E1F21] block mb-1">
                      Latitude GPS
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={studioLat}
                      onChange={(e) => setStudioLat(parseFloat(e.target.value))}
                      className="w-full px-3 py-2 text-xs bg-[#F4F4F2] border border-[#DCD7CC] rounded-lg focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#1E1F21] block mb-1">
                      Longitude GPS
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={studioLng}
                      onChange={(e) => setStudioLng(parseFloat(e.target.value))}
                      className="w-full px-3 py-2 text-xs bg-[#F4F4F2] border border-[#DCD7CC] rounded-lg focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  onClick={handleSaveLocation}
                  className="w-full py-2.5 rounded-lg bg-[#232426] hover:bg-[#35373A] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Enregistrer la Position GPS</span>
                </button>

                {locationSavedNotice && (
                  <div className="text-xs text-emerald-700 bg-emerald-50 p-2 rounded text-center">
                    ✓ Coordonnées et adresse mises à jour avec succès !
                  </div>
                )}
              </div>

              {/* Map Preview */}
              <div className="h-44 rounded-xl overflow-hidden border border-[#E0E0DB]">
                <iframe
                  title="Aperçu Maps Atelier"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(
                    studioAddress
                  )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                ></iframe>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: ORDER DETAILS WITH MORPHO SHEET */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-60 bg-black/75 flex items-center justify-center p-4">
          <div className="max-w-xl w-full bg-[#F4F4F2] rounded-2xl overflow-hidden border border-[#E0E0DB] shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E0E0DB] pb-3">
              <div>
                <span className="text-xs font-mono text-[#8C8075]">
                  Détail Commande · {selectedOrderDetails.id}
                </span>
                <h4 className="font-serif-heading text-lg font-bold text-[#1E1F21]">
                  {selectedOrderDetails.clientName}
                </h4>
              </div>
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="p-1 text-[#8C8075] hover:text-[#1E1F21]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-[#F0EAE1]">
                <span className="text-[#6E6C66]">Téléphone client :</span>
                <strong className="text-[#1E1F21]">{selectedOrderDetails.clientPhone}</strong>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F0EAE1]">
                <span className="text-[#6E6C66]">Prestation :</span>
                <strong className="text-[#1E1F21]">{selectedOrderDetails.serviceName}</strong>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F0EAE1]">
                <span className="text-[#6E6C66]">Montant facturé :</span>
                <strong className="text-[#232426] font-bold">
                  {formatPrice(selectedOrderDetails.amountEUR, currentCurrency)}
                </strong>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F0EAE1]">
                <span className="text-[#6E6C66]">Date de livraison prévue :</span>
                <strong className="text-[#1E1F21]">{selectedOrderDetails.deliveryDate}</strong>
              </div>

              {selectedOrderDetails.notes && (
                <div className="bg-white p-3 rounded-lg border border-[#E0E0DB]">
                  <strong className="block text-[#1E1F21] mb-1">Notes de coupe :</strong>
                  <p className="text-[#5D544E]">{selectedOrderDetails.notes}</p>
                </div>
              )}

              {/* Morpho Sheet if attached */}
              {selectedOrderDetails.morphoSheet && (
                <div className="bg-[#EAEAE6] border border-[#E6D0C0] p-4 rounded-xl space-y-3">
                  <div className="flex items-center justify-between font-semibold text-[#35373A]">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Fiche Morpho IA : {selectedOrderDetails.morphoSheet.silhouette}</span>
                    </span>
                    <span className="text-[10px]">Précision 98%</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-white/70 p-2.5 rounded-lg text-[11px]">
                    <div>
                      <span className="text-[#6E6C66] block">Épaules</span>
                      <strong>{selectedOrderDetails.morphoSheet.measurements.shoulders} cm</strong>
                    </div>
                    <div>
                      <span className="text-[#6E6C66] block">Poitrine</span>
                      <strong>{selectedOrderDetails.morphoSheet.measurements.bust} cm</strong>
                    </div>
                    <div>
                      <span className="text-[#6E6C66] block">Taille</span>
                      <strong>{selectedOrderDetails.morphoSheet.measurements.waist} cm</strong>
                    </div>
                    <div>
                      <span className="text-[#6E6C66] block">Hanches</span>
                      <strong>{selectedOrderDetails.morphoSheet.measurements.hips} cm</strong>
                    </div>
                    <div>
                      <span className="text-[#6E6C66] block">Hauteur</span>
                      <strong>{selectedOrderDetails.morphoSheet.measurements.height} cm</strong>
                    </div>
                    <div>
                      <span className="text-[#6E6C66] block">Bras</span>
                      <strong>{selectedOrderDetails.morphoSheet.measurements.armLength || 62} cm</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD CLIENT MEASUREMENT */}
      {showAddMeasurementModal && (
        <div className="fixed inset-0 z-60 bg-black/75 flex items-center justify-center p-4 animate-fadeIn">
          <div className="max-w-lg w-full bg-[#F4F4F2] rounded-2xl overflow-hidden border border-[#E0E0DB] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E0DB] pb-3">
              <h4 className="font-serif-heading text-lg font-bold text-[#1E1F21]">
                Nouvelle Fiche de Mesures Client
              </h4>
              <button
                onClick={() => setShowAddMeasurementModal(false)}
                className="p-1 text-[#8C8075] hover:text-[#1E1F21]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMeasurement} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Nom complet du client</label>
                  <input
                    type="text"
                    required
                    placeholder="ex: Mamadou Ndiaye"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Numéro WhatsApp / Tél</label>
                  <input
                    type="text"
                    placeholder="+33 6 ..."
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Morphologie estimée</label>
                <select
                  value={newSilhouette}
                  onChange={(e) => setNewSilhouette(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg focus:outline-none"
                >
                  <option value="Sablier (X)">Sablier (X)</option>
                  <option value="Poire (A)">Poire (A)</option>
                  <option value="Triangle inversé (V)">Triangle inversé (V)</option>
                  <option value="Rectangle (H)">Rectangle (H)</option>
                  <option value="Rond (O)">Rond (O)</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div>
                  <label className="block text-[10px] text-[#6E6C66]">Épaules (cm)</label>
                  <input
                    type="number"
                    value={newShoulders}
                    onChange={(e) => setNewShoulders(Number(e.target.value))}
                    className="w-full px-2 py-1.5 bg-white border border-[#DCD7CC] rounded text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#6E6C66]">Poitrine (cm)</label>
                  <input
                    type="number"
                    value={newBust}
                    onChange={(e) => setNewBust(Number(e.target.value))}
                    className="w-full px-2 py-1.5 bg-white border border-[#DCD7CC] rounded text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#6E6C66]">Taille (cm)</label>
                  <input
                    type="number"
                    value={newWaist}
                    onChange={(e) => setNewWaist(Number(e.target.value))}
                    className="w-full px-2 py-1.5 bg-white border border-[#DCD7CC] rounded text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#6E6C66]">Hanches (cm)</label>
                  <input
                    type="number"
                    value={newHips}
                    onChange={(e) => setNewHips(Number(e.target.value))}
                    className="w-full px-2 py-1.5 bg-white border border-[#DCD7CC] rounded text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#6E6C66]">Hauteur (cm)</label>
                  <input
                    type="number"
                    value={newHeight}
                    onChange={(e) => setNewHeight(Number(e.target.value))}
                    className="w-full px-2 py-1.5 bg-white border border-[#DCD7CC] rounded text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#6E6C66]">Longueur Bras (cm)</label>
                  <input
                    type="number"
                    value={newArmLength}
                    onChange={(e) => setNewArmLength(Number(e.target.value))}
                    className="w-full px-2 py-1.5 bg-white border border-[#DCD7CC] rounded text-center"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Notes & Spécificités</label>
                <textarea
                  rows={2}
                  placeholder="Aisance, style de col, revers de pantalon..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg focus:outline-none"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMeasurementModal(false)}
                  className="px-4 py-2 bg-white border border-[#DCD7CC] rounded-lg"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#232426] text-white font-semibold rounded-lg"
                >
                  Enregistrer la Fiche
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD INSTAGRAM POST */}
      {showAddPostModal && (
        <div className="fixed inset-0 z-60 bg-black/75 flex items-center justify-center p-4 animate-fadeIn">
          <div className="max-w-md w-full bg-[#F4F4F2] rounded-2xl overflow-hidden border border-[#E0E0DB] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E0DB] pb-3">
              <h4 className="font-serif-heading text-lg font-bold text-[#1E1F21]">
                Publier sur votre Feed Instagram
              </h4>
              <button
                onClick={() => setShowAddPostModal(false)}
                className="p-1 text-[#8C8075] hover:text-[#1E1F21]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Titre de la création</label>
                <input
                  type="text"
                  required
                  placeholder="ex: Robe de mariée royale en soie sauvage"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Photo</label>
                <UploadTile
                  label="+ Ajouter une photo"
                  hint="Importer depuis votre appareil"
                  value={postImageUrl}
                  aspect="aspect-[16/9]"
                  onFile={async (f) => setPostImageUrl(await fileToDataUrl(f, 900))}
                  onRemove={() => setPostImageUrl('')}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Prix indicatif (EUR)</label>
                  <input
                    type="number"
                    value={postPriceEUR}
                    onChange={(e) => setPostPriceEUR(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Tag / Catégorie</label>
                  <input
                    type="text"
                    value={postTag}
                    onChange={(e) => setPostTag(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg"
                  />
                </div>
              </div>

              {activeArtisan.category === 'couture' && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="isCoutureCheck"
                    checked={isCoutureModel}
                    onChange={(e) => setIsCoutureModel(e.target.checked)}
                    className="rounded text-[#232426]"
                  />
                  <label htmlFor="isCoutureCheck" className="text-xs text-[#524943]">
                    Activer le bouton "Commander ce modèle à mes mesures"
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddPostModal(false)}
                  className="px-4 py-2 bg-white border border-[#DCD7CC] rounded-lg"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1E1F21] text-white font-semibold rounded-lg"
                >
                  Mettre en Ligne
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD SERVICE */}
      {showAddServiceModal && (
        <div className="fixed inset-0 z-60 bg-black/75 flex items-center justify-center p-4 animate-fadeIn">
          <div className="max-w-md w-full bg-[#F4F4F2] rounded-2xl overflow-hidden border border-[#E0E0DB] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E0DB] pb-3">
              <h4 className="font-serif-heading text-lg font-bold text-[#1E1F21]">
                Ajouter une Prestation Officielle
              </h4>
              <button
                onClick={() => setShowAddServiceModal(false)}
                className="p-1 text-[#8C8075] hover:text-[#1E1F21]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddService} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Nom de la prestation</label>
                <input
                  type="text"
                  required
                  placeholder="ex: Smoking Sur-Mesure 2 Pièces"
                  value={newServiceName}
                  onChange={(e) => setNewServiceName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Description détaillée</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Détails du patronage, essayages..."
                  value={newServiceDesc}
                  onChange={(e) => setNewServiceDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Prix de base (EUR)</label>
                  <input
                    type="number"
                    required
                    value={newServicePrice}
                    onChange={(e) => setNewServicePrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Durée (minutes)</label>
                  <input
                    type="number"
                    value={newServiceDuration}
                    onChange={(e) => setNewServiceDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-[#DCD7CC] rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddServiceModal(false)}
                  className="px-4 py-2 bg-white border border-[#DCD7CC] rounded-lg"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#232426] text-white font-semibold rounded-lg"
                >
                  Ajouter au Menu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
