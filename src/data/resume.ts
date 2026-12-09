export interface ResumeItem {
  id: string;
  group: string;
  title: string;
  tip: string;
}

export const resumeItems: ResumeItem[] = [
  {
    id: 'one-page',
    group: 'Format',
    title: 'Keep the resume to one readable page',
    tip: 'Prioritize recent, relevant work; use consistent spacing and section headings.',
  },
  {
    id: 'consistent-type',
    group: 'Format',
    title: 'Use consistent type sizes and alignment',
    tip: 'Use one body size and a clear hierarchy; avoid dense blocks of text.',
  },
  {
    id: 'contact',
    group: 'Content',
    title: 'Include a professional email and phone number',
    tip: 'Check that your email address is current and easy to read.',
  },
  {
    id: 'impact',
    group: 'Content',
    title: 'Describe outcomes with specific evidence',
    tip: 'State what changed and how you measured the result where possible.',
  },
  {
    id: 'skills',
    group: 'Content',
    title: 'List skills you can discuss in an interview',
    tip: 'Be prepared to explain where and how you used every listed skill.',
  },
  {
    id: 'projects',
    group: 'Projects',
    title: 'Explain your contribution to each project',
    tip: 'Use concise bullets that describe the problem, your approach, and the result.',
  },
  {
    id: 'project-links',
    group: 'Projects',
    title: 'Add working links to your strongest projects',
    tip: 'Test each repository link in a private browser window.',
  },
  {
    id: 'github',
    group: 'Links',
    title: 'Review your GitHub profile and pinned repositories',
    tip: 'Pin two or three projects with clear READMEs and reproducible setup instructions.',
  },
  {
    id: 'linkedin',
    group: 'Links',
    title: 'Check that your LinkedIn profile is up to date',
    tip: 'Use a clear headline and make sure dates match your resume.',
  },
];
