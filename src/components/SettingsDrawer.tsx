import {useEffect, useRef, useState} from "react";
import type {ChimeItem} from "../config/schedule";
import {type AlarmSoundType, soundManager} from "../utils/sound";

interface SettingsDrawerProps {
  timerVisible: boolean;
  onToggleTimerVisible: (checked: boolean) => void;
  keepChimeWhenTimer: boolean;
  onToggleKeepChime: (checked: boolean) => void;
  darkMode: boolean;
  onToggleDarkMode: (checked: boolean) => void;
  chimes: ChimeItem[];
  onToggleChime: (id: string, enabled: boolean) => void;
  alarmSound: AlarmSoundType;
  onChangeAlarmSound: (sound: AlarmSoundType) => void;
  volume: number;
  onChangeVolume: (vol: number) => void;
}

export function SettingsDrawer({
                                 timerVisible,
                                 onToggleTimerVisible,
                                 keepChimeWhenTimer,
                                 onToggleKeepChime,
                                 darkMode,
                                 onToggleDarkMode,
                                 chimes,
                                 onToggleChime,
                                 alarmSound,
                                 onChangeAlarmSound,
                                 volume,
                                 onChangeVolume,
                               }: SettingsDrawerProps) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [chimesOpen, setChimesOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!panelOpen) return;

    const handleOutsideClick = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && containerRef.current && !containerRef.current.contains(target)) {
        setPanelOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [panelOpen]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;

    if (!isFullscreen) {
      root.classList.remove("cursor-none");
      return;
    }

    let hideTimerId: number | null = null;

    const scheduleHideCursor = () => {
      if (hideTimerId !== null) {
        window.clearTimeout(hideTimerId);
      }
      hideTimerId = window.setTimeout(() => {
        root.classList.add("cursor-none");
      }, 3000);
    };

    const handleMouseMove = () => {
      root.classList.remove("cursor-none");
      scheduleHideCursor();
    };

    scheduleHideCursor();
    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      if (hideTimerId !== null) {
        window.clearTimeout(hideTimerId);
      }
      window.removeEventListener("mousemove", handleMouseMove);
      root.classList.remove("cursor-none");
    };
  }, [isFullscreen]);

  const handleToggleFullscreen = async (checked: boolean) => {
    try {
      if (checked) {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        }
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.warn("切換全螢幕失敗：", err);
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  };

  const switchClass =
    "appearance-none w-[30px] h-[17px] rounded-[9px] border border-black dark:border-[#f3f4f6] bg-white dark:bg-[#161920] checked:bg-black dark:checked:bg-[#f3f4f6] relative cursor-pointer m-0 flex-none transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:w-[11px] after:h-[11px] after:rounded-full after:bg-black dark:after:bg-[#f3f4f6] after:transition-transform after:duration-150 checked:after:translate-x-[13px] checked:after:bg-white dark:checked:after:bg-[#0d0f12]";

  const smallBtnClass =
    "font-inherit text-[13px] whitespace-nowrap shrink-0 text-black dark:text-[#f3f4f6] bg-white dark:bg-[#161920] border border-black dark:border-[#f3f4f6] rounded px-2 py-0.75 cursor-pointer hover:bg-black hover:text-white dark:hover:bg-[#f3f4f6] dark:hover:text-[#0d0f12] active:scale-[0.98] transition-[background-color,color,border-color,transform] duration-150";

  return (
    <div
      ref={containerRef}
      className="fixed right-3 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] flex flex-col items-end gap-2 z-20"
    >
      <div
        className={`${
          panelOpen ? "flex" : "hidden"
        } flex-col gap-2.5 w-72 max-h-[calc(100vh-90px)] overflow-auto box-border p-3 bg-white dark:bg-[#161920] border border-[#ddd] dark:border-[#2a2f3a] rounded-lg text-[13px]`}
      >
        <div className="flex items-center justify-between gap-2.5">
          <span className="whitespace-nowrap shrink-0">音量</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            aria-label="音量"
            className="flex-1 min-w-0 accent-black dark:accent-[#f3f4f6] cursor-pointer"
            onChange={(e) => onChangeVolume(Number(e.target.value))}
          />
        </div>

        <div className="flex items-center justify-between gap-2.5">
          <span className="whitespace-nowrap shrink-0">鐘聲測試</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" className={smallBtnClass} onClick={() => soundManager.play("bell")}>
              播放
            </button>
            <button type="button" className={smallBtnClass} onClick={() => soundManager.stopAlarmLoop()}>
              停止
            </button>
          </div>
        </div>

        <hr className="w-full border-0 border-t border-[#ddd] dark:border-[#2a2f3a] m-0"/>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-expanded={chimesOpen}
            className="flex items-center justify-between w-full bg-transparent border-0 p-0 text-inherit font-inherit cursor-pointer select-none"
            onClick={() => setChimesOpen((prev) => !prev)}
          >
            <span>鐘聲排程</span>
            <span className="text-[11px] opacity-70">{chimesOpen ? "▲" : "▼"}</span>
          </button>

          {chimesOpen && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-0.5">
              {chimes.map((item) => (
                <label
                  key={item.id}
                  className="flex items-center justify-between gap-1.5 cursor-pointer"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    className={switchClass}
                    checked={item.enabled}
                    onChange={(e) => onToggleChime(item.id, e.target.checked)}
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        <hr className="w-full border-0 border-t border-[#ddd] dark:border-[#2a2f3a] m-0"/>

        <label className="flex items-center justify-between gap-2.5 cursor-pointer">
          <span>計時時仍響鐘</span>
          <input
            type="checkbox"
            className={switchClass}
            checked={keepChimeWhenTimer}
            onChange={(e) => onToggleKeepChime(e.target.checked)}
          />
        </label>

        <div className="flex items-center justify-between gap-2">
          <span className="whitespace-nowrap shrink-0">計時鈴聲</span>
          <div className="flex items-center gap-1 shrink-0">
            <select
              value={alarmSound}
              aria-label="計時鈴聲"
              className="font-inherit text-black dark:text-[#f3f4f6] bg-white dark:bg-[#161920] border border-black dark:border-[#f3f4f6] rounded px-1 py-0.5 w-20"
              onChange={(e) => {
                const val = e.target.value as AlarmSoundType;
                if (val === "custom") {
                  fileInputRef.current?.click();
                } else {
                  onChangeAlarmSound(val);
                }
              }}
            >
              <option value="digital">電子鬧鐘</option>
              <option value="beep">嗶嗶聲</option>
              <option value="soft">柔和鈴聲</option>
              <option value="bell">上課鐘聲</option>
              <option value="bell2">段考鐘聲</option>
              <option value="preparation">預備鐘聲</option>
              <option value="custom">自訂音檔</option>
            </select>
            <button
              type="button"
              className={smallBtnClass}
              onClick={() => soundManager.play(alarmSound)}
            >
              試聽
            </button>
            <button
              type="button"
              className={smallBtnClass}
              onClick={() => soundManager.stopAlarmLoop()}
            >
              停止
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              soundManager.setCustomFile(file);
              onChangeAlarmSound("custom");
            }}
          />
        </div>

        <hr className="w-full border-0 border-t border-[#ddd] dark:border-[#2a2f3a] m-0"/>

        <label className="flex items-center justify-between gap-2.5 cursor-pointer">
          <span>黑暗模式</span>
          <input
            type="checkbox"
            className={switchClass}
            checked={darkMode}
            onChange={(e) => onToggleDarkMode(e.target.checked)}
          />
        </label>

        <label className="flex items-center justify-between gap-2.5 cursor-pointer">
          <span>全螢幕</span>
          <input
            type="checkbox"
            className={switchClass}
            checked={isFullscreen}
            onChange={(e) => void handleToggleFullscreen(e.target.checked)}
          />
        </label>
      </div>

      <div
        className={`flex items-center gap-1.5 text-[12px] transition-opacity ${
          timerVisible || panelOpen ? "opacity-100" : "opacity-30 hover:opacity-100"
        }`}
      >
        <label className="flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            className={switchClass}
            checked={timerVisible}
            onChange={(e) => onToggleTimerVisible(e.target.checked)}
          />
          <span>計時器</span>
        </label>

        <button
          type="button"
          aria-label="設定"
          aria-expanded={panelOpen}
          className="bg-transparent border-0 p-1.5 cursor-pointer text-black dark:text-[#f3f4f6] leading-none"
          onClick={() => setPanelOpen((prev) => !prev)}
        >
          <svg
            className="w-5.5 h-5.5 block"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="3"/>
            <path
              d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
      </div>
    </div>
  );
}