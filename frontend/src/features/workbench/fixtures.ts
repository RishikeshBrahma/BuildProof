import type { DemoBrief } from './types'

export const demoBriefs: DemoBrief[] = [
  {
    brief_id: 'pdf-search',
    title: 'Search a PDF library',
    input: {
      question: 'Should we use RAG, fine-tuning, or basic search for 3,000 PDFs?',
      constraints: {
        data_description: '3,000 PDFs',
        hardware: '16 GB laptop',
        budget: 'No paid APIs',
        deadline: '36 hours',
      },
    },
    recommended_option: {
      name: 'Start with keyword search',
      reason: 'For the 36-hour demo, try returning a matching paragraph and its page number. The team can inspect each match without setting up a model.',
      tradeoffs: 'A search for “tuition” might miss a page that only mentions “fees”.',
    },
    alternatives: [
      {
        name: 'Retrieval-augmented generation (RAG)',
        benefits: 'Could summarize passages across several files.',
        tradeoffs: 'The team would need to check both retrieval and answer accuracy on the laptop.',
      },
      {
        name: 'Fine-tuning',
        benefits: 'Could help match a preferred answer format.',
        tradeoffs: 'Needs training examples and a separate way to locate the original pages.',
      },
    ],
    evidence: [
      {
        stance: 'Supports',
        title: 'Readers know the document terms',
        passage: 'Suppose students search for course codes printed in the PDFs. An exact match could take them straight to the relevant page.',
      },
      {
        stance: 'Challenges',
        title: 'Some pages might be scans',
        passage: 'An image-only page would leave the text index empty unless the team adds optical character recognition. Check a few pages before choosing an index.',
      },
    ],
    uncertainty: 'The share of scanned pages and the vocabulary students use are both unknown.',
    first_experiment: {
      steps: [
        'Pick 20 representative PDFs, including any scans. Check whether their text can be extracted.',
        'Write ten questions and mark the pages that answer them.',
        'Search a small local index. Record whether each marked page appears in the first three matches.',
      ],
      expected_signal: 'If paraphrases miss pages that exact terms find, try semantic retrieval on the same questions before adding generation.',
    },
  },
  {
    brief_id: 'campus-requests',
    title: 'Route campus help requests',
    input: {
      question: 'Should we route student help requests with rules, a small classifier, or a language model?',
      constraints: {
        data_description: '200 labeled requests',
        hardware: 'CPU only',
        budget: 'No paid APIs',
        deadline: 'One weekend',
        stack: 'Python',
      },
    },
    recommended_option: {
      name: 'Try a small text classifier',
      reason: 'The sample team already has labeled requests. It can compare a word-based classifier with a few routing rules on the same laptop.',
      tradeoffs: 'A department with very few examples may be hard to distinguish. Let a person review ambiguous requests.',
    },
    alternatives: [
      {
        name: 'Keyword rules',
        benefits: 'Each match is easy to explain.',
        tradeoffs: 'Overlapping words can point to more than one department.',
      },
      {
        name: 'Local language model',
        benefits: 'Could use department descriptions to interpret unusual wording.',
        tradeoffs: 'The team would have to check memory use and response time on its CPU.',
      },
    ],
    evidence: [
      {
        stance: 'Supports',
        title: 'Several phrases can mean the same thing',
        passage: 'Imagine the training set includes both “replace my card” and “lost my ID” under campus services. A classifier could learn both patterns.',
      },
      {
        stance: 'Challenges',
        title: 'Rare requests may be overlooked',
        passage: 'If most labels belong to one department, a high overall match rate could hide missed requests for smaller departments.',
      },
    ],
    uncertainty: 'The number of requests per department and the consistency of the labels are unknown.',
    first_experiment: {
      steps: [
        'Set aside labeled requests from each department before training.',
        'Run keyword rules and a small classifier on the same held-out requests.',
        'Compare mistakes by department and flag ambiguous requests for review.',
      ],
      expected_signal: 'Keep the classifier only if it reduces routing errors without losing coverage for smaller departments.',
    },
  },
]

export const demoTrace = [
  { stage: 'Project context', note: 'The example question and constraints come from a built-in scenario.' },
  { stage: 'Comparison', note: 'The recommendation, alternatives and experiment were written in advance.' },
  { stage: 'Evidence', note: 'The cards describe hypothetical situations. No sources were fetched and no AI analysis ran.' },
]
