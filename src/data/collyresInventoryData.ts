import type {
  Medication,
  MomentPrise,
  StatutGrossesse,
  StatutOrdonnance,
} from './pharmacyData';

interface CollyreSeedItem {
  id: string;
  nomCommercial: string;
  dci: string;
  dosage: string;
  formeGalenique: string;
  classeTherapeutique: string;
  compartmentIndex: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  colonne: 1 | 2 | 3 | 4;
  regleParticuliere: string;
  momentPrise?: MomentPrise;
  grossesse: StatutGrossesse;
  ordonnance: StatutOrdonnance;
  posologie: string;
  dureeEtRegles: string;
  effetsIndesirables: string;
  phraseFr: string;
  phraseDarija: string;
  conseilComptoir: [string, string, string];
  questionsPatient?: string[];
  alerteVigilance?: string;
}

const COLLYRES_SEEDS: CollyreSeedItem[] = [
  // ===========================================================================
  // ÉTAGÈRE 1 (Tout en haut) — Lettres A à C
  // ===========================================================================
  // Col. 1 · Ét. 1
  {
    id: 'collyre-artelac',
    nomCommercial: 'Artelac',
    dci: 'Hypromellose',
    dosage: '3,2 mg/ml (0,32 %)',
    formeGalenique: 'Collyre en solution (Larmes artificielles)',
    classeTherapeutique: 'Substitut lacrymal / Sécheresse oculaire',
    compartmentIndex: 1,
    colonne: 1,
    regleParticuliere: 'Se conserve 28 jours après ouverture — Espacer de 15 min avec un autre collyre',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans l’œil ou les yeux secs, 4 à 6 fois par jour selon la gêne.',
    dureeEtRegles:
      'Noter la date d’ouverture sur le flacon (conservation 28 jours max). Retirer les lentilles souples avant instillation et attendre 15 min avant de les remettre.',
    effetsIndesirables: 'Vision légèrement floue passagère juste après l’instillation.',
    phraseFr:
      '« Mettez 1 goutte 4 à 6 fois par jour dès que l’œil pique ou tire, et jetez le flacon 28 jours après ouverture. »',
    phraseDarija:
      '« Dir nqita f l-3in 4 7tta l 6 marrat f n-nhar mlli t-7ess b l-3in nachfa, w l-qer3a kat-bqa sal7a 28 youm men be3d l-7ellan. »',
    conseilComptoir: [
      'Tirer légèrement la paupière inférieure vers le bas et instiller 1 goutte sans toucher l’œil avec l’embout.',
      'Espacer d’au moins 15 minutes si un autre collyre est prescrit (toujours mettre le lubrifiant en dernier).',
      'Jeter le flacon 28 jours après la première ouverture.',
    ],
    questionsPatient: [
      'Portez-vous des lentilles de contact souples ?',
      'Y a-t-il un écoulement purulent ou seulement une sensation de grain de sable ?',
    ],
  },
  {
    id: 'collyre-angio-drop',
    nomCommercial: 'Angio Drop',
    dci: 'Extrait végétal apaisant / Lubrifiant ophtalmique',
    dosage: 'Solution isotonique stérile',
    formeGalenique: 'Solution ophtalmique',
    classeTherapeutique: 'Protecteur vasculaire & lubrifiant oculaire',
    compartmentIndex: 1,
    colonne: 1,
    regleParticuliere: '(à vérifier) · Conservation 15 à 28 jours après ouverture — Espacer de 15 min entre 2 collyres',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans l’œil concerné, 2 à 3 fois par jour.',
    dureeEtRegles:
      'Ne pas toucher l’œil avec le compte-gouttes. Conservation limitée à 15–28 jours après ouverture selon notice. Espacer de 15 min avec tout autre collyre.',
    effetsIndesirables: 'Rare picotement passager à l’instillation.',
    phraseFr:
      '« Instillez 1 à 2 gouttes 2 à 3 fois par jour sans toucher l’œil, et espacez de 15 minutes avec un autre collyre. »',
    phraseDarija:
      '« Dir nqita wla jouj 2 7tta l 3 marrat f n-nhar bla ma t-qiss l-3in b r-rass dyal l-qer3a, w khlli 15 dqiqa binou w bin ay taqtira khra. »',
    conseilComptoir: [
      'Bien se laver les mains avant l’application et ne jamais mettre l’embout au contact des cils.',
      'Attendre 15 minutes entre deux collyres différents.',
      'Inscrire la date d’ouverture sur la boîte.',
    ],
  },
  {
    id: 'collyre-allergo-comod',
    nomCommercial: 'Allergo-COMOD',
    dci: 'Cromoglicate de sodium',
    dosage: '2 % (20 mg/ml)',
    formeGalenique: 'Collyre sans conservateur (Flacon COMOD)',
    classeTherapeutique: 'Antiallergique oculaire (Stabilisant mastocytaire)',
    compartmentIndex: 1,
    colonne: 1,
    regleParticuliere: 'Flacon COMOD sans conservateur (se conserve jusqu’à 12 semaines / 3 mois après ouverture)',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte & Enfant : 1 goutte dans chaque œil, 4 fois par jour à intervalles réguliers.',
    dureeEtRegles:
      'Poursuivre régulièrement pendant toute la période d’exposition à l’allergène (pollen, poussière). Espacer de 15 min avec un lavage oculaire préalable.',
    effetsIndesirables: 'Picotement très bref à l’instillation.',
    phraseFr:
      '« Lavez d’abord l’œil au sérum physiologique, puis mettez 1 goutte dans chaque œil 4 fois par jour contre l’allergie. »',
    phraseDarija:
      '« Ghssel l-3in b s-sérum houwa l-louwel, men be3d dir nqita f koul 3in 4 marrat f n-nhar dedd l-7assassiya. »',
    conseilComptoir: [
      'Rincer l’œil avec une unidose de sérum physiologique 15 minutes avant pour éliminer les pollens.',
      'Système COMOD sans conservateur : compatible avec les lentilles si l’ophtalmologue l’autorise.',
      'Le délai d’action complet prend quelques jours : ne pas interrompre dès le premier jour.',
    ],
  },

  // Col. 2 · Ét. 1
  {
    id: 'collyre-aqualarm-intensive-ud',
    nomCommercial: 'Aqualarm Intensive UD',
    dci: 'Acide hyaluronique (Hyaluronate de sodium)',
    dosage: '0,2 %',
    formeGalenique: 'Collyre en récipient unidose (30 unidoses)',
    classeTherapeutique: 'Substitut lacrymal sans conservateur',
    compartmentIndex: 1,
    colonne: 2,
    regleParticuliere: 'Unidose sans conservateur à jeter immédiatement après ouverture — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil aussi souvent que nécessaire (3 à 5 fois par jour).',
    dureeEtRegles:
      'Une unidose ouverte suffit pour les deux yeux et doit être jetée immédiatement après usage (pas de conservateur). Espacer de 15 min après un autre collyre.',
    effetsIndesirables: 'Aucun effet indésirable notable (excellent profil de tolérance).',
    phraseFr:
      '« Mettez 1 goutte dans chaque œil dès que vous sentez une sécheresse, et jetez l’unidose juste après utilisation. »',
    phraseDarija:
      '« Dir nqita f koul 3in mlli t-7ess b n-nchoufiya, w lou7 had l-unidose s-sghira mlli t-kemmel menha. »',
    conseilComptoir: [
      'Idéal pour les porteurs de lentilles de contact grâce à l’absence totale de conservateur.',
      'Une seule unidose traite les 2 yeux puis se jette immédiatement pour éviter toute contamination.',
      'Toujours instiller en dernier, 15 minutes après un collyre traitant.',
    ],
  },
  {
    id: 'collyre-aqualarm-up-intensive',
    nomCommercial: 'Aqualarm U.P. Intensive',
    dci: 'Acide hyaluronique (Hyaluronate de sodium)',
    dosage: '0,24 %',
    formeGalenique: 'Collyre en flacon multidose sans conservateur (10 ml)',
    classeTherapeutique: 'Lubrifiant oculaire intensif sans conservateur',
    compartmentIndex: 1,
    colonne: 2,
    regleParticuliere: 'Flacon sans conservateur : se conserve jusqu’à 3 à 6 mois après ouverture — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans l’œil ou les yeux selon les besoins, plusieurs fois par jour.',
    dureeEtRegles:
      'Appuyer sur le système pompe sans toucher l’œil. Compatible avec le port de lentilles. Espacer de 15 min avec tout autre collyre.',
    effetsIndesirables: 'Léger voile visuel transitoire possible.',
    phraseFr:
      '« Ce flacon sans conservateur hydrate fortement l’œil sec et peut s’utiliser directement sur les lentilles. »',
    phraseDarija:
      '« Had l-qer3a bla mawad 7afida kat-ratteb l-3in mzyan w tqder t-dirha wakha dayr l-lentilles. »',
    conseilComptoir: [
      'Actionner la pompe une première fois à vide lors de la première ouverture.',
      'Formule haute concentration (0,24 %) idéale pour la sécheresse oculaire marquée ou le travail sur écran.',
      'Attendre 15 minutes après un autre collyre avant de l’appliquer.',
    ],
  },
  {
    id: 'collyre-biolarm',
    nomCommercial: 'Biolarm',
    dci: 'Hyaluronate de sodium',
    dosage: '0,2 %',
    formeGalenique: 'Collyre hydratant',
    classeTherapeutique: 'Substitut lacrymal / Hydratant cornéen',
    compartmentIndex: 1,
    colonne: 2,
    regleParticuliere: 'Noter la date d’ouverture sur le flacon (conservation 28 jours) — Espacer de 15 min entre 2 collyres',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 3 à 4 fois par jour selon l’intensité de la sécheresse.',
    dureeEtRegles:
      'Se laver les mains avant instillation. Jeter le flacon 28 jours après ouverture. Appliquer en dernier si associé à un autre collyre (15 min d’intervalle).',
    effetsIndesirables: 'Très bien toléré ; trouble visuel fugace.',
    phraseFr:
      '« Mettez 1 goutte 3 à 4 fois par jour pour lubrifier l’œil, en laissant 15 minutes si vous avez un autre collyre. »',
    phraseDarija:
      '« Dir nqita 3 7tta l 4 marrat f n-nhar bach t-ratteb l-3in, w khlli 15 dqiqa ila 3ndek chi taqtira khra. »',
    conseilComptoir: [
      'Lubrifie la surface oculaire en cas de fatigue visuelle, climatisation ou vent.',
      'Ne pas mettre l’embout au contact de la conjonctive.',
      'Inscrire la date d’ouverture sur la boîte.',
    ],
  },

  // Col. 3 · Ét. 1
  {
    id: 'collyre-blefarette',
    nomCommercial: 'Blefarette',
    dci: 'Hydrogel nettoyant ophtalmique',
    dosage: 'Compresses imprégnées stériles',
    formeGalenique: 'Lingettes ophtalmiques jetables (usage unique)',
    classeTherapeutique: 'Hygiène palpébrale / Soin des blépharites',
    compartmentIndex: 1,
    colonne: 3,
    regleParticuliere: 'Usage externe sur les paupières et cils — 1 lingette différente par œil à jeter immédiatement',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Nettoyer délicatement le bord des paupières et les cils matin et soir.',
    dureeEtRegles:
      'Utiliser une lingette neuve pour chaque œil afin d’éviter de transmettre une infection d’un œil à l’autre. Peut s’utiliser en compresse tiède (sachet fermé trempé dans l’eau tiède).',
    effetsIndesirables: 'Aucun (formule douce périoculaire).',
    phraseFr:
      '« Nettoyez les paupières et les cils matin et soir en utilisant une lingette différente pour chaque œil. »',
    phraseDarija:
      '« Nqqi j-jfen w ch-chfar sba7 w 3chiya, w ste3mel lingette jdida l koul 3in bach ma t-douwezch l-mikroub. »',
    conseilComptoir: [
      'En cas de croûtes ou de chalazion, tiédir le sachet fermé quelques minutes dans de l’eau chaude avant d’appliquer en compresse sur la paupière fermée.',
      'Toujours nettoyer de l’angle interne vers l’angle externe sur paupière fermée.',
      'Faire ce soin AVANT d’instiller les collyres.',
    ],
  },

  // Col. 4 · Ét. 1
  {
    id: 'collyre-cationorm',
    nomCommercial: 'Cationorm',
    dci: 'Émulsion cationique lipidique (Huiles minérales + Glycérol)',
    dosage: 'Émulsion ophtalmique stérile sans conservateur',
    formeGalenique: 'Collyre en émulsion (Unidoses & Flacon)',
    classeTherapeutique: 'Substitut lacrymal lipidique (Restauration du film lacrymal)',
    compartmentIndex: 1,
    colonne: 4,
    regleParticuliere: 'Sans conservateur — Unidose à jeter immédiatement / Flacon valable 3 mois après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 1 à 4 fois par jour.',
    dureeEtRegles:
      'Restaure les 3 couches du film lacrymal (surtout la couche lipidique anti-évaporation). Jeter l’unidose immédiatement après usage ; flacon valable 3 mois. Espacer de 15 min après un autre collyre.',
    effetsIndesirables: 'Aspect laiteux normal de la goutte, léger flou visuel très bref.',
    phraseFr:
      '« Cette émulsion laiteuse protège l’œil contre l’évaporation des larmes : mettez 1 goutte 1 à 4 fois par jour. »',
    phraseDarija:
      '« Had t-taqtira dayra b7al l-7lib kat-7mi d-dmou3 men n-nchoufiya : dir nqita 1 7tta l 4 marrat f n-nhar. »',
    conseilComptoir: [
      'Aspect blanc laiteux tout à fait normal (émulsion lipidique).',
      'Compatible avec tous les types de lentilles de contact.',
      'Appliquer 15 minutes après les autres collyres.',
    ],
  },

  // ===========================================================================
  // ÉTAGÈRE 2 — Lettres C à G
  // ===========================================================================
  // Col. 1 · Ét. 2
  {
    id: 'collyre-cross',
    nomCommercial: 'Cross',
    dci: 'Acide hyaluronique réticulé',
    dosage: 'Solution ophtalmique stérile',
    formeGalenique: 'Collyre ophtalmique lubrifiant',
    classeTherapeutique: 'Substitut lacrymal longue durée',
    compartmentIndex: 2,
    colonne: 1,
    regleParticuliere: '(à vérifier) · Acide hyaluronique réticulé — Conservation 28 à 60 j après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans chaque œil, 2 à 3 fois par jour.',
    dureeEtRegles:
      'L’acide hyaluronique réticulé adhère plus longtemps à la cornée. Espacer de 15 minutes avec tout autre collyre et noter la date d’ouverture sur le flacon.',
    effetsIndesirables: 'Aucun effet notable.',
    phraseFr:
      '« Instillez 1 goutte 2 à 3 fois par jour pour hydrater durablement la cornée, sans toucher l’œil avec l’embout. »',
    phraseDarija:
      '« Dir nqita 2 7tta l 3 marrat f n-nhar bach t-ratteb l-3in mzyan, bla ma t-qiss l-3in b l-qer3a. »',
    conseilComptoir: [
      'Formule réticulée offrant une rémanence prolongée sur la surface de l’œil.',
      'Toujours instiller en dernier (15 minutes après un collyre traitant).',
      'Noter la date d’ouverture sur le flacon.',
    ],
  },

  // Col. 2 · Ét. 2
  {
    id: 'collyre-elvia',
    nomCommercial: 'Elvia',
    dci: 'Solution ophtalmique lubrifiante / apaisante',
    dosage: 'Standard',
    formeGalenique: 'Collyre / Gouttes ophtalmiques',
    classeTherapeutique: 'Soin ophtalmique lubrifiant',
    compartmentIndex: 2,
    colonne: 2,
    regleParticuliere: '(à vérifier) · Se conserve 15 à 28 jours après ouverture — Espacer de 15 min entre 2 collyres',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans l’œil concerné, 2 à 4 fois par jour selon avis médical.',
    dureeEtRegles:
      'Se laver les mains avant l’application. Espacer de 15 minutes entre deux collyres. Noter la date d’ouverture sur la boîte.',
    effetsIndesirables: 'Gêne passagère possible à l’instillation.',
    phraseFr:
      '« Mettez 1 goutte dans l’œil selon la prescription en espaçant de 15 minutes avec tout autre collyre. »',
    phraseDarija:
      '« Dir nqita f l-3in kima qal lik t-tbib w khlli 15 dqiqa binha w bin ay taqtira khra. »',
    conseilComptoir: [
      'Ne pas toucher l’œil ni les cils avec l’embout du flacon.',
      'Noter la date d’ouverture sur l’étui (jeter après 15 à 28 jours).',
      'Espacer de 15 minutes avec tout autre traitement oculaire.',
    ],
  },

  // Col. 3 · Ét. 2
  {
    id: 'collyre-frakidex',
    nomCommercial: 'Frakidex',
    dci: 'Framycétine + Dexaméthasone',
    dosage: '1 % / 0,1 %',
    formeGalenique: 'Collyre en solution (5 ml)',
    classeTherapeutique: 'Antibiotique (Aminoside) + Corticoïde ophtalmique',
    compartmentIndex: 2,
    colonne: 3,
    regleParticuliere: 'Ordonnance obligatoire — Jeter 15 jours après ouverture — Pas de lentilles pendant le traitement',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 goutte dans l’œil malade 4 à 6 fois par jour selon la prescription de l’ophtalmologue.',
    dureeEtRegles:
      'Traitement habituel de 7 jours. Jeter impérativement le flacon 15 jours après ouverture (ne jamais le réutiliser pour une prochaine fois). Retirer les lentilles jusqu’à guérison.',
    effetsIndesirables: 'Picotements, risque d’hypertonie oculaire ou d’aggravation d’herpès cornéen si mal utilisé.',
    phraseFr:
      '« Mettez 1 goutte 4 à 6 fois par jour comme prescrit, ne portez pas de lentilles et jetez le flacon au bout de 15 jours. »',
    phraseDarija:
      '« Dir nqita 4 7tta l 6 marrat f n-nhar kima mktoub f l-ordonnance, ma t-dirch l-lentilles, w lou7 l-qer3a men be3d 15 youm. »',
    conseilComptoir: [
      'Contient un corticoïde : ne jamais réutiliser ce flacon sans avis médical lors d’un prochain œil rouge.',
      'Se conserve 15 jours maximum après ouverture.',
      'Comprimer l’angle interne de l’œil pendant 1 minute après la goutte et espacer de 15 min avec un autre collyre.',
    ],
    alerteVigilance:
      'Contre-indiqué en cas de kératite herpétique, mycose oculaire ou ulcère cornéen infectieux non contrôlé.',
  },

  // Col. 4 · Ét. 2
  {
    id: 'collyre-ganfort',
    nomCommercial: 'Ganfort',
    dci: 'Bimatoprost + Timolol',
    dosage: '0,3 mg/ml + 5 mg/ml',
    formeGalenique: 'Collyre en solution (Flacon 3 ml)',
    classeTherapeutique: 'Antiglaucomateux (Prostaglandine + Bêta-bloquant)',
    compartmentIndex: 2,
    colonne: 4,
    regleParticuliere: '1 seule goutte par jour (matin ou soir) — Se conserve 28 jours après ouverture — Contient un bêta-bloquant',
    grossesse: 'Contre-indiqué',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 seule goutte dans l’œil ou les yeux atteints, 1 fois par jour (le matin ou le soir à heure fixe).',
    dureeEtRegles:
      'Ne jamais dépasser 1 goutte par jour (diminue l’efficacité). Comprimer le canal lacrymal 2 minutes après la goutte pour éviter le passage du timolol dans le sang. Jeter le flacon 28 jours après ouverture.',
    effetsIndesirables: 'Rougeur conjonctivale, allongement des cils, coloration brune de l’iris, bradycardie/bronchospasme.',
    phraseFr:
      '« Mettez 1 seule goutte par jour à heure fixe, et appuyez 2 minutes au coin interne de l’œil après la goutte. »',
    phraseDarija:
      '« Dir nqita w7da f n-nhar f nefs l-weqt, w wrek b seb3ek f l-qent dakhili dyal l-3in لمدة jouj dqayeq. »',
    conseilComptoir: [
      'Strictement 1 goutte par 24 h : en mettre plus réduit l’effet hypotenseur oculaire.',
      'Appuyer sur le coin interne de l’œil (occlusion nasolacrymale) pendant 2 minutes pour limiter les effets cardiaques/respiratoires du timolol.',
      'Jeter le flacon 28 jours après ouverture et espacer de 15 minutes avec tout autre collyre.',
    ],
    alerteVigilance:
      'Contre-indiqué chez l’asthmatique, BPCO sévère ou bradycardie / BAV non appareillé (présence de Timolol).',
  },
  {
    id: 'collyre-gylan',
    nomCommercial: 'Gylan',
    dci: 'Hyaluronate de sodium',
    dosage: '0,18 % / 0,3 %',
    formeGalenique: 'Solution ophtalmique lubrifiante en unidoses',
    classeTherapeutique: 'Substitut lacrymal sans conservateur',
    compartmentIndex: 2,
    colonne: 4,
    regleParticuliere: 'Unidoses sans conservateur à usage unique (jeter après utilisation) — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans chaque œil jusqu’à 4 à 6 fois par jour selon le besoin.',
    dureeEtRegles:
      'Sans conservateur : compatible avec les lentilles de contact. Jeter l’unidose après utilisation. Espacer de 15 minutes après un autre collyre.',
    effetsIndesirables: 'Rares sensations de voile passager (surtout avec le dosage 0,3 %).',
    phraseFr:
      '« Instillez 1 goutte dans chaque œil dès que nécessaire et jetez l’unidose après ouverture. »',
    phraseDarija:
      '« Dir nqita f koul 3in mlli t-7ess b l-3in nachfa, w lou7 l-unidose men be3d ma t-ste3melha. »',
    conseilComptoir: [
      'Formule sans conservateur très bien tolérée sur les yeux sensibles ou porteurs de lentilles.',
      'Une unidose ouverte ne doit pas être conservée pour le lendemain.',
      'Toujours instiller en dernier, 15 minutes après un collyre actif.',
    ],
  },

  // ===========================================================================
  // ÉTAGÈRE 3 — Lettres H à L
  // ===========================================================================
  // Col. 1 · Ét. 3
  {
    id: 'collyre-hyfresh-ud',
    nomCommercial: 'Hyfresh U.D.',
    dci: 'Hyaluronate de sodium + Eau distillée de Camomille & Bleuet',
    dosage: '0,2 %',
    formeGalenique: 'Collyre en récipients unidoses',
    classeTherapeutique: 'Substitut lacrymal apaisant sans conservateur',
    compartmentIndex: 3,
    colonne: 1,
    regleParticuliere: 'Unidoses sans conservateur à jeter après emploi — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 2 à 4 fois par jour.',
    dureeEtRegles:
      'Jeter l’unidose après l’instillation dans les deux yeux. Espacer de 15 minutes avec tout autre collyre.',
    effetsIndesirables: 'Aucun effet indésirable connu.',
    phraseFr:
      '« Mettez 1 goutte dans chaque œil pour rafraîchir et hydrater les yeux fatigués, puis jetez l’unidose. »',
    phraseDarija:
      '« Dir nqita f koul 3in bach t-berred w t-ratteb l-3inin l-3iyanin, w lou7 l-unidose men be3d. »',
    conseilComptoir: [
      'Apaise les yeux rougis par les écrans, la fumée ou le vent.',
      'Compatible avec le port de lentilles de contact.',
      'Jeter l’unidose immédiatement après usage.',
    ],
  },
  {
    id: 'collyre-hye',
    nomCommercial: 'Hye',
    dci: 'Hyaluronate de sodium',
    dosage: '0,4 %',
    formeGalenique: 'Collyre hydratant lubrifiant',
    classeTherapeutique: 'Substitut lacrymal haute viscosité',
    compartmentIndex: 3,
    colonne: 1,
    regleParticuliere: 'Noter la date d’ouverture (conservation 28 jours pour le flacon ou usage unique si unidose)',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 2 à 4 fois par jour.',
    dureeEtRegles:
      'Espacer de 15 minutes après tout autre collyre. Ne pas toucher l’œil avec l’embout.',
    effetsIndesirables: 'Léger flou visuel pendant quelques clignements.',
    phraseFr:
      '« Mettez 1 goutte 2 à 4 fois par jour contre la sécheresse oculaire, en espaçant de 15 minutes des autres gouttes. »',
    phraseDarija:
      '« Dir nqita 2 7tta l 4 marrat f n-nhar dedd n-nchoufiya dyal l-3in, w khlli 15 dqiqa binha w bin ay taqtira khra. »',
    conseilComptoir: [
      'Concentration élevée en acide hyaluronique pour un soulagement durable.',
      'Instiller en dernier, 15 minutes après les autres collyres.',
      'Noter la date d’ouverture sur la boîte.',
    ],
  },
  {
    id: 'collyre-hylo-care',
    nomCommercial: 'Hylo Care',
    dci: 'Hyaluronate de sodium + Dexpanthénol (Vitamine B5)',
    dosage: '0,1 % + 2 %',
    formeGalenique: 'Collyre en flacon COMOD sans conservateur (10 ml)',
    classeTherapeutique: 'Lubrifiant & Cicatrisant de la surface oculaire',
    compartmentIndex: 3,
    colonne: 1,
    regleParticuliere: 'Flacon COMOD sans conservateur ni phosphate — Se conserve 6 mois après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 3 fois par jour (ou plus selon besoin).',
    dureeEtRegles:
      'Grâce au système COMOD stérile, se conserve 6 mois après la première ouverture. Compatible avec les lentilles. Espacer de 30 min après un autre collyre.',
    effetsIndesirables: 'Excellent profil de tolérance (sans conservateur ni phosphate).',
    phraseFr:
      '« Ce flacon Hylo Care aide à cicatriser et hydrater la cornée : 1 goutte 3 fois par jour, valable 6 mois après ouverture. »',
    phraseDarija:
      '« Had Hylo Care kay-ratteb w kay-3awen l-3in t-bra : nqita 3 marrat f n-nhar, w l-qer3a kat-bqa sal7a 6 chhour. »',
    conseilComptoir: [
      'Le dexpanthénol accélère la régénération épithéliale après chirurgie oculaire ou irritation par lentilles.',
      'Conservation longue durée : 6 mois après ouverture.',
      'Toujours appliquer en dernier, au moins 15 à 30 minutes après un autre collyre.',
    ],
  },
  {
    id: 'collyre-hylo-gel',
    nomCommercial: 'Hylo Gel',
    dci: 'Hyaluronate de sodium',
    dosage: '0,2 % (2 mg/ml)',
    formeGalenique: 'Collyre lubrifiant intensif en flacon COMOD (10 ml)',
    classeTherapeutique: 'Substitut lacrymal haute viscosité sans conservateur',
    compartmentIndex: 3,
    colonne: 1,
    regleParticuliere: 'Flacon COMOD sans conservateur — Se conserve 6 mois après ouverture — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 3 fois par jour (jusqu’à plus si sécheresse sévère).',
    dureeEtRegles:
      'Conservation 6 mois après ouverture. Compatible avec toutes les lentilles de contact. Espacer de 15 à 30 min après tout autre collyre.',
    effetsIndesirables: 'Très bien toléré, sans flou visuel prolongé.',
    phraseFr:
      '« Mettez 1 goutte 3 fois par jour pour une hydratation intense ; le flacon COMOD se garde 6 mois après ouverture. »',
    phraseDarija:
      '« Dir nqita 3 marrat f n-nhar l n-nchoufiya l-qwiya ; had l-qer3a kat-bqa sal7a 6 chhour men be3d l-7ellan. »',
    conseilComptoir: [
      'Deux fois plus concentré qu’Hylo Comod (0,2 %) pour les sécheresses oculaires sévères ou post-opératoires.',
      'Sans conservateur ni phosphate, 300 gouttes calibrées, valable 6 mois après ouverture.',
      'Appliquer 15 à 30 minutes après tout autre collyre.',
    ],
  },

  // Col. 2 · Ét. 3
  {
    id: 'collyre-hylo-parin',
    nomCommercial: 'Hylo Parin',
    dci: 'Hyaluronate de sodium + Héparine sodique + Glycérol',
    dosage: '0,1 % + 1300 UI/ml',
    formeGalenique: 'Collyre en flacon COMOD sans conservateur (10 ml)',
    classeTherapeutique: 'Lubrifiant & Régénérant cornéen (Irritations chroniques)',
    compartmentIndex: 3,
    colonne: 2,
    regleParticuliere: 'Flacon COMOD sans conservateur — Se conserve 6 mois après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 3 à 4 fois par jour.',
    dureeEtRegles:
      'Conservation 6 mois après ouverture. Compatible lentilles (attendre 30 min après pose des lentilles). Espacer de 30 min avec les autres collyres.',
    effetsIndesirables: 'Rare sensation de picotement très brève.',
    phraseFr:
      '« Mettez 1 goutte 3 à 4 fois par jour pour apaiser la cornée irritée ; le flacon se conserve 6 mois après ouverture. »',
    phraseDarija:
      '« Dir nqita 3 7tta l 4 marrat f n-nhar bach t-hedden l-3in l-mje7ma ; l-qer3a kat-bqa sal7a 6 chhour. »',
    conseilComptoir: [
      'L’héparine et le glycérol favorisent la réparation des cornées irritées qui brûlent ou démangent.',
      'Valable 6 mois après ouverture grâce au flacon COMOD.',
      'Espacer de 15 à 30 minutes avec tout autre collyre (surtout avec la gentamicine).',
    ],
  },
  {
    id: 'collyre-hylo-comod',
    nomCommercial: 'Hylo Comod',
    dci: 'Hyaluronate de sodium',
    dosage: '0,1 % (1 mg/ml)',
    formeGalenique: 'Collyre en flacon COMOD sans conservateur (10 ml)',
    classeTherapeutique: 'Substitut lacrymal classique sans conservateur',
    compartmentIndex: 3,
    colonne: 2,
    regleParticuliere: 'Flacon COMOD sans conservateur — Se conserve 6 mois après ouverture — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 3 fois par jour.',
    dureeEtRegles:
      'Se conserve 6 mois après ouverture. Compatible avec les lentilles de contact. Espacer de 15 à 30 min après un autre collyre.',
    effetsIndesirables: 'Aucun (sans conservateur ni phosphate).',
    phraseFr:
      '« Instillez 1 goutte 3 fois par jour contre la sécheresse oculaire ; le flacon se garde 6 mois après ouverture. »',
    phraseDarija:
      '« Dir nqita 3 marrat f n-nhar dedd n-nchoufiya dyal l-3in ; l-qer3a kat-bqa sal7a 6 chhour men be3d l-7ellan. »',
    conseilComptoir: [
      'Référence quotidienne pour la sécheresse oculaire légère à modérée et les porteurs de lentilles.',
      'Tenir le flacon tête en bas en appuyant d’un coup franc sur le fond du système COMOD.',
      'Inscrire la date d’ouverture sur le flacon (6 mois de conservation).',
    ],
  },
  {
    id: 'collyre-hylo-dual-intense',
    nomCommercial: 'Hylo Dual Intense',
    dci: 'Hyaluronate de sodium + Ectoïne',
    dosage: '0,2 % + 2 %',
    formeGalenique: 'Collyre en flacon COMOD sans conservateur (10 ml)',
    classeTherapeutique: 'Lubrifiant intensif & Anti-inflammatoire / Antiallergique naturel',
    compartmentIndex: 3,
    colonne: 2,
    regleParticuliere: 'Non compatible avec les lentilles (viscosité élevée) — Se conserve 6 mois après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte & Enfant > 6 ans : 1 goutte dans chaque œil, 3 fois par jour.',
    dureeEtRegles:
      'En raison de sa haute viscosité (0,2 % HA + 2 % Ectoïne), ne pas utiliser pendant le port de lentilles de contact. Se conserve 6 mois après ouverture.',
    effetsIndesirables: 'Voile visuel très passager immédiatement après la goutte.',
    phraseFr:
      '« Mettez 1 goutte 3 fois par jour pour calmer à la fois la sécheresse intense et les démangeaisons allergiques (sans lentilles). »',
    phraseDarija:
      '« Dir nqita 3 marrat f n-nhar bach t-hedden n-nchoufiya l-qwiya w l-7ekka dyal l-3in (bla ma tkoun dayr l-lentilles). »',
    conseilComptoir: [
      'Double action : l’acide hyaluronique 0,2 % hydrate intensément et l’ectoïne 2 % stabilise le film lacrymal et calme l’inflammation/allergie.',
      'Attention : ne pas utiliser avec des lentilles de contact (pour les porteurs de lentilles, préférer Hylo Dual classique ou Hylo Gel).',
      'Se conserve 6 mois après ouverture.',
    ],
  },
  {
    id: 'collyre-hylo-fresh',
    nomCommercial: 'Hylo Fresh',
    dci: 'Hyaluronate de sodium + Extrait d’Euphraise (Euphrasia officinalis)',
    dosage: '0,03 %',
    formeGalenique: 'Collyre en flacon COMOD sans conservateur (10 ml)',
    classeTherapeutique: 'Collyre rafraîchissant & défatigant oculaire',
    compartmentIndex: 3,
    colonne: 2,
    regleParticuliere: 'Flacon COMOD sans conservateur — Se conserve 6 mois après ouverture — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 3 fois par jour.',
    dureeEtRegles:
      'Idéal pour la fatigue oculaire liée aux écrans. Se conserve 6 mois après ouverture. Espacer de 15 min avec un autre collyre.',
    effetsIndesirables: 'Aucun.',
    phraseFr:
      '« Mettez 1 goutte 3 fois par jour pour rafraîchir les yeux fatigués ou rougis par les écrans. »',
    phraseDarija:
      '« Dir nqita 3 marrat f n-nhar bach t-reyye7 l-3inin lli 3yaw b t-telfaza wla تيليفون. »',
    conseilComptoir: [
      'L’Euphrasia apaise les yeux irrités et fatigués par le travail prolongé sur ordinateur ou smartphone.',
      'Compatible avec les lentilles de contact et valable 6 mois après ouverture.',
      'Espacer de 15 minutes avec tout autre collyre.',
    ],
  },

  // Col. 3 · Ét. 3
  {
    id: 'collyre-ia',
    nomCommercial: 'Ia',
    dci: 'Solution ophtalmique',
    dosage: 'Standard',
    formeGalenique: 'Gouttes ophtalmiques',
    classeTherapeutique: 'Spécialité ophtalmique',
    compartmentIndex: 3,
    colonne: 3,
    regleParticuliere: '(à vérifier) · Nom complet à confirmer — Conservation 15 à 28 j après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans l’œil concerné selon la prescription ou le conseil officinal.',
    dureeEtRegles:
      'Vérifier l’étiquette exacte de la boîte au rayon. Espacer de 15 minutes entre deux collyres et noter la date d’ouverture.',
    effetsIndesirables: 'Picotement léger possible.',
    phraseFr:
      '« Instillez 1 goutte sans toucher l’œil et espacez de 15 minutes si vous utilisez un second collyre. »',
    phraseDarija:
      '« Dir nqita bla ma t-qiss l-3in b l-qer3a w khlli 15 dqiqa ila 3ndek taqtira khra. »',
    conseilComptoir: [
      'Bien se laver les mains avant l’instillation.',
      'Espacer de 15 minutes entre deux collyres.',
      'Noter la date d’ouverture sur la boîte.',
    ],
  },
  {
    id: 'collyre-icin-0-3',
    nomCommercial: 'Icin 0,3 %',
    dci: 'Antibiotique ophtalmique (Tobramycine / Fluoroquinolone)',
    dosage: '0,3 % (3 mg/ml)',
    formeGalenique: 'Collyre antibiotique en solution',
    classeTherapeutique: 'Antibiotique ophtalmique local',
    compartmentIndex: 3,
    colonne: 3,
    regleParticuliere: '(à vérifier) · Collyre antibiotique sur ordonnance — Jeter 15 jours après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 goutte dans l’œil infecté 3 à 4 fois par jour pendant 7 jours selon prescription.',
    dureeEtRegles:
      'Respecter toute la durée prescrite même si l’œil va mieux au bout de 2 jours. Ne pas porter de lentilles. Jeter le flacon 15 jours après ouverture.',
    effetsIndesirables: 'Picotements ou rougeur locale passagère.',
    phraseFr:
      '« Mettez 1 goutte 3 à 4 fois par jour pendant toute la durée prescrite, et jetez le flacon après le traitement. »',
    phraseDarija:
      '« Dir nqita 3 7tta l 4 marrat f n-nhar l-moudda kamla lli qal t-tbib, w lou7 l-qer3a mlli t-kemmel d-dwa. »',
    conseilComptoir: [
      'Laver l’œil au sérum physiologique 15 minutes avant d’instiller l’antibiotique.',
      'Retirer les lentilles de contact pendant toute la durée de l’infection.',
      'Jeter le flacon 15 jours après ouverture.',
    ],
  },
  {
    id: 'collyre-ibrimo',
    nomCommercial: 'Ibrimo',
    dci: 'Tartrate de brimonidine',
    dosage: '0,2 % (2 mg/ml)',
    formeGalenique: 'Collyre en solution (5 ml)',
    classeTherapeutique: 'Antiglaucomateux (Agoniste alpha-2 adrénergique)',
    compartmentIndex: 3,
    colonne: 3,
    regleParticuliere: 'Ordonnance — 1 goutte matin et soir (12 h d’intervalle) — Se conserve 28 jours après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 goutte dans l’œil ou les yeux atteints, 2 fois par jour à environ 12 heures d’intervalle.',
    dureeEtRegles:
      'Comprimer l’angle interne de l’œil pendant 1 minute après l’instillation. Si plusieurs collyres sont prescrits, espacer d’au moins 15 minutes. Jeter 28 jours après ouverture.',
    effetsIndesirables: 'Bouche sèche, somnolence/fatigue (attention à la conduite), hyperhémie oculaire.',
    phraseFr:
      '« Mettez 1 goutte matin et soir à 12 heures d’intervalle, et appuyez 1 minute au coin interne de l’œil. »',
    phraseDarija:
      '« Dir nqita f s-sba7 w nqita f l-lil (12 sa3a binathoum), w wrek دقيقه f l-qent dakhili dyal l-3in. »',
    conseilComptoir: [
      'Respecter l’horaire régulier matin et soir pour maintenir la pression intraoculaire basse.',
      'Peut entraîner une légère somnolence ou bouche sèche : prudence au volant.',
      'Se conserve 28 jours après ouverture.',
    ],
    alerteVigilance:
      'Contre-indiqué chez le nouveau-né et le nourrisson < 2 ans (et déconseillé chez l’enfant < 12 ans).',
  },
  {
    id: 'collyre-icomb',
    nomCommercial: 'Icomb',
    dci: 'Tartrate de brimonidine + Maléate de timolol',
    dosage: '2 mg/ml + 5 mg/ml',
    formeGalenique: 'Collyre antiglaucomateux en solution (5 ml)',
    classeTherapeutique: 'Antiglaucomateux combiné (Alpha-2 agoniste + Bêta-bloquant)',
    compartmentIndex: 3,
    colonne: 3,
    regleParticuliere: '(à vérifier) · 1 goutte matin et soir — Contient un bêta-bloquant — Conservation 28 jours après ouverture',
    grossesse: 'Contre-indiqué',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 goutte dans l’œil ou les yeux atteints, 2 fois par jour à 12 heures d’intervalle.',
    dureeEtRegles:
      'Appuyer 2 minutes sur le coin interne de l’œil après chaque goutte pour réduire le passage systémique du timolol. Espacer de 15 min avec un autre collyre. Jeter 28 j après ouverture.',
    effetsIndesirables: 'Rougeur oculaire, somnolence, bouche sèche, ralentissement cardiaque ou gêne respiratoire.',
    phraseFr:
      '« Mettez 1 goutte matin et soir à 12 heures d’intervalle en appuyant 2 minutes au coin interne de l’œil. »',
    phraseDarija:
      '« Dir nqita sba7 w 3chiya (12 sa3a binathoum) w wrek jouj dqayeq f l-qent dakhili dyal l-3in. »',
    conseilComptoir: [
      'Occlusion du point lacrymal pendant 2 minutes indispensable (présence de timolol).',
      'Espacer de 15 minutes avec tout autre collyre.',
      'Remplacer le flacon tous les 28 jours.',
    ],
    alerteVigilance: 'Contre-indiqué en cas d’asthme bronchique, BPCO sévère ou bradycardie.',
  },
  {
    id: 'collyre-kera-drop',
    nomCommercial: 'Kera Drop',
    dci: 'Glycyrrhizinate dipotassique + Copolymère lubrifiant',
    dosage: 'Solution ophtalmique apaisante',
    formeGalenique: 'Collyre en flacon (Solution ophtalmique)',
    classeTherapeutique: 'Apaisant & Anti-inflammatoire non cortisonique de la surface oculaire',
    compartmentIndex: 3,
    colonne: 3,
    regleParticuliere: 'Se conserve 28 jours après ouverture — Espacer de 15 min entre 2 collyres',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans l’œil ou les yeux, 2 à 4 fois par jour.',
    dureeEtRegles:
      'Calme les démangeaisons, brûlures et rougeurs de la surface cornéenne. Noter la date d’ouverture (conservation 28 jours). Espacer de 15 min avec un autre collyre.',
    effetsIndesirables: 'Rare sensation de picotement léger à l’instillation.',
    phraseFr:
      '« Instillez 1 à 2 gouttes 2 à 4 fois par jour pour calmer l’irritation et la sensation de brûlure oculaire. »',
    phraseDarija:
      '« Dir nqita wla jouj 2 7tta l 4 marrat f n-nhar bach t-hedden l-7riq w l-7mouriya dyal l-3in. »',
    conseilComptoir: [
      'Alternative non cortisonique apaisante dans les irritations et états inflammatoires bénins de la surface oculaire.',
      'Espacer de 15 minutes avec tout autre collyre.',
      'Jeter 28 jours après ouverture.',
    ],
  },

  // Col. 4 · Ét. 3
  {
    id: 'collyre-lumigan-0-1',
    nomCommercial: 'Lumigan 0,1 mg/ml',
    dci: 'Bimatoprost',
    dosage: '0,1 mg/ml (ou 0,3 mg/ml unidoses)',
    formeGalenique: 'Collyre en solution (Flacon 3 ml & Unidoses)',
    classeTherapeutique: 'Antiglaucomateux (Analogue des prostaglandines)',
    compartmentIndex: 3,
    colonne: 4,
    regleParticuliere: '1 seule goutte LE SOIR — Flacon valable 28 j après ouverture (Unidose à jeter immédiatement)',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 seule goutte dans l’œil ou les yeux atteints, 1 fois par jour LE SOIR.',
    dureeEtRegles:
      'Ne jamais dépasser 1 prise par jour (diminue l’effet sur la tension oculaire). Essuyer tout excédent sur la joue pour éviter la pousse de duvet. Flacon valable 28 j ; unidose à jeter immédiatement.',
    effetsIndesirables: 'Hyperhémie conjonctivale (œil rouge au début), pousse et foncement des cils, pigmentation de l’iris.',
    phraseFr:
      '« Mettez 1 seule goutte chaque soir à heure fixe, et essuyez la paupière avec un mouchoir si une goutte coule. »',
    phraseDarija:
      '« Dir nqita w7da koul lila f nefs l-weqt, w mse7 j-jfen b klinex ila sa7et chi nqita. »',
    conseilComptoir: [
      'À instiller impérativement le soir (1 seule goutte par 24 h).',
      'Retirer les lentilles avant la goutte et attendre 15 minutes avant de les remettre (pour le flacon avec conservateur).',
      'Pour la boîte en unidoses : jeter l’unidose immédiatement après l’instillation du soir.',
    ],
  },

  // ===========================================================================
  // ÉTAGÈRE 4 — Lettres A / M à O
  // ===========================================================================
  // Col. 1 · Ét. 4
  {
    id: 'collyre-acrylarm-plus',
    nomCommercial: 'Acrylarm Plus',
    dci: 'Carbomère (Acide polyacrylique)',
    dosage: '0,2 % (2 mg/g)',
    formeGalenique: 'Gel ophtalmique fluide en tube/flacon',
    classeTherapeutique: 'Substitut lacrymal en gel (Sécheresse oculaire)',
    compartmentIndex: 4,
    colonne: 1,
    regleParticuliere: 'Toujours appliquer EN DERNIER (15 min après un autre collyre) — Se conserve 28 jours après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte de gel dans le cul-de-sac conjonctival inférieur, 3 à 4 fois par jour et au coucher.',
    dureeEtRegles:
      'Tenir le tube verticalement au-dessus de l’œil pour former une petite goutte calibrée. Jeter 28 jours après ouverture. Toujours mettre en dernier (15 min après les collyres liquides).',
    effetsIndesirables: 'Vision trouble pendant quelques minutes après l’application (attendre avant de conduire).',
    phraseFr:
      '« Mettez 1 goutte de gel 3 à 4 fois par jour, toujours en dernier 15 minutes après vos autres gouttes. »',
    phraseDarija:
      '« Dir nqita men had l-gel 3 7tta l 4 marrat f n-nhar, w dima khllih houwa l-lekher 15 dqiqa moura t-taqtirat l-khrin. »',
    conseilComptoir: [
      'Texture gel très rémanente : idéale quand les larmes liquides ne suffisent plus.',
      'Retirer les lentilles de contact avant l’application.',
      'Jeter le tube 28 jours après ouverture.',
    ],
  },
  {
    id: 'collyre-maxidrol',
    nomCommercial: 'Maxidrol',
    dci: 'Dexaméthasone + Néomycine + Polymyxine B',
    dosage: '0,1 % + 3500 UI/ml + 6000 UI/ml',
    formeGalenique: 'Collyre en suspension ophtalmique (5 ml)',
    classeTherapeutique: 'Corticoïde + 2 Antibiotiques ophtalmiques',
    compartmentIndex: 4,
    colonne: 1,
    regleParticuliere: 'Bien agiter le flacon avant emploi — Ordonnance obligatoire — Jeter 15 jours après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 goutte 4 à 6 fois par jour selon la sévérité et la prescription ophtalmologique.',
    dureeEtRegles:
      'Agiter le flacon avant chaque instillation (c’est une suspension). Ne pas porter de lentilles. Jeter impérativement le flacon 15 jours après ouverture.',
    effetsIndesirables: 'Picotements, élévation de la tension oculaire si usage prolongé, aggravation d’herpès cornéen.',
    phraseFr:
      '« Agitez bien le flacon avant chaque goutte, respectez la durée prescrite et jetez-le à la fin du traitement (15 jours max). »',
    phraseDarija:
      '« Harrek l-qer3a mzyan qbel koul nqita, تبع l-moudda lli qal t-tbib, w lou7 l-qer3a mlli t-kemmel (15 youm max). »',
    conseilComptoir: [
      'Toujours agiter le flacon avant d’instiller la goutte.',
      'Contient de la dexaméthasone (corticoïde) : ne jamais le réutiliser en automédication sur un œil rouge.',
      'Espacer de 15 minutes avec tout autre collyre et jeter 15 jours après ouverture.',
    ],
    alerteVigilance:
      'Contre-indiqué en cas de kératite herpétique, ulcère de cornée ou infection fongique oculaire.',
  },
  {
    id: 'collyre-mydriaticum-0-5',
    nomCommercial: 'Mydriaticum 0,5 %',
    dci: 'Tropicamide',
    dosage: '0,5 % (5 mg/ml)',
    formeGalenique: 'Collyre mydriatique en solution (10 ml)',
    classeTherapeutique: 'Mydriatique & Cycloplégique anticholinergique (Fond d’œil)',
    compartmentIndex: 4,
    colonne: 1,
    regleParticuliere: 'Dilate la pupille : NE PAS CONDUIRE après instillation — Jeter 15 jours après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie:
      'Examen du fond d’œil : 1 à 2 gouttes 15 à 20 minutes avant la consultation (selon le protocole de l’ophtalmologue).',
    dureeEtRegles:
      'Provoque un éblouissement et une vision floue de près pendant 3 à 6 heures : venir accompagné et prévoir des lunettes de soleil. Jeter 15 jours après ouverture.',
    effetsIndesirables: 'Éblouissement (photophobie), vision floue de près, crise de glaucome aigu par fermeture de l’angle.',
    phraseFr:
      '« Ce collyre dilate la pupille pour l’examen : votre vue sera floue pendant quelques heures, ne conduisez pas après. »',
    phraseDarija:
      '« Had t-taqtira kat-wesse3 l-boubou dyal l-3in l l-f7s : ghadi t-chouf mdebbeb chi swaye3, ma t-sougch men be3d. »',
    conseilComptoir: [
      'Interdiction de conduire tant que la pupille reste dilatée (prévoir un accompagnant et des lunettes de soleil).',
      'Appuyer sur l’angle interne de l’œil pendant 1 à 2 minutes après l’instillation, surtout chez l’enfant et le sujet âgé.',
      'Jeter le flacon 15 jours après ouverture.',
    ],
    alerteVigilance: 'Contre-indiqué en cas de risque de glaucome par fermeture de l’angle.',
  },
  {
    id: 'collyre-naabak-4-9',
    nomCommercial: 'Naabak 4,9 %',
    dci: 'Acide N-acétyl aspartyl glutamique (NAAGA)',
    dosage: '4,9 % (49 mg/ml)',
    formeGalenique: 'Collyre en flacon ABAK sans conservateur (10 ml)',
    classeTherapeutique: 'Antiallergique oculaire (Antidégranulant mastocytaire)',
    compartmentIndex: 4,
    colonne: 1,
    regleParticuliere: 'Flacon ABAK sans conservateur — Compatible lentilles — Se conserve 4 à 8 semaines après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte & Enfant > 4 ans : 1 goutte dans chaque œil, 2 à 6 fois par jour.',
    dureeEtRegles:
      'Sans conservateur (flacon filtre ABAK). Laver l’œil au sérum physiologique 15 minutes avant. Noter la date d’ouverture sur le flacon.',
    effetsIndesirables: 'Sensation brève de brûlure ou picotement à l’instillation.',
    phraseFr:
      '« Mettez 1 goutte dans chaque œil 2 à 6 fois par jour contre la conjonctivite allergique, après un lavage au sérum. »',
    phraseDarija:
      '« Dir nqita f koul 3in 2 7tta l 6 marrat f n-nhar dedd l-7assassiya dyal l-3in, men be3d ma t-ghsselha b s-sérum. »',
    conseilComptoir: [
      'Flacon ABAK sans conservateur : très bien toléré, utilisable chez les porteurs de lentilles.',
      'En cas d’allergie sévère, rincer d’abord les cils et l’œil au sérum physiologique 15 min avant.',
      'Espacer de 15 minutes avec tout autre collyre.',
    ],
  },
  {
    id: 'collyre-navitae-plus',
    nomCommercial: 'Navitae Plus',
    dci: 'Hyaluronate de sodium + Vitamine A + Vitamine E',
    dosage: '0,15 % + Vitamines A & E',
    formeGalenique: 'Gouttes oculaires lubrifiantes antioxydantes (15 ml)',
    classeTherapeutique: 'Lubrifiant & Protecteur antioxydant cornéen',
    compartmentIndex: 4,
    colonne: 1,
    regleParticuliere: 'Compatible lentilles — Se conserve jusqu’à 90 jours (3 mois) après ouverture (système SCO)',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans chaque œil, 3 à 6 fois par jour.',
    dureeEtRegles:
      'La vitamine A améliore le confort des porteurs de lentilles et favorise la cicatrisation épithéliale. Se conserve 3 mois après ouverture. Espacer de 15 min après un autre collyre.',
    effetsIndesirables: 'Aucun effet indésirable notable.',
    phraseFr:
      '« Instillez 1 à 2 gouttes 3 à 6 fois par jour pour nourrir et hydrater la cornée ; le flacon se garde 3 mois. »',
    phraseDarija:
      '« Dir nqita wla jouj 3 7tta l 6 marrat f n-nhar bach t-ratteb w t-7mi l-3in ; l-qer3a kat-bqa sal7a 3 chhour. »',
    conseilComptoir: [
      'Riche en vitamines A et E antioxydantes : recommandé après kératite, chirurgie réfractive ou port prolongé de lentilles.',
      'Compatible avec tous les types de lentilles de contact.',
      'Appliquer 15 minutes après tout autre collyre.',
    ],
  },

  // Col. 2 · Ét. 4
  {
    id: 'collyre-ocularm-gel',
    nomCommercial: 'Ocularm Gel',
    dci: 'Carbomère 980',
    dosage: '0,2 % (2 mg/g)',
    formeGalenique: 'Gel ophtalmique en tube (10 g)',
    classeTherapeutique: 'Substitut lacrymal en gel',
    compartmentIndex: 4,
    colonne: 2,
    regleParticuliere: 'Toujours instiller EN DERNIER (15 min après les autres collyres) — Se conserve 28 jours après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte de gel dans l’œil, 3 à 4 fois par jour selon les besoins.',
    dureeEtRegles:
      'Retirer les lentilles avant application et attendre 30 minutes avant de les remettre. Jeter le tube 28 jours après ouverture.',
    effetsIndesirables: 'Flou visuel passager de quelques minutes après l’application.',
    phraseFr:
      '« Mettez 1 goutte de gel 3 à 4 fois par jour, toujours 15 minutes après vos autres collyres. »',
    phraseDarija:
      '« Dir nqita dyal l-gel 3 7tta l 4 marrat f n-nhar, w dima khlli 15 dqiqa moura t-taqtirat l-khrin. »',
    conseilComptoir: [
      'Tenir le tube bien vertical pour calibrer une seule goutte de gel.',
      'Toujours appliquer en dernier pour ne pas gêner la pénétration d’un autre collyre.',
      'Jeter 28 jours après ouverture.',
    ],
  },
  {
    id: 'collyre-osmo-drop',
    nomCommercial: 'Osmo Drop',
    dci: 'Mannitol + Acide hyaluronique',
    dosage: 'Solution hypertonique osmotique',
    formeGalenique: 'Solution ophtalmique anti-œdème (10 ml)',
    classeTherapeutique: 'Collyre hypertonique anti-œdème cornéen',
    compartmentIndex: 4,
    colonne: 2,
    regleParticuliere: 'Anti-œdème cornéen — Se conserve 28 à 60 jours après ouverture — Espacer de 15 min entre 2 collyres',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans l’œil concerné, 2 à 3 fois par jour selon avis ophtalmologique.',
    dureeEtRegles:
      'Utilisé pour résorber l’œdème de la cornée (post-chirurgie cataracte, traumatisme ou kératopathie). Espacer de 15 min avec les autres collyres.',
    effetsIndesirables: 'Léger picotement passager lié à l’hypertonicité de la solution.',
    phraseFr:
      '« Mettez 1 à 2 gouttes 2 à 3 fois par jour pour dégonfler l’œdème de la cornée ; un léger picotement au début est normal. »',
    phraseDarija:
      '« Dir nqita wla jouj 2 7tta l 3 marrat f n-nhar bach y-nzel n-nefkh dyal l-qarniya ; normal t-7ess b chwiya dyal t-teqris f l-louwel. »',
    conseilComptoir: [
      'Attire l’excès d’eau hors de la cornée par effet osmotique (mannitol) tout en lubrifiant (acide hyaluronique).',
      'Prévenir le patient qu’un bref picotement à la pose est normal pour un collyre hypertonique.',
      'Espacer de 15 minutes avec les autres collyres post-opératoires.',
    ],
  },
  {
    id: 'collyre-ocuserum',
    nomCommercial: 'Ocuserum',
    dci: 'Chlorure de sodium stérile',
    dosage: '0,9 %',
    formeGalenique: 'Solution pour lavage ophtalmique en unidoses',
    classeTherapeutique: 'Sérum physiologique / Lavage oculaire',
    compartmentIndex: 4,
    colonne: 2,
    regleParticuliere: 'Toujours utiliser EN PREMIER (15 min avant un collyre traitant) — Unidose à jeter immédiatement',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 6 lavages oculaires par jour en pressant légèrement l’unidose.',
    dureeEtRegles:
      'Essuyer l’excédent avec une compresse stérile. Jeter l’unidose immédiatement après usage. Attendre 15 minutes avant d’instiller un collyre traitant.',
    effetsIndesirables: 'Aucun.',
    phraseFr:
      '« Rincez l’œil avec l’unidose avant de mettre votre collyre, attendez 15 minutes et jetez l’unidose ouverte. »',
    phraseDarija:
      '« Ghssel l-3in b had l-unidose qbel ma t-dir t-taqtira dyalek, tsenna 15 dqiqa, w lou7 l-unidose mlli t-kemmel. »',
    conseilComptoir: [
      'Le lavage oculaire se fait toujours EN PREMIER pour éliminer sécrétions, croûtes, poussières ou pollens.',
      'Attendre 10 à 15 minutes avant de mettre le collyre traitant pour ne pas le diluer.',
      'Une unidose entamée se jette immédiatement.',
    ],
  },

  // Col. 3 · Ét. 4
  {
    id: 'collyre-opatanol',
    nomCommercial: 'Opatanol',
    dci: 'Olopatadine',
    dosage: '1 mg/ml (0,1 %)',
    formeGalenique: 'Collyre en solution (5 ml)',
    classeTherapeutique: 'Antiallergique oculaire (Antihistaminique H1 & Stabilisant mastocytaire)',
    compartmentIndex: 4,
    colonne: 3,
    regleParticuliere: '1 goutte matin et soir (8 h d’intervalle) — Se conserve 28 jours après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: 'Adulte & Enfant > 3 ans : 1 goutte dans l’œil ou les yeux atteints, 2 fois par jour (à au moins 8 h d’intervalle).',
    dureeEtRegles:
      'Retirer les lentilles souples avant l’instillation et attendre 15 minutes avant de les remettre. Jeter le flacon 28 jours après ouverture. Espacer de 15 min avec un autre collyre.',
    effetsIndesirables: 'Légère gêne oculaire ou sécheresse passagère.',
    phraseFr:
      '« Mettez 1 goutte matin et soir contre l’allergie oculaire ; l’effet anti-démangeaison est rapide. »',
    phraseDarija:
      '« Dir nqita f s-sba7 w nqita f l-lil dedd l-7assassiya ; kat-7بس l-7ekka dyal l-3in dghya. »',
    conseilComptoir: [
      'Double action : bloque immédiatement l’histamine (soulage la démangeaison vite) et stabilise les mastocytes.',
      'Seulement 2 prises par jour (matin et soir).',
      'Jeter le flacon 28 jours après ouverture.',
    ],
  },
  {
    id: 'collyre-optipred',
    nomCommercial: 'Optipred',
    dci: 'Acétate de prednisolone',
    dosage: '1 % (10 mg/ml)',
    formeGalenique: 'Collyre en suspension ophtalmique (5 ml)',
    classeTherapeutique: 'Corticoïde ophtalmique anti-inflammatoire puissant',
    compartmentIndex: 4,
    colonne: 3,
    regleParticuliere: 'BIEN AGITER avant emploi — Ordonnance obligatoire — Jeter 15 à 28 jours après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 à 2 gouttes 2 à 4 fois par jour selon la prescription de l’ophtalmologue (parfois plus les 2 premiers jours).',
    dureeEtRegles:
      'Agiter vigoureusement le flacon avant chaque utilisation (suspension blanche). Respecter la décroissance prescrite par l’ophtalmologue. Ne jamais réutiliser sans avis médical.',
    effetsIndesirables: 'Élévation de la pression intraoculaire, retard de cicatrisation cornéenne, risque infectieux.',
    phraseFr:
      '« Agitez bien le flacon avant chaque goutte, suivez le schéma exact de l’ophtalmologue et jetez le flacon après le traitement. »',
    phraseDarija:
      '« Harrek l-qer3a mzyan qbel koul nqita, تبع b d-debt ch7al qal lik t-tbib dyal l-3inin, w lou7ha mlli t-kemmel. »',
    conseilComptoir: [
      'C’est une suspension : bien agiter le flacon pendant 5 secondes avant chaque goutte.',
      'Ne pas arrêter brutalement si l’ophtalmologue a prévu une diminution progressive des gouttes.',
      'Espacer de 15 minutes avec les autres collyres et jeter en fin de traitement.',
    ],
    alerteVigilance:
      'Contre-indiqué sur un œil rouge non diagnostiqué (risque grave en cas d’herpès cornéen ou d’ulcère infectieux).',
  },
  {
    id: 'collyre-odm-5',
    nomCommercial: 'ODM 5',
    dci: 'Chlorure de sodium hypertonique + Hyaluronate de sodium',
    dosage: 'NaCl 5 % + Acide hyaluronique 0,15 %',
    formeGalenique: 'Solution ophtalmique hypertonique sans conservateur (10 ml)',
    classeTherapeutique: 'Anti-œdème cornéen hypertonique sans conservateur',
    compartmentIndex: 4,
    colonne: 3,
    regleParticuliere: 'Sans conservateur — Se conserve 3 mois après ouverture — Non compatible avec le port de lentilles',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes 4 fois par jour dans l’œil atteint d’œdème cornéen, selon avis ophtalmologique.',
    dureeEtRegles:
      'Tirer la paupière inférieure et instiller 1 à 2 gouttes. Ne pas porter de lentilles de contact en cas d’œdème cornéen. Se conserve 3 mois après ouverture. Espacer de 15 min avec les autres collyres.',
    effetsIndesirables: 'Sensation de picotement ou brûlure passagère à l’instillation (liée à la concentration de 5 % en sel).',
    phraseFr:
      '« Mettez 1 à 2 gouttes 4 fois par jour pour réduire l’œdème de la cornée ; il est normal que cela pique quelques secondes. »',
    phraseDarija:
      '« Dir nqita wla jouj 4 marrat f n-nhar bach y-nzel n-nefkh dyal l-3in ; 3adi t-7ess b chwiya dyal l-7riq ثواني قليلة. »',
    conseilComptoir: [
      'Collyre hypertonique (NaCl 5 %) de référence après chirurgie de la cataracte ou en cas de dystrophie cornéenne.',
      'Rassurer le patient sur le picotement bref normal lors de la goutte.',
      'Sans conservateur : se conserve 3 mois après ouverture.',
    ],
  },

  // Col. 4 · Ét. 4
  {
    id: 'collyre-optive-fusion-ud',
    nomCommercial: 'Optive Fusion UD',
    dci: 'Hyaluronate de sodium + Carmellose sodique + Glycérol',
    dosage: '0,1 % + 0,5 % + 1 %',
    formeGalenique: 'Collyre lubrifiant en unidoses sans conservateur (30 unidoses)',
    classeTherapeutique: 'Substitut lacrymal combiné (Osmoprotecteur & Hydratant)',
    compartmentIndex: 4,
    colonne: 4,
    regleParticuliere: 'Unidose sans conservateur à jeter immédiatement après usage — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans l’œil ou les yeux secs selon les besoins.',
    dureeEtRegles:
      'Jeter l’unidose immédiatement après utilisation. Compatible avec toutes les lentilles de contact. Espacer de 15 min après un autre collyre.',
    effetsIndesirables: 'Aucun effet indésirable notable.',
    phraseFr:
      '« Mettez 1 à 2 gouttes dès que l’œil brûle ou tire, et jetez l’unidose juste après utilisation. »',
    phraseDarija:
      '« Dir nqita wla jouj mlli t-7ess b l-3in kat-7req wla nachfa, w lou7 l-unidose mlli t-kemmel menha. »',
    conseilComptoir: [
      'Associe deux polymères (acide hyaluronique + carmellose) pour une lubrification prolongée.',
      'Sans conservateur : utilisable directement avec les lentilles de contact.',
      'Jeter l’unidose après usage.',
    ],
  },
  {
    id: 'collyre-ophtapad',
    nomCommercial: 'Ophtapad',
    dci: 'Compresses oculaires stériles non tissées',
    dosage: 'Usage unique stérile',
    formeGalenique: 'Compresses périoculaires / Pansements oculaires individuels',
    classeTherapeutique: 'Dispositif médical de soin et protection oculaire',
    compartmentIndex: 4,
    colonne: 4,
    regleParticuliere: 'Usage unique — Ne pas réutiliser une compresse entamée',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Utiliser 1 compresse stérile par œil lors des soins quotidiens ou pour protéger l’œil opéré.',
    dureeEtRegles:
      'Vérifier l’intégrité du sachet individuel avant ouverture. Changer de compresse entre l’œil droit et l’œil gauche.',
    effetsIndesirables: 'Aucun.',
    phraseFr:
      '« Utilisez une compresse stérile neuve pour chaque œil lors du nettoyage ou pour protéger l’œil après un soin. »',
    phraseDarija:
      '« Ste3mel compresse jdida w m3eqma l koul 3in mlli t-bghi t-nqqiha wla t-غطيها men be3d d-dwa. »',
    conseilComptoir: [
      'Idéale avec du sérum physiologique pour essuyer les paupières sans pelucher.',
      'Toujours utiliser une compresse distincte pour chaque œil.',
      'Usage unique strict.',
    ],
  },
  {
    id: 'collyre-otad',
    nomCommercial: 'Otad',
    dci: 'Solution ophtalmique / auriculaire',
    dosage: 'Standard',
    formeGalenique: 'Collyre / Gouttes',
    classeTherapeutique: 'Spécialité ophtalmique / ORL',
    compartmentIndex: 4,
    colonne: 4,
    regleParticuliere: '(à vérifier) · Vérifier l’indication et le dosage sur la boîte — Conservation 15 à 28 j après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes selon la prescription médicale.',
    dureeEtRegles:
      'Noter la date d’ouverture sur le flacon. Espacer de 15 minutes en cas d’association avec un autre collyre.',
    effetsIndesirables: 'Rare irritation locale passagère.',
    phraseFr:
      '« Suivez la posologie indiquée sur l’ordonnance et notez la date d’ouverture sur le flacon. »',
    phraseDarija:
      '« Tbbe3 l-3bar lli mktoub f l-ordonnance w qeyyed t-tarikh فاش 7lliti l-qer3a. »',
    conseilComptoir: [
      'Ne pas mettre l’embout du flacon au contact direct de la muqueuse.',
      'Inscrire la date d’ouverture sur la boîte.',
      'Espacer de 15 minutes entre deux collyres.',
    ],
  },

  // ===========================================================================
  // ÉTAGÈRE 5 — Lettres P à T
  // ===========================================================================
  // Col. 1 · Ét. 5
  {
    id: 'collyre-serum-physiologique-boite-rose',
    nomCommercial: 'Sérum Physiologique',
    dci: 'Chlorure de sodium stérile',
    dosage: '0,9 %',
    formeGalenique: 'Unidoses stériles 5 ml (Boîtes roses)',
    classeTherapeutique: 'Lavage oculaire & nasal stérile',
    compartmentIndex: 5,
    colonne: 1,
    regleParticuliere: 'Unidose sans conservateur à jeter après ouverture — Ne jamais utiliser la même unidose pour le nez ET les yeux',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 6 lavages par jour selon les besoins (nourrisson, enfant, adulte).',
    dureeEtRegles:
      'Ne jamais utiliser la même unidose pour le nez et pour les yeux (risque de surinfection oculaire). Jeter l’unidose entamée. Attendre 15 min avant d’instiller un collyre.',
    effetsIndesirables: 'Aucun.',
    phraseFr:
      '« Utilisez une unidose dédiée uniquement aux yeux (jamais celle qui a servi pour le nez) et jetez-la après le lavage. »',
    phraseDarija:
      '« Ste3mel unidose khassa ghir l l-3inin (ma t-dirch lli قاصت n-nif) w lou7ha mlli t-kemmel l-ghsil. »',
    conseilComptoir: [
      'Règle d’or : ne jamais nettoyer l’œil avec une unidose qui a déjà touché le nez du bébé ou du patient.',
      'Toujours faire le lavage au sérum 15 minutes AVANT le collyre traitant.',
      'Jeter l’unidose après utilisation (absence de conservateur).',
    ],
  },

  // Col. 2 · Ét. 5
  {
    id: 'collyre-phylarm',
    nomCommercial: 'PhyLarm',
    dci: 'Chlorure de sodium + Tampon borate stérile sans conservateur',
    dosage: 'Solution isotonique pH lacrymal (Unidoses 10 ml)',
    formeGalenique: 'Solution stérile pour lavage ophtalmique en unidoses 10 ml',
    classeTherapeutique: 'Solution d’irrigation & lavage oculaire',
    compartmentIndex: 5,
    colonne: 2,
    regleParticuliere: 'Grand format 10 ml pour irrigation abondante — Jeter l’unidose immédiatement après usage',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 4 lavages oculaires abondants par jour par jet direct en pressant l’unidose de 10 ml.',
    dureeEtRegles:
      'Diriger le jet vers le cul-de-sac conjonctival pour chasser corps étrangers, poussières, allergènes ou sécrétions. Attendre 15 min avant tout collyre. Jeter l’unidose après usage.',
    effetsIndesirables: 'Aucun.',
    phraseFr:
      '« Rincez abondamment l’œil avec l’unidose de 10 ml pour éliminer les sécrétions, puis attendez 15 minutes avant votre collyre. »',
    phraseDarija:
      '« Ghssel l-3in mzyan b had l-unidose l-kbira (10 ml) bach t-7eyyed l-3mech, w tsenna 15 dqiqa qbel ma t-dir t-taqtira. »',
    conseilComptoir: [
      'Format 10 ml spécifique à l’ophtalmologie permettant un vrai lavage par jet doux sur les deux yeux.',
      'À réaliser systématiquement 15 minutes avant un collyre antibiotique ou antiallergique.',
      'Jeter l’unidose immédiatement après le lavage.',
    ],
  },
  {
    id: 'collyre-physiodose',
    nomCommercial: 'Physiodose',
    dci: 'Chlorure de sodium stérile',
    dosage: '0,9 %',
    formeGalenique: 'Sérum physiologique stérile en unidoses 5 ml',
    classeTherapeutique: 'Hygiène oculaire & nasale stérile',
    compartmentIndex: 5,
    colonne: 2,
    regleParticuliere: 'Usage unique — Ne jamais partager une unidose entre le nez et l’œil — Attendre 15 min avant un collyre',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 6 lavages par jour par instillation ou sur une compresse stérile.',
    dureeEtRegles:
      'Chez le nourrisson, essuyer de l’intérieur vers l’extérieur avec une compresse imbibée. Jeter l’unidose ouverte. Attendre 15 min avant un collyre.',
    effetsIndesirables: 'Aucun.',
    phraseFr:
      '« Nettoyez chaque œil avec une compresse imbibée de Physiodose, de l’intérieur vers l’extérieur, puis jetez l’unidose. »',
    phraseDarija:
      '« Nqqi koul 3in b compresse fiha Physiodose men d-dakhel l b-berra, w lou7 l-unidose mlli t-kemmel. »',
    conseilComptoir: [
      'Ne jamais utiliser la même unidose pour le nez et pour les yeux.',
      'Pour les paupières collées le matin, imbiber une compresse stérile et ramollir doucement les sécrétions.',
      'Espacer de 15 minutes avant d’instiller un collyre.',
    ],
  },
  {
    id: 'collyre-polyfresh',
    nomCommercial: 'Polyfresh',
    dci: 'Hyaluronate de sodium',
    dosage: '0,2 % (2 mg/ml)',
    formeGalenique: 'Collyre lubrifiant sans conservateur',
    classeTherapeutique: 'Substitut lacrymal / Sécheresse oculaire',
    compartmentIndex: 5,
    colonne: 2,
    regleParticuliere: 'Sans conservateur — Compatible lentilles — Espacer de 15 min après un autre collyre',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 3 à 5 fois par jour selon la gêne.',
    dureeEtRegles:
      'Compatible avec le port de lentilles de contact. Si flacon multidose, noter la date d’ouverture ; si unidose, jeter après usage. Toujours instiller en dernier (15 min après un autre collyre).',
    effetsIndesirables: 'Aucun effet indésirable notable.',
    phraseFr:
      '« Mettez 1 goutte 3 à 5 fois par jour dès que vos yeux chauffent ou sèchent, même avec vos lentilles. »',
    phraseDarija:
      '« Dir nqita 3 7tta l 5 marrat f n-nhar mlli t-7ess b l-3inin nachfin, wakha tkoun dayr l-lentilles. »',
    conseilComptoir: [
      'Hydrate efficacement la cornée grâce à l’acide hyaluronique à 0,2 %.',
      'Compatible avec tous les types de lentilles de contact.',
      'Espacer de 15 minutes après un collyre traitant.',
    ],
  },

  // Col. 3 · Ét. 5
  {
    id: 'collyre-pure',
    nomCommercial: 'Pure',
    dci: 'Hyaluronate de sodium',
    dosage: '0,2 %',
    formeGalenique: 'Collyre hydratant (Flacon & Unidoses sans conservateur)',
    classeTherapeutique: 'Substitut lacrymal sans conservateur',
    compartmentIndex: 5,
    colonne: 3,
    regleParticuliere: 'Sans conservateur — Unidose à jeter immédiatement / Flacon à dater à l’ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 3 à 4 fois par jour selon les besoins.',
    dureeEtRegles:
      'Compatible avec les lentilles de contact. Jeter l’unidose après utilisation ou noter la date d’ouverture sur le flacon. Espacer de 15 min avec un autre collyre.',
    effetsIndesirables: 'Aucun.',
    phraseFr:
      '« Instillez 1 goutte dans chaque œil 3 à 4 fois par jour pour hydrater l’œil sec sans conservateur. »',
    phraseDarija:
      '« Dir nqita f koul 3in 3 7tta l 4 marrat f n-nhar bach t-ratteb l-3in bla mawad 7afida. »',
    conseilComptoir: [
      'Formule pure sans conservateur adaptée aux yeux sensibles et porteurs de lentilles.',
      'Toujours appliquer 15 minutes après tout autre collyre.',
      'Jeter l’unidose ouverte immédiatement après l’instillation.',
    ],
  },
  {
    id: 'collyre-sophtal-0-1',
    nomCommercial: 'Sophtal 0,1 %',
    dci: 'Acide salicylique',
    dosage: '0,1 % (1 mg/ml)',
    formeGalenique: 'Collyre antiseptique en solution (10 ml)',
    classeTherapeutique: 'Antiseptique ophtalmique léger',
    compartmentIndex: 5,
    colonne: 3,
    regleParticuliere: 'Jeter 15 jours après ouverture — Retirer les lentilles souples avant instillation',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans l’œil irrité, 2 à 4 fois par jour pendant 5 à 7 jours.',
    dureeEtRegles:
      'Traitement d’appoint des irritations conjonctivales superficielles non graves. Jeter impérativement le flacon 15 jours après ouverture. Espacer de 15 min avec un autre collyre.',
    effetsIndesirables: 'Léger picotement passager.',
    phraseFr:
      '« Mettez 1 goutte 2 à 4 fois par jour pendant 5 à 7 jours pour désinfecter l’œil, et jetez le flacon après 15 jours. »',
    phraseDarija:
      '« Dir nqita 2 7tta l 4 marrat f n-nhar لمده 5 7tta l 7 iyam bach t-nqqih, w lou7 l-qer3a men be3d 15 youm. »',
    conseilComptoir: [
      'Laver l’œil au sérum physiologique 15 minutes avant d’instiller Sophtal.',
      'Consulter un médecin si des sécrétions purulentes apparaissent, si la douleur augmente ou si la vue baisse.',
      'Conservation limitée à 15 jours après ouverture.',
    ],
  },
  {
    id: 'collyre-systane-hydration',
    nomCommercial: 'Systane Hydration',
    dci: 'Hyaluronate de sodium + HP-Guar + PEG 400 + Propylène glycol',
    dosage: 'Formule double polymère hydratante',
    formeGalenique: 'Collyre lubrifiant (Flacon 10 ml)',
    classeTherapeutique: 'Substitut lacrymal haute rémanence',
    compartmentIndex: 5,
    colonne: 3,
    regleParticuliere: 'Bien agiter avant emploi — Se conserve 3 mois après ouverture — Compatible lentilles (version sans conservateur)',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans l’œil ou les yeux secs aussi souvent que nécessaire.',
    dureeEtRegles:
      'Bien agiter le flacon avant utilisation. Noter la date d’ouverture (se conserve jusqu’à 3 mois). Espacer de 15 minutes après tout autre collyre.',
    effetsIndesirables: 'Léger voile visuel très bref juste après la goutte.',
    phraseFr:
      '« Agitez le flacon et mettez 1 goutte dès que l’œil brûle ou tire ; il se conserve 3 mois après ouverture. »',
    phraseDarija:
      '« Harrek l-qer3a w dir nqita mlli t-7ess b l-3in nachfa wla kat-7req ; kat-bqa sal7a 3 chhour men be3d l-7ellan. »',
    conseilComptoir: [
      'Associe le HP-Guar et l’acide hyaluronique pour former un maillage protecteur durable sur la cornée.',
      'Bien agiter avant chaque instillation.',
      'Toujours instiller en dernier, 15 minutes après les autres collyres.',
    ],
  },
  {
    id: 'collyre-systane-ultra',
    nomCommercial: 'Systane Ultra',
    dci: 'Polyéthylène glycol 400 + Propylène glycol + HP-Guar',
    dosage: '0,4 % + 0,3 %',
    formeGalenique: 'Collyre lubrifiant oculaire (Flacon 10 ml)',
    classeTherapeutique: 'Substitut lacrymal / Sécheresse oculaire',
    compartmentIndex: 5,
    colonne: 3,
    regleParticuliere: 'Agiter avant emploi — Se conserve jusqu’à 3 à 6 mois après ouverture selon présentation',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans l’œil ou les yeux affectés selon les besoins dans la journée.',
    dureeEtRegles:
      'Agiter le flacon avant d’instiller. Peut être utilisé avant et après le port de lentilles (ou pendant avec la version sans conservateur). Espacer de 15 min avec un autre collyre.',
    effetsIndesirables: 'Troubles visuels très brefs à l’instillation.',
    phraseFr:
      '« Agitez bien avant de mettre 1 goutte dans chaque œil pour soulager rapidement les brûlures et picotements de sécheresse. »',
    phraseDarija:
      '« Harrek l-qer3a mzyan w dir nqita f koul 3in bach t-berred l-7riq w n-nchoufiya dghya. »',
    conseilComptoir: [
      'Action rapide sans flou durable, très appréciée pour le travail sur écran.',
      'Ne pas toucher l’embout avec les doigts ni les cils.',
      'Espacer de 15 minutes après tout autre collyre.',
    ],
  },

  // Col. 4 · Ét. 5
  {
    id: 'collyre-thealose',
    nomCommercial: 'Théalose',
    dci: 'Tréhalose + Hyaluronate de sodium',
    dosage: '3 % + 0,15 %',
    formeGalenique: 'Collyre en flacon ABAK sans conservateur (10 ml / 15 ml)',
    classeTherapeutique: 'Bioprotecteur osmoprotecteur & Lubrifiant oculaire',
    compartmentIndex: 5,
    colonne: 4,
    regleParticuliere: 'Flacon ABAK sans conservateur — Compatible lentilles — Se conserve 3 mois après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte dans chaque œil, 4 à 6 fois par jour.',
    dureeEtRegles:
      'Peut s’instiller directement sur les lentilles de contact. Se conserve 3 mois (90 jours) après ouverture grâce au filtre ABAK. Espacer de 10 à 15 min avec un autre collyre.',
    effetsIndesirables: 'Excellente tolérance (sans conservateur ni phosphate).',
    phraseFr:
      '« Mettez 1 goutte 4 à 6 fois par jour, même sur vos lentilles ; le flacon ABAK sans conservateur se garde 3 mois. »',
    phraseDarija:
      '« Dir nqita 4 7tta l 6 marrat f n-nhar wakha dayr l-lentilles ; had l-qer3a bla mawad 7afida kat-bqa sal7a 3 chhour. »',
    conseilComptoir: [
      'Le tréhalose protège les cellules de la cornée contre le dessèchement et le stress oxydatif.',
      'Référence incontournable des sécheresses oculaires modérées à sévères et post-chirurgie réfractive.',
      'Se conserve 3 mois après ouverture.',
    ],
  },

  // ===========================================================================
  // ÉTAGÈRE 6 — Lettres T à Z
  // ===========================================================================
  // Col. 1 · Ét. 6
  {
    id: 'collyre-tobrex-0-3',
    nomCommercial: 'Tobrex 0,3 %',
    dci: 'Tobramycine',
    dosage: '0,3 % (3 mg/ml)',
    formeGalenique: 'Collyre antibiotique en solution (5 ml)',
    classeTherapeutique: 'Antibiotique ophtalmique (Aminoside)',
    compartmentIndex: 6,
    colonne: 1,
    regleParticuliere: 'Ordonnance — Jeter 15 jours après ouverture — Pas de lentilles pendant toute l’infection',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: 'Adulte & Enfant > 1 an : 1 goutte dans l’œil atteint 3 à 4 fois par jour pendant 7 jours (jusqu’à toutes les 2 h les 2 premiers jours si infection sévère).',
    dureeEtRegles:
      'Toujours laver l’œil au sérum physiologique 15 minutes avant. Poursuivre les 7 jours complets même si l’œil n’est plus rouge. Jeter le flacon 15 jours après ouverture.',
    effetsIndesirables: 'Picotement ou prurit palpébral passager.',
    phraseFr:
      '« Lavez d’abord l’œil au sérum, puis mettez 1 goutte de Tobrex 3 à 4 fois par jour pendant 7 jours, et jetez le flacon à la fin. »',
    phraseDarija:
      '« Ghssel l-3in b s-sérum houwa l-louwel, w dir nqita dyal Tobrex 3 7tta l 4 marrat f n-nhar لمده 7 iyam, w lou7 l-qer3a mlli t-kemmel. »',
    conseilComptoir: [
      'Laver les sécrétions au sérum physiologique 15 minutes avant chaque goutte de Tobrex.',
      'Ne pas porter de lentilles de contact tant que l’infection n’est pas totalement guérie.',
      'Jeter le flacon 15 jours après ouverture (ne jamais le garder pour plus tard).',
    ],
  },
  {
    id: 'collyre-travatan',
    nomCommercial: 'Travatan',
    dci: 'Travoprost',
    dosage: '40 µg/ml (0,004 %)',
    formeGalenique: 'Collyre en solution (2,5 ml)',
    classeTherapeutique: 'Antiglaucomateux (Analogue des prostaglandines)',
    compartmentIndex: 6,
    colonne: 1,
    regleParticuliere: '1 seule goutte LE SOIR — Se conserve 28 jours après ouverture — Contre-indiqué pendant la grossesse',
    grossesse: 'Contre-indiqué',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 seule goutte dans l’œil ou les yeux atteints, 1 fois par jour LE SOIR.',
    dureeEtRegles:
      'Ne pas dépasser 1 goutte par jour. Comprimer le coin interne de l’œil 1 minute et essuyer la paupière pour éviter l’excédent sur la peau. Jeter 28 jours après ouverture.',
    effetsIndesirables: 'Rougeur oculaire, allongement et épaississement des cils, foncement progressif de l’iris.',
    phraseFr:
      '« Mettez 1 seule goutte chaque soir à heure fixe, appuyez 1 minute au coin de l’œil et changez de flacon tous les 28 jours. »',
    phraseDarija:
      '« Dir nqita w7da koul lila f nefs l-weqt, wrek دقيقه f l-qent dyal l-3in, w beddel l-qer3a koul 28 youm. »',
    conseilComptoir: [
      'Instillation unique le soir pour une efficacité optimale sur la pression intraoculaire.',
      'Espacer de 15 minutes si un second collyre est prescrit le soir.',
      'Jeter le flacon 28 jours après ouverture.',
    ],
    alerteVigilance:
      'Les femmes enceintes ou souhaitant le devenir ne doivent ni utiliser Travatan ni manipuler un flacon percé (absorption cutanée des prostaglandines).',
  },

  // Col. 2 · Ét. 6
  {
    id: 'collyre-visof',
    nomCommercial: 'Visof',
    dci: 'Ofloxacine',
    dosage: '0,3 % (3 mg/ml)',
    formeGalenique: 'Collyre antibiotique en solution (5 ml)',
    classeTherapeutique: 'Antibiotique ophtalmique (Fluoroquinolone)',
    compartmentIndex: 6,
    colonne: 2,
    regleParticuliere: 'Ordonnance — Jeter 15 jours après ouverture — Pas de lentilles pendant le traitement',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 à 2 gouttes dans l’œil infecté 4 fois par jour pendant 7 à 10 jours selon prescription.',
    dureeEtRegles:
      'Nettoyer l’œil au sérum physiologique 15 minutes avant. Respecter toute la durée du traitement (max 10 jours). Jeter le flacon 15 jours après ouverture.',
    effetsIndesirables: 'Sensation de brûlure brève ou photophobie légère.',
    phraseFr:
      '« Après lavage au sérum, mettez 1 goutte 4 fois par jour pendant toute la durée prescrite et jetez le flacon au bout de 15 jours. »',
    phraseDarija:
      '« Men be3d ma t-ghssel l-3in b s-sérum, dir nqita 4 marrat f n-nhar l-moudda kamla, w lou7 l-qer3a men be3d 15 youm. »',
    conseilComptoir: [
      'Fluoroquinolone ophtalmique active sur les conjonctivites bactériennes purulentes et kératites.',
      'Retirer les lentilles pendant toute la durée du traitement.',
      'Jeter le flacon 15 jours après ouverture.',
    ],
  },
  {
    id: 'collyre-vigamox',
    nomCommercial: 'Vigamox',
    dci: 'Moxifloxacine',
    dosage: '0,5 % (5 mg/ml)',
    formeGalenique: 'Collyre antibiotique en solution (5 ml)',
    classeTherapeutique: 'Antibiotique ophtalmique large spectre (Fluoroquinolone 4e génération)',
    compartmentIndex: 6,
    colonne: 2,
    regleParticuliere: 'Ordonnance — 3 fois par jour — Jeter à la fin du traitement (conservation max 28 j après ouverture)',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 goutte dans l’œil atteint, 3 fois par jour pendant 5 à 7 jours.',
    dureeEtRegles:
      'Laver l’œil au sérum physiologique 15 minutes avant. Ne pas porter de lentilles de contact. Jeter le flacon à la fin du traitement pour éviter toute auto-réutilisation.',
    effetsIndesirables: 'Irritation passagère, sécheresse oculaire légère.',
    phraseFr:
      '« Mettez 1 goutte 3 fois par jour (matin, midi et soir) pendant toute la durée prescrite, sans porter de lentilles. »',
    phraseDarija:
      '« Dir nqita 3 marrat f n-nhar (sba7, ghda w 3chiya) l-moudda kamla lli qal t-tbib, w ma t-dirch l-lentilles. »',
    conseilComptoir: [
      'Seulement 3 instillations par jour grâce à la bonne pénétration tissulaire de la moxifloxacine.',
      'Comprimer l’angle interne de l’œil 1 minute après la goutte.',
      'Espacer de 15 minutes avec tout autre collyre.',
    ],
  },
  {
    id: 'collyre-vismed',
    nomCommercial: 'Vismed',
    dci: 'Hyaluronate de sodium',
    dosage: '0,18 % (1,8 mg/ml)',
    formeGalenique: 'Hydrogel ophtalmique hypotonique en unidoses sans conservateur (20 unidoses)',
    classeTherapeutique: 'Substitut lacrymal hypotonique sans conservateur',
    compartmentIndex: 6,
    colonne: 2,
    regleParticuliere: 'Unidose sans conservateur à jeter immédiatement après usage — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans l’œil ou les yeux secs aussi souvent que nécessaire.',
    dureeEtRegles:
      'Formule hypotonique sans conservateur : corrige l’hyperosmolarité des larmes dans l’œil sec. Jeter l’unidose immédiatement après utilisation. Compatible lentilles.',
    effetsIndesirables: 'Aucun.',
    phraseFr:
      '« Mettez 1 à 2 gouttes dès que vos yeux piquent, même sur vos lentilles, et jetez l’unidose après utilisation. »',
    phraseDarija:
      '« Dir nqita wla jouj mlli t-7ess b l-3inin kay-7erqou, wakha dayr l-lentilles, w lou7 l-unidose mlli t-kemmel. »',
    conseilComptoir: [
      'Formule hypotonique riche en ions essentiels (calcium, magnésium, potassium) respectant la physiologie cornéenne.',
      'Compatible avec tous les types de lentilles.',
      'Jeter l’unidose immédiatement après usage et espacer de 15 min après un autre collyre.',
    ],
  },
  {
    id: 'collyre-vismed-multi',
    nomCommercial: 'Vismed Multi',
    dci: 'Hyaluronate de sodium',
    dosage: '0,18 % (1,8 mg/ml)',
    formeGalenique: 'Collyre en flacon multidose sans conservateur (10 ml)',
    classeTherapeutique: 'Substitut lacrymal hypotonique sans conservateur',
    compartmentIndex: 6,
    colonne: 2,
    regleParticuliere: 'Flacon multidose sans conservateur — Se conserve 3 mois après ouverture — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans chaque œil aussi souvent que nécessaire (3 à 6 fois par jour).',
    dureeEtRegles:
      'Se conserve 3 mois après la première ouverture. Compatible avec toutes les lentilles de contact. Espacer de 15 minutes après tout autre collyre.',
    effetsIndesirables: 'Aucun.',
    phraseFr:
      '« Ce flacon Vismed Multi sans conservateur s’utilise 3 à 6 fois par jour et se garde 3 mois après ouverture. »',
    phraseDarija:
      '« Had l-qer3a Vismed Multi bla mawad 7afida kat-ddar 3 7tta l 6 marrat f n-nhar w kat-bqa sal7a 3 chhour. »',
    conseilComptoir: [
      'Même formule hypotonique que Vismed unidoses, en flacon économique valable 3 mois.',
      'Compatible avec le port de lentilles.',
      'Toujours instiller en dernier, 15 minutes après un collyre traitant.',
    ],
  },
  {
    id: 'collyre-vismed-gel-multi',
    nomCommercial: 'Vismed Gel Multi',
    dci: 'Hyaluronate de sodium',
    dosage: '0,3 % (3 mg/ml)',
    formeGalenique: 'Hydrogel ophtalmique haute viscosité en flacon multidose sans conservateur (10 ml)',
    classeTherapeutique: 'Substitut lacrymal intensif (Sécheresse sévère)',
    compartmentIndex: 6,
    colonne: 2,
    regleParticuliere: 'Haute concentration 0,3 % sans conservateur — Se conserve 3 mois après ouverture — Compatible lentilles',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans chaque œil, 3 à 4 fois par jour et au coucher.',
    dureeEtRegles:
      'Dosage élevé (0,3 %) pour une lubrification prolongée jour et nuit sans figer les cils. Se conserve 3 mois après ouverture. Espacer de 15 min après un autre collyre.',
    effetsIndesirables: 'Bref voile visuel transitoire possible.',
    phraseFr:
      '« Mettez 1 goutte 3 à 4 fois par jour pour les sécheresses intenses ; ce gel fluide sans conservateur se garde 3 mois. »',
    phraseDarija:
      '« Dir nqita 3 7tta l 4 marrat f n-nhar l n-nchoufiya l-qwiya ; had l-gel bla mawad 7afida kay-bqa sale7 3 chhour. »',
    conseilComptoir: [
      'Concentration renforcée à 0,3 % d’acide hyaluronique pour les sécheresses oculaires sévères ou kératites sèches.',
      'Compatible avec les lentilles de contact et valable 3 mois après ouverture.',
      'Appliquer 15 minutes après tout autre collyre.',
    ],
  },

  // Col. 3 · Ét. 6
  {
    id: 'collyre-xibrom',
    nomCommercial: 'Xibrom',
    dci: 'Bromfénac',
    dosage: '0,9 mg/ml (0,09 %)',
    formeGalenique: 'Collyre en solution (5 ml)',
    classeTherapeutique: 'Anti-inflammatoire non stéroïdien (AINS) ophtalmique',
    compartmentIndex: 6,
    colonne: 3,
    regleParticuliere: 'Ordonnance — 1 goutte matin et soir (post-cataracte) — Se conserve 28 jours après ouverture',
    grossesse: 'Contre-indiqué',
    ordonnance: 'Ordonnance / Tableau A',
    posologie:
      'Chirurgie de la cataracte : 1 goutte dans l’œil opéré 2 fois par jour (matin et soir), en commençant le lendemain de l’opération pendant 2 semaines.',
    dureeEtRegles:
      'Ne pas porter de lentilles de contact. Si plusieurs collyres post-opératoires sont prescrits (antibiotique, corticoïde, larmes), espacer d’au moins 15 minutes. Jeter 28 j après ouverture.',
    effetsIndesirables: 'Sensation de corps étranger, légère irritation ou douleur oculaire.',
    phraseFr:
      '« Mettez 1 goutte matin et soir dans l’œil opéré pendant 2 semaines, en laissant 15 minutes avec vos autres collyres. »',
    phraseDarija:
      '« Dir nqita f s-sba7 w nqita f l-lil f l-3in lli فتحتي عليها لمده سيمانتين, w khlli 15 dqiqa binha w bin t-taqtirat l-khrin. »',
    conseilComptoir: [
      'AINS ophtalmique de référence après chirurgie de la cataracte avec seulement 2 prises par jour (matin et soir).',
      'Espacer impérativement de 15 minutes avec le collyre antibiotique/corticoïde post-opératoire.',
      'Jeter le flacon à la fin des 2 semaines de traitement (max 28 jours après ouverture).',
    ],
    alerteVigilance: 'Contre-indiqué au 3e trimestre de la grossesse et en cas d’allergie à l’aspirine / aux AINS.',
  },
  {
    id: 'collyre-xailin-ha',
    nomCommercial: 'Xailin HA',
    dci: 'Hyaluronate de sodium',
    dosage: '0,2 % (2 mg/ml)',
    formeGalenique: 'Collyre lubrifiant (Flacon 10 ml avec conservateur disparaissant au contact de l’œil)',
    classeTherapeutique: 'Substitut lacrymal / Sécheresse oculaire',
    compartmentIndex: 6,
    colonne: 3,
    regleParticuliere: 'Se conserve 28 jours après ouverture — Compatible lentilles — Espacer de 15 min entre 2 collyres',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 à 2 gouttes dans chaque œil, 2 à 4 fois par jour selon les besoins.',
    dureeEtRegles:
      'Le perborate de sodium se transforme en eau et oxygène au contact de l’œil (pas de conservateur résiduel sur la cornée). Jeter le flacon 28 jours après ouverture.',
    effetsIndesirables: 'Rare sensation de flou visuel très bref.',
    phraseFr:
      '« Mettez 1 à 2 gouttes 2 à 4 fois par jour contre la sécheresse oculaire, et jetez le flacon 28 jours après ouverture. »',
    phraseDarija:
      '« Dir nqita wla jouj 2 7tta l 4 marrat f n-nhar dedd n-nchoufiya dyal l-3in, w lou7 l-qer3a men be3d 28 youm. »',
    conseilComptoir: [
      'Utilisable avec les lentilles de contact.',
      'Toujours instiller en dernier, 15 minutes après tout autre collyre.',
      'Noter la date d’ouverture sur le flacon (conservation 28 jours).',
    ],
  },
  {
    id: 'collyre-zola',
    nomCommercial: 'Zola',
    dci: 'Dorzolamide (ou spécialité antiglaucomateuse apparentée)',
    dosage: '2 % (20 mg/ml)',
    formeGalenique: 'Collyre en solution',
    classeTherapeutique: 'Antiglaucomateux (Inhibiteur de l’anhydrase carbonique)',
    compartmentIndex: 6,
    colonne: 3,
    regleParticuliere: '(à vérifier) · Vérifier le nom exact sur la boîte — Conservation 28 jours après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 goutte dans l’œil atteint 2 à 3 fois par jour selon la prescription de l’ophtalmologue.',
    dureeEtRegles:
      'Appuyer 1 à 2 minutes sur le coin interne de l’œil après l’instillation. Espacer de 15 minutes avec tout autre collyre. Jeter 28 jours après ouverture.',
    effetsIndesirables: 'Goût amer dans la bouche après la goutte, léger picotement oculaire.',
    phraseFr:
      '« Instillez 1 goutte selon les horaires de l’ordonnance et appuyez 1 minute au coin interne de l’œil. »',
    phraseDarija:
      '« Dir nqita فالأوقات lli mktoubin f l-ordonnance w wrek دقيقه f l-qent dakhili dyal l-3in. »',
    conseilComptoir: [
      'Comprimer le canal lacrymal 1 minute après la goutte réduit le goût amer dans l’arrière-gorge.',
      'Espacer de 15 minutes avec tout autre collyre.',
      'Se conserve 28 jours après ouverture.',
    ],
  },

  // Col. 4 · Ét. 6
  {
    id: 'collyre-xolamol',
    nomCommercial: 'Xolamol',
    dci: 'Dorzolamide + Timolol',
    dosage: '20 mg/ml + 5 mg/ml',
    formeGalenique: 'Collyre en solution (5 ml)',
    classeTherapeutique: 'Antiglaucomateux combiné (Inhibiteur anhydrase carbonique + Bêta-bloquant)',
    compartmentIndex: 6,
    colonne: 4,
    regleParticuliere: 'Ordonnance — 1 goutte matin et soir — Contient un bêta-bloquant — Se conserve 28 jours après ouverture',
    grossesse: 'Contre-indiqué',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 goutte dans l’œil ou les yeux atteints, 2 fois par jour (matin et soir).',
    dureeEtRegles:
      'Comprimer le coin interne de l’œil pendant 2 minutes après chaque goutte (limite le passage du timolol dans le sang et le goût amer du dorzolamide). Jeter 28 j après ouverture.',
    effetsIndesirables: 'Goût amer, picotement oculaire, risque de bronchospasme ou bradycardie.',
    phraseFr:
      '« Mettez 1 goutte matin et soir, et appuyez 2 minutes au coin interne de l’œil juste après la goutte. »',
    phraseDarija:
      '« Dir nqita f s-sba7 w nqita f l-lil, w wrek jouj dqayeq f l-qent dakhili dyal l-3in moura t-taqtira. »',
    conseilComptoir: [
      'Appuyer 2 minutes sur l’angle interne de l’œil après l’instillation.',
      'Espacer de 15 minutes avec tout autre collyre.',
      'Remplacer le flacon tous les 28 jours après ouverture.',
    ],
    alerteVigilance:
      'Contre-indiqué chez l’asthmatique, BPCO sévère, bradycardie/BAV ou allergie sévère aux sulfamides.',
  },
  {
    id: 'collyre-zynot',
    nomCommercial: 'Zynot',
    dci: 'Spécialité ophtalmique',
    dosage: 'Standard',
    formeGalenique: 'Collyre en solution',
    classeTherapeutique: 'Collyre ophtalmique',
    compartmentIndex: 6,
    colonne: 4,
    regleParticuliere: '(à vérifier) · Vérifier la DCI exacte sur l’étui — Conservation 15 à 28 j après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: '1 goutte dans l’œil concerné selon la prescription ophtalmologique.',
    dureeEtRegles:
      'Ne pas toucher l’œil avec l’embout du flacon. Espacer de 15 minutes avec tout autre collyre et noter la date d’ouverture.',
    effetsIndesirables: 'Picotement léger possible à l’instillation.',
    phraseFr:
      '« Instillez 1 goutte selon l’ordonnance en espaçant de 15 minutes avec vos autres collyres. »',
    phraseDarija:
      '« Dir nqita kima mktoub f l-ordonnance w khlli 15 dqiqa binha w bin t-taqtirat l-khrin. »',
    conseilComptoir: [
      'Se laver les mains avant l’application.',
      'Espacer de 15 minutes entre deux collyres.',
      'Noter la date d’ouverture sur la boîte.',
    ],
  },
  {
    id: 'collyre-zalerg',
    nomCommercial: 'Zalerg',
    dci: 'Kétotifène (Hydrogénofumarate de kétotifène)',
    dosage: '0,25 mg/ml (0,025 %)',
    formeGalenique: 'Collyre antiallergique (Unidoses sans conservateur / Flacon)',
    classeTherapeutique: 'Antiallergique oculaire (Antihistaminique H1 d’action rapide)',
    compartmentIndex: 6,
    colonne: 4,
    regleParticuliere: '1 goutte matin et soir — Unidose à jeter immédiatement (ou flacon valable 28 j après ouverture)',
    grossesse: 'Prudence',
    ordonnance: 'Conseil / Libre',
    posologie: 'Adulte & Enfant > 3 ans : 1 goutte dans chaque œil, 2 fois par jour (matin et soir).',
    dureeEtRegles:
      'Laver l’œil au sérum physiologique 15 minutes avant pour éliminer les allergènes. Si présentation en unidoses : jeter l’unidose immédiatement après usage. Espacer de 15 min avec un autre collyre.',
    effetsIndesirables: 'Rare picotement ponctuel à l’instillation.',
    phraseFr:
      '« Mettez 1 goutte matin et soir dans chaque œil pour stopper rapidement les démangeaisons et rougeurs d’allergie. »',
    phraseDarija:
      '« Dir nqita f s-sba7 w nqita f l-lil f koul 3in bach t-7بس l-7ekka w l-7mouriya dyal l-7assassiya. »',
    conseilComptoir: [
      'Agit en quelques minutes sur le prurit oculaire allergique avec seulement 2 gouttes par jour (matin et soir).',
      'En unidoses sans conservateur : compatible avec les lentilles et à jeter immédiatement après ouverture.',
      'Rincer d’abord l’œil au sérum physiologique 15 minutes avant.',
    ],
  },

  // ===========================================================================
  // ÉTAGÈRE 7 (Plateau bas blanc) — Pommades & Gels Ophtalmiques en tubes
  // ===========================================================================
  // Col. 1 · Ét. 7
  {
    id: 'collyre-blephagel',
    nomCommercial: 'Bléphagel / Blepha',
    dci: 'Poloxamer 188 + PEG-90 + Carbomère (Gel stérile sans conservateur)',
    dosage: 'Tube 30 g (Pompe Steri-Free sans conservateur)',
    formeGalenique: 'Gel stérile hypoallergénique pour l’hygiène des paupières et des cils',
    classeTherapeutique: 'Hygiène palpébrale quotidienne (Blépharites, dysfonction meibomienne)',
    compartmentIndex: 7,
    colonne: 1,
    regleParticuliere: 'S’applique sur les PAUPIÈRES et CILS avec une compresse (ne pas mettre dans l’œil) — Sans rinçage — Valable 8 semaines',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Appliquer matin et soir sur une compresse pour nettoyer délicatement les paupières et la racine des cils.',
    dureeEtRegles:
      'Usage externe sur les paupières (ne pas instiller dans l’œil). Ne nécessite pas de rinçage. Utiliser une compresse différente pour chaque œil. Se conserve 8 semaines après ouverture.',
    effetsIndesirables: 'Aucun (formule stérile sans conservateur, sans alcool ni parfum).',
    phraseFr:
      '« Mettez une noisette de gel sur une compresse pour nettoyer les paupières et les cils matin et soir, sans mettre le gel dans l’œil. »',
    phraseDarija:
      '« Dir chwiya dyal l-gel fouq compresse w nqqi j-jfen w ch-chfar sba7 w 3chiya, bla ma t-dekhkhel l-gel وسط l-3in. »',
    conseilComptoir: [
      'Attention : Bléphagel est un gel nettoyant des paupières et cils, il ne s’applique pas dans l’œil mais sur une compresse.',
      'Lors de la première utilisation, pomper sur le côté hors compresse puis essuyer l’embout.',
      'Changer de compresse entre l’œil droit et l’œil gauche.',
    ],
  },

  // Col. 2 · Ét. 7
  {
    id: 'collyre-pommades-ophtalmiques-tubes-af',
    nomCommercial: 'Pommades ophtalmiques (tubes A–F)',
    dci: 'Framycétine + Dexaméthasone / Tobramycine (ex. Frakidex / Tobrex pommade)',
    dosage: 'Tube ophtalmique stérile 5 g',
    formeGalenique: 'Pommade ophtalmique en tube à canule fine',
    classeTherapeutique: 'Antibiotique ± Corticoïde ophtalmique en pommade',
    compartmentIndex: 7,
    colonne: 2,
    regleParticuliere: '(à vérifier) · Toujours appliquer EN DERNIER (le soir ou 15 min après les collyres) — Jeter 15 à 28 j après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie: 'Déposer un ruban de 1 cm de pommade dans le cul-de-sac conjonctival inférieur, 1 à 3 fois par jour (souvent le soir au coucher).',
    dureeEtRegles:
      'Toujours appliquer la pommade ophtalmique EN DERNIER, au moins 15 minutes après les collyres liquides. Ne pas toucher l’œil avec la canule. Jeter le tube 15 à 28 jours après ouverture.',
    effetsIndesirables: 'Vision floue marquée pendant 15 à 30 minutes après application (corps gras).',
    phraseFr:
      '« Tirez la paupière du bas et déposez un petit trait de pommade (1 cm), de préférence le soir car elle brouille la vue. »',
    phraseDarija:
      '« Jbed j-jfen t-te7tani w dir khtit sghir (1 cm) dyal l-pommade, men l-a7sen f l-lil 7it kat-debbeb ch-chouf. »',
    conseilComptoir: [
      'Une pommade ophtalmique se met toujours EN DERNIER, 15 minutes après tous les collyres liquides.',
      'Fermer doucement l’œil pendant 1 minute après avoir déposé le ruban de 1 cm pour que la pommade fonde et se répartisse.',
      'Jeter le tube à la fin du traitement (15 à 28 jours max après ouverture).',
    ],
  },

  // Col. 3 · Ét. 7
  {
    id: 'collyre-epigel',
    nomCommercial: 'Epigel',
    dci: 'Carbomère / Dexpanthénol',
    dosage: 'Tube 10 g',
    formeGalenique: 'Gel ophtalmique en tube',
    classeTherapeutique: 'Gel lubrifiant & cicatrisant cornéen',
    compartmentIndex: 7,
    colonne: 3,
    regleParticuliere: 'Toujours appliquer EN DERNIER (15 min après un collyre) — Se conserve 28 jours après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: '1 goutte de gel dans le cul-de-sac conjonctival inférieur, 3 à 4 fois par jour et le soir au coucher.',
    dureeEtRegles:
      'Retirer les lentilles de contact avant l’application. Appliquer 15 minutes après tout autre collyre liquide. Jeter le tube 28 jours après ouverture.',
    effetsIndesirables: 'Flou visuel transitoire pendant quelques minutes après la pose.',
    phraseFr:
      '« Mettez 1 goutte de gel 3 à 4 fois par jour et au coucher, toujours 15 minutes après vos collyres liquides. »',
    phraseDarija:
      '« Dir nqita men had l-gel 3 7tta l 4 marrat f n-nhar w qbel n-n3ass, dima 15 dqiqa moura t-taqtirat. »',
    conseilComptoir: [
      'Tenir le tube verticalement au-dessus de l’œil pour former une goutte régulière.',
      'Toujours appliquer en dernier après les collyres liquides.',
      'Se conserve 28 jours après ouverture.',
    ],
  },
  {
    id: 'collyre-vita-pos',
    nomCommercial: 'Vita-POS',
    dci: 'Palmitate de rétinol (Vitamine A)',
    dosage: '250 UI / g',
    formeGalenique: 'Pommade ophtalmique stérile sans conservateur (Tube 5 g)',
    classeTherapeutique: 'Pommade ophtalmique lubrifiante & cicatrisante (Nuit)',
    compartmentIndex: 7,
    colonne: 3,
    regleParticuliere: 'Sans conservateur — Idéal LE SOIR au coucher — Se conserve 6 mois après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Déposer un petit trait de pommade dans le cul-de-sac conjonctival inférieur, 1 fois par jour le soir au coucher (jusqu’à 3×/j si sécheresse sévère).',
    dureeEtRegles:
      'En raison de sa base grasse qui brouille temporairement la vue, privilégier l’application le soir au coucher. Ne pas utiliser pendant le port de lentilles. Se conserve 6 mois après ouverture.',
    effetsIndesirables: 'Vision floue passagère après l’application (normale pour une pommade grasse).',
    phraseFr:
      '« Mettez un petit trait de pommade Vita-POS le soir au coucher pour protéger vos yeux toute la nuit ; le tube se garde 6 mois. »',
    phraseDarija:
      '« Dir khtit sghir dyal Vita-POS f l-lil qbel ma t-n3ess bach t-7mi 3inik l-lil kamel ; t-tube kay-bqa sale7 6 chhour. »',
    conseilComptoir: [
      'Empêche les paupières de coller à la cornée au réveil (kératite sèche, érosion cornéenne récidivante).',
      'S’applique le soir juste avant de dormir (et toujours 15 à 30 minutes après tout collyre).',
      'Sans conservateur : se conserve jusqu’à 6 mois après ouverture.',
    ],
  },
  {
    id: 'collyre-xailin-night',
    nomCommercial: 'Xailin Night',
    dci: 'Paraffine blanche + Paraffine liquide + Alcools de lanoline',
    dosage: 'Tube 5 g sans conservateur',
    formeGalenique: 'Pommade ophtalmique lubrifiante de nuit (Tube 5 g)',
    classeTherapeutique: 'Lubrifiant oculaire nocturne sans conservateur',
    compartmentIndex: 7,
    colonne: 3,
    regleParticuliere: 'Application LE SOIR au coucher (brouille la vue) — Sans conservateur — Se conserve 28 jours après ouverture',
    grossesse: 'Autorisé',
    ordonnance: 'Conseil / Libre',
    posologie: 'Appliquer un mince ruban d’environ 1 cm dans chaque œil le soir au coucher.',
    dureeEtRegles:
      'Retirer les lentilles de contact avant d’appliquer la pommade. Appliquer en dernier, 30 minutes après tout autre collyre. Jeter le tube 28 jours après ouverture.',
    effetsIndesirables: 'Vision trouble après application (ne pas conduire après la pose).',
    phraseFr:
      '« Déposez un ruban de 1 cm dans la paupière inférieure le soir au coucher, après avoir retiré vos lentilles. »',
    phraseDarija:
      '« Dir khtit dyal 1 cm f j-jfen t-te7tani f l-lil qbel n-n3ass, men be3d ma t-7eyyed l-lentilles. »',
    conseilComptoir: [
      'Forme un bouclier lipidique protecteur contre le dessèchement nocturne (lagophtalmie, sécheresse sévère).',
      'À appliquer uniquement le soir au coucher, 15 à 30 minutes après les collyres.',
      'Jeter le tube 28 jours après ouverture.',
    ],
  },

  // Col. 4 · Ét. 7
  {
    id: 'collyre-virgan',
    nomCommercial: 'Virgan',
    dci: 'Ganciclovir',
    dosage: '1,5 mg/g (0,15 %)',
    formeGalenique: 'Gel ophtalmique en tube (5 g)',
    classeTherapeutique: 'Antiviral ophtalmique (Traitement des kératites herpétiques)',
    compartmentIndex: 7,
    colonne: 4,
    regleParticuliere: 'Ordonnance — 5 fois/j jusqu’à cicatrisation puis 3 fois/j pendant 7 jours — Jeter 28 jours après ouverture',
    grossesse: 'Prudence',
    ordonnance: 'Ordonnance / Tableau A',
    posologie:
      '1 goutte de gel 5 fois par jour jusqu’à réépithélialisation cornéenne complète, puis 1 goutte 3 fois par jour pendant 7 jours (durée max 21 jours).',
    dureeEtRegles:
      'Ne pas arrêter dès la disparition de la douleur : poursuivre 7 jours à 3 gouttes/jour après cicatrisation pour éviter la rechute herpétique. Pas de lentilles. Jeter 28 j après ouverture.',
    effetsIndesirables: 'Sensation de brûlure ou picotement bref, vision floue passagère.',
    phraseFr:
      '« Mettez 1 goutte de gel 5 fois par jour puis 3 fois par jour comme prescrit contre l’herpès oculaire, sans arrêter trop tôt. »',
    phraseDarija:
      '« Dir nqita men l-gel 5 marrat f n-nhar عاد 3 marrat f n-nhar kima qal t-tbib dedd l-herpès dyal l-3in, w ma t-7bessouch qbel l-weqt. »',
    conseilComptoir: [
      'Se laver soigneusement les mains avant et après chaque instillation (l’herpès oculaire est contagieux).',
      'Si un lubrifiant oculaire est associé, espacer de 15 minutes.',
      'Jeter le tube 28 jours après ouverture.',
    ],
    alerteVigilance:
      'En cas d’herpès cornéen, les collyres corticoïdes seuls (Frakidex, Maxidrol, Optipred) sont formellement contre-indiqués sans avis spécialisé.',
  },
];

export const COLLYRES_INVENTORY_MEDICATIONS: Medication[] = COLLYRES_SEEDS.map((item) => ({
  id: item.id,
  nomCommercial: item.nomCommercial,
  dci: item.dci,
  dosage: item.dosage,
  formeGalenique: item.formeGalenique,
  classeTherapeutique: item.classeTherapeutique,
  zoneId: 'collyres',
  emplacementExact: `Bloc Arrière-Gauche (Face Arrière) · Col. ${item.colonne} · Ét. ${item.compartmentIndex}`,
  furniture3dId: 'arriere-gauche-arriere',
  compartmentType: 'shelf',
  compartmentIndex: item.compartmentIndex,
  colonne: item.colonne,
  regleParticuliere: item.regleParticuliere,
  momentPrise: item.momentPrise ?? 'Indifférent',
  frigo: false,
  grossesse: item.grossesse,
  ordonnance: item.ordonnance,
  posologie: item.posologie,
  dureeEtRegles: item.dureeEtRegles,
  effetsIndesirables: item.effetsIndesirables,
  phraseComptoir: {
    fr: item.phraseFr,
    darija: item.phraseDarija,
  },
  conseilComptoir: item.conseilComptoir,
  questionsPatient: item.questionsPatient ?? [
    'Portez-vous des lentilles de contact ?',
    'Utilisez-vous un autre collyre en même temps (espacer de 15 minutes) ?',
  ],
  alerteVigilance: item.alerteVigilance,
}));
