export interface Zone {
  id: string;
  nom: string;
  nomCourt: string;
  couleur: string;
  couleurTexte: string;
  regleClassement: string;
  estAlphabetique: boolean;
  descriptionPhysique: string;
  etageres: string[];
  exemplesFormes: string;
  astuceStagiaire: string;
}

export interface Medication {
  id: string;
  nomCommercial: string;
  dci: string;
  dosage: string;
  formeGalenique: string;
  classeTherapeutique: string;
  zoneId: string;
  emplacementExact: string;
  regleParticuliere?: string;
  conseilComptoir: string[];
  questionsPatient: string[];
  alerteVigilance?: string;
}

export const ZONES: Zone[] = [
  {
    id: 'general-az',
    nom: 'Général A-Z',
    nomCourt: 'Général A-Z',
    couleur: '#047857',
    couleurTexte: '#FFFFFF',
    regleClassement: 'Alphabétique A-Z par nom commercial',
    estAlphabetique: true,
    descriptionPhysique: 'Mur principal derrière le comptoir, colonnes centrales (A à Z de gauche à droite)',
    etageres: [
      'Colonne 1 : Lettres A à E (Étagères 1 à 4)',
      'Colonne 2 : Lettres F à L (Étagères 1 à 4)',
      'Colonne 3 : Lettres M à R (Étagères 1 à 4)',
      'Colonne 4 : Lettres S à Z (Étagères 1 à 4)',
      'Tiroirs bas 1 à 4 : Forte rotation (Doliprane, Spasfon, Smecta)',
    ],
    exemplesFormes: 'Comprimés, gélules, sachets, sprays inhalés',
    astuceStagiaire:
      'Pour les très fortes rotations (Doliprane, Spasfon), vérifiez d’abord le tiroir rapide sous le comptoir avant le rayonnage mural.',
  },
  {
    id: 'atb-az',
    nom: 'ATB A-Z',
    nomCourt: 'ATB',
    couleur: '#1D4ED8',
    couleurTexte: '#FFFFFF',
    regleClassement: 'Alphabétique A-Z dédié aux antibiotiques oraux',
    estAlphabetique: true,
    descriptionPhysique: 'Mur gauche, juste à côté du poste d’ordonnances (séparé du rayon général)',
    etageres: [
      'Étagère 1 : Lettres A à C (Augmentin, Amoxil, Cefixime...)',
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
    regleClassement: 'Par forme galénique puis alphabétique A-Z',
    estAlphabetique: true,
    descriptionPhysique: 'Bloc tiroirs côté droit, face à l’espace dermocosmétique',
    etageres: [
      'Tiroir 1 : Crèmes et pommades antibiotiques / antifongiques (A-Z)',
      'Tiroir 2 : Dermocorticoïdes et cicatrisants (A-Z)',
      'Tiroir 3 : Gels anti-inflammatoires et décontracturants (A-Z)',
      'Tiroir 4 : Ovules, suppositoires et crèmes vaginales',
    ],
    exemplesFormes: 'Crèmes, pommades, gels topiques, lotions',
    astuceStagiaire:
      'Attention à la différence entre Crème (lésion suintante) et Pommade (lésion sèche) — les deux boîtes sont souvent côte à côte.',
  },
  {
    id: 'sirops',
    nom: 'Sirops & Buvables',
    nomCourt: 'Sirops',
    couleur: '#7E22CE',
    couleurTexte: '#FFFFFF',
    regleClassement: 'Par indication (Toux, Gorge, Fièvre/Enfant) puis A-Z',
    estAlphabetique: true,
    descriptionPhysique: 'Rayonnage bas mural à droite du comptoir, étagères profondes',
    etageres: [
      'Étagère 1 : Maux de gorge & anti-inflammatoires ORL (Maxilase...)',
      'Étagère 2 : Toux grasse / mucolytiques (Rhinathiol, Fluimucil...)',
      'Étagère 3 : Toux sèche & antihistaminiques sirops',
      'Étagère 4 : Pédiatrie fièvre & digestif (Doliprane sirop, Gaviscon...)',
    ],
    exemplesFormes: 'Sirops, solutions buvables, suspensions (hors ATB)',
    astuceStagiaire:
      'Vérifiez toujours si le patient demande la version Adulte ou Enfant/Nourrisson, ainsi que la mention « Sans sucre » pour les diabétiques.',
  },
  {
    id: 'collyres',
    nom: 'Collyres & ORL',
    nomCourt: 'Collyres',
    couleur: '#0F766E',
    couleurTexte: '#FFFFFF',
    regleClassement: 'Alphabétique A-Z dans les bacs compartimentés',
    estAlphabetique: true,
    descriptionPhysique: 'Colonne vitrée étroite entre le comptoir central et le frigo',
    etageres: [
      'Bac 1 : Collyres antibiotiques et anti-inflammatoires (A-M)',
      'Bac 2 : Collyres antibiotiques et anti-inflammatoires (N-Z)',
      'Bac 3 : Larmes artificielles, lavages oculaires et unidoses',
      'Bac 4 : Gouttes auriculaires et sprays nasaux',
    ],
    exemplesFormes: 'Collyres, pommades ophtalmiques, gouttes auriculaires',
    astuceStagiaire:
      'Si un collyre est introuvable dans le bac (ex: certains anti-glaucomateux), vérifiez le bac supérieur du Frigo.',
  },
  {
    id: 'frigo',
    nom: 'Chaîne du Froid (Frigo)',
    nomCourt: 'Frigo',
    couleur: '#0369A1',
    couleurTexte: '#FFFFFF',
    regleClassement: 'Par famille thérapeutique (Insulines, Vaccins, Collyres froids)',
    estAlphabetique: false,
    descriptionPhysique: 'Réfrigérateur vitré médical (2°C – 8°C) au fond à gauche du comptoir',
    etageres: [
      'Clayette 1 (haut) : Insulines stylos et cartouches (Lantus, NovoRapid...)',
      'Clayette 2 : Vaccins et sérums (Vaxigrip Tetra, Tétanos...)',
      'Clayette 3 : Collyres et hormones au frais (Xalatan, Ovitrelle...)',
      'Bac bas : Probiotiques réfrigérés et suppositoires sensibles',
    ],
    exemplesFormes: 'Stylos injectables, vaccins, flacons thermolabiles',
    astuceStagiaire:
      'Remettez toujours une pochette isotherme au patient si le trajet dépasse 20 minutes, surtout en été au Maroc.',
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
    emplacementExact: 'Tiroir rapide 1 · Lettre D',
    regleParticuliere: 'Max 4 g / jour — Ne pas associer avec d’autres produits contenant du paracétamol',
    conseilComptoir: [
      '1 comprimé de 1000 mg toutes les 6 heures si douleur ou fièvre (maximum 3 à 4 g par 24 h chez l’adulte > 50 kg).',
      'À avaler avec un grand verre d’eau, indifféremment pendant ou hors des repas.',
      'Consulter un médecin si la fièvre dépasse 3 jours ou la douleur plus de 5 jours.',
    ],
    questionsPatient: [
      'Poids du patient (> 50 kg pour le dosage 1000 mg) ?',
      'Prend-il déjà un médicament contre le rhume contenant du paracétamol (ex: Dolirhume, Fervex) ?',
    ],
    alerteVigilance: 'Risque hépatique grave en cas de surdosage ou de cumul caché de paracétamol.',
  },
  {
    id: 'augmentin-1g',
    nomCommercial: 'Augmentin',
    dci: 'Amoxicilline + Acide clavulanique',
    dosage: '1 g / 125 mg',
    formeGalenique: 'Comprimé / Sachet',
    classeTherapeutique: 'Antibiotique — Pénicilline',
    zoneId: 'atb-az',
    emplacementExact: 'Étagère 1 · Lettre A',
    regleParticuliere: 'Ordonnance obligatoire',
    conseilComptoir: [
      'Prendre impérativement au DÉBUT du repas pour améliorer la tolérance digestive et limiter les diarrhées.',
      'Respecter toute la durée prescrite sur l’ordonnance (souvent 7 jours), même si les symptômes disparaissent au 3e jour.',
      'Proposer un probiotique (ex: Ultra-Levure) à distance de 2 h en cas de fragilité intestinale.',
    ],
    questionsPatient: [
      'Allergie connue aux pénicillines ou aux bêta-lactamines ?',
      'Durée de traitement indiquée sur l’ordonnance bien vérifiée ?',
    ],
    alerteVigilance: 'Arrêter et consulter immédiatement en cas d’éruption cutanée, urticaire ou gonflement du visage.',
  },
  {
    id: 'flagyl-500',
    nomCommercial: 'Flagyl',
    dci: 'Métronidazole',
    dosage: '500 mg',
    formeGalenique: 'Comprimé pelliculé',
    classeTherapeutique: 'Antibiotique / Antiparasitaire (Imidazolé)',
    zoneId: 'atb-az',
    emplacementExact: 'Étagère 2 · Lettre F',
    regleParticuliere: 'Ordonnance obligatoire — Alcool strictement interdit',
    conseilComptoir: [
      'À prendre au cours des repas pour limiter le goût métallique en bouche et les nausées.',
      'Aucune boisson alcoolisée pendant tout le traitement et jusqu’à 48 h après la dernière prise (effet antabuse).',
      'Peut colorer légèrement les urines en brun-rougeâtre : c’est sans danger.',
    ],
    questionsPatient: [
      'Grossesse ou allaitement en cours ?',
      'Traitement prescrit pour une infection dentaire, digestive ou gynécologique ?',
    ],
    alerteVigilance: 'Effet antabuse sévère (bouffées de chaleur, vomissements, tachycardie) en cas d’association avec l’alcool.',
  },
  {
    id: 'zithromax-250',
    nomCommercial: 'Zithromax',
    dci: 'Azithromycine',
    dosage: '250 mg',
    formeGalenique: 'Gélule',
    classeTherapeutique: 'Antibiotique — Macrolide',
    zoneId: 'atb-az',
    emplacementExact: 'Étagère 3 · Lettre Z',
    regleParticuliere: 'Ordonnance obligatoire — Cure courte (3 jours en général)',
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
    emplacementExact: 'Tiroir 1 · Lettre F',
    regleParticuliere: 'Ordonnance obligatoire — Usage externe uniquement',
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
    emplacementExact: 'Tiroir 3 · Lettre V',
    regleParticuliere: 'Photosensibilisant — Pas d’exposition au soleil sur la zone traitée',
    conseilComptoir: [
      'Masser doucement jusqu’à pénétration complète 3 fois par jour sur peau saine et intacte.',
      'Ne pas appliquer sur une plaie ouverte, ni sous un pansement occlusif hermétique.',
      'Protéger la zone traitée du soleil pendant le traitement et les 2 semaines suivantes.',
    ],
    questionsPatient: [
      'Grossesse au-delà du 5e mois (contre-indiqué) ?',
      'Allergie à l’aspirine ou aux AINS ?',
    ],
    alerteVigilance: 'Contre-indiqué à partir du début du 6e mois de grossesse, même par voie locale.',
  },
  {
    id: 'maxilase-sirop',
    nomCommercial: 'Maxilase',
    dci: 'Alpha-amylase',
    dosage: '200 U.CEIP / ml',
    formeGalenique: 'Sirop',
    classeTherapeutique: 'Anti-inflammatoire ORL / Maux de gorge',
    zoneId: 'sirops',
    emplacementExact: 'Étagère 1 · Lettre M',
    regleParticuliere: 'Contient du saccharose (attention diabétiques)',
    conseilComptoir: [
      'Adulte : 1 cuillère à soupe (15 ml) 3 fois par jour au moment des repas.',
      'Enfant (> 3 ans / > 15 kg) : 2 cuillères à café 3 fois par jour ; nourrisson (> 6 mois) : 1 cuillère à café 3 fois par jour.',
      'Boire beaucoup d’eau tiède et éviter les boissons glacées ; consulter si fièvre élevée ou mal de gorge > 5 jours.',
    ],
    questionsPatient: [
      'Âge et poids du patient (adulte vs enfant) ?',
      'Présence de fièvre intense ou difficulté à avaler (orientation médecin pour angine bactérienne) ?',
    ],
  },
  {
    id: 'rhinathiol-sirop',
    nomCommercial: 'Rhinathiol Adulte',
    dci: 'Carbocistéine',
    dosage: '5 %',
    formeGalenique: 'Sirop',
    classeTherapeutique: 'Mucolytique / Fluidifiant bronchique',
    zoneId: 'sirops',
    emplacementExact: 'Étagère 2 · Lettre R',
    regleParticuliere: 'Toujours prendre avant 17h — Jamais chez le nourrisson < 2 ans',
    conseilComptoir: [
      '1 godet doseur de 15 ml, 3 fois par jour en dehors des repas, pour fluidifier les sécrétions (toux grasse).',
      'Éviter toute prise en fin de journée (après 17 h) pour ne pas provoquer d’encombrement nocturne.',
      'Boire abondamment dans la journée pour aider à éliminer les glaires.',
    ],
    questionsPatient: [
      'La toux est-elle bien grasse (productive) et non sèche ?',
      'Le patient est-il diabétique (proposer la formule Sans Sucre) ou souffre-t-il d’ulcère gastrique ?',
    ],
    alerteVigilance: 'Ne jamais associer avec un antitussif (bloque l’évacuation des sécrétions bronchiques).',
  },
  {
    id: 'smecta-3g',
    nomCommercial: 'Smecta',
    dci: 'Diosmectite',
    dosage: '3 g',
    formeGalenique: 'Poudre pour suspension buvable (Sachet)',
    classeTherapeutique: 'Antidiarrhéique / Pansement digestif',
    zoneId: 'general-az',
    emplacementExact: 'Tiroir rapide 3 · Lettre S',
    regleParticuliere: 'À espacer de 2 heures de tout autre médicament',
    conseilComptoir: [
      'Diluer le sachet dans un demi-verre d’eau juste avant la prise (3 sachets/jour chez l’adulte en diarrhée aiguë).',
      'Toujours espacer d’au moins 2 heures des autres médicaments pour ne pas bloquer leur absorption.',
      'Associer impérativement à une bonne hydratation (eau, bouillons, SRO chez l’enfant).',
    ],
    questionsPatient: [
      'S’agit-il d’un enfant de moins de 2 ans (déconseillé, privilégier les SRO) ?',
      'Y a-t-il du sang dans les selles ou une forte fièvre ?',
    ],
    alerteVigilance: 'Ne pas utiliser chez l’enfant de moins de 2 ans ni pendant la grossesse/allaitement (traces de plomb naturelles dans l’argile).',
  },
  {
    id: 'ventoline-spray',
    nomCommercial: 'Ventoline',
    dci: 'Salbutamol',
    dosage: '100 µg / dose',
    formeGalenique: 'Suspension pour inhalation (Spray)',
    classeTherapeutique: 'Bronchodilatateur bêta-2 mimétique (Crise d’asthme)',
    zoneId: 'general-az',
    emplacementExact: 'Colonne 4 · Étagère 2 · Lettre V',
    regleParticuliere: 'Traitement de CRISE — Agiter avant emploi',
    conseilComptoir: [
      'Bien agiter l’inhalateur, expirer à fond, déclencher la bouffée en inspirant lentement et profondément, puis retenir sa respiration 10 secondes.',
      '1 à 2 bouffées dès les premiers signes de gêne respiratoire ; agit en moins de 5 minutes.',
      'Chez l’enfant, utiliser systématiquement avec une chambre d’inhalation.',
    ],
    questionsPatient: [
      'Le patient maîtrise-t-il la technique d’inhalation ?',
      'Utilise-t-il son spray plus de 2 fois par semaine (signe d’asthme mal contrôlé → revoir le médecin) ?',
    ],
    alerteVigilance: 'Si la crise ne cède pas après les bouffées ou s’aggrave, orienter d’urgence vers les secours médicaux.',
  },
  {
    id: 'spasfon-lyoc',
    nomCommercial: 'Spasfon Lyoc',
    dci: 'Phloroglucinol',
    dosage: '80 mg',
    formeGalenique: 'Comprimé orodispersible (Lyoc)',
    classeTherapeutique: 'Antispasmodique digestif, urinaire & gynécologique',
    zoneId: 'general-az',
    emplacementExact: 'Tiroir rapide 2 · Lettre S',
    conseilComptoir: [
      'Adulte : 2 comprimés à laisser fondre sous la langue au moment de la crise douloureuse (ou dissous dans un verre d’eau).',
      'À renouveler en cas de spasmes importants en respectant un intervalle de 2 h (max 6 comprimés/jour).',
      'Action rapide sur les crampes abdominales, règles douloureuses ou coliques.',
    ],
    questionsPatient: [
      'La douleur s’accompagne-t-elle de fièvre, vomissements répétés ou grossesse en cours ?',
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
    emplacementExact: 'Bac 2 · Lettre T',
    regleParticuliere: 'Ordonnance obligatoire — Jeter 15 jours après ouverture',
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
    emplacementExact: 'Bac 1 · Lettre M',
    regleParticuliere: 'Ordonnance stricte — Agiter le flacon avant chaque instillation',
    conseilComptoir: [
      'Bien agiter le flacon avant chaque utilisation car il s’agit d’une suspension.',
      'Ne jamais réutiliser le flacon en automédication pour un futur « œil rouge » sans avis ophtalmologique.',
      'Respecter strictement la durée prescrite et jeter le flacon 15 jours après ouverture.',
    ],
    questionsPatient: [
      'Présence d’une ordonnance récente d’un médecin ou ophtalmologue ?',
      'Antécédent d’herpès oculaire ou de glaucome ?',
    ],
    alerteVigilance: 'Jamais en délivrance libre : les corticoïdes oculaires aggravent gravement l’herpès cornéen et le glaucome.',
  },
  {
    id: 'lantus-solostar',
    nomCommercial: 'Lantus SoloStar',
    dci: 'Insuline glargine',
    dosage: '100 UI / ml',
    formeGalenique: 'Stylo prérempli injectable (3 ml)',
    classeTherapeutique: 'Antidiabétique — Insuline basale lente',
    zoneId: 'frigo',
    emplacementExact: 'Clayette 1 (haut) · Insulines',
    regleParticuliere: 'Au frigo (2°C – 8°C) avant ouverture — Ne jamais congeler',
    conseilComptoir: [
      'Conserver les stylos non entamés au réfrigérateur (bac à légumes, loin du freezer).',
      'Une fois entamé, le stylo en cours d’utilisation se garde à température ambiante (< 25°C) jusqu’à 4 semaines maximum.',
      'Injecter une fois par jour à la même heure en variant les sites d’injection (ventre, cuisse) pour éviter les lipodystrophies.',
    ],
    questionsPatient: [
      'Le patient a-t-il besoin d’aiguilles pour stylo (4 mm ou 5 mm) et d’une pochette isotherme pour le transport ?',
      'Connaît-il les signes d’hypoglycémie et le réflexe resucrage ?',
    ],
    alerteVigilance: 'Vérifier que la solution est parfaitement limpide et incolore avant injection. Ne jamais congeler.',
  },
  {
    id: 'vaxigrip-tetra',
    nomCommercial: 'Vaxigrip Tetra',
    dci: 'Vaccin grippal quadrivalent inactivé',
    dosage: '0,5 ml',
    formeGalenique: 'Seringue préremplie injectable',
    classeTherapeutique: 'Vaccin antigrippal',
    zoneId: 'frigo',
    emplacementExact: 'Clayette 2 · Vaccins',
    regleParticuliere: 'Au frigo (2°C – 8°C) — Transport sous pochette isotherme',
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
];

export const ZONES_BY_ID: Record<string, Zone> = ZONES.reduce<Record<string, Zone>>((acc, zone) => {
  acc[zone.id] = zone;
  return acc;
}, {});
