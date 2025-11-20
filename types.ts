export interface Page {
  text: string;
  imagePrompt: string;
}

export interface Story {
  title: string;
  pages: Page[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export enum ImageSize {
  Size1K = '1K',
  Size2K = '2K',
  Size4K = '4K',
}

// Extend Window interface for AI Studio specific globals
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    // aistudio is already defined with type AIStudio in the global scope
    webkitAudioContext: typeof AudioContext;
  }
}