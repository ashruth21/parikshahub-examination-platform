export interface ScoringQuestion {
  questionId: string;
  correctAnswers: string[];
  selectedAnswers: string[];
  dropped?: boolean;
}

export interface ScoreBreakdown {
  correct: number;
  incorrect: number;
  unanswered: number;
  dropped: number;
  totalQuestions: number;
  score: number;
}

export function calculateScore(
  questions: ScoringQuestion[]
): ScoreBreakdown {
  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  let dropped = 0;
  let score = 0;

  for (const question of questions) {
    if (question.dropped) {
      dropped++;
      score += 1;
      continue;
    }

    if (question.selectedAnswers.length === 0) {
      unanswered++;
      continue;
    }

    const expected = [...new Set(question.correctAnswers)].sort();
    const selected = [...new Set(question.selectedAnswers)].sort();

    const isCorrect =
      expected.length > 0 &&
      expected.length === selected.length &&
      expected.every((answer, index) => answer === selected[index]);

    if (isCorrect) {
      correct++;
      score += 1;
    } else {
      incorrect++;
      score -= 0.25;
    }
  }

  return {
    correct,
    incorrect,
    unanswered,
    dropped,
    totalQuestions: questions.length,
    score: Number(score.toFixed(2))
  };
}
