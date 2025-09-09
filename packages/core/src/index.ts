// Core types and interfaces
export * from './geo/types';

// Common DTOs
export interface PaginationDto {
  page?: number;
  limit?: number;
  offset?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// User related types
export interface UserProfile {
  id: string;
  nickname: string;
  avatarUrl?: string;
  level: number;
  xp: number;
  settings: Record<string, any>;
}

export interface UserSettings {
  privacy: 'public' | 'private' | 'friends';
  theme: 'light' | 'dark' | 'auto';
  notifications: boolean;
  locationSharing: boolean;
}

// Run related types
export interface RunSummary {
  id: string;
  startedAt: Date;
  finishedAt?: Date;
  distanceM: number;
  durationS: number;
  avgPace?: number;
  status: 'running' | 'paused' | 'finished' | 'cancelled';
  hexesClaimed: number;
}

export interface RunCreateDto {
  startedAt: Date;
  initialPoint: RunPoint;
}

export interface RunPointDto {
  runId: string;
  points: RunPoint[];
}

export interface RunFinishDto {
  runId: string;
  finishedAt: Date;
  finalStats: {
    distanceM: number;
    durationS: number;
    avgPace: number;
  };
}

// Hex related types
export interface HexSummaryDto {
  h3Index: HexId;
  baseCost: number;
  flags: Record<string, any>;
  ownerUserId?: string;
  ownerClanId?: string;
  controlScore: number;
}

export interface HexCaptureDto {
  h3Index: HexId;
  userId: string;
  weight: number;
}

// Quest related types
export interface QuestDto {
  id: string;
  code: string;
  title: string;
  goal: Record<string, any>;
  reward: Record<string, any>;
}

export interface UserQuestDto {
  userId: string;
  questId: string;
  progress: Record<string, any>;
  completedAt?: Date;
}

// Clan related types
export interface ClanDto {
  id: string;
  name: string;
  tag: string;
  ownerId: string;
  memberCount: number;
}

export interface ClanMemberDto {
  userId: string;
  clanId: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: Date;
  contribution: number;
}

// Leaderboard related types
export interface LeaderboardEntryDto {
  id: string;
  scope: string;
  period: string;
  subjectId: string;
  score: number;
  rank: number;
}

// Report related types
export interface ReportDto {
  id: string;
  reporterId: string;
  reportedUserId?: string;
  type: 'cheating' | 'inappropriate' | 'bug';
  payload: Record<string, any>;
  status: 'pending' | 'reviewed' | 'resolved';
}
