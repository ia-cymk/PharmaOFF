import { COLLYRES_INVENTORY_MEDICATIONS } from './collyresInventoryData';
import { PLACARD_2_DROITE_INVENTORY_MEDICATIONS } from './placard2DroiteInventoryData';

export type TypeMeuble = 'Rayonnage' | 'Tiroirs' | 'Frigo' | 'Bacs';

export interface Zone {
  id: string;
  nom: string;
  nomCourt: string;
  couleur: string;
  couleurTexte: string;
  ordre: number;
  nombreEtageres: number;
  typeMeuble: TypeMeuble;
  regleClassement: string;
  estAlphabetique: boolean;
  descriptionPhysique: string;
  etageres: string[];
  exemplesFormes: string;
  astuceStagiaire: string;
  photoDataUrl?: string;
}

export type MomentPrise = 'À jeun' | 'Pendant repas' | 'Indifférent';
export type StatutGrossesse = 'Autorisé' | 'Prudence' | 'Contre-indiqué';
export type StatutOrdonnance =
  | 'Ordonnance obligatoire'
  | 'Ordonnance / Tableau A'
  | 'Conseil / Libre';

export type ShelfSection = 'gauche' | 'milieu' | 'droite';

export interface Medication {
  id: string;
  nomCommercial: string;
  dci: string;
  dosage: string;
  formeGalenique: string;
  classeTherapeutique: string;
  zoneId: string;
  emplacementExact: string;
  aliases?: string[];
  furniture3dId?: string;
  compartmentType?: 'unit' | 'shelf' | 'drawer';
  compartmentIndex?: number;
  colonne?: number;
  sectionEtagere?: ShelfSection;
  regleParticuliere?: string;
  momentPrise: MomentPrise;
  frigo: boolean;
  grossesse: StatutGrossesse;
  ordonnance: StatutOrdonnance;
  posologie: string;
  dureeEtRegles: string;
  effetsIndesirables: string;
  phraseComptoir: {
    fr: string;
    darija: string;
  };
  conseilComptoir: string[];
  questionsPatient: string[];
  alerteVigilance?: string;
  photoDataUrl?: string;
}

export const ZONES: Zone[] = [
  {
    id: 'general-az',
    nom: 'Général A-Z',
    nomCourt: 'Général A-Z',
    couleur: '#047857',
    couleurTexte: '#FFFFFF',
    ordre: 1,
    nombreEtageres: 5,
    typeMeuble: 'Rayonnage',
    regleClassement: 'Alphabétique A-Z par nom commercial',
    estAlphabetique: true,
    descriptionPhysique:
      'Mur principal derrière le comptoir, colonnes centrales (A à Z de gauche à droite)',
    etageres: [
      'Colonne 1 : Lettres A à E',
      'Colonne 2 : Lettres F à L',
      'Colonne 3 : Lettres M à R',
      'Colonne 4 : Lettres S à Z',
      'Tiroirs Comptoir 1–4 (Module vert) : Forte rotation (Doliprane, Spasfon, Smecta, Fervex)',
    ],
    exemplesFormes: 'Comprimés, gélules, sachets, sprays inhalés',
    astuceStagiaire:
      'Pour les très fortes rotations (Doliprane, Spasfon, Smecta, Fervex), vérifiez les 4 tiroirs empilés du module vert du comptoir avant les placards.',
  },
  {
    id: 'atb-az',
    nom: 'ATB A-Z',
    nomCourt: 'ATB',
    couleur: '#1D4ED8',
    couleurTexte: '#FFFFFF',
    ordre: 2,
    nombreEtageres: 4,
    typeMeuble: 'Rayonnage',
    regleClassement: 'Alphabétique A-Z dédié aux antibiotiques oraux',
    estAlphabetique: true,
    descriptionPhysique:
      'Mur gauche, juste à côté du poste d’ordonnances (séparé du rayon général)',
    etageres: [
      'Étagère 1 : Lettres A à C (Augmentin, Amoxil, Curam, Cefixime...)',
      'Étagère 2 : Lettres D à M (Flagyl, Josacine, Klacid...)',
      'Étagère 3 : Lettres N à Z (Oflocet, Rovamycine, Zithromax...)',
      'Tiroir ATB bas : Poudres pour suspension buvable pédiatrique',
    ],
    exemplesFormes: 'Comprimés, gélules, sachets et suspensions ATB',
    astuceStagiaire:
      'Tous les antibiotiques par voie orale sont isolés ici, même si leur forme est un sachet ou une suspension pédiatrique.',
  },
  {
    id: 'pommades',
    nom: 'Pommades & Topiques',
    nomCourt: 'Pommades',
    couleur: '#B45309',
    couleurTexte: '#FFFFFF',
    ordre: 3,
    nombreEtageres: 4,
    typeMeuble: 'Tiroirs',
    regleClassement: 'Par forme galénique puis alphabétique A-Z',
    estAlphabetique: true,
    descriptionPhysique: 'Bloc Arrière-Droite & Placard 2-Droite (Face Droite) — Pommades, ORL, Gynéco, Injectables',
    etageres: [
      'Tiroir 1 : Crèmes et pommades antibiotiques / antifongiques (A-Z)',
      'Tiroir 2 : Dermocorticoïdes, gels buccaux et cicatrisants (A-Z)',
      'Tiroir 3 : Gels anti-inflammatoires et décontracturants (A-Z)',
      'Tiroir 4 : Ovules, suppositoires et crèmes vaginales',
    ],
    exemplesFormes: 'Crèmes, pommades, gels topiques et buccaux',
    astuceStagiaire:
      'Attention à la différence entre Crème (lésion suintante) et Pommade (lésion sèche) — les deux boîtes sont souvent côte à côte.',
  },
  {
    id: 'sirops',
    nom: 'Sirops & Buvables',
    nomCourt: 'Sirops',
    couleur: '#7E22CE',
    couleurTexte: '#FFFFFF',
    ordre: 4,
    nombreEtageres: 4,
    typeMeuble: 'Rayonnage',
    regleClassement: 'Par indication (Toux, Gorge, Digestif/Enfant) puis A-Z',
    estAlphabetique: true,
    descriptionPhysique: 'Rayon Sirops, Gouttes, Sachets, Suppositoires & Solutions buvables',
    etageres: [
      'Étagère 1 : Maux de gorge & anti-inflammatoires ORL (Maxilase...)',
      'Étagère 2 : Toux grasse / mucolytiques (Rhinathiol, Fluimucil...)',
      'Étagère 3 : Toux sèche & antihistaminiques sirops (Toplexil...)',
      'Étagère 4 : Pédiatrie fièvre & digestif (Gaviscon, Duphalac...)',
    ],
    exemplesFormes: 'Sirops, solutions buvables, suspensions (hors ATB)',
    astuceStagiaire:
      'Vérifiez toujours si le patient demande la version Adulte ou Enfant/Nourrisson, ainsi que la mention « Sans sucre » pour les diabétiques.',
  },
  {
    id: 'collyres',
    nom: 'Collyres & Ophtalmo',
    nomCourt: 'Collyres & Ophtalmo',
    couleur: '#06B6D4',
    couleurTexte: '#FFFFFF',
    ordre: 5,
    nombreEtageres: 7,
    typeMeuble: 'Rayonnage',
    regleClassement:
      'Alphabétique A–Z · 7 étagères de haut en bas (1 à 6 verre fin + 7 plateau bas pommades) × 4 colonnes (gauche → droite)',
    estAlphabetique: true,
    descriptionPhysique:
      'Bloc Arrière-Gauche (Face Arrière) — 6 étagères vitrées (1 à 6) + plateau bas blanc (7) pour pommades ophtalmiques',
    etageres: [
      'Étagère 1 (Haut) : Lettres A à C (Artelac, Angio Drop, Allergo-COMOD, Aqualarm, Biolarm, Blefarette, Cationorm)',
      'Étagère 2 : Lettres C à G (Cross, Elvia, Frakidex, Ganfort, Gylan)',
      'Étagère 3 : Lettres H à L (Hyfresh, Hye, gamme Hylo, Ia, Icin, Ibrimo, Icomb, Kera Drop, Lumigan)',
      'Étagère 4 : Lettres A/M à O (Acrylarm Plus, Maxidrol, Mydriaticum, Naabak, Navitae, Ocularm, Osmo Drop, Ocuserum, Opatanol, Optipred, ODM 5, Optive Fusion, Ophtapad, Otad)',
      'Étagère 5 : Lettres P à T (Sérum Physiologique, PhyLarm, Physiodose, Polyfresh, Pure, Sophtal, Systane, Théalose)',
      'Étagère 6 : Lettres T à Z (Tobrex, Travatan, Visof, Vigamox, Vismed, Xibrom, Xailin HA, Zola, Xolamol, Zynot, Zalerg)',
      'Étagère 7 (Plateau bas) : Pommades & gels ophtalmiques en tubes (Bléphagel, Pommades A–F, Epigel, Vita-POS, Xailin Night, Virgan)',
    ],
    exemplesFormes: 'Collyres flacons & unidoses, gels et pommades ophtalmiques, lingettes oculaires',
    astuceStagiaire:
      'Notez toujours la date d’ouverture sur le flacon (conservation 15 à 28 j selon spécialité, 6 mois pour les flacons COMOD, unidoses à jeter immédiatement) et espacez de 15 minutes entre deux collyres.',
  },
  {
    id: 'frigo',
    nom: 'Chaîne du Froid (Frigo)',
    nomCourt: 'Frigo',
    couleur: '#0284C7',
    couleurTexte: '#FFFFFF',
    ordre: 6,
    nombreEtageres: 4,
    typeMeuble: 'Frigo',
    regleClassement: 'Par famille thérapeutique (Insulines, Vaccins, Collyres froids)',
    estAlphabetique: false,
    descriptionPhysique:
      'Réfrigérateur vitré médical (2–8 °C) dans le couloir gauche, derrière Placard 1-Gauche (juste derrière l’Armoire Tableaux)',
    etageres: [
      'Clayette 1 : Insulines stylos et cartouches (Lantus, NovoRapid...)',
      'Clayette 2 : Vaccins et sérums (Vaxigrip Tetra, Tétanos...)',
      'Clayette 3 : Collyres et hormones au frais (Xalatan, Ovitrelle...)',
      'Clayette 4 : Probiotiques réfrigérés et suppositoires sensibles',
    ],
    exemplesFormes: 'Stylos injectables, vaccins, flacons thermolabiles',
    astuceStagiaire:
      'Remettez toujours une pochette isotherme au patient si le trajet dépasse 20 minutes, surtout en été au Maroc.',
  },
  {
    id: 'parapharmacie',
    nom: 'Parapharmacie',
    nomCourt: 'Parapharma',
    couleur: '#BE185D',
    couleurTexte: '#FFFFFF',
    ordre: 7,
    nombreEtageres: 7,
    typeMeuble: 'Rayonnage',
    regleClassement: '6 niveaux (Plateau bas + 5 étagères verre) par gamme + réserve tiroirs bas verts',
    estAlphabetique: false,
    descriptionPhysique:
      'Grand linéaire blanc à gauche de l’espace comptoir (Niveau 1 plateau bas + 5 étagères en verre + tiroirs bas vert pomme)',
    etageres: [
      'Niveau 1 (Plateau bas) : Protection solaire & peaux sensibles (La Roche-Posay, Avène...)',
      'Étagère 2 : Nettoyants visage & démaquillants',
      'Étagère 3 : Hydratation visage & sérums dermatologiques',
      'Étagère 4 : Eaux micellaires & lotions apaisantes (Bioderma...)',
      'Étagère 5 : Soins capillaires & cicatrisation',
      'Étagère 6 : Bébé, hygiène nasale & formats familiaux',
      'Tiroirs 1–5 (bas verts) : Réserves, unidoses sérum physio et formats promotionnels',
    ],
    exemplesFormes: 'Crèmes solaires, eaux micellaires, sérums, hygiène bébé',
    astuceStagiaire:
      'Espace accessible directement à gauche du comptoir sans traverser le passage central arrière.',
  },
  {
    id: 'tableaux',
    nom: 'Armoire Tableaux',
    nomCourt: 'Tableaux',
    couleur: '#DC2626',
    couleurTexte: '#FFFFFF',
    ordre: 8,
    nombreEtageres: 5,
    typeMeuble: 'Rayonnage',
    regleClassement:
      'Alphabétique A-Z sous clé — Ordonnance sécurisée & inscription au registre obligatoire',
    estAlphabetique: true,
    descriptionPhysique:
      'Armoire réglementée rouge/bordeaux à gauche derrière Placard 1-Gauche (1er meuble du couloir Tableaux & Frigo)',
    etageres: [
      'Étagère 1 : Anxiolytiques & benzodiazépines (Lexomil, Xanax, Témesta...)',
      'Étagère 2 : Antiépileptiques & psychotropes réglementés (Rivotril, Gardenal...)',
      'Étagère 3 : Antalgiques opioïdes palier II/III (Tramadol, Codéine...)',
      'Étagère 4 : Hypnotiques & somnifères réglementés (Stilnox, Imovane...)',
      'Étagère 5 : Réserve Tableaux & spécialités sous contrôle renforcé',
    ],
    exemplesFormes: 'Benzodiazépines, antalgiques opioïdes, psychotropes (Tableaux)',
    astuceStagiaire:
      'Vérifiez toujours la validité de l’ordonnance sécurisée, inscrivez la délivrance au registre / ordonnancier et alertez sur le risque de somnolence.',
  },
];

export const MEDICATIONS: Medication[] = [
  {
    id: 'doliprane-1000',
    nomCommercial: 'Doliprane',
    dci: 'Paracétamol',
    dosage: '1000 mg',
    formeGalenique: 'Comprimé',
    classeTherapeutique: 'Antalgique / Antipyrétique',
    zoneId: 'general-az',
    emplacementExact: 'Tiroir Comptoir 1 · Module vert · Lettre D',
    furniture3dId: 'comptoir',
    compartmentType: 'unit',
    compartmentIndex: 1,
    regleParticuliere:
      'Max 4 g / jour — Ne pas associer avec d’autres produits contenant du paracétamol',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte > 50 kg : 1 cp (1000 mg) toutes les 6 h (max 3 à 4 cp/j). Enfant : utiliser les formes pédiatriques adaptées au poids (60 mg/kg/j).',
    dureeEtRegles: '3 jours max pour la fièvre, 5 jours max pour la douleur sans avis médical. Espacer les prises d’au moins 4 à 6 heures.',
    effetsIndesirables: 'Très bien toléré aux doses usuelles ; rares réactions allergiques cutanées ; toxicité hépatique sévère en cas de surdosage.',
    phraseComptoir: {
      fr: '« Prenez 1 comprimé toutes les 6 heures si besoin, sans dépasser 4 par jour et sans ajouter de sachet contre le rhume contenant du paracétamol. »',
      darija: '« Khoud 7ebba w7da kolla 6 swaye3 melli ykoun l-wje3 aw sskhana, bla ma tfout 4 f n-nhar w bla ma t-khellto m3a dwa akhor fih l-paracétamol. »',
    },
    conseilComptoir: [
      '1 comprimé de 1000 mg toutes les 6 heures si douleur ou fièvre (maximum 3 à 4 g par 24 h chez l’adulte > 50 kg).',
      'À avaler avec un grand verre d’eau, indifféremment pendant ou hors des repas.',
      'Consulter un médecin si la fièvre dépasse 3 jours ou la douleur plus de 5 jours.',
    ],
    questionsPatient: [
      'Poids du patient (> 50 kg pour le dosage 1000 mg) ?',
      'Prend-il déjà un médicament contre le rhume contenant du paracétamol (ex: Fervex) ?',
    ],
    alerteVigilance:
      'Risque hépatique grave en cas de surdosage ou de cumul caché de paracétamol.',
  },
  {
    id: 'panadol-1000',
    nomCommercial: 'Panadol Extra / Advance',
    dci: 'Paracétamol',
    dosage: '500 mg / 1000 mg',
    formeGalenique: 'Comprimé pelliculé',
    classeTherapeutique: 'Antalgique / Antipyrétique',
    zoneId: 'general-az',
    emplacementExact: 'Placard 1-Droite · Étagère 2 · Lettre P',
    furniture3dId: 'placard-1-droite',
    compartmentType: 'shelf',
    compartmentIndex: 2,
    regleParticuliere:
      'Vérifier la boîte : Panadol Advance (paracétamol seul) vs Extra (+ caféine)',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte > 50 kg : 500 à 1000 mg toutes les 6 h (max 4 g/j de paracétamol). Éviter Panadol Extra le soir si caféiné.',
    dureeEtRegles: 'Traitement court (3 à 5 jours). Ne jamais cumuler avec Doliprane ou Fervex.',
    effetsIndesirables: 'Insomnie ou nervosité possible avec la version Extra (caféine) ; toxicité hépatique si surdosage.',
    phraseComptoir: {
      fr: '« C’est le même principe actif que le Doliprane : gardez un intervalle de 6 heures entre deux prises et ne les mélangez pas. »',
      darija: '« Hada nefss l-madda dyal Doliprane : khalli 6 swaye3 bin l-7ebbat w ma takhodhomch b-jouj f weqt wa7ed. »',
    },
    conseilComptoir: [
      'Même DCI que le Doliprane (paracétamol) : ne jamais associer les deux spécialités.',
      'Avaler avec un verre d’eau, pendant ou en dehors des repas.',
      'Pour la femme enceinte ou hypertendue, privilégier le paracétamol seul sans caféine.',
    ],
    questionsPatient: [
      'Souhaite-t-il du paracétamol simple ou avec caféine (attention HTA / grossesse / soir) ?',
      'Prend-il déjà un autre antalgique à la maison ?',
    ],
  },
  {
    id: 'augmentin-1g',
    nomCommercial: 'Augmentin',
    dci: 'Amoxicilline + Acide clavulanique',
    dosage: '1 g / 125 mg',
    formeGalenique: 'Comprimé / Sachet',
    classeTherapeutique: 'Antibiotique — Pénicilline',
    zoneId: 'atb-az',
    emplacementExact: 'Placard 1-Gauche · Col. 1 · Ét. 1 · Lettre A',
    furniture3dId: 'placard-1-gauche',
    compartmentType: 'shelf',
    compartmentIndex: 1,
    colonne: 1,
    regleParticuliere: 'Ordonnance obligatoire — Finir toute la boîte',
    momentPrise: 'Pendant repas',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: 'Adulte : 1 g / 125 mg 2 à 3 fois par jour selon l’ordonnance. Enfant (suspension) : dose-poids 80 mg/kg/j en 3 prises.',
    dureeEtRegles: 'Finir toute la durée prescrite (souvent 7 j) même si la fièvre tombe. Si suspension pédiatrique reconstituée : conserver au frigo 7 jours max et bien agiter.',
    effetsIndesirables: 'Troubles digestifs fréquents (diarrhée, nausées, ballonnements), mycose vaginale ou buccale.',
    phraseComptoir: {
      fr: '« Prenez-le au tout début du repas pour protéger votre estomac, et terminez toute la durée prescrite même si vous vous sentez guéri. »',
      darija: '« Khoudou f l-bdya dyal l-makla bach ma yderrekch f l-me3da, w kmmel l-bakiya kamla wakha t7ess b rassek briti. »',
    },
    conseilComptoir: [
      'Prendre impérativement au DÉBUT du repas pour améliorer la tolérance digestive et limiter les diarrhées.',
      'Respecter toute la durée prescrite sur l’ordonnance (souvent 7 jours), même si les symptômes disparaissent au 3e jour.',
      'Proposer un probiotique (ex: Ultra-Levure) à distance de 2 h en cas de fragilité intestinale.',
    ],
    questionsPatient: [
      'Allergie connue aux pénicillines ou aux bêta-lactamines ?',
      'Durée de traitement indiquée sur l’ordonnance bien vérifiée ?',
    ],
    alerteVigilance:
      'Arrêter et consulter immédiatement en cas d’éruption cutanée, urticaire ou gonflement du visage.',
  },
  {
    id: 'curam-1g',
    nomCommercial: 'Curam',
    dci: 'Amoxicilline + Acide clavulanique',
    dosage: '1 g / 125 mg',
    formeGalenique: 'Comprimé pelliculé',
    classeTherapeutique: 'Antibiotique — Pénicilline',
    zoneId: 'atb-az',
    emplacementExact: 'Placard 1-Gauche · Col. 2 · Ét. 2 · Lettre C',
    furniture3dId: 'placard-1-gauche',
    compartmentType: 'shelf',
    compartmentIndex: 2,
    colonne: 2,
    regleParticuliere: 'Ordonnance obligatoire — Même molécule qu’Augmentin',
    momentPrise: 'Pendant repas',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: 'Adulte : 1 comprimé matin et soir (ou 3 fois/j selon infection et prescription médicale).',
    dureeEtRegles: 'Finir impérativement tout le traitement prescrit. Prendre au début des repas pour limiter les crampes et diarrhées.',
    effetsIndesirables: 'Diarrhée, nausées, candidoses (muguet, mycose) ; allergie cutanée possible.',
    phraseComptoir: {
      fr: '« Prenez chaque comprimé au début du repas avec de l’eau, et allez jusqu’au bout de la boîte selon l’ordonnance. »',
      darija: '« Khoud l-7ebba m3a l-lweel dyal l-makla b l-ma, w kmmel d-dwa kamel 7tta yssali. »',
    },
    conseilComptoir: [
      'Prendre au début du repas (même recommandation que pour Augmentin).',
      'Respecter l’espacement régulier des prises (toutes les 8 h ou 12 h selon la prescription).',
      'Ne jamais interrompre prématurément pour éviter les rechutes et l’antibiorésistance.',
    ],
    questionsPatient: [
      'Antécédent d’allergie aux pénicillines (Augmentin, Amoxil) ?',
      'Le patient prend-il un anticoagulant (surveiller l’INR) ?',
    ],
    alerteVigilance:
      'Arrêter immédiatement et contacter le médecin si démangeaisons généralisées, plaques rouges ou œdème.',
  },
  {
    id: 'flagyl-500',
    nomCommercial: 'Flagyl',
    dci: 'Métronidazole',
    dosage: '500 mg',
    formeGalenique: 'Comprimé pelliculé',
    classeTherapeutique: 'Antibiotique / Antiparasitaire (Imidazolé)',
    zoneId: 'atb-az',
    emplacementExact: 'Placard 1-Gauche · Col. 3 · Ét. 3 · Lettre F',
    furniture3dId: 'placard-1-gauche',
    compartmentType: 'shelf',
    compartmentIndex: 3,
    colonne: 3,
    regleParticuliere: 'Ordonnance obligatoire — Alcool strictement interdit',
    momentPrise: 'Pendant repas',
    frigo: false,
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: 'Adulte : 500 mg 2 à 3 fois par jour selon l’indication (dentaire, digestive ou gynécologique).',
    dureeEtRegles: 'Respecter la durée prescrite (5 à 10 j). Zéro alcool pendant le traitement et 48 h après la dernière prise.',
    effetsIndesirables: 'Goût métallique fréquent en bouche, nausées, coloration brun-rouge sans gravité des urines.',
    phraseComptoir: {
      fr: '« Prenez-le pendant le repas : un petit goût métallique ou des urines plus foncées sont normaux, mais ne consommez aucun alcool. »',
      darija: '« Khoudou f west l-makla : ila 7essiti b madaq m3edni f l-femm aw l-boul t-beddel lounou rah 3adi, w b3ed 3la l-kohol b merra. »',
    },
    conseilComptoir: [
      'À prendre au cours des repas pour limiter le goût métallique en bouche et les nausées.',
      'Aucune boisson alcoolisée pendant tout le traitement et jusqu’à 48 h après la dernière prise (effet antabuse).',
      'Peut colorer légèrement les urines en brun-rougeâtre : c’est sans danger.',
    ],
    questionsPatient: [
      'Grossesse ou allaitement en cours ?',
      'Traitement prescrit pour une infection dentaire, digestive ou gynécologique ?',
    ],
    alerteVigilance:
      'Effet antabuse sévère (bouffées de chaleur, vomissements, tachycardie) en cas d’association avec l’alcool.',
  },
  {
    id: 'zithromax-250',
    nomCommercial: 'Zithromax',
    dci: 'Azithromycine',
    dosage: '250 mg',
    formeGalenique: 'Gélule',
    classeTherapeutique: 'Antibiotique — Macrolide',
    zoneId: 'atb-az',
    emplacementExact: 'Placard 1-Gauche · Col. 4 · Ét. 5 · Lettre Z',
    furniture3dId: 'placard-1-gauche',
    compartmentType: 'shelf',
    compartmentIndex: 5,
    colonne: 4,
    regleParticuliere: 'Ordonnance obligatoire — Cure courte (3 jours en général)',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: 'Adulte : généralement 500 mg (2 gélules de 250 mg) en une seule prise par jour pendant 3 jours.',
    dureeEtRegles: 'Cure courte de 3 jours (ne pas s’inquiéter du faible nombre de comprimés : effet prolongé 7 jours). Espacer de 2 h avec les antiacides.',
    effetsIndesirables: 'Crampes abdominales modérées, selles molles, nausées.',
    phraseComptoir: {
      fr: '« Une seule prise par jour pendant 3 jours suffit : le médicament continue d’agir plusieurs jours après la dernière gélule. »',
      darija: '« Marra w7da f n-nhar l-moddat 3 iyam kaffya : d-dwa kaybqa kheddam f l-jissm 7tta men be3d ma tssali l-bakiya. »',
    },
    conseilComptoir: [
      'Une seule prise par jour à heure fixe (souvent 2 gélules = 500 mg/j pendant 3 jours selon l’ordonnance).',
      'Rassurer le patient : la molécule continue d’agir plusieurs jours dans l’organisme après la fin des 3 jours.',
      'Espacer de 2 heures avec les pansements gastriques (ex: Maalox, Gaviscon).',
    ],
    questionsPatient: [
      'Le patient prend-il un traitement pour le cœur ou des antiacides ?',
      'Allergie connue aux macrolides ?',
    ],
  },
  {
    id: 'fucidine-creme',
    nomCommercial: 'Fucidine',
    dci: 'Acide fusidique',
    dosage: '2 %',
    formeGalenique: 'Crème / Pommade',
    classeTherapeutique: 'Antibiotique local dermatologique',
    zoneId: 'pommades',
    emplacementExact: 'Bloc Arrière-Droite · Tiroir 1 · Lettre F',
    furniture3dId: 'arriere-droite',
    compartmentType: 'drawer',
    compartmentIndex: 1,
    regleParticuliere: 'Ordonnance obligatoire — Usage externe uniquement',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Ordonnance obligatoire',
    posologie: 'Adulte & Enfant : appliquer en couche fine 1 à 2 fois par jour après nettoyage de la peau.',
    dureeEtRegles: 'Limiter l’application à 7 jours maximum pour éviter les résistances. Se laver les mains après application.',
    effetsIndesirables: 'Légère sensation de picotement ou sécheresse locale transitoire.',
    phraseComptoir: {
      fr: '« Nettoyez la zone, appliquez une fine couche 2 fois par jour pendant une semaine maximum, puis lavez-vous bien les mains. »',
      darija: '« Ghsel l-blassa mzyan, dhen tabaqa rqiqa jouj marrat f n-nhar l-moddat simana w ghsel yeddik. »',
    },
    conseilComptoir: [
      'Nettoyer et sécher doucement la lésion avant d’appliquer en couche fine 1 à 2 fois par jour.',
      'Limiter la durée du traitement (généralement 7 jours) pour éviter les résistances bactériennes.',
      'Bien se laver les mains avant et après application ; éviter le contour des yeux.',
    ],
    questionsPatient: [
      'Lésion suintante (privilégier Crème) ou peau sèche/croûteuse (privilégier Pommade) ?',
      'La lésion est-elle étendue ou accompagnée de fièvre ?',
    ],
  },
  {
    id: 'voltarene-emulgel',
    nomCommercial: 'Voltarène Emulgel',
    dci: 'Diclofénac',
    dosage: '1 %',
    formeGalenique: 'Gel topique',
    classeTherapeutique: 'Anti-inflammatoire local (AINS)',
    zoneId: 'pommades',
    emplacementExact: 'Bloc Arrière-Droite · Étagère 2 · Lettre V',
    furniture3dId: 'arriere-droite',
    compartmentType: 'shelf',
    compartmentIndex: 2,
    regleParticuliere: 'Photosensibilisant — Pas d’exposition au soleil sur la zone traitée',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Contre-indiqué',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte & Ado (> 15 ans) : 1 application en massage doux 3 fois par jour sur la zone douloureuse.',
    dureeEtRegles: '4 à 7 jours max sans avis médical. Ne jamais couvrir par un pansement hermétique ni exposer au soleil.',
    effetsIndesirables: 'Rougeur, démangeaison locale, réaction de photosensibilité au soleil.',
    phraseComptoir: {
      fr: '« Massez doucement 3 fois par jour sur peau intacte et couvrez la zone pour ne pas l’exposer au soleil. »',
      darija: '« Dhen w dlek b chwiya 3 marrat f n-nhar 3la jeld sa7i7, w ma t-3erredch l-blassa l-chems. »',
    },
    conseilComptoir: [
      'Masser doucement jusqu’à pénétration complète 3 fois par jour sur peau saine et intacte.',
      'Ne pas appliquer sur une plaie ouverte, ni sous un pansement occlusif hermétique.',
      'Protéger la zone traitée du soleil pendant le traitement et les 2 semaines suivantes.',
    ],
    questionsPatient: [
      'Grossesse en cours (formellement contre-indiqué à partir du 6e mois, éviter par prudence) ?',
      'Allergie à l’aspirine ou aux AINS ?',
    ],
    alerteVigilance:
      'Contre-indiqué à partir du début du 6e mois de grossesse, même par voie locale.',
  },
  {
    id: 'pansoral-gel',
    nomCommercial: 'Pansoral Gel',
    dci: 'Salicylate de choline + Chlorure de cétalkonium',
    dosage: '8,7 % / 0,01 %',
    formeGalenique: 'Gel buccal (Tube 15 g)',
    classeTherapeutique: 'Antalgique & Antiseptique buccal (Aphtes)',
    zoneId: 'pommades',
    emplacementExact: 'Bloc Arrière-Droite · Tiroir 2 · Lettre P',
    furniture3dId: 'arriere-droite',
    compartmentType: 'drawer',
    compartmentIndex: 2,
    regleParticuliere: 'Ne pas utiliser avant 16 ans (dérivé salicylé) — Version Adulte vs Premières dents',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte (> 16 ans) : appliquer la valeur d’un petit pois sur l’aphte en massant doucement, 3 à 4 fois par jour.',
    dureeEtRegles: 'Appliquer plutôt après les repas ou avant le coucher. Ne pas rincer immédiatement.',
    effetsIndesirables: 'Picotement très bref à l’application (présence d’alcool dans l’excipient).',
    phraseComptoir: {
      fr: '« Mettez une noisette de gel directement sur l’aphte avec un doigt propre, 3 à 4 fois par jour après les repas. »',
      darija: '« Dir chwiya dyal l-gel fouq t-tayab b seb3ek nqi, 3 7tta l 4 marrat f n-nhar men be3d l-makla. »',
    },
    conseilComptoir: [
      'Appliquer avec un doigt propre directement sur la muqueuse douloureuse 3 à 4 fois/jour.',
      'Éviter les aliments trop acides (citron, tomate), épicés ou durs pendant quelques jours.',
      'Consulter si l’aphte persiste plus de 10–14 jours ou s’accompagne de fièvre.',
    ],
    questionsPatient: [
      'Âge du patient (Pansoral Adulte réservé aux > 16 ans) ?',
      'Allergie à l’aspirine (salicylés) ?',
    ],
  },
  ...COLLYRES_INVENTORY_MEDICATIONS,
  ...PLACARD_2_DROITE_INVENTORY_MEDICATIONS,
  {
    id: 'smecta-3g',
    nomCommercial: 'Smecta',
    dci: 'Diosmectite',
    dosage: '3 g',
    formeGalenique: 'Poudre pour suspension buvable (Sachet)',
    classeTherapeutique: 'Antidiarrhéique / Pansement digestif',
    zoneId: 'general-az',
    emplacementExact: 'Tiroir Comptoir 3 · Module vert · Lettre S',
    furniture3dId: 'comptoir',
    compartmentType: 'unit',
    compartmentIndex: 3,
    regleParticuliere: 'À espacer de 2 heures de tout autre médicament',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Contre-indiqué',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte : 3 sachets par jour (jusqu’à 6/j en tout début de diarrhée aiguë). Déconseillé < 2 ans.',
    dureeEtRegles: 'Diluer dans un demi-verre d’eau juste avant la prise. Espacer de 2 h de tout autre traitement.',
    effetsIndesirables: 'Constipation légère si utilisé trop longtemps.',
    phraseComptoir: {
      fr: '« Diluez 1 sachet dans un demi-verre d’eau, 3 fois par jour, toujours à 2 heures d’écart de vos autres médicaments. »',
      darija: '« Khellet sachiya f ness kass dyal l-ma 3 marrat f n-nhar, w dima khalli jouj swaye3 binou w bin d-dwa lakhor. »',
    },
    conseilComptoir: [
      'Diluer le sachet dans un demi-verre d’eau juste avant la prise (3 sachets/jour chez l’adulte en diarrhée aiguë).',
      'Toujours espacer d’au moins 2 heures des autres médicaments pour ne pas bloquer leur absorption.',
      'Associer impérativement à une bonne hydratation (eau, bouillons, SRO chez l’enfant).',
    ],
    questionsPatient: [
      'S’agit-il d’un enfant de moins de 2 ans ou d’une femme enceinte (contre-indiqué) ?',
      'Y a-t-il du sang dans les selles ou une forte fièvre ?',
    ],
    alerteVigilance:
      'Ne pas utiliser chez l’enfant de moins de 2 ans ni pendant la grossesse/allaitement (traces naturelles de plomb dans l’argile).',
  },
  {
    id: 'ultra-levure-200',
    nomCommercial: 'Ultra-Levure',
    dci: 'Saccharomyces boulardii',
    dosage: '200 mg',
    formeGalenique: 'Gélule',
    classeTherapeutique: 'Probiotique antidiarrhéique',
    zoneId: 'general-az',
    emplacementExact: 'Placard 2-Droite · Étagère 4 · Lettre U',
    furniture3dId: 'placard-2-droite',
    compartmentType: 'shelf',
    compartmentIndex: 4,
    regleParticuliere: 'Ne jamais mélanger avec un liquide très chaud (> 50°C) ou glacé',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte & Enfant > 6 ans : 1 gélule de 200 mg par jour (ou 100 mg matin et soir).',
    dureeEtRegles: 'Avaler avec un verre d’eau à température ambiante. Compatible avec les antibiotiques (c’est une levure, pas une bactérie).',
    effetsIndesirables: 'Très rares ballonnements passagers.',
    phraseComptoir: {
      fr: '« Prenez 1 gélule par jour avec de l’eau tiède ou fraîche, jamais dans une boisson chaude qui tuerait les levures. »',
      darija: '« Khoud 7ebba w7da f n-nhar b l-ma 3adi, ma t-akhodhach m3a ch-chay aw l-qehwa s-skhouna. »',
    },
    conseilComptoir: [
      'Idéal en prévention des diarrhées sous antibiotiques (ex: Augmentin) et en complément d’une réhydratation.',
      'Ne pas ouvrir ni verser dans un aliment ou boisson brûlante (> 50°C).',
      'Contre-indiqué chez les patients porteurs de cathéter veineux central ou fortement immunodéprimés.',
    ],
    questionsPatient: [
      'Le patient prend-il actuellement un antibiotique ?',
      'Immunodépression sévère ou hospitalisation récente avec voie veineuse centrale ?',
    ],
  },
  {
    id: 'fervex-adulte',
    nomCommercial: 'Fervex État Grippal',
    dci: 'Paracétamol + Phéniramine + Vitamine C',
    dosage: '500 mg / 25 mg / 200 mg',
    formeGalenique: 'Sachet sans sucre / classique',
    classeTherapeutique: 'Antirhume / État grippal',
    zoneId: 'general-az',
    emplacementExact: 'Tiroir Comptoir 4 · Module vert · Lettre F',
    furniture3dId: 'comptoir',
    compartmentType: 'unit',
    compartmentIndex: 4,
    regleParticuliere: 'Contient du paracétamol (500 mg) + antihistaminique sédatif',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Contre-indiqué',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte (> 15 ans) : 1 sachet dilué dans de l’eau chaude ou froide, 2 à 3 fois par jour (max 3 sachets/j, espacés de 4 h min).',
    dureeEtRegles: 'Traitement max 5 jours. Attention somnolence (phéniramine) et pas d’alcool. Ne pas ajouter de Doliprane.',
    effetsIndesirables: 'Somnolence, bouche sèche, risque de rétention urinaire chez l’homme avec hypertrophie prostatique.',
    phraseComptoir: {
      fr: '« 1 sachet le matin et au coucher dans de l’eau tiède : il contient déjà du paracétamol, donc n’ajoutez pas de Doliprane. »',
      darija: '« Sachiya f l-ma dafi f s-sba7 w f l-lil : rah fih d-dwa dyal s-skhana, ma t-zidch m3ah Doliprane. »',
    },
    conseilComptoir: [
      'Associer à un lavage nasal au sérum physiologique ou spray d’eau de mer pour dégager le nez.',
      'Vérifier la version Sans Sucre si le patient est diabétique.',
      'Prévenir du risque de somnolence si conduite automobile.',
    ],
    questionsPatient: [
      'Prend-il déjà du Doliprane ou Panadol ?',
      'Glaucome à angle fermé ou troubles urinaires (prostate) ?',
    ],
    alerteVigilance:
      'Risque de surdosage en paracétamol si cumulé avec Doliprane/Panadol.',
  },
  {
    id: 'zyrtec-10',
    nomCommercial: 'Zyrtec',
    dci: 'Cétirizine',
    dosage: '10 mg',
    formeGalenique: 'Comprimé pelliculé sécable',
    classeTherapeutique: 'Antihistaminique H1 (Allergie)',
    zoneId: 'general-az',
    emplacementExact: 'Placard 2-Droite · Étagère 6 · Lettre Z',
    furniture3dId: 'placard-2-droite',
    compartmentType: 'shelf',
    compartmentIndex: 6,
    regleParticuliere: 'Prise plutôt le soir en cas de légère somnolence',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte & Enfant > 12 ans : 1 comprimé de 10 mg une fois par jour. Enfant 6–12 ans : 1/2 comprimé matin et soir.',
    dureeEtRegles: '1 seule prise par jour, de préférence le soir. Adapter la posologie en cas d’insuffisance rénale.',
    effetsIndesirables: 'Somnolence légère chez certains patients, sécheresse buccale, fatigue.',
    phraseComptoir: {
      fr: '« Prenez 1 comprimé par jour, plutôt le soir pour éviter toute fatigue dans la journée. »',
      darija: '« Khoud 7ebba w7da f n-nhar, men l-a7ssen f l-lil bach ma t-7essch b n-n3ass f n-nhar. »',
    },
    conseilComptoir: [
      'Efficace rapidement (en 1 heure) sur les éternuements, écoulement nasal clair, yeux qui piquent et urticaire.',
      'Éviter l’alcool qui augmente la somnolence.',
      'Consulter en urgence si gonflement des lèvres, de la langue ou gêne pour respirer.',
    ],
    questionsPatient: [
      'Symptômes limités au nez/yeux/peau ou gêne respiratoire associée ?',
      'Insuffisance rénale connue ?',
    ],
  },
  {
    id: 'ventoline-spray',
    nomCommercial: 'Ventoline',
    dci: 'Salbutamol',
    dosage: '100 µg / dose',
    formeGalenique: 'Suspension pour inhalation (Spray)',
    classeTherapeutique: 'Bronchodilatateur bêta-2 mimétique (Crise d’asthme)',
    zoneId: 'general-az',
    emplacementExact: 'Placard 2-Gauche · Étagère 3 · Lettre V',
    furniture3dId: 'placard-2-gauche',
    compartmentType: 'shelf',
    compartmentIndex: 3,
    regleParticuliere: 'Traitement de CRISE — Agiter avant emploi',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Ordonnance obligatoire',
    posologie: 'Adulte & Enfant : 1 à 2 bouffées dès les premiers signes de gêne respiratoire (avec chambre d’inhalation chez l’enfant).',
    dureeEtRegles: 'Bien agiter avant emploi, inspirer lentement et bloquer 10 secondes. Agit en 3 à 5 min.',
    effetsIndesirables: 'Tremblements légers des mains, palpitations passagères juste après l’inhalation.',
    phraseComptoir: {
      fr: '« Agitez le spray, videz vos poumons, déclenchez en inspirant lentement à fond puis bloquez 10 secondes. »',
      darija: '« Harrek r-rachacha, khwi s-sder men l-hawa, wrek w n-ta kat-jbed n-nefss b chwiya w 7bess 10 t-tawani. »',
    },
    conseilComptoir: [
      'Bien agiter l’inhalateur, expirer à fond, déclencher la bouffée en inspirant lentement et profondément, puis retenir sa respiration 10 secondes.',
      '1 à 2 bouffées dès les premiers signes de gêne respiratoire ; agit en moins de 5 minutes.',
      'Chez l’enfant, utiliser systématiquement avec une chambre d’inhalation.',
    ],
    questionsPatient: [
      'Le patient maîtrise-t-il la technique d’inhalation ?',
      'Utilise-t-il son spray plus de 2 fois par semaine (signe d’asthme mal contrôlé → revoir le médecin) ?',
    ],
    alerteVigilance:
      'Si la crise ne cède pas après les bouffées ou s’aggrave, orienter d’urgence vers les secours médicaux.',
  },
  {
    id: 'spasfon-lyoc',
    nomCommercial: 'Spasfon Lyoc',
    dci: 'Phloroglucinol',
    dosage: '80 mg',
    formeGalenique: 'Comprimé orodispersible (Lyoc)',
    classeTherapeutique: 'Antispasmodique digestif, urinaire & gynécologique',
    zoneId: 'general-az',
    emplacementExact: 'Tiroir Comptoir 2 · Module vert · Lettre S',
    furniture3dId: 'comptoir',
    compartmentType: 'unit',
    compartmentIndex: 2,
    regleParticuliere: 'Laisser fondre sous la langue ou dissoudre dans l’eau',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte : 2 comprimés au moment de la crise douloureuse, à renouveler si besoin (max 6 cp/24 h). Enfant > 2 ans : 1 Lyoc 2×/j dissous dans de l’eau.',
    dureeEtRegles: 'Action rapide en 15–20 min. Respecter 2 heures entre deux prises. Ne pas manipuler avec les mains mouillées (fragile).',
    effetsIndesirables: 'Très bien toléré ; exceptionnelles réactions allergiques cutanées.',
    phraseComptoir: {
      fr: '« Laissez fondre 2 comprimés sous la langue dès que le spasme commence, sans dépasser 6 par jour. »',
      darija: '« Khalli jouj 7ebbat y-doubou te7t l-lssan melli ybda l-wje3, w ma tfoutch 6 f n-nhar. »',
    },
    conseilComptoir: [
      'Adulte : 2 comprimés à laisser fondre sous la langue au moment de la crise douloureuse (ou dissous dans un verre d’eau).',
      'À renouveler en cas de spasmes importants en respectant un intervalle de 2 h (max 6 comprimés/jour).',
      'Action rapide sur les crampes abdominales, règles douloureuses ou coliques.',
    ],
    questionsPatient: [
      'La douleur s’accompagne-t-elle de fièvre, vomissements répétés ou retard de règles ?',
    ],
  },
  {
    id: 'tobrex-collyre',
    nomCommercial: 'Tobrex',
    dci: 'Tobramycine',
    dosage: '0,3 %',
    formeGalenique: 'Collyre en flacon (5 ml)',
    classeTherapeutique: 'Antibiotique ophtalmique (Aminoside)',
    zoneId: 'collyres',
    emplacementExact: 'Bloc Arrière-Gauche · Étagère 3 · Lettre T',
    furniture3dId: 'arriere-gauche',
    compartmentType: 'shelf',
    compartmentIndex: 3,
    regleParticuliere: 'Ordonnance obligatoire — Jeter 15 jours après ouverture',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance obligatoire',
    posologie: 'Adulte & Enfant > 1 an : 1 goutte dans l’œil malade 2 fois/j (jusqu’à 4–6×/j les 2 premiers jours si conjonctivite sévère).',
    dureeEtRegles: 'Durée usuelle 5 à 7 jours. Noter la date d’ouverture sur la boîte et jeter après 15 jours. Retirer les lentilles.',
    effetsIndesirables: 'Picotement ou flou visuel léger pendant 1 à 2 minutes après l’instillation.',
    phraseComptoir: {
      fr: '« Lavez l’œil au sérum physiologique avant la goutte, sans toucher l’œil avec le bout du flacon, et jetez-le après 15 jours. »',
      darija: '« Ghsel l-3in b s-sérum qbel ma t-qetter, bla ma t-qiss l-3in b r-rass dyal l-qer3a, w lou7ha moura 15 youm. »',
    },
    conseilComptoir: [
      'Laver l’œil au sérum physiologique avant, puis instiller 1 goutte dans le cul-de-sac conjonctival sans toucher l’œil avec l’embout.',
      'Noter la date d’ouverture sur la boîte : le flacon ne se conserve que 15 jours après ouverture.',
      'Ne pas porter de lentilles de contact pendant toute la durée de l’infection oculaire.',
    ],
    questionsPatient: [
      'Le patient utilise-t-il un autre collyre (espacer de 15 minutes entre deux collyres) ?',
      'Y a-t-il une baisse brutale de la vision ou une douleur oculaire intense ?',
    ],
  },
  {
    id: 'maxidrol-collyre',
    nomCommercial: 'Maxidrol',
    dci: 'Dexaméthasone + Néomycine + Polymyxine B',
    dosage: '0,1 % / 3500 UI / 6000 UI',
    formeGalenique: 'Collyre en suspension',
    classeTherapeutique: 'Corticoïde + Antibiotique ophtalmique',
    zoneId: 'collyres',
    emplacementExact: 'Bloc Arrière-Gauche · Niveau 1 (Plateau bas) · Lettre M',
    furniture3dId: 'arriere-gauche',
    compartmentType: 'shelf',
    compartmentIndex: 1,
    regleParticuliere: 'Ordonnance stricte — Agiter le flacon avant chaque instillation',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: 'Adulte : 1 goutte 3 à 6 fois par jour selon l’ordonnance de l’ophtalmologue.',
    dureeEtRegles: 'Bien agiter le flacon avant chaque goutte. Jeter 15 jours après ouverture. Ne jamais réutiliser plus tard sans avis médical.',
    effetsIndesirables: 'Picotements passagers ; risque d’élévation de la tension oculaire si traitement prolongé.',
    phraseComptoir: {
      fr: '« Secouez bien le flacon avant chaque goutte, respectez la durée de l’ordonnance et jetez le reste après 15 jours. »',
      darija: '« Harrek l-qer3a mzyan qbel kolla teqtira, tebbe3 l-modda dyal t-tbib w lou7ha moura 15 youm. »',
    },
    conseilComptoir: [
      'Bien agiter le flacon avant chaque utilisation car il s’agit d’une suspension.',
      'Ne jamais réutiliser le flacon en automédication pour un futur « œil rouge » sans avis ophtalmologique.',
      'Respecter strictement la durée prescrite et jeter le flacon 15 jours après ouverture.',
    ],
    questionsPatient: [
      'Présence d’une ordonnance récente d’un médecin ou ophtalmologue ?',
      'Antécédent d’herpès oculaire ou de glaucome ?',
    ],
    alerteVigilance:
      'Jamais en délivrance libre : les corticoïdes oculaires aggravent gravement l’herpès cornéen et le glaucome.',
  },
  {
    id: 'lantus-solostar',
    nomCommercial: 'Lantus SoloStar',
    dci: 'Insuline glargine',
    dosage: '100 UI / ml',
    formeGalenique: 'Stylo prérempli injectable (3 ml)',
    classeTherapeutique: 'Antidiabétique — Insuline basale lente',
    zoneId: 'frigo',
    emplacementExact: 'Frigo (2–8 °C) · Clayette 1 · Insulines',
    furniture3dId: 'frigo',
    compartmentType: 'shelf',
    compartmentIndex: 1,
    regleParticuliere: 'Au frigo (2°C – 8°C) avant ouverture — Ne jamais congeler',
    momentPrise: 'Indifférent',
    frigo: true,
    grossesse: 'Autorisé',
    ordonnance: 'Ordonnance obligatoire',
    posologie: 'Selon schéma glycémique du patient : 1 injection sous-cutanée par jour, toujours à la même heure.',
    dureeEtRegles: 'Stylo neuf au frigo (2–8°C). Stylo entamé : se garde à température ambiante (< 25°C) pendant 28 jours max (ne pas remettre au frigo si douloureux).',
    effetsIndesirables: 'Hypoglycémie (sueurs, tremblements, faim brutale), lipodystrophie si même point piqué en boucle.',
    phraseComptoir: {
      fr: '« Gardez les stylos neufs au frigo (jamais au congélateur), et celui en cours dehors jusqu’à 4 semaines en piquant toujours à la même heure. »',
      darija: '« Khalli s-stiloyat jdad f t-tellaja (l-ta7t machi l-congelateur), w lli meftou7 bqqa berra 7tta l 4 simanat w dreg f nefss l-weqt. »',
    },
    conseilComptoir: [
      'Conserver les stylos non entamés au réfrigérateur (bac à légumes, loin du freezer).',
      'Une fois entamé, le stylo en cours d’utilisation se garde à température ambiante (< 25°C) jusqu’à 4 semaines maximum.',
      'Injecter une fois par jour à la même heure en variant les sites d’injection (ventre, cuisse) pour éviter les lipodystrophies.',
    ],
    questionsPatient: [
      'Le patient a-t-il besoin d’aiguilles pour stylo (4 mm ou 5 mm) et d’une pochette isotherme pour le transport ?',
      'Connaît-il les signes d’hypoglycémie et le réflexe resucrage ?',
    ],
    alerteVigilance:
      'Vérifier que la solution est parfaitement limpide et incolore avant injection. Ne jamais congeler.',
  },
  {
    id: 'vaxigrip-tetra',
    nomCommercial: 'Vaxigrip Tetra',
    dci: 'Vaccin grippal quadrivalent inactivé',
    dosage: '0,5 ml',
    formeGalenique: 'Seringue préremplie injectable',
    classeTherapeutique: 'Vaccin antigrippal',
    zoneId: 'frigo',
    emplacementExact: 'Frigo (2–8 °C) · Clayette 2 · Vaccins',
    furniture3dId: 'frigo',
    compartmentType: 'shelf',
    compartmentIndex: 2,
    regleParticuliere: 'Au frigo (2°C – 8°C) — Transport sous pochette isotherme',
    momentPrise: 'Indifférent',
    frigo: true,
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte & Enfant ≥ 6 mois : 1 injection de 0,5 ml en intramusculaire ou sous-cutané profond (1 dose annuelle).',
    dureeEtRegles: 'Transporter en pochette isotherme et remettre au frigo (2–8°C). Sortir 15 min avant l’injection pour éviter la douleur du froid.',
    effetsIndesirables: 'Petite rougeur ou douleur au point d’injection, légère fébricule ou courbatures 24–48 h.',
    phraseComptoir: {
      fr: '« Mettez-le dans la porte ou le bas du frigo en rentrant, et sortez-le 15 minutes avant la piqûre pour qu’elle soit moins sensible. »',
      darija: '« Reddou l t-tellaja ghir t-wessel l-dar, w kherjou 15 dqiqa qbel l-ibra bach ma t-7re9ch. »',
    },
    conseilComptoir: [
      'Remettre au réfrigérateur dès l’arrivée à la maison (entre 2°C et 8°C, jamais au congélateur).',
      'Sortir la seringue 15 à 20 minutes avant l’injection pour qu’elle revienne à température ambiante (injection moins douloureuse).',
      'Prévenir d’une possible petite rougeur au point d’injection ou légère fatigue pendant 24 à 48 h.',
    ],
    questionsPatient: [
      'Temps de trajet jusqu’au domicile ou cabinet médical (fournir pochette isotherme) ?',
      'Allergie sévère connue aux protéines d’œuf ou épisode de fièvre aiguë aujourd’hui ?',
    ],
  },
  {
    id: 'anthelios-uvmune-400',
    nomCommercial: 'Anthelios UVMune 400',
    dci: 'Filtres solaires SPF 50+ (Mexoryl 400)',
    dosage: '50 ml',
    formeGalenique: 'Fluide invisible SPF 50+',
    classeTherapeutique: 'Photoprotection dermocosmétique',
    zoneId: 'parapharmacie',
    emplacementExact: 'Linéaire Parapharmacie · Niveau 1 (Plateau bas) · Solaires',
    furniture3dId: 'parapharmacie',
    compartmentType: 'shelf',
    compartmentIndex: 1,
    regleParticuliere: 'Renouveler toutes les 2 heures en cas d’exposition solaire',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Appliquer généreusement sur le visage et le cou 15 à 20 minutes avant l’exposition au soleil.',
    dureeEtRegles: 'Renouveler l’application toutes les 2 heures et après chaque baignade ou transpiration.',
    effetsIndesirables: 'Très haute tolérance peaux sensibles ; éviter le contact direct avec les yeux.',
    phraseComptoir: {
      fr: '« Agitez bien avant application, mettez une dose généreuse chaque matin et renouvelez toutes les 2 heures au soleil. »',
      darija: '« Harrek l-qer3a qbel ma t-dhen, dir kammiya kafya kolla sba7 w 3awedha kolla jouj swaye3 f ch-chems. »',
    },
    conseilComptoir: [
      'Agiter le flacon avant chaque utilisation pour une texture fluide homogène sans traces blanches.',
      'Indispensable en accompagnement des traitements photosensibilisants (AINS, rétinoïdes, cyclines).',
    ],
    questionsPatient: [
      'Type de peau (grasse, sèche, acnéique) pour orienter vers Fluide Invisible ou Oil Control ?',
    ],
  },
  {
    id: 'bioderma-crealine-h2o',
    nomCommercial: 'Créaline H2O Bioderma',
    dci: 'Eau micellaire démaquillante peaux sensibles',
    dosage: '250 ml / 500 ml',
    formeGalenique: 'Solution micellaire',
    classeTherapeutique: 'Hygiène visage peaux sensibles',
    zoneId: 'parapharmacie',
    emplacementExact: 'Linéaire Parapharmacie · Étagère 4 · Visage',
    furniture3dId: 'parapharmacie',
    compartmentType: 'shelf',
    compartmentIndex: 4,
    regleParticuliere: 'Sans rinçage — Haute tolérance oculaire et cutanée',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Matin et soir : imbiber un coton et nettoyer délicatement le visage et les yeux sans frotter.',
    dureeEtRegles: 'Utilisation quotidienne sans rinçage nécessaire. Sécher en tamponnant doucement.',
    effetsIndesirables: 'Excellente tolérance dermatologique, sans parfum.',
    phraseComptoir: {
      fr: '« Nettoyez matin et soir avec un coton imbibé sans frotter ; inutile de rincer. »',
      darija: '« Nqqi wejhek f s-sba7 w f l-lil b qten fih l-ma micellaire b chwiya bla ma t-ghssel men be3d. »',
    },
    conseilComptoir: [
      'Convient aux peaux réactives et sujettes aux rougeurs grâce au bouchon rose sans parfum.',
    ],
    questionsPatient: [
      'Peau sensible/rougeurs (Créaline rose) ou peau mixte à grasse (Sébium vert) ?',
    ],
  },
  {
    id: 'serum-physio-gilbert',
    nomCommercial: 'Sérum Physiologique',
    dci: 'Chlorure de sodium 0,9 %',
    dosage: 'Unidoses 5 ml (Boîte de 40)',
    formeGalenique: 'Solution isotonique stérile',
    classeTherapeutique: 'Hygiène nasale & oculaire',
    zoneId: 'parapharmacie',
    emplacementExact: 'Linéaire Parapharmacie · Tiroir 1 · Unidoses',
    furniture3dId: 'parapharmacie',
    compartmentType: 'drawer',
    compartmentIndex: 1,
    regleParticuliere: 'Usage unique — Jeter l’unidose immédiatement après ouverture',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 6 lavages par jour selon besoin (nez bouché du nourrisson, lavage oculaire avant collyre).',
    dureeEtRegles: 'Ne jamais utiliser la même unidose pour le nez et pour les yeux. Ne jamais injecter.',
    effetsIndesirables: 'Aucun effet indésirable connu aux conditions usuelles.',
    phraseComptoir: {
      fr: '« Utilisez une unidose neuve pour chaque lavage et jetez-la tout de suite après ouverture. »',
      darija: '« Ste3mel pipeta jdida l kolla ghsil w lou7ha f l-7in moura ma t-7ellha. »',
    },
    conseilComptoir: [
      'Toujours conseiller en accompagnement des collyres ou lors d’un rhume chez le bébé.',
    ],
    questionsPatient: [
      'Pour un nourrisson (rappeler le couchage sur le côté pour le lavage nasal) ?',
    ],
  },
  {
    id: 'lexomil-6',
    nomCommercial: 'Lexomil',
    dci: 'Bromazépam',
    dosage: '6 mg',
    formeGalenique: 'Comprimé quadrisécable (Baguette)',
    classeTherapeutique: 'Anxiolytique — Benzodiazépine (Tableau)',
    zoneId: 'tableaux',
    emplacementExact: 'Armoire Tableaux · Étagère 1 · Lettre L',
    furniture3dId: 'tableaux',
    compartmentType: 'shelf',
    compartmentIndex: 1,
    regleParticuliere:
      'Ordonnance sécurisée & inscription au registre obligatoires — Somnolence / dépendance',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Contre-indiqué',
    ordonnance: 'Ordonnance / Tableau A',
    posologie:
      'Adulte : généralement 1/4 à 1/2 baguette (1,5 à 3 mg) 2 à 3 fois/jour selon l’ordonnance ; dose réduite de moitié chez le sujet âgé.',
    dureeEtRegles:
      'Durée la plus courte possible (max 8 à 12 semaines, décroissance incluse). Ne jamais arrêter brutalement. Zéro alcool.',
    effetsIndesirables:
      'Somnolence diurne, baisse de vigilance, troubles de la mémoire, faiblesse musculaire (risque de chute chez le sujet âgé), dépendance.',
    phraseComptoir: {
      fr: '« Respectez exactement la fraction de baguette prescrite, évitez de conduire après la prise et ne l’arrêtez jamais d’un coup sans avis médical. »',
      darija: '« Tebbe3 b d-debt l-qisma dyal l-7ebba lli kteb t-tbib, ma t-sougch morah w ma t-qet3ouch f merra bla ma t-chawer t-tbib. »',
    },
    conseilComptoir: [
      'Vérifier la conformité de l’ordonnance (date, identité, posologie en toutes lettres) et enregistrer la délivrance au registre réglementaire.',
      'Expliquer comment casser proprement la baguette quadrisécable (1/4 = 1,5 mg) et privilégier la prise principale le soir.',
      'Interdire l’alcool et alerter sur la somnolence (conduite automobile, machines, risque de chute).',
    ],
    questionsPatient: [
      'Le patient conduit-il ou prend-il un autre sédatif / antalgique opioïde (risque de surdosage) ?',
      'S’agit-il d’une première prescription ou d’un renouvellement conforme à la durée réglementaire ?',
    ],
    alerteVigilance:
      'Ordonnance sécurisée + inscription au registre obligatoires. Risque élevé de somnolence, dépendance et dépression respiratoire si associé à l’alcool ou aux opioïdes.',
  },
  {
    id: 'rivotril-2',
    nomCommercial: 'Rivotril',
    dci: 'Clonazépam',
    dosage: '2 mg',
    formeGalenique: 'Comprimé quadrisécable',
    classeTherapeutique: 'Antiépileptique — Benzodiazépine réglementée (Tableau)',
    zoneId: 'tableaux',
    emplacementExact: 'Armoire Tableaux · Étagère 2 · Lettre R',
    furniture3dId: 'tableaux',
    compartmentType: 'shelf',
    compartmentIndex: 2,
    regleParticuliere:
      'Ordonnance sécurisée & registre stricts — Ne jamais interrompre brutalement',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Contre-indiqué',
    ordonnance: 'Ordonnance / Tableau A',
    posologie:
      'Strictement selon schéma progressif du neurologue ou prescripteur (souvent 1/4 à 1 comprimé/jour en prises fractionnées).',
    dureeEtRegles:
      'Délivrance strictement encadrée avec contrôle d’ordonnance et registre. Tout arrêt doit être très progressif pour éviter des crises convulsives ou un sevrage.',
    effetsIndesirables:
      'Somnolence marquée, vertiges, ataxie (troubles de l’équilibre), ralentissement psychomoteur, dépendance.',
    phraseComptoir: {
      fr: '« Prenez exactement la dose prescrite chaque jour sans jamais arrêter brusquement, et évitez la conduite en raison de la somnolence. »',
      darija: '« Khoud nefss l-qiyass lli kteb t-tbib kolla nhar bla ma t-qet3ou f merra, w b3ed 3la s-sogan hit kay-jib n-n3ass. »',
    },
    conseilComptoir: [
      'Contrôler rigoureusement l’ordonnance réglementaire (prescripteur, date, durée) et reporter la délivrance sur le registre.',
      'Rappeler l’observance quotidienne stricte : un oubli prolongé ou un arrêt brutal expose à un rebond convulsif ou un syndrome de sevrage.',
      'Vigilance conduite, chutes nocturnes et contre-indication absolue avec l’alcool.',
    ],
    questionsPatient: [
      'L’ordonnance réglementaire est-elle originale, datée et non expirée ?',
      'Le patient associe-t-il d’autres traitements sédatifs ou antalgiques centraux ?',
    ],
    alerteVigilance:
      'Zone réglementée (Tableaux) : ordonnance sécurisée + inscription registre indispensables. Forte vigilance somnolence, chutes et risque d’abus/dépendance.',
  },
  {
    id: 'tramadol-50',
    nomCommercial: 'Tramadol',
    dci: 'Chlorhydrate de tramadol',
    dosage: '50 mg',
    formeGalenique: 'Gélule',
    classeTherapeutique: 'Antalgique opioïde palier II (Tableau)',
    zoneId: 'tableaux',
    emplacementExact: 'Armoire Tableaux · Étagère 3 · Lettre T',
    furniture3dId: 'tableaux',
    compartmentType: 'shelf',
    compartmentIndex: 3,
    regleParticuliere:
      'Ordonnance obligatoire & registre — Max 400 mg/j · Vigilance somnolence & dépendance',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Contre-indiqué',
    ordonnance: 'Ordonnance / Tableau A',
    posologie:
      'Adulte & Ado (> 12 ans) : 50 à 100 mg (1 à 2 gélules) toutes les 4 à 6 heures selon la douleur, sans jamais dépasser 400 mg/24 h.',
    dureeEtRegles:
      'Utiliser la dose efficace la plus faible sur la durée la plus courte. Avaler avec un verre d’eau sans écraser ; éviter alcool et benzodiazépines.',
    effetsIndesirables:
      'Nausées, vertiges, somnolence, constipation, sueurs ; risque convulsif et syndrome sérotoninergique en cas d’interactions.',
    phraseComptoir: {
      fr: '« Prenez 1 gélule toutes les 6 heures si la douleur reste forte, sans dépasser la dose prescrite, et évitez de conduire à cause des vertiges et de la somnolence. »',
      darija: '« Khoud 7ebba w7da kolla 6 swaye3 ila bqa l-wje3 qwi, bla ma tfout l-qiyass dyal t-tbib, w ma t-sougch hit kay-dir d-doukha w n-n3ass. »',
    },
    conseilComptoir: [
      'Vérifier l’ordonnance, consigner la délivrance au registre et ne jamais délivrer sans prescription médicale.',
      'Prévenir des vertiges, nausées (prise possible pendant un repas) et de la somnolence incompatibles avec la conduite.',
      'Ne pas cumuler avec d’autres produits contenant déjà du tramadol (ex: associations paracétamol + tramadol) ni avec des benzodiazépines sans avis médical.',
    ],
    questionsPatient: [
      'Le patient prend-il un antidépresseur, un antiépileptique ou une benzodiazépine (risque d’interaction) ?',
      'A-t-il déjà une association paracétamol + tramadol à la maison ?',
    ],
    alerteVigilance:
      'Ordonnance sécurisée / registre obligatoires. Vigilance somnolence, vertiges, risque de dépendance et de dépression respiratoire (ne pas associer alcool / benzodiazépines).',
  },
];

export const ZONES_BY_ID: Record<string, Zone> = ZONES.reduce<Record<string, Zone>>((acc, zone) => {
  acc[zone.id] = zone;
  return acc;
}, {});

export const MEDICATIONS_BY_ID: Record<string, Medication> = MEDICATIONS.reduce<
  Record<string, Medication>
>((acc, med) => {
  acc[med.id] = med;
  return acc;
}, {});
