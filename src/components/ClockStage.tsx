import type { ReactNode } from "react";
import { getCurrentPeriodLabel, getDaysUntilDate } from "../config/schedule";

interface ClockStageProps {
  now: Date;
  timerVisible: boolean;
  children?: ReactNode;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function formatGsatCountdown(days: number): string {
  if (days > 0) return `距離學測還有 ${days} 天`;
  if (days === 0) return "今天學測";
  return "學測已結束";
}

export function ClockStage({ now, timerVisible, children }: ClockStageProps) {
  const timeStr = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
  const periodLabel = getCurrentPeriodLabel(now);
  const dateStr = now.toLocaleDateString("zh-Hant-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
  const combinedNowText = periodLabel ? `${timeStr} · ${periodLabel}` : timeStr;
  const gsatDays = getDaysUntilDate(now);
  const gsatText = formatGsatCountdown(gsatDays);

  return (
    <main className="relative w-full flex flex-col items-center justify-center text-center select-none">
      {timerVisible ? (
        <>
          <div className="whitespace-nowrap text-[min(4.5vw,6vh)] leading-[1.2] opacity-75 tabular-nums mb-[2vh]">
            {combinedNowText}
          </div>
          {children}
        </>
      ) : (
        <div className="relative inline-flex items-center justify-center">
          {/* 上方兩行往上浮動，不影響下方主時間的垂直置中 */}
          <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 flex flex-col items-center mb-[1.2vh]">
            {periodLabel && (
              <div
                className="whitespace-nowrap text-[min(4.2vw,6vh)] leading-[1.2] tracking-[0.04em] opacity-85 mb-[0.8vh]"
                aria-live="polite"
              >
                {periodLabel}
              </div>
            )}
            <div className="whitespace-pre text-[min(5vw,7vh)] leading-[1.2] tabular-nums">
              {dateStr}
            </div>
          </div>

          {/* 基準：主要時間精準落在上下正中央 */}
          <div className="text-[min(18vw,28vh)] leading-none tabular-nums tracking-[0.02em]">
            {timeStr}
          </div>

          {/* 下方學測倒數往下浮動，同樣不影響主時間置中 */}
          <div className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 whitespace-nowrap text-[min(3.6vw,4.8vh)] leading-[1.2] tracking-[0.04em] opacity-80 mt-[1.4vh] tabular-nums">
            {gsatText}
          </div>
        </div>
      )}
    </main>
  );
}