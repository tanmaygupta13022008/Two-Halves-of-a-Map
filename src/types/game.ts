import type { Difficulty, MapPalette, PlayerRole, RoomPlayerView, RoomRecord } from './database';

export interface ClueItem {
  id: string;
  chapter: number;
  title: string;
  text: string;
  exact_detail?: string;
}

export interface UnnamedLandmark {
  id: string;
  x: number;
  y: number;
  icon: string;
}

export interface NamedLandmark extends UnnamedLandmark {
  name: string;
}

export interface RoleAData {
  roleTitle: string;
  compassBearing: string;
  coordinateRange: string;
  landmarks: UnnamedLandmark[];
  ch2Sequence: string[];
  clues: ClueItem[];
}

export interface RoleBData {
  roleTitle: string;
  landmarkNames: string[];
  decodingKey: Array<{ symbol: string; meaning: string }>;
  hiddenPaths: Array<{ name: string; points: number[][] }>;
  clues: ClueItem[];
}

export interface DecisionOption {
  id: string;
  label: string;
  description: string;
}

export interface DecisionPrompt {
  question: string;
  optionA: DecisionOption;
  optionB: DecisionOption;
}

export interface GameResult {
  id: string;
  room_id: string;
  map_id: string;
  time_taken: number;
  attempts: number;
  trust_score: number;
  hints_used: number;
  ending: string;
  ending_title: string;
  ending_summary: string;
}

export interface RevealData {
  landmarks: NamedLandmark[];
  target: { x: number; y: number };
  destinationName: string;
  destinationLore: string;
  route: string[];
  riddle: {
    prompt: string;
    revelation: string;
  };
}

export interface MemoryReflection {
  role: PlayerRole;
  username: string;
  reflection: string;
}

export interface GameViewPayload {
  room: RoomRecord;
  puzzle_meta: {
    id: string;
    title: string;
    subtitle: string;
    difficulty: Difficulty;
    theme: string;
    palette: MapPalette;
    description: string;
    map_config: {
      width: number;
      height: number;
      stepUnit: number;
      splitX: number;
      gridLabel: string;
    };
  };
  my_role: PlayerRole;
  my_whisper_tokens: number;
  my_reflection_submitted: boolean;
  my_data: RoleAData | RoleBData;
  my_pin: { x: number; y: number } | null;
  my_decision: string | null;
  decision_prompt: DecisionPrompt | null;
  players: RoomPlayerView[];
  result: GameResult | null;
  reveal: RevealData | null;
  reflections: MemoryReflection[] | null;
}
