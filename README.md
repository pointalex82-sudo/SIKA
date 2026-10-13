# FitAdvisor 🌍

**Analyse morphologique intelligente + Marketplace de couturiers d'Afrique de l'Ouest**

> Découvrez votre type morphologique (A/V/H/X/O), recevez des recommandations de styles adaptées aux tissus africains (wax, bazin, bogolan...) et connectez-vous directement avec des couturiers locaux certifiés.

---

## ✨ Fonctionnalités

### 🔍 Analyse Morphologique
- Scan via webcam avec IA (MediaPipe Pose Detection)
- Saisie manuelle des mensurations
- Estimation rapide (taille + poids)
- 5 types de morphologies : A, V, H, X, O
- Recommandations adaptées aux morphologies africaines
- Guide des tailles ajusté (pas seulement EU/US)

### ✂️ Marketplace Couturiers
- Annuaire géolocalisé (Sénégal, Côte d'Ivoire, Mali, Burkina Faso...)
- Filtrage par pays, certification, compatibilité morphologique
- Portfolios de réalisations
- Messagerie intégrée client ↔ couturier
- Sélection de tissus africains (wax, bazin, bogolan, kente, faso dan fani...)
- Commande avec paiement mobile money (Wave, Orange Money, MTN)
- Système de notation et avis

### 🌍 Adapté à l'Afrique de l'Ouest
- Interface en français
- Tissus et styles africains intégrés
- Paiement mobile money
- Morphologies adaptées (pas les seuls standards occidentaux)
- Couturiers locaux de 6+ pays

---

## 🚀 Lancement rapide

```bash
# Ouvrir directement dans le navigateur
open index.html

# Ou avec un serveur local (recommandé pour la webcam)
npx serve .
# puis ouvrir http://localhost:3000
```

> **Note** : Le scan webcam nécessite HTTPS ou localhost pour accéder à la caméra.

---

## 📁 Structure du projet

```
FitAdvisor/
├── index.html              # Page principale
├── src/
│   ├── styles/
│   │   ├── main.css        # Design system (tokens, composants)
│   │   └── pages.css       # Styles des pages
│   └── js/
│       ├── data.js         # Données (couturiers, morphologies, tissus)
│       ├── morphology.js   # Algorithme de calcul morphologique + SVG
│       ├── scanner.js      # Scanner webcam + formulaire manuel
│       ├── marketplace.js  # Marketplace des couturiers
│       ├── pages.js        # Navigation SPA
│       ├── auth.js         # Authentification
│       └── app.js          # Init + utilitaires
└── backend/                # (Futur) API Node.js
```

---

## 🛣️ Roadmap

### V1 (Actuelle) — MVP Web
- [x] Analyse morphologique (3 méthodes)
- [x] Marketplace couturiers
- [x] Messagerie simulée
- [x] Commande avec mobile money
- [x] Profil utilisateur

### V2 — Backend & Temps réel
- [ ] API Node.js + Firebase
- [ ] Messagerie temps réel (WebSocket)
- [ ] Paiement mobile money (Wave API, Orange API)
- [ ] Géolocalisation GPS réelle
- [ ] Upload portfolio couturiers

### V3 — Mobile & IA avancée
- [ ] App React Native
- [ ] Vrai scan MediaPipe
- [ ] Recommandations IA personnalisées
- [ ] Catalogue tissu avec AR (voir le tissu sur soi)

---

## 🌈 Design

Palette inspirée de l'Afrique de l'Ouest :
- **Terre brûlée** `#C8531A` — Primaire
- **Or sahélien** `#E8B86D` — Accent
- **Indigo wax** `#2D3A8C` — Secondaire
- Typographie : Outfit + Playfair Display

---

*Fait avec ❤️ pour l'Afrique de l'Ouest*
