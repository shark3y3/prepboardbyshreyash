import { describe, expect, it } from 'vitest';
import { companies } from './companies';
import { experiences } from './experiences';
import { problems } from './problems';
import { quizzes } from './quizzes';

describe('static preparation data', () => {
  it('contains 150 DSA problems across 12 topics', () => {
    expect(problems).toHaveLength(150);
    expect(new Set(problems.map((problem) => problem.topic)).size).toBe(12);
  });

  it('includes 12 companies with 15 prompts each and 10 experiences', () => {
    expect(companies).toHaveLength(12);
    expect(companies.every((company) => company.questions.length === 15)).toBe(true);
    expect(experiences).toHaveLength(10);
  });

  it('includes six 15-question quizzes with answer explanations', () => {
    expect(quizzes).toHaveLength(6);
    expect(quizzes.every((quiz) => quiz.questions.length === 15)).toBe(true);
    expect(
      quizzes.every((quiz) =>
        quiz.questions.every(
          (question) => question.options.length === 4 && question.explanation.length > 10,
        ),
      ),
    ).toBe(true);
    const duplicatedPrompts = quizzes
      .filter((quiz) => new Set(quiz.questions.map((question) => question.prompt)).size !== 15)
      .map((quiz) => quiz.id);
    expect(duplicatedPrompts).toEqual([]);
  });
});
