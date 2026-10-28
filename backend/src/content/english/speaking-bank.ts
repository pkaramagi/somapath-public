/**
 * Speaking-card sets written by Muse (muse-spark-1.3, live, 2026-10-28) and reviewed by the lead before use.
 * Kept exactly as Muse wrote them; the studio checks run on every set (see shared/src/speaking.ts).
 * Two sets were left out on review: one printed "oclock", and one failed the full-sentence check.
 */
import type { SpeakingItem } from '@somapath/shared';

export const ENGLISH_SPEAKING_BANK: Readonly<Record<string, readonly SpeakingItem[]>> = {
  "UG-LS-ENG-2019-S1-T1-FOOD-D": [
    {
      "cards": [
        {
          "phrases": [
            "First, sort the beans well",
            "Next, boil for one hour",
            "Stir slowly and carefully"
          ],
          "prompts": [
            "You tell the team how to sort and wash the beans.",
            "You explain when to add salt and how long to boil.",
            "You check that everyone understands each safety rule."
          ],
          "role": "Head Cook",
          "situation": "You are leading the team to cook beans and posho. You give each step in clear order."
        },
        {
          "phrases": [
            "Store in a dry place",
            "Close the lids tightly",
            "Label with date and name"
          ],
          "prompts": [
            "You describe where each bag of flour must go.",
            "You tell the learner how to label every container.",
            "You ask the learner to repeat the steps back to you."
          ],
          "role": "Food Store Helper",
          "situation": "You are showing a new learner how to store flour and rice. You speak slowly and clearly."
        },
        {
          "phrases": [
            "Wash them twice well",
            "Use a clean board",
            "Put waste in the bin"
          ],
          "prompts": [
            "You tell your partner how to wash all the vegetables.",
            "You explain how to chop them into small pieces.",
            "You remind your partner to clean the table afterwards."
          ],
          "role": "Vegetable Preparer",
          "situation": "You are preparing sukuma wiki and tomatoes for lunch. You instruct your partner in order."
        },
        {
          "phrases": [
            "Please join the line",
            "One spoon per plate",
            "Wait for your turn"
          ],
          "prompts": [
            "You tell the line how to move forward quietly.",
            "You explain how much food each plate should get.",
            "You ask servers to check hands and plates first."
          ],
          "role": "Serving Helper",
          "situation": "You are serving lunch to young learners in the hall. You give polite serving instructions."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The learner gives steps in a clear order with sequence words.",
        "The learner uses polite forms and correct cooking verbs.",
        "The learner checks understanding and repeats ideas when needed."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The learner gives clear steps for the food task in order.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The learner speaks smoothly with little delay.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The learner uses correct verbs and sequence words well.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The learner listens and responds to the partner politely.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S1-T1-PERSONAL-LIFE-AND-FAMILY-C": [
    {
      "cards": [
        {
          "phrases": [
            "I really enjoy cooking",
            "I dislike washing dishes",
            "because it is boring"
          ],
          "prompts": [
            "You mention one home task that you like most.",
            "You mention one home task that you dislike.",
            "You explain the reasons for your likes and dislikes."
          ],
          "role": "Home Helper",
          "situation": "You help your family at home after school each day. You are chatting with a visitor about home life."
        },
        {
          "phrases": [
            "I love playing football",
            "I hate waking up early",
            "it makes me happy"
          ],
          "prompts": [
            "You describe one free-time activity that you like.",
            "You describe one free-time activity that you dislike.",
            "You tell your partner why you feel that way."
          ],
          "role": "Young Farmer",
          "situation": "You live with your grandparents on a small farm. You are talking about your daily life and free time."
        },
        {
          "phrases": [
            "My favourite food is beans",
            "I do not like sour milk",
            "I prefer tea to coffee"
          ],
          "prompts": [
            "You name one family food that you like very much.",
            "You name one family food that you dislike.",
            "You compare your tastes with your family tastes."
          ],
          "role": "Market Assistant",
          "situation": "You often go to the market with your mother on Saturdays. You are discussing food likes and dislikes."
        },
        {
          "phrases": [
            "I enjoy singing loudly",
            "I dislike noisy evenings",
            "because I feel tired"
          ],
          "prompts": [
            "You mention one family habit that you enjoy.",
            "You mention one family habit that you dislike.",
            "You suggest a small change for family time."
          ],
          "role": "Junior Singer",
          "situation": "Your family spends evenings together at home. You are sharing your views with a cousin."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The learner names clear likes and dislikes about personal life.",
        "The learner gives simple reasons with because, but or so.",
        "The learner speaks clearly and answers the partner politely."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The learner expresses likes and dislikes with clear family details.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The learner speaks in short smooth turns with little delay.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The learner uses correct present tense verbs for likes and dislikes.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The learner listens well and responds to the partner questions.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S1-T2-AT-THE-MARKET-B": [
    {
      "cards": [
        {
          "phrases": [
            "How much is this bunch?",
            "Is this fresh today?",
            "That price is fair."
          ],
          "prompts": [
            "You greet the seller and ask for the prices.",
            "You compare two items and ask about freshness.",
            "You agree on the cost and thank the seller."
          ],
          "role": "Vegetable buyer",
          "situation": "You are at the morning market to buy vegetables for lunch."
        },
        {
          "phrases": [
            "Welcome to my stall.",
            "These mangoes are sweet.",
            "I can reduce the price."
          ],
          "prompts": [
            "You welcome the buyer and show your fruit.",
            "You explain the prices and offer a small discount.",
            "You pack the fruit and wish the buyer well."
          ],
          "role": "Fruit seller",
          "situation": "You sell fruit at a busy stall near the market gate."
        },
        {
          "phrases": [
            "Do you have my size?",
            "Can you lower the price?",
            "I will take it."
          ],
          "prompts": [
            "You greet the trader and describe what you need.",
            "You ask about the size and the final price.",
            "You decide to buy it or politely refuse it."
          ],
          "role": "Secondhand clothes shopper",
          "situation": "You are looking for a school shirt at the market stalls."
        },
        {
          "phrases": [
            "This mix is very fresh.",
            "How many cups do you want?",
            "Pay at the counter."
          ],
          "prompts": [
            "You greet the customer and name your spices.",
            "You suggest the best mix for cooking beans.",
            "You weigh the choice and confirm the payment."
          ],
          "role": "Spice seller",
          "situation": "You sell spices from sacks at the central market."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The learner greets politely and asks clear market questions.",
        "The learner names prices and quantities with correct words.",
        "The learner closes the talk politely and thanks the partner."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The learner covers all prompts with clear market details.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The learner speaks smoothly with little hesitation.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The learner uses correct grammar and market vocabulary.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The learner listens well and responds to the partner.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S1-T2-CHILDREN-AT-WORK-D": [
    {
      "cards": [
        {
          "phrases": [
            "In my opinion",
            "I believe that strongly",
            "Because it teaches discipline"
          ],
          "prompts": [
            "Do you think morning work helps children learn responsibility?",
            "Should school work come before paid work each day?",
            "Give one reason for your opinion about child work."
          ],
          "role": "Newspaper Seller",
          "situation": "You sell newspapers near the taxi park before school. You meet a classmate who asks about your work."
        },
        {
          "phrases": [
            "I agree with you",
            "I disagree with that",
            "In our village life"
          ],
          "prompts": [
            "Is digging in gardens good work for children at weekends?",
            "How many hours should children work each week?",
            "Explain your view with one clear example."
          ],
          "role": "Garden Helper",
          "situation": "You help your family grow beans and maize after classes. You discuss garden work with a neighbour."
        },
        {
          "phrases": [
            "I think it is fair",
            "I feel it is unfair",
            "For example in markets"
          ],
          "prompts": [
            "Should children be paid for work in shops and stalls?",
            "Do you support children working during school holidays?",
            "Tell your partner why you hold that opinion."
          ],
          "role": "Class Prefect",
          "situation": "You lead a class discussion about children helping in shops. You share your opinion with the group."
        },
        {
          "phrases": [
            "From my experience",
            "That idea sounds good",
            "Safety must come first"
          ],
          "prompts": [
            "What type of work is safe for children aged twelve?",
            "Should leaders set rules for children who work?",
            "Suggest one rule and support it clearly."
          ],
          "role": "Market Chairperson",
          "situation": "You guide traders at the village market near the school. You discuss safe rules for young helpers."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The learner expresses a clear opinion with a supporting reason.",
        "The learner uses polite phrases to agree or to disagree.",
        "The learner speaks in complete sentences about children at work."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The learner gives relevant opinions on child work with reasons.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The learner speaks clearly with only brief pauses.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The learner uses correct sentences and opinion phrases.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The learner listens and responds politely to partners.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S1-T2-ENVIRONMENT-AND-POLLUTION-G": [
    {
      "cards": [
        {
          "phrases": [
            "We could clear it weekly",
            "Let us reuse old sacks",
            "Everyone must avoid littering"
          ],
          "prompts": [
            "Describe the pollution problem you see each week.",
            "Suggest two low-cost solutions for the drain.",
            "Agree on the first action to take together."
          ],
          "role": "Youth Leader",
          "situation": "Plastic bags block the drain near the school gate. You meet to plan a lasting solution."
        },
        {
          "phrases": [
            "We can compost leftover food",
            "Keep bins covered daily",
            "Buy only what sells"
          ],
          "prompts": [
            "Explain how food waste pollutes the market area.",
            "Propose two safe ways to reduce the waste.",
            "Decide who will start each solution first."
          ],
          "role": "Market Vendor",
          "situation": "Leftover food rots behind your stalls and smells badly. You discuss clean ways to manage it."
        },
        {
          "phrases": [
            "Burning harms our lungs",
            "Sorting waste helps everyone",
            "Let us plant shade trees"
          ],
          "prompts": [
            "Describe how the smoke affects health and learning.",
            "Suggest two safer ways to handle rubbish.",
            "Choose the best idea and give reasons."
          ],
          "role": "Health Prefect",
          "situation": "Smoke from burning rubbish disturbs classes daily. You meet to suggest safer options."
        },
        {
          "phrases": [
            "Store bottles far away",
            "We must protect wells",
            "Return empties for reuse"
          ],
          "prompts": [
            "Explain why the bottles threaten our well water.",
            "Recommend two steps to store them safely.",
            "Agree on rules for all farmers."
          ],
          "role": "Farmer Group Chairperson",
          "situation": "Chemical bottles litter the well path after spraying. You meet to protect the water."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "Learners name the pollution source and explain its effect clearly.",
        "Learners suggest two practical solutions using polite language.",
        "Learners agree on actions and assign simple responsibilities."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "Learners describe problems and suggest relevant solutions clearly.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "Learners speak smoothly with few long pauses.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "Learners use correct present tense and solution phrases.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "Learners listen well and respond politely to partners.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S2-T1-MODERN-COMMUNICATION-TECHNOLOGY-H": [
    {
      "cards": [
        {
          "phrases": [
            "Please mute after nine",
            "Kindly keep messages short"
          ],
          "prompts": [
            "Explain why late messages disturb other members.",
            "Suggest two polite rules for the group chat.",
            "Ask members to agree and close the meeting."
          ],
          "role": "Class Monitor",
          "situation": "The class group chat has many late night messages. You call a short meeting to agree on rules."
        },
        {
          "phrases": [
            "Please speak softly outside",
            "Kindly end the call quickly"
          ],
          "prompts": [
            "Describe the problem of loud calls in the library.",
            "Advise readers on silent mode and short talk.",
            "Invite questions and thank the listeners."
          ],
          "role": "Library Prefect",
          "situation": "Readers complain about loud phone calls in the library. You address them on proper phone behaviour."
        },
        {
          "phrases": [
            "May I share this photo",
            "Please respect my privacy"
          ],
          "prompts": [
            "Explain why permission matters before sharing photos.",
            "Give two polite ways to refuse sharing.",
            "Remind friends to check facts before forwarding."
          ],
          "role": "Club Secretary",
          "situation": "Club members share photos without permission. You guide them on respectful sharing during meetings."
        },
        {
          "phrases": [
            "Please join on time",
            "Kindly mute your microphone"
          ],
          "prompts": [
            "Outline polite behaviour for class video calls.",
            "Explain how to take turns and greet elders.",
            "Conclude with a clear polite reminder."
          ],
          "role": "Debate Speaker",
          "situation": "Your school holds lessons by video call. You teach new learners the etiquette for joining calls."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "Learner gives clear polite rules for phone and message use.",
        "Learner uses courteous language for requests and apologies.",
        "Learner responds to partners with short relevant answers."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "Learner states clear etiquette points with simple reasons.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "Learner speaks smoothly with only brief pauses.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "Learner uses correct polite forms and present tenses.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "Learner listens well and responds politely to others.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S2-T1-PARENTS-AND-CHILDREN-E": [
    {
      "cards": [
        {
          "phrases": [
            "In my view",
            "Chores teach responsibility daily",
            "Consider this clear example"
          ],
          "prompts": [
            "State your main point clearly for the audience.",
            "Give one reason why chores help children.",
            "Invite the other side to answer your point."
          ],
          "role": "First Speaker for the Motion",
          "situation": "Your class debates daily housework for children. You open the debate for the motion."
        },
        {
          "phrases": [
            "With respect, I disagree",
            "Children need time to study",
            "Homework must come first"
          ],
          "prompts": [
            "Reject the first point politely and firmly.",
            "Explain why schoolwork needs evening time.",
            "Ask the other side a clear question."
          ],
          "role": "First Speaker Against the Motion",
          "situation": "You speak against daily housework for children. You answer the first speaker."
        },
        {
          "phrases": [
            "As parents know well",
            "Guidance builds good character",
            "Support means firm limits"
          ],
          "prompts": [
            "Describe one duty parents have at home.",
            "Explain how rules help children feel safe.",
            "Respond to a point from the learners."
          ],
          "role": "Parent Representative",
          "situation": "You join the debate as a parent voice. You defend fair guidance at home."
        },
        {
          "phrases": [
            "Young people need voice",
            "Listening builds mutual trust",
            "Pocket money teaches planning"
          ],
          "prompts": [
            "State what children expect from parents.",
            "Give one reason why pocket money helps.",
            "Close with a call for cooperation."
          ],
          "role": "Youth Voice Speaker",
          "situation": "You speak for children in the debate. You ask for pocket money and respect."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The learner states a clear view and gives one relevant reason.",
        "The learner uses debate language and links ideas clearly.",
        "The learner responds politely to the other side."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The learner gives relevant debate points with clear supporting reasons.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The learner speaks with steady pace and clear links.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The learner uses correct sentences with proper verb forms.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The learner listens well and answers others politely.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S2-T3-APPEARANCE-AND-GROOMING-K": [
    {
      "cards": [
        {
          "phrases": [
            "May I suggest something",
            "You look smart in blue",
            "It would suit you well"
          ],
          "prompts": [
            "You greet your classmate warmly first.",
            "You suggest a tidier shirt in kind words.",
            "You explain why neat dress helps the class."
          ],
          "role": "Class Monitor",
          "situation": "Your classmate wears a torn shirt for the class photo. You want to help without hurting feelings."
        },
        {
          "phrases": [
            "Well done for training hard",
            "Perhaps try longer shorts",
            "Safety comes first always"
          ],
          "prompts": [
            "You praise your teammate for good effort.",
            "You note the loose kit is unsafe politely.",
            "You agree on neat sports wear together."
          ],
          "role": "Sports Captain",
          "situation": "Your teammate wears loose slippers for football practice. You must advise on proper kit kindly."
        },
        {
          "phrases": [
            "That colour suits you",
            "Could we adjust it",
            "The audience will admire you"
          ],
          "prompts": [
            "You thank the actor for neat effort.",
            "You point out the stained costume gently.",
            "You suggest a clean costume for the play."
          ],
          "role": "Drama Club Leader",
          "situation": "An actor wears a stained costume for rehearsal. You speak with care and respect."
        },
        {
          "phrases": [
            "Thank you for listening",
            "Let us keep it simple",
            "You always look tidy"
          ],
          "prompts": [
            "You start with a friendly greeting.",
            "You mention the strong perfume is heavy.",
            "You suggest light grooming for shared rooms."
          ],
          "role": "Dormitory Prefect",
          "situation": "A roommate uses very strong perfume daily. You raise the concern without offence."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The learner uses polite language to discuss dress.",
        "The learner gives clear reasons for the suggestion.",
        "The learner keeps the talk kind and positive."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The learner tactfully criticises dress with helpful ideas.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The learner speaks smoothly with little hesitation.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The learner uses correct grammar and polite forms.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The learner listens well and responds with respect.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S2-T3-LEISURE-I": [
    {
      "cards": [
        {
          "phrases": [
            "You should try...",
            "It is better to...",
            "Remember to rest..."
          ],
          "prompts": [
            "You ask your partner about their free time and hobbies.",
            "You suggest two active hobbies that suit a beginner.",
            "You explain why rest and water help during play."
          ],
          "role": "Football Club Captain",
          "situation": "Your friend wants to join weekend games but tires quickly. You advise them on healthy leisure habits."
        },
        {
          "phrases": [
            "Why not try...",
            "You could join...",
            "It helps to..."
          ],
          "prompts": [
            "You ask your partner how they spend their evenings.",
            "You recommend two fun reading activities for the holidays.",
            "You advise how to limit screen time each day."
          ],
          "role": "Reading Club Chairperson",
          "situation": "Your partner spends all free time on a phone. You suggest balanced leisure and reading for fun."
        },
        {
          "phrases": [
            "You should plan...",
            "How about learning...",
            "Do not forget to..."
          ],
          "prompts": [
            "You ask your partner what leisure activities they enjoy most.",
            "You suggest one music activity and one outdoor game.",
            "You give advice on managing time for homework first."
          ],
          "role": "Music Group Leader",
          "situation": "Your partner feels bored after school. You give advice on music and outdoor leisure choices."
        },
        {
          "phrases": [
            "You must drink...",
            "Always play with...",
            "It is safer to..."
          ],
          "prompts": [
            "You ask your partner where they spend their weekends.",
            "You suggest safe places for cycling and walking nearby.",
            "You warn about playing too long in strong sunshine."
          ],
          "role": "Class Sports Monitor",
          "situation": "Your partner wants to enjoy the holidays well. You advise on safe and active leisure plans."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The speaker gives clear advice using should, should not and could.",
        "The speaker suggests leisure activities that suit the situation.",
        "The speaker responds politely and keeps the conversation going."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The advice is clear, relevant to leisure and easy to follow.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The speech flows with only short pauses and clear linking words.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The sentences are correct and advice words are used well.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The speaker listens, answers well and takes turns politely.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S3-T1-CHILDHOOD-MEMORIES-A": [
    {
      "cards": [
        {
          "phrases": [
            "That morning was busy",
            "I carried small baskets",
            "I felt proud at last"
          ],
          "prompts": [
            "Describe what the market looked and sounded like that morning.",
            "Explain what task you did and what went wrong at first.",
            "Say why you still remember that day with a smile."
          ],
          "role": "Weekend Market Helper",
          "situation": "You helped your aunt at the market when you were nine. Tell your group about that busy day."
        },
        {
          "phrases": [
            "We played near home",
            "The crowd cheered loudly",
            "We never gave up"
          ],
          "prompts": [
            "Describe where you played and who was in your team.",
            "Explain what happened in the final minutes of the game.",
            "Say what that match taught you about teamwork."
          ],
          "role": "Village Football Player",
          "situation": "You played your first football match with old friends. Tell your group how the game ended."
        },
        {
          "phrases": [
            "Rain fell all afternoon",
            "Her voice was calm",
            "I still remember it"
          ],
          "prompts": [
            "Describe the room where you sat with your grandmother.",
            "Retell the main events of the story she told you.",
            "Say why that rainy afternoon means a lot to you."
          ],
          "role": "Rainy Day Listener",
          "situation": "You spent a rainy afternoon indoors with your grandmother. Tell your group about her story."
        },
        {
          "phrases": [
            "The road was dusty",
            "I fell three times",
            "I rode with joy"
          ],
          "prompts": [
            "Describe where you learnt to ride and who helped you.",
            "Explain what happened during your first ride without help.",
            "Say how you felt when you finally rode alone."
          ],
          "role": "First Bicycle Rider",
          "situation": "You learnt to ride a bicycle at age eight. Tell your group about your first ride."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The speaker describes a clear childhood event with setting and action.",
        "The speaker expresses feelings and explains why the memory matters.",
        "The speaker uses past tenses correctly and links ideas clearly."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "Names a clear childhood event and gives relevant details and feelings.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "Speaks smoothly with little hesitation and clear linking of ideas.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "Uses correct past tenses and everyday vocabulary with few errors.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "Answers questions well and keeps the childhood story moving.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S3-T1-SCHOOL-CLUBS-C": [
    {
      "cards": [
        {
          "phrases": [
            "It builds confidence quickly",
            "Everyone is welcome here",
            "Come and try one session"
          ],
          "prompts": [
            "Explain why debate is useful for Senior 3 learners.",
            "Describe one exciting activity planned this term.",
            "Invite classmates to attend the first meeting."
          ],
          "role": "Chairperson of Debate Club",
          "situation": "Your club needs new members this term. Persuade classmates to join at the club fair."
        },
        {
          "phrases": [
            "We learn by doing",
            "It is fun and safe",
            "Bring a friend along"
          ],
          "prompts": [
            "Explain what members learn in the science club.",
            "Describe a simple experiment you will demonstrate.",
            "Ask classmates to join the club this week."
          ],
          "role": "Head of Science Club",
          "situation": "Membership is low after last term. Convince new learners that science club is fun."
        },
        {
          "phrases": [
            "Reading opens new worlds",
            "Share your favourite story",
            "All readers are valued"
          ],
          "prompts": [
            "Tell classmates why reading helps their schoolwork.",
            "Describe the storybooks and group games you enjoy.",
            "Invite everyone to the Friday reading hour."
          ],
          "role": "Captain of Reading Club",
          "situation": "The library has new storybooks. Encourage classmates to join the reading club."
        },
        {
          "phrases": [
            "No experience is needed",
            "Sing and play together",
            "Join us on Thursdays"
          ],
          "prompts": [
            "Explain why music builds teamwork and joy.",
            "Describe the songs and instruments you practise.",
            "Invite classmates to the first rehearsal."
          ],
          "role": "Leader of Music Club",
          "situation": "The music club wants singers and players. Persuade classmates to join and perform."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The speaker gives two clear reasons to join the club.",
        "The speaker uses polite persuasive language throughout the talk.",
        "The speaker responds to questions with relevant answers."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The speaker gave two strong reasons for joining the club.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The speaker spoke smoothly with only short pauses.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The speaker used correct present tense verbs and plurals.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The speaker answered questions politely and invited others.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S4-T1-LEADERSHIP-I": [
    {
      "cards": [
        {
          "phrases": [
            "I am honest and hardworking",
            "I listen to every learner",
            "Thank you for your trust"
          ],
          "prompts": [
            "You will introduce yourself and name the post you seek.",
            "You will describe one strength and one useful plan.",
            "You will ask for votes and thank the audience politely."
          ],
          "role": "Candidate for Head Prefect",
          "situation": "You are addressing the school assembly before the election. You wish to show you are a calm leader."
        },
        {
          "phrases": [
            "I keep clear records",
            "I treat everyone fairly",
            "Support my steady leadership"
          ],
          "prompts": [
            "You will greet the class and state your leadership aim.",
            "You will explain how you will help with timekeeping.",
            "You will close by requesting their support clearly."
          ],
          "role": "Candidate for Class Monitor",
          "situation": "You are speaking to your Senior 4 class during break time. You want to prove you are organised and fair."
        },
        {
          "phrases": [
            "I welcome new ideas",
            "I plan weekly practice",
            "Together we shall improve"
          ],
          "prompts": [
            "You will introduce yourself and share your interest in debating.",
            "You will outline one skill and one club activity you will lead.",
            "You will invite members to vote for you confidently."
          ],
          "role": "Candidate for Club Chairperson",
          "situation": "You are meeting the debating club members after lessons. You hope to lead the club this term."
        },
        {
          "phrases": [
            "I train with discipline",
            "I encourage team spirit",
            "Count on my commitment"
          ],
          "prompts": [
            "You will greet the players and name the post you want.",
            "You will present one quality and one training plan you offer.",
            "You will thank the team and ask for their votes."
          ],
          "role": "Candidate for Sports Captain",
          "situation": "You are talking to the school football team on the field. You wish to show you are fit and reliable."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "Candidate states name, post and one clear leadership plan.",
        "Speech uses polite formal language with past and future forms.",
        "Closing asks for support and thanks listeners respectfully."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "Names post, gives quality and plan, and closes with request for votes.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "Speaks clearly with steady pace and little hesitation.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "Uses correct sentences and polite formal vocabulary.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "Greets audience and keeps eye contact with confidence.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S4-T1-THE-MEDIA-C": [
    {
      "cards": [
        {
          "phrases": [
            "Both reports claim that",
            "This part seems one-sided",
            "I need another source"
          ],
          "prompts": [
            "What did each station report about the fire?",
            "Which detail suggests bias in each report?",
            "How will you verify the facts before sharing?"
          ],
          "role": "Radio Listener",
          "situation": "You heard two radio stations report the same market fire differently."
        },
        {
          "phrases": [
            "The post says that",
            "The source looks weak",
            "Let us wait for tests"
          ],
          "prompts": [
            "What did the post claim about the water?",
            "Why might the author have a hidden interest?",
            "How will you respond calmly to worried neighbours?"
          ],
          "role": "Community Reporter",
          "situation": "A social media post claims the new borehole water is unsafe."
        },
        {
          "phrases": [
            "The article favours one seller",
            "That word is unfair",
            "All sellers deserve fairness"
          ],
          "prompts": [
            "What does the article say about the sellers?",
            "Which words show favour or unfair blame?",
            "What fair response will you give to customers?"
          ],
          "role": "Market Vendor",
          "situation": "A newspaper praises one maize seller and criticises others without proof."
        },
        {
          "phrases": [
            "One side argues that",
            "The other side ignores",
            "My balanced view is"
          ],
          "prompts": [
            "How do the two blogs differ on the ban?",
            "Whose opinion might influence each blogger?",
            "What balanced view will you present in class?"
          ],
          "role": "School Debater",
          "situation": "Two blogs give opposite views on banning phones in school."
        },
        {
          "phrases": [
            "The flyer alleges that",
            "No evidence is shown",
            "We will ask for records"
          ],
          "prompts": [
            "What does the flyer allege about the funds?",
            "What evidence is missing from the claim?",
            "How will your club reply responsibly to members?"
          ],
          "role": "Youth Club Chairperson",
          "situation": "A flyer says youth football funds were misused by leaders."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "Learners name the source and summarise each news claim clearly.",
        "Learners identify biased language and explain the possible motive.",
        "Learners give a polite response and suggest how to verify facts."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "Learner compares reports and notes bias with clear reasons.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "Learner speaks smoothly with only brief pauses.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "Learner uses correct tenses and media vocabulary well.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "Learner listens well and responds politely to partners.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S4-T2-APPLYING-FOR-A-JOB-G": [
    {
      "cards": [
        {
          "phrases": [
            "I have chosen neat clothes",
            "I keep eye contact",
            "Thank you for your time"
          ],
          "prompts": [
            "Describe how you have dressed for this interview today.",
            "Explain what your body language shows about your attitude.",
            "Tell the panel why you are right for this job."
          ],
          "role": "Job Applicant",
          "situation": "You are at a mock interview for a shop assistant post. You want to show neat dress and calm body language."
        },
        {
          "phrases": [
            "Welcome to our panel",
            "Please take your seat",
            "That is good practice"
          ],
          "prompts": [
            "Welcome the applicant and ask about their dress choice.",
            "Ask how good posture helps during an interview.",
            "Give one clear tip for closing the interview well."
          ],
          "role": "Interview Panel Chairperson",
          "situation": "You lead the panel interviewing Senior 4 learners for part-time work. You guide each applicant politely."
        },
        {
          "phrases": [
            "How did you prepare",
            "I fold my hands calmly",
            "Walk in with confidence"
          ],
          "prompts": [
            "Ask your partner how they prepared their clothes.",
            "Share how you control nerves with your hands.",
            "Suggest one way to enter the room confidently."
          ],
          "role": "Fellow Applicant",
          "situation": "You are waiting with another applicant before your turn. You discuss dress and nervous habits calmly."
        },
        {
          "phrases": [
            "Neat dress impresses employers",
            "A calm smile helps",
            "Sit upright and listen"
          ],
          "prompts": [
            "Comment on neat dress and clean shoes for interviews.",
            "Explain why a smile and handshake matter at first.",
            "Advise learners on sitting and listening politely."
          ],
          "role": "School Careers Adviser",
          "situation": "You advise learners after the mock interviews at school. You praise good habits and correct weak ones."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The learner describes neat dress and positive body language with clear details.",
        "The learner uses polite interview language and answers all three prompts.",
        "The learner speaks with steady eye contact and a confident tone."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The learner gives relevant points on dress and body language for interviews.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The learner speaks with fair flow and only brief pauses.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The learner uses correct grammar and polite interview vocabulary.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The learner listens well and responds politely to the partner.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S4-T2-APPLYING-FOR-A-JOB-J": [
    {
      "cards": [
        {
          "phrases": [
            "Could you repeat that, please?",
            "Sorry, I did not catch that.",
            "What does shift mean here?"
          ],
          "prompts": [
            "You ask the interviewer to repeat the second question politely.",
            "You ask what the word shift means in this job.",
            "You confirm your answer before you finish the interview."
          ],
          "role": "Trainee Shop Assistant",
          "situation": "You are at an interview for a shop job in Gulu town. You do not hear the second question clearly."
        },
        {
          "phrases": [
            "Please stop me any time.",
            "Let me say that again slowly.",
            "Does that answer your question?"
          ],
          "prompts": [
            "You invite the applicant to ask for repetition at any time.",
            "You answer the applicant's request about lunch time clearly.",
            "You check that the applicant understands the next question."
          ],
          "role": "Interview Panel Chairperson",
          "situation": "You lead interviews for office helpers at a school. You speak quickly and the applicant looks confused."
        },
        {
          "phrases": [
            "Could you explain that differently, please?",
            "Sorry, could you spell that please?",
            "Thank you for explaining that."
          ],
          "prompts": [
            "You request polite clarification about the closing duties.",
            "You ask the panel to spell a difficult word slowly.",
            "You thank the panel after they explain the salary."
          ],
          "role": "Library Assistant Applicant",
          "situation": "You are interviewed for a library job in Jinja. Some words in the questions are new to you."
        },
        {
          "phrases": [
            "Do not fear to ask again.",
            "I will repeat the question gladly.",
            "We shall contact you soon."
          ],
          "prompts": [
            "You encourage the applicant to seek clarification freely.",
            "You repeat the question about transport when asked politely.",
            "You close the interview with clear next steps."
          ],
          "role": "Human Resource Officer",
          "situation": "You interview Senior 4 leavers for holiday work. One applicant is nervous and quiet."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The learner asks for repetition with a polite form and please.",
        "The learner requests clear meaning for difficult interview words.",
        "The learner confirms understanding before giving final answers."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The learner seeks repetition and clarification politely in three tasks.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The learner speaks smoothly with only brief pauses for thought.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The learner uses correct polite forms and clear interview verbs.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The learner listens well and responds calmly to the partner.",
          "marks": 2
        }
      ]
    }
  ],
  "UG-LS-ENG-2019-S4-T2-CHOOSING-A-CAREER-H": [
    {
      "cards": [
        {
          "phrases": [
            "startup costs are clear",
            "demand is steady",
            "repayment starts in June"
          ],
          "prompts": [
            "What product will your farm sell each week?",
            "How will you use the loan money wisely?",
            "When will you repay the first instalment?"
          ],
          "role": "Young Poultry Farmer",
          "situation": "You want a loan to start a poultry farm near your home. You meet the bank manager to present your plan."
        },
        {
          "phrases": [
            "training is complete",
            "rent is affordable",
            "profit covers repayments"
          ],
          "prompts": [
            "What services will your salon offer daily?",
            "Who are your expected customers each month?",
            "How will you repay the loan on time?"
          ],
          "role": "New Salon Owner",
          "situation": "You seek a loan to open a hair salon near the market. You show the bank manager your training and budget."
        },
        {
          "phrases": [
            "collateral is required",
            "records must be clear",
            "risks must be low"
          ],
          "prompts": [
            "What proof shows your business can earn profit?",
            "How will you manage if sales are slow?",
            "When will you bring your budget records?"
          ],
          "role": "Bank Manager",
          "situation": "You work at a town bank and review small loans. You question each applicant about income and risk."
        },
        {
          "phrases": [
            "savings show commitment",
            "records build trust",
            "start small and grow"
          ],
          "prompts": [
            "Which evidence will convince the bank manager?",
            "How can savings reduce the loan amount?",
            "What costs must the plan explain clearly?"
          ],
          "role": "Market Adviser",
          "situation": "You advise youths on starting small firms in the district. You help the applicant strengthen the loan request."
        }
      ],
      "kind": "speaking",
      "listenFor": [
        "The learner names the business product and the expected customers.",
        "The learner explains costs, profit and the repayment plan.",
        "The learner responds politely to questions about risk."
      ],
      "rubric": [
        {
          "category": "Content",
          "evidence": "The learner gives relevant business facts that support the loan request.",
          "marks": 3
        },
        {
          "category": "Fluency",
          "evidence": "The learner speaks clearly with only brief pauses.",
          "marks": 2
        },
        {
          "category": "Language accuracy",
          "evidence": "The learner uses correct tenses and business terms throughout.",
          "marks": 3
        },
        {
          "category": "Interaction",
          "evidence": "The learner answers questions politely and asks for views.",
          "marks": 2
        }
      ]
    }
  ]
};
