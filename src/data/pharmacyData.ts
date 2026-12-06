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
}

export type MomentPrise = 'À jeun' | 'Pendant repas' | 'Indifférent';
export type StatutGrossesse = 'Autorisé' | 'Prudence' | 'Contre-indiqué';
export type StatutOrdonnance =
  | 'Ordonnance obligatoire'
  | 'Ordonnance / Tableau A'
  | 'Conseil / Libre';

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
      'Tiroirs rapides 1–4 : Forte rotation (Doliprane, Spasfon, Smecta)',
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
    descriptionPhysique: 'Bloc tiroirs côté droit, face à l’espace dermocosmétique',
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
    descriptionPhysique: 'Rayonnage bas mural à droite du comptoir, étagères profondes',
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
    nom: 'Collyres & ORL',
    nomCourt: 'Collyres',
    couleur: '#0F766E',
    couleurTexte: '#FFFFFF',
    ordre: 5,
    nombreEtageres: 4,
    typeMeuble: 'Bacs',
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
    ordre: 6,
    nombreEtageres: 4,
    typeMeuble: 'Frigo',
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
    emplacementExact: 'Colonne 3 · Étagère 1 · Lettre P',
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
    emplacementExact: 'Étagère 1 · Lettre A',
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
    emplacementExact: 'Étagère 1 · Lettre C',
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
    emplacementExact: 'Étagère 2 · Lettre F',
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
    emplacementExact: 'Étagère 3 · Lettre Z',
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
    emplacementExact: 'Tiroir 1 · Lettre F',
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
    emplacementExact: 'Tiroir 3 · Lettre V',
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
    emplacementExact: 'Tiroir 2 · Lettre P',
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
    momentPrise: 'Pendant repas',
    frigo: false,
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte : 15 ml (1 c.à.s) 3×/j. Enfant > 3 ans : 10 ml (2 c.à.c) 3×/j. Nourrisson > 6 mois : 5 ml (1 c.à.c) 3×/j.',
    dureeEtRegles: 'Traitement court de 5 jours maximum. Consulter si la fièvre monte ou si la déglutition devient très douloureuse.',
    effetsIndesirables: 'Rares réactions allergiques cutanées (urticaire, œdème).',
    phraseComptoir: {
      fr: '« Prenez 1 cuillère à soupe 3 fois par jour pendant les repas, et buvez beaucoup d’eau tiède. »',
      darija: '« Khoud m3elqa kbira 3 marrat f n-nhar m3a l-makla, w chreb l-ma dafi bezzaf. »',
    },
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
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte : 1 godet de 15 ml 3 fois par jour en dehors des repas (matin, midi, avant 17h).',
    dureeEtRegles: 'Ne jamais prendre le soir après 17h (risque d’encombrement bronchique la nuit). Durée max : 8 à 10 jours.',
    effetsIndesirables: 'Gêne gastrique, nausées, diarrhée à forte dose.',
    phraseComptoir: {
      fr: '« Prenez 1 godet 3 fois par jour, la dernière prise avant 17h pour bien évacuer les glaires avant de dormir. »',
      darija: '« Khoud kass sghir 3 marrat f n-nhar, w l-kherra tkoun qbel l-5 dyal l-3chiya bach ma t-tzerch f l-lil. »',
    },
    conseilComptoir: [
      '1 godet doseur de 15 ml, 3 fois par jour en dehors des repas, pour fluidifier les sécrétions (toux grasse).',
      'Éviter toute prise en fin de journée (après 17 h) pour ne pas provoquer d’encombrement nocturne.',
      'Boire abondamment dans la journée pour aider à éliminer les glaires.',
    ],
    questionsPatient: [
      'La toux est-elle bien grasse (productive) et non sèche ?',
      'Le patient est-il diabétique (proposer la formule Sans Sucre) ou souffre-t-il d’ulcère gastrique ?',
    ],
    alerteVigilance:
      'Ne jamais associer avec un antitussif (bloque l’évacuation des sécrétions bronchiques).',
  },
  {
    id: 'toplexil-sirop',
    nomCommercial: 'Toplexil',
    dci: 'Oxomémazine',
    dosage: '0,33 mg / ml',
    formeGalenique: 'Sirop sans sucre',
    classeTherapeutique: 'Antitussif antihistaminique (Toux sèche)',
    zoneId: 'sirops',
    emplacementExact: 'Étagère 3 · Lettre T',
    regleParticuliere: 'Provoque une somnolence — Contre-indiqué < 2 ans',
    momentPrise: 'Indifférent',
    frigo: false,
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte & Enfant > 40 kg : 10 ml 4 fois/j (privilégier les prises le soir). Enfant 2–12 ans : selon poids (voir godet).',
    dureeEtRegles: 'Uniquement pour une toux SÈCHE et irritative. Traitement court (< 5 jours). Pas d’alcool ni de conduite après prise.',
    effetsIndesirables: 'Somnolence marquée, bouche sèche, constipation, vision floue.',
    phraseComptoir: {
      fr: '« Ce sirop calme la toux sèche surtout la nuit, mais attention il fait dormir : évitez de conduire juste après. »',
      darija: '« Had s-sirop kay-hedden l-ke7ba n-nachfa khoussoussan f l-lil, walakin kay-jib n-n3ass : ma t-sougch morah. »',
    },
    conseilComptoir: [
      'Réservé strictement à la toux sèche (jamais si le patient crache ou a des glaires).',
      'Privilégier la prise le soir au coucher en raison du risque de somnolence.',
      'Ne jamais associer à un fluidifiant type Rhinathiol.',
    ],
    questionsPatient: [
      'La toux est-elle bien sèche (sans expectoration) ?',
      'Le patient conduit-il ou présente-t-il un glaucome / adénome prostatique ?',
    ],
    alerteVigilance:
      'Contre-indiqué chez l’enfant de moins de 2 ans (risque de dépression respiratoire) et en cas d’asthme non contrôlé.',
  },
  {
    id: 'gaviscon-suspension',
    nomCommercial: 'Gaviscon Menthe',
    dci: 'Alginate de sodium + Bicarbonate de sodium',
    dosage: '500 mg / 267 mg / 10 ml',
    formeGalenique: 'Suspension buvable (Flacon / Sachets)',
    classeTherapeutique: 'Antireflux / Pansement gastrique',
    zoneId: 'sirops',
    emplacementExact: 'Étagère 4 · Lettre G',
    regleParticuliere: 'Toujours prendre APRÈS les repas — Agiter avant emploi',
    momentPrise: 'Pendant repas',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte & Enfant > 12 ans : 1 sachet ou 10 à 20 ml (2 à 4 c.à.c) 3 fois/j après les repas et le soir au coucher.',
    dureeEtRegles: 'Agiter vigoureusement le flacon (ou malaxer le sachet) avant prise. Espacer de 2 h avec les autres médicaments.',
    effetsIndesirables: 'Très rares : ballonnements légers, apport en sodium (prudence si régime sans sel strict).',
    phraseComptoir: {
      fr: '« Agitez bien et prenez-le juste après le repas et au coucher pour former un gel qui bloque les remontées acides. »',
      darija: '« Harrek mzyan w khoudou moura l-makla w qbel ma t-n3ess bach ydir 7ajiz dedd l-7mouda. »',
    },
    conseilComptoir: [
      'À prendre systématiquement après les repas (et au coucher) pour former un radeau protecteur sur l’estomac.',
      'Espacer de 2 heures avec les autres médicaments (fer, antibiotiques, lévothyroxine).',
      'Surélever légèrement la tête du lit et éviter de s’allonger juste après avoir mangé.',
    ],
    questionsPatient: [
      'Les brûlures surviennent-elles après les repas ou la nuit en position allongée ?',
      'Régime strict sans sel ou insuffisance cardiaque/rénale sévère ?',
    ],
  },
  {
    id: 'duphalac-sirop',
    nomCommercial: 'Duphalac',
    dci: 'Lactulose',
    dosage: '10 g / 15 ml',
    formeGalenique: 'Solution buvable (Flacon / Sachets)',
    classeTherapeutique: 'Laxatif osmotique',
    zoneId: 'sirops',
    emplacementExact: 'Étagère 4 · Lettre D',
    regleParticuliere: 'Délai d’action 24 à 48 h — Boire beaucoup d’eau',
    momentPrise: 'À jeun',
    frigo: false,
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte : 15 à 45 ml (1 à 3 sachets) par jour en 1 seule prise le matin. Enfant 7–14 ans : 15 ml/j.',
    dureeEtRegles: 'Prévenir que l’effet met 24 à 48 heures (ne pas doubler la dose le 1er jour). Peut se prendre pur ou dilué dans de l’eau/jus.',
    effetsIndesirables: 'Ballonnements et gaz les 2 premiers jours, qui disparaissent ensuite.',
    phraseComptoir: {
      fr: '« Prenez-le le matin en une fois avec un grand verre d’eau : comptez 24 à 48 heures pour qu’il agisse en douceur. »',
      darija: '« Khoudou f s-sba7 marra w7da m3a kass kbir dyal l-ma : kaybda ykhdem f 24 7tta l 48 sa3a b chwiya. »',
    },
    conseilComptoir: [
      'Privilégier une prise unique le matin (à jeun ou au petit-déjeuner) avec un grand verre d’eau.',
      'Boire au moins 1,5 L d’eau par jour et augmenter les fibres (légumes, pruneaux, huile d’olive).',
      'Utilisable sans danger chez la femme enceinte et la personne âgée.',
    ],
    questionsPatient: [
      'Depuis combien de jours dure la constipation et y a-t-il des douleurs abdominales intenses ?',
      'Le patient a-t-il déjà essayé d’augmenter son hydratation ?',
    ],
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
    emplacementExact: 'Colonne 4 · Étagère 3 · Lettre U',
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
    emplacementExact: 'Colonne 2 · Étagère 2 · Lettre F',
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
    emplacementExact: 'Colonne 4 · Étagère 4 · Lettre Z',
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
    emplacementExact: 'Colonne 4 · Étagère 2 · Lettre V',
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
    emplacementExact: 'Tiroir rapide 2 · Lettre S',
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
    emplacementExact: 'Bac 2 · Lettre T',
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
    emplacementExact: 'Bac 1 · Lettre M',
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
    emplacementExact: 'Clayette 1 (haut) · Insulines',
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
    emplacementExact: 'Clayette 2 · Vaccins',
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
