import { z } from "zod";

export const GeoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().optional(),
  timestamp: z.number(),
  speed: z.number().optional(),
  elevation: z.number().optional(),
  cadence: z.number().optional(),
});

export const RunSessionSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  startedAt: z.number(),
  finishedAt: z.number().optional(),
  status: z.enum(["running", "paused", "finished"]),
  points: z.array(GeoPointSchema),
  distanceM: z.number().min(0),
  durationS: z.number().min(0),
  avgPace: z.number().min(0),
  calories: z.number().min(0),
});

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  nickname: z.string().min(1).max(50),
  avatarUrl: z.string().url().optional(),
  level: z.number().min(1),
  xp: z.number().min(0),
  settings: z.object({
    privacy: z.enum(["private", "friends", "public"]),
    theme: z.enum(["light", "dark", "auto"]),
  }),
  createdAt: z.number(),
});

export const ClanSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(50),
  tag: z.string().min(2).max(5),
  ownerId: z.string().uuid(),
  createdAt: z.number(),
});

export const HexCellSchema = z.object({
  h3Index: z.string(),
  regionId: z.string(),
  baseCost: z.number().min(0),
  flags: z.object({
    safeZone: z.boolean(),
    bonus: z.boolean(),
  }),
  ownerClanId: z.string().optional(),
  ownerUserId: z.string().optional(),
  controlScore: z.number().min(0),
  updatedAt: z.number(),
});

export const QuestSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  title: z.string().min(1),
  goal: z.number().min(1),
  reward: z.number().min(0),
  type: z.enum(["weekly", "seasonal"]),
});

export const ReportSchema = z.object({
  id: z.string().uuid(),
  reporterId: z.string().uuid(),
  type: z.enum(["cheat", "anomaly", "other"]),
  payload: z.record(z.any()),
  status: z.enum(["pending", "reviewed", "resolved"]),
});

export const AuthSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
});

export const CreateRunSchema = z.object({
  userId: z.string().uuid(),
  startedAt: z.number(),
});

export const RunPointSchema = z.object({
  runId: z.string().uuid(),
  points: z.array(GeoPointSchema),
});

export const FinishRunSchema = z.object({
  runId: z.string().uuid(),
  finishedAt: z.number(),
});

export const CreateClanSchema = z.object({
  name: z.string().min(1).max(50),
  tag: z.string().min(2).max(5),
  ownerId: z.string().uuid(),
});

export const CreateReportSchema = z.object({
  reporterId: z.string().uuid(),
  type: z.enum(["cheat", "anomaly", "other"]),
  payload: z.record(z.any()),
});
