export interface DeliveryOption {
  medicationId: string;
  precision: string;
}

export interface CounterMotive {
  id: string;
  titre: string;
  sousTitre: string;
  questionsCles: [string, string, string];
  drapeauxRouges: string[];
  optionsDelivrance: DeliveryOption[];
  conseilsHygienoDietetiques: string[];
}

export const COUNTER_MOTIVES: CounterMotive[] = [
  {
    id: 'toux-seche',
    titre: 'Toux sèche',
    sousTitre: 'Toux irritative, sans glaires, souvent gênante la nuit',
    questionsCles: [
      'Âge du patient et grossesse/allaitement éventuel ? (Antitussifs contre-indiqués < 2 ans).',
      'La toux est-elle vraiment sèche sans aucun crachat, et depuis combien de jours dure-t-elle ?',
      'Le patient prend-il un traitement pour l’hypertension (IEC comme Ramipril) ou souffre-t-il d’asthme ?',
    ],
    drapeauxRouges: [
      'Essoufflement, sifflement respiratoire ou douleur thoracique.',
      'Fièvre élevée persistante (> 38,5°C) ou toux durant plus de 2 à 3 semaines.',
      'Crachats sanglants ou toux nocturne chez un nourrisson.',
    ],
    optionsDelivrance: [
      {
        medicationId: 'toplexil-sirop',
        precision: 'Adulte / Enfant > 2 ans — Prise le soir de préférence (somnolence)',
      },
      {
        medicationId: 'maxilase-sirop',
        precision: 'Si irritation de gorge associée (vérifier diabète)',
      },
    ],
    conseilsHygienoDietetiques: [
      'Boire régulièrement de l’eau ou des tisanes tièdes avec du miel (> 1 an).',
      'Humidifier la chambre et surélever légèrement la tête pour dormir.',
      'Éviter la fumée de cigarette, la climatisation directe et l’air trop sec.',
    ],
  },
  {
    id: 'toux-grasse',
    titre: 'Toux grasse',
    sousTitre: 'Toux productive avec sécrétions bronchiques',
    questionsCles: [
      'Âge du patient ? (Mucolytiques formellement contre-indiqués chez le nourrisson < 2 ans).',
      'Quelle est la couleur des crachats (clairs vs jaunes/verts) et y a-t-il de la fièvre ?',
      'Antécédent d’ulcère gastrique ou de diabète (choisir sirop sans sucre) ?',
    ],
    drapeauxRouges: [
      'Fièvre > 38,5°C depuis plus de 3 jours ou altération marquée de l’état général.',
      'Gêne respiratoire, respiration rapide ou douleur thoracique à l’inspiration.',
      'Traces de sang dans les expectorations ou patient fragile (BPCO, sujet âgé).',
    ],
    optionsDelivrance: [
      {
        medicationId: 'rhinathiol-sirop',
        precision: 'Fluidifiant bronchique — Toujours prendre avant 17h',
      },
    ],
    conseilsHygienoDietetiques: [
      'Hydratation abondante (1,5 à 2 L/j) pour liquéfier naturellement les sécrétions.',
      'Ne jamais bloquer une toux grasse avec un sirop contre la toux sèche.',
      'Laver le nez au sérum physiologique si écoulement rhinopharyngé associé.',
    ],
  },
  {
    id: 'fievre-douleur',
    titre: 'Fièvre / Douleur',
    sousTitre: 'Céphalées, douleurs musculaires, courbatures, état fébrile',
    questionsCles: [
      'Poids et âge du patient (adapter le dosage : 1000 mg réservé à > 50 kg) ?',
      'Grossesse ou antécédent hépatique / ulcère gastrique ?',
      'Le patient prend-il déjà un autre produit contenant du paracétamol (Fervex, Dolirhume) ?',
    ],
    drapeauxRouges: [
      'Fièvre > 39°C mal tolérée, raideur de nuque, taches violacées sur la peau ou confusion.',
      'Fièvre chez un nourrisson < 3 mois (urgence pédiatrique immédiate).',
      'Fièvre persistante plus de 3 jours ou douleur sans amélioration après 5 jours.',
    ],
    optionsDelivrance: [
      {
        medicationId: 'doliprane-1000',
        precision: '1ère intention y compris femme enceinte (max 4 g/j)',
      },
      {
        medicationId: 'panadol-1000',
        precision: 'Alternative même DCI (attention version Extra caféinée)',
      },
      {
        medicationId: 'voltarene-emulgel',
        precision: 'Si douleur articulaire ou musculaire localisée (hors grossesse)',
      },
    ],
    conseilsHygienoDietetiques: [
      'Découvrir légèrement le patient fébrile, aérer la pièce et bien hydrater.',
      'Éviter l’automédication par AINS en cas de varicelle, déshydratation ou suspicion d’infection bactérienne.',
      'Espacer chaque prise de paracétamol de 4 à 6 heures minimum.',
    ],
  },
  {
    id: 'brulures-estomac',
    titre: 'Brûlures d’estomac',
    sousTitre: 'Reflux gastro-œsophagien, aigreurs, remontées acides',
    questionsCles: [
      'Les douleurs surviennent-elles après les repas / la nuit (RGO) ou à jeun (ulcère) ?',
      'Durée et fréquence des symptômes, prise d’AINS ou d’aspirine en cours ?',
      'Grossesse en cours ou autres médicaments pris quotidiennement (espacement 2 h) ?',
    ],
    drapeauxRouges: [
      'Douleur thoracique irradiant dans le bras, la mâchoire ou le dos (urgence cardiaque).',
      'Difficulté à avaler, vomissements noirs/sanglants ou selles noires.',
      'Amaigrissement involontaire, anémie ou patient > 55 ans avec apparition récente.',
    ],
    optionsDelivrance: [
      {
        medicationId: 'gaviscon-suspension',
        precision: 'Pansement antireflux — Après repas et au coucher (autorisé grossesse)',
      },
      {
        medicationId: 'spasfon-lyoc',
        precision: 'Si spasmes ou crampes gastriques associés',
      },
    ],
    conseilsHygienoDietetiques: [
      'Fractionner les repas et éviter café, menthe, épices, fritures et boissons gazeuses.',
      'Attendre 2 à 3 heures après le dîner avant de s’allonger.',
      'Surélever la tête du lit de 10–15 cm et éviter les ceintures trop serrées.',
    ],
  },
  {
    id: 'diarrhee',
    titre: 'Diarrhée',
    sousTitre: 'Selles liquides aiguës, gastro-entérite',
    questionsCles: [
      'Âge du patient et grossesse éventuelle ? (Smecta contre-indiqué < 2 ans et grossesse).',
      'Nombre de selles/jour, depuis quand, et y a-t-il fièvre élevée ou sang dans les selles ?',
      'Y a-t-il des signes de déshydratation (soif intense, bouche sèche, fatigue extrême) ?',
    ],
    drapeauxRouges: [
      'Présence de sang ou de glaires dans les selles, ou fièvre > 38,5°C.',
      'Signes de déshydratation chez le nourrisson ou la personne âgée (perte de poids, cernes).',
      'Diarrhée persistant plus de 48 heures ou au retour d’un voyage tropical.',
    ],
    optionsDelivrance: [
      {
        medicationId: 'smecta-3g',
        precision: 'Adulte & enfant > 2 ans — Espacer de 2 h des autres traitements',
      },
      {
        medicationId: 'ultra-levure-200',
        precision: 'Probiotique utile seul ou pendant antibiothérapie',
      },
      {
        medicationId: 'spasfon-lyoc',
        precision: 'Pour calmer les crampes abdominales associées',
      },
    ],
    conseilsHygienoDietetiques: [
      'Boire abondamment (eau, bouillons salés, solutés de réhydratation orale chez l’enfant).',
      'Privilégier riz blanc, carottes cuites, bananes, pommes râpées ; éviter laitages et crudités.',
      'Lavage rigoureux des mains au savon après chaque passage aux toilettes.',
    ],
  },
  {
    id: 'constipation',
    titre: 'Constipation',
    sousTitre: 'Ralentissement du transit, selles dures ou rares',
    questionsCles: [
      'Depuis combien de jours n’y a-t-il pas eu de selles, et est-ce récent ou chronique ?',
      'Grossesse en cours ou prise de médicaments constipants (fer, codéine, pansements) ?',
      'Présence de douleurs abdominales violentes, nausées ou arrêt des gaz ?',
    ],
    drapeauxRouges: [
      'Arrêt complet des matières ET des gaz avec ventre dur et vomissements (occlusion).',
      'Présence de sang rouge ou noir dans les selles, ou fièvre.',
      'Alternance constipation/diarrhée récente chez un patient > 50 ans ou amaigrissement.',
    ],
    optionsDelivrance: [
      {
        medicationId: 'duphalac-sirop',
        precision: 'Laxatif osmotique doux (15 à 45 ml le matin) — Autorisé grossesse',
      },
      {
        medicationId: 'spasfon-lyoc',
        precision: 'Si coliques spasmodiques modérées sans syndrome occlusif',
      },
    ],
    conseilsHygienoDietetiques: [
      'Boire 1,5 à 2 L d’eau par jour (un grand verre d’eau fraîche le matin à jeun).',
      'Augmenter progressivement les fibres : légumes verts, son, pruneaux, huile d’olive.',
      'Activité physique quotidienne (marche 30 min) et ne pas se retenir.',
    ],
  },
  {
    id: 'rhume',
    titre: 'Rhume',
    sousTitre: 'Nez bouché ou qui coule, éternuements, légère fatigue',
    questionsCles: [
      'Âge et grossesse ? (Associations type Fervex contre-indiquées < 15 ans et grossesse).',
      'Hypertension artérielle, glaucome, maladie cardiaque ou troubles urinaires (prostate) ?',
      'Prend-il déjà du Doliprane ou un autre médicament contre la fièvre ?',
    ],
    drapeauxRouges: [
      'Fièvre élevée persistante (> 3 jours) ou douleur intense du visage / sinus au-dessus des yeux.',
      'Douleur d’oreille aiguë (otite) ou gêne respiratoire.',
      'Écoulement nasal unilatéral purulent ou nauséabond.',
    ],
    optionsDelivrance: [
      {
        medicationId: 'fervex-adulte',
        precision: 'Adulte > 15 ans — Contient déjà 500 mg de paracétamol (prudence conduite)',
      },
      {
        medicationId: 'doliprane-1000',
        precision: 'Si fièvre ou maux de tête sans risque de cumul avec Fervex',
      },
    ],
    conseilsHygienoDietetiques: [
      'Laver le nez 3 à 4 fois par jour au sérum physiologique ou spray d’eau de mer.',
      'Bien s’hydrater et utiliser des mouchoirs à usage unique.',
      'Éviter les sprays vasoconstricteurs sans avis médical (risque d’HTA et effet rebond).',
    ],
  },
  {
    id: 'allergie',
    titre: 'Allergie',
    sousTitre: 'Rhinite allergique, éternuements, démangeaisons, urticaire simple',
    questionsCles: [
      'S’agit-il d’éternuements / yeux qui piquent ou d’une éruption cutanée (plaques) ?',
      'Âge du patient, grossesse/allaitement, ou insuffisance rénale ?',
      'Facteur déclenchant identifié (poussière, pollen, aliment, nouveau médicament) ?',
    ],
    drapeauxRouges: [
      'Gonflement des lèvres, de la langue, des paupières ou difficulté à respirer / avaler (choc anaphylactique → SAMU/Urgences).',
      'Urticaire généralisée apparue juste après la prise d’un médicament.',
      'Crise d’asthme ou sifflement thoracique associé.',
    ],
    optionsDelivrance: [
      {
        medicationId: 'zyrtec-10',
        precision: '1 cp/j le soir (à partir de 12 ans ; 1/2 cp × 2 de 6 à 12 ans)',
      },
    ],
    conseilsHygienoDietetiques: [
      'Rincer le nez et les yeux au sérum physiologique pour éliminer les allergènes.',
      'Aérer tôt le matin, éviter les tapis/peluches et rincer les cheveux le soir en période de pollen.',
      'Ne jamais réutiliser un médicament suspect d’avoir déclenché une allergie.',
    ],
  },
  {
    id: 'aphtes',
    titre: 'Aphtes',
    sousTitre: 'Petites ulcérations douloureuses de la bouche',
    questionsCles: [
      'Âge du patient ? (Pansoral Adulte contient un salicylé : réservé > 16 ans).',
      'Depuis combien de temps l’aphte est-il présent, et est-il isolé ou très multiple ?',
      'Allergie connue à l’aspirine ou port d’un appareil dentaire irritant ?',
    ],
    drapeauxRouges: [
      'Aphte qui ne guérit pas après 10 à 14 jours ou lésion dure et indolore.',
      'Aphtes très nombreux empêchant de boire/manger, ou associés à de la fièvre.',
      'Atteinte génitale ou oculaire associée (orientation médicale pour maladie de Behçet).',
    ],
    optionsDelivrance: [
      {
        medicationId: 'pansoral-gel',
        precision: 'Adulte > 16 ans — 3 à 4 applications/j après repas (attention allergie aspirine)',
      },
      {
        medicationId: 'doliprane-1000',
        precision: 'En appoint si douleur importante gêne l’alimentation',
      },
    ],
    conseilsHygienoDietetiques: [
      'Éviter noix, gruyère, agrumes, tomates, aliments épicés ou croûtes de pain dures.',
      'Utiliser une brosse à dents souple pour ne pas blesser la gencive.',
      'Maintenir une bonne hygiène bucco-dentaire après chaque repas.',
    ],
  },
];
