export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameMode = 'timed' | 'relaxed';
export type RoomStatus = 'lobby' | 'playing' | 'decision' | 'solved' | 'failed';
export type PlayerRole = 'A' | 'B';

export interface Profile {
  id: string;
  username: string;
  avatar_color: string;
  games_played: number;
  games_won: number;
  unlocked_endings: string[];
  achievements: string[];
  created_at: string;
}

export interface MapPalette {
  primary: string;
  parchment: string;
  ink: string;
  accent: string;
  fog: string;
  symbols: string[];
}

export interface MapCatalogItem {
  id: string;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  theme: string;
  palette: MapPalette;
  time_limit_seconds: number;
  description: string;
}

export interface RoomRecord {
  id: string;
  code: string;
  host_id: string;
  map_id: string;
  mode: GameMode;
  status: RoomStatus;
  current_chapter: number;
  started_at: string | null;
  time_limit_seconds: number;
  time_penalty_seconds: number;
  attempts: number;
  trust_score: number;
  hints_used: number;
  ch1_draft: Record<string, string>;
  ch1_agree_a: boolean;
  ch1_agree_b: boolean;
  ink_restored_at: string | null;
  spectator_token: string;
  is_public?: boolean;
}

export interface OpenPublicRoomItem {
  room_id: string;
  code: string;
  map_id: string;
  map_title: string;
  difficulty: Difficulty;
  mode: GameMode;
  host_username: string;
  created_at: string;
}

export interface RoomPlayerView {
  user_id: string;
  role: PlayerRole;
  username: string;
  avatar_color: string;
  joined_at: string;
}

export interface RecentRoomItem {
  room_id: string;
  code: string;
  map_id: string;
  map_title: string;
  difficulty: Difficulty;
  mode: GameMode;
  status: RoomStatus;
  my_role: PlayerRole;
  player_count: number;
  trust_score: number;
  created_at: string;
}

export interface RoomMessage {
  id: string;
  room_id: string;
  user_id: string;
  type: 'chat' | 'clue' | 'reaction' | 'system' | 'notebook';
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface JoinRoomResult {
  room_id: string;
  code: string;
  role: PlayerRole;
}
