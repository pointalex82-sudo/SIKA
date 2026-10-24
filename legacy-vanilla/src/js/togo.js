/* ============================================================
   FitAdvisor — Données Togo (marché de lancement)
   Remplace les données génériques "Afrique de l'Ouest".
   Extension future : ajouter d'autres pays dans PAYS_DISPONIBLES.
   ============================================================ */

const PAYS_DISPONIBLES = [
  { code: 'TG', nom: 'Togo', flag: '🇹🇬', actif: true },
  { code: 'BJ', nom: 'Bénin', flag: '🇧🇯', actif: false },
  { code: 'GH', nom: 'Ghana', flag: '🇬🇭', actif: false },
  { code: 'CI', nom: "Côte d'Ivoire", flag: '🇨🇮', actif: false },
];

const VILLES_TOGO = {
  'Lomé': ['Bè', 'Tokoin', 'Adidogomé', 'Agoè', 'Nyékonakpoè', 'Hédzranawoé', 'Kégué', 'Baguida', 'Avédji', 'Djidjolé'],
  'Kpalimé': ['Centre', 'Nyivémé', 'Hanyigba'],
  'Atakpamé': ['Centre', 'Djama', 'Agbonou'],
  'Sokodé': ['Kparatao', 'Komah', 'Didauré'],
  'Kara': ['Tomdè', 'Kpéwa', 'Chaminade'],
  'Tsévié': ['Centre', 'Gbatopé'],
  'Aného': ['Centre', 'Glidji'],
  'Dapaong': ['Centre', 'Nassablé'],
};

const SERVICES = {
  couture:    { label: 'Couture',     icon: '✂️', desc: 'Tenues sur mesure, pagne, wax, kente', photo: 'public/images/tailleur.png' },
  coiffure:   { label: 'Coiffure',    icon: '💇🏾‍♀️', desc: 'Tresses, nattes, tissage, coupe homme', photo: 'public/images/coiffeuse.png' },
  maquillage: { label: 'Maquillage',  icon: '💄', desc: 'Mariage, soirée, shooting photo', photo: 'public/images/prestataires.png' },
  retouche:   { label: 'Retouches',   icon: '🧵', desc: 'Ajuster, raccourcir, reprendre une tenue', photo: 'public/images/tailleur.png' },
  barbier:    { label: 'Barbier',     icon: '💈', desc: 'Coupe, barbe, soins homme', photo: 'public/images/homme.png' },
};

// Les prestataires remplacent la liste générique (même structure + service/quartier/photo)
COUTURIERS.length = 0;
COUTURIERS.push(
  {
    id: 1, service: 'couture', nom: 'Atelier Kodjo Couture', responsable: 'Kodjo Amouzou',
    photo: 'public/images/tailleur.png', initiale: 'K',
    ville: 'Lomé', quartier: 'Bè', pays: 'TG', flag: '🇹🇬', telephone: '+228 90 00 00 01',
    coords: { lat: 6.1287, lng: 1.2335 }, distance_km: 1.2,
    note: 4.9, nb_avis: 214, certified: true,
    specialites: ['Wax', 'Kente', 'Tenues de cérémonie', 'Chemises homme'],
    morphologies: ['X', 'A', 'H', 'V'], prix_min: 8000, prix_max: 90000, devise: 'FCFA', delai: '4-7 jours',
    bio: "25 ans de métier au grand marché de Bè. Je couds pour les mariages, les dots et les fêtes de fin d'année. Je prends les mesures à domicile à Lomé.",
    portfolio: ['👔', '👗', '🥻', '👘', '👔', '👗'],
    tissus_disponibles: [
      { id: 't1', nom: 'Wax hollandais', couleur: '#E07A1F' },
      { id: 't2', nom: 'Kente Ewe', couleur: '#D4A017' },
      { id: 't3', nom: 'Bazin', couleur: '#F5F0DC' },
      { id: 't4', nom: 'Pagne Woodin', couleur: '#2E5E8C' },
    ],
    avis: [
      { auteur: 'Akossiwa D.', note: 5, commentaire: 'Ma tenue pour la dot était parfaite, merci Tonton Kodjo !', date: 'Il y a 2 jours' },
      { auteur: 'Edem K.', note: 5, commentaire: 'Chemise wax impeccable, très bien coupée pour ma carrure.', date: 'Il y a 1 semaine' },
    ],
  },
  {
    id: 2, service: 'coiffure', nom: 'Salon Belle Afi', responsable: 'Afi Mensah',
    photo: 'public/images/coiffeuse.png', initiale: 'A',
    ville: 'Lomé', quartier: 'Tokoin', pays: 'TG', flag: '🇹🇬', telephone: '+228 91 00 00 02',
    coords: { lat: 6.1500, lng: 1.2150 }, distance_km: 2.4,
    note: 4.8, nb_avis: 356, certified: true,
    specialites: ['Tresses', 'Nattes collées', 'Tissage', 'Soins naturels'],
    morphologies: ['X', 'A', 'H', 'V', 'O'], prix_min: 3000, prix_max: 35000, devise: 'FCFA', delai: '2-5 heures',
    bio: "Salon familial à Tokoin Hôpital. Tresses, box braids, knotless et coiffures de mariée. On vient aussi à domicile le week-end.",
    portfolio: ['💇🏾‍♀️', '👩🏾‍🦱', '💆🏾‍♀️', '👩🏾', '💇🏾‍♀️', '👩🏾‍🦱'],
    tissus_disponibles: [],
    avis: [
      { auteur: 'Yawa A.', note: 5, commentaire: 'Mes knotless ont tenu 6 semaines, top !', date: 'Il y a 3 jours' },
      { auteur: 'Mawuena T.', note: 4, commentaire: 'Très bon travail, un peu d’attente le samedi.', date: 'Il y a 2 semaines' },
    ],
  },
  {
    id: 3, service: 'maquillage', nom: 'Dzifa Make-Up Studio', responsable: 'Dzifa Agbeko',
    photo: 'public/images/prestataires.png', initiale: 'D',
    ville: 'Lomé', quartier: 'Agoè', pays: 'TG', flag: '🇹🇬', telephone: '+228 92 00 00 03',
    coords: { lat: 6.2167, lng: 1.2167 }, distance_km: 7.8,
    note: 4.9, nb_avis: 128, certified: true,
    specialites: ['Mariage', 'Dot', 'Soirée', 'Shooting photo'],
    morphologies: ['X', 'A', 'H', 'V', 'O'], prix_min: 10000, prix_max: 60000, devise: 'FCFA', delai: 'Sur RDV',
    bio: "Maquilleuse professionnelle spécialisée peaux noires et métissées. Déplacement dans tout le Grand Lomé.",
    portfolio: ['💄', '💋', '👰🏾', '✨', '💄', '💋'],
    tissus_disponibles: [],
    avis: [{ auteur: 'Sena L.', note: 5, commentaire: 'Maquillage de mariage sublime et qui a tenu toute la nuit.', date: 'Il y a 5 jours' }],
  },
  {
    id: 4, service: 'couture', nom: 'Maison Ablavi', responsable: 'Ablavi Kpodar',
    photo: 'public/images/hero-femme.png', initiale: 'A',
    ville: 'Lomé', quartier: 'Adidogomé', pays: 'TG', flag: '🇹🇬', telephone: '+228 93 00 00 04',
    coords: { lat: 6.1700, lng: 1.1700 }, distance_km: 5.1,
    note: 4.7, nb_avis: 97, certified: true,
    specialites: ['Robes wax', 'Kaba', 'Ensembles femme', 'Tenues de bureau'],
    morphologies: ['X', 'A', 'O'], prix_min: 10000, prix_max: 75000, devise: 'FCFA', delai: '5-10 jours',
    bio: "Créatrice spécialisée dans les coupes qui mettent en valeur les rondeurs. Chaque modèle est adapté à votre morphologie.",
    portfolio: ['👗', '🥻', '👗', '👘', '👗', '🥻'],
    tissus_disponibles: [
      { id: 't1', nom: 'Wax Vlisco', couleur: '#C2410C' },
      { id: 't5', nom: 'Dentelle', couleur: '#F3E8FF' },
    ],
    avis: [{ auteur: 'Délali F.', note: 5, commentaire: 'Enfin une couturière qui comprend ma silhouette !', date: 'Il y a 1 semaine' }],
  },
  {
    id: 5, service: 'barbier', nom: 'Barber Shop Le Boss', responsable: 'Komi Adjovi',
    photo: 'public/images/homme.png', initiale: 'K',
    ville: 'Lomé', quartier: 'Nyékonakpoè', pays: 'TG', flag: '🇹🇬', telephone: '+228 94 00 00 05',
    coords: { lat: 6.1330, lng: 1.2100 }, distance_km: 3.0,
    note: 4.6, nb_avis: 182, certified: false,
    specialites: ['Dégradé', 'Barbe', 'Coupe enfant'],
    morphologies: ['V', 'H', 'O'], prix_min: 1000, prix_max: 5000, devise: 'FCFA', delai: '30 min',
    bio: "Le spécialiste du dégradé à Nyékonakpoè. Ouvert 7j/7 jusqu'à 21h.",
    portfolio: ['💈', '🧔🏾', '💇🏾‍♂️', '💈', '🧔🏾', '💇🏾‍♂️'],
    tissus_disponibles: [],
    avis: [{ auteur: 'Yao B.', note: 5, commentaire: 'Propre et rapide.', date: 'Hier' }],
  },
  {
    id: 6, service: 'retouche', nom: 'Retouches Express Kpalimé', responsable: 'Essi Dogbe',
    photo: 'public/images/tailleur.png', initiale: 'E',
    ville: 'Kpalimé', quartier: 'Centre', pays: 'TG', flag: '🇹🇬', telephone: '+228 95 00 00 06',
    coords: { lat: 6.9000, lng: 0.6333 }, distance_km: 120,
    note: 4.5, nb_avis: 41, certified: false,
    specialites: ['Ourlets', 'Ajustements', 'Fermetures'],
    morphologies: ['X', 'A', 'H', 'V', 'O'], prix_min: 500, prix_max: 8000, devise: 'FCFA', delai: '24h',
    bio: "Retouches rapides à côté du marché de Kpalimé.",
    portfolio: ['🧵', '👖', '👗', '🧵', '👖', '👗'],
    tissus_disponibles: [],
    avis: [{ auteur: 'Kafui M.', note: 4, commentaire: 'Rapide et pas cher.', date: 'Il y a 1 mois' }],
  },
  {
    id: 7, service: 'couture', nom: 'Couture Tchaoudjo', responsable: 'Issifou Ouro-Agoro',
    photo: 'public/images/tailleur.png', initiale: 'I',
    ville: 'Sokodé', quartier: 'Kparatao', pays: 'TG', flag: '🇹🇬', telephone: '+228 96 00 00 07',
    coords: { lat: 8.9833, lng: 1.1333 }, distance_km: 330,
    note: 4.7, nb_avis: 66, certified: true,
    specialites: ['Grand boubou', 'Bazin brodé', 'Tenues de Tabaski'],
    morphologies: ['H', 'V', 'O'], prix_min: 12000, prix_max: 120000, devise: 'FCFA', delai: '7-14 jours',
    bio: "Brodeur et couturier à Sokodé, spécialiste des grands boubous en bazin.",
    portfolio: ['👘', '👔', '👘', '👔', '👘', '👔'],
    tissus_disponibles: [{ id: 't3', nom: 'Bazin riche', couleur: '#E0F2FE' }],
    avis: [{ auteur: 'Moubarak T.', note: 5, commentaire: 'Broderie magnifique pour la Tabaski.', date: 'Il y a 3 semaines' }],
  },
);
