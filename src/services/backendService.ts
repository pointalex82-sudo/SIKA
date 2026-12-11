import { Account, Artisan, AppNotification, Category, ProviderApplication, VerificationStatus } from '../types';
import { INITIAL_ARTISANS } from '../data/mockArtisans';
import { uid } from '../utils/storage';
import {
  deleteHouseFromFirestore,
  removeArtisanFromFirestore,
  saveApplicationToFirestore,
  saveArtisanToFirestore,
  saveAuditLogToFirestore,
  saveUserToFirestore,
  saveVisibilityToFirestore,
} from './firestoreService';

/**
 * SIKA Backend Service (100% Firebase Cloud Firestore + Temps Réel Local Cross-Tab)
 * - Synchronise en direct Maisons, candidatures, comptes, suspensions, suppressions et journal d'audit.
 * - Zéro dépendance morte Supabase (bundle allégé).
 */

export interface AuditLogEntry {
  id: string;
  adminEmail: string;
  adminRole: 'super_admin' | 'verificateur' | 'moderateur';
  action:
    | 'VALIDATION_DOSSIER'
    | 'REFUS_DOSSIER'
    | 'SUSPENSION_MAISON'
    | 'REACTIVATION_MAISON'
    | 'SUPPRESSION_MAISON'
    | 'EDITION_MAISON'
    | 'CREATION_MAISON'
    | 'IMPORT_CSV'
    | 'MODERATION_AVIS';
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
  deleted: 'sika_deleted_ids',
};

const channel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window ? new BroadcastChannel('sika_realtime_sync') : null;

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

export function broadcastBackendSync() {
  broadcast();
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

function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'createdAt'> & { createdAt?: string }) {
  const full: AuditLogEntry = {
    id: uid('log'),
    createdAt: entry.createdAt || new Date().toISOString(),
    ...entry,
  };
  const logs = getAuditLogs();
  logs.unshift(full);
  writeJSON(KEYS.audit, logs.slice(0, 200));
  void saveAuditLogToFirestore(full);
  return full;
}

export function hydrateAuditLogsFromCloud(cloudLogs: AuditLogEntry[]) {
  if (!cloudLogs.length) return;
  const local = getAuditLogs();
  const byId = new Map<string, AuditLogEntry>();
  local.forEach((l) => byId.set(l.id, l));
  cloudLogs.forEach((l) => byId.set(l.id, l));
  const merged = Array.from(byId.values())
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 200);
  writeJSON(KEYS.audit, merged);
}

export function hydrateVisibilityFromCloud(suspendedIds: string[], deletedIds: string[]) {
  writeJSON(KEYS.suspended, Array.from(new Set(suspendedIds)));
  writeJSON(KEYS.deleted, Array.from(new Set(deletedIds)));
}

/** Retourne la liste des candidatures / comptes prestataires enregistrés. */
export function ensureSeedApplications(): ProviderApplication[] {
  return readJSON<ProviderApplication[]>(KEYS.apps, []);
}

export function getApplications(): ProviderApplication[] {
  return ensureSeedApplications();
}

export function getSuspendedArtisanIds(): string[] {
  return readJSON<string[]>(KEYS.suspended, []);
}

export function getDeletedIds(): string[] {
  return readJSON<string[]>(KEYS.deleted, []);
}

function syncVisibilityCloud(nextSuspended: string[], nextDeleted: string[]) {
  void saveVisibilityToFirestore({
    suspendedIds: Array.from(new Set(nextSuspended)),
    deletedIds: Array.from(new Set(nextDeleted)),
    updatedAt: new Date().toISOString(),
  });
}

function addDeletedIds(ids: string[]) {
  const next = Array.from(new Set([...getDeletedIds(), ...ids]));
  writeJSON(KEYS.deleted, next);
  return next;
}

/**
 * Fusionne INITIAL_ARTISANS et les Maisons approuvées/éditées (Cloud + local)
 * en donnant priorité aux fiches Firestore/éditées par ID et en excluant les supprimées.
 */
export function mergeVisibleArtisans(base: Artisan[], approved: Artisan[], deletedIds: string[]): Artisan[] {
  const delSet = new Set(deletedIds);
  const map = new Map<string, Artisan>();
  base.forEach((a) => {
    if (!delSet.has(a.id)) map.set(a.id, a);
  });
  approved.forEach((a) => {
    if (!delSet.has(a.id)) map.set(a.id, a);
  });
  return Array.from(map.values());
}

export function getAllArtisansForAdmin(): (Artisan & { suspended?: boolean })[] {
  const approved = readJSON<Artisan[]>(KEYS.approved, []);
  const suspendedIds = getSuspendedArtisanIds();
  const deleted = getDeletedIds();
  const merged = mergeVisibleArtisans(
    INITIAL_ARTISANS.filter((a) => a.verified),
    approved,
    deleted
  );
  return merged.map((a) => ({ ...a, suspended: suspendedIds.includes(a.id) }));
}

export function getAuditLogs(): AuditLogEntry[] {
  return readJSON<AuditLogEntry[]>(KEYS.audit, []);
}

export function getProviderApplicationMissingFields(app: Partial<ProviderApplication>): string[] {
  const missing: string[] = [];
  if (!app.businessName?.trim()) missing.push('Nom de la Maison');
  if (!app.firstName?.trim()) missing.push('Nom du responsable');
  if (!app.email?.trim() || !/^\S+@\S+\.\S+$/.test(app.email.trim())) missing.push('Adresse e-mail valide');
  if (!app.phone?.trim() || app.phone.replace(/\D/g, '').length < 6) missing.push('Téléphone / WhatsApp');
  if (!app.district?.trim() && !app.address?.trim()) missing.push('Quartier / Adresse');
  if (!app.bio?.trim() || app.bio.trim().length < 10) missing.push('Description du savoir-faire');
  if (!app.category) missing.push('Catégorie');
  return missing;
}

export function isProviderApplicationComplete(app: Partial<ProviderApplication>): boolean {
  return getProviderApplicationMissingFields(app).length === 0;
}

export async function submitAndActivateProviderApplication(rawApp: ProviderApplication): Promise<{
  app: ProviderApplication;
  artisan?: Artisan;
  autoValidated: boolean;
  missingFields: string[];
  applications: ProviderApplication[];
  approvedArtisans: Artisan[];
}> {
  const reviewedAt = new Date().toISOString();
  const missingFields = getProviderApplicationMissingFields(rawApp);
  const autoValidated = missingFields.length === 0;

  const app: ProviderApplication = {
    ...rawApp,
    status: autoValidated ? 'verifie' : 'en_attente_examen',
    adminNote: autoValidated
      ? 'Validation automatique effectuée : toutes les informations requises sont renseignées.'
      : `En attente des informations manquantes : ${missingFields.join(', ')}.`,
    reviewedAt: autoValidated ? reviewedAt : undefined,
    reviewedBy: autoValidated ? 'auto-validation' : undefined,
  };

  const currentApps = getApplications();
  const updatedApps = [app, ...currentApps.filter((x) => x.id !== app.id)];
  writeJSON(KEYS.apps, updatedApps);

  const artisanId = `artisan-${app.id}`;
  const businessLabel = app.businessName?.trim() || `Maison ${app.firstName}`;
  let approved = readJSON<Artisan[]>(KEYS.approved, []);
  let newArtisan: Artisan | undefined;

  if (autoValidated) {
    const cleanAddress = [
      app.address?.trim(),
      app.district?.trim() && !app.address?.toLowerCase().includes(app.district.trim().toLowerCase())
        ? `Quartier ${app.district.trim()}`
        : '',
      app.city?.trim() || 'Lomé',
    ]
      .filter(Boolean)
      .join(', ');

    newArtisan = {
      id: artisanId,
      name: `${businessLabel} — ${app.firstName}`,
      title: app.specialties?.length ? app.specialties.slice(0, 2).join(' · ') : 'Maison SIKA',
      category: app.category,
      genderTarget: app.clientele || 'mixte',
      rating: 5,
      reviewsCount: 1,
      verified: true,
      verificationStatus: 'verifie',
      verificationDossier: {
        idCardUploaded: false,
        portraitUploaded: !!app.portrait,
        portraitUrl: app.portrait || '',
        workshopPhotoUploaded: false,
        diplomaUploaded: false,
        yearsExperience: app.yearsExperience || 1,
        legalStatus: 'Maison Validée Automatiquement · SIKA Lomé',
        submittedAt: new Date(app.createdAt).toLocaleDateString('fr-FR'),
        adminFeedback: 'Validation automatique — toutes les informations ont été renseignées.',
      },
      avatar: app.portrait || '',
      coverImage: '',
      bio: app.bio?.trim() || `${businessLabel} sur SIKA.`,
      phone: app.phone || '',
      whatsapp: (app.whatsapp || app.phone || '').replace(/\D/g, ''),
      address: cleanAddress || app.city || 'Lomé',
      city: app.city || 'Lomé',
      country: 'Togo',
      coordinates: app.coordinates || { lat: 6.1375, lng: 1.2123 },
      basePriceEUR: app.basePriceEUR || 23,
      specialties: app.specialties?.length ? app.specialties : ['Sur-mesure'],
      stats: { posts: 0, clients: 0, rating: 5 },
      services: [
        {
          id: uid('srv'),
          name: app.specialties?.[0] || 'Prestation Signature',
          description: 'Prestation sur-mesure en atelier ou salon',
          durationMinutes: 60,
          priceEUR: app.basePriceEUR || 23,
        },
      ],
      instagramFeed: [],
    };

    approved = [...approved.filter((a) => a.id !== artisanId), newArtisan];
    writeJSON(KEYS.approved, approved);

    appendAuditLog({
      adminEmail: 'auto-validation@sika-lome.com',
      adminRole: 'super_admin',
      action: 'VALIDATION_DOSSIER',
      targetId: app.id,
      targetName: businessLabel,
      note: 'Validation automatique : toutes les informations requises ont été renseignées.',
      createdAt: reviewedAt,
    });
  }

  const accounts = readJSON<Account[]>(KEYS.accounts, []);
  const nextAccount: Account = {
    role: 'provider',
    id: `pro-${app.id}`,
    applicationId: app.id,
    artisanId: autoValidated ? artisanId : undefined,
    firstName: app.firstName,
    businessName: businessLabel,
    email: app.email.trim().toLowerCase(),
    password: app.password,
    avatar: app.portrait || '',
    category: app.category,
    createdAt: app.createdAt,
  };
  const nextAccounts = accounts.some((acc) => acc.id === nextAccount.id)
    ? accounts.map((acc) => (acc.id === nextAccount.id ? nextAccount : acc))
    : [...accounts, nextAccount];
  writeJSON(KEYS.accounts, nextAccounts);

  void saveApplicationToFirestore(app);
  if (newArtisan) void saveArtisanToFirestore(newArtisan);
  void saveUserToFirestore(nextAccount);

  return { app, artisan: newArtisan, autoValidated, missingFields, applications: updatedApps, approvedArtisans: approved };
}

/** Crée ou met à jour directement une Maison depuis la Console Admin (Cloud + local). */
export async function upsertArtisanFromAdmin(params: {
  artisan: Artisan;
  isNew: boolean;
  adminEmail: string;
  adminRole: AuditLogEntry['adminRole'];
}): Promise<Artisan> {
  const approved = readJSON<Artisan[]>(KEYS.approved, []);
  const nextApproved = [...approved.filter((a) => a.id !== params.artisan.id), params.artisan];
  writeJSON(KEYS.approved, nextApproved);

  // S'assurer que l'ID n'est pas dans deletedIds
  const deleted = getDeletedIds();
  if (deleted.includes(params.artisan.id)) {
    const nextDel = deleted.filter((id) => id !== params.artisan.id);
    writeJSON(KEYS.deleted, nextDel);
    syncVisibilityCloud(getSuspendedArtisanIds(), nextDel);
  }

  await saveArtisanToFirestore(params.artisan);

  appendAuditLog({
    adminEmail: params.adminEmail,
    adminRole: params.adminRole,
    action: params.isNew ? 'CREATION_MAISON' : 'EDITION_MAISON',
    targetId: params.artisan.id,
    targetName: params.artisan.name,
    note: params.isNew
      ? 'Maison créée et publiée directement depuis la Console Admin.'
      : 'Fiche Maison modifiée depuis la Console Admin.',
  });

  return params.artisan;
}

/** Importe un lot de Maisons depuis un CSV (format: nom;responsable;categorie;quartier;adresse;telephone;email;tarif_fcfa;bio). */
export async function importArtisansFromCSV(params: {
  csvText: string;
  adminEmail: string;
  adminRole: AuditLogEntry['adminRole'];
}): Promise<{ created: Artisan[]; skipped: number }> {
  const XOF = 655.957;
  const lines = params.csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return { created: [], skipped: 0 };

  const sep = lines[0].includes(';') ? ';' : ',';
  const startIdx = lines[0].toLowerCase().includes('nom') || lines[0].toLowerCase().includes('categorie') ? 1 : 0;
  const validCats: Category[] = ['couture', 'coiffure', 'maquillage', 'barbier'];

  const created: Artisan[] = [];
  let skipped = 0;

  for (let i = startIdx; i < lines.length; i++) {
    const cols = lines[i].split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    const [rawName, rawOwner, rawCat, rawDistrict, rawAddr, rawPhone, rawEmail, rawPrice, rawBio] = cols;
    if (!rawName) {
      skipped++;
      continue;
    }

    const catNorm = (rawCat || 'couture').toLowerCase();
    const category: Category = validCats.find((c) => catNorm.includes(c.slice(0, 4))) || 'couture';
    const priceFCFA = Math.max(2000, Number((rawPrice || '15000').replace(/\D/g, '')) || 15000);
    const priceEUR = Math.round((priceFCFA / XOF) * 100) / 100;
    const owner = rawOwner || rawName;
    const district = rawDistrict || 'Lomé';
    const fullAddr = [rawAddr, district && !rawAddr?.toLowerCase().includes(district.toLowerCase()) ? `Quartier ${district}` : '', 'Lomé']
      .filter(Boolean)
      .join(', ');
    const phone = rawPhone || '+228 90 00 00 00';
    const id = uid('artisan-csv');

    const artisan: Artisan = {
      id,
      name: rawOwner ? `${rawName} — ${rawOwner}` : rawName,
      title: `Maison ${category} à ${district}`,
      category,
      genderTarget: category === 'barbier' ? 'homme' : category === 'maquillage' ? 'femme' : 'mixte',
      rating: 5,
      reviewsCount: 1,
      verified: true,
      verificationStatus: 'verifie',
      verificationDossier: {
        idCardUploaded: false,
        portraitUploaded: false,
        workshopPhotoUploaded: false,
        diplomaUploaded: false,
        yearsExperience: 3,
        legalStatus: 'Maison Partenaire SIKA · Lomé',
        submittedAt: new Date().toLocaleDateString('fr-FR'),
        adminFeedback: 'Importée depuis la base SIKA.',
      },
      avatar: '',
      coverImage: '',
      bio: rawBio || `${rawName} — Adresse partenaire vérifiée SIKA située à ${district}, Lomé.`,
      phone,
      whatsapp: phone.replace(/\D/g, ''),
      address: fullAddr,
      city: 'Lomé',
      country: 'Togo',
      coordinates: { lat: 6.1375 + (Math.random() - 0.5) * 0.03, lng: 1.2123 + (Math.random() - 0.5) * 0.03 },
      basePriceEUR: priceEUR,
      specialties: [category === 'couture' ? 'Sur-mesure' : 'Prestation Signature'],
      stats: { posts: 0, clients: 0, rating: 5 },
      services: [
        {
          id: uid('srv'),
          name: 'Prestation Signature',
          description: `Prestation proposée par ${rawName}`,
          durationMinutes: 60,
          priceEUR,
        },
      ],
      instagramFeed: [],
    };

    const approved = readJSON<Artisan[]>(KEYS.approved, []);
    writeJSON(KEYS.approved, [...approved.filter((a) => a.id !== id), artisan]);
    await saveArtisanToFirestore(artisan);

    if (rawEmail && /^\S+@\S+\.\S+$/.test(rawEmail)) {
      const appId = id.replace(/^artisan-/, '');
      const app: ProviderApplication = {
        id: appId,
        createdAt: new Date().toISOString(),
        status: 'verifie',
        firstName: owner,
        lastName: '',
        gender: 'femme',
        birthDate: '',
        phone,
        whatsapp: phone.replace(/\D/g, ''),
        email: rawEmail.toLowerCase(),
        businessName: rawName,
        category,
        clientele: artisan.genderTarget || 'mixte',
        yearsExperience: 3,
        bio: artisan.bio,
        specialties: artisan.specialties,
        basePriceEUR: priceEUR,
        city: 'Lomé',
        district,
        address: rawAddr || district,
        adminNote: 'Fiche pré-créée par SIKA (import CSV).',
        reviewedAt: new Date().toISOString(),
        reviewedBy: params.adminEmail,
      };
      const apps = getApplications();
      writeJSON(KEYS.apps, [app, ...apps.filter((x) => x.id !== app.id)]);
      await saveApplicationToFirestore(app);
    }

    created.push(artisan);
  }

  if (created.length) {
    appendAuditLog({
      adminEmail: params.adminEmail,
      adminRole: params.adminRole,
      action: 'IMPORT_CSV',
      targetId: 'csv-batch',
      targetName: `${created.length} Maison(s) importée(s)`,
      note: `Import CSV réussi : ${created.length} fiche(s) publiée(s), ${skipped} ligne(s) ignorée(s).`,
    });
  }

  return { created, skipped };
}

function removeHouseLocally(artisanId: string) {
  const applicationId = artisanId.replace(/^artisan-/, '');
  const accountId = `pro-${applicationId}`;

  addDeletedIds([artisanId, applicationId, accountId]);
  writeJSON(
    KEYS.approved,
    readJSON<Artisan[]>(KEYS.approved, []).filter((a) => a.id !== artisanId)
  );
  writeJSON(
    KEYS.apps,
    getApplications().filter((a) => a.id !== applicationId)
  );
  writeJSON(
    KEYS.accounts,
    readJSON<Account[]>(KEYS.accounts, []).filter((a) => a.id !== accountId)
  );
  writeJSON(
    KEYS.suspended,
    getSuspendedArtisanIds().filter((id) => id !== artisanId)
  );
}

export function applyRemoteDeletions(artisanIds: string[]) {
  artisanIds.forEach((id) => removeHouseLocally(id));
}

export async function deleteHousePermanently(params: {
  artisanId: string;
  artisanName: string;
  adminEmail: string;
  adminRole: AuditLogEntry['adminRole'];
}): Promise<{ cloudDeleted: boolean }> {
  const applicationId = params.artisanId.replace(/^artisan-/, '');
  const accountId = `pro-${applicationId}`;

  const cloudDeleted = await deleteHouseFromFirestore({
    artisanId: params.artisanId,
    applicationId,
    accountId,
  });
  if (!cloudDeleted) return { cloudDeleted: false };

  removeHouseLocally(params.artisanId);
  syncVisibilityCloud(getSuspendedArtisanIds(), getDeletedIds());

  appendAuditLog({
    adminEmail: params.adminEmail,
    adminRole: params.adminRole,
    action: 'SUPPRESSION_MAISON',
    targetId: params.artisanId,
    targetName: params.artisanName,
    note: 'Maison supprimée définitivement (fiche, dossier, compte et visibilité Cloud).',
  });

  return { cloudDeleted: true };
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
        idCardUploaded: false,
        portraitUploaded: !!app.portrait,
        portraitUrl: app.portrait || '',
        workshopPhotoUploaded: false,
        diplomaUploaded: false,
        diplomaName: app.diplomaTitle,
        yearsExperience: app.yearsExperience,
        legalStatus: 'Maison Vérifiée SIKA · Lomé',
        submittedAt: new Date(app.createdAt).toLocaleDateString('fr-FR'),
        adminFeedback: params.note,
      },
      avatar: app.portrait || '',
      coverImage: '',
      bio: app.bio || `${app.businessName} — Maison spécialisée à ${app.district}, ${app.city}.`,
      phone: app.phone,
      whatsapp: (app.whatsapp || app.phone).replace(/\D/g, ''),
      address: `${app.address}, Quartier ${app.district}, ${app.city}`,
      city: app.city,
      country: 'Togo',
      coordinates: app.coordinates || { lat: 6.1375, lng: 1.2123 },
      basePriceEUR: app.basePriceEUR,
      specialties: app.specialties,
      stats: { posts: 0, clients: 0, rating: 5 },
      services: [
        {
          id: uid('srv'),
          name: app.specialties[0] || 'Prestation Signature',
          description: 'Prestation sur-mesure en atelier',
          durationMinutes: 60,
          priceEUR: app.basePriceEUR,
        },
      ],
      instagramFeed: [],
    };
    approved = [...approved.filter((a) => a.id !== artisanId), newArtisan];
    writeJSON(KEYS.approved, approved);
    void saveArtisanToFirestore(newArtisan);

    const suspended = getSuspendedArtisanIds();
    if (suspended.includes(artisanId)) {
      const nextSusp = suspended.filter((id) => id !== artisanId);
      writeJSON(KEYS.suspended, nextSusp);
      syncVisibilityCloud(nextSusp, getDeletedIds());
    }
  } else {
    approved = approved.filter((a) => a.id !== artisanId);
    writeJSON(KEYS.approved, approved);
    void removeArtisanFromFirestore(artisanId);
  }

  const latestApp = updatedApps.find((a) => a.id === params.applicationId);
  if (latestApp) void saveApplicationToFirestore(latestApp);

  const accounts = readJSON<Account[]>(KEYS.accounts, []);
  const existingAccIdx = accounts.findIndex((acc) => acc.role === 'provider' && acc.applicationId === app.id);
  if (existingAccIdx >= 0) {
    const existing = accounts[existingAccIdx];
    if (existing.role === 'provider') {
      const nextAcc: Account = {
        ...existing,
        artisanId: params.status === 'verifie' ? artisanId : undefined,
        email: app.email.trim().toLowerCase(),
      };
      accounts[existingAccIdx] = nextAcc;
      writeJSON(KEYS.accounts, accounts);
      void saveUserToFirestore(nextAcc);
    }
  } else {
    const nextAcc: Account = {
      role: 'provider',
      id: `pro-${app.id}`,
      applicationId: app.id,
      artisanId: params.status === 'verifie' ? artisanId : undefined,
      firstName: app.firstName,
      businessName: app.businessName,
      email: app.email.trim().toLowerCase(),
      category: app.category,
      createdAt: app.createdAt,
    };
    accounts.push(nextAcc);
    writeJSON(KEYS.accounts, accounts);
    void saveUserToFirestore(nextAcc);
  }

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

  appendAuditLog({
    adminEmail: params.adminEmail,
    adminRole: params.adminRole,
    action: params.status === 'verifie' ? 'VALIDATION_DOSSIER' : 'REFUS_DOSSIER',
    targetId: app.id,
    targetName: app.businessName,
    note: params.note,
    createdAt: reviewedAt,
  });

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
  syncVisibilityCloud(next, getDeletedIds());

  appendAuditLog({
    adminEmail: params.adminEmail,
    adminRole: params.adminRole,
    action: isSuspended ? 'REACTIVATION_MAISON' : 'SUSPENSION_MAISON',
    targetId: params.artisanId,
    targetName: params.artisanName,
    note: isSuspended
      ? 'Maison réactivée sur le répertoire public (Cloud synchronisé).'
      : 'Maison suspendue temporairement (masquée sur tous les appareils).',
  });

  return next;
}

export function logReviewModeration(params: {
  reviewId: string;
  author: string;
  adminEmail: string;
  adminRole: AuditLogEntry['adminRole'];
}) {
  appendAuditLog({
    adminEmail: params.adminEmail,
    adminRole: params.adminRole,
    action: 'MODERATION_AVIS',
    targetId: params.reviewId,
    targetName: `Avis de ${params.author}`,
    note: 'Avis client supprimé par la modération SIKA.',
  });
}
