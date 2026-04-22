export type PYQuestion = {
  id: number;
  year: string;
  exam: string;
  subject: string;
  question_en: string;
  question_od: string;
  options_en: string[];
  options_od: string[];
  answer_index: number;
  explanation: string;
};
