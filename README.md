# OfficineMap

Application web mobile-first conçue pour les stagiaires en pharmacie d’officine au Maroc.  
**Objectif :** retrouver en moins de 3 secondes l’emplacement exact d’un médicament dans l’officine et afficher l’essentiel des conseils à donner au patient au comptoir.

## Fonctionnalités

- **Recherche instantanée et tolérante aux fautes** : recherche par nom commercial, DCI (molécule), classe thérapeutique ou forme galénique, avec tolérance aux fautes de frappe et phonétiques courantes (ex. `ogmantin` → *Augmentin*, `colire` → *Tobrex / Maxidrol*).
- **Filtres rapides par zone** : accès direct en un toucher aux zones de l’officine (*Tous*, *Général A-Z*, *ATB*, *Pommades*, *Sirops*, *Collyres*, *Frigo*).
- **Fiches comptoir & vigilance** : chaque médicament affiche son emplacement exact, ses règles particulières (ordonnance, chaîne du froid…), les points clés à dire au patient et les questions réflexes avant délivrance.
- **Règles de secours (« Où chercher par défaut ? »)** : lorsqu’un médicament n’est pas encore dans la base, un panneau de secours permet de sélectionner sa catégorie pour obtenir immédiatement la zone, la règle de classement et la lettre à vérifier.
- **Plan des zones** : vue récapitulative des emplacements physiques, règles de classement et étagères/tiroirs de l’officine.
- **Ergonomie une main & double thème** : gros boutons tactiles, mode clair haute lisibilité sous néons et mode sombre pour les gardes de nuit.

## Personnaliser les données de votre officine

Toutes les zones et les médicaments de démonstration (6 zones, 15 spécialités courantes au Maroc) sont centralisés dans :

```text
src/data/pharmacyData.ts
```

Modifiez les tableaux `ZONES` et `MEDICATIONS` pour adapter les rayonnages, tiroirs et consignes internes à votre pharmacie.

## Stack technique

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **lucide-react**

## Démarrage rapide

```bash
# Installer les dépendances
npm install

# Lancer le serveur de développement (port 3000)
npm run dev

# Vérifier les types TypeScript
npm run lint

# Construire la version de production
npm run build

# Lancer les tests unitaires du moteur de recherche
npx tsx --test src/utils/fuzzySearch.test.ts
```

## Structure du projet

```text
src/
├── App.tsx                       # État principal, raccourcis clavier (/ et Échap) et mise en page responsive
├── data/
│   └── pharmacyData.ts           # Modèles Zone & Medication + données de démonstration
├── utils/
│   ├── fuzzySearch.ts            # Moteur de recherche tolérant aux fautes et aide alphabétique
│   └── fuzzySearch.test.ts       # Tests unitaires (node:test)
└── components/
    ├── SearchHeader.tsx          # Barre de recherche fixe, bouton d’effacement, Plan des zones et thème
    ├── QuickFilters.tsx          # Filtres horizontaux par zone
    ├── MedicationCard.tsx        # Carte résultat haute visibilité (Zone + Emplacement + DCI)
    ├── MedicationDetail.tsx      # Panneau latéral (desktop) et bottom sheet (mobile) de conseil comptoir
    ├── FallbackRules.tsx         # Bloc « Où chercher par défaut ? »
    └── ZonesModal.tsx            # Vue complète du plan des zones
```
