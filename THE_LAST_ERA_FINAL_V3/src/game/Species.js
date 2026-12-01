/**
 * Research database entries. Every factual line is either well established in
 * palaeontology or explicitly marked "(inferred)" / "classification incomplete".
 * The expedition's temporal-anomaly note is fiction, and is labelled as such.
 */
export const SPECIES = {
  trex: {
    id: 'trex',
    name: 'Tyrannosaurus rex',
    code: 'TR-01',
    kind: 'Predator · theropod dinosaur',
    period: 'Late Cretaceous, about 68–66 million years ago (western North America)',
    diet: 'Carnivore. Evidence supports both hunting and scavenging.',
    habitat: 'Lowland forest and river plains (inferred from fossil sites)',
    behavior: 'Apex predator. Binocular vision and a strong sense of smell suggest it located prey by sight and scent (inferred).',
    threat: 'EXTREME',
    fact: 'Adult skulls reached about 1.5 m long, with a bite built for crushing bone.',
  },
  tarbosaurus: {
    id: 'tarbosaurus',
    name: 'Tarbosaurus bataar',
    code: 'TB-02',
    kind: 'Predator · tyrannosaurid',
    period: 'Late Cretaceous, about 70–66 million years ago (Mongolia)',
    diet: 'Carnivore.',
    habitat: 'Floodplain environments (inferred from fossil sites)',
    behavior: 'Territorial predator. Likely hunted alone (inferred).',
    threat: 'HIGH',
    fact: 'A close relative of Tyrannosaurus rex, with a deep skull and very short arms.',
  },
  kentrosaurus: {
    id: 'kentrosaurus',
    name: 'Kentrosaurus aethiopicus',
    code: 'KE-03',
    kind: 'Herbivore · stegosaurian',
    period: 'Late Jurassic, about 155–150 million years ago (East Africa)',
    diet: 'Herbivore. Probably fed on low-growing plants (inferred).',
    habitat: 'Seasonal woodland and floodplain (inferred)',
    behavior: 'Defensive. Spines on the back and tail make a close approach costly.',
    threat: 'MODERATE (defends itself)',
    fact: 'Its name means "pointed lizard", after the spines along its back and tail.',
  },
  mammoth: {
    id: 'mammoth',
    name: 'Woolly mammoth',
    code: 'MA-04',
    kind: 'Herbivore · proboscidean',
    period: 'Late Pleistocene. The last known populations lived about 4,000 years ago.',
    diet: 'Herbivore. Grazed on grasses, sedges and other low plants.',
    habitat: 'Cold open grassland and steppe',
    behavior: 'Grazing herd animal. Avoids conflict and retreats when pressed.',
    threat: 'LOW (avoids conflict)',
    fact: 'A dense woolly coat and small ears helped it live in cold climates.',
  },
  'ice-age-big-cat': {
    id: 'ice-age-big-cat',
    name: 'Pleistocene big cat',
    code: 'FE-05',
    kind: 'Predator · felid (classification incomplete)',
    period: 'Late Pleistocene (Ice Age)',
    diet: 'Carnivore. Felids are obligate carnivores.',
    habitat: 'Dense cover along the edges of open ground (inferred)',
    behavior: 'Stalker. Waits in cover and closes the distance quickly (inferred).',
    threat: 'HIGH (stalker)',
    fact: 'Field note: skull comparison is incomplete. Do not publish a species name yet.',
  },
  pterodactyl: {
    id: 'pterodactyl',
    name: 'Pterosaur (flying reptile)',
    code: 'PT-06',
    kind: 'Flyer · pterosaur (not a dinosaur)',
    period: 'Late Triassic to the end of the Cretaceous (about 228–66 million years ago)',
    diet: 'Varies by species: fish, insects, small animals.',
    habitat: 'Coastal and inland skies, roosting near cliffs and water (varies)',
    behavior: 'Soars on air currents. Makes low passes over open ground.',
    threat: 'LOW to people (avoid low passes)',
    fact: 'Pterosaurs were reptiles closely related to dinosaurs, but they were not dinosaurs.',
  },
  archaeopteryx: {
    id: 'archaeopteryx',
    name: 'Archaeopteryx',
    code: 'AR-07',
    kind: 'Flyer · feathered theropod',
    period: 'Late Jurassic, about 150 million years ago (Europe)',
    diet: 'Probably insects and small animals (inferred).',
    habitat: 'Wooded islands and lagoon edges (inferred)',
    behavior: 'Flits between perches. Wary of larger animals.',
    threat: 'NONE (flees)',
    fact: 'Had feathers and teeth, combining bird and dinosaur features.',
  },
};

/** Shared anomaly line shown on every full research entry. */
export const ANOMALY_NOTE =
  'TEMPORAL ANOMALY (expedition note): this animal appears alongside species from other geological periods. No fossil record supports that.';

/** Ordering used by the research database and the map legend. */
export const SPECIES_ORDER = ['trex', 'tarbosaurus', 'kentrosaurus', 'mammoth', 'ice-age-big-cat', 'pterodactyl', 'archaeopteryx'];

export const THREAT_CLASS = (text = '') => {
  if (/EXTREME|HIGH/.test(text)) return 'high';
  if (/MODERATE|LOW/.test(text)) return 'mid';
  return 'none';
};
