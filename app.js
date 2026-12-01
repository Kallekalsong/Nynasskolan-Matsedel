const DAY_NAMES = ["Söndag", "Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag"];
const MONTHS = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];

/* ============================================
   INITIALIZATION & DEBUGGING
   ============================================ */
console.log("app.js loaded - Nynässkolan Matsedel");
console.log("DOM elements:", { grid, statusBox, weekSelect, refreshButton });

const grid = document.querySelector("#menu-grid");
const statusBox = document.querySelector("#status");
const weekSelect = document.querySelector("#week-select");
const weekNotice = document.querySelector("#week-notice");
const previousWeek = document.querySelector("#previous-week");
const nextWeek = document.querySelector("#next-week");
const currentWeekButton = document.querySelector("#current-week-button");
const weekShareButton = document.querySelector("#week-share-button");
const weekShareStatus = document.querySelector("#week-share-status");
const lastUpdated = document.querySelector("#last-updated");
const refreshButton = document.querySelector("#refresh-button");
const printButton = document.querySelector("#print-button");
const settingsButton = document.querySelector("#settings-button");
let availableWeeks = [];
let selectedWeek = 0;

/* ============================================
   APPEARANCE & THEME SYSTEM
   ============================================ */

// Theme presets with their configurations
const THEME_PRESETS = {
  light: { name: "Ljus", accent: "#176b4a", bg: "solid" },
  dark: { name: "Mörk", accent: "#e1ece4", bg: "gradient" },
  midnight: { name: "Midnight", accent: "#5da8d9", bg: "gradient" },
  ocean: { name: "Ocean", accent: "#0ea5e9", bg: "soft-gradient" },
  lavender: { name: "Lavender", accent: "#c084fc", bg: "solid" },
  forest: { name: "Forest", accent: "#2d7a36", bg: "soft-gradient" },
};

// Available accent colors (hex codes)
const ACCENT_COLORS = [
  "#176b4a", "#2d5f3f", "#4a7c5c", "#1e9678", "#0d5f45",
  "#5da8d9", "#0ea5e9", "#06b6d4", "#22d3ee", "#38bdf8",
  "#c084fc", "#a855f7", "#ec4899", "#f43f5e", "#fb7185"
];

// Get current settings from localStorage or defaults
function getSettings() {
  const stored = localStorage.getItem("nynasskolan-settings");
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.warn("Failed to parse saved settings, using defaults:", e);
    }
  }
  return getDefaultSettings();
}

// Get default settings
function getDefaultSettings() {
  return {
    theme: "light",
    accent: "#176b4a",
    bgStyle: "solid",
    corner: "rounded",
    spacing: "comfortable",
    size: "normal",
    // Pre-theme settings (fallback to default if not saved)
  };
}

// Save settings to localStorage
function saveSettings(settings) {
  const current = getSettings();
  
  // Only save if something changed or is the first time
  const merged = { ...current, ...settings };
  localStorage.setItem("nynasskolan-settings", JSON.stringify(merged));
}

// Preview settings before applying - show in preview area
function applySettings(settings, previewElement) {
  // Save current settings
  saveSettings(settings);
  
  // Apply theme
  document.body.setAttribute("data-theme", settings.theme);
  
  // Apply accent color if different from default
  if (settings.accent && settings.accent !== "#176b4a") {
    document.documentElement.setAttribute("data-accent", settings.accent);
  } else {
    document.documentElement.removeAttribute("data-accent");
  }
  
  // Apply background style
  document.body.setAttribute("data-bg", settings.bgStyle);
  
  // Apply corner radius
  document.body.setAttribute("data-corner", settings.corner);
  
  // Apply spacing
  document.body.setAttribute("data-spacing", settings.spacing);
  
  // Apply font size
  document.body.setAttribute("data-size", settings.size);
  
  // Trigger re-render if on current week to show any visual changes
  if (selectedWeek !== null) {
    renderMenu();
  }
}

/* ============================================
   SETTINGS PREVIEW HANDLERS
   ============================================ */

// Setup event delegation for theme buttons
document.addEventListener("click", (e) => {
  const target = e.target;
  
  // Theme selection
  if (target.classList.contains("theme-btn")) {
    e.preventDefault();
    const newTheme = target.getAttribute("data-theme");
    const settings = getSettings();
    settings.theme = newTheme;
    
    // Update theme button states
    document.querySelectorAll(".theme-btn").forEach(btn => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-theme") === newTheme);
    });
    
    applySettings(settings, target);
  }
  
  // Accent color selection
  if (target.classList.contains("accent-btn")) {
    e.preventDefault();
    const newAccent = target.getAttribute("data-accent");
    const settings = getSettings();
    settings.accent = newAccent;
    
    // Update accent button states
    document.querySelectorAll(".accent-btn").forEach(btn => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-accent") === newAccent);
    });
    
    applySettings(settings, target);
  }
  
  // Background style selection
  if (target.classList.contains("bg-btn")) {
    e.preventDefault();
    const newBg = target.getAttribute("data-bg");
    const settings = getSettings();
    settings.bgStyle = newBg;
    
    // Update background button states
    document.querySelectorAll(".bg-btn").forEach(btn => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-bg") === newBg);
    });
    
    applySettings(settings, target);
  }
  
  // Corner radius selection
  if (target.classList.contains("corner-btn")) {
    e.preventDefault();
    const newCorner = target.getAttribute("data-corner");
    const settings = getSettings();
    settings.corner = newCorner;
    
    // Update corner button states
    document.querySelectorAll(".corner-btn").forEach(btn => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-corner") === newCorner);
    });
    
    applySettings(settings, target);
  }
  
  // Spacing selection
  if (target.classList.contains("spacing-btn")) {
    e.preventDefault();
    const newSpacing = target.getAttribute("data-spacing");
    const settings = getSettings();
    settings.spacing = newSpacing;
    
    // Update spacing button states
    document.querySelectorAll(".spacing-btn").forEach(btn => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-spacing") === newSpacing);
    });
    
    applySettings(settings, target);
  }
  
  // Font size selection
  if (target.classList.contains("size-btn")) {
    e.preventDefault();
    const newSize = target.getAttribute("data-size");
    const settings = getSettings();
    settings.size = newSize;
    
    // Update size button states
    document.querySelectorAll(".size-btn").forEach(btn => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-size") === newSize);
    });
    
    applySettings(settings, target);
  }
});

// Apply initial settings when page loads
const initialSettings = getSettings();
applySettings(initialSettings);

/* ============================================
   END SETTINGS SYSTEM
   ============================================ */


function displayDate(date) {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}
function displayTimestamp(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("sv-SE", { dateStyle: "long", timeStyle: "short" }).format(date);
}
function showError(message) {
  grid.replaceChildren();
  statusBox.className = "status error";
  statusBox.textContent = message || "Matsedeln kunde inte hämtas just nu. Försök igen lite senare.";
  weekNotice.textContent = "";
  lastUpdated.textContent = "";
  weekSelect.disabled = true;
  weekSelect.replaceChildren(Object.assign(document.createElement("option"), { value: "", textContent: "Veckans meny är inte tillgänglig" }));
  previousWeek.disabled = true;
  nextWeek.disabled = true;
  currentWeekButton.hidden = true;
  weekShareButton.disabled = true;
}
function weekKey(week) { return `${week.year}-${String(week.week).padStart(2, "0")}`; }
function weekOptionLabel(week) {
  const dates = week.days.map((day) => new Date(`${day.date}T12:00:00`));
  const shortDate = (value) => new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" }).format(value);
  return `Vecka ${week.week}, ${week.year} · ${shortDate(dates[0])}–${shortDate(dates[dates.length - 1])}`;
}
function updateWeekLink(week) {
  const url = new URL(window.location.href);
  url.searchParams.set("vecka", weekKey(week));
  window.history.replaceState({}, "", url);
}
async function copyWeekLink() {
  if (!availableWeeks[selectedWeek]) return;
  const url = new URL(window.location.href);
  url.searchParams.set("vecka", weekKey(availableWeeks[selectedWeek]));
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url.href);
    } else {
      const field = document.createElement("textarea");
      field.value = url.href;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      if (!copied) throw new Error("Kopiering stöds inte i den här webbläsaren.");
    }
    weekShareStatus.textContent = `Länk till vecka ${availableWeeks[selectedWeek].week} kopierad.`;
  } catch {
    weekShareStatus.textContent = "Kunde inte kopiera länken. Kopiera adressen från webbläsarens adressfält.";
  }
}

function render(data) {
  console.log("render() called with data:", data);
  if (data.status !== "ok") {
    console.error("render: data.status !== ok, showing error");
    showError(data.error || "Det finns ingen matsedel publicerad just nu.");
    return;
  }
  const oldKey = availableWeeks[selectedWeek] ? weekKey(availableWeeks[selectedWeek]) : null;
  availableWeeks = Array.isArray(data.weeks) && data.weeks.length
    ? data.weeks.filter((week) => Array.isArray(week.days) && week.days.length)
    : (Array.isArray(data.days) && data.days.length ? [{ year: data.year || new Date(data.days[0].date).getFullYear(), week: data.week, days: data.days }] : []);
  availableWeeks.sort((a, b) => a.year - b.year || a.week - b.week);
  if (!availableWeeks.length) {
    showError(data.error || "Det finns ingen matsedel publicerad just nu.");
    return;
  }
  const requestedKey = new URLSearchParams(window.location.search).get("vecka");
  const requested = requestedKey ? availableWeeks.findIndex((week) => weekKey(week) === requestedKey) : -1;
  const wanted = oldKey ? availableWeeks.findIndex((week) => weekKey(week) === oldKey) : -1;
  const current = availableWeeks.findIndex((week) => week.year === data.year && week.week === data.week);
  weekSelect.replaceChildren(...availableWeeks.map((week) => {
    const option = document.createElement("option");
    option.value = weekKey(week);
    option.textContent = weekOptionLabel(week);
    return option;
  }));
  weekSelect.disabled = false;
  selectedWeek = wanted >= 0 ? wanted : requested >= 0 ? requested : Math.max(0, current);
  renderWeek(data);
}
function renderWeek(data) {
  console.log("renderWeek() called with data:", data);
  const week = availableWeeks[selectedWeek];
  const days = week.days.map((day) => ({ ...day, dateObject: new Date(`${day.date}T12:00:00`) }));
  const first = days[0].dateObject;
  const last = days[days.length - 1].dateObject;
  weekSelect.value = weekKey(week);
  updateWeekLink(week);
  weekShareButton.disabled = false;
  weekShareStatus.textContent = "";
  previousWeek.disabled = selectedWeek <= 0;
  nextWeek.disabled = selectedWeek >= availableWeeks.length - 1;
  const currentIndex = availableWeeks.findIndex((item) => item.year === data.year && item.week === data.week);
  currentWeekButton.hidden = selectedWeek === currentIndex;
  weekNotice.textContent = selectedWeek === availableWeeks.length - 1
    ? (data.weekFetchWarning || "Fler veckor visas här när Skolmaten publicerar dem.")
    : (data.weekFetchWarning || "");
  const fetchedAt = Date.parse(data.fetchedAt || "");
  const missingFetchTime = !Number.isFinite(fetchedAt);
  const stale = Boolean(data.stale) || missingFetchTime || Date.now() - fetchedAt > 2 * 60 * 60 * 1000;
  if (stale) {
    statusBox.className = "status warning";
    statusBox.textContent = missingFetchTime
      ? "Tidpunkt för senaste hämtning saknas. Visar senast sparade meny."
      : "Menyn har inte uppdaterats på över två timmar. Visar senast sparade meny.";
  } else {
    statusBox.className = "status success";
    statusBox.textContent = "";
  }
  const today = new Date();
  const todayInGavle = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(today);
  grid.replaceChildren(...days.map((day) => {
    const card = document.createElement("article");
    card.className = "day-card";
    if (day.date === todayInGavle) card.classList.add("today");
    const top = document.createElement("div");
    top.className = "day-top";
    const heading = document.createElement("div");
    const name = document.createElement("h3");
    name.className = "day-name";
    name.textContent = DAY_NAMES[day.dateObject.getDay()];
    const date = document.createElement("time");
    date.dateTime = day.date;
    date.className = "day-date";
    date.textContent = displayDate(day.dateObject);
    heading.append(name, date);
    top.append(heading);
    if (card.classList.contains("today")) {
      const badge = document.createElement("span");
      badge.className = "today-badge";
      badge.textContent = "DAGENS LUNCH";
      top.append(badge);
    }
    card.append(top);
    if (day.cancelled) {
      const empty = document.createElement("p");
      empty.className = "day-empty";
      empty.textContent = "Lunchserveringen är inställd.";
      card.append(empty);
    } else if (Array.isArray(day.meals) && day.meals.length) {
      const meals = document.createElement("ul");
      meals.className = "meal-list";
      for (const meal of day.meals) {
        const item = document.createElement("li");
        item.textContent = meal.name + (meal.description ? ` – ${meal.description}` : "");
        meals.append(item);
      }
      card.append(meals);
    } else {
      const empty = document.createElement("p");
      empty.className = "day-empty";
      empty.textContent = "Ingen lunchinformation publicerad.";
      card.append(empty);
    }
    return card;
  }));
  const fetchedLabel = displayTimestamp(data.fetchedAt);
  lastUpdated.textContent = fetchedLabel
    ? `Senast hämtad ${fetchedLabel}${data.stale ? " · Visar senast sparade meny" : ""} · Uppdateras automatiskt varje timme`
    : "Uppdateras automatiskt varje timme";
}
async function loadMenu() {
  console.log("loadMenu called - fetching menu.json");
  refreshButton.disabled = true;
  statusBox.className = "status";
  statusBox.replaceChildren(Object.assign(document.createElement("span"), { className: "spinner" }), document.createTextNode(" Hämtar senaste matsedeln…"));
  try {
    console.log("Fetching data/menu.json...", new URL(window.location.href));
    const url = `${window.location.origin}/data/menu.json?t=${Date.now()}`;
    console.log("Fetch URL:", url);
    const response = await fetch(url, { cache: "no-store", headers: { Accept: "application/json" } });
    console.log("Fetch status:", response.status, response.headers.get("content-type"));
    if (!response.ok) throw new Error("Matsedeln kunde inte hämtas. Kontrollera anslutningen och försök igen.");
    const data = await response.json();
    console.log("Menu JSON parsed successfully, calling render...");
    render(data);
  } catch (error) {
    console.error("Error in loadMenu:", error);
    showError(error.message);
  } finally {
    refreshButton.disabled = false;
  }
}
weekSelect.addEventListener("change", () => {
  const index = availableWeeks.findIndex((week) => weekKey(week) === weekSelect.value);
  if (index >= 0) { selectedWeek = index; renderWeek(window.menuData); }
});
previousWeek.addEventListener("click", () => { if (selectedWeek > 0) { selectedWeek--; renderWeek(window.menuData); } });
nextWeek.addEventListener("click", () => { if (selectedWeek < availableWeeks.length - 1) { selectedWeek++; renderWeek(window.menuData); } });
currentWeekButton.addEventListener("click", () => {
  const index = availableWeeks.findIndex((week) => week.year === window.menuData.year && week.week === window.menuData.week);
  if (index >= 0) {
    selectedWeek = index;
    const url = new URL(window.location.href);
    url.searchParams.delete("vecka");
    window.history.replaceState({}, "", url);
    renderWeek(window.menuData);
  }
});
weekShareButton.addEventListener("click", copyWeekLink);
refreshButton.addEventListener("click", () => { loadMenu(); loadWeather(); });
printButton.addEventListener("click", () => window.print());
// Keep the data available for week navigation and preserve the selected week on refresh.
const originalRender = render;
render = function(data) { window.menuData = data; originalRender(data); };
loadMenu();
window.setInterval(loadMenu, 15 * 60 * 1000);

const busRows = [...document.querySelectorAll(".bus-list li")];
function markTodayBus() {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", weekday: "long" }).format(new Date());
  for (const row of busRows) {
    const day = row.querySelector("span");
    const isToday = day.textContent.toLocaleLowerCase("sv-SE") === today;
    row.classList.toggle("bus-today", isToday);
    if (isToday) row.setAttribute("aria-current", "date");
    else row.removeAttribute("aria-current");
    row.querySelector(".bus-today-label")?.remove();
    if (isToday) {
      const badge = document.createElement("span");
      badge.className = "bus-today-label";
      badge.textContent = "Idag";
      row.insertBefore(badge, row.querySelector("time"));
    }
  }
}
markTodayBus();
window.setInterval(markTodayBus, 60 * 1000);

const weatherStatus = document.querySelector("#weather-status");
const weatherCurrent = document.querySelector("#weather-current");
const weatherForecast = document.querySelector("#weather-forecast");

const WEATHER_LABELS = {
  0: "Klart", 1: "Mestadels klart", 2: "Växlande molnighet", 3: "Mulet",
  45: "Dimma", 48: "Rimfrost och dimma", 51: "Lätt duggregn", 53: "Duggregn",
  55: "Kraftigt duggregn", 56: "Underkylt duggregn", 57: "Kraftigt underkylt duggregn",
  61: "Lätt regn", 63: "Regn", 65: "Kraftigt regn", 66: "Underkylt regn",
  67: "Kraftigt underkylt regn", 71: "Lätt snöfall", 73: "Snöfall", 75: "Kraftigt snöfall",
  77: "Snökorn", 80: "Lätta regnskurar", 81: "Regnskurar", 82: "Kraftiga regnskurar",
  85: "Lätta snöbyar", 86: "Kraftiga snöbyar", 95: "Åska", 96: "Åska med hagel",
  99: "Kraftig åska med hagel"
};
const WEATHER_ICONS = {
  0: "☀️", 1: "🌤️", 2: "⛅", 3: "☁️", 45: "🌫️", 48: "🌫️",
  51: "🌦️", 53: "🌦️", 55: "🌧️", 56: "🌧️", 57: "🌧️", 61: "🌦️",
  63: "🌧️", 65: "🌧️", 66: "🌧️", 67: "🌧️", 71: "🌨️", 73: "🌨️",
  75: "❄️", 77: "❄️", 80: "🌦️", 81: "🌧️", 82: "🌧️", 85: "🌨️",
  86: "❄️", 95: "⛈️", 96: "⛈️", 99: "⛈️"
};

function weatherDate(value, options) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", ...options }).format(new Date(value + "T12:00:00"));
}
async function loadWeather() {
  weatherStatus.className = "weather-status";
  weatherStatus.textContent = "Hämtar vädret…";
  try {
    const params = new URLSearchParams({
      latitude: "60.67800", longitude: "17.13183", timezone: "Europe/Stockholm",
      forecast_days: "5",
      current: "temperature_2m,apparent_temperature,weather_code,wind_speed_10m",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
    });
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { cache: "no-store" });
    if (!response.ok) throw new Error("Väderprognosen kunde inte hämtas just nu.");
    const data = await response.json();
    const currentCode = data.current.weather_code;
    weatherCurrent.replaceChildren();
    const icon = document.createElement("span");
    icon.className = "current-weather-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = WEATHER_ICONS[currentCode] || "🌡️";
    const detail = document.createElement("div");
    detail.className = "current-weather-detail";
    const temp = document.createElement("strong");
    temp.textContent = `${Math.round(data.current.temperature_2m)}°`;
    const desc = document.createElement("span");
    desc.textContent = WEATHER_LABELS[currentCode] || "Väder";
    const feels = document.createElement("small");
    feels.textContent = `Känns som ${Math.round(data.current.apparent_temperature)}° · Vind ${Math.round(data.current.wind_speed_10m)} km/h`;
    detail.append(temp, desc, feels);
    weatherCurrent.append(icon, detail);

    weatherForecast.replaceChildren(...data.daily.time.map((date, index) => {
      const item = document.createElement("div");
      item.className = "forecast-day";
      const day = document.createElement("span");
      day.textContent = index === 0 ? "Idag" : weatherDate(date, { weekday: "short" });
      const symbol = document.createElement("span");
      symbol.className = "forecast-icon";
      symbol.setAttribute("aria-hidden", "true");
      symbol.textContent = WEATHER_ICONS[data.daily.weather_code[index]] || "🌡️";
      const temps = document.createElement("span");
      temps.className = "forecast-temps";
      temps.textContent = `${Math.round(data.daily.temperature_2m_max[index])}° / ${Math.round(data.daily.temperature_2m_min[index])}°`;
      const rain = document.createElement("span");
      rain.className = "forecast-rain";
      const rainChance = data.daily.precipitation_probability_max[index];
      rain.textContent = rainChance == null ? "Regn –" : `Regn ${rainChance}%`;
      item.append(day, symbol, temps, rain);
      return item;
    }));
    weatherStatus.textContent = `Femdagarsprognos · Uppdaterad ${new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit" }).format(new Date())}`;
  } catch (error) {
    weatherCurrent.replaceChildren();
    weatherForecast.replaceChildren();
    weatherStatus.className = "weather-status weather-error";
    weatherStatus.textContent = error.message || "Vädret kunde inte hämtas just nu.";
  }
}
loadWeather();
window.setInterval(loadWeather, 60 * 60 * 1000);

/* ============================================
   SETTINGS PANEL - Event Handlers & Logic
   ============================================ */

const settingsOverlay = document.getElementById("settings-panel");
const settingsClose = document.querySelector(".settings-close");
const resetSettingsBtn = document.getElementById("reset-settings");

// Settings defaults saved to localStorage
const defaultSettings = {
  theme: localStorage.getItem("theme") || "light",
  accent: localStorage.getItem("accent") || "#176b4a",
  bg: localStorage.getItem("bg") || "solid",
  corner: localStorage.getItem("corner") || "normal",
  spacing: localStorage.getItem("spacing") || "comfortable",
  size: localStorage.getItem("size") || "medium"
};

// Initialize settings from storage on page load
function applySavedSettings() {
  // Apply accent color globally (affects theme overrides)
  document.documentElement.style.setProperty("--c-accent", defaultSettings.accent);
  
  // Store original values in localStorage for state tracking
  localStorage.setItem("theme", defaultSettings.theme);
  localStorage.setItem("accent", defaultSettings.accent);
  localStorage.setItem("bg", defaultSettings.bg);
  localStorage.setItem("corner", defaultSettings.corner);
  localStorage.setItem("spacing", defaultSettings.spacing);
  localStorage.setItem("size", defaultSettings.size);
}

// Apply settings from storage when page loads
applySavedSettings();

// Open settings panel
settingsButton.addEventListener("click", () => {
  settingsOverlay.classList.add("open");
  
  // Hide other content for accessibility (screen readers)
  const main = document.getElementById("status");
  if (main) {
    main.setAttribute("aria-hidden", "true");
    main.setAttribute("inert", "");
  }
  
  // Focus the first focusable element in the overlay (close button)
  setTimeout(() => {
    const closeBtn = settingsOverlay.querySelector(".settings-close");
    if (closeBtn) {
      closeBtn.focus();
    }
  }, 150);
});

// Close settings panel
const closeSettingsPanel = () => {
  settingsOverlay.classList.remove("open");
  
  // Show other content for accessibility again
  const main = document.getElementById("status");
  if (main) {
    main.removeAttribute("aria-hidden");
    main.removeAttribute("inert");
  }
  
  // Return focus to the settings button or a logical place
  document.getElementById("settings-button").focus();
};

settingsClose.addEventListener("click", closeSettingsPanel);

settingsOverlay.addEventListener("click", (event) => {
  if (event.target === settingsOverlay) {
    closeSettingsPanel();
  }
});

// Close on Escape key
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && settingsOverlay.classList.contains("open")) {
    closeSettingsPanel();
    document.getElementById("week-select").focus();
  }
});

// Theme buttons
const themeButtons = document.querySelectorAll(".theme-btn");
const themes = [
  { name: "Ljus", class: "light" },
  { name: "Mörk", class: "dark" },
  { name: "Midnight", class: "midnight" },
  { name: "Ocean", class: "ocean" },
  { name: "Lavendel", class: "lavender" },
  { name: "Skog", class: "forest" }
];

themeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const themeClass = btn.dataset.theme;
    
    // Remove active state from all buttons
    themeButtons.forEach(b => b.setAttribute("aria-pressed", "false"));
    
    // Set current button as active
    btn.setAttribute("aria-pressed", "true");
    
    // Store in localStorage
    localStorage.setItem("theme", themeClass);
  });
});

// Accent color swatches with hex input
const accentSwatchEls = document.querySelectorAll(".accent-swatch");
let hexInputEl = null;
let showHexInput = false;

function initAccentControls() {
  // Create hex input if needed
  const container = document.querySelector(".accent-buttons").parentElement;
  
  if (!hexInputEl) {
    hexInputEl = document.createElement("input");
    hexInputEl.type = "text";
    hexInputEl.className = "accent-hex-input";
    hexInputEl.placeholder = "Hex-kod...";
    hexInputEl.dataset.setting = "accent";
    container.insertBefore(hexInputEl, container.children[container.children.length - 1]);
    
    hexInputEl.addEventListener("change", () => {
      const hex = hexInputEl.value.trim() || defaultSettings.accent;
      document.documentElement.style.setProperty("--c-accent", hex);
      localStorage.setItem("accent", hex);
    });
  }
  
  showHexInput = true;
}

initAccentControls();

// Accent swatch click handlers
accentSwatchEls.forEach((swatch) => {
  const color = swatch.dataset.accent;
  swatch.addEventListener("click", () => {
    // Update global accent color
    document.documentElement.style.setProperty("--c-accent", color);
    
    // Store in localStorage
    localStorage.setItem("accent", color);
    
    // Remove active state from all buttons
    accentSwatchEls.forEach(b => b.setAttribute("aria-pressed", "false"));
    
    // Set clicked swatch as active
    if (swatch.dataset.setting === "accent") {
      swatch.setAttribute("aria-pressed", "true");
    }
  });
});

// Background style buttons
const bgButtons = document.querySelectorAll(".bg-btn");
bgButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const bgType = btn.dataset.bg;
    
    // Remove active state from all buttons
    bgButtons.forEach(b => b.setAttribute("aria-pressed", "false"));
    
    // Set current button as active
    btn.setAttribute("aria-pressed", "true");
    
    // Store in localStorage
    localStorage.setItem("bg", bgType);
  });
});

// Create background previews
function initBgPreviews() {
  const container = document.querySelector(".settings-content").parentElement;
  
  // Find or create preview element
  let previewContainer = document.getElementById("settings-bg-preview");
  
  if (!previewContainer) {
    previewContainer = document.createElement("span");
    previewContainer.id = "settings-bg-preview";
    previewContainer.className = "setting-preview";
    
    const bgButtonsContainer = document.querySelector(".bg-buttons").parentElement;
    const lastChild = bgButtonsContainer.lastElementChild;
    
    if (lastChild && lastChild.dataset.setting === "bg") {
      bgButtonsContainer.insertBefore(previewContainer, lastChild.nextElementSibling);
    } else if (lastChild && lastChild.nextElementSibling) {
      bgButtonsContainer.insertBefore(previewContainer, lastChild.nextElementSibling);
    }
  }
  
  // Create preview element
  const preview = document.createElement("span");
  preview.style.cssText = "display: flex; flex-direction: column; gap: 12px; padding: 16px; border-radius: 8px; background: var(--c-bg);";
  
  // Solid background preview
  const solidPreview = createBgPreview("solid", "#ffffff");
  const gradientPreview = createBgPreview("gradient", "linear-gradient(135deg, #176b4a 0%, #89ad94 100%)");
  
  preview.appendChild(solidPreview);
  preview.appendChild(gradientPreview);
  
  if (!previewContainer.firstChild) {
    previewContainer.append(preview);
  }
}

function createBgPreview(bgType, style) {
  const div = document.createElement("div");
  div.className = "bg-preview";
  div.setAttribute("aria-pressed", defaultSettings.bg === bgType ? "true" : "false");
  div.addEventListener("click", () => {
    // Remove active state from all previews
    const previews = document.querySelectorAll(".bg-preview");
    previews.forEach(p => p.setAttribute("aria-pressed", "false"));
    
    // Set clicked preview as active and find corresponding button
    if (div.dataset.button) {
      const buttons = document.querySelectorAll(`.${div.dataset.button}`);
      buttons.forEach(b => b.setAttribute("aria-pressed", "false"));
      div.closest(".settings-section").querySelector(`.${div.dataset.button}`).setAttribute("aria-pressed", "true");
    }
    
    localStorage.setItem("bg", bgType);
  });
  
  if (Array.isArray(style)) {
    div.style.background = `linear-gradient(135deg, ${style.join(", ")})`;
  } else {
    div.style.background = style;
  }
  
  const colors = { solid: "#ffffff", gradient: "linear-gradient(135deg, #176b4a 0%, #89ad94 100%)", "soft-gradient": "radial-gradient(circle at top left, #e8f5e9 0%, #f1f8e9 40%, #ffffff 100%)" };
  div.style.background = colors[bgType] || "#ffffff";
  
  return div;
}

initBgPreviews();

// Corner radius buttons
const cornerButtons = document.querySelectorAll(".corner-btn");
cornerButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const cornerType = btn.dataset.corner;
    
    // Remove active state from all buttons
    cornerButtons.forEach(b => b.setAttribute("aria-pressed", "false"));
    
    // Set current button as active
    btn.setAttribute("aria-pressed", "true");
    
    // Store in localStorage
    localStorage.setItem("corner", cornerType);
  });
});

// Create corner previews
function initCornerPreviews() {
  const container = document.querySelector(".settings-content").parentElement;
  
  let previewContainer = document.getElementById("settings-corner-preview");
  
  if (!previewContainer) {
    previewContainer = document.createElement("span");
    previewContainer.id = "settings-corner-preview";
    previewContainer.className = "setting-preview";
    
    const cornerButtonsContainer = document.querySelector(".corner-buttons").parentElement;
    const lastChild = cornerButtonsContainer.lastElementChild;
    
    if (lastChild && lastChild.dataset.setting === "corner") {
      cornerButtonsContainer.insertBefore(previewContainer, lastChild.nextElementSibling);
    } else if (lastChild && lastChild.nextElementSibling) {
      cornerButtonsContainer.insertBefore(previewContainer, lastChild.nextElementSibling);
    }
  }
  
  // Create preview element
  const preview = document.createElement("span");
  preview.style.cssText = "display: flex; gap: 12px; padding: 16px; border-radius: 8px; background: var(--c-bg);";
  
  const previewItems = [
    { name: "Normala", value: "normal", radius: "16px" },
    { name: "Avrundade", value: "rounded", radius: "36px" }
  ];
  
  previewItems.forEach(item => {
    const div = document.createElement("div");
    div.className = "corner-preview";
    div.style.borderRadius = item.radius;
    div.setAttribute("aria-pressed", defaultSettings.corner === item.value ? "true" : "false");
    div.dataset.button = "." + item.name.toLowerCase();
    div.addEventListener("click", () => {
      // Remove active state from all previews
      const previews = document.querySelectorAll(".corner-preview");
      previews.forEach(p => p.setAttribute("aria-pressed", "false"));
      
      // Set clicked preview as active and find corresponding button
      if (div.dataset.button) {
        const buttons = document.querySelectorAll(`.${div.dataset.button}`);
        buttons.forEach(b => b.setAttribute("aria-pressed", "false"));
        div.closest(".settings-section").querySelector(`.${div.dataset.button}`).setAttribute("aria-pressed", "true");
      }
      
      localStorage.setItem("corner", item.value);
    });
    
    preview.appendChild(div);
  });
  
  if (!previewContainer.firstChild) {
    previewContainer.append(preview);
  }
}

initCornerPreviews();

// Spacing buttons
const spacingButtons = document.querySelectorAll(".spacing-btn");
spacingButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const spacingType = btn.dataset.spacing;
    
    // Remove active state from all buttons
    spacingButtons.forEach(b => b.setAttribute("aria-pressed", "false"));
    
    // Set current button as active
    btn.setAttribute("aria-pressed", "true");
    
    // Store in localStorage
    localStorage.setItem("spacing", spacingType);
  });
});

// Font size buttons
const sizeButtons = document.querySelectorAll(".size-btn");
sizeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const sizeType = btn.dataset.size;
    
    // Remove active state from all buttons
    sizeButtons.forEach(b => b.setAttribute("aria-pressed", "false"));
    
    // Set current button as active
    btn.setAttribute("aria-pressed", "true");
    
    // Store in localStorage
    localStorage.setItem("size", sizeType);
  });
});

// Reset settings to default
resetSettingsBtn.addEventListener("click", () => {
  if (confirm("Vill du verkligen återställa alla inställningar till standard?")) {
    const defaults = {
      theme: "light",
      accent: "#176b4a",
      bg: "solid",
      corner: "normal",
      spacing: "comfortable",
      size: "medium"
    };
    
    // Update document root
    document.documentElement.style.setProperty("--c-accent", defaults.accent);
    
    // Reset all localStorage values
    Object.keys(defaults).forEach(key => {
      localStorage.setItem(key, defaults[key]);
    });
    
    // Reset button states
    const activeClass = ".theme-btn[data-theme='light'], .accent-btn[data-accent='#176b4a'], .bg-btn[data-bg='solid'], .corner-btn[data-corner='normal'], .spacing-btn[data-spacing='comfortable'], .size-btn[data-size='medium']";
    const buttons = document.querySelectorAll(activeClass);
    buttons.forEach(b => b.setAttribute("aria-pressed", "true"));
  }
});
