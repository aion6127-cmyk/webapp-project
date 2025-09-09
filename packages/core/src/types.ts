export interface GeoPoint {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp: number;
  speed?: number;
  elevation?: number;
  cadence?: number;
}

export interface RunSession {
  id: string;
  userId: string;
  startedAt: number;
  finishedAt?: number;
  status: "running" | "paused" | "finished";
  points: GeoPoint[];
  distanceM: number;
  durationS: number;
  avgPace: number;
  calories: number;
}

export interface HexCell {
  h3Index: string;
  regionId: string;
  baseCost: number;
  flags: {
    safeZone: boolean;
    bonus: boolean;
  };
  ownerClanId?: string;
  ownerUserId?: string;
  controlScore: number;
  updatedAt: number;
}

export interface HexEvent {
  id: string;
  h3Index: string;
  type: "capture" | "recapture" | "decay";
  actorUserId?: string;
  actorClanId?: string;
  weight: number;
  createdAt: number;
}

export interface User {
  id: string;
  email: string;
  nickname: string;
  avatarUrl?: string;
  level: number;
  xp: number;
  settings: {
    privacy: "private" | "friends" | "public";
    theme: "light" | "dark" | "auto";
  };
  createdAt: number;
}

export interface Clan {
  id: string;
  name: string;
  tag: string;
  ownerId: string;
  createdAt: number;
}

export interface ClanMember {
  userId: string;
  clanId: string;
  role: "owner" | "admin" | "member";
  joinedAt: number;
  contribution: number;
}

export interface Quest {
  id: string;
  code: string;
  title: string;
  goal: number;
  reward: number;
  type: "weekly" | "seasonal";
}

export interface UserQuest {
  userId: string;
  questId: string;
  progress: number;
  completedAt?: number;
}

export interface LeaderboardEntry {
  id: string;
  scope: "region" | "city" | "country";
  period: "week" | "season";
  subjectId: string;
  score: number;
  rank: number;
}

export interface Report {
  id: string;
  reporterId: string;
  type: "cheat" | "anomaly" | "other";
  payload: Record<string, any>;
  status: "pending" | "reviewed" | "resolved";
}

export interface AnalyticsEvent {
  id: string;
  userId?: string;
  type: string;
  payload: Record<string, any>;
  ts: number;
}
