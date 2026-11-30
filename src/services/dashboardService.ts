import type { PredictionOutcome } from "@/types/prediction";
import { predictionOutcome, predictionService } from "@/services/predictionService";

export const dashboardService = {
  /** Patient: the signed-in account's own screenings (the admin dashboard uses adminStatsService instead). */
  async getOverview() {
    const predictions = await predictionService.listMine();
    const counts: Record<PredictionOutcome, number> = { Co: 0, Khong: 0, FAILED: 0 };
    for (const prediction of predictions) counts[predictionOutcome(prediction)] += 1;
    return { predictions, counts, loadedAt: Date.now() };
  },
};
