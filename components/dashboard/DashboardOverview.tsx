"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import { ScanLine, UserRoundPen } from "lucide-react";
import { Button } from "@/components/common/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { dashboardService } from "@/services/dashboardService";
import { adminStatsService } from "@/services/adminStatsService";
import { userService } from "@/services/userService";
import { predictionOutcome } from "@/services/predictionService";
import type { Prediction, PredictionOutcome } from "@/types/prediction";
import type { User } from "@/types/user";
import { needsProfileSetup } from "@/utils/tieuSu";
import { PageHeader } from "@/components/common/PageHeader";
import { Loading } from "@/components/common/Loading";
import { ErrorState } from "@/components/common/Feedback";
import { ResultDistribution } from "./ResultDistribution";
import { PatientKpis } from "./PatientKpis";
import { LatestResultCard } from "./LatestResultCard";
import { RecentPredictions } from "./RecentPredictions";
import { ResultGuide } from "./ResultGuide";
import { ProfileSetupDialog, setupPostponed } from "./ProfileSetupDialog";
import { AdminKpis } from "./admin/AdminKpis";
import { DailyPredictionsChart } from "./admin/DailyPredictionsChart";
import { RecentAccounts } from "./admin/RecentAccounts";
import { HourlyActivityChart } from "./admin/HourlyActivityChart";

function countOutcomes(predictions: Prediction[]) {
  const counts: Record<PredictionOutcome, number> = { Co: 0, Khong: 0, FAILED: 0 };
  for (const prediction of predictions) counts[predictionOutcome(prediction)] += 1;
  return counts;
}

function PatientOverview({ user }: { user: User }) {
  const loader = useCallback(() => dashboardService.getOverview(), []);
  const { data, loading, error, reload, setData } = useAsync(loader);
  const [setupOpen, setSetupOpen] = useState(
    () => needsProfileSetup(user) && !setupPostponed(user.id),
  );
  const incomplete = needsProfileSetup(user);

  const replace = (updated: Prediction) =>
    data &&
    setData({
      ...data,
      predictions: data.predictions.map((item) => (item.id === updated.id ? updated : item)),
    });

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description={`Chào ${user.name}, cùng theo dõi sức khỏe phổi hôm nay.`}
        action={
          <>
            {incomplete && (
              <Button variant="secondary" onClick={() => setSetupOpen(true)}>
                <UserRoundPen size={16} />
                Hoàn thiện tiểu sử
              </Button>
            )}
            <Link href="/prediction" className="btn btn-primary">
              <ScanLine size={16} />
              Chẩn đoán mới
            </Link>
          </>
        }
      />

      {loading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error || "Chưa thể tải tổng quan."} retry={reload} />
      ) : (
        <div className="stack overview">
          <div className="overview-main">
            <PatientKpis predictions={data.predictions} now={data.loadedAt} />
            <LatestResultCard prediction={data.predictions[0] ?? null} onChange={replace} />
          </div>
          <div className="overview-row">
            <ResultDistribution counts={countOutcomes(data.predictions)} />
            <RecentPredictions predictions={data.predictions} />
          </div>
          <ResultGuide />
        </div>
      )}
      <ProfileSetupDialog user={user} open={setupOpen} onClose={() => setSetupOpen(false)} />
    </>
  );
}

/**
 * Admin dashboard: system performance and accounts only (no screening results or medical data). Four KPI cards,
 * screenings per day beside the newest accounts, then activity by hour of day.
 */
function AdminOverview() {
  const loader = useCallback(
    () => Promise.all([adminStatsService.get(), userService.recent(4)]),
    [],
  );
  const { data, loading, error, reload } = useAsync(loader);
  return (
    <>
      <PageHeader title="Tổng quan" description="Hiệu năng hệ thống và tài khoản người dùng." />
      {loading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error || "Chưa thể tải tổng quan."} retry={reload} />
      ) : (
        <div className="stack overview admin-overview">
          <AdminKpis stats={data[0]} />
          <div className="overview-row">
            <DailyPredictionsChart daily={data[0].daily} />
            <RecentAccounts users={data[1]} />
          </div>
          <HourlyActivityChart hourly={data[0].hourly} days={data[0].windowDays} />
        </div>
      )}
    </>
  );
}

export function DashboardOverview() {
  const { user } = useAuth();
  if (!user) return <Loading />;
  return user.role === "admin" ? <AdminOverview /> : <PatientOverview key={user.id} user={user} />;
}
