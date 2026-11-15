export interface SeedProduct {
  name: string;
  description: string;
  priceCents: number;
  category: string;
  stock: number;
  emoji: string;
  color: string;
}

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    name: 'Studio Headphones',
    description:
      'Over-ear headphones with active noise cancelling and 30 hours of battery. Folds flat into the included case.',
    priceCents: 12900,
    category: 'Tech',
    stock: 25,
    emoji: '🎧',
    color: '#C9D8F0',
  },
  {
    name: 'Mechanical Keyboard',
    description:
      'Compact 75% layout with hot-swappable switches, an aluminium frame and a USB-C cable you can unplug.',
    priceCents: 8900,
    category: 'Tech',
    stock: 40,
    emoji: '⌨️',
    color: '#F3D9B1',
  },
  {
    name: 'Portable Speaker',
    description: 'Water-resistant Bluetooth speaker that fills a room, with 12 hours of playtime per charge.',
    priceCents: 5900,
    category: 'Tech',
    stock: 60,
    emoji: '🔊',
    color: '#D6EBD8',
  },
  {
    name: 'Ceramic Pour-Over Set',
    description: 'Hand-glazed dripper, carafe and two cups. Brews a clean cup in about three minutes.',
    priceCents: 4200,
    category: 'Home',
    stock: 35,
    emoji: '☕',
    color: '#F1D0C6',
  },
  {
    name: 'Linen Throw Blanket',
    description: 'Stonewashed linen that softens with every wash. 130 × 170 cm, fringed on two ends.',
    priceCents: 6800,
    category: 'Home',
    stock: 20,
    emoji: '🧣',
    color: '#E3D3EF',
  },
  {
    name: 'Adjustable Desk Lamp',
    description: 'Warm-to-cool LED lamp with three brightness steps and a weighted base that stays put.',
    priceCents: 5450,
    category: 'Home',
    stock: 30,
    emoji: '💡',
    color: '#F6EBB5',
  },
  {
    name: 'Canvas Daypack',
    description: 'Waxed canvas backpack with a padded 15-inch laptop sleeve and two side pockets for bottles.',
    priceCents: 7400,
    category: 'Carry',
    stock: 18,
    emoji: '🎒',
    color: '#CBE3DE',
  },
  {
    name: 'Insulated Water Bottle',
    description: 'Steel bottle that keeps drinks cold for 24 hours or hot for 12. Fits most cup holders.',
    priceCents: 2800,
    category: 'Carry',
    stock: 80,
    emoji: '🥤',
    color: '#D9E2F2',
  },
  {
    name: 'Everyday Sunglasses',
    description: 'Lightweight polarised lenses in a durable frame. Includes a hard case and cleaning cloth.',
    priceCents: 3900,
    category: 'Carry',
    stock: 50,
    emoji: '🕶️',
    color: '#F8D7D0',
  },
  {
    name: 'Cork Yoga Mat',
    description: 'Natural cork top that grips better when damp, on a 5 mm rubber base. Rolls up tight.',
    priceCents: 3600,
    category: 'Move',
    stock: 45,
    emoji: '🧘',
    color: '#DCEBC8',
  },
  {
    name: 'Trail Running Shoes',
    description: 'Grippy lugs, a rock plate and a roomy toe box for long days on uneven ground.',
    priceCents: 9800,
    category: 'Move',
    stock: 22,
    emoji: '👟',
    color: '#F9DDB9',
  },
  {
    name: 'Resistance Band Set',
    description: 'Five bands from light to heavy, with a door anchor, handles and a carry pouch.',
    priceCents: 1900,
    category: 'Move',
    stock: 100,
    emoji: '🏋️',
    color: '#D4D9F1',
  },
];

export const SEED_REVIEWERS = ['Amara K.', 'Daniel R.', 'Priya S.'];

/** [product index, reviewer index, rating, comment] */
export const SEED_REVIEWS: [number, number, number, string][] = [
  [0, 0, 5, 'Noise cancelling is excellent on the train and the battery really does last all week.'],
  [0, 1, 4, 'Comfortable for long sessions. The case is a little bulky but it protects them well.'],
  [1, 2, 5, 'Typing feels great out of the box and swapping switches took five minutes.'],
  [3, 0, 5, 'Makes a properly clean cup. The carafe pours without dripping.'],
  [3, 2, 4, 'Lovely glaze. Wish it came with filters, but it works well.'],
  [4, 1, 5, 'Soft, heavy enough to feel cosy, and it did not shrink in the wash.'],
  [6, 1, 4, 'Holds everything I carry daily. The canvas looks better with age.'],
  [7, 0, 5, 'Ice was still in it the next morning.'],
  [9, 2, 5, 'Grippy even when my hands are sweaty. The cork smell fades after a few days.'],
  [10, 1, 3, 'Great grip, but sizing runs half a size small. Order up.'],
];
