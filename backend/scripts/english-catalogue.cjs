// Adds the verified Uganda lower-secondary English syllabus to the JSON catalogue.
// Outcomes were transcribed from rendered syllabus pages 21-80 (PDF pp. 23-82).
const fs = require('fs'); const path = require('path');
const SOURCE_TOPICS = [
  {
    "grade": 1,
    "termSource": "1",
    "theme": "PERSONAL",
    "detailNo": 1,
    "detailTitle": "PERSONAL LIFE AND FAMILY",
    "periods": 24,
    "competency": "The Learner narrates experiences, reads and responds to stories about personal and family life.",
    "detailPage": 23,
    "outcomes": [
      {
        "letter": "a",
        "text": "communicate information and opinions about families and family life (k, gs)",
        "pdfPage": 23
      },
      {
        "letter": "b",
        "text": "interpret and construct graphical/pictorial representations of families (k, s)",
        "pdfPage": 23
      },
      {
        "letter": "c",
        "text": "express likes and dislikes (k, v)",
        "pdfPage": 23
      },
      {
        "letter": "d",
        "text": "use abstract nouns (s)",
        "pdfPage": 23
      },
      {
        "letter": "e",
        "text": "use correct forms of the verb ‘to be’ in the present tense(k)",
        "pdfPage": 23
      },
      {
        "letter": "f",
        "text": "use all forms of personal pronouns in conversations and writing(k)",
        "pdfPage": 23
      }
    ],
    "plannerTitle": "Personal life and family",
    "plannerTheme": "Personal",
    "plannerTerm": 1,
    "plannerPeriods": 24
  },
  {
    "grade": 1,
    "termSource": "1",
    "theme": "PUBLIC/ EDUCATIONAL",
    "detailNo": 2,
    "detailTitle": "FINDING INFORMATION",
    "periods": 26,
    "competency": "The learner finds the information they need, carries out surveys, interprets oral and recorded materials and reads including use of information from different sources for a variety of purposes.",
    "detailPage": 24,
    "outcomes": [
      {
        "letter": "a",
        "text": "identify different sources of information (k)",
        "pdfPage": 24
      },
      {
        "letter": "b",
        "text": "find sources of information in a library (k)",
        "pdfPage": 24
      },
      {
        "letter": "c",
        "text": "use media correctly and responsibly to find information (k, v, gs)",
        "pdfPage": 24
      },
      {
        "letter": "d",
        "text": "extract and present information from recorded material (s, v)",
        "pdfPage": 25
      },
      {
        "letter": "e",
        "text": "summarize printed materials (s)",
        "pdfPage": 25
      },
      {
        "letter": "f",
        "text": "appreciate the different language used in reference materials (u, v)",
        "pdfPage": 25
      },
      {
        "letter": "g",
        "text": "conduct a survey (k)",
        "pdfPage": 25
      },
      {
        "letter": "h",
        "text": "use a variety of question forms (s)",
        "pdfPage": 25
      },
      {
        "letter": "i",
        "text": "pronounce soft and hard consonants(s)",
        "pdfPage": 25
      },
      {
        "letter": "j",
        "text": "pronounce sounds of combined vowels (s)",
        "pdfPage": 25
      },
      {
        "letter": "k",
        "text": "use comparatives and superlatives(k)",
        "pdfPage": 25
      }
    ],
    "plannerTitle": "Finding information",
    "plannerTheme": "Public Education",
    "plannerTerm": 1,
    "plannerPeriods": 26
  },
  {
    "grade": 1,
    "termSource": "1",
    "theme": "PERSONAL /PUBLIC",
    "detailNo": 3,
    "detailTitle": "FOOD",
    "periods": 22,
    "competency": "The learner discusses the types of food grown in different parts of the country and how they can be prepared for consumption, and expresses personal likes and dislikes and appreciates mealtime etiquette.",
    "detailPage": 26,
    "outcomes": [
      {
        "letter": "a",
        "text": "identify the food that is grown in the different areas of Uganda(k)",
        "pdfPage": 26
      },
      {
        "letter": "b",
        "text": "interpret recipes/articles/passages about food and nutrition(u)",
        "pdfPage": 26
      },
      {
        "letter": "c",
        "text": "sequence actions/events (k)",
        "pdfPage": 26
      },
      {
        "letter": "d",
        "text": "give instructions clearly(k, v)",
        "pdfPage": 26
      },
      {
        "letter": "e",
        "text": "use ‘some’/‘any’ countable and non- countable nouns (k)",
        "pdfPage": 26
      },
      {
        "letter": "f",
        "text": "use adjectives to describe taste (k)",
        "pdfPage": 26
      },
      {
        "letter": "g",
        "text": "identify and appreciate table manners and etiquette(k)",
        "pdfPage": 27
      },
      {
        "letter": "h",
        "text": "use verbs of preference(k)",
        "pdfPage": 27
      },
      {
        "letter": "i",
        "text": "pronounce short and long vowel sounds (s)",
        "pdfPage": 27
      }
    ],
    "plannerTitle": "Food",
    "plannerTheme": "Personal /Public",
    "plannerTerm": 1,
    "plannerPeriods": 22
  },
  {
    "grade": 1,
    "termSource": "2",
    "theme": "PUBLIC/PERSONAL",
    "detailNo": 4,
    "detailTitle": "AT THE MARKET",
    "periods": 24,
    "competency": "The learner listens to recordings, holds conversations and writes about a visit made to the market, and uses the language in advertisements.",
    "detailPage": 28,
    "outcomes": [
      {
        "letter": "a",
        "text": "identify the value of markets to communities (k)",
        "pdfPage": 28
      },
      {
        "letter": "b",
        "text": "take part in conversations/role-plays about visits to the market (s)",
        "pdfPage": 28
      },
      {
        "letter": "c",
        "text": "extract information from conversations(s, gs)",
        "pdfPage": 28
      },
      {
        "letter": "d",
        "text": "comprehend stories/extracts about the topic (u)",
        "pdfPage": 28
      },
      {
        "letter": "e",
        "text": "organise information(s, gs)",
        "pdfPage": 28
      },
      {
        "letter": "f",
        "text": "talk and write about his/her personal experience (s, v)",
        "pdfPage": 29
      },
      {
        "letter": "g",
        "text": "use vocabulary and tenses related to market scenarios (k)",
        "pdfPage": 29
      },
      {
        "letter": "h",
        "text": "form plurals of nouns(k)",
        "pdfPage": 29
      },
      {
        "letter": "i",
        "text": "use punctuation marks appropriately(k)",
        "pdfPage": 29
      },
      {
        "letter": "j",
        "text": "appreciate advertisements and promotional materials (u, gs)",
        "pdfPage": 29
      },
      {
        "letter": "k",
        "text": "use language to persuade (s, v)",
        "pdfPage": 29
      },
      {
        "letter": "l",
        "text": "express personal opinions(s, v)",
        "pdfPage": 29
      },
      {
        "letter": "m",
        "text": "promote a book they have read (k, s)",
        "pdfPage": 29
      }
    ],
    "plannerTitle": "At the market",
    "plannerTheme": "Public/Education",
    "plannerTerm": 2,
    "plannerPeriods": 24
  },
  {
    "grade": 1,
    "termSource": "2",
    "theme": "PERSONAL/ PUBLIC/ EDUCATIONAL",
    "detailNo": 5,
    "detailTitle": "CHILDREN AT WORK",
    "periods": 24,
    "competency": "The learner discusses the types of work found in different areas and settings and different work experiences, and engage in a debate on a motion related to child labour.",
    "detailPage": 30,
    "outcomes": [
      {
        "letter": "a",
        "text": "identify the kinds of work carried out by children in their community(k)",
        "pdfPage": 30
      },
      {
        "letter": "b",
        "text": "use vocabulary related to work and the workplace (k)",
        "pdfPage": 30
      },
      {
        "letter": "c",
        "text": "compare and contrast work indifferent settings (s)",
        "pdfPage": 30
      },
      {
        "letter": "d",
        "text": "express opinions in discussions(s, v, gs)",
        "pdfPage": 30
      },
      {
        "letter": "e",
        "text": "comprehend extracts/stories/magazine articles about work which children do in different places (u)",
        "pdfPage": 30
      },
      {
        "letter": "f",
        "text": "debate a topic arising from their reading (s, v, gs)",
        "pdfPage": 30
      },
      {
        "letter": "g",
        "text": "use ‘wh’ interrogatives to question the views of others in a debate(k, s)",
        "pdfPage": 30
      },
      {
        "letter": "h",
        "text": "use adverbs of time (k)",
        "pdfPage": 30
      }
    ],
    "plannerTitle": "Children at Work",
    "plannerTheme": "Personal/Public/Education",
    "plannerTerm": 2,
    "plannerPeriods": 24
  },
  {
    "grade": 1,
    "termSource": "2",
    "theme": "PUBLIC",
    "detailNo": 6,
    "detailTitle": "ENVIRONMENT AND POLLUTION",
    "periods": 24,
    "competency": "The learner carries out research and talks about the environment and pollution, and suggests ways of reducing pollution.",
    "detailPage": 31,
    "outcomes": [
      {
        "letter": "a",
        "text": "appreciate different environments (u, v)",
        "pdfPage": 31
      },
      {
        "letter": "b",
        "text": "recognise types of pollution (u)",
        "pdfPage": 31
      },
      {
        "letter": "c",
        "text": "comprehend recorded articles/short talks on the topic(u, gs)",
        "pdfPage": 31
      },
      {
        "letter": "d",
        "text": "carry out research (k)",
        "pdfPage": 31
      },
      {
        "letter": "e",
        "text": "use adjectives and adverbs to describe the causes and effects of pollution (k)",
        "pdfPage": 31
      },
      {
        "letter": "f",
        "text": "express their opinions clearly on public issues (s, gs)",
        "pdfPage": 31
      },
      {
        "letter": "g",
        "text": "suggest solutions to problems(s, gs)",
        "pdfPage": 31
      },
      {
        "letter": "h",
        "text": "use modals (k)",
        "pdfPage": 31
      },
      {
        "letter": "i",
        "text": "use vocabulary related to pollution (k)",
        "pdfPage": 32
      }
    ],
    "plannerTitle": "Environment and Pollution",
    "plannerTheme": "Public",
    "plannerTerm": 2,
    "plannerPeriods": 24
  },
  {
    "grade": 1,
    "termSource": "3",
    "theme": "PUBLIC/ EDUCATIONAL",
    "detailNo": 7,
    "detailTitle": "URBAN AND RURAL LIFE",
    "periods": 25,
    "competency": "The learner listens to and reads factual texts for information to support their arguments in discussions/ debates and write creatively on the topic of urban and rural life.",
    "detailPage": 33,
    "outcomes": [
      {
        "letter": "a",
        "text": "state advantages and disadvantages of urban and rural life (s, v)",
        "pdfPage": 33
      },
      {
        "letter": "b",
        "text": "take part in conversations/role-plays about visits to the market (s, v)",
        "pdfPage": 33
      },
      {
        "letter": "c",
        "text": "appreciate written accounts of young people’s experiences of success in different settings(u, gs, v)",
        "pdfPage": 33
      },
      {
        "letter": "d",
        "text": "use regular and irregular verbs(k)",
        "pdfPage": 33
      },
      {
        "letter": "e",
        "text": "pronounce consonant sounds that are often confused(s)",
        "pdfPage": 33
      },
      {
        "letter": "f",
        "text": "conduct a debate on a motion related to rural/urban life (k, s, v, gs)",
        "pdfPage": 33
      },
      {
        "letter": "g",
        "text": "use adverbs of time, manner and frequency (k, v)",
        "pdfPage": 33
      },
      {
        "letter": "h",
        "text": "use the appropriate vocabulary and tenses(k)",
        "pdfPage": 33
      },
      {
        "letter": "i",
        "text": "defend his/her views in writing(s, gs)",
        "pdfPage": 34
      },
      {
        "letter": "j",
        "text": "use sentence connectors and conjunctions (k)",
        "pdfPage": 34
      },
      {
        "letter": "k",
        "text": "use comparatives and superlatives(k)",
        "pdfPage": 34
      },
      {
        "letter": "l",
        "text": "use the conditional (k)",
        "pdfPage": 34
      },
      {
        "letter": "m",
        "text": "express the future in different verb forms (k, s)",
        "pdfPage": 34
      }
    ],
    "plannerTitle": "Urban and rural life",
    "plannerTheme": "Public/Educational",
    "plannerTerm": 3,
    "plannerPeriods": 25
  },
  {
    "grade": 1,
    "termSource": "3",
    "theme": "PUBLIC",
    "detailNo": 8,
    "detailTitle": "TRAVEL",
    "periods": 29,
    "competency": "The learners reads and listens to information about travel and tourism carries out simulation exercises and role-plays related to travel.",
    "detailPage": 35,
    "outcomes": [
      {
        "letter": "a",
        "text": "make suggestions about journeys and means of transport (s)",
        "pdfPage": 35
      },
      {
        "letter": "b",
        "text": "use appropriate vocabulary and language to describe travel experiences(k)",
        "pdfPage": 35
      },
      {
        "letter": "c",
        "text": "use adverbs and adjectives related to the topic appropriately(k)",
        "pdfPage": 35
      },
      {
        "letter": "d",
        "text": "comprehend travel instructions given orally and in writing (u)",
        "pdfPage": 35
      },
      {
        "letter": "e",
        "text": "use real and unreal conditional(k)",
        "pdfPage": 35
      },
      {
        "letter": "f",
        "text": "understand specific details in broadcast information related to travel (u, gs)",
        "pdfPage": 35
      },
      {
        "letter": "g",
        "text": "get information while travelling from other travelers and oﬃcials (s, gs)",
        "pdfPage": 35
      },
      {
        "letter": "h",
        "text": "use action verbs related to giving directions(k)",
        "pdfPage": 35
      },
      {
        "letter": "j",
        "text": "scan texts for information (s, gs)",
        "pdfPage": 36
      },
      {
        "letter": "k",
        "text": "understand symbols and abbreviations in texts (u)",
        "pdfPage": 36
      },
      {
        "letter": "l",
        "text": "fill in application forms (u, gs)",
        "pdfPage": 36
      },
      {
        "letter": "m",
        "text": "make reservations using different media and for different purposes(k)",
        "pdfPage": 36
      },
      {
        "letter": "n",
        "text": "pronounce past tense endings(s)",
        "pdfPage": 36
      },
      {
        "letter": "o",
        "text": "identify the language of different greetings cards (k, u)",
        "pdfPage": 36
      },
      {
        "letter": "p",
        "text": "use conjunctions (k)",
        "pdfPage": 36
      },
      {
        "letter": "q",
        "text": "know the format of a formal letter(k)",
        "pdfPage": 36
      },
      {
        "letter": "r",
        "text": "know the conventions of formal writing (k)",
        "pdfPage": 36
      },
      {
        "letter": "s",
        "text": "use polite language(s, gs, v)",
        "pdfPage": 36
      }
    ],
    "plannerTitle": "Travel",
    "plannerTheme": "Public",
    "plannerTerm": 3,
    "plannerPeriods": 29
  },
  {
    "grade": 1,
    "termSource": "3",
    "theme": "PUBLIC /EDUCATIONAL",
    "detailNo": 9,
    "detailTitle": "EXPERIENCE OF SECONDARY SCHOOL",
    "periods": 18,
    "competency": "The learner talks about personal experiences of primary education and the first year of secondary school as a new student.",
    "detailPage": 37,
    "outcomes": [
      {
        "letter": "a",
        "text": "identify spoken and written information, instructions and rules about a new school (v, u)",
        "pdfPage": 37
      },
      {
        "letter": "b",
        "text": "use possessive and reflexive pronouns(k, u)",
        "pdfPage": 37
      },
      {
        "letter": "c",
        "text": "use the simple past tense(k, u, s)",
        "pdfPage": 37
      },
      {
        "letter": "d",
        "text": "guide a visitor around a school and give relevant information (s)",
        "pdfPage": 37
      },
      {
        "letter": "e",
        "text": "compare and contrast schools (k, s)",
        "pdfPage": 37
      },
      {
        "letter": "f",
        "text": "use the comparative and superlative forms(k, s)",
        "pdfPage": 37
      },
      {
        "letter": "g",
        "text": "appreciate oral accounts of the experiences of other learners in a new school (u, v)",
        "pdfPage": 37
      }
    ],
    "plannerTitle": "Experience of secondary school",
    "plannerTheme": "Personal Educational",
    "plannerTerm": 3,
    "plannerPeriods": 18
  },
  {
    "grade": 2,
    "termSource": "1",
    "theme": "PUBLIC/ EDUCATIONAL",
    "detailNo": 1,
    "detailTitle": "MODERN COMMUNICATION TECHNOLOGY",
    "periods": 32,
    "competency": "The learner communicates using telephones and other electronic methods of communication and shares own experiences of modern technology.",
    "detailPage": 38,
    "outcomes": [
      {
        "letter": "a",
        "text": "know modern methods of communication and their use (k)",
        "pdfPage": 38
      },
      {
        "letter": "b",
        "text": "compare and contrast communication methods (s)",
        "pdfPage": 38
      },
      {
        "letter": "c",
        "text": "use adjectives and modifiers (k)",
        "pdfPage": 38
      },
      {
        "letter": "d",
        "text": "describe their experience of using various forms of communication(s)",
        "pdfPage": 38
      },
      {
        "letter": "e",
        "text": "use the ‘wh’ questions(k)",
        "pdfPage": 38
      },
      {
        "letter": "f",
        "text": "use auxiliary/helping verbs (k)",
        "pdfPage": 38
      },
      {
        "letter": "g",
        "text": "know the pros and cons of modern communication (k)",
        "pdfPage": 38
      },
      {
        "letter": "h",
        "text": "apply the etiquette of using this technology (k, s)",
        "pdfPage": 39
      },
      {
        "letter": "i",
        "text": "use negatives(k)",
        "pdfPage": 39
      },
      {
        "letter": "j",
        "text": "understand the language registers used in different telephone communications (u, v)",
        "pdfPage": 39
      },
      {
        "letter": "k",
        "text": "use interrogative clauses(k)",
        "pdfPage": 39
      },
      {
        "letter": "l",
        "text": "know the language forms used in SMS messages/emails (k, gs)",
        "pdfPage": 39
      },
      {
        "letter": "m",
        "text": "understand features/functions/ applications on gadgets (u)",
        "pdfPage": 39
      },
      {
        "letter": "n",
        "text": "understand instructions in manuals and brochures(u, gs)",
        "pdfPage": 39
      },
      {
        "letter": "o",
        "text": "understand terminologies related to communication (u, gs)",
        "pdfPage": 39
      },
      {
        "letter": "p",
        "text": "use vocabulary related to communication technology(k)",
        "pdfPage": 39
      },
      {
        "letter": "q",
        "text": "distinguish between: ‘used to…’(habitual past tense) and ‘I am used to…’(plus the present participle of the verb) (k, s)",
        "pdfPage": 40
      }
    ],
    "plannerTitle": "Modern Communication Technology",
    "plannerTheme": "Public Educational",
    "plannerTerm": 1,
    "plannerPeriods": 32
  },
  {
    "grade": 2,
    "termSource": "1",
    "theme": "PERSONAL/ PUBLIC",
    "detailNo": 2,
    "detailTitle": "CELEBRATIONS",
    "periods": 25,
    "competency": "The learner talks and writes about the different types of celebrations and writes plans, invitations and accounts.",
    "detailPage": 41,
    "outcomes": [
      {
        "letter": "a",
        "text": "know different celebrations (k)",
        "pdfPage": 41
      },
      {
        "letter": "b",
        "text": "plan celebrations and understand the plans of other people (k, s)",
        "pdfPage": 41
      },
      {
        "letter": "c",
        "text": "use polite language to express preference (s)",
        "pdfPage": 41
      },
      {
        "letter": "d",
        "text": "use future present simple tense(k)",
        "pdfPage": 41
      },
      {
        "letter": "e",
        "text": "know the informal and formal language and register used in invitations(k, gs)",
        "pdfPage": 41
      },
      {
        "letter": "f",
        "text": "use the passive voice of verbs(s)",
        "pdfPage": 41
      },
      {
        "letter": "g",
        "text": "understand the speeches made at celebrations (u, s, gs)",
        "pdfPage": 42
      },
      {
        "letter": "h",
        "text": "use the present participle (k)",
        "pdfPage": 42
      },
      {
        "letter": "i",
        "text": "use appropriate intonation(s)",
        "pdfPage": 42
      },
      {
        "letter": "j",
        "text": "distinguish between the use of past simple and present perfect tenses(k, s)",
        "pdfPage": 42
      },
      {
        "letter": "k",
        "text": "understand written extracts about different types of celebrations(u)",
        "pdfPage": 42
      },
      {
        "letter": "l",
        "text": "use possessive adjectives, adverbs and pronouns correctly (k, s)",
        "pdfPage": 42
      }
    ],
    "plannerTitle": "Celebrations",
    "plannerTheme": "Personal/ Public",
    "plannerTerm": 1,
    "plannerPeriods": 25
  },
  {
    "grade": 2,
    "termSource": "1",
    "theme": "PERSONAL",
    "detailNo": 3,
    "detailTitle": "PARENTS AND CHILDREN",
    "periods": 21,
    "competency": "The learner understands parent-child relationships and discusses how to relate with own parents, and understands the language and body language of apology.",
    "detailPage": 43,
    "outcomes": [
      {
        "letter": "a",
        "text": "form opinions based on oral and written information (u, s)",
        "pdfPage": 43
      },
      {
        "letter": "b",
        "text": "use emotive words/words of preference (k, v, gs)",
        "pdfPage": 43
      },
      {
        "letter": "c",
        "text": "survey the opinions of others (s)",
        "pdfPage": 43
      },
      {
        "letter": "d",
        "text": "use the passive voice(k)",
        "pdfPage": 43
      },
      {
        "letter": "e",
        "text": "take part in debates(s, v)",
        "pdfPage": 43
      },
      {
        "letter": "f",
        "text": "use the active voice(k)",
        "pdfPage": 43
      },
      {
        "letter": "g",
        "text": "understand a variety of textual formats (u)",
        "pdfPage": 43
      },
      {
        "letter": "h",
        "text": "write in a specific format(s)",
        "pdfPage": 43
      },
      {
        "letter": "i",
        "text": "use appropriate language and non- verbal communication for apologies (k, s, gs)",
        "pdfPage": 44
      },
      {
        "letter": "j",
        "text": "use the imperative voice and shades of tones of adjectives (k, s, v)",
        "pdfPage": 44
      },
      {
        "letter": "k",
        "text": "use appropriate polite language(k, gs)",
        "pdfPage": 44
      },
      {
        "letter": "l",
        "text": "use result clauses(k)",
        "pdfPage": 44
      },
      {
        "letter": "m",
        "text": "use conditional phrases (k)",
        "pdfPage": 44
      },
      {
        "letter": "n",
        "text": "use modals (k)",
        "pdfPage": 44
      },
      {
        "letter": "o",
        "text": "record reported speech (k, s)",
        "pdfPage": 44
      },
      {
        "letter": "p",
        "text": "use relative/interrogative pronouns(k)",
        "pdfPage": 44
      }
    ],
    "plannerTitle": "Parents and Children",
    "plannerTheme": "Personal",
    "plannerTerm": 1,
    "plannerPeriods": 21
  },
  {
    "grade": 2,
    "termSource": "2",
    "theme": "PUBLIC",
    "detailNo": 4,
    "detailTitle": "ANTI-CORRUPTION",
    "periods": 23,
    "competency": "The learner identifies different types of corruption and talks about its dangers.",
    "detailPage": 45,
    "outcomes": [
      {
        "letter": "a",
        "text": "know different forms of corruption(k)",
        "pdfPage": 45
      },
      {
        "letter": "b",
        "text": "use the appropriate vocabulary related to corruption (k)",
        "pdfPage": 45
      },
      {
        "letter": "c",
        "text": "form personal opinions based on media accounts (u, s, v)",
        "pdfPage": 45
      },
      {
        "letter": "d",
        "text": "use connective clauses(k)",
        "pdfPage": 45
      },
      {
        "letter": "e",
        "text": "use interrogative clauses(k)",
        "pdfPage": 45
      },
      {
        "letter": "f",
        "text": "carry out an attitudinal survey (s)",
        "pdfPage": 45
      },
      {
        "letter": "g",
        "text": "use modal verbs(k)",
        "pdfPage": 45
      },
      {
        "letter": "h",
        "text": "use direct and indirect speech(k)",
        "pdfPage": 45
      },
      {
        "letter": "i",
        "text": "appreciate a manifest (u, v)",
        "pdfPage": 46
      },
      {
        "letter": "j",
        "text": "use the future tense (will, shall) (k)",
        "pdfPage": 46
      },
      {
        "letter": "k",
        "text": "construct and use a template(s)",
        "pdfPage": 46
      },
      {
        "letter": "l",
        "text": "write a formal report (k, s, u, gs)",
        "pdfPage": 46
      }
    ],
    "plannerTitle": "Anti-corruption",
    "plannerTheme": "Public",
    "plannerTerm": 2,
    "plannerPeriods": 23
  },
  {
    "grade": 2,
    "termSource": "2",
    "theme": "PUBLIC",
    "detailNo": 5,
    "detailTitle": "HUMAN RIGHTS, GENDER AND RESPONSIBILITIES",
    "periods": 25,
    "competency": "The learner talks and writes about human rights and gender, listens to speeches and debate related topics.",
    "detailPage": 47,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand a lecture delivered orally or a recorded speech (u, gs)",
        "pdfPage": 47
      },
      {
        "letter": "b",
        "text": "know the rights of different groups of people (k, v)",
        "pdfPage": 47
      },
      {
        "letter": "c",
        "text": "understand opinions on human rights and gender (u)",
        "pdfPage": 47
      },
      {
        "letter": "d",
        "text": "use opinion words and the active voice(k, gs)",
        "pdfPage": 47
      },
      {
        "letter": "e",
        "text": "debate/discuss formally sensitive/ contentious topics(s, gs)",
        "pdfPage": 48
      },
      {
        "letter": "f",
        "text": "know gender sensitive language/ vocabulary (k, u, v)",
        "pdfPage": 48
      },
      {
        "letter": "g",
        "text": "use the 3rd person pronoun",
        "pdfPage": 48
      },
      {
        "letter": "h",
        "text": "understand formats used indifferent media (u)",
        "pdfPage": 48
      },
      {
        "letter": "i",
        "text": "use past perfect and past simple tenses (s)",
        "pdfPage": 48
      },
      {
        "letter": "j",
        "text": "use modals in different tenses (k, s)",
        "pdfPage": 48
      },
      {
        "letter": "k",
        "text": "use simple present, present perfect and present continuous tenses (k, s)",
        "pdfPage": 48
      },
      {
        "letter": "l",
        "text": "use indirect speech(s)",
        "pdfPage": 48
      }
    ],
    "plannerTitle": "Human rights, gender and responsibilities",
    "plannerTheme": "Public",
    "plannerTerm": 2,
    "plannerPeriods": 25
  },
  {
    "grade": 2,
    "termSource": "2/3",
    "theme": "PUBLIC",
    "detailNo": 6,
    "detailTitle": "TOURISM, MAPS AND GIVING DIRECTIONS",
    "periods": 36,
    "competency": "The learner gives and follows directions to a given tourist site; research, read and talk about a visit; and understand the importance of tourism.",
    "detailPage": 49,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand brochures, guidebooks and other publicity materials and information in digital format about tourism(u, gs, v)",
        "pdfPage": 49
      },
      {
        "letter": "b",
        "text": "use descriptive words(k)",
        "pdfPage": 49
      },
      {
        "letter": "c",
        "text": "use compound words(k)",
        "pdfPage": 49
      },
      {
        "letter": "d",
        "text": "understand texts, keys and scale on maps and other materials related to tourism (u, gs)",
        "pdfPage": 49
      },
      {
        "letter": "e",
        "text": "understand the language forgiving directions(u)",
        "pdfPage": 49
      },
      {
        "letter": "f",
        "text": "use action words(k)",
        "pdfPage": 49
      },
      {
        "letter": "g",
        "text": "use appropriate prepositions(k)",
        "pdfPage": 49
      },
      {
        "letter": "h",
        "text": "use language to promote tourism/a tourist site (k, s)",
        "pdfPage": 50
      },
      {
        "letter": "i",
        "text": "use adjectives(k)",
        "pdfPage": 50
      },
      {
        "letter": "j",
        "text": "use prepositions(k)",
        "pdfPage": 50
      },
      {
        "letter": "k",
        "text": "plan a visit (s)",
        "pdfPage": 50
      },
      {
        "letter": "l",
        "text": "use relative clauses(k)",
        "pdfPage": 50
      },
      {
        "letter": "m",
        "text": "use the present and future tenses(k)",
        "pdfPage": 50
      },
      {
        "letter": "n",
        "text": "use prepositions(k)",
        "pdfPage": 50
      }
    ],
    "plannerTitle": "Tourism, Maps and Giving Directions",
    "plannerTheme": "Public",
    "plannerTerm": null,
    "plannerPeriods": 37
  },
  {
    "grade": 2,
    "termSource": "3",
    "theme": "PERSONAL/EDUCATIONAL",
    "detailNo": 7,
    "detailTitle": "LEISURE",
    "periods": 27,
    "competency": "The learner reads and talks about leisure and discusses how to use their free time profitably.",
    "detailPage": 51,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand the importance of leisure (u)",
        "pdfPage": 51
      },
      {
        "letter": "b",
        "text": "use ‘wh’ questions(k)",
        "pdfPage": 51
      },
      {
        "letter": "c",
        "text": "use personal pronouns(k)",
        "pdfPage": 51
      },
      {
        "letter": "d",
        "text": "use prepositions and adverbs of time(k)",
        "pdfPage": 51
      },
      {
        "letter": "e",
        "text": "understand articles/extracts about leisure pursuits (u, gs)",
        "pdfPage": 51
      },
      {
        "letter": "f",
        "text": "pronounce sounds l/r(s)",
        "pdfPage": 51
      },
      {
        "letter": "g",
        "text": "know the general principles of summary writing (k, gs)",
        "pdfPage": 51
      },
      {
        "letter": "h",
        "text": "know the difference between instruction and advice (k)",
        "pdfPage": 52
      },
      {
        "letter": "i",
        "text": "know the language for giving advice(kgs, v)",
        "pdfPage": 52
      },
      {
        "letter": "j",
        "text": "keep to a time limit in speaking (s, gs)",
        "pdfPage": 52
      },
      {
        "letter": "k",
        "text": "use phrases that express obligation and permission (k, s)",
        "pdfPage": 52
      },
      {
        "letter": "l",
        "text": "use possessive and reflexive pronouns(k)",
        "pdfPage": 52
      },
      {
        "letter": "m",
        "text": "use noun-phrase modifiers (k)",
        "pdfPage": 52
      },
      {
        "letter": "n",
        "text": "respond to negative questions/ statements politely(s, gs, v)",
        "pdfPage": 52
      }
    ],
    "plannerTitle": "Leisure",
    "plannerTheme": "Personal/ Educational",
    "plannerTerm": 3,
    "plannerPeriods": 27
  },
  {
    "grade": 2,
    "termSource": "3",
    "theme": "PERSONAL",
    "detailNo": 8,
    "detailTitle": "APPEARANCE AND GROOMING",
    "periods": 26,
    "competency": "The learner gives and follows directions to a given tourist site; research, read and talk about a visit; and understand the importance of tourism.",
    "detailPage": 53,
    "outcomes": [
      {
        "letter": "a",
        "text": "describe clothing/styles of dress (k, s, v)",
        "pdfPage": 53
      },
      {
        "letter": "b",
        "text": "use adjectives, compound words and comparatives(k)",
        "pdfPage": 53
      },
      {
        "letter": "c",
        "text": "understand anecdotes/articles/extracts on grooming(u)",
        "pdfPage": 53
      },
      {
        "letter": "d",
        "text": "use the appropriate vocabulary related to grooming(k)",
        "pdfPage": 53
      },
      {
        "letter": "e",
        "text": "use adverbs of degree(k)",
        "pdfPage": 53
      },
      {
        "letter": "f",
        "text": "use correct verb forms and language registers for various writing purposes(k)",
        "pdfPage": 53
      },
      {
        "letter": "g",
        "text": "know the casual register in speech(k)",
        "pdfPage": 53
      },
      {
        "letter": "h",
        "text": "use descriptive language(k, gs)",
        "pdfPage": 53
      },
      {
        "letter": "i",
        "text": "understand recorded/media presentations (u)",
        "pdfPage": 53
      },
      {
        "letter": "j",
        "text": "appreciate their own and their friend’s appearance (u, gs, v)",
        "pdfPage": 54
      },
      {
        "letter": "k",
        "text": "criticize other people’s mode of dress tactfully/sensitively(k, v, gs)",
        "pdfPage": 54
      },
      {
        "letter": "l",
        "text": "use prepositions in verbal and adjectival expressions(k)",
        "pdfPage": 54
      },
      {
        "letter": "m",
        "text": "use appropriate adjectives and adjectival phrases (k)",
        "pdfPage": 54
      }
    ],
    "plannerTitle": "Appearance and grooming",
    "plannerTheme": "Personal",
    "plannerTerm": 3,
    "plannerPeriods": 26
  },
  {
    "grade": 3,
    "termSource": "1",
    "theme": "PERSONAL",
    "detailNo": 1,
    "detailTitle": "CHILDHOOD MEMORIES",
    "periods": 22,
    "competency": "The learner recalls, narrates and writes about their childhood memories using habitual past tense and link words.",
    "detailPage": 55,
    "outcomes": [
      {
        "letter": "a",
        "text": "communicate a memorable experience from their childhood(s, v)",
        "pdfPage": 55
      },
      {
        "letter": "b",
        "text": "use correctly the habitual past: used to…/ would…(k)",
        "pdfPage": 55
      },
      {
        "letter": "c",
        "text": "use -ing forms(k)",
        "pdfPage": 55
      },
      {
        "letter": "d",
        "text": "apply newly acquired phrases and verbs to their writing (k)",
        "pdfPage": 56
      },
      {
        "letter": "e",
        "text": "explore the adjectives and other expressions used to describe a former teacher(k)",
        "pdfPage": 56
      },
      {
        "letter": "f",
        "text": "use similes and metaphors to describe people (k, s)",
        "pdfPage": 56
      }
    ],
    "plannerTitle": "Childhood memories",
    "plannerTheme": "Personal",
    "plannerTerm": 1,
    "plannerPeriods": 22
  },
  {
    "grade": 3,
    "termSource": "1",
    "theme": "PERSONAL",
    "detailNo": 2,
    "detailTitle": "SCHOOL CLUBS",
    "periods": 22,
    "competency": "The learner names the clubs that can be formed in schools and discusses their importance, objectives and different roles, and writes about specific purposes in the business operation of clubs.",
    "detailPage": 57,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand information about different clubs and make notes (u)",
        "pdfPage": 57
      },
      {
        "letter": "b",
        "text": "know the importance of school clubs(k)",
        "pdfPage": 57
      },
      {
        "letter": "c",
        "text": "persuade others (s, gs)",
        "pdfPage": 57
      },
      {
        "letter": "d",
        "text": "use transitive and intransitive verbs(k)",
        "pdfPage": 57
      },
      {
        "letter": "e",
        "text": "write a formal request (k, s, gs, v)",
        "pdfPage": 57
      },
      {
        "letter": "f",
        "text": "understand documents related to club meetings (agenda, attendance, minutes, resolutions, etc.) (u, gs, v)",
        "pdfPage": 58
      },
      {
        "letter": "g",
        "text": "form and use comparative and superlative forms of adjectives, e.g. to promote/ advertise their club (k, s)",
        "pdfPage": 58
      },
      {
        "letter": "h",
        "text": "know some common idioms (k)",
        "pdfPage": 58
      },
      {
        "letter": "i",
        "text": "use preference structures(k)",
        "pdfPage": 58
      },
      {
        "letter": "j",
        "text": "use descriptive adjectives(k)",
        "pdfPage": 58
      }
    ],
    "plannerTitle": "School clubs",
    "plannerTheme": "Educational",
    "plannerTerm": 1,
    "plannerPeriods": 22
  },
  {
    "grade": 3,
    "termSource": "2",
    "theme": "PERSONAL",
    "detailNo": 3,
    "detailTitle": "INTEGRITY",
    "periods": 16,
    "competency": "The learner identifies behaviour that demonstrates honesty and integrity and appreciates the qualities for self.",
    "detailPage": 59,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand recorded speeches related to honesty and integrity in personal and public life(u, v)",
        "pdfPage": 59
      },
      {
        "letter": "b",
        "text": "appreciate the importance of honesty in the home (u, gs, v)",
        "pdfPage": 59
      },
      {
        "letter": "c",
        "text": "summarise opinions (s)",
        "pdfPage": 59
      },
      {
        "letter": "d",
        "text": "identify examples of honesty/ dishonesty in public life(k)",
        "pdfPage": 59
      },
      {
        "letter": "e",
        "text": "understand and appropriately respond to various extracts/texts about honesty/ dishonesty and integrity(u, gs)",
        "pdfPage": 59
      },
      {
        "letter": "f",
        "text": "write poems, songs and compositions on integrity and use drama to convey what integrity means(s, v)",
        "pdfPage": 60
      },
      {
        "letter": "g",
        "text": "know the ‘silent’ letters in the pronunciation of English words(k)",
        "pdfPage": 60
      },
      {
        "letter": "h",
        "text": "know the past conditional tense of verbs (k)",
        "pdfPage": 60
      }
    ],
    "plannerTitle": "Integrity",
    "plannerTheme": "personal",
    "plannerTerm": 1,
    "plannerPeriods": 16
  },
  {
    "grade": 3,
    "termSource": "2",
    "theme": "EDUCATIONAL",
    "detailNo": 4,
    "detailTitle": "IDENTITY CRISIS",
    "periods": 18,
    "competency": "The learner develops self-esteem, and appreciates positively who he/she is based on cultural background and personal qualities and celebrates the personal uniqueness and that of others.",
    "detailPage": 61,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand why people have failed to fit into a community/group(u, v)",
        "pdfPage": 61
      },
      {
        "letter": "b",
        "text": "use possessives as modifiers/determiners (k)",
        "pdfPage": 61
      },
      {
        "letter": "c",
        "text": "know things they like/do not like about themselves, and their culture, community, country and/or background (k, v)",
        "pdfPage": 61
      },
      {
        "letter": "d",
        "text": "use phrases/structures in comparing and contrasting situations (s)",
        "pdfPage": 61
      },
      {
        "letter": "e",
        "text": "appreciate both the good and the bad things happening in their life (u, v, gs)",
        "pdfPage": 61
      },
      {
        "letter": "f",
        "text": "know how to avoid giving offence in responding to others’ views(k, gs)",
        "pdfPage": 62
      },
      {
        "letter": "g",
        "text": "identify non-verbal communication features used by different people in different situations(s)",
        "pdfPage": 62
      },
      {
        "letter": "h",
        "text": "know how to write formal poems/ compositions that praise (k, s, v)",
        "pdfPage": 62
      },
      {
        "letter": "i",
        "text": "use punctuation correctly: quotation marks, apostrophes and hyphens(k)",
        "pdfPage": 62
      },
      {
        "letter": "j",
        "text": "give information to others clearly in informal writing(s, v)",
        "pdfPage": 62
      },
      {
        "letter": "k",
        "text": "identify formal and informal language in texts (k, s)",
        "pdfPage": 62
      }
    ],
    "plannerTitle": "Identity crisis",
    "plannerTheme": "Personal",
    "plannerTerm": 2,
    "plannerPeriods": 18
  },
  {
    "grade": 3,
    "termSource": "2",
    "theme": "PERSONAL/ PUBLIC",
    "detailNo": 5,
    "detailTitle": "RELATIONSHIPS AND EMOTIONS",
    "periods": 25,
    "competency": "The learner describes relationships with different people and understands/learns language to express their emotions.",
    "detailPage": 63,
    "outcomes": [
      {
        "letter": "a",
        "text": "know different types of relationships within the family (u, v)",
        "pdfPage": 63
      },
      {
        "letter": "b",
        "text": "use possessives(k)",
        "pdfPage": 63
      },
      {
        "letter": "c",
        "text": "express emotions(k, v)",
        "pdfPage": 63
      },
      {
        "letter": "d",
        "text": "know and appreciate different types of relationships and emotions (k, v)",
        "pdfPage": 63
      },
      {
        "letter": "e",
        "text": "know the consequences of some relationships, such as between members of the opposite gender (k)",
        "pdfPage": 63
      },
      {
        "letter": "f",
        "text": "understand a variety of texts on the topic to form/reinforce personal opinions(u, gs)",
        "pdfPage": 64
      },
      {
        "letter": "g",
        "text": "use the relative pronoun, ‘whose’(k)",
        "pdfPage": 64
      },
      {
        "letter": "h",
        "text": "use adverbs(k)",
        "pdfPage": 64
      },
      {
        "letter": "i",
        "text": "use first/real conditional: If…, future tense (k)",
        "pdfPage": 64
      },
      {
        "letter": "j",
        "text": "use phrasal verbs(k)",
        "pdfPage": 64
      },
      {
        "letter": "k",
        "text": "use result clauses in their speaking and writing (k)",
        "pdfPage": 64
      },
      {
        "letter": "l",
        "text": "express opinions based on personal experience (s, gs, v)",
        "pdfPage": 64
      },
      {
        "letter": "m",
        "text": "write notes from discussion(s, gs)",
        "pdfPage": 64
      }
    ],
    "plannerTitle": "Relationships and emotions",
    "plannerTheme": "Personal/ Public",
    "plannerTerm": 2,
    "plannerPeriods": 25
  },
  {
    "grade": 3,
    "termSource": "2/3",
    "theme": "PUBLIC",
    "detailNo": 6,
    "detailTitle": "PATRIOTISM",
    "periods": 30,
    "competency": "The learner defines the concept of patriotism; identifies, talks and reads about tenets of patriotism; appreciate their country and discusses how it can be developed/improved.",
    "detailPage": 65,
    "outcomes": [
      {
        "letter": "a",
        "text": "know vocabulary related to patriotism (k, v)",
        "pdfPage": 65
      },
      {
        "letter": "b",
        "text": "understand patriotic symbols (u)",
        "pdfPage": 65
      },
      {
        "letter": "c",
        "text": "express patriotic feelings (s, v)",
        "pdfPage": 65
      },
      {
        "letter": "d",
        "text": "understand stories/passages/articles/ poems about patriotism (u, v)",
        "pdfPage": 66
      },
      {
        "letter": "e",
        "text": "use language related to patriotism(k)",
        "pdfPage": 66
      },
      {
        "letter": "f",
        "text": "use adverbs of degree(k)",
        "pdfPage": 66
      },
      {
        "letter": "g",
        "text": "know what people should do to demonstrate patriotism (k, v)",
        "pdfPage": 66
      },
      {
        "letter": "h",
        "text": "use regular and irregular adjectives, gradable and upgradable adjectives, noun phrases and noun-phrase modifiers (k)",
        "pdfPage": 66
      }
    ],
    "plannerTitle": "Patriotism",
    "plannerTheme": "Public",
    "plannerTerm": null,
    "plannerPeriods": 30
  },
  {
    "grade": 3,
    "termSource": "3",
    "theme": "EDUCATIONAL",
    "detailNo": 7,
    "detailTitle": "FURTHER EDUCATION",
    "periods": 25,
    "competency": "The learner talks about the benefits of continuing their studies to higher levels of education, how to qualify for admission to courses in higher and further educational establishments and the entry-level requirements of different types of jobs.",
    "detailPage": 67,
    "outcomes": [
      {
        "letter": "a",
        "text": "know the different types of higher education institutions available in the country (k)",
        "pdfPage": 67
      },
      {
        "letter": "b",
        "text": "understand gender bias/stereotyped attitudes in choices of what to study(u, v)",
        "pdfPage": 67
      },
      {
        "letter": "c",
        "text": "use conditional clauses (k)",
        "pdfPage": 67
      },
      {
        "letter": "d",
        "text": "use clauses of purpose (k)",
        "pdfPage": 67
      },
      {
        "letter": "e",
        "text": "understand opinions on gender bias in higher education, e.g. choice of course of study (u)",
        "pdfPage": 67
      },
      {
        "letter": "f",
        "text": "use opinion words with the present and past simple tenses(k)",
        "pdfPage": 67
      },
      {
        "letter": "g",
        "text": "use the past participial tense (k)",
        "pdfPage": 67
      },
      {
        "letter": "h",
        "text": "use declarative statements(k)",
        "pdfPage": 67
      },
      {
        "letter": "i",
        "text": "appreciate the role that parents can play in helping their children make decisions about further/higher education (u, v)",
        "pdfPage": 68
      },
      {
        "letter": "j",
        "text": "write convincingly in informal language (s, gs, v)",
        "pdfPage": 68
      },
      {
        "letter": "l",
        "text": "use get/got forms, get + phrasal verbs (k)",
        "pdfPage": 68
      }
    ],
    "plannerTitle": "Further Education",
    "plannerTheme": "Educational",
    "plannerTerm": 3,
    "plannerPeriods": 25
  },
  {
    "grade": 3,
    "termSource": "3",
    "theme": "PUBLIC",
    "detailNo": 8,
    "detailTitle": "BANKING/MONEY",
    "periods": 20,
    "competency": "The learner acquires the language used in managing money and banking and handles different situations related to money and banking.",
    "detailPage": 69,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand information and vocabulary related to banking/money(u)",
        "pdfPage": 69
      },
      {
        "letter": "b",
        "text": "understand and use abbreviations/ acronyms used in banking(u, gs)",
        "pdfPage": 69
      },
      {
        "letter": "c",
        "text": "interpret/explain specific vocabulary/ terminology related to the topic(k)",
        "pdfPage": 69
      },
      {
        "letter": "d",
        "text": "appreciate experiences related to banking/money (u, v)",
        "pdfPage": 69
      },
      {
        "letter": "e",
        "text": "understand dialogues related to money and banking (u, gs)",
        "pdfPage": 69
      },
      {
        "letter": "f",
        "text": "use non-verbal features while communicating in dialogues (s)",
        "pdfPage": 69
      },
      {
        "letter": "g",
        "text": "understand the gist of extracts, articles, etc. related to banking and money (u)",
        "pdfPage": 69
      },
      {
        "letter": "h",
        "text": "appreciate traditional and modern, informal and formal methods, used in different communities for banking and money (k, v)",
        "pdfPage": 70
      },
      {
        "letter": "i",
        "text": "construct oral and written sentences using structures for comparing/ contrasting (k)",
        "pdfPage": 70
      },
      {
        "letter": "j",
        "text": "use the active and passive voice (k, u)",
        "pdfPage": 70
      },
      {
        "letter": "k",
        "text": "fill in the correct information in forms related to the topic(s, gs)",
        "pdfPage": 70
      },
      {
        "letter": "l",
        "text": "appreciate the different types of sentences used in documents(u, gs, v)",
        "pdfPage": 70
      },
      {
        "letter": "m",
        "text": "write a formal letter(k, gs)",
        "pdfPage": 70
      },
      {
        "letter": "n",
        "text": "write an article for a school magazine informing/advising friends (k, s, , v)",
        "pdfPage": 70
      },
      {
        "letter": "o",
        "text": "apply punctuation: quotation marks, apostrophes, hyphens, dashes, etc.(k, gs)",
        "pdfPage": 70
      },
      {
        "letter": "p",
        "text": "use the future tense: will, shall, going to, etc. (k, gs)",
        "pdfPage": 70
      }
    ],
    "plannerTitle": "Banking and money",
    "plannerTheme": "Public/Occupational",
    "plannerTerm": 3,
    "plannerPeriods": 20
  },
  {
    "grade": 4,
    "termSource": "1",
    "theme": "PUBLIC/ OCCUPATIONAL",
    "detailNo": 1,
    "detailTitle": "LEADERSHIP",
    "periods": 20,
    "competency": "The learner participates freely in discussions about leadership in different settings.",
    "detailPage": 71,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand recorded speeches by leaders at different levels(u, v, gs)",
        "pdfPage": 71
      },
      {
        "letter": "b",
        "text": "know different leadership styles (k)",
        "pdfPage": 71
      },
      {
        "letter": "c",
        "text": "use adjectives, adverbs and comparatives (k)",
        "pdfPage": 71
      },
      {
        "letter": "d",
        "text": "appreciate good leadership(u, v)",
        "pdfPage": 71
      },
      {
        "letter": "e",
        "text": "use modal verbs(k)",
        "pdfPage": 71
      },
      {
        "letter": "f",
        "text": "understand texts/stories about present or past political leaders (u)",
        "pdfPage": 71
      },
      {
        "letter": "g",
        "text": "know the procedures of a leadership campaign (k, v)",
        "pdfPage": 72
      },
      {
        "letter": "h",
        "text": "use phrasal verbs(k)",
        "pdfPage": 72
      },
      {
        "letter": "i",
        "text": "present himself/herself as a candidate for leadership (k, s, gs, v)",
        "pdfPage": 72
      },
      {
        "letter": "j",
        "text": "know how to write a formal speech and how to read it(u)",
        "pdfPage": 72
      },
      {
        "letter": "k",
        "text": "understand the placement of adjectives in sentences(u)",
        "pdfPage": 72
      },
      {
        "letter": "l",
        "text": "know the order of adjectives when there is more than one adjective in a sentence (k)",
        "pdfPage": 72
      },
      {
        "letter": "m",
        "text": "use intensifiers with adjectives(k)",
        "pdfPage": 72
      }
    ],
    "plannerTitle": "Leadership",
    "plannerTheme": "Public/Occupational",
    "plannerTerm": 1,
    "plannerPeriods": 20
  },
  {
    "grade": 4,
    "termSource": "1",
    "theme": "PUBLIC",
    "detailNo": 2,
    "detailTitle": "THE MEDIA",
    "periods": 20,
    "competency": "The learner listens to broadcast news, talks, discusses, and reads printed media to extract information for writing materials for different media.",
    "detailPage": 73,
    "outcomes": [
      {
        "letter": "a",
        "text": "know different media forms (k)",
        "pdfPage": 73
      },
      {
        "letter": "b",
        "text": "understand recorded news bulletins(u)",
        "pdfPage": 73
      },
      {
        "letter": "c",
        "text": "respond appropriately to news items, showing awareness of potential biases(u, s)",
        "pdfPage": 73
      },
      {
        "letter": "d",
        "text": "understand spoken information and points of view in broadcast conversations (u, v)",
        "pdfPage": 73
      },
      {
        "letter": "e",
        "text": "understand a recorded television discussion (u, gs)",
        "pdfPage": 73
      },
      {
        "letter": "f",
        "text": "understand texts/presentations in different types of media (u, gs)",
        "pdfPage": 74
      },
      {
        "letter": "g",
        "text": "know how to write for different media (k, gs)",
        "pdfPage": 74
      },
      {
        "letter": "h",
        "text": "use adverbs e.g. carefully, generally, seldom, humbly (k)",
        "pdfPage": 74
      },
      {
        "letter": "i",
        "text": "use intensifiers in speech and writing (k, s)",
        "pdfPage": 74
      },
      {
        "letter": "j",
        "text": "apply the correct forms of tenses of irregular verbs in speech and writing(k, s)",
        "pdfPage": 74
      },
      {
        "letter": "k",
        "text": "know traditional/historical forms of news transmission (i.e. not radio/ newspapers/ television) (k)",
        "pdfPage": 74
      },
      {
        "letter": "l",
        "text": "know traditional and historical types of entertainment practised in families and local communities (k)",
        "pdfPage": 74
      },
      {
        "letter": "m",
        "text": "use adverbial phrases, e.g. with caution, in the morning (k)",
        "pdfPage": 74
      }
    ],
    "plannerTitle": "The media",
    "plannerTheme": "Public",
    "plannerTerm": 1,
    "plannerPeriods": 20
  },
  {
    "grade": 4,
    "termSource": "½",
    "theme": "PUBLIC",
    "detailNo": 3,
    "detailTitle": "CULTURE",
    "periods": 30,
    "competency": "The learner identifies and appreciates their own culture and compares it with other cultures.",
    "detailPage": 75,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand recorded texts about cultures in other countries (u, v)",
        "pdfPage": 75
      },
      {
        "letter": "b",
        "text": "understand extracts on the topic from various sources and identify differences and similarities (u, s)",
        "pdfPage": 75
      },
      {
        "letter": "c",
        "text": "know the tenets of familiar cultures(k)",
        "pdfPage": 75
      },
      {
        "letter": "d",
        "text": "use opinion words(k, gs)",
        "pdfPage": 75
      },
      {
        "letter": "e",
        "text": "use appropriate vocabulary (k)",
        "pdfPage": 75
      },
      {
        "letter": "f",
        "text": "understand and appreciate other people’s cultures(u, s, v)",
        "pdfPage": 75
      },
      {
        "letter": "g",
        "text": "use comparatives(k)",
        "pdfPage": 75
      },
      {
        "letter": "h",
        "text": "appreciate values embedded in good cultural practices that should be preserved (u, gs, v)",
        "pdfPage": 75
      },
      {
        "letter": "i",
        "text": "use reasoned arguments as in debates(s)",
        "pdfPage": 75
      },
      {
        "letter": "j",
        "text": "understand the register used in emails/ letters to pen friends/Facebook/a blog(u)",
        "pdfPage": 76
      },
      {
        "letter": "k",
        "text": "know how to write letters and messages in casual register to their contemporaries (k, gs)",
        "pdfPage": 76
      },
      {
        "letter": "l",
        "text": "write informatively and interestingly about facts for tourists(s, v)",
        "pdfPage": 76
      },
      {
        "letter": "m",
        "text": "use direct and indirect speech(k, s)",
        "pdfPage": 76
      },
      {
        "letter": "n",
        "text": "know how to use present and past participle forms (k, s)",
        "pdfPage": 76
      },
      {
        "letter": "o",
        "text": "know how to use …ing forms(k, s)",
        "pdfPage": 76
      }
    ],
    "plannerTitle": "Culture",
    "plannerTheme": "Public",
    "plannerTerm": null,
    "plannerPeriods": 30
  },
  {
    "grade": 4,
    "termSource": "2",
    "theme": "PERSONAL/ OCCUPATIONAL",
    "detailNo": 4,
    "detailTitle": "CHOOSING A CAREER",
    "periods": 30,
    "competency": "The learner participates freely in discussions about leadership in different settings.",
    "detailPage": 77,
    "outcomes": [
      {
        "letter": "a",
        "text": "use different types of questions to elicit information (k, s)",
        "pdfPage": 77
      },
      {
        "letter": "b",
        "text": "understand requirements for specific careers(u)",
        "pdfPage": 77
      },
      {
        "letter": "c",
        "text": "get information about possible career opportunities (s, gs)",
        "pdfPage": 77
      },
      {
        "letter": "d",
        "text": "use the future simple tense(k)",
        "pdfPage": 77
      },
      {
        "letter": "e",
        "text": "use adjectives(k)",
        "pdfPage": 77
      },
      {
        "letter": "f",
        "text": "use adverbs of degree(k)",
        "pdfPage": 77
      },
      {
        "letter": "g",
        "text": "make a business plan (k, gs)",
        "pdfPage": 78
      },
      {
        "letter": "h",
        "text": "prepare evidence for a bank manager to support a request for a loan to start a business (k, s)",
        "pdfPage": 78
      },
      {
        "letter": "i",
        "text": "organise documents into files(k, s)",
        "pdfPage": 78
      },
      {
        "letter": "n",
        "text": "write CVs (k, g, s)",
        "pdfPage": 78
      }
    ],
    "plannerTitle": "Choosing a career",
    "plannerTheme": "Personal/Occupational",
    "plannerTerm": 2,
    "plannerPeriods": 30
  },
  {
    "grade": 4,
    "termSource": "2",
    "theme": "PERSONAL/ OCCUPATIONAL",
    "detailNo": 5,
    "detailTitle": "APPLYING FOR A JOB",
    "periods": 30,
    "competency": "The learner understands job requirements in advertisements, writes a letter to apply for a job and knows how to present oneself in a job interview.",
    "detailPage": 79,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand job requirements from newspaper adverts, posters, etc.(u, gs)",
        "pdfPage": 79
      },
      {
        "letter": "b",
        "text": "use standard/conventional formats to write advertisements and abbreviations (k)",
        "pdfPage": 79
      },
      {
        "letter": "c",
        "text": "apply for a job using a CV and letter of application (k, gs)",
        "pdfPage": 79
      },
      {
        "letter": "d",
        "text": "know the elements of a formal/business letter(u, gs)",
        "pdfPage": 79
      },
      {
        "letter": "e",
        "text": "fill in forms/questionnaires to apply for jobs (k, gs)",
        "pdfPage": 79
      },
      {
        "letter": "f",
        "text": "evaluate documents to select candidates for jobs (k)",
        "pdfPage": 79
      },
      {
        "letter": "g",
        "text": "present themselves well for job interviews, e.g. how they dress, body language (k, gs)",
        "pdfPage": 80
      },
      {
        "letter": "h",
        "text": "know how interviewees’ performances are evaluated during interviews (k)",
        "pdfPage": 80
      },
      {
        "letter": "i",
        "text": "present themselves verbally in job interview (k, gs)",
        "pdfPage": 80
      },
      {
        "letter": "j",
        "text": "ask for clarification/repetition politely in an interview (k, v)",
        "pdfPage": 80
      }
    ],
    "plannerTitle": "Applying for a job",
    "plannerTheme": "Personal/Occupational",
    "plannerTerm": 2,
    "plannerPeriods": 30
  },
  {
    "grade": 4,
    "termSource": "3",
    "theme": "PUBLIC/ EDUCATIONAL",
    "detailNo": 6,
    "detailTitle": "GLOBALISATION",
    "periods": 25,
    "competency": "The learner understands and appreciates the concept of globalization and expresses opinions on texts of various kinds.",
    "detailPage": 81,
    "outcomes": [
      {
        "letter": "a",
        "text": "understand the definition of the term ‘globalisation’ through research and discussion (u)",
        "pdfPage": 81
      },
      {
        "letter": "b",
        "text": "understand oral and written texts on globalisation (u)",
        "pdfPage": 81
      },
      {
        "letter": "c",
        "text": "know where common imports come from (k)",
        "pdfPage": 81
      },
      {
        "letter": "d",
        "text": "understand texts about life/industrial conditions and practices in Uganda, and in other countries (u)",
        "pdfPage": 81
      },
      {
        "letter": "e",
        "text": "write a research report (k, s)",
        "pdfPage": 82
      },
      {
        "letter": "f",
        "text": "understand transitive, intransitive and reflexive verb use(k)",
        "pdfPage": 82
      }
    ],
    "plannerTitle": "Globalization",
    "plannerTheme": "Public/Educational",
    "plannerTerm": 3,
    "plannerPeriods": 25
  }
];
const CURRICULUM_ID = 'ug-lower-secondary-english-2019';
const SOURCE_TITLE = 'English Syllabus (Lower Secondary Curriculum, 2019)';
const VERIFIED = { status: 'verified', verifiedOn: '2026-10-27' };
const HALF_TERM = String.fromCharCode(0x00bd);
const source = (page) => ({ title: SOURCE_TITLE, url: null, pageOrSection: page });
const pp = (n) => n - 2; const gradeCode = (n) => `S${n}`;
const slug = (s) => s.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
const contentSlug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sameLabel = (a,b) => a.toLowerCase().replace(/[\s/]+/g,'') === b.toLowerCase().replace(/[\s/]+/g,'');
const themeIds = new Map();
for (const t of SOURCE_TOPICS) if (!themeIds.has(t.theme)) themeIds.set(t.theme, `UG-LS-ENG-2019-THEME-${String(themeIds.size+1).padStart(2,'0')}-${slug(t.theme)}`);
const themes = [...themeIds].map(([title,id]) => { const t=SOURCE_TOPICS.find(x=>x.theme===title); return {
  id,curriculumId:CURRICULUM_ID,countryCode:'UG',title,
  source:source(`p. ${pp(t.detailPage)} (PDF p. ${t.detailPage}), ${gradeCode(t.grade)} ${t.termSource===HALF_TERM?`Terms ${HALF_TERM}`:`Term ${t.termSource}`}, theme heading`),verification:VERIFIED }; });
const orders={1:0,2:0,3:0,4:0}, topicRows=[], objectiveRows=[];
for(const t of SOURCE_TOPICS){
 const g=t.grade, sc=gradeCode(g), order=++orders[g];
 const topicId=`UG-LS-ENG-2019-${sc}-TOPIC-${String(order).padStart(2,'0')}-${slug(t.detailTitle)}`;
 const detailRef=`p. ${pp(t.detailPage)} (PDF p. ${t.detailPage}), ${sc} topic ${t.detailNo}, heading and competency`;
 const plannerPdf=g<=2?21:22, plannerRef=`p. ${plannerPdf-2} (PDF p. ${plannerPdf}), ${sc} programme planner`;
 const discrepancies=[];
 if(!sameLabel(t.plannerTheme,t.theme)) discrepancies.push({field:'theme',plannerValue:t.plannerTheme,detailedValue:t.theme,plannerSource:source(plannerRef),detailedSource:source(detailRef)});
 const merged=(g===2&&t.detailNo===6)||(g===3&&t.detailNo===6)||(g===4&&t.detailNo===3);
 if(merged){const cont=g===2?'Tourism (continued)':g===3?'Patriotism (continued)':'Culture (continued)';discrepancies.push({field:'title',plannerValue:`${t.plannerTitle}; ${cont}`,detailedValue:t.detailTitle,plannerSource:source(plannerRef),detailedSource:source(detailRef)});}
 else if(t.plannerTitle.toLowerCase().replace(/[^a-z0-9]/g,'')!==t.detailTitle.toLowerCase().replace(/[^a-z0-9]/g,'')) discrepancies.push({field:'title',plannerValue:t.plannerTitle,detailedValue:t.detailTitle,plannerSource:source(plannerRef),detailedSource:source(detailRef)});
 if(t.plannerPeriods!==t.periods) discrepancies.push({field:'periods',plannerValue:String(t.plannerPeriods),detailedValue:String(t.periods),plannerSource:source(plannerRef),detailedSource:source(detailRef)});
 const half=t.termSource===HALF_TERM;
 topicRows.push({id:topicId,contentKey:contentSlug(t.plannerTitle),curriculumId:CURRICULUM_ID,countryCode:'UG',educationStage:'lower-secondary',subject:'English',gradeOrAgeBand:`Senior ${g}`,
  term:(t.termSource.includes('/')||half)?null:Number(t.termSource),themeId:themeIds.get(t.theme),title:t.plannerTitle,detailedTitle:t.detailTitle,order,totalOutcomes:t.outcomes.length,plannedPeriods:t.plannerPeriods,
  competency:{text:t.competency,source:source(detailRef)},source:source(plannerRef),detailedSource:source(detailRef),discrepancies,verification:VERIFIED});
 for(const o of t.outcomes){
  const outcomeRef=`p. ${pp(o.pdfPage)} (PDF p. ${o.pdfPage}), ${sc} ${half?`Terms ${HALF_TERM}`:`Term ${t.termSource}`}, topic ${t.detailNo}, outcome ${o.letter}`;
  let text=o.text; for(const [c,r] of [[0xfb00,'ff'],[0xfb01,'fi'],[0xfb02,'fl'],[0xfb03,'ffi'],[0xfb04,'ffl']]) text=text.replaceAll(String.fromCharCode(c),r);
  objectiveRows.push({id:`UG-LS-ENG-2019-${sc}-T${t.termSource.replace(/[^0-9]/g,'')||'12'}-${slug(t.detailTitle)}-${o.letter.toUpperCase()}`,curriculumId:CURRICULUM_ID,countryCode:'UG',educationStage:'lower-secondary',gradeOrAgeBand:`Senior ${g}`,subject:'English',topic:t.plannerTitle,
   objectiveText:text,source:source(outcomeRef),verification:VERIFIED,notes:`Term shown as ${t.termSource}; Theme: ${t.theme}. Competency: ${t.competency} Shared column lead-in: "The learner should be able to:". Source outcome label ${o.letter} is retained in the ID; line wrapping is collapsed to spaces.`,topicId});
 }
}
const dir=path.resolve(process.argv[2]||path.join(__dirname,'..','data','curriculum'));
function read(name){const f=path.join(dir,name);return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):[];}
function write(name,data){fs.writeFileSync(path.join(dir,name),`${JSON.stringify(data,null,2)}\n`);}
const curriculum={id:CURRICULUM_ID,countryCode:'UG',educationStage:'lower-secondary',title:'English Syllabus (Lower Secondary Curriculum)',version:'2019',issuingBody:'National Curriculum Development Centre, Uganda',effectiveStatus:'unknown',sourceUrl:null,notes:'Supplied mainstream four-year English syllabus, copyright 2019. Every listed topic outcome was transcribed and checked against its rendered PDF page. The two AEP English bundles are separate Level 1 and 2 programmes and are not merged. Current implementation status is not established.'};
const curricula=read('curricula.json').filter(x=>x.id!==CURRICULUM_ID);curricula.push(curriculum);write('curricula.json',curricula);
const merge=(name,rows)=>{const old=read(name).filter(x=>x.curriculumId!==CURRICULUM_ID);write(name,[...old,...rows]);};
merge('themes-uganda-lower-secondary-english.json',themes);merge('topics-uganda-lower-secondary-english.json',topicRows);merge('objectives-uganda-lower-secondary-english.json',objectiveRows);
console.log(JSON.stringify({themes:themes.length,topics:topicRows.length,objectives:objectiveRows.length,byClass:Object.fromEntries([1,2,3,4].map(g=>[`S${g}`,{topics:topicRows.filter(x=>x.gradeOrAgeBand===`Senior ${g}`).length,outcomes:objectiveRows.filter(x=>x.gradeOrAgeBand===`Senior ${g}`).length}]))},null,2));
