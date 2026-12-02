"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { predictionService } from "@/services/predictionService";
import { diagnosisSteps, stepIndex, stepPercent } from "@/utils/diagnosisSteps";

/**
 * The step shown is the one the server reports (polled every POLL_MS while the screening request runs); inside a step
 * the percentage moves smoothly and slows down towards 95%, so a step never shows ahead of the server. When the answer
 * arrives the remaining steps finish quickly and `onFinished` is called.
 */
const POLL_MS = 500;
/** Time each unfinished step takes once the answer is in. */
const FAST_MS = 220;
/** Pause on the last step at 100% before the result page opens. */
const HOLD_MS = 160;

type Position = { index: number; percent: number };

/**
 * One line: the current step and its percentage. When a step ends, its line slides down and fades out while the
 * next one comes in from above. `done`: the answer arrived; `onFinished` runs once every step shows 100%.
 */
export function DiagnosisProgress({
  requestId,
  withImage,
  done,
  onFinished,
}: {
  /** Sent as X-Request-Id with the screening request; the server reports its steps under it. */
  requestId: string;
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

  // Real step of the screening, as the server reports it (never used for the result, only for display).
  const stage = useRef<string | null>(null);
  useEffect(() => {
    if (done) return;
    let stopped = false;
    let asking = false;
    const poll = async () => {
      if (asking) return;
      asking = true;
      try {
        const reported = await predictionService.progress(requestId);
        if (!stopped && reported) stage.current = reported;
      } catch {
        // Progress is only for display: a failed poll keeps the last known step.
      } finally {
        asking = false;
      }
    };
    void poll();
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [done, requestId]);

  // Waiting for the answer: the step follows the server, the percentage moves smoothly within it.
  useEffect(() => {
    if (done) return;
    const move = (next: Position) => {
      live.current = next;
      setPosition(next);
    };
    let index = live.current.index;
    let stepStart = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const reported = stepIndex(steps, stage.current);
      if (reported !== null && reported > index) {
        index = reported;
        stepStart = now;
      }
      move({ index, percent: stepPercent(steps[index], now - stepStart) });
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
