import type { Rng } from './random.ts';

/**
 * Fictional characters for teaching stories. Each name carries the pronouns used in its
 * stories, so a story never pairs a name with the wrong pronoun. Places are real towns,
 * used only as familiar settings; the stories are teaching devices, not factual claims.
 */
export interface Character { name: string; he: 'he' | 'she'; his: 'his' | 'her'; him: 'him' | 'her' }

const WOMEN = ['Akello', 'Nabirye', 'Namukasa', 'Amina', 'Atim', 'Nakato', 'Achieng', 'Grace', 'Sarah', 'Namirembe', 'Ninsiima', 'Katusiime', 'Adong', 'Nalwoga', 'Alupo', 'Nambozo', 'Esther', 'Babirye',
  'Apio', 'Auma', 'Akiror', 'Asio', 'Amongi', 'Lamunu', 'Aber', 'Ayikoru', 'Driciru', 'Candiru', 'Chebet', 'Nangobi', 'Kyomuhendo', 'Kemigisha',
  'Natukunda', 'Ainembabazi', 'Nankya', 'Nansubuga', 'Nakimuli', 'Mutesi', 'Kisakye', 'Zawadi', 'Rehema', 'Halima', 'Mariam', 'Florence', 'Agnes', 'Ruth', 'Lydia', 'Betty', 'Biira', 'Kabugho'] as const;
const MEN = ['Okello', 'Musoke', 'Wanjala', 'Musa', 'Isaac', 'Peter', 'Kato', 'Baguma', 'Mugisha', 'Byaruhanga', 'Opio', 'Ojok', 'Ocen', 'Ssemwanga', 'Tumwine', 'Bosco', 'Waiswa', 'Juma',
  'Odongo', 'Okot', 'Otim', 'Opolot', 'Ekwaro', 'Oryem', 'Ochieng', 'Wafula', 'Masaba', 'Wamala', 'Lubega', 'Ssekandi', 'Kizza', 'Mukasa', 'Kiggundu', 'Byamukama',
  'Twinomujuni', 'Drileba', 'Onzima', 'Adriko', 'Lokwang', 'Lomongin', 'Ismail', 'Hassan', 'Yusuf', 'Moses', 'Daniel', 'Samuel', 'Joseph', 'Emmanuel', 'Kakooza', 'Mwesigwa', 'Bwambale', 'Masereka'] as const;

export const FICTIONAL_NAMES: readonly string[] = [...WOMEN, ...MEN];
/** Names that take she/her in stories; every other name takes he/him. */
export const WOMEN_NAMES: readonly string[] = WOMEN;

export const UGANDA_PLACES = [
  'Fort Portal', 'Nebbi', 'Arua', 'Kalangala', 'Gulu', 'Jinja', 'Mbale', 'Mbarara',
  'Kabale', 'Soroti', 'Lira', 'Masaka', 'Hoima', 'Kasese', 'Kampala', 'Moroto',
  'Tororo', 'Mubende', 'Masindi', 'Entebbe', 'Kitgum', 'Iganga', 'Bushenyi', 'Kisoro',
  'Pakwach', 'Busia', 'Mityana', 'Luweero', 'Koboko', 'Rukungiri', 'Adjumani', 'Yumbe',
  'Kotido', 'Kapchorwa', 'Bundibugyo', 'Ntungamo', 'Ibanda', 'Kanungu', 'Kamuli', 'Kayunga',
  'Mukono', 'Wakiso', 'Nakasongola', 'Apac', 'Pader', 'Kumi', 'Katakwi', 'Bugiri',
  'Namayingo', 'Sironko', 'Kyenjojo', 'Kagadi', 'Kiboga', 'Rakai', 'Lyantonde', 'Sembabule',
  'Isingiro', 'Amuria', 'Dokolo', 'Oyam', 'Buikwe', 'Nwoya', 'Zombo', 'Kyotera',
  'Kiryandongo', 'Nakapiripirit', 'Pallisa', 'Butaleja', 'Kamwenge', 'Bulambuli',
] as const;

const woman = (name: string): Character => ({ name, he: 'she', his: 'her', him: 'her' });
const man = (name: string): Character => ({ name, he: 'he', his: 'his', him: 'him' });

/** Hands out different names and places within one draft, so stories do not repeat the same people. */
/** Towns large enough for tall buildings with lifts, basements and conference halls. */
export const LARGE_TOWNS = ['Kampala', 'Jinja', 'Entebbe', 'Mbarara', 'Gulu', 'Mbale'] as const;
export interface Cast {
  person(): Character;
  place(except?: string): string;
  /** A large town, for settings such as multi-storey buildings that a small town would not have. */
  city(): string;
}
export function createCast(rng: Rng): Cast {
  const usedNames = new Set<string>();
  const usedPlaces = new Set<string>();
  const fresh = <T extends string>(items: readonly T[], used: Set<string>): T => {
    if (used.size >= items.length) used.clear();
    let item = rng.pick(items);
    while (used.has(item)) item = rng.pick(items);
    used.add(item);
    return item;
  };
  return {
    person: () => rng.chance(0.5) ? woman(fresh(WOMEN, usedNames)) : man(fresh(MEN, usedNames)),
    place: (except) => { let place = fresh(UGANDA_PLACES, usedPlaces); while (place === except) place = fresh(UGANDA_PLACES, usedPlaces); return place; },
    city: () => {
      const free = LARGE_TOWNS.filter((town) => !usedPlaces.has(town));
      const town = rng.pick(free.length ? free : LARGE_TOWNS);
      usedPlaces.add(town);
      return town;
    },
  };
}

export function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
