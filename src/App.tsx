import { useEffect, useRef, useState } from "react";
import { CHIME_ITEMS, isChimeActiveOnDay, type ChimeItem } from "./config/schedule";
import { type AlarmSoundType, soundManager } from "./utils/sound";
import { ClockStage } from "./components/ClockStage";
import { TimerPanel } from "./components/TimerPanel";
import { SettingsDrawer } from "./components/SettingsDrawer";

export function App() {
  const [now, setNow] = useState<Date>(() => new Date());
  const [timerVisible, setTimerVisible] = useState(false);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [keepChimeWhenTimer, setKeepChimeWhenTimer] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [chimes, setChimes] = useState<ChimeItem[]>(() =>
    CHIME_ITEMS.map((item) => ({
      ...item,
      days: item.days ? [...item.days] : undefined,
      schedules: [...item.schedules],
    }))
  );
  const [alarmSound, setAlarmSound] = useState<AlarmSoundType>("digital");
  const [volume, setVolume] = useState(0.7);

  const triggeredChimeKeysRef = useRef<Set<string>>(new Set());
  const chimesRef = useRef(chimes);
  chimesRef.current = chimes;

  useEffect(() => {
    soundManager.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, [darkMode]);

  useEffect(() => {
    let timerId: number | null = null;
    let cancelled = false;

    const runTick = () => {
      if (cancelled) return;

      const current = new Date();
      setNow(current);

      const canChime = !(timerVisible && isTimerRunning && !keepChimeWhenTimer);
      if (canChime) {
        const curDay = current.getDay();
        const curMin = current.getHours() * 60 + current.getMinutes();
        const dateKey = `${current.getFullYear()}-${current.getMonth() + 1}-${current.getDate()}`;

        // 清理非今天的紀錄，避免 Set 一直累積
        for (const k of triggeredChimeKeysRef.current) {
          if (!k.startsWith(`${dateKey}|`)) {
            triggeredChimeKeysRef.current.delete(k);
          }
        }

        const matched = chimesRef.current.find((item) => {
          if (!item.enabled || !isChimeActiveOnDay(item, curDay)) return false;
          return item.schedules.some((s) => {
            const targetMin = s.hour * 60 + s.minute;
            const chimeKey = `${dateKey}|${item.id}|${s.hour}:${s.minute}`;
            if (curMin >= targetMin && !triggeredChimeKeysRef.current.has(chimeKey)) {
              triggeredChimeKeysRef.current.add(chimeKey);
              return true;
            }
            return false;
          });
        });

        if (matched) {
          soundManager.play(matched.sound);
        }
      }

      const delay = Math.max(50, 1000 - (Date.now() % 1000) + 15);
      timerId = window.setTimeout(runTick, delay);
    };

    runTick();

    return () => {
      cancelled = true;
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [timerVisible, isTimerRunning, keepChimeWhenTimer]);

  const handleToggleChime = (id: string, enabled: boolean) => {
    setChimes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled } : item))
    );
  };

  return (
    <div className="h-full w-full flex items-center justify-center bg-white text-black dark:bg-[#0d0f12] dark:text-[#f3f4f6] transition-colors">
      <ClockStage now={now} timerVisible={timerVisible}>
        <TimerPanel
          visible={timerVisible}
          alarmSound={alarmSound}
          onRunningChange={setIsTimerRunning}
        />
      </ClockStage>

      <SettingsDrawer
        timerVisible={timerVisible}
        onToggleTimerVisible={setTimerVisible}
        keepChimeWhenTimer={keepChimeWhenTimer}
        onToggleKeepChime={setKeepChimeWhenTimer}
        darkMode={darkMode}
        onToggleDarkMode={setDarkMode}
        chimes={chimes}
        onToggleChime={handleToggleChime}
        alarmSound={alarmSound}
        onChangeAlarmSound={setAlarmSound}
        volume={volume}
        onChangeVolume={setVolume}
      />
    </div>
  );
}

export default App;