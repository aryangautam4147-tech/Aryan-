export interface Question {
  id: string;
  question: string;
  questionHindi: string;
  options: string[];
  optionsHindi: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
}

export interface Quiz {
  subject: string;
  pattern?: string;
  language?: string;
  questions: Question[];
}

export interface Attachment {
  data: string; // base64
  mimeType: string;
  name: string;
}

export interface UserAnswer {
  questionId: string;
  selectedOption: string;
  isCorrect: boolean;
  timeTaken: number; // in seconds
}

export type QuizState = 'idle' | 'loading' | 'active' | 'finished';


