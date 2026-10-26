export const UGANDA_PLACES = [
  'Fort Portal', 'Nebbi', 'Arua', 'Kalangala', 'Gulu', 'Jinja', 'Mbale', 'Mbarara',
  'Kabale', 'Soroti', 'Lira', 'Masaka', 'Hoima', 'Kasese', 'Kampala', 'Moroto',
  'Tororo', 'Mubende', 'Masindi', 'Entebbe',
] as const;
export const FICTIONAL_NAMES = [
  'Akello', 'Nabirye', 'Okello', 'Namukasa', 'Amina', 'Musoke', 'Atim', 'Wanjala',
  'Nakato', 'Musa', 'Achieng', 'Grace', 'Isaac', 'Sarah', 'Peter', 'Namirembe', 'Kato',
  'Baguma', 'Asiimwe', 'Mugisha', 'Ninsiima', 'Byaruhanga', 'Katusiime',
] as const;
export function scenario(seed: number, index = 0) {
  const safeSeed = Math.abs(Math.trunc(seed));
  return {
    person: FICTIONAL_NAMES[(safeSeed + index * 3) % FICTIONAL_NAMES.length] ?? 'Akello',
    place: UGANDA_PLACES[(safeSeed + index * 7) % UGANDA_PLACES.length] ?? 'Fort Portal',
    otherPerson: FICTIONAL_NAMES[(safeSeed + index * 3 + 5) % FICTIONAL_NAMES.length] ?? 'Musa',
  };
}
