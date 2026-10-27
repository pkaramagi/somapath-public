import { OBJECT_SAFETY, OBSERVE_STEP, type PackContent } from './pack-content.ts';

/**
 * Starter set 2: sixteen more competences, revised from the content drafts in
 * docs/content-drafts/zambia-ece/ after review (docs/reviews/ZAMBIA-ECE-DRAFTS-REVIEW.md).
 * Four English competences are practised by speaking and doing and have no picture sheet.
 */
const SHEET = 'One learner picture sheet and one thick crayon per learner';

const NURSERY_LIVING: PackContent = {
  packId: 'zm-ece-pack-living-things-a-demo',
  place: 'Chipata',
  settingDescription: 'A school garden used only as a fictional setting for sorting living and non-living things.',
  characters: ['Chileshe', 'Tandi'],
  sceneObjects: ['chicken-outline', 'bird-outline', 'stone-outline'],
  sceneGroups: [{ id: 'chickens-three', iconKey: 'chicken-outline', count: 3 }, { id: 'chickens-five', iconKey: 'chicken-outline', count: 5 }],
  tasks: [
    { id: 'circle-living', kind: 'circle-pictures', observationIndicatorKey: 'sorts-living', actionWords: ['Circle'],
      rows: [
        { id: 'living-1', rule: 'living', pictures: [{ iconKey: 'bird-outline' }, { iconKey: 'stone-outline' }, { iconKey: 'cup-outline' }] },
        { id: 'living-2', rule: 'living', pictures: [{ iconKey: 'ball-outline' }, { iconKey: 'goat-outline' }, { iconKey: 'tree-outline' }] },
      ] },
    { id: 'count-chickens', kind: 'count-and-circle', observationIndicatorKey: 'counts-living', actionWords: ['Count', 'Circle'],
      oralRange: { min: 1, max: 5 }, writtenNumeralRange: { min: 1, max: 5 },
      groups: [
        { sceneGroupId: 'chickens-three', iconKey: 'chicken-outline', shownCount: 3, choices: [2, 3, 4], correctNumeral: 3 },
        { sceneGroupId: 'chickens-five', iconKey: 'chicken-outline', shownCount: 5, choices: [5, 4, 3], correctNumeral: 5 },
      ] },
  ],
  facet: 'Sorting familiar living and non-living things, and counting living things up to 5.',
  title: 'Living and non-living things in Chipata',
  purpose: 'Help learners tell living things, which grow and feed, from non-living things, and count living things up to 5.',
  materials: [
    { text: 'Three clean stones and three green leaves from the yard' },
    { text: 'A string or chalk circle on the ground for each group' },
    { text: SHEET },
  ],
  preparation: ['Put the stones and leaves in a small basket.', 'Make two sorting circles on the ground with chalk or string.'],
  steps: [
    'I do: hold up a green leaf and a stone. Say that the leaf comes from a plant that grows, so it is from a living thing. The stone does not grow, so it is non-living. Put them in different circles.',
    'We do: hold up another thing. Ask together: "Does it grow? Does it eat or drink?" Put it in the right circle.',
    'You do with objects: give each learner a leaf or a stone to put in the right circle. Count each circle together, up to 5.',
    'You do on paper: say the rule for each row, "Circle the living things." Then ask learners to count the chickens and circle the numeral.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-sort', 'Does this grow? Does it eat or drink? Then it is living.'],
    ['prompt-circle-living', 'Circle the living things in this row.'],
    ['prompt-count', 'Touch each chicken once as you count. How many chickens can you see?'],
    ['prompt-circle-numeral', 'Circle the numeral that shows how many chickens there are.'],
  ],
  story: 'Chileshe and Tandi walk around the school garden in Chipata. Tandi sees a little bird hopping near a tree. Chileshe finds a smooth grey stone on the path. The bird eats, drinks and flies. The stone stays still and does not grow. They look for more living and non-living things together.',
  safetyNotes: ['Use stones too large to swallow. Check the garden for thorns and sharp edges before learners collect leaves.'],
  competenceLink: 'The source asks learners to sort living and non-living things and to count them from 1 to 5. Learners sort real things before they circle pictures.',
  indicators: [
    { key: 'sorts-living', text: 'Sorts real things and pictures into living and non-living', taskIds: ['circle-living'] },
    { key: 'counts-living', text: 'Counts living things up to 5 and chooses the matching numeral', taskIds: ['count-chickens'] },
  ],
  limitation: 'This observation samples sorting living and non-living things and counting up to 5. Places where living things are found, patterns and measuring are not observed here.',
  parent: {
    title: 'Find living things at home',
    purpose: 'Help your child tell living things from things that are not living.',
    materials: ['Things at home such as a plant, a cup, a spoon and a stone'],
    steps: [
      'Point to a plant or a bird. Ask: "Does it grow? Does it eat or drink?"',
      'Point to a cup. Ask: "Does a cup grow?"',
      'Find three living things near your home and count them together.',
    ],
  },
};

const NURSERY_MONEY: PackContent = {
  packId: 'zm-ece-pack-recognise-money-a-demo',
  place: 'Mongu',
  settingDescription: 'A pretend fruit stall used only as a fictional setting for recognising coins.',
  characters: ['Likando', 'Monde'],
  sceneObjects: ['coin-k1', 'mango-outline'],
  sceneGroups: [{ id: 'k1-two', iconKey: 'coin-k1', count: 2 }, { id: 'k1-four', iconKey: 'coin-k1', count: 4 }],
  tasks: [
    { id: 'match-coins', kind: 'match-left-to-right', observationIndicatorKey: 'matches-coins', actionWords: ['Match'], direction: 'left-to-right',
      pairs: [
        { pairId: 'k1', left: { iconKey: 'coin-k1' }, right: { iconKey: 'coin-k1', shownCount: 1 } },
        { pairId: 'k2', left: { iconKey: 'coin-k2' }, right: { iconKey: 'coin-k2', shownCount: 1 } },
        { pairId: 'k5', left: { iconKey: 'coin-k5' }, right: { iconKey: 'coin-k5', shownCount: 1 } },
      ],
      rightOrder: ['k5', 'k1', 'k2'] },
    { id: 'count-k1', kind: 'count-and-circle', observationIndicatorKey: 'counts-coins', actionWords: ['Count', 'Circle'],
      oralRange: { min: 1, max: 5 }, writtenNumeralRange: { min: 1, max: 5 },
      groups: [
        { sceneGroupId: 'k1-two', iconKey: 'coin-k1', shownCount: 2, choices: [1, 2, 3], correctNumeral: 2 },
        { sceneGroupId: 'k1-four', iconKey: 'coin-k1', shownCount: 4, choices: [5, 4, 3], correctNumeral: 4 },
      ] },
  ],
  facet: 'Recognising the K1, K2 and K5 coins by matching, and counting K1 coins up to 5.',
  title: 'Coins up to K5 in Mongu',
  purpose: 'Help learners recognise the K1, K2 and K5 coins and count K1 coins up to 5.',
  materials: [
    { text: 'Real K1, K2 and K5 coins, or large cardboard teaching coins, used under adult supervision' },
    { text: 'Five clean bottle tops to stand in for K1 coins', iconKey: 'bottle-top-outline', quantity: 5 },
    { text: SHEET },
  ],
  preparation: ['Put one K1, one K2 and one K5 coin on a cloth.', 'Set out five bottle tops to use as K1 coins.'],
  steps: [
    'I do: hold up each coin. Say its name and point to the number on it.',
    'We do: hold up a coin. Learners point to the same coin on the cloth and say its name.',
    'You do with objects: learners pay for a pretend mango with two bottle tops, counting "one, two".',
    'You do on paper: say the name of each coin in the matching task. Do not point to the matching coin. Then ask learners to count the K1 coins and circle the numeral.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-name-coin', 'Look at this coin. What number is on it?'],
    ['prompt-match-coin', 'Draw a line from each coin to the same coin.'],
    ['prompt-count-k1', 'Touch each K1 coin once as we count.'],
    ['prompt-circle-numeral', 'Circle the numeral that shows how many K1 coins there are.'],
  ],
  story: 'Likando and Monde play at a small fruit stall in Mongu. Monde wants to buy sweet mangoes. Likando shows Monde a K1 coin and a K5 coin. They look closely at the number on each coin. Then Monde counts out three K1 coins to pay for three mangoes.',
  safetyNotes: ['Small coins can be swallowed. Keep real coins under close adult supervision and count them back into the tin after the lesson.'],
  competenceLink: 'The source asks Nursery learners to identify coins and small notes up to K5 and to count money up to K5. The sheet uses simple labelled drawings, not copies of official designs.',
  indicators: [
    { key: 'names-coins', text: 'Names or points to the K1, K2 and K5 coins when asked', taskIds: ['match-coins'] },
    { key: 'matches-coins', text: 'Matches each coin to the same coin', taskIds: ['match-coins'] },
    { key: 'counts-coins', text: 'Counts K1 coins up to 5 and chooses the matching numeral', taskIds: ['count-k1'] },
  ],
  limitation: 'This observation samples recognising coins up to K5 and counting K1 coins. Choosing what to buy, patterns and sequencing money are not observed here.',
  parent: {
    title: 'Look at coins together',
    purpose: 'Help your child recognise coins and count small amounts.',
    materials: ['K1, K2 or K5 coins, used only with an adult'],
    steps: [
      'Show your child a K1 coin and a K5 coin. Point to the number on each one.',
      'Ask your child to find the K1 coin.',
      'Put two coins on the table and count them together. Put the coins away safely afterwards.',
    ],
  },
  colouring: { iconKey: 'coin-k1', count: 3 },
};

const NURSERY_WASTE: PackContent = {
  packId: 'zm-ece-pack-manage-waste-a-demo',
  place: 'Kasama',
  settingDescription: 'A school yard used only as a fictional setting for putting rubbish in the bin.',
  characters: ['Bwalya', 'Mutinta'],
  sceneObjects: ['peel-outline', 'tin-outline', 'paper-outline'],
  tasks: [
    { id: 'circle-rubbish', kind: 'circle-pictures', observationIndicatorKey: 'identifies-rubbish', actionWords: ['Circle'],
      rows: [
        { id: 'rubbish-1', rule: 'rubbish', pictures: [{ iconKey: 'peel-outline' }, { iconKey: 'book-outline' }, { iconKey: 'tin-outline' }] },
        { id: 'rubbish-2', rule: 'rubbish', pictures: [{ iconKey: 'ball-outline' }, { iconKey: 'paper-outline' }, { iconKey: 'cup-outline' }] },
        { id: 'rubbish-3', rule: 'rubbish', pictures: [{ iconKey: 'orange-outline' }, { iconKey: 'pencil-outline' }, { iconKey: 'peel-outline' }] },
      ] },
  ],
  facet: 'Identifying rubbish and putting it in the bin.',
  title: 'Rubbish in the bin in Kasama',
  purpose: 'Help learners tell rubbish from useful things and put rubbish in the bin.',
  materials: [
    { text: 'A box or bucket to use as the class bin' },
    { text: 'Clean pretend rubbish: crumpled paper, a washed empty tin with no sharp edges and a dry banana peel' },
    { text: SHEET },
  ],
  preparation: ['Put the clean pretend rubbish on a mat with a book, a cup and a ball.', 'Place the class bin where every learner can reach it.'],
  steps: [
    'I do: pick up the crumpled paper. Say: "This is rubbish. Rubbish brings flies. It goes in the bin." Put it in the bin.',
    'We do: hold up each thing on the mat. Learners say "rubbish" or "keep it". Rubbish goes in the bin; useful things go back on the shelf.',
    'You do with objects: each learner puts one piece of pretend rubbish in the bin.',
    'You do on paper: say the rule for each row, "Circle the rubbish that goes in the bin."',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-is-rubbish', 'Is this rubbish, or do we keep it?'],
    ['prompt-where', 'Where does rubbish go?'],
    ['prompt-circle-rubbish', 'Circle the rubbish that goes in the bin.'],
  ],
  story: 'Bwalya and Mutinta play in the school yard in Kasama. They see a banana peel, an empty tin and some paper on the path. Bwalya says that rubbish makes the yard untidy and brings flies. Mutinta brings the bin. Together they put the rubbish in the bin and wash their hands.',
  safetyNotes: ['Never use real dirty or sharp rubbish. Use clean pretend rubbish only.', 'Learners wash their hands with soap and water after the activity.'],
  competenceLink: 'The source asks learners to dispose of waste in the correct bins or designated places. Learners sort clean pretend rubbish before they circle pictures.',
  indicators: [
    { key: 'identifies-rubbish', text: 'Says which things are rubbish and which we keep', taskIds: ['circle-rubbish'] },
    { key: 'uses-bin', text: 'Puts rubbish in the bin without being reminded', taskIds: ['circle-rubbish'] },
  ],
  limitation: 'This observation samples identifying rubbish and putting it in the bin. Sorting kinds of waste, reducing, reusing and recycling, and measuring are not observed here.',
  parent: {
    title: 'Keep our home tidy',
    purpose: 'Help your child put rubbish in the bin or rubbish pit.',
    materials: ['Your home bin or rubbish pit'],
    steps: [
      'Show your child where rubbish goes at home.',
      'After a meal, ask your child to put a fruit peel in the bin.',
      'Wash your hands together with soap and water.',
    ],
  },
};

const NURSERY_BODY_CARE: PackContent = {
  packId: 'zm-ece-pack-body-care-a-demo',
  place: 'Livingstone',
  settingDescription: 'A washing corner used only as a fictional setting for caring for the body.',
  characters: ['Kondwani', 'Misozi'],
  sceneObjects: ['soap-outline', 'hand-outline', 'eye-outline'],
  tasks: [
    { id: 'circle-body', kind: 'circle-pictures', observationIndicatorKey: 'relates-parts', actionWords: ['Circle'],
      rows: [
        { id: 'clean-1', rule: 'keeps-clean', pictures: [{ iconKey: 'ball-outline' }, { iconKey: 'soap-outline' }, { iconKey: 'stone-outline' }] },
        { id: 'see-1', rule: 'see-with', pictures: [{ iconKey: 'ear-outline' }, { iconKey: 'hand-outline' }, { iconKey: 'eye-outline' }] },
        { id: 'hear-1', rule: 'hear-with', pictures: [{ iconKey: 'ear-outline' }, { iconKey: 'eye-outline' }, { iconKey: 'hand-outline' }] },
      ] },
  ],
  facet: 'Relating the eyes, ears and hands to what they do, and washing hands with soap.',
  title: 'Caring for our body in Livingstone',
  purpose: 'Help learners name body parts, say what they do and wash their hands with soap.',
  materials: [
    { text: 'A basin of clean water, mild soap and a clean towel' },
    { text: SHEET },
  ],
  preparation: ['Set up the basin at child height with the soap and towel.', 'Practise a body-parts song such as "Head, Shoulders, Knees and Toes".'],
  steps: [
    'I do: touch your eyes, ears and hands and name them. Say: "We see with our eyes. We hear with our ears. We eat with clean hands." Show how to rub hands with soap and water.',
    'We do: sing the body-parts song, touching each part as you sing.',
    'You do with objects: each learner washes their hands with soap, rubs the palms and fingers, and dries them on the towel.',
    'You do on paper: say the rule for each row. Row 1 is about keeping clean; rows 2 and 3 are about seeing and hearing.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-touch-eyes', 'Touch your eyes. What do we do with our eyes?'],
    ['prompt-touch-ears', 'Touch your ears. What do we do with our ears?'],
    ['prompt-wash', 'Rub your hands with soap and water until you see bubbles.'],
  ],
  story: 'Kondwani and Misozi play in the sand in Livingstone. Their hands get dusty. Kondwani says it is time for porridge. Misozi takes Kondwani to the water basin. They wash their hands with clean water and soap until their hands are clean and ready to eat.',
  safetyNotes: ['Wipe up spilt water so the floor is not slippery. Use mild soap and keep it away from the eyes.'],
  competenceLink: 'The source asks learners to relate external body parts to their functions, such as eyes for seeing, and to demonstrate personal hygiene habits.',
  indicators: [
    { key: 'relates-parts', text: 'Says what the eyes, ears and hands do', taskIds: ['circle-body'] },
    { key: 'washes-hands', text: 'Washes hands with soap and water and dries them', taskIds: ['circle-body'] },
  ],
  limitation: 'This observation samples relating the eyes, ears and hands to their functions and washing hands. Naming every body part and comparing lengths are not observed here.',
  parent: {
    title: 'Wash hands together at home',
    purpose: 'Help your child wash their hands with soap before eating.',
    materials: ['Clean water, soap and a clean towel'],
    steps: [
      'Before a meal, go with your child to wash hands.',
      'Rub your hands together with soap while you sing a short song.',
      'Praise your child for having clean hands.',
    ],
  },
};

const NURSERY_DAY_NIGHT: PackContent = {
  packId: 'zm-ece-pack-day-night-a-demo',
  place: 'Solwezi',
  settingDescription: 'A home and school day used only as a fictional setting for daytime and night-time.',
  characters: ['Chipo', 'Mwansa'],
  sceneObjects: ['sun-outline', 'moon-outline', 'star-outline'],
  tasks: [
    { id: 'circle-sky', kind: 'circle-pictures', observationIndicatorKey: 'day-or-night', actionWords: ['Circle'],
      rows: [
        { id: 'day-1', rule: 'day-sky', pictures: [{ iconKey: 'moon-outline' }, { iconKey: 'sun-outline' }, { iconKey: 'star-outline' }] },
        { id: 'night-1', rule: 'night-sky', pictures: [{ iconKey: 'star-outline' }, { iconKey: 'sun-outline' }, { iconKey: 'moon-outline' }] },
      ] },
  ],
  facet: 'Telling daytime from night-time by the sky and by what we do.',
  title: 'Day and night in Solwezi',
  purpose: 'Help learners tell daytime from night-time by what they see in the sky and what they do.',
  materials: [
    { text: 'Large picture cards of the sun, the moon and stars' },
    { text: 'A small mat or blanket for pretend sleeping' },
    { text: SHEET },
  ],
  preparation: ['Prepare the sun card and the moon and stars card.', 'Clear a space for acting out daytime and night-time.'],
  steps: [
    'I do: hold up the sun card. Say: "The sun is up. It is daytime. We wake up, eat and play." Hold up the moon card: "The moon and stars are out. It is night-time. We sleep."',
    'We do: act out an activity, such as eating porridge or yawning. Learners call out "Day!" or "Night!".',
    'You do with objects: give a learner the sun card or the moon card. Ask what they do at that time.',
    'You do on paper: say the rule for each row. Row 1: daytime. Row 2: night-time.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-sun', 'The sun is in the sky. Is it daytime or night-time?'],
    ['prompt-routine', 'What do you do in the morning when the sun comes up?'],
    ['prompt-night', 'What do we see in the sky at night?'],
  ],
  story: 'Chipo and Mwansa wake up when the morning sun shines over Solwezi. They wash their faces and eat warm porridge. They play and learn all day while the sun is in the sky. When the sun goes down, the moon and stars come out. Chipo and Mwansa lie down on their mats to sleep.',
  safetyNotes: ['Remind learners never to look straight at the sun.'],
  competenceLink: 'The source asks learners to tell time by activities of the day, to recognise daytime and night-time, and to identify the sun, the moon and stars.',
  indicators: [
    { key: 'day-or-night', text: 'Says whether the sun or the moon and stars belong to daytime or night-time', taskIds: ['circle-sky'] },
    { key: 'activities', text: 'Names something we do in the daytime and something we do at night', taskIds: ['circle-sky'] },
  ],
  limitation: 'This observation samples daytime and night-time and daily activities. Days of the week, patterns and seasons are not observed here.',
  parent: {
    title: 'Talk about day and night',
    purpose: 'Help your child talk about what we do in the daytime and at night.',
    materials: ['The sky in the morning and in the evening'],
    steps: [
      'In the morning, point to the sky. Say: "The sun is up. It is daytime."',
      'At bedtime, look at the moon or stars together. Say: "It is night-time. We sleep."',
      'Ask your child: "Do we sleep in the daytime or at night?"',
    ],
  },
};

const RECEPTION_LIVING: PackContent = {
  packId: 'zm-ece-pack-living-things-b-demo',
  place: 'Chipata',
  settingDescription: 'A farm visit used only as a fictional setting for grouping living and non-living things.',
  characters: ['Chileshe', 'Thandiwe'],
  sceneObjects: ['cow-outline', 'goat-outline', 'tree-outline'],
  sceneGroups: [{ id: 'cows-six', iconKey: 'cow-outline', count: 6 }, { id: 'goats-eight', iconKey: 'goat-outline', count: 8 }],
  tasks: [
    { id: 'circle-living', kind: 'circle-pictures', observationIndicatorKey: 'groups-living', actionWords: ['Circle'],
      rows: [
        { id: 'living-1', rule: 'living', pictures: [{ iconKey: 'cow-outline' }, { iconKey: 'cup-outline' }, { iconKey: 'tree-outline' }, { iconKey: 'book-outline' }] },
        { id: 'living-2', rule: 'living', pictures: [{ iconKey: 'pencil-outline' }, { iconKey: 'fish-outline' }, { iconKey: 'stone-outline' }, { iconKey: 'insect-outline' }] },
      ] },
    { id: 'count-animals', kind: 'count-and-circle', observationIndicatorKey: 'counts-animals', actionWords: ['Count', 'Circle'],
      oralRange: { min: 1, max: 20 }, writtenNumeralRange: { min: 1, max: 10 },
      groups: [
        { sceneGroupId: 'cows-six', iconKey: 'cow-outline', shownCount: 6, choices: [5, 6, 7], correctNumeral: 6 },
        { sceneGroupId: 'goats-eight', iconKey: 'goat-outline', shownCount: 8, choices: [9, 8, 7], correctNumeral: 8 },
      ] },
  ],
  facet: 'Grouping living and non-living things by whether they feed, breathe and grow, and counting animals up to 10.',
  title: 'Living things on a farm in Chipata',
  purpose: 'Help learners group living and non-living things by whether they feed, breathe and grow, and count animals up to 10.',
  materials: [
    { text: 'Real things: fresh leaves, clean stones, pencils and cups' },
    { text: 'Picture cards of animals and plants' },
    { text: SHEET },
  ],
  preparation: ['Put out two trays, one for living things and one for non-living things.', 'Set out ten counters for counting.'],
  steps: [
    'I do: hold up a plant and a pencil. Say: "A plant feeds and grows. It is living. A pencil does not feed or grow. It is non-living." Put each on its tray.',
    'We do: look at the picture cards together. For each one ask: "Does it feed? Does it breathe? Does it grow?"',
    'You do with objects: learners sort a mixed set of things and pictures onto the two trays, then count each tray.',
    'You do on paper: say the rule for each row, "Circle the living things." Then ask learners to count the cows and the goats and circle the numerals.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-feed-grow', 'Does a goat need food and water? Does it grow? Then it is living.'],
    ['prompt-circle-living', 'Circle the living things in this row.'],
    ['prompt-count', 'Touch each cow once as you count.'],
    ['prompt-circle-numeral', 'Circle the numeral that shows how many there are.'],
  ],
  story: 'Chileshe and Thandiwe visit a farm near Chipata. They watch cows eating grass and goats eating leaves. Thandiwe says that animals need food and water to grow. Chileshe points to the fence posts and the water pots. They do not eat or grow. The children count the animals they can see.',
  safetyNotes: ['Keep learners at a safe distance from real animals. Wash hands after handling outdoor things.'],
  competenceLink: 'The source asks Reception learners to identify living and non-living things, to group living things by characteristics such as feeding, breathing and growth, and to count them. Counting stays within 1 to 10 on paper and 1 to 20 aloud.',
  indicators: [
    { key: 'groups-living', text: 'Groups things into living and non-living and gives a reason', taskIds: ['circle-living'] },
    { key: 'counts-animals', text: 'Counts animals up to 10 and chooses the matching numeral', taskIds: ['count-animals'] },
  ],
  limitation: 'This observation samples grouping living and non-living things and counting up to 10. Grouping by size and colour is not observed here.',
  parent: {
    title: 'Living things around our home',
    purpose: 'Help your child find living things and talk about what they need to live.',
    materials: ['Plants, animals and everyday things around your home'],
    steps: [
      'Look at a chicken, dog or plant. Ask: "What does it need to live?"',
      'Look at a chair or a spoon. Ask: "Does it eat? Does it grow? Is it living?"',
      'Count the living things you can see from your door.',
    ],
  },
};

const RECEPTION_WASTE: PackContent = {
  packId: 'zm-ece-pack-manage-waste-b-demo',
  place: 'Kasama',
  settingDescription: 'A school clean-up used only as a fictional setting for managing waste.',
  characters: ['Musonda', 'Mapalo'],
  sceneObjects: ['bottle-top-outline', 'tin-outline', 'paper-outline'],
  sceneGroups: [{ id: 'tops-seven', iconKey: 'bottle-top-outline', count: 7 }, { id: 'tops-nine', iconKey: 'bottle-top-outline', count: 9 }],
  tasks: [
    { id: 'circle-rubbish', kind: 'circle-pictures', observationIndicatorKey: 'identifies-waste', actionWords: ['Circle'],
      rows: [
        { id: 'rubbish-1', rule: 'rubbish', pictures: [{ iconKey: 'tin-outline' }, { iconKey: 'orange-outline' }, { iconKey: 'paper-outline' }, { iconKey: 'book-outline' }] },
        { id: 'rubbish-2', rule: 'rubbish', pictures: [{ iconKey: 'spoon-outline' }, { iconKey: 'peel-outline' }, { iconKey: 'ball-outline' }] },
      ] },
    { id: 'count-tops', kind: 'count-and-circle', observationIndicatorKey: 'counts-reused', actionWords: ['Count', 'Circle'],
      oralRange: { min: 1, max: 20 }, writtenNumeralRange: { min: 1, max: 10 },
      groups: [
        { sceneGroupId: 'tops-seven', iconKey: 'bottle-top-outline', shownCount: 7, choices: [6, 7, 8], correctNumeral: 7 },
        { sceneGroupId: 'tops-nine', iconKey: 'bottle-top-outline', shownCount: 9, choices: [10, 8, 9], correctNumeral: 9 },
      ] },
  ],
  facet: 'Identifying waste and putting it in the right place, and counting bottle tops kept for reuse up to 10.',
  title: 'Sorting waste in Kasama',
  purpose: 'Help learners identify waste, put it in the right place and count things kept for reuse.',
  materials: [
    { text: 'Two boxes: one for rubbish and one for things to reuse' },
    { text: 'Clean pretend waste: crumpled paper, a washed empty tin with no sharp edges, dry peels and washed bottle tops', iconKey: 'bottle-top-outline', quantity: 10 },
    { text: SHEET },
  ],
  preparation: ['Mark the two boxes with a picture: a bin for rubbish and a bottle top for reuse.', 'Put the clean pretend waste on a sorting table.'],
  steps: [
    'I do: hold up a peel and a bottle top. Say: "The peel is rubbish. It goes in the bin or the compost. We can wash and reuse the bottle top for counting."',
    'We do: take one thing at a time from a bag. Decide together: rubbish or reuse?',
    'You do with objects: each learner sorts a small tray into the two boxes, then counts the bottle tops kept for reuse.',
    'You do on paper: say the rule for each row, "Circle the rubbish that goes in the bin." Then ask learners to count the bottle tops and circle the numerals.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-sort', 'Is this rubbish, or can we reuse it?'],
    ['prompt-reuse', 'How can we use this bottle top again?'],
    ['prompt-circle-rubbish', 'Circle the rubbish that goes in the bin.'],
    ['prompt-count', 'Count the bottle tops we saved. Touch each one once.'],
  ],
  story: 'Musonda and Mapalo help to tidy the school yard in Kasama. They find paper, peels, an empty tin and some bottle tops. Mapalo says that some things are rubbish and some can be used again. They put the rubbish in the bin. They wash the bottle tops and keep them for counting games.',
  safetyNotes: ['Never handle broken glass, batteries, medicine or sharp tins with learners. Use clean pretend waste only.', 'Learners wash their hands after sorting.'],
  competenceLink: 'The source asks Reception learners to identify waste, dispose of it in the correct bins or designated places, and take part in reduce, reuse and recycle activities.',
  indicators: [
    { key: 'identifies-waste', text: 'Identifies rubbish and puts it in the right place', taskIds: ['circle-rubbish'] },
    { key: 'reuses', text: 'Names one thing that can be used again', taskIds: ['circle-rubbish'] },
    { key: 'counts-reused', text: 'Counts things kept for reuse up to 10 and chooses the matching numeral', taskIds: ['count-tops'] },
  ],
  limitation: 'This observation samples identifying and disposing of solid waste and counting up to 10. Liquid waste, e-waste and measuring are not observed here.',
  parent: {
    title: 'Sort and reuse at home',
    purpose: 'Help your child put rubbish in the right place and find things to use again.',
    materials: ['Your home bin or rubbish pit and a clean empty container'],
    steps: [
      'Show your child where peels and food scraps go at home.',
      'Find a clean empty container and think of a new use for it together, such as a pot for a plant.',
      'Wash your hands together after handling rubbish.',
    ],
  },
};

const RECEPTION_SENSES: PackContent = {
  packId: 'zm-ece-pack-five-senses-b-demo',
  place: 'Livingstone',
  settingDescription: 'A garden walk used only as a fictional setting for the five senses.',
  characters: ['Mulenga', 'Mutinta'],
  sceneObjects: ['eye-outline', 'ear-outline', 'hand-outline'],
  tasks: [
    { id: 'circle-senses', kind: 'circle-pictures', observationIndicatorKey: 'matches-senses', actionWords: ['Circle'],
      rows: [
        { id: 'see', rule: 'see-with', pictures: [{ iconKey: 'ear-outline' }, { iconKey: 'eye-outline' }, { iconKey: 'hand-outline' }] },
        { id: 'hear', rule: 'hear-with', pictures: [{ iconKey: 'eye-outline' }, { iconKey: 'hand-outline' }, { iconKey: 'ear-outline' }] },
        { id: 'touch', rule: 'touch-with', pictures: [{ iconKey: 'hand-outline' }, { iconKey: 'ear-outline' }, { iconKey: 'eye-outline' }] },
      ] },
  ],
  facet: 'Naming the five senses and matching seeing, hearing and touching to the body parts we use.',
  title: 'The five senses in Livingstone',
  purpose: 'Help learners name the five senses, match each sense to a body part and care for those body parts.',
  materials: [
    { text: 'A slice of orange to smell and taste' },
    { text: 'A small bell or shaker to hear' },
    { text: 'A smooth stone and a rough leaf to touch' },
    { text: SHEET },
  ],
  preparation: ['Set out one safe thing for each sense on a table.', 'Remind learners never to put small things in their ears or nose.'],
  steps: [
    'I do: point to your eyes, ears, nose, tongue and skin. Say what each one does: "We see with our eyes. We hear with our ears."',
    'We do: play a game. Ring the bell; learners touch their ears. Hold up the orange; learners touch their nose.',
    'You do with objects: each learner explores the table and says which sense they used for each thing. Count the five senses together.',
    'You do on paper: say the rule for each row. Row 1: seeing. Row 2: hearing. Row 3: touching.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-hear', 'Which part of your body do you use to hear the bell?'],
    ['prompt-care', 'Why do we never put sticks or small things in our ears?'],
    ['prompt-count', 'Let us count our five senses: one, two, three, four, five!'],
  ],
  story: 'Mulenga and Mutinta walk in a garden in Livingstone. Mulenga smells a sweet orange with his nose. Mutinta hears a bird singing in a tree. They feel the warm sun on their skin. Mulenga says that we must keep our eyes and ears clean and safe.',
  safetyNotes: ['Do not let learners put anything in their ears or nose.', 'Check for food allergies before tasting. Use clean, fresh fruit.'],
  competenceLink: 'The source asks Reception learners to recognise the five senses, to match senses with the body parts used (eyes, ears, skin, tongue, nose) and to demonstrate care for them. The sheet covers seeing, hearing and touching; smell and taste are practised with real things.',
  indicators: [
    { key: 'names-senses', text: 'Names the five senses and points to the body part for each', taskIds: ['circle-senses'] },
    { key: 'matches-senses', text: 'Matches seeing, hearing and touching to the eyes, ears and hands', taskIds: ['circle-senses'] },
    { key: 'cares-senses', text: 'Says one way to keep the eyes or ears safe', taskIds: ['circle-senses'] },
  ],
  limitation: 'This observation samples naming the senses, matching them to body parts and caring for them. Making and comparing shapes of the senses is not observed here.',
  parent: {
    title: 'Explore the senses at home',
    purpose: 'Help your child say what they see, hear, smell, taste and feel at home.',
    materials: ['Safe things at home: a soft cloth, a cup and spoon, and a piece of fruit'],
    steps: [
      'Close your eyes together and guess a fruit by its smell.',
      'Tap a cup with a spoon. Ask: "Which part of your body helped you hear that?"',
      'Remind your child to wash their face and never to put anything in their ears.',
    ],
  },
};

const RECEPTION_TIME: PackContent = {
  packId: 'zm-ece-pack-time-of-day-b-demo',
  place: 'Solwezi',
  settingDescription: 'A school day used only as a fictional setting for telling time by activities.',
  characters: ['Chipo', 'Kondwani'],
  sceneObjects: ['sun-outline', 'moon-outline', 'star-outline'],
  tasks: [
    { id: 'circle-sky', kind: 'circle-pictures', observationIndicatorKey: 'day-or-night', actionWords: ['Circle'],
      rows: [
        { id: 'night-1', rule: 'night-sky', pictures: [{ iconKey: 'moon-outline' }, { iconKey: 'sun-outline' }, { iconKey: 'star-outline' }] },
        { id: 'day-1', rule: 'day-sky', pictures: [{ iconKey: 'star-outline' }, { iconKey: 'moon-outline' }, { iconKey: 'sun-outline' }] },
      ] },
  ],
  facet: 'Telling time by the activities of the morning, afternoon and night, and naming the days of the week.',
  title: 'Morning, afternoon and night in Solwezi',
  purpose: 'Help learners tell time by what we do in the morning, afternoon and night, and say the days of the week.',
  materials: [
    { text: 'Picture cards for morning, afternoon and night' },
    { text: 'A large chart of the seven days of the week' },
    { text: SHEET },
  ],
  preparation: ['Draw a rising sun for morning, a high sun for afternoon, and the moon and stars for night.', 'Practise a days-of-the-week song.'],
  steps: [
    'I do: show morning, afternoon and night in order. Say what we do at each time: we eat breakfast in the morning, we learn and play in the afternoon, and we sleep at night.',
    'We do: sing the days-of-the-week song, holding up one finger for each day.',
    'You do with objects: learners put the routine cards in order from morning to night.',
    'You do on paper: say the rule for each row. Row 1: night-time. Row 2: daytime.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-meal', 'When do we eat our midday meal?'],
    ['prompt-days', 'Let us say the days of the week together.'],
    ['prompt-night', 'What do we see in the sky when it is time to sleep?'],
  ],
  story: 'Chipo and Kondwani start their day early in Solwezi. In the morning, when the sun rises, they eat porridge and walk to school. In the afternoon, they read books and help to sweep the yard. At night, when the stars come out, they wash their feet and go to sleep.',
  safetyNotes: ['Remind learners never to look straight at the sun.'],
  competenceLink: 'The source asks Reception learners to tell time by activities of the day, to say the days of the week and to recognise the characteristics of daytime and night-time.',
  indicators: [
    { key: 'sequences', text: 'Puts morning, afternoon and night activities in order', taskIds: ['circle-sky'] },
    { key: 'day-or-night', text: 'Says what we see in the sky in the daytime and at night', taskIds: ['circle-sky'] },
    { key: 'days', text: 'Says the days of the week in order', taskIds: ['circle-sky'] },
  ],
  limitation: 'This observation samples telling time by daily activities, daytime and night-time, and the days of the week. Seasons and weather are not observed here.',
  parent: {
    title: 'Our day at home',
    purpose: 'Help your child talk about what happens in the morning, afternoon and evening.',
    materials: ['Your family day'],
    steps: [
      'At breakfast, ask: "Is it morning or afternoon now?"',
      'Before supper, ask: "What did you do this afternoon?"',
      'Say three days of the week together.',
    ],
  },
};

const RECEPTION_SHAPES: PackContent = {
  packId: 'zm-ece-pack-create-shapes-b-demo',
  place: 'Mongu',
  settingDescription: 'A shape-making table used only as a fictional setting for creating shapes.',
  characters: ['Namukolo', 'Monde'],
  sceneObjects: ['stick-outline', 'circle-shape', 'triangle-shape'],
  tasks: [
    { id: 'trace-shapes', kind: 'trace-shape', observationIndicatorKey: 'traces-shapes', actionWords: ['Trace'], shapes: ['circle', 'square', 'triangle'] },
    { id: 'match-shapes', kind: 'match-left-to-right', observationIndicatorKey: 'matches-shapes', actionWords: ['Match'], direction: 'left-to-right',
      pairs: [
        { pairId: 'circle', left: { iconKey: 'circle-shape' }, right: { iconKey: 'circle-shape', shownCount: 1 } },
        { pairId: 'square', left: { iconKey: 'square-shape' }, right: { iconKey: 'square-shape', shownCount: 1 } },
        { pairId: 'triangle', left: { iconKey: 'triangle-shape' }, right: { iconKey: 'triangle-shape', shownCount: 1 } },
      ],
      rightOrder: ['triangle', 'circle', 'square'] },
  ],
  facet: 'Constructing, tracing and matching a circle, a square and a triangle.',
  title: 'Making shapes in Mongu',
  purpose: 'Help learners make, name, trace and match a circle, a square and a triangle.',
  materials: [
    { text: 'Clean straight sticks, string and modelling clay' },
    { text: 'Large cardboard shapes: a circle, a square, a triangle and a rectangle' },
    { text: SHEET },
  ],
  preparation: ['Cut out the cardboard shapes.', 'Tie sticks together to show a triangle and a square.'],
  steps: [
    'I do: show each shape and count its sides together. A triangle has three sides. A square has four sides that are all the same length. A circle has no corners.',
    'We do: draw each shape in the air with a finger while saying its name.',
    'You do with objects: each learner makes one shape with sticks, string or clay and says its name.',
    'You do on paper: learners trace each shape from the green dot. Then they match each shape to the same shape.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-sides', 'How many sides does this triangle have? Count them with me.'],
    ['prompt-trace', 'Start at the green dot and trace slowly around the shape.'],
    ['prompt-match', 'Draw a line from each shape to the same shape.'],
  ],
  story: 'Namukolo and Monde make shapes in Mongu. Namukolo uses four sticks of the same length to make a square. Monde uses three sticks to make a triangle. Then they bend soft string into a round circle, like the sun. They count the sides of each shape.',
  safetyNotes: ['Use clean sticks without splinters. Use clay or dough that is safe for children.'],
  competenceLink: 'The source asks Reception learners to construct shapes with various materials, to create 2D shapes and to trace and draw shapes. The rectangle is shown with the cardboard shapes; 3D shapes are not covered.',
  indicators: [
    { key: 'makes-shape', text: 'Makes a circle, square or triangle with sticks, string or clay', taskIds: ['trace-shapes'] },
    { key: 'traces-shapes', text: 'Traces each shape from the start dot', taskIds: ['trace-shapes'] },
    { key: 'matches-shapes', text: 'Matches each shape to the same shape', taskIds: ['match-shapes'] },
  ],
  limitation: 'This observation samples making, tracing and matching 2D shapes. 3D shapes and comparing size and colour are not observed here.',
  parent: {
    title: 'A shape hunt at home',
    purpose: 'Help your child find circles, squares, triangles and rectangles at home.',
    materials: ['Things at home such as a plate, a door, a window and some sticks'],
    steps: [
      'Look at a plate. Ask: "What shape is this?"',
      'Look at a door. Count its four sides together.',
      'Make a triangle with three sticks or spoons.',
    ],
  },
};

const RECEPTION_OPERATIONS: PackContent = {
  packId: 'zm-ece-pack-operations-b-demo',
  place: 'Kasama',
  settingDescription: 'A family fruit stall used only as a fictional setting for adding and taking away.',
  characters: ['Bupe', 'Mutinta'],
  sceneObjects: ['banana-outline', 'bottle-top-outline'],
  tasks: [
    { id: 'add-bananas', kind: 'picture-operation', observationIndicatorKey: 'adds', actionWords: ['Count', 'Circle'],
      rows: [
        { id: 'four-and-three', operation: 'add', iconKey: 'banana-outline', startCount: 4, changeCount: 3, choices: [6, 7, 8], correctNumeral: 7 },
        { id: 'three-and-three', operation: 'add', iconKey: 'banana-outline', startCount: 3, changeCount: 3, choices: [7, 5, 6], correctNumeral: 6 },
      ] },
    { id: 'take-bananas', kind: 'picture-operation', observationIndicatorKey: 'takes-away', actionWords: ['Count', 'Circle'],
      rows: [
        { id: 'seven-take-three', operation: 'take-away', iconKey: 'banana-outline', startCount: 7, changeCount: 3, choices: [3, 4, 5], correctNumeral: 4 },
        { id: 'six-take-four', operation: 'take-away', iconKey: 'banana-outline', startCount: 6, changeCount: 4, choices: [4, 2, 3], correctNumeral: 2 },
      ] },
  ],
  facet: 'Adding two groups up to a sum of 10 and taking away up to a difference of 9, with objects and pictures.',
  title: 'Adding and taking away in Kasama',
  purpose: 'Help learners put two groups together and count them all, and take some away and count what is left.',
  materials: [
    { text: 'Ten clean bottle tops to use as counters', iconKey: 'bottle-top-outline', quantity: 10 },
    { text: 'A cloth or tray to work on' },
    { text: SHEET },
  ],
  preparation: ['Put ten bottle tops on the tray.', 'Prepare two short spoken stories about adding and taking away fruit.'],
  steps: [
    'I do: put down 4 bottle tops, then 3 more. Count them all: 1, 2, 3, 4, 5, 6, 7. Then put down 8 bottle tops, take 2 away and count what is left: 6.',
    'We do: tell a story together: "We have 5 mangoes and pick 2 more. How many mangoes do we have now?" Count with the bottle tops.',
    'You do with objects: each learner solves one adding story and one taking-away story with bottle tops.',
    'You do on paper: in the adding rows, count all the bananas. In the taking-away rows, the crossed-out bananas are sold; count the bananas left. Circle the numeral.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-add', 'Here are some bananas, and here are some more. Count them all together.'],
    ['prompt-take-away', 'The crossed-out bananas are sold. How many bananas are left?'],
    ['prompt-circle', 'Circle the numeral that shows your answer.'],
  ],
  story: 'Bupe and Mutinta help at their family stall in Kasama. Bupe puts 4 bananas on the table. Mutinta adds 3 more. Together they count 7 bananas. Later, a customer buys 3 bananas. Bupe and Mutinta count the bananas that are left so they know how many they can still sell.',
  safetyNotes: [OBJECT_SAFETY],
  competenceLink: 'The source asks Reception learners to add concrete objects up to a sum of 10 and to subtract up to a difference of 9. Learners use real objects before pictures.',
  indicators: [
    { key: 'adds', text: 'Adds two pictured groups and chooses the numeral for the total', taskIds: ['add-bananas'] },
    { key: 'takes-away', text: 'Takes away and counts what is left', taskIds: ['take-bananas'] },
  ],
  limitation: 'This observation samples adding and taking away with objects and pictures within 10. Writing the + and - signs is not observed here.',
  parent: {
    title: 'Add and take away at home',
    purpose: 'Help your child put groups together and take some away, up to 10.',
    materials: ['Up to 10 safe things, such as spoons or large bottle tops'],
    steps: [
      'Put down 4 spoons, then 2 more. Ask: "How many spoons are there now?"',
      'Put down 6 bottle tops. Take 2 away. Ask: "How many are left?"',
      'Let your child touch each thing as they count aloud.',
    ],
  },
  colouring: { iconKey: 'banana-outline', count: 4 },
};

const NURSERY_OWN_NAME: PackContent = {
  packId: 'zm-ece-pack-own-name-a-demo',
  place: 'Livingstone',
  settingDescription: 'A circle game used only as a fictional setting for telling one’s own name.',
  characters: ['Chileshe', 'Tandi'],
  sceneObjects: ['ball-outline'],
  tasks: [],
  facet: 'Responding to own name and saying "My name is ..." in English.',
  title: 'Telling my name in Livingstone',
  purpose: 'Help learners respond when they hear their name and say "My name is ..." in English.',
  materials: [{ text: 'A soft ball or beanbag to roll in the circle' }],
  preparation: ['Arrange the learners in an open circle so that everyone can see everyone else.'],
  steps: [
    'I do: hold the ball and say: "Hello! My name is ..." using your own name. Ask: "What is your name?"',
    'We do: sing or chant together: "What is your name? Tell us your name!"',
    'You do speaking: roll the ball to a learner and ask: "What is your name?" Help the learner to say: "My name is ..." Continue round the circle.',
    'You do listening: call each learner’s name. The learner raises a hand and says: "Present!"',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-present', 'When you hear your name, raise your hand and say: "Present!"'],
    ['prompt-ask-name', 'What is your name? Say: "My name is ..."'],
    ['prompt-clap', 'Let us clap for our friend!'],
  ],
  story: 'Chileshe and Tandi sit in a friendly circle in Livingstone. The teacher rolls a soft red ball across the mat to Chileshe. Chileshe holds the ball and says, "My name is Chileshe!" Then Chileshe rolls the ball to Tandi. Tandi says, "My name is Tandi!" Everyone claps.',
  safetyNotes: ['Give everyone enough room to sit. Roll the ball gently along the floor.'],
  competenceLink: 'The source asks learners to respond to their own name, by raising a hand or saying "present", and to tell their own name: "What is your name? My name is ...". Names are only spoken; nothing about a child is written down.',
  indicators: [
    { key: 'responds', text: 'Responds when their name is called, by raising a hand or saying "Present"', taskIds: [] },
    { key: 'tells-name', text: 'Says their own name when asked "What is your name?"', taskIds: [] },
    { key: 'sentence', text: 'Uses the sentence "My name is ..."', taskIds: [] },
  ],
  limitation: 'This observation samples responding to and telling one’s own name aloud. Reading or writing names is not observed here.',
  parent: {
    title: 'Say my name at home',
    purpose: 'Help your child feel confident saying their name in English.',
    materials: ['A few minutes of talking together'],
    steps: [
      'Ask your child: "What is your name?"',
      'Help your child answer: "My name is ..."',
      'Take turns: your child asks your name and you answer.',
    ],
  },
};

const NURSERY_COMMANDS: PackContent = {
  packId: 'zm-ece-pack-commands-a-demo',
  place: 'Chipata',
  settingDescription: 'An action game used only as a fictional setting for listening and responding to commands.',
  characters: ['Chanda', 'Bwalya'],
  sceneObjects: ['ball-outline'],
  tasks: [],
  facet: 'Listening to simple English commands, acting them out and giving a command to a friend.',
  title: 'Action commands in Chipata',
  purpose: 'Help learners listen to simple English commands, act them out and give a command to a friend.',
  materials: [{ text: 'A small shaker or drum for start and stop signals' }],
  preparation: ['Clear a safe, dry space for moving and jumping.'],
  steps: [
    'I do: say "Stand up!" and stand up. Say "Sit down!" and sit down. Say "Jump!" and jump once.',
    'We do: play "Teacher says". Say: "Teacher says jump!" Learners jump together.',
    'You do listening: give one command to one learner or a small group, such as "Raise your hand!" or "Come here!".',
    'You do speaking: let a learner give a command to a friend, such as "Sit down, please."',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-stand-sit', 'Listen carefully: Stand up! Now sit down!'],
    ['prompt-jump-hand', 'Jump! Now raise your hand!'],
    ['prompt-friend', 'Tell your friend to sit down. Say: "Sit down, please."'],
  ],
  story: 'Chanda and Bwalya play an action game with their class in Chipata. The teacher says, "Stand up!" and all the children stand up. The teacher says, "Jump!" and Chanda jumps high. When the teacher says, "Sit down quietly," Bwalya sits on the mat. They listen carefully to every word.',
  safetyNotes: ['Make sure the floor is dry and clear before learners jump.'],
  competenceLink: 'The source asks learners to listen and respond to simple commands, such as sit down, stand up, jump, come here and raise your hand, and to give simple commands to friends.',
  indicators: [
    { key: 'stand-sit', text: 'Responds to "Stand up" and "Sit down"', taskIds: [] },
    { key: 'jump-hand', text: 'Responds to "Jump" and "Raise your hand"', taskIds: [] },
    { key: 'gives-command', text: 'Gives a simple command to a friend', taskIds: [] },
  ],
  limitation: 'This observation samples responding to and giving one-step commands. Commands to write and read are not observed here.',
  parent: {
    title: 'An action game at home',
    purpose: 'Help your child listen to simple English action words.',
    materials: ['A small, safe space at home'],
    steps: [
      'Give your child a command with a smile: "Stand up!"',
      'Give another command: "Sit down!" Then: "Jump!"',
      'Let your child give you a command, and you do it.',
    ],
  },
};

const NURSERY_BIG_SMALL: PackContent = {
  packId: 'zm-ece-pack-big-small-a-demo',
  place: 'Kasama',
  settingDescription: 'A kitchen used only as a fictional setting for describing things by size.',
  characters: ['Bupe', 'Mutinta'],
  sceneObjects: ['pot-outline', 'cup-outline', 'basket-outline'],
  tasks: [
    { id: 'circle-size', kind: 'circle-pictures', observationIndicatorKey: 'points-size', actionWords: ['Circle'],
      rows: [
        { id: 'big-pot', rule: 'big', pictures: [{ iconKey: 'pot-outline', size: 'small' }, { iconKey: 'pot-outline', size: 'big' }] },
        { id: 'small-ball', rule: 'small', pictures: [{ iconKey: 'ball-outline', size: 'big' }, { iconKey: 'ball-outline', size: 'small' }, { iconKey: 'ball-outline', size: 'big' }] },
        { id: 'big-basket', rule: 'big', pictures: [{ iconKey: 'basket-outline', size: 'big' }, { iconKey: 'basket-outline', size: 'small' }] },
      ] },
  ],
  facet: 'Describing familiar things with the size words "big" and "small".',
  title: 'Big and small in Kasama',
  purpose: 'Help learners describe real and pictured things with the words "big" and "small".',
  materials: [
    { text: 'A big pot and a small cup' },
    { text: 'A big leaf and a small leaf' },
    { text: SHEET },
  ],
  preparation: ['Set out pairs of things in two sizes, such as a big ball and a small ball.', 'Practise the actions: arms wide for "big", hands close together for "small".'],
  steps: [
    'I do: hold up the big pot with your arms wide: "This is a big pot." Hold up the small cup: "This is a small cup."',
    'We do: show two things together. Ask: "Which one is big? Which one is small?" Say the words together with the actions.',
    'You do with objects: give a learner two leaves. Ask the learner to show you the big one and the small one.',
    'You do on paper: say the rule for each row. Row 1: "Circle the big one." Row 2: "Circle the small one." Row 3: "Circle the big one."',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-actions', 'Stretch your arms wide: big! Bring your hands close: small!'],
    ['prompt-describe', 'Look at this basket. Is it big or small?'],
    ['prompt-sentence', 'Tell me about the pot. Say: "It is a big pot."'],
  ],
  story: 'Bupe and Mutinta unpack a basket in a kitchen in Kasama. Mutinta lifts out a big black cooking pot. Bupe lifts out a small cup. Mutinta says, "Look at the big pot!" Bupe says, "Look at the small cup!" They look for more big and small things in the kitchen.',
  safetyNotes: ['Use light things without sharp edges for learners to hold.'],
  competenceLink: 'The source asks learners to use language to describe things by attributes such as size: small and big, for example a big or small pot.',
  indicators: [
    { key: 'points-size', text: 'Points to the big one or the small one when asked', taskIds: ['circle-size'] },
    { key: 'says-size', text: 'Uses the words "big" and "small" to describe a thing', taskIds: ['circle-size'] },
  ],
  limitation: 'This observation samples describing things as big or small. Colour and other attributes are not observed here.',
  parent: {
    title: 'Find big and small things',
    purpose: 'Help your child use the words "big" and "small" at home.',
    materials: ['Two spoons or two cups of different sizes'],
    steps: [
      'Hold up a big spoon and a small spoon.',
      'Ask your child: "Which one is big? Which one is small?"',
      'Ask your child to bring you one small thing and one big thing.',
    ],
  },
};

const NURSERY_FOOD_HYGIENE: PackContent = {
  packId: 'zm-ece-pack-food-hygiene-a-demo',
  place: 'Mongu',
  settingDescription: 'A snack time used only as a fictional setting for talking about food hygiene.',
  characters: ['Likando', 'Namukolo'],
  sceneObjects: ['mango-outline', 'plate-outline', 'cup-outline'],
  tasks: [],
  facet: 'Using English phrases about food hygiene: wash the fruit, cover the food and drink clean water.',
  title: 'Clean food and water in Mongu',
  purpose: 'Help learners say and act out "Wash the fruit", "Cover the food" and "Drink clean water".',
  materials: [
    { text: 'A mango, a bowl of clean water and a clean plate' },
    { text: 'A clean food net or cloth cover' },
    { text: 'A clean cup' },
  ],
  preparation: ['Put the mango on the clean plate.', 'An adult fills the bowl with clean water for washing.'],
  steps: [
    'I do: hold up the mango. Say: "Before we eat, we wash the fruit!" Wash the mango in the bowl. Cover the plate with the net: "We cover the food to keep the flies away!"',
    'We do: act it out together while chanting: "Wash, wash, wash the fruit! Cover, cover, cover the food!"',
    'You do speaking: learners take turns to cover the food and say "Cover the food!", and to pretend to drink and say "Drink clean water."',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-wash', 'What do we do to fruit before we eat it? Say: "Wash the fruit!"'],
    ['prompt-cover', 'Why do we cover food? Say: "To keep the flies away!"'],
    ['prompt-water', 'What kind of water do we drink? Say: "Clean water!"'],
  ],
  story: 'Likando and Namukolo help to prepare a snack in Mongu. Likando washes each mango in a bowl of clean water. Namukolo puts the mangoes on a clean plate and covers them with a net. She says, "We cover the food so that no flies touch it." Then they drink cups of clean water.',
  safetyNotes: ['An adult handles the water. Learners do not drink from the washing bowl.', 'Use clean drinking water. Remind learners never to drink dirty or standing water.'],
  competenceLink: 'The source asks learners to use appropriate language to talk about food hygiene, such as covering food, washing fruits and drinking clean water, and to role-play good practices.',
  indicators: [
    { key: 'wash', text: 'Says "Wash the fruit" or shows washing fruit before eating', taskIds: [] },
    { key: 'cover', text: 'Says "Cover the food" or shows covering food', taskIds: [] },
    { key: 'role-play', text: 'Takes part in the food hygiene role play with others', taskIds: [] },
  ],
  limitation: 'This observation samples spoken language and role play about food hygiene. Cooking is not observed here.',
  parent: {
    title: 'Clean food at home',
    purpose: 'Help your child wash fruit and cover food before eating.',
    materials: ['Fruit, clean water and a clean cloth or cover'],
    steps: [
      'Before eating fruit, wash it together with clean water. Say: "Wash the fruit!"',
      'Cover the food bowl with a clean plate or cloth. Say: "Cover the food!"',
      'Praise your child for keeping food safe from flies.',
    ],
  },
};

const NURSERY_BOOK_HANDLING: PackContent = {
  packId: 'zm-ece-pack-book-handling-a-demo',
  place: 'Solwezi',
  settingDescription: 'A reading corner used only as a fictional setting for handling books.',
  characters: ['Mwansa', 'Chipo'],
  sceneObjects: ['book-outline'],
  tasks: [],
  facet: 'Holding a book the right way up, turning pages gently and putting books away safely.',
  title: 'Caring for books in Solwezi',
  purpose: 'Help learners hold books the right way up, turn pages gently and keep books away from water and food.',
  materials: [
    { text: 'Strong picture books or board books' },
    { text: 'A shelf or box for the books' },
  ],
  preparation: ['Choose books with clear front covers and strong pages.', 'Clear a clean, dry table.'],
  steps: [
    'I do: hold a book the right way up with the cover facing the learners. Open the cover and turn the pages gently by the top corner.',
    'We do: practise "gentle fingers" in the air: pinch the corner and turn slowly.',
    'You do with objects: give each learner a book. The learner holds it the right way up, turns three pages gently and puts it back on the shelf.',
    'We talk: ask why we keep books away from water and food, and why we never tear or chew pages.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-upright', 'Look at the picture on the front. Is the book the right way up?'],
    ['prompt-turn', 'Use gentle fingers. Turn one page at a time by the corner.'],
    ['prompt-protect', 'Why do we keep water and food away from books?'],
  ],
  story: 'Mwansa and Chipo visit the reading corner in Solwezi. Mwansa picks up a picture book with clean hands. He holds it the right way up, so the animals on the cover stand on their feet. Chipo turns the pages slowly and gently by the corner. When they finish, they put the book back on the shelf.',
  safetyNotes: ['Check that the books have no sharp edges or loose staples.'],
  competenceLink: 'The source asks learners to discuss and role-play correct book handling: shelving, keeping books away from water and food, not chewing or tearing pages, and handling books gently.',
  indicators: [
    { key: 'upright', text: 'Holds a book the right way up with the front cover showing', taskIds: [] },
    { key: 'turns', text: 'Turns pages one at a time without tearing', taskIds: [] },
    { key: 'puts-away', text: 'Keeps the book away from food and water and puts it back on the shelf', taskIds: [] },
  ],
  limitation: 'This observation samples handling and caring for books. Reading words is not observed here.',
  parent: {
    title: 'Look at a book together',
    purpose: 'Help your child hold a book gently and turn the pages one by one.',
    materials: ['Any book, magazine or picture leaflet at home'],
    steps: [
      'Give the book to your child. See whether they hold it the right way up.',
      'Look at the pictures together. Let your child turn the pages gently by the corner.',
      'Put the book away in a safe, dry place when you finish.',
    ],
  },
};

/** Competence ID → prepared content. */
export const STARTER_SET_2: Record<string, PackContent> = {
  'zm-ece-2024-pms-a-0.1.1.1.1': NURSERY_LIVING,
  'zm-ece-2024-pms-a-0.1.1.3.1': NURSERY_MONEY,
  'zm-ece-2024-pms-a-0.1.1.3.2': NURSERY_WASTE,
  'zm-ece-2024-pms-a-0.1.2.1.1': NURSERY_BODY_CARE,
  'zm-ece-2024-pms-a-0.1.3.1.1': NURSERY_DAY_NIGHT,
  'zm-ece-2024-pms-b-0.2.1.1.1': RECEPTION_LIVING,
  'zm-ece-2024-pms-b-0.2.1.3.2': RECEPTION_WASTE,
  'zm-ece-2024-pms-b-0.2.2.1.1': RECEPTION_SENSES,
  'zm-ece-2024-pms-b-0.2.3.1.1': RECEPTION_TIME,
  'zm-ece-2024-pms-b-0.2.4.1.1': RECEPTION_SHAPES,
  'zm-ece-2024-pms-b-0.2.5.1.1': RECEPTION_OPERATIONS,
  'zm-ece-2024-eng-a-0.1.1.1.1': NURSERY_OWN_NAME,
  'zm-ece-2024-eng-a-0.1.2.2.1': NURSERY_COMMANDS,
  'zm-ece-2024-eng-a-0.1.4.1.1': NURSERY_BIG_SMALL,
  'zm-ece-2024-eng-a-0.1.8.1.3': NURSERY_FOOD_HYGIENE,
  'zm-ece-2024-eng-a-0.1.9.1.1': NURSERY_BOOK_HANDLING,
};
