/**
 * Shared pools of everyday Ugandan settings for teaching stories: jobs and offices people hold,
 * businesses and the goods they trade, and community events. Combined with the cast, they keep
 * stories varied without changing any checked number. Settings are fictional teaching devices.
 */

/** Jobs and positions of responsibility, written to follow a name: "Apio, the bursar of a secondary school, …". */
export const ROLES = [
  'the chairperson of a village council', 'a village health team (VHT) member', 'the bursar of a secondary school', 'the boarding house warden at a school',
  'an agricultural extension officer', 'the treasurer of a SACCO', 'the secretary of a women’s group', 'the chairperson of a youth group',
  'a nurse at a health centre', 'a laboratory assistant at a hospital', 'a primary school teacher', 'the head prefect of a secondary school',
  'a parish chief', 'an accounts assistant at a district office', 'a police officer at a station', 'a ranger in a national park',
  'a boda boda rider', 'a taxi conductor', 'a lorry driver', 'a mechanic at a garage',
  'a tailor', 'a hairdresser', 'a carpenter', 'a builder',
  'a welder', 'an electrician', 'a plumber', 'a shoe repairer',
  'a fish trader at a landing site', 'a coffee farmer', 'a dairy farmer', 'a poultry farmer',
  'a vegetable seller at a market', 'a shopkeeper', 'a mobile money agent', 'a cook at a restaurant',
  'a journalist at a radio station', 'a pharmacist', 'a church choir leader', 'the games teacher at a school',
] as const;

/** Businesses and one item each sells or uses; `item` follows "a" or "an" as written. */
export const BUSINESSES: readonly { business: string; item: string }[] = [
  { business: 'a hardware shop', item: 'a wheelbarrow' }, { business: 'an electronics shop', item: 'a radio' },
  { business: 'a furniture workshop', item: 'a dining table' }, { business: 'a bicycle shop', item: 'a bicycle' },
  { business: 'a phone shop', item: 'a smartphone' }, { business: 'a tailoring shop', item: 'a sewing machine' },
  { business: 'a salon', item: 'a hair dryer' }, { business: 'a bookshop', item: 'a box of textbooks' },
  { business: 'a livestock market stall', item: 'a goat' }, { business: 'a dairy farm', item: 'a heifer' },
  { business: 'a poultry farm', item: 'an incubator' }, { business: 'a produce store', item: 'a sack of beans' },
  { business: 'a coffee store', item: 'a sack of dried coffee' }, { business: 'a fish stall', item: 'a cool box of tilapia' },
  { business: 'a solar shop', item: 'a solar panel' }, { business: 'a printing shop', item: 'a printer' },
  { business: 'a restaurant', item: 'a gas cooker' }, { business: 'a boda boda stage', item: 'a used motorcycle' },
  { business: 'a garage', item: 'a car battery' }, { business: 'a pharmacy', item: 'a weighing scale' },
  { business: 'a craft shop', item: 'a set of woven baskets' }, { business: 'a bakery', item: 'an oven' },
  { business: 'a stationery shop', item: 'a photocopier' }, { business: 'a shoe shop', item: 'a carton of school shoes' },
  { business: 'a timber yard', item: 'a load of timber' }, { business: 'a brick works', item: 'a load of bricks' },
  { business: 'a water point', item: 'a water tank' }, { business: 'a juice stall', item: 'a blender' },
  { business: 'a music shop', item: 'a loudspeaker' }, { business: 'a cattle farm', item: 'a bull' },
];

/** Community events with a start and end time. */
export const EVENTS = [
  'a music, dance and drama festival', 'an introduction ceremony', 'a district football final', 'a school graduation',
  'a parents’ meeting', 'a church service', 'a farmers’ field day', 'an inter-school debate',
  'a district council meeting', 'an immunisation day at a health centre', 'a fundraising for a new classroom', 'a wedding reception',
  'a science fair', 'a youth sports gala', 'a market day auction', 'a tree planting day',
  'a village clean-up', 'a prize-giving day', 'a cultural gala', 'an athletics competition',
  'a community health camp', 'a savings group meeting', 'a school open day', 'a choir competition',
  'a netball tournament',
] as const;

/**
 * Hospitals, schools, teams, companies and places of worship. The names are invented and only the
 * town is real, so no story makes a claim about a real organisation.
 */
export const INSTITUTIONS: readonly ((place: string) => string)[] = [
  (place) => `St. Kizito Secondary School in ${place}`, (place) => `${place} Seed Secondary School`,
  (place) => `Hill View Primary School in ${place}`, (place) => `Lakeside Girls’ School in ${place}`,
  (place) => `Unity Technical Institute in ${place}`, (place) => `Mother Kevina Nursing School in ${place}`,
  (place) => `${place} Community Hospital`, (place) => `Hope Health Centre IV in ${place}`,
  (place) => `Good Samaritan Clinic in ${place}`, (place) => `the district veterinary office in ${place}`,
  (place) => `Rhinos Football Club in ${place}`, (place) => `Kobs Netball Club in ${place}`,
  (place) => `Thunder Boxing Club in ${place}`, (place) => `Mighty Eagles Volleyball Club in ${place}`,
  (place) => `Green Valley Tea Estate near ${place}`, (place) => `Sunrise Sugar Works near ${place}`,
  (place) => `Rock Cement Company near ${place}`, (place) => `Fresh Dairy Cooperative in ${place}`,
  (place) => `Pearl Fish Processors in ${place}`, (place) => `Swift Bus Company in ${place}`,
  (place) => `St. Andrew’s Church in ${place}`, (place) => `the central mosque in ${place}`,
  (place) => `Christ the King Cathedral in ${place}`, (place) => `Gospel Light Fellowship in ${place}`,
  (place) => `the town council offices in ${place}`, (place) => `the sub-county headquarters in ${place}`,
  (place) => `Riverside Hotel in ${place}`, (place) => `Unity Market in ${place}`,
  (place) => `the community radio station in ${place}`, (place) => `the public library in ${place}`,
];
