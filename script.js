const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const SOUNDS = {
  bell: "audio/bell.mp3",
  bell2: "audio/bell2.mp3",
  preparation: "audio/preparation.mp3",
};

// 各個鐘聲項目：指定特定小時與分鐘（hour: 0~23, minute: 0~59），以及要播放的鐘聲（sound: "bell" | "bell2" | "preparation"）
const CHIME_ITEMS = [
  {id: "1315", label: "13:15", schedules: [{hour: 13, minute: 15}], sound: "bell", enabled: true},
  {id: "1455", label: "14:55", schedules: [{hour: 14, minute: 55}], sound: "bell", enabled: true},
  {id: "1513", label: "15:13", schedules: [{hour: 15, minute: 13}], sound: "preparation", enabled: true},
  {id: "1515", label: "15:15", schedules: [{hour: 15, minute: 15}], sound: "bell", enabled: true},
  {id: "1705", label: "17:05", schedules: [{hour: 17, minute: 5}], sound: "bell", enabled: false}
];

// 上課／下課時間區間設定（24 小時制 "HH:MM"，區間為 [start, end) ）
const PERIOD_RANGES = [
  {start: "12:35", end: "13:15", label: "午休"},
  {start: "13:15", end: "14:55", label: "自習"},
  {start: "14:55", end: "15:15", label: "下課"},
  {start: "15:15", end: "17:05", label: "自習"},
  {start: "17:05", end: "18:15", label: "晚休"},
  {start: "18:15", end: "20:00", label: "晚自習"}
];

// 不在任何區間內時顯示的文字（若不想顯示可設為 ""）
const DEFAULT_STATUS_LABEL = "其他時段";

const bellEl = $("#bell");
const soundPlayer = new Audio();
let audioCtx = null;
let customUrl = "";
let timerId = null;
let alarmLoopId = null;
let activeAlarmSound = null;
let remainMs = 0;
let isRunning = false;
let lastChimeKey = "";

const pad2 = (n) => String(n).padStart(2, "0");

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function toMinutesOfDay(hhmm) {
  const [h, m] = hhmm.split(":").map((v) => parseInt(v, 10) || 0);
  return h * 60 + m;
}

function getCurrentPeriodLabel(now) {
  const curMin = now.getHours() * 60 + now.getMinutes();
  for (const range of PERIOD_RANGES) {
    const startMin = toMinutesOfDay(range.start);
    const endMin = toMinutesOfDay(range.end);
    if (startMin <= endMin) {
      if (curMin >= startMin && curMin < endMin) return range.label;
    } else {
      // 支援跨午夜區間，例如 23:00 ~ 01:00
      if (curMin >= startMin || curMin < endMin) return range.label;
    }
  }
  return DEFAULT_STATUS_LABEL;
}

function getVolume() {
  return Number($("#vol")?.value ?? 0.7);
}

function playSynthSound(type, vol) {
  if (vol <= 0) return;
  const ctx = getAudioContext();
  const now = ctx.currentTime;

  // 提高基礎增益，避免合成音偏小
  const master = ctx.createGain();
  master.gain.setValueAtTime(Math.min(1, vol * 0.9), now);
  master.connect(ctx.destination);

  if (type === "beep") {
    // 嗶嗶聲：雙短音
    [0, 0.22].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now + offset);
      gain.gain.setValueAtTime(1, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.16);
    });
    return;
  }

  if (type === "digital") {
    // 電子鬧鐘：三連急促方波
    [0, 0.14, 0.28].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(1046.5, now + offset);
      gain.gain.setValueAtTime(0.85, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.1);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.11);
    });
    return;
  }

  // soft：柔和鈴聲（三角波漸弱，拉高增益）
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(523.25, now);
  gain.gain.setValueAtTime(1, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
  osc.connect(gain);
  gain.connect(master);
  osc.start(now);
  osc.stop(now + 0.95);
}

function playSound(name) {
  const vol = getVolume();

  if (name === "custom" && customUrl) {
    soundPlayer.src = customUrl;
    soundPlayer.volume = vol;
    soundPlayer.currentTime = 0;
    soundPlayer.play().catch((err) => console.warn("無法播放自訂音檔：", err));
    return;
  }

  if (Object.prototype.hasOwnProperty.call(SOUNDS, name)) {
    const file = SOUNDS[name];
    const player = name === "bell" && bellEl ? bellEl : soundPlayer;
    player.src = file;
    player.volume = vol;
    player.currentTime = 0;
    player.play().catch((err) => console.warn("無法播放鐘聲（" + file + "）：", err));
    return;
  }

  playSynthSound(name, vol);
}

function stopTimerAlarmLoop() {
  if (alarmLoopId) {
    clearInterval(alarmLoopId);
    alarmLoopId = null;
  }
  activeAlarmSound = null;

  if (bellEl) {
    bellEl.pause();
    bellEl.currentTime = 0;
  }
  soundPlayer.pause();
  soundPlayer.currentTime = 0;
}

function startTimerAlarmLoop(name) {
  stopTimerAlarmLoop();
  const soundName = name || "beep";

  // bell2 只播放一次，不進入循環
  if (soundName === "bell2") {
    playSound("bell2");
    return;
  }

  activeAlarmSound = soundName;
  playSound(activeAlarmSound);

  const intervalMs = Object.prototype.hasOwnProperty.call(SOUNDS, activeAlarmSound) ? 2600 : 1100;
  alarmLoopId = setInterval(() => {
    if (!activeAlarmSound) return;
    playSound(activeAlarmSound);
  }, intervalMs);
}

function renderChimeSwitches() {
  const wrap = $("#chimes");
  if (!wrap) return;
  wrap.innerHTML = "";

  CHIME_ITEMS.forEach((item) => {
    const label = document.createElement("label");
    label.className = "row";

    const text = document.createElement("span");
    text.textContent = item.label;

    const input = document.createElement("input");
    input.type = "checkbox";
    input.className = "sw";
    input.checked = item.enabled;
    input.dataset.chimeId = item.id;

    input.addEventListener("change", () => {
      item.enabled = input.checked;
    });

    label.append(text, input);
    wrap.appendChild(label);
  });
}

function checkAutoChime(now) {
  const timerVisible = Boolean($("#tsw")?.checked);
  const keepChimeWhenTimer = Boolean($("#keep")?.checked);
  if (timerVisible && isRunning && !keepChimeWhenTimer) return;

  if (now.getSeconds() !== 0) return;

  const curHour = now.getHours();
  const curMinute = now.getMinutes();
  const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${curHour}-${curMinute}`;
  if (key === lastChimeKey) return;

  const matchedItem = CHIME_ITEMS.find(
    (item) =>
      item.enabled &&
      Array.isArray(item.schedules) &&
      item.schedules.some((t) => t.hour === curHour && t.minute === curMinute)
  );
  if (matchedItem) {
    lastChimeKey = key;
    playSound(matchedItem.sound || "bell");
  }
}

function formatHMS(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

function readInputsMs() {
  const h = Math.max(0, parseInt($("#th")?.value || "0", 10) || 0);
  const m = Math.max(0, parseInt($("#tm")?.value || "0", 10) || 0);
  const s = Math.max(0, parseInt($("#ts")?.value || "0", 10) || 0);
  return (h * 3600 + m * 60 + s) * 1000;
}

function writeInputs(h, m, s) {
  if ($("#th")) $("#th").value = pad2(h);
  if ($("#tm")) $("#tm").value = pad2(m);
  if ($("#ts")) $("#ts").value = pad2(s);
}

// 循環調整單一欄位：時 0~24、分 0~59、秒 0~59
function stepUnit(deltaMs) {
  let h = Math.max(0, parseInt($("#th")?.value || "0", 10) || 0);
  let m = Math.max(0, parseInt($("#tm")?.value || "0", 10) || 0);
  let s = Math.max(0, parseInt($("#ts")?.value || "0", 10) || 0);

  if (Math.abs(deltaMs) === 3600000) {
    const step = deltaMs > 0 ? 1 : -1;
    h = (h + step + 25) % 25; // 小於 0 變 24，大於 24 變 0
  } else if (Math.abs(deltaMs) === 60000) {
    const step = deltaMs > 0 ? 1 : -1;
    m = (m + step + 60) % 60; // 小於 0 變 59，大於 59 變 0
  } else if (Math.abs(deltaMs) === 1000) {
    const step = deltaMs > 0 ? 1 : -1;
    s = (s + step + 60) % 60; // 小於 0 變 59，大於 59 變 0
  }

  writeInputs(h, m, s);
}

function syncClockDisplay(now = new Date()) {
  const timeStr = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
  const periodLabel = getCurrentPeriodLabel(now);
  const showTimer = Boolean($("#tsw")?.checked);

  if ($("#status")) {
    $("#status").textContent = periodLabel;
    $("#status").hidden = showTimer;
  }
  if ($("#clock")) $("#clock").textContent = timeStr;
  if ($("#nowInTimer")) {
    $("#nowInTimer").textContent = showTimer && periodLabel
      ? `${timeStr} · ${periodLabel}`
      : timeStr;
  }
  if ($("#sub")) {
    $("#sub").textContent = now.toLocaleDateString("zh-Hant-TW", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short"
    });
  }
}

function updateClock() {
  const now = new Date();
  syncClockDisplay(now);
  checkAutoChime(now);
}

function stopTimerInterval() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  isRunning = false;
  if ($("#tgo")) $("#tgo").textContent = "開始";
}

function resetTimer() {
  stopTimerInterval();
  stopTimerAlarmLoop();
  remainMs = 0;
  if ($("#trun")) $("#trun").hidden = true;
  if ($("#tset")) $("#tset").hidden = false;
}

function startOrPauseTimer() {
  stopTimerAlarmLoop();

  if (isRunning) {
    stopTimerInterval();
    return;
  }

  if (remainMs <= 0) {
    remainMs = readInputsMs();
  }
  if (remainMs <= 0) return;

  if ($("#tset")) $("#tset").hidden = true;
  if ($("#trun")) {
    $("#trun").hidden = false;
    $("#trun").textContent = formatHMS(remainMs);
  }
  if ($("#tgo")) $("#tgo").textContent = "暫停";

  isRunning = true;
  let lastTick = Date.now();
  timerId = setInterval(() => {
    const now = Date.now();
    remainMs -= now - lastTick;
    lastTick = now;

    if (remainMs <= 0) {
      remainMs = 0;
      if ($("#trun")) $("#trun").textContent = formatHMS(0);
      stopTimerInterval();
      startTimerAlarmLoop($("#sel")?.value || "beep");
      return;
    }

    if ($("#trun")) $("#trun").textContent = formatHMS(remainMs);
  }, 200);
}

// 調整時/分/秒按鈕（循環）
$$(".ar").forEach((btn) => {
  btn.addEventListener("click", () => {
    const delta = Number(btn.dataset.ms || 0);
    stepUnit(delta);
  });
});

// 計時器開關切換：顯示計時器時，在日期與倒數計時之間顯示現在時間
$("#tsw")?.addEventListener("change", (e) => {
  const showTimer = Boolean(e.target.checked);
  if ($("#clock")) $("#clock").hidden = showTimer;
  if ($("#nowInTimer")) $("#nowInTimer").hidden = !showTimer;
  if ($("#timer")) $("#timer").hidden = !showTimer;
  if (!showTimer) resetTimer();
  $("#bar")?.classList.toggle("act", showTimer || $("#panel")?.classList.contains("open"));
  syncClockDisplay();
});

// 設定面板開關
$("#gear")?.addEventListener("click", () => {
  const panel = $("#panel");
  const gear = $("#gear");
  if (!panel) return;
  const isOpen = panel.classList.toggle("open");
  gear?.setAttribute("aria-expanded", String(isOpen));
  $("#bar")?.classList.toggle("act", isOpen || Boolean($("#tsw")?.checked));
});

// 黑暗模式開關
$("#dark")?.addEventListener("change", (e) => {
  if (e.target.checked) {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
});

// 開始 / 重設
$("#tgo")?.addEventListener("click", startOrPauseTimer);
$("#trs")?.addEventListener("click", resetTimer);

// 鐘聲測試與鈴聲試聽
$("#test")?.addEventListener("click", () => playSound("bell"));
$("#pv")?.addEventListener("click", () => playSound($("#sel")?.value || "beep"));

// 自訂音檔選擇
$("#sel")?.addEventListener("change", (e) => {
  if (e.target.value === "custom") {
    $("#file")?.click();
  }
});

$("#file")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (customUrl) URL.revokeObjectURL(customUrl);
  customUrl = URL.createObjectURL(file);
  if ($("#sel")) $("#sel").value = "custom";
});

// 音量同步
$("#vol")?.addEventListener("input", () => {
  const vol = getVolume();
  if (bellEl) bellEl.volume = vol;
  soundPlayer.volume = vol;
});

if ($("#sel")) $("#sel").value = "beep";
renderChimeSwitches();
updateClock();
setInterval(updateClock, 1000);