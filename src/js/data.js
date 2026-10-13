/* ============================================================
   FitAdvisor — Données statiques
   Morphologies, couturiers, tissus, recommandations
   ============================================================ */

// ---- DONNÉES MORPHOLOGIES ----
const MORPHOLOGIES = {
  X: {
    type: 'X',
    name: 'Sablier',
    icon: '⌛',
    desc: 'Épaules et hanches larges, taille bien marquée. La silhouette la plus équilibrée.',
    ratio_description: 'Tour hanches ≈ Tour épaules, Taille < 75% des hanches',
    recommendations: {
      femme: {
        styles: ['Robes portefeuille', 'Jupes évasées', 'Hauts ajustés', 'Ceintures marquées', 'Robes moulantes'],
        eviter: ['Robes droites (cachent la taille)', 'Vêtements trop amples'],
        tissus: ['Wax coupé en robe portefeuille', 'Bogolan ajusté', 'Bazin riche taille marquée'],
        tailles: { XS: 'Taille < 63cm', S: '63-68cm', M: '68-74cm', L: '74-80cm', XL: '80-88cm' },
        conseil: 'Valorisez votre taille ! Les ceintures et les robes portefeuille en wax sont parfaites pour vous.'
      },
      homme: {
        styles: ['Costumes bien coupés', 'Chemises ajustées', 'Pantalons droits', 'Blazers structurés'],
        eviter: ['Vêtements trop larges'],
        tissus: ['Bazin en boubou ajusté', 'Kente en grande tenue'],
        tailles: { S: 'Poitrine < 90cm', M: '90-97cm', L: '97-105cm', XL: '105-115cm' },
        conseil: 'Votre silhouette équilibrée se prête à presque tout. Misez sur des coupes ajustées.'
      }
    }
  },
  A: {
    type: 'A',
    name: 'Poire',
    icon: '🍐',
    desc: 'Épaules étroites, hanches larges. Caractéristique très répandue en Afrique de l\'Ouest.',
    ratio_description: 'Tour hanches > Tour épaules de plus de 5cm',
    recommendations: {
      femme: {
        styles: ['Tops à épaules larges', 'Hauts structurés', 'Robes A-line', 'Jupe droite mi-longue', 'Peplum'],
        eviter: ['Jupes moulantes sur hanches', 'Pantalons skinny colorés'],
        tissus: ['Wax à motifs forts sur le haut', 'Bazin structuré épaules'],
        tailles: { note: 'Prendre taille supérieure pour le bas' },
        conseil: 'Structurez le haut du corps avec des tissus à motifs forts (wax, kente) et restez sobres en bas.'
      },
      homme: {
        styles: ['Chemises aux épaules larges', 'Vestes structurées', 'Boubous larges en haut'],
        eviter: ['Pantalons très larges en bas avec haut serré'],
        tissus: ['Grand boubou wax structuré'],
        tailles: { note: 'Taille basse souvent plus large' },
        conseil: 'Le grand boubou est votre meilleur allié — il équilibre naturellement la silhouette.'
      }
    }
  },
  V: {
    type: 'V',
    name: 'Triangle inversé',
    icon: '🔺',
    desc: 'Épaules larges, hanches étroites. Silhouette sportive et imposante.',
    ratio_description: 'Tour épaules > Tour hanches de plus de 5cm',
    recommendations: {
      femme: {
        styles: ['Robes droites', 'Jupes volumineuses', 'Pantalons palazzo', 'Robes fluides', 'Tulipes'],
        eviter: ['Tops à épaules renforcées', 'Cols bateau'],
        tissus: ['Jupes wax volumineuses', 'Bazin en jupe plissée'],
        tailles: { note: 'Prendre taille supérieure pour le haut' },
        conseil: 'Ajoutez du volume en bas avec des jupes wax plissées pour équilibrer la silhouette.'
      },
      homme: {
        styles: ['Chemises cintrées', 'Costumes épaulettes modérées', 'T-shirts V-neck'],
        eviter: ['Épaules rembourrées excessives'],
        tissus: ['Bazin en grand boubou'],
        tailles: { note: 'Taille haute souvent plus large' },
        conseil: 'Vous avez une silhouette athlétique naturelle. Les coupes ajustées vous avantageront.'
      }
    }
  },
  H: {
    type: 'H',
    name: 'Rectangle',
    icon: '▭',
    desc: 'Épaules, taille et hanches à peu près semblables. Silhouette athlétique et droite.',
    ratio_description: 'Tour épaules ≈ Tour hanches ≈ Tour taille',
    recommendations: {
      femme: {
        styles: ['Robes à ceinture', 'Hauts à fronces', 'Peplum', 'Jupes asymétriques', 'Bustiers structurés'],
        eviter: ['Robes droites sans structure'],
        tissus: ['Wax avec ceinture marquée', 'Bogolan avec motifs créant des courbes'],
        tailles: { note: 'Tailles standard EU/US' },
        conseil: 'Créez des courbes visuelles avec des ceintures larges en bazin et des motifs wax stratégiques.'
      },
      homme: {
        styles: ['Tous les styles conviennent', 'Vêtements droits', 'Boubous'],
        eviter: [],
        tissus: ['Toutes options'],
        tailles: { note: 'Tailles standard' },
        conseil: 'Vous avez la silhouette la plus versatile. Expérimentez avec tous les styles de mode africaine !'
      }
    }
  },
  O: {
    type: 'O',
    name: 'Rond',
    icon: '⭕',
    desc: 'Silhouette plus ronde avec ventre proéminent. La taille n\'est pas marquée.',
    ratio_description: 'Tour taille ≈ Tour hanches, abdomen proéminent',
    recommendations: {
      femme: {
        styles: ['Robes empire', 'Hauts fluides V-neck', 'Robes longues droites', 'Tuniques', 'Kaftan'],
        eviter: ['Vêtements trop serrés à la taille', 'Tissus trop rigides'],
        tissus: ['Grand boubou ample', 'Kaftan wax', 'Bogolan en tunique'],
        tailles: { note: 'Privilégier tailles confort' },
        conseil: 'Le kaftan et les boubous amples en wax sont magnifiques et confortables — vos meilleurs alliés.'
      },
      homme: {
        styles: ['Grand boubou', 'Chemises amples', 'Kaftan', 'Bazin ample'],
        eviter: ['Chemises très ajustées', 'Pantalons slim'],
        tissus: ['Grand boubou bazin', 'Kaftan wax'],
        tailles: { note: 'Coupes confort' },
        conseil: 'Le grand boubou en bazin riche est votre tenue de prestige idéale — élégant et flatteur.'
      }
    }
  }
};

// ---- DONNÉES COUTURIERS ----
const COUTURIERS = [
  {
    id: 1,
    nom: 'Moussa Diallo Tailor',
    avatar: '👨🏿',
    initiale: 'M',
    ville: 'Dakar, Sénégal',
    pays: 'SN',
    flag: '🇸🇳',
    coords: { lat: 14.6937, lng: -17.4441 },
    note: 4.9,
    nb_avis: 312,
    certified: true,
    specialites: ['Wax', 'Bazin', 'Grand boubou', 'Tenues de cérémonie'],
    morphologies: ['X', 'A', 'H'],
    prix_min: 15000,
    prix_max: 150000,
    devise: 'FCFA',
    delai: '5-10 jours',
    bio: 'Couturier certifié depuis 15 ans, spécialisé dans la mode africaine contemporaine. Je combine les techniques traditionnelles sénégalaises avec les tendances actuelles.',
    portfolio: ['👗', '🥻', '👔', '🎽', '👗', '🥻'],
    tissus_disponibles: [
      { id: 't1', nom: 'Wax Vlisco', couleur: '#FF6B35' },
      { id: 't2', nom: 'Bazin riche blanc', couleur: '#F5F5DC' },
      { id: 't3', nom: 'Bogolan Mali', couleur: '#8B4513' },
      { id: 't4', nom: 'Kente multicolor', couleur: '#FFD700' },
    ],
    avis: [
      { auteur: 'Aminata S.', note: 5, commentaire: 'Travail magnifique ! Ma robe wax pour le baptême était parfaite.', date: 'Il y a 3 jours' },
      { auteur: 'Fatoumata K.', note: 5, commentaire: 'Très professionnel, respecte les délais. Je recommande fortement.', date: 'Il y a 1 semaine' },
      { auteur: 'Ibrahim D.', note: 4, commentaire: 'Excellent boubou bazin pour mon mariage. Juste le délai un peu long.', date: 'Il y a 2 semaines' },
    ]
  },
  {
    id: 2,
    nom: 'Adja Créations',
    avatar: '👩🏿',
    initiale: 'A',
    ville: 'Abidjan, Côte d\'Ivoire',
    pays: 'CI',
    flag: '🇨🇮',
    coords: { lat: 5.3600, lng: -4.0083 },
    note: 4.8,
    nb_avis: 189,
    certified: true,
    specialites: ['Mode contemporaine', 'Wax', 'Pagne', 'Robes de mariée africaines'],
    morphologies: ['X', 'V', 'O'],
    prix_min: 12000,
    prix_max: 200000,
    devise: 'FCFA',
    delai: '7-14 jours',
    bio: 'Styliste et couturière passionnée, je crée des tenues uniques qui célèbrent la beauté africaine. Spécialisée dans les robes de cérémonie et la mode quotidienne.',
    portfolio: ['👗', '💃', '🥻', '👗', '💃', '🎽'],
    tissus_disponibles: [
      { id: 't5', nom: 'Wax Hollandais', couleur: '#4169E1' },
      { id: 't6', nom: 'Pagne Baoulé', couleur: '#228B22' },
      { id: 't7', nom: 'Ankara Print', couleur: '#DC143C' },
      { id: 't8', nom: 'Kente soie', couleur: '#DAA520' },
    ],
    avis: [
      { auteur: 'Nadia L.', note: 5, commentaire: 'Ma robe de mariage était un chef-d\'oeuvre ! Toutes mes invitées ont adoré.', date: 'Il y a 5 jours' },
      { auteur: 'Kofi A.', note: 5, commentaire: 'Commande pour toute la famille, résultat impeccable !', date: 'Il y a 2 semaines' },
    ]
  },
  {
    id: 3,
    nom: 'Seydou Mode',
    avatar: '👨🏿',
    initiale: 'S',
    ville: 'Bamako, Mali',
    pays: 'ML',
    flag: '🇲🇱',
    coords: { lat: 12.6392, lng: -8.0029 },
    note: 4.7,
    nb_avis: 97,
    certified: true,
    specialites: ['Bogolan', 'Mode hommes', 'Grand boubou', 'Tenues militaires africaines'],
    morphologies: ['H', 'V', 'A'],
    prix_min: 8000,
    prix_max: 100000,
    devise: 'FCFA',
    delai: '3-7 jours',
    bio: 'Maître couturier malien, héritier d\'une famille d\'artisans. Spécialiste du bogolan traditionnel et de la mode masculine africaine haut de gamme.',
    portfolio: ['👔', '🥋', '👗', '🎽', '👔', '🥷'],
    tissus_disponibles: [
      { id: 't9', nom: 'Bogolan authentique', couleur: '#8B4513' },
      { id: 't10', nom: 'Bazin brode', couleur: '#FFDEAD' },
      { id: 't11', nom: 'Coton local Mali', couleur: '#D2B48C' },
    ],
    avis: [
      { auteur: 'Mamadou C.', note: 5, commentaire: 'Le meilleur bogolan que j\'ai jamais porté. Qualité exceptionnelle.', date: 'Il y a 1 semaine' },
      { auteur: 'Salif T.', note: 4, commentaire: 'Très bonne qualité, sera mon couturier attitré.', date: 'Il y a 3 semaines' },
    ]
  },
  {
    id: 4,
    nom: 'Mariam Couture',
    avatar: '👩🏿',
    initiale: 'M',
    ville: 'Ouagadougou, Burkina',
    pays: 'BF',
    flag: '🇧🇫',
    coords: { lat: 12.3639, lng: -1.5336 },
    note: 4.6,
    nb_avis: 134,
    certified: false,
    specialites: ['Mode féminine', 'Tenues de fête', 'Tissage local', 'Upcycling africain'],
    morphologies: ['A', 'O', 'X'],
    prix_min: 7000,
    prix_max: 80000,
    devise: 'FCFA',
    delai: '5-12 jours',
    bio: 'Couturière engagée dans la valorisation des textiles burkinabè. Je transforme les tissus locaux en pièces contemporaines uniques.',
    portfolio: ['🥻', '👗', '🧣', '🎽', '🥻', '👗'],
    tissus_disponibles: [
      { id: 't12', nom: 'Faso Dan Fani', couleur: '#800020' },
      { id: 't13', nom: 'Coton Burkinabè', couleur: '#C0A882' },
      { id: 't14', nom: 'Wax local', couleur: '#FF8C00' },
    ],
    avis: [
      { auteur: 'Rasmata O.', note: 5, commentaire: 'Très créative ! Ma tenue de fête était unique.', date: 'Il y a 4 jours' },
    ]
  },
  {
    id: 5,
    nom: 'Lamine Fashion Studio',
    avatar: '👨🏿',
    initiale: 'L',
    ville: 'Saint-Louis, Sénégal',
    pays: 'SN',
    flag: '🇸🇳',
    coords: { lat: 16.0179, lng: -16.4897 },
    note: 4.8,
    nb_avis: 76,
    certified: true,
    specialites: ['Haute couture africaine', 'Mariages', 'Sur-mesure hommes', 'Collections prêt-à-porter'],
    morphologies: ['X', 'H', 'V', 'A', 'O'],
    prix_min: 25000,
    prix_max: 500000,
    devise: 'FCFA',
    delai: '10-21 jours',
    bio: 'Studio de haute couture africaine basé à Saint-Louis. Formé à Paris et Dakar, je crée des pièces qui fusionnent élégance européenne et richesse culturelle africaine.',
    portfolio: ['👗', '🤵', '💃', '🎩', '👗', '🤵'],
    tissus_disponibles: [
      { id: 't15', nom: 'Bazin riche importé', couleur: '#FFFFF0' },
      { id: 't16', nom: 'Wax Vlisco premium', couleur: '#FF4500' },
      { id: 't17', nom: 'Soie africaine', couleur: '#DA70D6' },
      { id: 't18', nom: 'Bogolan luxe', couleur: '#704214' },
    ],
    avis: [
      { auteur: 'Sophie M.', note: 5, commentaire: 'Digne d\'un grand couturier parisien mais avec l\'âme africaine !', date: 'Il y a 1 semaine' },
    ]
  },
  {
    id: 6,
    nom: 'Fatou Style',
    avatar: '👩🏿',
    initiale: 'F',
    ville: 'Conakry, Guinée',
    pays: 'GN',
    flag: '🇬🇳',
    coords: { lat: 9.6412, lng: -13.5784 },
    note: 4.5,
    nb_avis: 58,
    certified: false,
    specialites: ['Mode quotidienne', 'Tenues de bébé', 'Retouches', 'Accessoires'],
    morphologies: ['A', 'O'],
    prix_min: 5000,
    prix_max: 60000,
    devise: 'GNF',
    delai: '3-5 jours',
    bio: 'Couturière spécialisée dans la mode quotidienne abordable. Je crois que chaque femme mérite de porter des vêtements qui lui vont parfaitement, quel que soit son budget.',
    portfolio: ['👶', '👗', '🧦', '🎽', '👗', '🧤'],
    tissus_disponibles: [
      { id: 't19', nom: 'Coton local Guinée', couleur: '#228B22' },
      { id: 't20', nom: 'Wax guinéen', couleur: '#FF6347' },
    ],
    avis: [
      { auteur: 'Aissatou B.', note: 5, commentaire: 'Rapide, professionnelle et abordable. Parfaite pour le quotidien.', date: 'Il y a 2 jours' },
    ]
  }
];

// ---- TISSUS AFRICAINS ----
const TISSUS_AFRICAINS = [
  { id: 'wax', nom: 'Wax', origine: 'Afrique de l\'Ouest', description: 'Tissu imprimé coloré, symbole de la mode africaine moderne', couleurs: ['#FF6B35','#4169E1','#DC143C','#228B22'], usage: 'Robes, boubous, tenues de cérémonie' },
  { id: 'bazin', nom: 'Bazin Riche', origine: 'Mali, Sénégal', description: 'Tissu de coton jacquard brillant, tissu de prestige par excellence', couleurs: ['#FFFFF0','#FFDEAD','#87CEEB','#FFD700'], usage: 'Grands boubous, tenues de prestige' },
  { id: 'bogolan', nom: 'Bogolan', origine: 'Mali', description: 'Tissu peint à la boue fermentée, art traditionnel malien authentique', couleurs: ['#8B4513','#D2B48C','#A0522D','#F4A460'], usage: 'Tenues artistiques, mode contemporaine' },
  { id: 'kente', nom: 'Kente', origine: 'Ghana, Côte d\'Ivoire', description: 'Tissu tissé à la main, symbole de royauté et de célébration', couleurs: ['#FFD700','#DC143C','#006400','#000080'], usage: 'Grandes occasions, cérémonie' },
  { id: 'faso', nom: 'Faso Dan Fani', origine: 'Burkina Faso', description: 'Coton tissé à la main au Burkina, rayures caractéristiques', couleurs: ['#800020','#FFFFFF','#006400','#FFD700'], usage: 'Tenues quotidiennes, mode identitaire' },
  { id: 'ankara', nom: 'Ankara Print', origine: 'Nigeria, Afrique de l\'Ouest', description: 'Prints colorés contemporains très tendance dans la mode africaine actuelle', couleurs: ['#FF4500','#9400D3','#FF1493','#00CED1'], usage: 'Mode quotidienne, streetwear africain' },
];

// ---- TAILLES AFRICAINES ----
// Note: Les standards EU/US ne correspondent pas toujours aux morphologies africaines
// Ces tableaux sont ajustés pour l'Afrique de l'Ouest
const TAILLES_GUIDE = {
  femme: {
    XS: { eu: '32-34', tour_poitrine: '76-80', tour_taille: '58-62', tour_hanches: '82-86' },
    S:  { eu: '36-38', tour_poitrine: '80-86', tour_taille: '62-68', tour_hanches: '86-92' },
    M:  { eu: '38-40', tour_poitrine: '86-92', tour_taille: '68-74', tour_hanches: '92-98' },
    L:  { eu: '40-42', tour_poitrine: '92-98', tour_taille: '74-80', tour_hanches: '98-106' },
    XL: { eu: '44-46', tour_poitrine: '98-106', tour_taille: '80-88', tour_hanches: '106-114' },
    XXL:{ eu: '48-50', tour_poitrine: '106-114', tour_taille: '88-96', tour_hanches: '114-122' },
    '3XL':{ eu: '52+', tour_poitrine: '114+', tour_taille: '96+', tour_hanches: '122+' },
  },
  homme: {
    S:  { eu: '44-46', tour_poitrine: '86-92', tour_taille: '72-78', tour_hanches: '88-94' },
    M:  { eu: '48-50', tour_poitrine: '92-100', tour_taille: '78-86', tour_hanches: '94-100' },
    L:  { eu: '52-54', tour_poitrine: '100-108', tour_taille: '86-94', tour_hanches: '100-108' },
    XL: { eu: '56-58', tour_poitrine: '108-116', tour_taille: '94-102', tour_hanches: '108-116' },
    XXL:{ eu: '60+', tour_poitrine: '116+', tour_taille: '102+', tour_hanches: '116+' },
  }
};

// ---- APP STATE ----
const AppState = {
  currentPage: 'home',
  user: JSON.parse(localStorage.getItem('fitadvisor_user')) || null,
  morphologyResult: JSON.parse(localStorage.getItem('fitadvisor_morph')) || null,
  selectedTailor: null,
  selectedFabric: null,
  chatMessages: {},
};

function saveState() {
  if (AppState.user) localStorage.setItem('fitadvisor_user', JSON.stringify(AppState.user));
  if (AppState.morphologyResult) localStorage.setItem('fitadvisor_morph', JSON.stringify(AppState.morphologyResult));
}
