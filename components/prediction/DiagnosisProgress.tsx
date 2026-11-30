"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";

/**
 * The screening is one request (upload, image check, model, saving) with no progress reported by the backend, so the
 * steps below are paced by their usual duration. The last step never reaches 100% by itself: it slows down towards
 * 95% until the answer arrives; then the remaining steps finish quickly and `onFinished` is called.
 */
type Step = { label: string; ms: number };

const SEND: Step = { label: "Kiểm tra và gửi dữ liệu", ms: 1200 };
const IMAGE_STEPS: Step[] = [
  { label: "Kiểm tra chất lượng ảnh X-quang", ms: 2500 },
  { label: "Phân tích ảnh X-quang", ms: 6000 },
];
const CLINICAL: Step = { label: "Phân tích thông tin lâm sàng", ms: 2500 };
/** Last step: waits for the answer (time constant of the slow approach to 95%). */
const RESULT: Step = { label: "Tổng hợp kết quả chẩn đoán", ms: 4000 };

/** Time each unfinished step takes once the answer is in. */
const FAST_MS = 220;
/** Pause on the last step at 100% before the result page opens. */
const HOLD_MS = 160;

export function diagnosisSteps(withImage: boolean) {
  return [SEND, ...(withImage ? IMAGE_STEPS : []), CLINICAL, RESULT];
}

type Position = { index: number; percent: number };

/** Where the steps are `elapsed` ms after the start, while the answer is still awaited. */
function positionAt(steps: Step[], elapsed: number): Position {
  let start = 0;
  for (let index = 0; index < steps.length - 1; index++) {
    const { ms } = steps[index];
    if (elapsed < start + ms) return { index, percent: ((elapsed - start) / ms) * 100 };
    start += ms;
  }
  const last = steps[steps.length - 1];
  return {
    index: steps.length - 1,
    percent: 95 * (1 - Math.exp(-(elapsed - start) / last.ms)),
  };
}

/**
 * One line: the current step and its percentage. When a step ends, its line slides down and fades out while the
 * next one comes in from above. `done`: the answer arrived; `onFinished` runs once every step shows 100%.
 */
export function DiagnosisProgress({
  withImage,
  done,
  onFinished,
}: {
  withImage: boolean;
  done: boolean;
  onFinished: () => void;
}) {
  const [steps] = useState(() => diagnosisSteps(withImage));
  const [position, setPosition] = useState<Position>({ index: 0, percent: 0 });
  /** The same, readable from the animation loops. */
  const live = useRef<Position>({ index: 0, percent: 0 });
  /** The step that just ended, shown while it leaves. */
  const [leavingIndex, setLeavingIndex] = useState<number | null>(null);
  const finished = useRef(onFinished);
  useEffect(() => {
    finished.current = onFinished;
  }, [onFinished]);

  // Waiting for the answer: steps paced by time.
  useEffect(() => {
    if (done) return;
    const move = (next: Position) => {
      live.current = next;
      setPosition(next);
    };
    const started = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      move(positionAt(steps, now - started));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [done, steps]);

  // Answer in: finish the current step and the remaining ones quickly, then open the result.
  useEffect(() => {
    if (!done) return;
    const move = (next: Position) => {
      live.current = next;
      setPosition(next);
    };
    let frame = 0;
    let last = performance.now();
    let hold: number | undefined;
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(frame);
      finished.current();
    };
    // A hidden tab pauses animation frames: do not keep the result waiting for them.
    const fallback = window.setTimeout(end, steps.length * FAST_MS + 1500);
    frame = requestAnimationFrame(function tick(now) {
      const current = live.current;
      const percent = Math.min(100, current.percent + ((now - last) / FAST_MS) * 100);
      last = now;
      if (percent < 100) move({ index: current.index, percent });
      else if (current.index < steps.length - 1) move({ index: current.index + 1, percent: 0 });
      else {
        move({ index: current.index, percent: 100 });
        hold = window.setTimeout(end, HOLD_MS);
        return;
      }
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(fallback);
      window.clearTimeout(hold);
    };
  }, [done, steps]);

  // A new step: the previous line leaves.
  const shownIndex = useRef(0);
  useEffect(() => {
    if (position.index === shownIndex.current) return;
    const previous = shownIndex.current;
    shownIndex.current = position.index;
    const frame = requestAnimationFrame(() => setLeavingIndex(previous));
    return () => cancelAnimationFrame(frame);
  }, [position.index]);

  const total = steps.length;
  return (
    <div className="diagnosis-progress" role="status" aria-live="polite">
      {leavingIndex !== null && leavingIndex !== position.index && (
        <span
          key={`leave-${leavingIndex}`}
          className="diagnosis-progress__line is-leaving"
          aria-hidden="true"
          onAnimationEnd={() => setLeavingIndex(null)}
        >
          <LoaderCircle size={15} className="diagnosis-progress__icon" />
          <span className="diagnosis-progress__step">
            {leavingIndex + 1}/{total}
          </span>
          <span className="diagnosis-progress__label">{steps[leavingIndex].label}</span>
          <b className="diagnosis-progress__percent">100%</b>
        </span>
      )}
      <span key={position.index} className="diagnosis-progress__line">
        <LoaderCircle size={15} className="diagnosis-progress__icon" aria-hidden="true" />
        <span className="diagnosis-progress__step">
          {position.index + 1}/{total}
        </span>
        <span className="diagnosis-progress__label">{steps[position.index].label}…</span>
        <b className="diagnosis-progress__percent">{Math.floor(position.percent)}%</b>
      </span>
    </div>
  );
}
