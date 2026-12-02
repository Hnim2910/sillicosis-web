"use client";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Download,
  HeartPulse,
  ImageOff,
  Info,
  Lightbulb,
  MapPinned,
  RefreshCw,
  ZoomIn,
} from "lucide-react";
import { useAsync } from "@/hooks/useAsync";
import { useImageUrl } from "@/hooks/useImageUrl";
import { predictionOutcome, predictionService } from "@/services/predictionService";
import { reportService } from "@/services/reportService";
import type { Prediction } from "@/types/prediction";
import { NO_IMAGE_NOTE, OUTCOME_LABELS } from "@/constants/app";
import { VISIT_GROUPS } from "@/constants/clinicalFields";
import { RESULT_GUIDES } from "@/constants/resultGuide";
import type { ClinicalDraft } from "@/utils/clinicalForm";
import { errorMessage, formatDate } from "@/utils/format";
import {
  formatChance,
  predictionErrorText,
  resultBasis,
  resultWarnings,
  scoreMeanings,
  scoreTiles,
  sideOf,
} from "@/utils/predictionDisplay";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { Loading } from "@/components/common/Loading";
import { ErrorState } from "@/components/common/Feedback";
import { Modal } from "@/components/common/Modal";
import { ValueCell } from "@/components/common/FormSection";
import { useToast } from "@/components/common/Toast";
import { ClinicalSheetSection } from "@/components/prediction/ClinicalSummary";
import { XrayViewer } from "@/components/prediction/XrayViewer";

interface Metric {
  key: string;
  label: string;
  value: string;
  note?: string;
  /** The score is at or above its threshold (orange chip) rather than below it (green chip). */
  above?: boolean;
}

/**
 * Values on the left, all from the model's response, as in New Way: with an X-ray the combined score, the X-ray score
 * and the clinical score; clinical only, the clinical score and "Phim X-quang: Chưa có".
 */
function metricsOf(prediction: Prediction): Metric[] {
  const order = { ghep: 0, anh: 1, lamsang: 2 };
  const metrics: Metric[] = scoreTiles(prediction)
    .sort((a, b) => order[a.key] - order[b.key])
    .map((tile) => ({
      key: tile.key,
      label: tile.label,
      value: formatChance(tile.value),
      ...(tile.threshold !== null && {
        note: `${sideOf(tile.value, tile.threshold)} ngưỡng ${formatChance(tile.threshold)}`,
        above: tile.value >= tile.threshold,
      }),
    }));
  if (!prediction.coAnh) metrics.push({ key: "image", label: "Phim X-quang", value: "Chưa có" });
  return metrics;
}

/** Result card: score, label and values on the left, what they mean on the right, the label overview below. */
function ResultCard({
  prediction,
  onChange,
}: {
  prediction: Prediction;
  onChange: (p: Prediction) => void;
}) {
  const toast = useToast();
  const [retrying, setRetrying] = useState(false);
  const outcome = predictionOutcome(prediction);
  const columns = useRef<HTMLDivElement>(null);
  // The overview columns get the height the one-screen card leaves: the longest version of the texts that fits.
  useLayoutEffect(() => {
    const element = columns.current;
    if (!element) return;
    const fit = () => {
      const count = element.querySelector("article")?.querySelectorAll("p").length ?? 1;
      for (let index = 0; index < count; index++) {
        element.dataset.variant = String(index);
        if (element.scrollHeight <= element.clientHeight + 1) return;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, [outcome, prediction.coAnh]);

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

  const metrics = metricsOf(prediction);
  const guide = RESULT_GUIDES.find((item) => item.outcome === outcome)!;
  // Longest first; the card shows the first that fits (see `fit` above).
  const variants = [
    ...(!prediction.coAnh && guide.overviewNoImage ? [guide.overviewNoImage] : []),
    guide.overviewLong,
    guide.overview,
  ];
  const chance = formatChance(prediction.xacSuat ?? 0);
  const warnings = resultWarnings(prediction);

  return (
    <Card className="result-card">
      <div className="result-card__top">
        <section className="result-card__left" aria-labelledby="result-metrics">
          <div className={`latest-band latest-band--${outcome}`}>
            <div>
              <span className="latest-band__label">{guide.title}</span>
              <p>{resultBasis(prediction)}</p>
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
          <h2 id="result-metrics" className="result-card__heading">
            Chi tiết thông số
          </h2>
          <dl className="metric-list">
            {metrics.map((metric) => (
              <div key={metric.key} className="metric-row">
                <dt>{metric.label}</dt>
                <dd>
                  {metric.note && (
                    <span
                      className={`metric-note ${metric.above ? "metric-note--above" : "metric-note--below"}`}
                    >
                      {metric.note}
                    </span>
                  )}
                  <strong>{metric.value}</strong>
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="result-card__right" aria-labelledby="result-meaning">
          <h2 id="result-meaning" className="result-card__heading">
            <Info size={16} />Ý nghĩa các thông số
          </h2>
          <dl className="meaning-list">
            {(scoreMeanings(prediction) ?? []).map((item) => (
              <div key={item.key}>
                <dt>{item.label}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <section className="result-card__overview" aria-labelledby="result-overview">
        <div className="result-card__overview-head">
          <h2 id="result-overview" className="result-card__heading">
            Sơ lược kết quả và tư vấn
          </h2>
          <Link href={`/dashboard#result-guide-${outcome}`} className="text-link">
            Xem chi tiết
            <ArrowRight size={14} />
          </Link>
        </div>
        <div ref={columns} className="overview-columns">
          <article>
            <h3>
              <HeartPulse size={16} />
              Tình trạng sức khỏe
            </h3>
            {variants.map((text, index) => (
              <p key={index} data-variant={index}>
                {text.health}
              </p>
            ))}
          </article>
          <article>
            <h3>
              <MapPinned size={16} />
              Hoàn cảnh, môi trường thường gặp
            </h3>
            {variants.map((text, index) => (
              <p key={index} data-variant={index}>
                {text.context}
              </p>
            ))}
          </article>
          <article>
            <h3>
              <Lightbulb size={16} />
              Lời khuyên
            </h3>
            {variants.map((text, index) => (
              <p key={index} data-variant={index}>
                {text.advice}
              </p>
            ))}
          </article>
        </div>
      </section>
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
              busy={exporting}
              disabled={!!prediction.image && !image.url}
              onClick={async () => {
                setExporting(true);
                try {
                  await reportService.download(prediction, prediction.image ? image.url : null);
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
        <ResultCard prediction={prediction} onChange={setData} />
        <PatientSheet prediction={prediction} image={image} />
      </div>
    </>
  );
}
