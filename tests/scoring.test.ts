import { describe, expect, it } from "vitest";
import { calculateScore } from "../apps/api-results/src/scoring";

describe("ParikshaHub scoring rules", () => {
  it("awards +1 for a correct answer", () => {
    const result = calculateScore([
      {
        questionId: "Q1",
        correctAnswers: ["A"],
        selectedAnswers: ["A"]
      }
    ]);

    expect(result.score).toBe(1);
    expect(result.correct).toBe(1);
  });

  it("deducts 0.25 for an incorrect answer", () => {
    const result = calculateScore([
      {
        questionId: "Q1",
        correctAnswers: ["A"],
        selectedAnswers: ["B"]
      }
    ]);

    expect(result.score).toBe(-0.25);
    expect(result.incorrect).toBe(1);
  });

  it("awards zero for an unanswered question", () => {
    const result = calculateScore([
      {
        questionId: "Q1",
        correctAnswers: ["A"],
        selectedAnswers: []
      }
    ]);

    expect(result.score).toBe(0);
    expect(result.unanswered).toBe(1);
  });

  it("awards +1 for a dropped question", () => {
    const result = calculateScore([
      {
        questionId: "Q1",
        correctAnswers: ["A"],
        selectedAnswers: [],
        dropped: true
      }
    ]);

    expect(result.score).toBe(1);
    expect(result.dropped).toBe(1);
  });

  it("accepts multiple correct answers regardless of order", () => {
    const result = calculateScore([
      {
        questionId: "Q1",
        correctAnswers: ["A", "B"],
        selectedAnswers: ["B", "A"]
      }
    ]);

    expect(result.score).toBe(1);
    expect(result.correct).toBe(1);
  });

  it("marks an incomplete multiple-answer response incorrect", () => {
    const result = calculateScore([
      {
        questionId: "Q1",
        correctAnswers: ["A", "B"],
        selectedAnswers: ["A"]
      }
    ]);

    expect(result.score).toBe(-0.25);
    expect(result.incorrect).toBe(1);
  });

  it("calculates a mixed examination score correctly", () => {
    const result = calculateScore([
      { questionId: "Q1", correctAnswers: ["A"], selectedAnswers: ["A"] },
      { questionId: "Q2", correctAnswers: ["B"], selectedAnswers: ["C"] },
      { questionId: "Q3", correctAnswers: ["C"], selectedAnswers: [] },
      { questionId: "Q4", correctAnswers: ["D"], selectedAnswers: [], dropped: true }
    ]);

    expect(result).toEqual({
      correct: 1,
      incorrect: 1,
      unanswered: 1,
      dropped: 1,
      totalQuestions: 4,
      score: 1.75
    });
  });
});
