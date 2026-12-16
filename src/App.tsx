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

  const lastChimeKeyRef = useRef("");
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
    const tick = () => {
      const current = new Date();
      setNow(current);

      if (timerVisible && isTimerRunning && !keepChimeWhenTimer) return;
      if (current.getSeconds() !== 0) return;

      const curDay = current.getDay();
      const curHour = current.getHours();
      const curMinute = current.getMinutes();
      const key = `${current.getFullYear()}-${current.getMonth()}-${current.getDate()}-${curHour}-${curMinute}`;
      if (key === lastChimeKeyRef.current) return;

      const matched = chimesRef.current.find(
        (item) =>
          item.enabled &&
          isChimeActiveOnDay(item, curDay) &&
          item.schedules.some((s) => s.hour === curHour && s.minute === curMinute)
      );

      if (matched) {
        lastChimeKeyRef.current = key;
        soundManager.play(matched.sound);
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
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