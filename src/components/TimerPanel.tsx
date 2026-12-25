import {useCallback, useEffect, useRef, useState} from "react";
import {type AlarmSoundType, soundManager} from "../utils/sound";

interface TimerPanelProps {
  visible: boolean;
  alarmSound: AlarmSoundType;
  onRunningChange: (running: boolean) => void;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function formatHMS(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

const TIMER_BTN_CLASS = [
  "inline-flex items-center justify-center h-11 w-[20em] max-w-full px-5 rounded",
  "font-inherit text-[16px] font-medium leading-none whitespace-nowrap select-none cursor-pointer",
  "text-black dark:text-[#f3f4f6] bg-white dark:bg-[#161920]",
  "border border-black dark:border-[#f3f4f6]",
  "hover:bg-black hover:text-white dark:hover:bg-[#f3f4f6] dark:hover:text-[#0d0f12]",
  "active:scale-[0.98]",
  "transition-[background-color,color,border-color,transform] duration-150",
].join(" ");

export function TimerPanel({visible, alarmSound, onRunningChange}: TimerPanelProps) {
  const [hoursInput, setHoursInput] = useState("00");
  const [minutesInput, setMinutesInput] = useState("00");
  const [secondsInput, setSecondsInput] = useState("00");

  const [remainMs, setRemainMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isSettingMode, setIsSettingMode] = useState(true);

  const remainMsRef = useRef(0);
  const alarmSoundRef = useRef(alarmSound);
  alarmSoundRef.current = alarmSound;

  useEffect(() => {
    onRunningChange(isRunning);
  }, [isRunning, onRunningChange]);

  const stopIntervalOnly = () => {
    setIsRunning(false);
  };

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    soundManager.stopAlarmLoop();
    remainMsRef.current = 0;
    setRemainMs(0);
    setIsSettingMode(true);
  }, []);

  useEffect(() => {
    if (!visible) {
      resetTimer();
    }
    return () => {
      soundManager.stopAlarmLoop();
    };
  }, [visible, resetTimer]);

  useEffect(() => {
    if (!isRunning) return;

    let lastTick = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const next = remainMsRef.current - (now - lastTick);
      lastTick = now;

      if (next <= 0) {
        remainMsRef.current = 0;
        setRemainMs(0);
        setIsRunning(false);
        soundManager.startAlarmLoop(alarmSoundRef.current);
        return;
      }

      remainMsRef.current = next;
      setRemainMs(next);
    }, 200);

    return () => window.clearInterval(id);
  }, [isRunning]);

  const readInputsMs = (): number => {
    const h = Math.max(0, parseInt(hoursInput || "0", 10) || 0);
    const m = Math.max(0, parseInt(minutesInput || "0", 10) || 0);
    const s = Math.max(0, parseInt(secondsInput || "0", 10) || 0);
    return (h * 3600 + m * 60 + s) * 1000;
  };

  const stepUnit = (unit: "h" | "m" | "s", delta: 1 | -1) => {
    let h = Math.max(0, parseInt(hoursInput || "0", 10) || 0);
    let m = Math.max(0, parseInt(minutesInput || "0", 10) || 0);
    let s = Math.max(0, parseInt(secondsInput || "0", 10) || 0);

    if (unit === "h") {
      h = (h + delta + 25) % 25;
      setHoursInput(pad2(h));
    } else if (unit === "m") {
      m = (m + delta + 60) % 60;
      setMinutesInput(pad2(m));
    } else {
      s = (s + delta + 60) % 60;
      setSecondsInput(pad2(s));
    }
  };

  const handleStartOrPause = () => {
    soundManager.stopAlarmLoop();

    if (isRunning) {
      stopIntervalOnly();
      return;
    }

    let targetMs = remainMsRef.current;
    if (targetMs <= 0) {
      targetMs = readInputsMs();
    }
    if (targetMs <= 0) return;

    remainMsRef.current = targetMs;
    setRemainMs(targetMs);
    setIsSettingMode(false);
    setIsRunning(true);
  };

  if (!visible) return null;

  const arrowClass =
    "font-inherit text-[min(4vw,5vh)] leading-none tracking-normal text-black dark:text-[#f3f4f6] opacity-30 hover:opacity-100 focus-visible:opacity-100 active:opacity-100 bg-transparent border-0 py-[1vh] px-[2vw] cursor-pointer touch-manipulation select-none";

  const inputClass =
    "font-inherit tracking-[0.02em] text-inherit bg-transparent border-0 border-b-2 border-transparent focus:border-black dark:focus:border-[#f3f4f6] p-0 m-0 w-[2.1ch] text-center outline-none rounded-none";

  return (
    <div className="flex flex-col items-center gap-[4vh]">
      {isSettingMode ? (
        <div className="flex items-center text-[min(18vw,28vh)] leading-none tabular-nums tracking-[0.02em]">
          <div className="flex flex-col items-center">
            <button type="button" className={arrowClass} aria-label="增加小時" onClick={() => stepUnit("h", 1)}>
              ▲
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="小時"
              className={inputClass}
              value={hoursInput}
              onChange={(e) => setHoursInput(e.target.value)}
              onBlur={() => setHoursInput(pad2(Math.max(0, Math.min(24, parseInt(hoursInput || "0", 10) || 0))))}
            />
            <button type="button" className={arrowClass} aria-label="減少小時" onClick={() => stepUnit("h", -1)}>
              ▼
            </button>
          </div>

          <span className="select-none">:</span>

          <div className="flex flex-col items-center">
            <button type="button" className={arrowClass} aria-label="增加分鐘" onClick={() => stepUnit("m", 1)}>
              ▲
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="分鐘"
              className={inputClass}
              value={minutesInput}
              onChange={(e) => setMinutesInput(e.target.value)}
              onBlur={() => setMinutesInput(pad2(Math.max(0, Math.min(59, parseInt(minutesInput || "0", 10) || 0))))}
            />
            <button type="button" className={arrowClass} aria-label="減少分鐘" onClick={() => stepUnit("m", -1)}>
              ▼
            </button>
          </div>

          <span className="select-none">:</span>

          <div className="flex flex-col items-center">
            <button type="button" className={arrowClass} aria-label="增加秒數" onClick={() => stepUnit("s", 1)}>
              ▲
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="秒數"
              className={inputClass}
              value={secondsInput}
              onChange={(e) => setSecondsInput(e.target.value)}
              onBlur={() => setSecondsInput(pad2(Math.max(0, Math.min(59, parseInt(secondsInput || "0", 10) || 0))))}
            />
            <button type="button" className={arrowClass} aria-label="減少秒數" onClick={() => stepUnit("s", -1)}>
              ▼
            </button>
          </div>
        </div>
      ) : (
        <div className="text-[min(18vw,28vh)] leading-none tabular-nums tracking-[0.02em]">
          {formatHMS(remainMs)}
        </div>
      )}

      <div className="flex gap-3.5 max-w-full">
        <button type="button" className={TIMER_BTN_CLASS} onClick={handleStartOrPause}>
          {isRunning ? "暫停" : "開始"}
        </button>
        <button type="button" className={TIMER_BTN_CLASS} onClick={resetTimer}>
          重設
        </button>
      </div>
    </div>
  );
}