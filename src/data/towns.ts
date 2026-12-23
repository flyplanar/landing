/**
 * Towns the app lists on the left of a Paris to Nice flight, straight from its own data (GeoNames)
 * and its own function: kilometres flown when it is abeam, distance from the route, height. Only
 * those that the mountains leave in sight.
 */
export interface Town {
  name: { fr: string; en: string };
  along: number;
  left: number;
  heightKm: number;
  /** Kilometre of the flight from which no mountain hides it. */
  from?: number;
}

const same = (name: string) => ({ fr: name, en: name });

export const TOWNS: readonly Town[] = [
  { name: { fr: 'Genève', en: 'Geneva' }, along: 407, left: 67, heightKm: 0.38 },
  { name: same('Annecy'), along: 435.5, left: 49, heightKm: 0.45 },
  { name: same('Aix-les-Bains'), along: 446, left: 23, heightKm: 0.24 },
  { name: same('Chambéry'), along: 459.3, left: 17, heightKm: 0.27 },
  { name: same('Saluzzo'), along: 609.4, left: 73, heightKm: 0.34, from: 584 },
  { name: same('Cuneo'), along: 636.7, left: 63, heightKm: 0.53 },
];

/** The lights of the coast, on the way down. */
export const COAST: readonly Town[] = [
  { name: same('Monaco'), along: 694.8, left: 18, heightKm: 0.03 },
  { name: same('Menton'), along: 694.2, left: 27, heightKm: 0.02 },
  { name: { fr: 'Vintimille', en: 'Ventimiglia' }, along: 697, left: 35, heightKm: 0.01 },
  { name: same('Sanremo'), along: 700.9, left: 48, heightKm: 0.02 },
];
