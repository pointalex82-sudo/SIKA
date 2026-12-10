export type Currency = 'EUR' | 'XOF' | 'USD';

export type Category = 'couture' | 'coiffure' | 'maquillage' | 'barbier';

export type GenderPersona = 'femme' | 'homme';
export type GenderTarget = 'femme' | 'homme' | 'mixte';

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceEUR: number;
  targetGender?: GenderTarget;
}

export interface InstagramPost {
  id: string;
  image: string;
  title: string;
  likes: number;
  comments: number;
  isCoutureModel?: boolean;
  priceEUR?: number;
  tag: string;
  genderTarget?: GenderTarget;
}

export interface TikTokVideo {
  id: string;
  title: string;
  views: string;
  videoThumbnail: string;
  duration: string;
}

export interface FabricItem {
  id: string;
  name: string;
  material: string;
  origin: string;
  description: string;
  weightGsm: number;
  pricePerMeterEUR: number;
  image: string;
  inStock: boolean;
  suitableFor: string[];
}

export interface MorphoProfile {
  id: string;
  gender?: GenderPersona;
  silhouette: string;
  silhouetteDescription: string;
  measurements: {
    shoulders: number;
    bust: number;
    waist: number;
    hips: number;
    height: number;
    armLength?: number;
    underbust?: number;
    neck?: number;
    inseam?: number;
    skirtLength?: number;
    [k: string]: number | undefined;
  };
  recommendedCuts: string[];
  cutsToAvoid: string[];
  fabrics: string[];
  confidenceScore: number;
  scannedAt: string;
  photoUrl?: string;
}

export type VerificationStatus = 'verifie' | 'en_attente_examen' | 'refuse';

export interface VerificationDossier {
  idCardUploaded: boolean;
  idCardName?: string;
  idCardUrl?: string;
  portraitUploaded: boolean;
  portraitUrl?: string;
  workshopPhotoUploaded: boolean;
  workshopPhotoUrl?: string;
  diplomaUploaded: boolean;
  diplomaName?: string;
  diplomaUrl?: string;
  yearsExperience: number;
  legalStatus: string;
  submittedAt: string;
  adminFeedback?: string;
}

export interface Artisan {
  id: string;
  name: string;
  title: string;
  category: Category;
  genderTarget?: GenderTarget;
  rating: number;
  reviewsCount: number;
  verified: boolean;
  verificationStatus?: VerificationStatus;
  verificationDossier?: VerificationDossier;
  avatar: string;
  coverImage: string;
  bio: string;
  phone: string;
  whatsapp: string;
  tiktokHandle?: string;
  tiktokVideos?: TikTokVideo[];
  address: string;
  city: string;
  country: string;
  coordinates: { lat: number; lng: number };
  basePriceEUR: number;
  specialties: string[];
  stats: { posts: number; clients: number; rating: number };
  services: ServiceItem[];
  instagramFeed: InstagramPost[];
  fabricsCatalog?: FabricItem[];
}

export interface ChatMessage {
  id: string;
  sender: 'client' | 'pro';
  text: string;
  timestamp: string;
  attachmentType?: 'morpho' | 'photo' | 'model' | 'fabric' | 'product';
  attachmentData?: any;
}

export interface OrderCRM {
  id: string;
  clientName: string;
  clientPhone: string;
  clientAvatar: string;
  serviceName: string;
  category: Category;
  date: string;
  deliveryDate: string;
  amountEUR: number;
  status: 'en_attente' | 'en_confection' | 'pret_essayage' | 'livre';
  morphoSheet?: MorphoProfile;
  notes?: string;
  garmentModel?: string;
  genderTarget?: GenderTarget;
  selectedFabric?: FabricItem;
}

export interface DigitalMeasurementEntry {
  id: string;
  clientName: string;
  clientPhone: string;
  gender?: GenderPersona;
  date: string;
  silhouette: string;
  measurements: {
    shoulders: number;
    bust: number;
    waist: number;
    hips: number;
    height: number;
    armLength?: number;
    pantLength?: number;
    [k: string]: number | undefined;
  };
  garmentNotes: string;
  fabricPreference?: string;
}

export interface Review {
  id: string;
  author: string;
  avatar?: string;
  rating: number;
  date: string;
  comment: string;
  serviceUsed: string;
  photoUrl?: string;
}

export interface AppointmentBooking {
  artisanId: string;
  serviceId: string;
  serviceName: string;
  date: string;
  timeSlot: string;
  locationType: 'atelier' | 'domicile';
  clientName: string;
  clientPhone: string;
  notes?: string;
  amountEUR: number;
}

/* ───────────────── Comptes, vérification, boutique ───────────────── */

export interface ClientAccount {
  role: 'client';
  id: string;
  firstName: string;
  lastName: string;
  gender: GenderPersona;
  phone: string;
  email?: string;
  password?: string;
  avatar?: string;
  city: string;
  address?: string;
  bio?: string;
  birthYear?: string;
  interests: Category[];
  createdAt: string;
}

export interface ProviderApplication {
  id: string;
  createdAt: string;
  status: VerificationStatus;
  adminNote?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  // Identité & Connexion
  firstName: string;
  lastName: string;
  gender: GenderPersona;
  birthDate: string;
  phone: string;
  whatsapp: string;
  email: string;
  password?: string;
  // Activité
  businessName: string;
  category: Category;
  clientele: GenderTarget;
  yearsExperience: number;
  bio: string;
  specialties: string[];
  basePriceEUR: number;
  // Localisation
  city: string;
  district: string;
  address: string;
  coordinates?: { lat: number; lng: number };
  // Photo de profil (optionnelle après inscription ou à l'inscription)
  idDocType?: 'cni' | 'passeport' | 'permis';
  idNumber?: string;
  idFront?: string;
  idBack?: string;
  portrait?: string;
  workshopPhoto?: string;
  diploma?: string;
  diplomaTitle?: string;
  diplomaSchool?: string;
  consent?: boolean;
}

export interface ProviderAccount {
  role: 'provider';
  id: string;
  applicationId: string;
  artisanId?: string; // défini immédiatement à l'inscription
  firstName: string;
  businessName: string;
  email?: string;
  password?: string;
  avatar?: string;
  category: Category;
  createdAt: string;
}

export interface AdminAccount {
  role: 'admin';
  id: string;
  firstName: string;
}

export type Account = ClientAccount | ProviderAccount | AdminAccount;

export type ProductKind = 'tissu' | 'soin' | 'accessoire' | 'cosmetique' | 'outil' | 'pret-a-porter';

export interface Product {
  id: string;
  artisanId: string;
  name: string;
  kind: ProductKind;
  category: Category;
  description: string;
  priceEUR: number;
  unit: string; // "le mètre", "le pot", "la pièce"…
  image: string;
  stock: number;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  to: string; // account id or 'admin'
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  tone: 'info' | 'success' | 'warning';
}
