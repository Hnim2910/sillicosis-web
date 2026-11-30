"use client";
import { useState } from "react";
import Link from "next/link";
import { ScanLine } from "lucide-react";
import { predictionOutcome, predictionService } from "@/services/predictionService";
import { filmKey } from "@/utils/predictionDisplay";
import { useAsync } from "@/hooks/useAsync";
import { Card } from "@/components/common/Card";
import { PageHeader } from "@/components/common/PageHeader";
import { Loading } from "@/components/common/Loading";
import { EmptyState, ErrorState } from "@/components/common/Feedback";
import { Pagination } from "@/components/common/Pagination";
import { HistoryFilters } from "./HistoryFilters";
import { HISTORY_COLUMNS, HistoryTable, NoMatchSkeleton } from "./HistoryTable";

const PAGE_SIZE = 10;

/**
 * The signed-in patient's screenings. The page itself never scrolls: only the table body does, between its fixed
 * header and the pagination footer.
 */
export function PredictionHistory() {
  const { data, loading, error, reload } = useAsync(predictionService.listMine);
  const [label, setLabel] = useState("");
  const [film, setFilm] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const dateError = !!from && !!to && from > to;
  const records = (data || []).filter(
    (prediction) =>
      (!label || predictionOutcome(prediction) === label) &&
      (!film || filmKey(prediction) === film) &&
      (!from || prediction.examDate >= from) &&
      (!to || prediction.examDate <= to),
  );
  const pages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const resetPage =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
    };
  const shown = dateError
    ? []
    : records.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="table-page">
      <PageHeader
        title="Lịch sử chẩn đoán"
        action={
          <Link href="/prediction" className="btn btn-primary">
            <ScanLine size={16} />
            Chẩn đoán mới
          </Link>
        }
      />
      <HistoryFilters
        label={label}
        film={film}
        from={from}
        to={to}
        onLabel={resetPage(setLabel)}
        onFilm={resetPage(setFilm)}
        onFrom={resetPage(setFrom)}
        onTo={resetPage(setTo)}
        onClear={() => {
          setLabel("");
          setFilm("");
          setFrom("");
          setTo("");
          setPage(1);
        }}
        dateError={dateError}
      />
      <Card className="table-card">
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} retry={reload} />
        ) : !shown.length ? (
          data?.length ? (
            <div className="table-card__body">
              <NoMatchSkeleton columns={HISTORY_COLUMNS} />
            </div>
          ) : (
            <EmptyState
              title="Chưa có lượt chẩn đoán nào"
              description="Các lượt chẩn đoán của bạn sẽ hiện ở đây."
            />
          )
        ) : (
          <div className="table-card__body">
            <HistoryTable records={shown} offset={(currentPage - 1) * PAGE_SIZE} />
          </div>
        )}
        <Pagination
          page={currentPage}
          pages={pages}
          total={dateError ? 0 : records.length}
          onPage={setPage}
        />
      </Card>
    </div>
  );
}
