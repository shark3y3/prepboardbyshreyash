export interface Experience {
  id: string;
  company: string;
  role: string;
  rounds: string[];
  questions: string[];
  tips: string;
  difficulty: 'Moderate' | 'Challenging' | 'High';
}

export const experiences: Experience[] = [
  {
    id: 'amazon-sde',
    company: 'Amazon',
    role: 'SDE Intern',
    rounds: ['Online assessment', 'Technical', 'Leadership'],
    questions: [
      'Merge overlapping intervals',
      'Design a URL shortener',
      'Tell me about a time you disagreed with a teammate',
    ],
    tips: 'I practiced explaining trade-offs aloud. The interviewer cared as much about edge cases as the final code.',
    difficulty: 'Challenging',
  },
  {
    id: 'microsoft-sde',
    company: 'Microsoft',
    role: 'Software Engineer',
    rounds: ['Online assessment', 'Technical', 'Manager'],
    questions: [
      'Find the lowest common ancestor',
      'Reverse words in a sentence',
      'How would you debug a slow service?',
    ],
    tips: 'Clarifying constraints before coding made the problem much more manageable.',
    difficulty: 'Challenging',
  },
  {
    id: 'zoho-developer',
    company: 'Zoho',
    role: 'Software Developer',
    rounds: ['Coding', 'Technical', 'HR'],
    questions: [
      'Build a small library management model',
      'Check balanced brackets',
      'Explain your final-year project',
    ],
    tips: 'The rounds were practical. Keep a working solution first, then improve it.',
    difficulty: 'High',
  },
  {
    id: 'tcs-ninja',
    company: 'TCS',
    role: 'Ninja Engineer',
    rounds: ['Aptitude', 'Technical', 'HR'],
    questions: [
      'Write a program to count vowels',
      'Explain inheritance with an example',
      'Are you open to relocation?',
    ],
    tips: 'Revise your resume carefully; most follow-up questions came directly from it.',
    difficulty: 'Moderate',
  },
  {
    id: 'infosys-systems',
    company: 'Infosys',
    role: 'Systems Engineer',
    rounds: ['Online assessment', 'Technical', 'HR'],
    questions: [
      'Find the second-largest array value',
      'What is a database transaction?',
      'Describe a challenge from your project',
    ],
    tips: 'Time management mattered in the assessment. I moved on quickly when a question stalled.',
    difficulty: 'Moderate',
  },
  {
    id: 'accenture-analyst',
    company: 'Accenture',
    role: 'Associate Software Engineer',
    rounds: ['Cognitive', 'Coding', 'Communication'],
    questions: [
      'Solve a short numerical reasoning set',
      'Remove duplicates from a list',
      'Explain a time you learned something quickly',
    ],
    tips: 'Practice speaking clearly under a timer, not just solving quietly.',
    difficulty: 'Moderate',
  },
  {
    id: 'wipro-project',
    company: 'Wipro',
    role: 'Project Engineer',
    rounds: ['Aptitude', 'Technical', 'HR'],
    questions: [
      'Explain stack versus queue',
      'Write a palindrome check',
      'What do you know about the role?',
    ],
    tips: 'A clear explanation of your project was more useful than trying to name every technology.',
    difficulty: 'Moderate',
  },
  {
    id: 'cognizant-gen-c',
    company: 'Cognizant',
    role: 'GenC Developer',
    rounds: ['Assessment', 'Technical', 'Manager'],
    questions: [
      'Find a missing number in an array',
      'Explain joins in SQL',
      'How do you respond to code review feedback?',
    ],
    tips: 'The technical discussion stayed close to fundamentals and the projects on my resume.',
    difficulty: 'Moderate',
  },
  {
    id: 'capgemini-analyst',
    company: 'Capgemini',
    role: 'Analyst',
    rounds: ['Pseudocode', 'Technical', 'HR'],
    questions: [
      'Trace a nested loop',
      'Compare an interface and abstract class',
      'Describe your preferred team environment',
    ],
    tips: 'Pseudocode questions reward careful tracing. Write down each iteration.',
    difficulty: 'Moderate',
  },
  {
    id: 'deloitte-analyst',
    company: 'Deloitte',
    role: 'Technology Analyst',
    rounds: ['Assessment', 'Technical', 'Situational'],
    questions: [
      'Normalize a simple table',
      'Discuss a project trade-off',
      'How would you handle an unclear request?',
    ],
    tips: 'Use a concise situation-action-result structure for behavioral examples.',
    difficulty: 'Challenging',
  },
];
