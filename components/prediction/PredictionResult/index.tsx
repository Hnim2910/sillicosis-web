"use client";
import { useCallback, useState } from "react";
import Image from "next/image";
import { CalendarDays, Download, ImageOff, Info, RefreshCw, ZoomIn } from "lucide-react";
import { useAsync } from "@/hooks/useAsync";
import { useImageUrl } from "@/hooks/useImageUrl";
import { predictionOutcome, predictionService } from "@/services/predictionService";
import { reportService } from "@/services/reportService";
import type { Prediction } from "@/types/prediction";
import { CHANCE_LABEL, NO_IMAGE_NOTE, OUTCOME_LABELS, RESULT_DISCLAIMER } from "@/constants/app";
import { VISIT_GROUPS } from "@/constants/clinicalFields";
import type { ClinicalDraft } from "@/utils/clinicalForm";
import { errorMessage, formatDate } from "@/utils/format";
import {
  chanceInTen,
  changeLabel,
  formatChance,
  pointsBetween,
  predictionErrorText,
  previousSuccess,
  recordedFactsLine,
  resultInsight,
  resultWarnings,
} from "@/utils/predictionDisplay";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { Loading } from "@/components/common/Loading";
import { Alert, ErrorState } from "@/components/common/Feedback";
import { Modal } from "@/components/common/Modal";
import { ValueCell } from "@/components/common/FormSection";
import { useToast } from "@/components/common/Toast";
import { ClinicalSheetSection } from "@/components/prediction/ClinicalSummary";
import { XrayViewer } from "@/components/prediction/XrayViewer";

/** Result card: the estimated chance on the left, how to read it on the right, comment and advice below. */
function ResultCard({
  prediction,
  previous,
  onChange,
}: {
  prediction: Prediction;
  /** Previous successful screening of the same person, if any. */
  previous: Prediction | null;
  onChange: (p: Prediction) => void;
}) {
  const toast = useToast();
  const [retrying, setRetrying] = useState(false);
  const outcome = predictionOutcome(prediction);

  async function retry() {
    setRetrying(true);
    try {
      onChange(await predictionService.retry(prediction.id));
      toast({ tone: "success", message: "Đã chạy lại chẩn đoán cho lượt khám này." });
    } catch (reason) {
      toast({ tone: "error", message: `Chưa thể chạy lại chẩn đoán. ${errorMessage(reason)}` });
    } finally {
      setRetrying(false);
    }
  }

  if (outcome === "FAILED")
    return (
      <Card className="result-card result-card--failed">
        <div className="result-failed">
          <span className={`latest-band__label`}>{OUTCOME_LABELS.FAILED}</span>
          <p>{predictionErrorText(prediction)}</p>
          <p className="notice">
            Thông tin lâm sàng và phim của lượt khám đã được lưu. Bạn có thể chạy lại chẩn đoán mà
            không cần nhập lại.
          </p>
          <Button busy={retrying} onClick={retry}>
            <RefreshCw size={16} />
            Chạy lại chẩn đoán
          </Button>
        </div>
      </Card>
    );

  const value = prediction.xacSuat ?? 0;
  const chance = formatChance(value);
  const withImage = !!prediction.coAnh;
  const warnings = resultWarnings(prediction);
  const insight = resultInsight(prediction);
  const facts = recordedFactsLine(prediction);
  const points = previous ? pointsBetween(value, previous.xacSuat ?? 0) : null;

  return (
    <Card className="result-card">
      <div className="result-card__top">
        <section className="result-card__left" aria-labelledby="result-metrics">
          <div className="latest-band latest-band--neutral">
            <div>
              <span className="latest-band__label">Khả năng mắc bụi phổi silic</span>
              <p>
                {withImage
                  ? "Ước tính từ phim X-quang và thông tin lâm sàng của bạn"
                  : "Ước tính chỉ từ thông tin lâm sàng: nên bổ sung phim X-quang"}
              </p>
            </div>
            <strong className="latest-band__chance">{chance}</strong>
          </div>
          {warnings.length > 0 && (
            <div className="result-warning" role="status">
              <strong>Lưu ý về ảnh</strong>
              <ul>
                {warnings.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          )}
          <Alert tone="info">{RESULT_DISCLAIMER}</Alert>
          <h2 id="result-metrics" className="result-card__heading">
            Chi tiết kết quả
          </h2>
          <dl className="metric-list">
            <div className="metric-row">
              <dt>Ngày khám</dt>
              <dd>
                <strong>{formatDate(prediction.examDate)}</strong>
              </dd>
            </div>
            <div className="metric-row">
              <dt>{CHANCE_LABEL}</dt>
              <dd>
                <strong>{chance}</strong>
              </dd>
            </div>
            {previous && points !== null && (
              <div className="metric-row">
                <dt>So với lần trước</dt>
                <dd>
                  <strong>{changeLabel(points)}</strong>
                  <span className="metric-note">
                    (lần trước {formatChance(previous.xacSuat ?? 0)}, ngày{" "}
                    {formatDate(previous.examDate)})
                  </span>
                </dd>
              </div>
            )}
            <div className="metric-row">
              <dt>Dữ liệu đã dùng</dt>
              <dd>
                <strong>
                  {withImage ? "Phim X-quang + lâm sàng" : "Chỉ lâm sàng (chưa có phim)"}
                </strong>
              </dd>
            </div>
            {facts && (
              <div className="metric-row">
                <dt>Yếu tố ghi nhận</dt>
                <dd>
                  <strong>{facts}</strong>
                </dd>
              </div>
            )}
          </dl>
        </section>
        <section className="result-card__right" aria-labelledby="result-meaning">
          <h2 id="result-meaning" className="result-card__heading">
            <Info size={16} />
            Cách hiểu kết quả
          </h2>
          <dl className="meaning-list">
            <div>
              <dt>{CHANCE_LABEL}</dt>
              <dd>
                Ước tính từ dữ liệu khám sàng lọc bụi phổi silic ở 5 tỉnh. Con số {chance} nghĩa là:
                trong 10 người có thông tin giống bạn, {chanceInTen(value)} có kết quả khám dương
                tính.
              </dd>
            </div>
            <div>
              <dt>Không xếp loại “có nguy cơ” hay “nguy cơ thấp”</dt>
              <dd>
                Hệ thống chỉ đưa ra con số ước tính, không tự kết luận. Hãy mang con số này khi trao
                đổi với bác sĩ.
              </dd>
            </div>
          </dl>
        </section>
      </div>
      {insight && (
        <section className="result-card__overview result-insight" aria-labelledby="result-comment">
          <h2 id="result-comment" className="result-card__heading">
            Nhận xét
          </h2>
          <p>{insight.comment}</p>
          <h2 className="result-card__heading">Lời khuyên</h2>
          <ul>
            {insight.advice.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )}
    </Card>
  );
}

/** Patient information of the screening, laid out like the confirmation sheet of "Chẩn đoán mới". */
function PatientSheet({
  prediction,
  image,
}: {
  prediction: Prediction;
  image: ReturnType<typeof useImageUrl>;
}) {
  const [zoom, setZoom] = useState(false);
  const draft: ClinicalDraft = Object.fromEntries(
    Object.entries(prediction.lamSang ?? {}).map(([key, value]) => [key, String(value)]),
  );
  return (
    <Card className="exam-sheet">
      <div className="exam-sheet__header">
        <h2>Thông tin bệnh nhân</h2>
        <span className="exam-sheet__date">
          <CalendarDays size={16} />
          Ngày khám <strong>{formatDate(prediction.examDate)}</strong>
        </span>
      </div>
      <div className="exam-sheet__top">
        <div className="exam-sheet__image">
          <div className="exam-sheet__image-head">
            <span>Phim X-quang ngực</span>
          </div>
          {!prediction.image ? (
            <div className="confirm-no-image">
              <ImageOff size={28} />
              <p>{NO_IMAGE_NOTE}</p>
            </div>
          ) : image.url ? (
            <button type="button" className="confirm-image" onClick={() => setZoom(true)}>
              <Image
                src={image.url}
                alt="Phim X-quang của lượt chẩn đoán"
                width={prediction.image.width}
                height={prediction.image.height}
                unoptimized
              />
              <span className="confirm-image__zoom">
                <ZoomIn size={16} />
                Phóng to
              </span>
            </button>
          ) : (
            <div className="confirm-no-image">
              {image.error ? <p>{image.error}</p> : <Loading />}
            </div>
          )}
        </div>
        <div className="exam-sheet__side">
          <ClinicalSheetSection
            title="Hành chính"
            heading="Thông tin hành chính"
            draft={draft}
            span={4}
            before={
              <ValueCell label="Tên bệnh nhân" value={prediction.user?.fullName || "-"} span={4} />
            }
          />
          <ClinicalSheetSection
            title="Hút thuốc & tiền sử"
            heading="Tiền sử"
            draft={draft}
            span={4}
          />
        </div>
      </div>
      {["Nghề nghiệp & phơi nhiễm", ...VISIT_GROUPS].map((title) => (
        <ClinicalSheetSection key={title} title={title} draft={draft} />
      ))}
      <Modal open={zoom && !!image.url} onClose={() => setZoom(false)} title="Phim X-quang" wide>
        {prediction.image && image.url && (
          <XrayViewer
            src={image.url}
            width={prediction.image.width}
            height={prediction.image.height}
          />
        )}
      </Modal>
    </Card>
  );
}

export function PredictionResult({ id }: { id: string }) {
  const toast = useToast();
  const loader = useCallback(() => predictionService.get(id), [id]);
  const { data: prediction, loading, error, reload, setData } = useAsync(loader);
  const image = useImageUrl(prediction?.image ? prediction.id : null);
  const [exporting, setExporting] = useState(false);
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  // Earlier screenings, only for "So với lần trước"; a failed load just hides that row.
  const historyLoader = useCallback(
    () =>
      (isAdmin ? predictionService.listAll() : predictionService.listMine()).catch(
        () => [] as Prediction[],
      ),
    [isAdmin],
  );
  const { data: history } = useAsync(historyLoader);
  if (loading) return <Loading />;
  if (error || !prediction)
    return <ErrorState message={error || "Không có dữ liệu lượt chẩn đoán."} retry={reload} />;
  const succeeded = prediction.status === "SUCCESS";
  return (
    <>
      <PageHeader
        title="Kết quả chẩn đoán"
        description={`Ngày khám ${formatDate(prediction.examDate)}`}
        action={
          succeeded && (
            <Button
              variant="secondary"
              busy={exporting}
              disabled={!!prediction.image && !image.url}
              onClick={async () => {
                setExporting(true);
                try {
                  await reportService.download(
                    prediction,
                    prediction.image ? image.url : null,
                    history ? previousSuccess(history, prediction) : null,
                  );
                } catch (reason) {
                  toast({
                    tone: "error",
                    message: `Không thể xuất báo cáo PDF. ${errorMessage(reason)}`,
                  });
                } finally {
                  setExporting(false);
                }
              }}
            >
              <Download size={16} />
              Xuất PDF
            </Button>
          )
        }
      />
      <div className="stack result-page">
        <ResultCard
          prediction={prediction}
          previous={history ? previousSuccess(history, prediction) : null}
          onChange={setData}
        />
        <PatientSheet prediction={prediction} image={image} />
      </div>
    </>
  );
}
