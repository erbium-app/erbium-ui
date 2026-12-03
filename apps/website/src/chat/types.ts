export interface ChatSummary {
  id: string;
  title: string;
  /** Milliseconds since the epoch. */
  updatedAt: number;
}

/** A chat as the store keeps it. Its transcript lives in the AI persistence store. */
export interface ChatRecord extends ChatSummary {
  /** The first prompt, until the chat page sends it. */
  pendingPrompt?: string;
}

export interface Chat extends ChatRecord {
  /** The saved transcript as JSON; `parseTranscript` reads its messages. */
  transcript: string;
}
