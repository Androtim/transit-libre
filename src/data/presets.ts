import { LineDirection, ServiceAlert, Stop, TransitLine, TransportMode } from '../types/transit';

export interface PresetCity {
  id: string;
  name: string;
  network: string;
  center: { lat: number; lng: number };
  lines: TransitLine[];
}

function makeLine(params: {
  id: string;
  shortName: string;
  longName: string;
  mode: TransportMode;
  color: string;
  operator: string;
  stops: Array<{ name: string; lat: number; lng: number }>;
  frequencyPeakMin: number;
  frequencyOffPeakMin: number;
  firstDepartureHour?: number;
  lastDepartureHour?: number;
  alert?: ServiceAlert;
}): TransitLine {
  const forwardStops: Stop[] = params.stops.map((s, idx) => ({
    id: `${params.id}-s-${idx}`,
    name: s.name,
    lat: s.lat,
    lng: s.lng
  }));

  const reverseStops: Stop[] = [...forwardStops].reverse().map((s, idx) => ({
    ...s,
    id: `${params.id}-sr-${idx}`
  }));

  const dir0: LineDirection = {
    id: `${params.id}-d0`,
    headsign: forwardStops[forwardStops.length - 1].name,
    stops: forwardStops,
    polyline: forwardStops.map((s) => ({ lat: s.lat, lng: s.lng })),
    frequencyPeakMin: params.frequencyPeakMin,
    frequencyOffPeakMin: params.frequencyOffPeakMin,
    firstDepartureHour: params.firstDepartureHour ?? 5,
    lastDepartureHour: params.lastDepartureHour ?? 24
  };

  const dir1: LineDirection = {
    id: `${params.id}-d1`,
    headsign: reverseStops[reverseStops.length - 1].name,
    stops: reverseStops,
    polyline: reverseStops.map((s) => ({ lat: s.lat, lng: s.lng })),
    frequencyPeakMin: params.frequencyPeakMin,
    frequencyOffPeakMin: params.frequencyOffPeakMin,
    firstDepartureHour: params.firstDepartureHour ?? 5,
    lastDepartureHour: params.lastDepartureHour ?? 24
  };

  return {
    id: params.id,
    shortName: params.shortName,
    longName: params.longName,
    mode: params.mode,
    color: params.color,
    operator: params.operator,
    directions: [dir0, dir1],
    alert: params.alert,
    source: 'preset'
  };
}

const AIX_LINES: TransitLine[] = [
  makeLine({
    id: 'aix-a',
    shortName: 'A',
    longName: 'Aixpress : Saint-Mitre ↔ Krypton',
    mode: 'bus',
    color: '#D52B1E',
    operator: 'Aix-en-Bus',
    frequencyPeakMin: 5,
    frequencyOffPeakMin: 8,
    stops: [
      { name: 'Saint-Mitre', lat: 43.5245, lng: 5.4148 },
      { name: 'Jas de Bouffan', lat: 43.5278, lng: 5.4246 },
      { name: 'Rotonde Bonaparte', lat: 43.5263, lng: 5.4454 },
      { name: 'Gare Routière', lat: 43.5226, lng: 5.4445 },
      { name: 'Mouret', lat: 43.5204, lng: 5.4488 },
      { name: 'Schuman / Facultés', lat: 43.5162, lng: 5.4494 },
      { name: 'Krypton P+R', lat: 43.5112, lng: 5.4461 }
    ]
  }),
  makeLine({
    id: 'aix-4',
    shortName: '4',
    longName: 'Val Saint-André ↔ Pôle d’Activités',
    mode: 'bus',
    color: '#0095DB',
    operator: 'Aix-en-Bus',
    frequencyPeakMin: 10,
    frequencyOffPeakMin: 15,
    stops: [
      { name: 'Val Saint-André', lat: 43.5174, lng: 5.4694 },
      { name: 'Malacrida', lat: 43.5218, lng: 5.4612 },
      { name: 'Rotonde Narvik', lat: 43.5261, lng: 5.4456 },
      { name: 'Gare SNCF', lat: 43.5228, lng: 5.4453 },
      { name: 'Pont de l’Arc', lat: 43.5094, lng: 5.4375 },
      { name: 'Pôle d’Activités', lat: 43.4852, lng: 5.3834 }
    ]
  }),
  makeLine({
    id: 'aix-5',
    shortName: '5',
    longName: 'Hôpital ↔ Les Hauts de Brunet',
    mode: 'bus',
    color: '#00814F',
    operator: 'Aix-en-Bus',
    frequencyPeakMin: 10,
    frequencyOffPeakMin: 15,
    stops: [
      { name: 'Centre Hospitalier', lat: 43.5349, lng: 5.4441 },
      { name: 'Pasteur', lat: 43.5316, lng: 5.4468 },
      { name: 'Rotonde Poste', lat: 43.5264, lng: 5.4466 },
      { name: 'Brossolette', lat: 43.5245, lng: 5.4519 },
      { name: 'Les Hauts de Brunet', lat: 43.5326, lng: 5.4682 }
    ]
  }),
  makeLine({
    id: 'aix-6',
    shortName: '6',
    longName: 'Margueride ↔ Val de l’Arc',
    mode: 'bus',
    color: '#8D3892',
    operator: 'Aix-en-Bus',
    frequencyPeakMin: 12,
    frequencyOffPeakMin: 15,
    stops: [
      { name: 'Margueride', lat: 43.5378, lng: 5.4242 },
      { name: 'Belges', lat: 43.5284, lng: 5.4418 },
      { name: 'La Rotonde', lat: 43.5263, lng: 5.4454 },
      { name: 'Roi René', lat: 43.5241, lng: 5.4525 },
      { name: 'Val de l’Arc', lat: 43.5144, lng: 5.4622 }
    ]
  }),
  makeLine({
    id: 'aix-50',
    shortName: '50',
    longName: 'Aix-en-Provence ↔ Marseille Saint-Charles',
    mode: 'bus',
    color: '#1F5AA6',
    operator: 'La Métropole Mobilité - LeCar',
    frequencyPeakMin: 5,
    frequencyOffPeakMin: 10,
    stops: [
      { name: 'Aix Gare Routière', lat: 43.5226, lng: 5.4445 },
      { name: 'Sous-Préfecture', lat: 43.5218, lng: 5.4469 },
      { name: 'Krypton', lat: 43.5112, lng: 5.4461 },
      { name: 'Marseille Saint-Charles', lat: 43.3027, lng: 5.3804 }
    ]
  })
];

const PARIS_LINES: TransitLine[] = [
  makeLine({
    id: 'paris-bus-27',
    shortName: '27',
    longName: 'Saint-Lazare ↔ Porte d’Ivry',
    mode: 'bus',
    color: '#0064B0',
    operator: 'RATP',
    frequencyPeakMin: 6,
    frequencyOffPeakMin: 10,
    stops: [
      { name: 'Gare Saint-Lazare', lat: 48.8763, lng: 2.3253 },
      { name: 'Opéra', lat: 48.8706, lng: 2.3324 },
      { name: 'Palais Royal', lat: 48.8635, lng: 2.3361 },
      { name: 'Châtelet', lat: 48.8584, lng: 2.347 },
      { name: 'Saint-Michel', lat: 48.8534, lng: 2.3439 },
      { name: 'Luxembourg', lat: 48.8463, lng: 2.3396 },
      { name: 'Place d’Italie', lat: 48.8313, lng: 2.3556 },
      { name: 'Porte d’Ivry', lat: 48.8216, lng: 2.3712 }
    ]
  }),
  makeLine({
    id: 'paris-bus-38',
    shortName: '38',
    longName: 'Porte de la Chapelle ↔ Porte d’Orléans',
    mode: 'bus',
    color: '#E3051C',
    operator: 'RATP',
    frequencyPeakMin: 5,
    frequencyOffPeakMin: 8,
    stops: [
      { name: 'Gare du Nord', lat: 48.8809, lng: 2.3553 },
      { name: 'Gare de l’Est', lat: 48.8763, lng: 2.3591 },
      { name: 'Strasbourg - Saint-Denis', lat: 48.8696, lng: 2.3543 },
      { name: 'Réaumur - Sébastopol', lat: 48.8662, lng: 2.3522 },
      { name: 'Châtelet', lat: 48.8586, lng: 2.3474 },
      { name: 'Cité - Palais de Justice', lat: 48.8555, lng: 2.3455 },
      { name: 'Saint-Michel', lat: 48.853, lng: 2.3442 },
      { name: 'Denfert-Rochereau', lat: 48.8339, lng: 2.3324 },
      { name: 'Porte d’Orléans', lat: 48.823, lng: 2.3257 }
    ],
    alert: {
      id: 'alert-38',
      severity: 'info',
      title: 'Trafic dense boulevard de Sébastopol',
      description: 'Léger ralentissement entre Strasbourg - Saint-Denis et Châtelet (+2 min).'
    }
  }),
  makeLine({
    id: 'paris-bus-63',
    shortName: '63',
    longName: 'Gare de Lyon ↔ Porte de la Muette',
    mode: 'bus',
    color: '#00814F',
    operator: 'RATP',
    frequencyPeakMin: 7,
    frequencyOffPeakMin: 12,
    stops: [
      { name: 'Gare de Lyon', lat: 48.8448, lng: 2.3735 },
      { name: 'Bastille', lat: 48.853, lng: 2.3692 },
      { name: 'Sully - Morland', lat: 48.8509, lng: 2.3623 },
      { name: 'Institut du Monde Arabe', lat: 48.8492, lng: 2.3566 },
      { name: 'Cluny - La Sorbonne', lat: 48.8511, lng: 2.3441 },
      { name: 'Saint-Germain-des-Prés', lat: 48.854, lng: 2.3333 },
      { name: 'Assemblée Nationale', lat: 48.861, lng: 2.3193 },
      { name: 'Trocadéro', lat: 48.8629, lng: 2.2873 }
    ]
  }),
  makeLine({
    id: 'paris-bus-72',
    shortName: '72',
    longName: 'Gare de Lyon ↔ Parc de Saint-Cloud',
    mode: 'bus',
    color: '#8D5E2A',
    operator: 'RATP',
    frequencyPeakMin: 8,
    frequencyOffPeakMin: 13,
    stops: [
      { name: 'Gare de Lyon', lat: 48.8443, lng: 2.374 },
      { name: 'Hôtel de Ville', lat: 48.8569, lng: 2.3518 },
      { name: 'Châtelet - Quai de Gesvres', lat: 48.8574, lng: 2.3478 },
      { name: 'Pont Neuf', lat: 48.8588, lng: 2.3413 },
      { name: 'Louvre - Rivoli', lat: 48.8606, lng: 2.3364 },
      { name: 'Concorde', lat: 48.8656, lng: 2.3212 },
      { name: 'Alma - Marceau', lat: 48.8648, lng: 2.3016 }
    ]
  }),
  makeLine({
    id: 'paris-bus-91',
    shortName: '91',
    longName: 'Bastille ↔ Montparnasse 2',
    mode: 'bus',
    color: '#D52B1E',
    operator: 'RATP',
    frequencyPeakMin: 6,
    frequencyOffPeakMin: 10,
    stops: [
      { name: 'Bastille', lat: 48.8531, lng: 2.369 },
      { name: 'Gare de Lyon', lat: 48.8449, lng: 2.3738 },
      { name: 'Gare d’Austerlitz', lat: 48.8423, lng: 2.3652 },
      { name: 'Les Gobelins', lat: 48.8362, lng: 2.3519 },
      { name: 'Port-Royal', lat: 48.8401, lng: 2.3371 },
      { name: 'Gare Montparnasse', lat: 48.8414, lng: 2.3208 }
    ]
  }),
  makeLine({
    id: 'paris-metro-1',
    shortName: 'M1',
    longName: 'La Défense ↔ Château de Vincennes',
    mode: 'metro',
    color: '#FFCD00',
    operator: 'RATP',
    frequencyPeakMin: 2,
    frequencyOffPeakMin: 4,
    lastDepartureHour: 25,
    stops: [
      { name: 'Charles de Gaulle - Étoile', lat: 48.8738, lng: 2.295 },
      { name: 'Concorde', lat: 48.8655, lng: 2.3214 },
      { name: 'Palais Royal - Musée du Louvre', lat: 48.8626, lng: 2.3358 },
      { name: 'Châtelet', lat: 48.8589, lng: 2.3471 },
      { name: 'Hôtel de Ville', lat: 48.8573, lng: 2.3514 },
      { name: 'Bastille', lat: 48.8532, lng: 2.3692 },
      { name: 'Gare de Lyon', lat: 48.8446, lng: 2.3735 },
      { name: 'Nation', lat: 48.8484, lng: 2.3958 }
    ]
  }),
  makeLine({
    id: 'paris-metro-4',
    shortName: 'M4',
    longName: 'Porte de Clignancourt ↔ Bagneux',
    mode: 'metro',
    color: '#B61E7E',
    operator: 'RATP',
    frequencyPeakMin: 3,
    frequencyOffPeakMin: 5,
    lastDepartureHour: 25,
    stops: [
      { name: 'Gare du Nord', lat: 48.8805, lng: 2.3551 },
      { name: 'Gare de l’Est', lat: 48.8767, lng: 2.3587 },
      { name: 'Réaumur - Sébastopol', lat: 48.8664, lng: 2.3522 },
      { name: 'Les Halles', lat: 48.8622, lng: 2.3469 },
      { name: 'Châtelet', lat: 48.8582, lng: 2.3474 },
      { name: 'Saint-Michel', lat: 48.8535, lng: 2.3442 },
      { name: 'Montparnasse - Bienvenüe', lat: 48.8422, lng: 2.3216 }
    ]
  }),
  makeLine({
    id: 'paris-metro-14',
    shortName: 'M14',
    longName: 'Saint-Denis Pleyel ↔ Aéroport d’Orly',
    mode: 'metro',
    color: '#62259D',
    operator: 'RATP',
    frequencyPeakMin: 2,
    frequencyOffPeakMin: 4,
    lastDepartureHour: 25,
    stops: [
      { name: 'Saint-Lazare', lat: 48.8755, lng: 2.3257 },
      { name: 'Madeleine', lat: 48.8699, lng: 2.3247 },
      { name: 'Pyramides', lat: 48.8668, lng: 2.3338 },
      { name: 'Châtelet', lat: 48.8588, lng: 2.3472 },
      { name: 'Gare de Lyon', lat: 48.8441, lng: 2.3742 },
      { name: 'Bercy', lat: 48.8404, lng: 2.3794 },
      { name: 'Bibliothèque François-Mitterrand', lat: 48.8297, lng: 2.3761 }
    ]
  }),
  makeLine({
    id: 'paris-tram-t3a',
    shortName: 'T3a',
    longName: 'Pont du Garigliano ↔ Porte de Vincennes',
    mode: 'tram',
    color: '#F27038',
    operator: 'RATP',
    frequencyPeakMin: 5,
    frequencyOffPeakMin: 8,
    stops: [
      { name: 'Porte d’Orléans', lat: 48.8232, lng: 2.3259 },
      { name: 'Cité Universitaire', lat: 48.8213, lng: 2.3388 },
      { name: 'Porte d’Italie', lat: 48.8189, lng: 2.36 },
      { name: 'Porte de Choisy', lat: 48.8195, lng: 2.3647 },
      { name: 'Porte d’Ivry', lat: 48.8214, lng: 2.371 },
      { name: 'Avenue de France', lat: 48.8255, lng: 2.3793 }
    ]
  })
];

const LYON_LINES: TransitLine[] = [
  makeLine({
    id: 'lyon-c3',
    shortName: 'C3',
    longName: 'Gare Saint-Paul ↔ Vaulx-en-Velin La Grappinière',
    mode: 'bus',
    color: '#E30613',
    operator: 'TCL',
    frequencyPeakMin: 5,
    frequencyOffPeakMin: 8,
    stops: [
      { name: 'Gare Saint-Paul', lat: 45.766, lng: 4.8271 },
      { name: 'Hôtel de Ville - Louis Pradel', lat: 45.7676, lng: 4.8362 },
      { name: 'Cordeliers', lat: 45.7631, lng: 4.836 },
      { name: 'Saxe - Lafayette', lat: 45.7618, lng: 4.8473 },
      { name: 'Halles Paul Bocuse', lat: 45.7629, lng: 4.8511 },
      { name: 'Gare Part-Dieu Vivier Merle', lat: 45.7606, lng: 4.8593 }
    ]
  }),
  makeLine({
    id: 'lyon-c13',
    shortName: 'C13',
    longName: 'Grange Blanche ↔ Montessuy Gutenberg',
    mode: 'bus',
    color: '#0072BC',
    operator: 'TCL',
    frequencyPeakMin: 7,
    frequencyOffPeakMin: 11,
    stops: [
      { name: 'Grange Blanche', lat: 45.7434, lng: 4.8789 },
      { name: 'Part-Dieu Jules Favre', lat: 45.7624, lng: 4.8576 },
      { name: 'Cordeliers', lat: 45.7634, lng: 4.8364 },
      { name: 'Hôtel de Ville', lat: 45.7675, lng: 4.8357 },
      { name: 'Croix-Rousse', lat: 45.7745, lng: 4.8318 }
    ]
  }),
  makeLine({
    id: 'lyon-metro-a',
    shortName: 'MA',
    longName: 'Perrache ↔ Vaulx-en-Velin La Soie',
    mode: 'metro',
    color: '#E5007D',
    operator: 'TCL',
    frequencyPeakMin: 3,
    frequencyOffPeakMin: 5,
    stops: [
      { name: 'Perrache', lat: 45.7485, lng: 4.8257 },
      { name: 'Ampère - Victor Hugo', lat: 45.7529, lng: 4.8292 },
      { name: 'Bellecour', lat: 45.7579, lng: 4.8323 },
      { name: 'Cordeliers', lat: 45.7632, lng: 4.8358 },
      { name: 'Hôtel de Ville - Louis Pradel', lat: 45.7674, lng: 4.8361 },
      { name: 'Foch', lat: 45.7689, lng: 4.8442 },
      { name: 'Charpennes', lat: 45.7706, lng: 4.8632 }
    ]
  }),
  makeLine({
    id: 'lyon-metro-b',
    shortName: 'MB',
    longName: 'Charpennes ↔ Saint-Genis-Laval',
    mode: 'metro',
    color: '#0072BB',
    operator: 'TCL',
    frequencyPeakMin: 3,
    frequencyOffPeakMin: 5,
    stops: [
      { name: 'Charpennes', lat: 45.7706, lng: 4.8632 },
      { name: 'Brotteaux', lat: 45.7669, lng: 4.8594 },
      { name: 'Gare Part-Dieu', lat: 45.7606, lng: 4.8588 },
      { name: 'Place Guichard', lat: 45.7586, lng: 4.849 },
      { name: 'Saxe - Gambetta', lat: 45.754, lng: 4.8469 },
      { name: 'Jean Macé', lat: 45.7459, lng: 4.8427 }
    ]
  }),
  makeLine({
    id: 'lyon-tram-t1',
    shortName: 'T1',
    longName: 'Debourg ↔ IUT Feyssine',
    mode: 'tram',
    color: '#8D3892',
    operator: 'TCL',
    frequencyPeakMin: 5,
    frequencyOffPeakMin: 8,
    stops: [
      { name: 'Confluence', lat: 45.7418, lng: 4.8194 },
      { name: 'Perrache', lat: 45.7486, lng: 4.826 },
      { name: 'Quai Claude Bernard', lat: 45.7512, lng: 4.8368 },
      { name: 'Guillotière', lat: 45.7552, lng: 4.8421 },
      { name: 'Gare Part-Dieu Vivier Merle', lat: 45.7603, lng: 4.8587 }
    ]
  })
];

const MARSEILLE_LINES: TransitLine[] = [
  makeLine({
    id: 'mrs-bus-83',
    shortName: '83',
    longName: 'Mucem Saint-Jean ↔ Métro Rond-Point du Prado',
    mode: 'bus',
    color: '#0081C9',
    operator: 'RTM',
    frequencyPeakMin: 8,
    frequencyOffPeakMin: 12,
    stops: [
      { name: 'Mucem Saint-Jean', lat: 43.2966, lng: 5.3612 },
      { name: 'Vieux-Port', lat: 43.2952, lng: 5.374 },
      { name: 'Pharo', lat: 43.2932, lng: 5.3583 },
      { name: 'Catalans', lat: 43.2903, lng: 5.3556 },
      { name: 'Corniche Kennedy', lat: 43.279, lng: 5.3627 },
      { name: 'Plages du Prado', lat: 43.2624, lng: 5.3765 },
      { name: 'Rond-Point du Prado', lat: 43.2708, lng: 5.3924 }
    ]
  }),
  makeLine({
    id: 'mrs-bus-21',
    shortName: '21',
    longName: 'Canebière Bourse ↔ Luminy',
    mode: 'bus',
    color: '#E30613',
    operator: 'RTM',
    frequencyPeakMin: 6,
    frequencyOffPeakMin: 10,
    stops: [
      { name: 'Canebière Bourse', lat: 43.2965, lng: 5.3752 },
      { name: 'Préfecture', lat: 43.2912, lng: 5.3802 },
      { name: 'Castellane', lat: 43.2856, lng: 5.3834 },
      { name: 'Périer', lat: 43.2782, lng: 5.3881 },
      { name: 'Rond-Point du Prado', lat: 43.2709, lng: 5.3925 }
    ]
  }),
  makeLine({
    id: 'mrs-m1',
    shortName: 'M1',
    longName: 'La Rose ↔ La Fourragère',
    mode: 'metro',
    color: '#006AB3',
    operator: 'RTM',
    frequencyPeakMin: 4,
    frequencyOffPeakMin: 6,
    stops: [
      { name: 'Réformés - Canebière', lat: 43.3005, lng: 5.3859 },
      { name: 'Saint-Charles', lat: 43.3027, lng: 5.3804 },
      { name: 'Colbert', lat: 43.2983, lng: 5.3749 },
      { name: 'Vieux-Port', lat: 43.2953, lng: 5.3741 },
      { name: 'Estrangin - Préfecture', lat: 43.2908, lng: 5.3788 },
      { name: 'Castellane', lat: 43.2855, lng: 5.3836 }
    ]
  }),
  makeLine({
    id: 'mrs-t2',
    shortName: 'T2',
    longName: 'Arenc Le Silo ↔ La Blancarde',
    mode: 'tram',
    color: '#F39200',
    operator: 'RTM',
    frequencyPeakMin: 5,
    frequencyOffPeakMin: 8,
    stops: [
      { name: 'Joliette', lat: 43.3046, lng: 5.3672 },
      { name: 'République Dames', lat: 43.3009, lng: 5.3702 },
      { name: 'Sadi Carnot', lat: 43.2983, lng: 5.3724 },
      { name: 'Belsunce Alcazar', lat: 43.2974, lng: 5.3765 },
      { name: 'Canebière Garibaldi', lat: 43.2981, lng: 5.3812 },
      { name: 'Réformés Canebière', lat: 43.3004, lng: 5.3859 }
    ]
  })
];

const TOULOUSE_LINES: TransitLine[] = [
  makeLine({
    id: 'tls-l1',
    shortName: 'L1',
    longName: 'Sept Deniers ↔ Fonsegrives Entiore',
    mode: 'bus',
    color: '#E30613',
    operator: 'Tisséo',
    frequencyPeakMin: 6,
    frequencyOffPeakMin: 9,
    stops: [
      { name: 'Ponts Jumeaux', lat: 43.6114, lng: 1.4227 },
      { name: 'Compans-Caffarelli', lat: 43.6104, lng: 1.4342 },
      { name: 'Jeanne d’Arc', lat: 43.6085, lng: 1.4457 },
      { name: 'Jean Jaurès', lat: 43.6056, lng: 1.4488 },
      { name: 'François Verdier', lat: 43.5999, lng: 1.4521 },
      { name: 'Côte Pavée', lat: 43.5947, lng: 1.4648 }
    ]
  }),
  makeLine({
    id: 'tls-l9',
    shortName: 'L9',
    longName: 'Empalot ↔ L’Union Grande Borde',
    mode: 'bus',
    color: '#00814F',
    operator: 'Tisséo',
    frequencyPeakMin: 7,
    frequencyOffPeakMin: 10,
    stops: [
      { name: 'Empalot', lat: 43.5801, lng: 1.4418 },
      { name: 'Saint-Michel', lat: 43.5869, lng: 1.4465 },
      { name: 'Palais de Justice', lat: 43.5924, lng: 1.4446 },
      { name: 'Carmes', lat: 43.5977, lng: 1.4451 },
      { name: 'Jean Jaurès', lat: 43.6056, lng: 1.4488 },
      { name: 'Marengo - SNCF', lat: 43.6109, lng: 1.4547 }
    ]
  }),
  makeLine({
    id: 'tls-ma',
    shortName: 'MA',
    longName: 'Basso Cambo ↔ Balma-Gramont',
    mode: 'metro',
    color: '#DB0032',
    operator: 'Tisséo',
    frequencyPeakMin: 3,
    frequencyOffPeakMin: 5,
    stops: [
      { name: 'Saint-Cyprien République', lat: 43.598, lng: 1.4321 },
      { name: 'Esquirol', lat: 43.6003, lng: 1.4441 },
      { name: 'Capitole', lat: 43.6044, lng: 1.4443 },
      { name: 'Jean Jaurès', lat: 43.6056, lng: 1.4488 },
      { name: 'Marengo - SNCF', lat: 43.611, lng: 1.4547 }
    ]
  }),
  makeLine({
    id: 'tls-mb',
    shortName: 'MB',
    longName: 'Borderouge ↔ Ramonville',
    mode: 'metro',
    color: '#F5C400',
    operator: 'Tisséo',
    frequencyPeakMin: 3,
    frequencyOffPeakMin: 5,
    stops: [
      { name: 'Compans-Caffarelli', lat: 43.6105, lng: 1.4352 },
      { name: 'Jeanne d’Arc', lat: 43.6085, lng: 1.4455 },
      { name: 'Jean Jaurès', lat: 43.6056, lng: 1.4488 },
      { name: 'François Verdier', lat: 43.6001, lng: 1.4522 },
      { name: 'Carmes', lat: 43.5978, lng: 1.4452 },
      { name: 'Palais de Justice', lat: 43.5924, lng: 1.4446 }
    ]
  })
];

const MONTREAL_LINES: TransitLine[] = [
  makeLine({
    id: 'mtl-24',
    shortName: '24',
    longName: 'Sherbrooke',
    mode: 'bus',
    color: '#0072CE',
    operator: 'STM',
    frequencyPeakMin: 6,
    frequencyOffPeakMin: 10,
    stops: [
      { name: 'Atwater / Sherbrooke', lat: 45.4926, lng: -73.5861 },
      { name: 'Peel / Sherbrooke', lat: 45.5016, lng: -73.5764 },
      { name: 'McGill / Sherbrooke', lat: 45.5046, lng: -73.5734 },
      { name: 'Saint-Laurent / Sherbrooke', lat: 45.5114, lng: -73.5681 },
      { name: 'Berri / Sherbrooke', lat: 45.5169, lng: -73.5637 },
      { name: 'Parc Lafontaine', lat: 45.5236, lng: -73.5608 }
    ]
  }),
  makeLine({
    id: 'mtl-80',
    shortName: '80',
    longName: 'Avenue du Parc',
    mode: 'bus',
    color: '#0072CE',
    operator: 'STM',
    frequencyPeakMin: 5,
    frequencyOffPeakMin: 9,
    stops: [
      { name: 'Place-des-Arts', lat: 45.5082, lng: -73.5685 },
      { name: 'Parc / Sherbrooke', lat: 45.5096, lng: -73.5721 },
      { name: 'Parc / Des Pins', lat: 45.5137, lng: -73.5784 },
      { name: 'Parc / Mont-Royal', lat: 45.5184, lng: -73.5884 },
      { name: 'Parc / Laurier', lat: 45.5218, lng: -73.5964 }
    ]
  }),
  makeLine({
    id: 'mtl-747',
    shortName: '747',
    longName: 'YUL Aéroport Montréal-Trudeau ↔ Gare d’autocars',
    mode: 'bus',
    color: '#009E49',
    operator: 'STM',
    frequencyPeakMin: 10,
    frequencyOffPeakMin: 15,
    stops: [
      { name: 'Gare d’autocars / Berri-UQAM', lat: 45.5162, lng: -73.5612 },
      { name: 'René-Lévesque / Jeanne-Mance', lat: 45.5059, lng: -73.5633 },
      { name: 'René-Lévesque / Mansfield', lat: 45.5008, lng: -73.5688 },
      { name: 'Lionel-Groulx', lat: 45.4829, lng: -73.5799 }
    ]
  }),
  makeLine({
    id: 'mtl-verte',
    shortName: 'Verte',
    longName: 'Angrignon ↔ Honoré-Beaugrand',
    mode: 'metro',
    color: '#009E49',
    operator: 'STM',
    frequencyPeakMin: 3,
    frequencyOffPeakMin: 5,
    stops: [
      { name: 'Atwater', lat: 45.4898, lng: -73.5859 },
      { name: 'Guy-Concordia', lat: 45.4955, lng: -73.5795 },
      { name: 'Peel', lat: 45.5008, lng: -73.5749 },
      { name: 'McGill', lat: 45.504, lng: -73.5716 },
      { name: 'Place-des-Arts', lat: 45.5082, lng: -73.5685 },
      { name: 'Berri-UQAM', lat: 45.5153, lng: -73.5611 }
    ]
  }),
  makeLine({
    id: 'mtl-orange',
    shortName: 'Orange',
    longName: 'Côte-Vertu ↔ Montmorency',
    mode: 'metro',
    color: '#F37021',
    operator: 'STM',
    frequencyPeakMin: 3,
    frequencyOffPeakMin: 5,
    stops: [
      { name: 'Bonaventure', lat: 45.4981, lng: -73.5671 },
      { name: 'Square-Victoria–OACI', lat: 45.5022, lng: -73.5612 },
      { name: 'Place-d’Armes', lat: 45.5056, lng: -73.5597 },
      { name: 'Champ-de-Mars', lat: 45.5101, lng: -73.5565 },
      { name: 'Berri-UQAM', lat: 45.5153, lng: -73.5611 },
      { name: 'Sherbrooke', lat: 45.5189, lng: -73.5691 }
    ]
  })
];

export const PRESET_CITIES: PresetCity[] = [
  {
    id: 'aix',
    name: 'Aix-en-Provence',
    network: 'Aix-en-Bus / La Métropole Mobilité',
    center: { lat: 43.5263, lng: 5.4454 },
    lines: AIX_LINES
  },
  {
    id: 'paris',
    name: 'Paris',
    network: 'RATP / IDFM',
    center: { lat: 48.8566, lng: 2.3522 },
    lines: PARIS_LINES
  },
  {
    id: 'lyon',
    name: 'Lyon',
    network: 'TCL',
    center: { lat: 45.7615, lng: 4.8357 },
    lines: LYON_LINES
  },
  {
    id: 'marseille',
    name: 'Marseille',
    network: 'RTM',
    center: { lat: 43.2965, lng: 5.3698 },
    lines: MARSEILLE_LINES
  },
  {
    id: 'toulouse',
    name: 'Toulouse',
    network: 'Tisséo',
    center: { lat: 43.6047, lng: 1.4442 },
    lines: TOULOUSE_LINES
  },
  {
    id: 'montreal',
    name: 'Montréal',
    network: 'STM',
    center: { lat: 45.5088, lng: -73.5673 },
    lines: MONTREAL_LINES
  }
];
