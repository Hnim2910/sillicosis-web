import { apiRequest } from "@/lib/apiClient";

// GET /api/admin/stats (silicosis-backend/docs/api-admin.md): account and system performance figures only, never
// scores, labels, clinical data or images.

export interface AdminStats {
  generatedAt: string;
  /** Days covered by `recent`, `duration`, `success` and `hourly` (30). */
  windowDays: number;
  accounts: { total: number; recent: number };
  predictions: { total: number; recent: number };
  /** Milliseconds; null while nothing was measured. */
  duration: {
    measured: number;
    medianMs: number | null;
    p95Ms: number | null;
    medianWithImageMs: number | null;
    medianWithoutImageMs: number | null;
  };
  success: { total: number; succeeded: number; failed: number };
  /** The last 7 days (Vietnam time), oldest first; `date` is YYYY-MM-DD. */
  daily: { date: string; succeeded: number; failed: number }[];
  /** Hours 0–23 (Vietnam time): average per day of distinct active users and of screenings created. */
  hourly: { hour: number; activeUsers: number; predictions: number }[];
}

export const adminStatsService = {
  get() {
    return apiRequest<AdminStats>("/api/admin/stats");
  },
};
