
export interface AnalysisItem {
  summary: string;
  clause: string;
}

export interface Analysis {
  obligations: AnalysisItem[];
  redFlags: AnalysisItem[];
  deadlines: AnalysisItem[];
}

export type AnalysisCategory = keyof Analysis;

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
