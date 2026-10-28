import { WorkbookSchema, shortItemText, type Question } from './index.ts';
const conversion = (id: string, digits: string, expectedAnswer: string, prompt: string): Question =>
  ({ id, kind: 'base-conversion', digits, fromBase: 5, toBase: 10, expectedAnswer, prompt });
const short = (question: Question): Question => ({ ...question, prompt: shortItemText(question) });

/** Guided, short and extended sections for the number bases outcome; every answer is correct. */
export function makeWorkbook(provider: 'mock' | 'meta' = 'mock') {
  return WorkbookSchema.parse({
    id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId: 'UG-LS-MATH-2019-S1-T1-NB-002',
    countryCode: 'UG', title: 'Convert between bases', audience: 'teacher',
    difficulty: 'medium', language: 'en', provider, promptVersion: 'test', generatedAt: '2026-10-26T10:00:00Z',
    guide: {
      title: 'Convert between bases: a worked example', explanation: 'A base tells us when to make a new group.',
      context: 'Akello keeps the egg record for a farmers group in Arua. The record shows 23 (base 5) trays.',
      example: conversion('worked-example-q', '23', '13', 'Work through this example using the numbers or diagram below.'),
    },
    activities: [
      { id: 'guided', section: 'guided', title: 'Convert between bases: guided practice', instructions: 'Read each story.',
        questions: [conversion('guided-q1', '33', '18', 'Okello counts 33 (base 5) bags of coffee in Gulu.'), conversion('guided-q2', '40', '20', 'Atim records 40 (base 5) trays in Kasese.')] },
      { id: 'short', section: 'short', title: 'Short-response items', instructions: 'Answer all the questions in this section. Show your working.',
        questions: [short(conversion('short-q1', '124', '39', 'pending')), short(conversion('short-q2', '210', '55', 'pending'))] },
      { id: 'extended-1', section: 'extended', title: "A coffee cooperative's record in Nebbi", instructions: 'Read the situation carefully. Answer all the parts.',
        situation: 'The cooperative in Nebbi records 342 (base 5) bags in March.', facts: [342, 5],
        questions: [conversion('extended-1-a', '342', '97', 'How many bags were collected in March? Give your answer in base ten.'),
          { id: 'extended-1-b', kind: 'open', prompt: 'Explain how you checked your answer.', assessmentGuide: '3 × 25 + 4 × 5 + 2 × 1 = 97.' }] },
    ],
  });
}
