"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Lightbulb,
  MessageSquareText,
  RefreshCw,
  ScanLine,
} from "lucide-react";
import type { Prediction } from "@/types/prediction";
import { OUTCOME_LABELS } from "@/constants/app";
import { predictionOutcome, predictionService } from "@/services/predictionService";
import { errorMessage, formatDate } from "@/utils/format";
import {
  formatChance,
  predictionErrorText,
  resultBrief,
  scoreTiles,
} from "@/utils/predictionDisplay";
import type { ScoreTile } from "@/utils/predictionDisplay";
import { Card } from "@/components/common/Card";
import { Button } from "@/components/common/Button";
import { Alert } from "@/components/common/Feedback";

/** One score tile, as in New Way: the value and where it sits against its threshold. */
function Score({ tile }: { tile: ScoreTile }) {
  const above = tile.threshold === null ? null : tile.value >= tile.threshold;
  return (
    <div className="score-tile">
      <span>{tile.label}</span>
      <strong>{formatChance(tile.value)}</strong>
      {above === null ? (
        <small className="score-note">Chỉ dựa trên phim</small>
      ) : (
        <small className={above ? "score-above" : "score-below"}>
          {above ? "Trên" : "Dưới"} ngưỡng {formatChance(tile.threshold!)}
        </small>
      )}
    </div>
  );
}

/** "Kết quả chẩn đoán gần nhất": label and %, the X-ray / clinical / combined scores, comment and two actions. */
export function LatestResultCard({
  prediction,
  onChange,
}: {
  prediction: Prediction | null;
  onChange: (prediction: Prediction) => void;
}) {
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState("");

  if (!prediction)
    return (
      <Card className="latest-card latest-empty">
        <span className="latest-empty__icon">
          <ScanLine size={30} />
        </span>
        <h2>Chưa có lượt chẩn đoán nào</h2>
        <p>Kết quả gần nhất, nhận xét và lời khuyên sẽ hiện ở đây sau lần chẩn đoán đầu tiên.</p>
        <Link href="/prediction" className="btn btn-primary">
          Thực hiện chẩn đoán đầu tiên
          <ArrowRight size={15} />
        </Link>
      </Card>
    );

  const outcome = predictionOutcome(prediction);
  const brief = resultBrief(prediction);
  const tiles = scoreTiles(prediction);

  async function retry() {
    setRetrying(true);
    setError("");
    try {
      onChange(await predictionService.retry(prediction!.id));
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setRetrying(false);
    }
  }

  return (
    <Card className="latest-card">
      <div className="latest-header">
        <div>
          <h2>Kết quả chẩn đoán gần nhất</h2>
          <p>
            <CalendarDays size={14} />
            Ngày khám {formatDate(prediction.examDate)}
          </p>
        </div>
        <Link href={`/prediction/${prediction.id}`} className="text-link">
          Xem chi tiết
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className={`latest-band latest-band--${outcome}`}>
        <div>
          <span className="latest-band__label">{OUTCOME_LABELS[outcome]}</span>
          {outcome === "FAILED" && <p>{predictionErrorText(prediction)}</p>}
        </div>
        {outcome !== "FAILED" && (
          <strong className="latest-band__chance">{formatChance(prediction.xacSuat ?? 0)}</strong>
        )}
        {outcome === "FAILED" && (
          <Button variant="secondary" busy={retrying} onClick={retry}>
            <RefreshCw size={16} />
            Thử lại
          </Button>
        )}
      </div>
      {error && <Alert>{error}</Alert>}

      {tiles.length > 0 && (
        <div
          className={`score-grid${tiles.length + (prediction.coAnh ? 0 : 1) === 2 ? " score-grid--two" : ""}`}
        >
          {/* Clinical only: no X-ray score, the tile says so. */}
          {!prediction.coAnh && (
            <div className="score-tile">
              <span>Điểm ảnh X-quang</span>
              <strong>—</strong>
              <small className="score-note">Chưa có phim</small>
            </div>
          )}
          {tiles.map((tile) => (
            <Score key={tile.key} tile={tile} />
          ))}
        </div>
      )}

      {brief && (
        <div className="latest-insight">
          <section>
            <h3>
              <MessageSquareText size={16} />
              Nhận xét
            </h3>
            <p>{brief.comment}</p>
          </section>
          <section>
            <h3>
              <Lightbulb size={16} />
              Lời khuyên
            </h3>
            <ul>
              {brief.advice.map((line) => (
                <li key={line}>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </Card>
  );
}
