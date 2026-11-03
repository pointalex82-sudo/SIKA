import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Account, Artisan, AppNotification, ProviderApplication, VerificationStatus } from '../types';
import { INITIAL_ARTISANS } from '../data/mockArtisans';
import { uid } from '../utils/storage';

/**
 * SIKA Backend Service (Hybride : Supabase Cloud + Temps Réel Local Cross-Tab)
 * - Si VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY sont définis dans .env, synchronise avec Supabase.
 * - Sinon, utilise une couche persistée temps réel (localStorage + BroadcastChannel) permettant
 *   la synchronisation immédiate entre le site public (/) et la console (/console.html).
 */

const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export interface AuditLogEntry {
  id: string;
  adminEmail: string;
  adminRole: 'super_admin' | 'verificateur' | 'moderateur';
  action: 'VALIDATION_DOSSIER' | 'REFUS_DOSSIER' | 'SUSPENSION_MAISON' | 'REACTIVATION_MAISON';
  targetId: string;
  targetName: string;
  note: string;
  createdAt: string;
}

const KEYS = {
  apps: 'sika_applications',
  approved: 'sika_approved_artisans',
  suspended: 'sika_suspended_ids',
  notifs: 'sika_notifications',
  audit: 'sika_admin_audit_logs',
  accounts: 'sika_accounts',
};

const channel = typeof window !== 'undefined' && 'BroadcastChannel' in window ? new BroadcastChannel('sika_realtime_sync') : null;

export function onBackendSync(cb: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key && Object.values(KEYS).includes(e.key)) cb();
  };
  const onMsg = () => cb();
  window.addEventListener('storage', onStorage);
  channel?.addEventListener('message', onMsg);
  return () => {
    window.removeEventListener('storage', onStorage);
    channel?.removeEventListener('message', onMsg);
  };
}

function broadcast() {
  channel?.postMessage({ ts: Date.now() });
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    broadcast();
  } catch (e) {
    console.warn('[SIKA Backend] Erreur écriture', e);
  }
}

/** Crée un dossier initial s'il n'y en a aucun pour que la Console ait un dossier prêt à inspecter. */
export function ensureSeedApplications(): ProviderApplication[] {
  const current = readJSON<ProviderApplication[]>(KEYS.apps, []);
  if (current.length > 0) return current;

  const seedPending: ProviderApplication = {
    id: 'dos-228-dela',
    createdAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    status: 'en_attente_examen',
    firstName: 'Dela',
    lastName: 'Agbéko',
    gender: 'femme',
    birthDate: '1994-05-14',
    phone: '+228 99 00 11 22',
    whatsapp: '+228 99 00 11 22',
    email: 'dela.couture@sika.tg',
    password: 'password123',
    businessName: 'Atelier Dela — Soie & Wax',
    category: 'couture',
    clientele: 'femme',
    yearsExperience: 6,
    bio: 'Spécialiste des robes portefeuilles en soie, Kaba modernisés et retouches haute précision à Bè-Klikamé.',
    specialties: ['Robes Portefeuille Soie', 'Kaba Contemporain', 'Retouches Corset'],
    basePriceEUR: 23,
    city: 'Lomé',
    district: 'Bè-Klikamé',
    address: 'Rue de la Paix, Bè-Klikamé',
    coordinates: { lat: 6.175, lng: 1.211 },
    idDocType: 'cni',
    idNumber: 'TG-0948271-LOM',
    idFront: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=600&auto=format&fit=crop&q=80',
    portrait: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80',
    workshopPhoto: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&auto=format&fit=crop&q=80',
    diploma: 'https://images.unsplash.com/photo-1589330694653-ded6df03f754?w=600&auto=format&fit=crop&q=80',
    diplomaTitle: 'CAP & Brevet Couture Flou',
    diplomaSchool: 'Chambre Régionale de Métiers de Lomé',
    consent: true,
  };

  writeJSON(KEYS.apps, [seedPending]);
  return [seedPending];
}

export function getApplications(): ProviderApplication[] {
  return ensureSeedApplications();
}

export function submitProviderApplication(app: ProviderApplication): ProviderApplication[] {
  const current = getApplications();
  const next = [app, ...current.filter((x) => x.id !== app.id)];
  writeJSON(KEYS.apps, next);
  return next;
}

export function getSuspendedArtisanIds(): string[] {
  return readJSON<string[]>(KEYS.suspended, []);
}

export function getAllArtisansForAdmin(): (Artisan & { suspended?: boolean })[] {
  const approved = readJSON<Artisan[]>(KEYS.approved, []);
  const suspendedIds = getSuspendedArtisanIds();
  const merged = [...INITIAL_ARTISANS.filter((a) => a.verified), ...approved];
  return merged.map((a) => ({ ...a, suspended: suspendedIds.includes(a.id) }));
}

export function getAuditLogs(): AuditLogEntry[] {
  return readJSON<AuditLogEntry[]>(KEYS.audit, []);
}

export async function recordDecision(params: {
  applicationId: string;
  status: Exclude<VerificationStatus, 'en_attente_examen'>;
  note: string;
  adminEmail: string;
  adminRole: AuditLogEntry['adminRole'];
}): Promise<{ applications: ProviderApplication[]; approvedArtisans: Artisan[] }> {
  const apps = getApplications();
  const app = apps.find((a) => a.id === params.applicationId);
  if (!app) return { applications: apps, approvedArtisans: readJSON<Artisan[]>(KEYS.approved, []) };

  const reviewedAt = new Date().toISOString();
  const updatedApps = apps.map((a) =>
    a.id === params.applicationId
      ? { ...a, status: params.status, adminNote: params.note, reviewedAt, reviewedBy: params.adminEmail }
      : a
  );
  writeJSON(KEYS.apps, updatedApps);

  const artisanId = `artisan-${app.id}`;
  let approved = readJSON<Artisan[]>(KEYS.approved, []);

  if (params.status === 'verifie') {
    const newArtisan: Artisan = {
      id: artisanId,
      name: `${app.businessName} — ${app.firstName}`,
      title: app.specialties.slice(0, 2).join(' · ') || 'Maison Vérifiée',
      category: app.category,
      genderTarget: app.clientele,
      rating: 5,
      reviewsCount: 1,
      verified: true,
      verificationStatus: 'verifie',
      verificationDossier: {
        idCardUploaded: true,
        portraitUploaded: true,
        portraitUrl: app.portrait,
        workshopPhotoUploaded: true,
        workshopPhotoUrl: app.workshopPhoto,
        diplomaUploaded: true,
        diplomaName: app.diplomaTitle,
        yearsExperience: app.yearsExperience,
        legalStatus: 'Maison Vérifiée SIKA · Lomé',
        submittedAt: new Date(app.createdAt).toLocaleDateString('fr-FR'),
        adminFeedback: params.note,
      },
      avatar: app.portrait || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      coverImage: app.workshopPhoto || 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=900&auto=format&fit=crop&q=80',
      bio: app.bio || `${app.businessName} — Maison spécialisée en ${app.specialties.join(', ')} à ${app.district}, ${app.city}.`,
      phone: app.phone,
      whatsapp: (app.whatsapp || app.phone).replace(/\D/g, ''),
      address: `${app.address}, Quartier ${app.district}, ${app.city}`,
      city: app.city,
      country: 'Togo',
      coordinates: app.coordinates || { lat: 6.1375, lng: 1.2123 },
      basePriceEUR: app.basePriceEUR,
      specialties: app.specialties,
      stats: { posts: 2, clients: 12, rating: 5 },
      services: [
        {
          id: uid('srv'),
          name: app.specialties[0] || 'Prestation Signature',
          description: 'Prestation sur-mesure en atelier',
          durationMinutes: 60,
          priceEUR: app.basePriceEUR,
        },
      ],
      instagramFeed: [
        { id: uid('ig'), image: app.workshopPhoto || '', title: 'Showroom', likes: 14, comments: 2, tag: 'atelier' },
      ],
    };
    approved = [...approved.filter((a) => a.id !== artisanId), newArtisan];
    writeJSON(KEYS.approved, approved);

    // S'assurer que la maison n'est pas suspendue
    const suspended = getSuspendedArtisanIds();
    if (suspended.includes(artisanId)) {
      writeJSON(
        KEYS.suspended,
        suspended.filter((id) => id !== artisanId)
      );
    }
  } else {
    // En cas de refus, retirer des maisons publiées si elle y était
    approved = approved.filter((a) => a.id !== artisanId);
    writeJSON(KEYS.approved, approved);
  }

  // Mettre à jour le compte prestataire associé dans sika_accounts
  const accounts = readJSON<Account[]>(KEYS.accounts, []);
  const existingAccIdx = accounts.findIndex((acc) => acc.role === 'provider' && acc.applicationId === app.id);
  if (existingAccIdx >= 0) {
    const existing = accounts[existingAccIdx];
    if (existing.role === 'provider') {
      accounts[existingAccIdx] = {
        ...existing,
        artisanId: params.status === 'verifie' ? artisanId : undefined,
        email: app.email.trim().toLowerCase(),
        password: app.password,
      };
      writeJSON(KEYS.accounts, accounts);
    }
  } else {
    accounts.push({
      role: 'provider',
      id: `pro-${app.id}`,
      applicationId: app.id,
      artisanId: params.status === 'verifie' ? artisanId : undefined,
      firstName: app.firstName,
      businessName: app.businessName,
      email: app.email.trim().toLowerCase(),
      password: app.password,
      category: app.category,
      createdAt: app.createdAt,
    });
    writeJSON(KEYS.accounts, accounts);
  }

  // Notification au prestataire
  const notifs = readJSON<AppNotification[]>(KEYS.notifs, []);
  notifs.unshift({
    id: uid('ntf'),
    to: 'all_providers',
    title:
      params.status === 'verifie'
        ? `✓ Compte validé : ${app.businessName} est en ligne sur SIKA`
        : `✕ Dossier refusé : ${app.businessName}`,
    body: params.note,
    createdAt: reviewedAt,
    read: false,
    tone: params.status === 'verifie' ? 'success' : 'warning',
  });
  writeJSON(KEYS.notifs, notifs);

  // Journal d'audit
  const logs = getAuditLogs();
  logs.unshift({
    id: uid('log'),
    adminEmail: params.adminEmail,
    adminRole: params.adminRole,
    action: params.status === 'verifie' ? 'VALIDATION_DOSSIER' : 'REFUS_DOSSIER',
    targetId: app.id,
    targetName: app.businessName,
    note: params.note,
    createdAt: reviewedAt,
  });
  writeJSON(KEYS.audit, logs);

  // Sync Supabase si configuré
  if (supabase) {
    try {
      await supabase
        .from('provider_applications')
        .update({ status: params.status, admin_note: params.note, reviewed_at: reviewedAt })
        .eq('id', app.id);
    } catch (e) {
      console.warn('[SIKA Supabase] Sync error', e);
    }
  }

  return { applications: updatedApps, approvedArtisans: approved };
}

export function toggleSuspendArtisan(params: {
  artisanId: string;
  artisanName: string;
  adminEmail: string;
  adminRole: AuditLogEntry['adminRole'];
}): string[] {
  const current = getSuspendedArtisanIds();
  const isSuspended = current.includes(params.artisanId);
  const next = isSuspended ? current.filter((id) => id !== params.artisanId) : [...current, params.artisanId];
  writeJSON(KEYS.suspended, next);

  const logs = getAuditLogs();
  logs.unshift({
    id: uid('log'),
    adminEmail: params.adminEmail,
    adminRole: params.adminRole,
    action: isSuspended ? 'REACTIVATION_MAISON' : 'SUSPENSION_MAISON',
    targetId: params.artisanId,
    targetName: params.artisanName,
    note: isSuspended ? 'Maison réactivée sur le répertoire public' : 'Maison suspendue temporairement par la modération',
    createdAt: new Date().toISOString(),
  });
  writeJSON(KEYS.audit, logs);

  return next;
}
