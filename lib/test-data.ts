export interface QuestionItem {
  id: number;
  subject: string;
  questionNumber: number;
  text: string;
  options: {
    key: string;
    text: string;
  }[];
  correctOptionKey: string;
  explanation: {
    steps: string[];
    concept: string;
    conclusion: string;
  };
  positiveMarks?: number;
  negativeMarks?: number;
}

export const defaultQuestions: QuestionItem[] = [];
