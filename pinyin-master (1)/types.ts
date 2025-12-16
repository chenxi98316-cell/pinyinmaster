export interface WordItem {
  hanzi: string;
  pinyin: string; // The raw pinyin (potentially with tones for display)
  target: string; // The normalized string the user must type (e.g., "women")
}

export enum GameStage {
  MENU = 'MENU',
  LOADING_LEVEL = 'LOADING_LEVEL',
  PLAYING = 'PLAYING',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export interface LevelConfig {
  levelNumber: number;
  timeLimit: number; // in seconds
  wordCount: number;
  description: string;
}

export const LEVEL_CONFIGS: LevelConfig[] = [
  {
    levelNumber: 1,
    timeLimit: 60,
    wordCount: 10,
    description: "第一關：熱身開始！(60秒)"
  },
  {
    levelNumber: 2,
    timeLimit: 40,
    wordCount: 10,
    description: "第二關：加速挑戰！(40秒)"
  },
  {
    levelNumber: 3,
    timeLimit: 30,
    wordCount: 10,
    description: "第三關：專家模式！(30秒)"
  }
];