export type Grade = 3 | 4 | 5 | 6;
export type Semester = 1 | 2;
export type Domain = "지리" | "역사" | "일반사회";
export type QuestionType = "choice" | "ox" | "short";
export type Difficulty = "기초" | "기본" | "심화";

export type AchievementStandard = {
  code: string;
  text: string;
};

export type Unit = {
  id: string;
  grade: Grade;
  semester: Semester;
  number: number;
  title: string;
  domain: Domain;
  summary: string;
  keywords: string[];
  standards: AchievementStandard[];
};

export type Question = {
  id: string;
  unitId: string;
  standardCode: string;
  type: QuestionType;
  difficulty: Difficulty;
  stem: string;
  stimulus?: string;
  choices?: string[];
  answer: string;
  accepted?: string[];
  explanation: string;
  points: number;
};

export type PaperMeta = {
  schoolName: string;
  gradeClass: string;
  teacherName: string;
  title: string;
  minutes: number;
};

export type SavedPaper = {
  id: string;
  unitId: string;
  createdAt: string;
  updatedAt: string;
  questionIds: string[];
  shuffleChoices: boolean;
  includeNameField: boolean;
  meta: PaperMeta;
};
