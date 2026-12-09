export interface ConstellationPosition {
  x: number;
  y: number;
}

export interface ConstellationNode {
  topic: string;
  desktop: ConstellationPosition;
  mobileOrder: number;
  quizCategories: string[];
  visualizer?: string;
}

export interface ConstellationEdge {
  from: string;
  to: string;
}

export const constellationNodes: ConstellationNode[] = [
  {
    topic: 'Arrays',
    desktop: { x: 90, y: 120 },
    mobileOrder: 0,
    quizCategories: ['Quant', 'Logical'],
  },
  {
    topic: 'Strings',
    desktop: { x: 320, y: 62 },
    mobileOrder: 3,
    quizCategories: ['Verbal', 'Logical'],
  },
  {
    topic: 'Linked List',
    desktop: { x: 90, y: 365 },
    mobileOrder: 1,
    quizCategories: ['OOP'],
  },
  {
    topic: 'Stacks and Queues',
    desktop: { x: 320, y: 382 },
    mobileOrder: 6,
    quizCategories: ['OS', 'OOP'],
  },
  {
    topic: 'Trees',
    desktop: { x: 555, y: 480 },
    mobileOrder: 7,
    quizCategories: ['OOP'],
  },
  {
    topic: 'Graphs',
    desktop: { x: 790, y: 492 },
    mobileOrder: 9,
    quizCategories: ['Logical'],
  },
  {
    topic: 'Dynamic Programming',
    desktop: { x: 555, y: 572 },
    mobileOrder: 10,
    quizCategories: ['Quant'],
  },
  {
    topic: 'Recursion',
    desktop: { x: 90, y: 574 },
    mobileOrder: 2,
    quizCategories: ['OOP'],
  },
  {
    topic: 'Sorting and Searching',
    desktop: { x: 320, y: 272 },
    mobileOrder: 5,
    quizCategories: ['Quant', 'Logical'],
  },
  {
    topic: 'Hashing',
    desktop: { x: 320, y: 166 },
    mobileOrder: 4,
    quizCategories: ['DBMS'],
  },
  {
    topic: 'Greedy',
    desktop: { x: 555, y: 164 },
    mobileOrder: 8,
    quizCategories: ['Quant', 'Logical'],
  },
  {
    topic: 'Bit Manipulation',
    desktop: { x: 555, y: 294 },
    mobileOrder: 11,
    quizCategories: ['OOP'],
  },
];

export const constellationEdges: ConstellationEdge[] = [
  { from: 'Arrays', to: 'Strings' },
  { from: 'Arrays', to: 'Hashing' },
  { from: 'Arrays', to: 'Sorting and Searching' },
  { from: 'Linked List', to: 'Stacks and Queues' },
  { from: 'Recursion', to: 'Trees' },
  { from: 'Recursion', to: 'Dynamic Programming' },
  { from: 'Recursion', to: 'Graphs' },
  { from: 'Hashing', to: 'Greedy' },
  { from: 'Sorting and Searching', to: 'Greedy' },
  { from: 'Arrays', to: 'Bit Manipulation' },
  { from: 'Hashing', to: 'Bit Manipulation' },
];

export const topicOrder = [...constellationNodes]
  .sort((left, right) => left.mobileOrder - right.mobileOrder)
  .map((node) => node.topic);
