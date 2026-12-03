export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export interface ChatSummary {
  id: string;
  title: string;
  /** Milliseconds since the epoch. */
  updatedAt: number;
}

export interface Chat extends ChatSummary {
  messages: ChatMessage[];
}
