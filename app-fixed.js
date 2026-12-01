"use strict";

const $ = (selector) => document.querySelector(selector);
const grid = $("#menu-grid");
const statusBox = $("#status");
const weekSelect = $("#week-select");
const previousWeek = $("#previous-week");
const nextWeek = $("#next-week");
const currentWeekButton = $("#current-week-button");
const weekShareButton = $("#week-share-button");
const weekShareStatus = $("#week-share-status") || null;
const lastUpdated = $("#last-updated") || null;
const refreshButton = $("#refresh-button");
const printButton = $("#print-button");

let availableWeeks = [];
let selectedWeek = 0;
let menuData = null;

function weekKey(week) {
  return `${week.year}-${String(week.week).padStart(2, "0")}`;
}

function isoTodayInStockholm() {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function showError(message) {
  grid.replaceChildren();
  statusBox.className = "status error";
  statusBox.textContent = message || "Matsedeln kunde inte hämtas just nu.";
  weekSelect.disabled = true;
  previousWeek.disabled = true;
  nextWeek.disabled = true;
  weekShareButton.disabled = true;
  if (lastUpdated) lastUpdated.textContent = "";
}

function weekOptionLabel(week) {
  const shortDate = new Intl.DateTimeFormat("sv-SE", {day: "numeric", month: "short", timeZone: "Europe/Stockholm"});
  const first = new Date(`${week.days[0].date}T12:00:00`);
  const last = new Date(`${week.days.at(-1).date}T12:00:00`);
  return `Vecka ${week.week}, ${week.year} · ${shortDate.format(first)}–${shortDate.format(last)}`;
}

function updateWeekLink(week) {
  const url = new URL(window.location.href);
  url.searchParams.set("vecka", weekKey(week));
  window.history.replaceState({}, "", url);
}

function renderWeek() {
  if (!menuData || !availableWeeks[selectedWeek]) return;
  const week = availableWeeks[selectedWeek];
  weekSelect.value = weekKey(week);
  updateWeekLink(week);
  previousWeek.disabled = selectedWeek <= 0;
  nextWeek.disabled = selectedWeek >= availableWeeks.length - 1;
  weekShareButton.disabled = false;

  const currentIndex = availableWeeks.findIndex((item) => item.year === menuData.year && item.week === menuData.week);
  currentWeekButton.hidden = selectedWeek === currentIndex;

  const today = isoTodayInStockholm();
  grid.replaceChildren(...week.days.map((day) => {
    const card = document.createElement("article");
    card.className = "day-card";
    if (day.date === today) card.classList.add("today");

    const top = document.createElement("div");
    top.className = "day-top";
    const heading = document.createElement("div");
    const name = document.createElement("h3");
    name.className = "day-name";
    name.textContent = new Intl.DateTimeFormat("sv-SE", {weekday: "long", timeZone: "Europe/Stockholm"})
      .format(new Date(`${day.date}T12:00:00`));
    name.textContent = name.textContent.charAt(0).toUpperCase() + name.textContent.slice(1);
    const date = document.createElement("time");
    date.dateTime = day.date;
    date.className = "day-date";
    date.textContent = new Intl.DateTimeFormat("sv-SE", {day: "numeric", month: "long", timeZone: "Europe/Stockholm"})
      .format(new Date(`${day.date}T12:00:00`));
    heading.append(name, date);
    top.append(heading);

    if (day.date === today) {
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
    } else if (day.meals?.length) {
      const list = document.createElement("ul");
      list.className = "meal-list";
      for (const meal of day.meals) {
        const item = document.createElement("li");
        item.textContent = meal.name + (meal.description ? ` – ${meal.description}` : "");
        list.append(item);
      }
      card.append(list);
    } else {
      const empty = document.createElement("p");
      empty.className = "day-empty";
      empty.textContent = "Ingen lunchinformation publicerad.";
      card.append(empty);
    }
    return card;
  }));

  const fetchedAt = Date.parse(menuData.fetchedAt || "");
  const stale = Boolean(menuData.stale) || !Number.isFinite(fetchedAt) || Date.now() - fetchedAt > 2 * 60 * 60 * 1000;
  statusBox.className = stale ? "status warning" : "status success";
  statusBox.textContent = stale ? "Menyn är inte uppdaterad nyligen. Visar senast sparade meny." : "";
  if (lastUpdated) {
    lastUpdated.textContent = Number.isFinite(fetchedAt)
      ? `Senast hämtad ${new Intl.DateTimeFormat("sv-SE", {dateStyle: "long", timeStyle: "short"}).format(fetchedAt)} · Uppdateras automatiskt varje timme`
      : "Uppdateras automatiskt varje timme";
  }
}

function render(data) {
  menuData = data;
  if (data.status !== "ok") {
    showError(data.error || "Det finns ingen matsedel publicerad just nu.");
    return;
  }
  availableWeeks = Array.isArray(data.weeks) && data.weeks.length
    ? data.weeks.filter((week) => Array.isArray(week.days) && week.days.length)
    : (data.days?.length ? [{year: data.year, week: data.week, days: data.days}] : []);
  availableWeeks.sort((a, b) => a.year - b.year || a.week - b.week);
  if (!availableWeeks.length) {
    showError("Det finns ingen matsedel publicerad just nu.");
    return;
  }

  const oldKey = availableWeeks[selectedWeek] ? weekKey(availableWeeks[selectedWeek]) : null;
  const urlKey = new URLSearchParams(window.location.search).get("vecka");
  const oldIndex = oldKey ? availableWeeks.findIndex((week) => weekKey(week) === oldKey) : -1;
  const urlIndex = urlKey ? availableWeeks.findIndex((week) => weekKey(week) === urlKey) : -1;
  const currentIndex = availableWeeks.findIndex((week) => week.year === data.year && week.week === data.week);
  selectedWeek = oldIndex >= 0 ? oldIndex : urlIndex >= 0 ? urlIndex : Math.max(0, currentIndex);

  weekSelect.replaceChildren(...availableWeeks.map((week) => {
    const option = document.createElement("option");
    option.value = weekKey(week);
    option.textContent = weekOptionLabel(week);
    return option;
  }));
  weekSelect.disabled = false;
  renderWeek();
}

async function loadMenu() {
  refreshButton.disabled = true;
  statusBox.className = "status";
  statusBox.textContent = "Hämtar senaste matsedeln…";
  try {
    const menuUrl = new URL("data/menu.json", window.location.href);
    menuUrl.searchParams.set("t", String(Date.now()));
    const response = await fetch(menuUrl, {cache: "no-store"});
    if (!response.ok) throw new Error("Matsedeln kunde inte hämtas. Kontrollera anslutningen och försök igen.");
    render(await response.json());
  } catch (error) {
    showError(error.message);
  } finally {
    refreshButton.disabled = false;
  }
}

weekSelect.addEventListener("change", () => {
  const index = availableWeeks.findIndex((week) => weekKey(week) === weekSelect.value);
  if (index >= 0) { selectedWeek = index; renderWeek(); }
});
previousWeek.addEventListener("click", () => { if (selectedWeek > 0) { selectedWeek--; renderWeek(); } });
nextWeek.addEventListener("click", () => { if (selectedWeek < availableWeeks.length - 1) { selectedWeek++; renderWeek(); } });
currentWeekButton.addEventListener("click", (event) => {
  event.preventDefault();
  const index = availableWeeks.findIndex((week) => week.year === menuData?.year && week.week === menuData?.week);
  if (index >= 0) {
    selectedWeek = index;
    const url = new URL(window.location.href);
    url.searchParams.delete("vecka");
    window.history.replaceState({}, "", url);
    renderWeek();
  }
});
weekShareButton.addEventListener("click", async () => {
  if (!availableWeeks[selectedWeek]) return;
  const url = new URL(window.location.href);
  url.searchParams.set("vecka", weekKey(availableWeeks[selectedWeek]));
  try {
    await navigator.clipboard.writeText(url.href);
    if (weekShareStatus) weekShareStatus.textContent = `Länk till vecka ${availableWeeks[selectedWeek].week} kopierad.`;
  } catch {
    if (weekShareStatus) weekShareStatus.textContent = "Kopiera adressen från webbläsarens adressfält.";
  }
});
refreshButton.addEventListener("click", () => { loadMenu(); loadWeather(); });
printButton.addEventListener("click", () => window.print());

const weatherStatus = $("#weather-status");
const weatherCurrent = $("#weather-current");
const weatherForecast = $("#weather-forecast");

async function loadWeather() {
  weatherStatus.className = "weather-status";
  weatherStatus.textContent = "Hämtar vädret…";
  try {
    const params = new URLSearchParams({latitude: "60.67800", longitude: "17.13183", timezone: "Europe/Stockholm", forecast_days: "5", current: "temperature_2m,apparent_temperature,weather_code,wind_speed_10m", daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"});
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {cache: "no-store"});
    if (!response.ok) throw new Error("Väderprognosen kunde inte hämtas just nu.");
    const data = await response.json();
    const labels = ["Klart","Mestadels klart","Växlande molnighet","Mulet","Dimma","Underkylt duggregn","Duggregn","Lätt regn","Regn","Kraftigt regn","Snöfall","Snöbyar","Åska"];
    const icons = ["☀️","🌤️","⛅","☁️","🌫️","🌧️","🌦️","🌦️","🌧️","🌧️","🌨️","🌨️","⛈️"];
    weatherCurrent.replaceChildren();
    const icon = document.createElement("span");
    icon.className = "current-weather-icon";
    icon.textContent = icons[Math.min(data.current.weather_code, icons.length - 1)] || "🌡️";
    const detail = document.createElement("div");
    detail.className = "current-weather-detail";
    const temp = document.createElement("strong"); temp.textContent = `${Math.round(data.current.temperature_2m)}°`;
    const desc = document.createElement("span"); desc.textContent = labels[Math.min(data.current.weather_code, labels.length - 1)] || "Väder";
    detail.append(temp, desc);
    weatherCurrent.append(icon, detail);

    weatherForecast.replaceChildren(...data.daily.time.map((day, index) => {
      const item = document.createElement("div");
      item.className = "forecast-day";
      const date = document.createElement("span");
      date.textContent = index === 0 ? "Idag" : new Intl.DateTimeFormat("sv-SE", {weekday: "short", timeZone: "Europe/Stockholm"}).format(new Date(`${day}T12:00:00`));
      const temps = document.createElement("span"); temps.className = "forecast-temps"; temps.textContent = `${Math.round(data.daily.temperature_2m_max[index])}° / ${Math.round(data.daily.temperature_2m_min[index])}°`;
      const rain = document.createElement("span"); rain.className = "forecast-rain"; rain.textContent = `Regn ${data.daily.precipitation_probability_max[index]}%`;
      item.append(date, temps, rain);
      return item;
    }));
    weatherStatus.textContent = `Femdagarsprognos · Uppdaterad ${new Intl.DateTimeFormat("sv-SE", {timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit"}).format(new Date())}`;
  } catch (error) {
    weatherStatus.className = "weather-status weather-error";
    weatherStatus.textContent = error.message;
  }
}

// Simple settings drawer
const settingsButton = $("#settings-button");
const settingsOverlay = $("#settings-panel");
const settingsClose = $(".settings-close") || $("#reset-settings");
function closeSettings() {
  settingsOverlay.classList.remove("open");
  settingsButton.setAttribute("aria-expanded", "false");
  settingsButton.focus();
}
settingsButton.addEventListener("click", () => {
  settingsOverlay.classList.add("open");
  settingsButton.setAttribute("aria-expanded", "true");
  $(".settings-close")?.focus();
});
settingsClose?.addEventListener("click", closeSettings);
settingsOverlay.addEventListener("click", (event) => { if (event.target === settingsOverlay) closeSettings(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && settingsOverlay.classList.contains("open")) closeSettings(); });

const resetSettings = $("#reset-settings");
resetSettings?.addEventListener("click", () => {
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-accent");
  document.body.removeAttribute("data-bg");
  localStorage.removeItem("nynasskolan-settings");
});

loadMenu();
loadWeather();
window.setInterval(loadMenu, 15 * 60 * 1000);
window.setInterval(loadWeather, 60 * 60 * 1000);
