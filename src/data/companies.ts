import type { Company, QuestionCategory } from '../types';

const companyNames = [
  ['TCS', 'IT services', 'Strong fundamentals in programming, aptitude, and communication.'],
  [
    'Infosys',
    'IT services',
    'A structured assessment covering reasoning, coding, and technical fundamentals.',
  ],
  ['Wipro', 'IT services', 'A mix of aptitude, coding, and role-specific technical interviews.'],
  [
    'Accenture',
    'Consulting and technology',
    'Assessment rounds focus on cognitive ability, coding, and communication.',
  ],
  [
    'Cognizant',
    'IT services',
    'Technical screening followed by programming and project discussions.',
  ],
  [
    'Capgemini',
    'IT services',
    'Assessment includes pseudocode, technical questions, and a behavioral round.',
  ],
  ['HCLTech', 'IT services', 'Interviews cover core CS concepts, coding, and candidate projects.'],
  [
    'Tech Mahindra',
    'IT services',
    'Aptitude and communication rounds precede technical screening.',
  ],
  [
    'Amazon',
    'Technology',
    'Leadership principles and data structures feature throughout the interview loop.',
  ],
  [
    'Microsoft',
    'Technology',
    'Problem-solving, system fundamentals, and collaboration are evaluated.',
  ],
  [
    'Zoho',
    'Software products',
    'Multiple practical programming rounds reward clear problem-solving.',
  ],
  [
    'Deloitte',
    'Consulting and technology',
    'Aptitude, technical knowledge, and situational judgment are assessed.',
  ],
];

const questions: Record<QuestionCategory, string[]> = {
  aptitude: [
    'A train crosses a 240 m platform in 24 seconds at 54 km/h. Find the train length.',
    'A and B finish a project in 12 and 18 days. How long working together?',
    'A product marked at ₹2,400 is sold at a 15% discount. Find its sale price.',
    'A bag contains 5 red and 3 blue balls. What is the probability of drawing blue?',
  ],
  coding: [
    'Find the longest substring with no repeated characters.',
    'Return the indices of two values that sum to a target.',
    'Merge overlapping intervals in a collection.',
    'Detect whether a linked list contains a cycle.',
  ],
  technical: [
    'How does a hash table handle collisions?',
    'Explain the difference between a process and a thread.',
    'When would you use an index in a relational database?',
    'Describe the four ACID properties of a transaction.',
  ],
  HR: [
    'Tell me about a project where your approach changed after feedback.',
    'Describe a technical decision you would make differently today.',
    'How do you prioritize when two deadlines conflict?',
  ],
};

const categories: QuestionCategory[] = ['aptitude', 'coding', 'technical', 'HR'];

export const companies: Company[] = companyNames.map(
  ([name, sector, description], companyIndex) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name,
    sector,
    description,
    eligibility:
      companyIndex > 7
        ? 'Strong data structures and algorithms fundamentals; project depth expected.'
        : 'Typically 60% aggregate with no active backlogs; check the current campus notice.',
    process: [
      'Online assessment',
      'Technical interview',
      ...(companyIndex > 7 ? ['Problem-solving interview'] : []),
      'HR conversation',
    ],
    questions: Array.from({ length: 15 }, (_, index) => {
      const category = categories[index % categories.length];
      const bank = questions[category];
      return {
        id: `${name.toLowerCase()}-q-${index + 1}`,
        category,
        title: bank[(Math.floor(index / 4) + companyIndex) % bank.length],
        answer:
          category === 'coding'
            ? 'Start with the invariant, state the complexity, then walk through a small example before coding.'
            : category === 'technical'
              ? 'Define the core concept, explain the trade-off, and connect it to a practical system example.'
              : category === 'aptitude'
                ? 'Write the known quantities, choose the simplest formula, and check the result against the units.'
                : 'Use a specific example, explain your decision, and finish with what you learned.',
        tip:
          category === 'HR'
            ? 'Keep the answer structured with context, action, and result.'
            : 'Say your assumptions aloud and call out edge cases before you finish.',
      };
    }),
  }),
);
