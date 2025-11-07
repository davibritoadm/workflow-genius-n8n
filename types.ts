
export enum Tab {
  N8N_CHATBOT,
  PROMPT_CREATOR,
  IMAGE_ANALYZER,
  VIDEO_ANALYZER,
  LIVE_CONVERSATION,
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  sources?: { uri: string; title: string }[];
}