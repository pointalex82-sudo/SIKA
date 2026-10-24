# FitAdvisor

Plateforme togolaise qui met en relation les clients avec des **artisans de la mode et de la beauté vérifiés** (couture, coiffure, maquillage, barbier).

## Stack
React 19 · Vite · TypeScript · Tailwind v4 · lucide-react

## Lancer le projet
```bash
npm install --legacy-peer-deps
npm run dev   # http://localhost:3000
```

## Fonctionnalités
- **Inscription client** en 3 étapes : le sexe choisi configure la plateforme (artisans, métiers, boutique, visuels)
- **Vérification des prestataires** : identité (recto/verso), selfie, GPS + photo de l'atelier, diplôme, formulaire → dossier envoyé à l'admin, notification « analyse sous 2 à 3 jours »
- **Console admin** : examen des pièces, checklist qualité, validation/refus motivé → notification au prestataire
- **Espace pro** réservé aux prestataires validés : boutique (produits, prix FCFA, stock) + CRM
- **Boutique** : tissus, soins, cosmétiques… contact par chat intégré ou WhatsApp pré-rempli
- Scanner morphologique, carte, réservation, chat

Démo admin : pied de page → « Accès administrateur » → code `admin`.

L'ancienne version vanilla JS est dans `legacy-vanilla/`.
