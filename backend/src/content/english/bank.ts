import type { EnglishBank } from './bank-types.ts';

/**
 * Prepared English items by outcome. Original sentences and situations set in ordinary Ugandan
 * school and community life; checked by bank.test.ts with the same rules as Muse-written items.
 */
export const ENGLISH_BANK: Readonly<Record<string, EnglishBank>> = {
  'UG-LS-ENG-2019-S1-T2-AT-THE-MARKET-I': {
    kind: 'punctuation',
    notes: {
      explanation: 'Punctuation marks help a reader to understand a sentence. A capital letter starts a sentence and a name. A full stop ends a statement. A question mark ends a question. Commas separate items in a list.',
      keyWords: [
        { term: 'punctuation mark', meaning: 'a sign such as . , ? or ! that shows how to read a sentence' },
        { term: 'capital letter', meaning: 'a big letter, such as A or K, used at the start of a sentence and for names of people and places' },
        { term: 'full stop', meaning: 'the mark . at the end of a statement' },
        { term: 'question mark', meaning: 'the mark ? at the end of a question' },
        { term: 'comma', meaning: 'the mark , used to separate items in a list' },
      ],
      steps: [
        'Read the sentence aloud and listen for where it ends.',
        'Decide whether it is a statement or a question.',
        'Put a capital letter at the start and on every name of a person or place.',
        'Put commas between items in a list. Use "and" before the last item without a comma.',
        'End with a full stop or a question mark.',
      ],
      mistakes: [
        'Forgetting the capital letter on the name of a town, such as Mbale or Gulu.',
        'Putting a full stop at the end of a question.',
        'Putting a comma before "and" in a short list.',
      ],
      summary: ['Start with a capital letter.', 'Use capital letters for names of people and places.', 'Separate list items with commas.', 'End a statement with a full stop and a question with a question mark.'],
    },
    items: [
      { source: 'mama aisha sells tomatoes onions and cabbages at mbale market', answers: ['Mama Aisha sells tomatoes, onions and cabbages at Mbale Market.', 'Mama Aisha sells tomatoes, onions and cabbages at Mbale market.'], note: 'Capital letters for the name and the town; commas between the list items; a full stop at the end.' },
      { source: 'how much is one kilogram of beans', answers: ['How much is one kilogram of beans?'], note: 'It is a question, so it ends with a question mark.' },
      { source: 'okello bought sugar salt and soap for his mother', answers: ['Okello bought sugar, salt and soap for his mother.'], note: 'A capital letter for the name; commas in the list; a full stop.' },
      { source: 'the market in gulu opens early on saturday', answers: ['The market in Gulu opens early on Saturday.'], note: 'Capital letters for the town and the day of the week.' },
      { source: 'do you sell fresh fish from lake kyoga', answers: ['Do you sell fresh fish from Lake Kyoga?'], note: 'Lake Kyoga is a name, so both words take capital letters. It is a question.' },
      { source: 'nakato carried mangoes oranges and bananas in a basket', answers: ['Nakato carried mangoes, oranges and bananas in a basket.'], note: 'A comma after each list item except before "and".' },
      { source: 'where did you buy these sweet potatoes', answers: ['Where did you buy these sweet potatoes?'], note: 'A question word begins the sentence, so it ends with a question mark.' },
      { source: 'every tuesday traders from soroti bring groundnuts to the market', answers: ['Every Tuesday, traders from Soroti bring groundnuts to the market.', 'Every Tuesday traders from Soroti bring groundnuts to the market.'], note: 'Capital letters for the day and the town. A comma after "Every Tuesday" is allowed but not required.' },
      { source: 'the trader counted the money and gave me my change', answers: ['The trader counted the money and gave me my change.'], note: 'A capital letter at the start and a full stop at the end. No comma is needed before "and" here.' },
      { source: 'can i pay with mobile money', answers: ['Can I pay with mobile money?'], note: 'The word "I" is always a capital letter. It is a question.' },
      { source: 'we bought rice maize flour cooking oil and salt for the school trip', answers: ['We bought rice, maize flour, cooking oil and salt for the school trip.'], note: 'Commas separate the items; "maize flour" and "cooking oil" are single items.' },
      { source: 'peter and ruth sell second-hand clothes near the bus park in jinja', answers: ['Peter and Ruth sell second-hand clothes near the bus park in Jinja.'], note: 'Capital letters for both names and the town.' },
      { source: 'is the market closed on sunday', answers: ['Is the market closed on Sunday?'], note: 'A capital letter for the day of the week and a question mark at the end.' },
      { source: 'my aunt in kabale grows irish potatoes carrots and peas', answers: ['My aunt in Kabale grows Irish potatoes, carrots and peas.'], note: '"Kabale" and "Irish" take capital letters; commas separate the list.' },
      { source: 'the price of a tray of eggs went up last week', answers: ['The price of a tray of eggs went up last week.'], note: 'A statement: capital letter at the start and full stop at the end.' },
    ],
    writing: [
      { title: 'A day at the market', situation: 'Your class is collecting stories about markets in your area for the school notice board. Each learner will write about one visit to a market, with clear punctuation so that younger learners can read it easily.', task: 'Write a short paragraph about a visit to a market.', requiredContent: ['the name of the market and the town', 'at least three things you saw or bought, written as a list', 'one question you asked a trader, in your own words', 'how the visit ended'], words: [80, 120] },
      { title: 'A shopping list and a note', situation: 'Your guardian has asked you to go to the market on Saturday. Before you go, you write a note to your guardian to say what you will buy and to ask about anything you are not sure of.', task: 'Write a short note to your guardian.', requiredContent: ['what you will buy, written as a list with commas', 'the name of the market', 'one question about the money or the items', 'when you will come back'], words: [80, 120] },
      { title: 'Our school canteen', situation: 'The school canteen committee wants learners to describe what the canteen sells and how it could serve learners better. The best descriptions will be read at assembly.', task: 'Write a short paragraph describing the school canteen.', requiredContent: ['the things the canteen sells, as a list', 'the days it is busiest', 'one question learners often ask the canteen staff', 'one suggestion to improve it'], words: [80, 120] },
    ],
  },
};
