import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fruitsData, type Fruit } from '../src/stores/fruitsData';

type Axis =
  | 'sweet'
  | 'sour'
  | 'crisp'
  | 'soft'
  | 'juicy'
  | 'familiar'
  | 'novel'
  | 'social'
  | 'effort'
  | 'aesthetic'
  | 'bold'
  | 'seasonal'
  | 'playful'
  | 'warm';

const AXES: Axis[] = [
  'sweet',
  'sour',
  'crisp',
  'soft',
  'juicy',
  'familiar',
  'novel',
  'social',
  'effort',
  'aesthetic',
  'bold',
  'seasonal',
  'playful',
  'warm',
];

const WEIGHTS: Record<Axis, Record<string, number>> = {
  sweet: { Sweet: 1, 'Very Sweet': 1, Mellow: 0.45, Creamy: 0.35, Rich: 0.3 },
  sour: { Sour: 1, Tart: 0.95, Tangy: 0.8, Astringent: 0.75, Sharp: 0.55, Citrus: 0.45, Zesty: 0.4 },
  crisp: { Crisp: 1, Crunchy: 1, Firm: 0.7, Hard: 0.55, Pop: 0.4, Popping: 0.4, Gritty: 0.2 },
  soft: {
    Soft: 1,
    Tender: 0.75,
    Creamy: 0.65,
    Custardy: 0.85,
    Velvety: 0.75,
    Buttery: 0.6,
    Mushy: 0.5,
    Jammy: 0.5,
    Jelly: 0.45,
    Gelatinous: 0.4,
    Smooth: 0.3,
  },
  juicy: { Juicy: 1, Watery: 0.8, Pulpy: 0.6, Refreshing: 0.4, Hydration: 0.5, Gelatinous: 0.2 },
  familiar: {
    Classic: 1,
    Comforting: 0.85,
    Nostalgic: 0.8,
    Accessible: 0.7,
    Steady: 0.6,
    'Old-World': 0.65,
    Heritage: 0.55,
    Bountiful: 0.4,
    Handy: 0.4,
    Family: 0.4,
  },
  novel: {
    Exotic: 1,
    Wild: 0.9,
    Peculiar: 0.8,
    Quirky: 0.7,
    Surprising: 0.6,
    Mysterious: 0.6,
    Ancient: 0.4,
    Mythic: 0.4,
    Polarizing: 0.5,
    Misunderstood: 0.4,
  },
  social: {
    Social: 1,
    'Party Buffet': 0.8,
    Picnic: 0.55,
    Celebration: 0.75,
    'Family Gathering': 0.75,
    Feast: 0.65,
    BBQ: 0.45,
    Charcuterie: 0.4,
    'Cheese Board': 0.35,
    Festive: 0.55,
  },
  effort: {
    Seedy: 0.6,
    Spiky: 0.8,
    Fuzzy: 0.3,
    Hard: 0.4,
    Fibrous: 0.5,
    Gritty: 0.4,
    Sticky: 0.4,
    Hollow: 0.3,
    'Whole Bite': 0.2,
    Pickling: 0.3,
    'Slow Cook': 0.3,
    Handy: -0.6,
    Snack: -0.3,
    Juice: -0.2,
    Smoothie: -0.3,
  },
  aesthetic: {
    Elegant: 1,
    Refined: 0.8,
    'Jewel-like': 0.9,
    Luminous: 0.7,
    Showy: 0.7,
    'Artful Plating': 0.5,
    Sensual: 0.4,
    Royal: 0.6,
    Radiant: 0.6,
    Precious: 0.5,
  },
  bold: {
    Bold: 1,
    Intense: 0.9,
    Sharp: 0.6,
    Dramatic: 0.7,
    Polarizing: 0.7,
    Complex: 0.5,
    Rich: 0.5,
    Aromatic: 0.4,
    Musky: 0.5,
    Earthy: 0.4,
    Bitter: 0.6,
    Savory: 0.4,
    'Wine-like': 0.5,
  },
  seasonal: { Spring: 0.3, Summer: 0.4, Autumn: 0.4, Winter: 0.4, 'Year-round': -0.4 },
  playful: {
    Playful: 1,
    Fun: 0.8,
    Cheerful: 0.7,
    Joyful: 0.7,
    Childlike: 0.6,
    Quirky: 0.5,
    Surprising: 0.4,
  },
  warm: {
    Warm: 1,
    Comforting: 0.85,
    Nostalgic: 0.6,
    Healing: 0.7,
    Nourishing: 0.6,
    Gentle: 0.5,
    Calm: 0.4,
    Thoughtful: 0.5,
  },
};

function scoreFruit(fruit: Fruit): Record<Axis, number> {
  const scores = Object.fromEntries(AXES.map((axis) => [axis, 0])) as Record<Axis, number>;
  const add = (axis: Axis, tag: string) => {
    const weight = WEIGHTS[axis][tag];
    if (typeof weight === 'number') scores[axis] += weight;
  };
  for (const tag of [...fruit.flavorTags, ...fruit.textureTags, ...fruit.vibeTags, ...fruit.contextTags]) {
    for (const axis of AXES) add(axis, tag);
  }
  add('seasonal', fruit.season);
  if (['Pome', 'Stone Fruit', 'Citrus', 'Melon'].includes(fruit.category)) {
    scores.familiar += 0.2;
    scores.novel -= 0.1;
  }
  if (['Tropical', 'Exotic'].includes(fruit.category)) {
    scores.novel += 0.15;
    scores.familiar -= 0.1;
  }
  return scores;
}

const raw = fruitsData.map((fruit) => ({ id: fruit.id, scores: scoreFruit(fruit) }));
const maxima = Object.fromEntries(
  AXES.map((axis) => [axis, Math.max(...raw.map((item) => item.scores[axis]))])
) as Record<Axis, number>;
const minima = Object.fromEntries(
  AXES.map((axis) => [axis, Math.min(...raw.map((item) => item.scores[axis]))])
) as Record<Axis, number>;

const traits: Record<string, Record<Axis, number>> = {};
for (const { id, scores } of raw) {
  const vector = {} as Record<Axis, number>;
  for (const axis of AXES) {
    const span = maxima[axis] - minima[axis];
    vector[axis] = span > 0 ? Number(((scores[axis] - minima[axis]) / span).toFixed(3)) : 0.5;
  }
  traits[id] = vector;
}

const out = `const traits: any = ${JSON.stringify(traits)};\n\nexport default traits;\n`;
const path = join(process.cwd(), '..', 'api', '_data', 'report-data', 'traits.ts');
writeFileSync(path, out, 'utf8');
console.log('wrote', path, out.length, 'chars');
for (const id of ['apple', 'lemon', 'durian', 'peach']) {
  const vector = traits[id];
  const top = AXES.map((axis) => [axis, vector[axis]] as const).sort((a, b) => b[1] - a[1]).slice(0, 4);
  console.log(id, top);
}
