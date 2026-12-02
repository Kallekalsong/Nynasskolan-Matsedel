// Initialize application - confirm script loaded successfully
console.log("app.js initializing...");

const DAY_NAMES = ["Söndag", "Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag"];
const MONTHS = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];

/* ============================================
   SCHOOL CALENDAR (Nynässkolan 2027)
   Datum från Gävle kommun: https://www.gavle.se/.../lokala-studiedagar-pa-de-kommunala-grundskolorna/
   Nynässkolan studiedagar: Torsdag 7 januari, Fredag 8 januari (2027)
   ============================================ */

const NYNAS_SKOLA_HOLIDAYS_2027 = [
  { date: "2027-01-07", dayOfWeek: "torsdag", label: "Torsdag 7 januari" },
  { date: "2027-01-08", dayOfWeek: "fredag", label: "Fredag 8 januari" }
];

// Generera helårskalender från vecka 41 till slutet av året
function generateSchoolCalendar(year) {
  const rows = [];
  
  // Starta med första dag i januari och iterera framåt för varje vecka
  let currentDate = new Date(year, 0, 1); // Januari 1
  
  while (currentDate.getFullYear() === year && currentDate.getDay() !== 0) { // Hoppa över söndagar
    const weekLabel = `${year}-W${String(
      Math.ceil((currentDate.getTime() - new Date(year, 0, 4).getTime() + 3 * 24 * 60 * 60 * 1000) / (7 * 24 * 60 * 60 * 1000))
    ).padStart(2, "0")}`;
    
    const dayNames = [];
    let minDay = new Date(currentDate), maxDay = new Date(currentDate);
    
    for (let d = 0; d < 7; d++) {
      const dateTemp = new Date(currentDate.getTime() + (d * 24 * 60 * 60 * 1000));
      maxDay = dateTemp;
      dayNames.push({
        full: dateTemp.toISOString().split("T")[0],
        short: `${dateTemp.getDate()} ${MONTHS[dateTemp.getMonth()]}`,
        dayOfWeek: DAY_NAMES[dateTemp.getDay()],
        weekNum: parseInt(weekLabel.split('-')[1])
      });
    }
    
    const description = dayNames.filter(d => d.dayOfWeek !== "söndag").map(d => {
      return `${d.short} (${d.full})`;
    }).join(", ");
    
    // Lägg till kalenderrad
    rows.push({
      weekNum: parseInt(weekLabel.split('-')[1]),
      from: minDay.toISOString().split("T")[0],
      to: maxDay.toISOString().split("T")[0],
      description: description + (description ? "" : " ")
    });
    
    currentDate.setDate(currentDate.getDate() + 7);
  }
  
  return rows;
}

const CALENDAR_ROWS = generateSchoolCalendar(2026);
CALENDAR_ROWS.push(...generateSchoolCalendar(2027));

// App state and settings
let currentWeek = null;
const URL_SEARCH_PARAM = new URLSearchParams(window.location.search);
const START_WEEK = URL_SEARCH_PARAM.get("vecka") ?? null;
if (START_WEEK) {
  const parsedStartWeek = parseInt(START_WEEK);
  if (!isNaN(parsedStartWeek)) {
    currentWeek = parsedStartWeek;
  }
}

const WEEKS_AHEAD = 24;
// Initiera veckolista
let weeks = [];
function getUpcomingWeeks() {
  const now = new Date();
  for (let weekNum = 0; weekNum < WEEKS_AHEAD + 1; weekNum++) {
    const date = new Date(now);
    date.setDate(date.getDate() + (weekNum * 7));
    const weekLabel = `${date.getFullYear()}-W${String(
      Math.ceil((date.getTime() - new Date(date.getFullYear(), 0, 4).getTime() + 3 * 24 * 60 * 60 * 1000) / (7 * 24 * 60 * 60 * 1000))
    ).padStart(2, "0")}`;
    weeks.push({
      weekNum: parseInt(weekLabel.split('-')[1]),
      dateStr: date.toISOString().split("T")[0]
    });
  }
}

// Hämta veckonummer för dagens datum
function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getDay() + 4;
  d.setUTCDate(d.getUTCDate() - (dayNum % 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

// Hämta matsedel för specifik vecka eller dagens datum om vecka inte finns
async function getMenu() {
  const now = new Date();
  const dayIndex = parseInt(String(now.getDay() - 1)); // Måndag = 0, Söndag = 6
  const weekNum = getWeekNumber(now);

  try {
    const response = await fetch(`./data/menu.json?t=${Date.now()}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Server svarade inte`);
    }
    const menuData = await response.json();
    if (menuData.year !== now.getFullYear()) {
      console.warn("Warning: JSON-data är från en annan skolutgång", menuData);
    }
    
    // Skapa veckolista baserat på hämtad data
    weeks = [];
    let startYear = menuData.year;
    let currentWeekNumber = null;

    if (menuData.weeks) {
      // Använd JSON-data direkt
      for (const item of menuData.weeks) {
        const dateObj = new Date(item.date);
        const year = dateObj.getFullYear();
        const weekNumItem = getWeekNumber(dateObj);
        
        if (!currentWeekNumber || currentWeekNumber > weekNumItem) {
          weeks.push({
            weekNum: item.week,
            dateStr: item.date,
            publishedAt: item.published_at
          });
          if (weekNumItem === weekNum) {
            currentWeekNumber = weekNumItem;
            startYear = year;
          }
        } else if (!currentWeekNumber || currentWeekNumber > weekNumItem && weekNumItem >= currentWeekNumber - 1) {
          weeks.push({
            weekNum: item.week,
            dateStr: item.date,
            publishedAt: item.published_at
          });
        }
      }
    } else if (menuData.days) {
      // Om inga veckor finns i JSON, skapa dem från days
      console.warn("Warning: weeks array saknas i JSON-data, skapar från dagarna");

      const today = new Date();
      const todayWeekNum = getWeekNumber(today);
      const startOfWeek = new Date(today);
      const dayOfWeek = today.getDay(); // 0 = söndag
      startOfWeek.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

      for (let d = 0; d <= 6; d++) {
        const dateTemp = new Date(startOfWeek);
        dateTemp.setDate(startOfWeek.getDate() + d);
        
        // Hitta dag i menuData.days baserat på datum
        const dayObj = menuData.days.find(day => day.date === dateTemp.toISOString().split("T")[0]);
        if (!dayObj) continue;

        const weekNumDay = getWeekNumber(dateTemp);
        
        if (weekNumDay > currentWeekNumber - 1) {
          weeks.push({
            weekNum: weekNumDay,
            dateStr: dateTemp.toISOString().split("T")[0],
            publishedAt: null
          });
          
          // Skapa dagens matsedeldata och lägg till i currentWeek
          if (currentWeek === weekNumDay) {
            const days = [
              { date: dayObj.date, meals: [{ name: "Frukost", description: dayObj.breakfast }], cancelled: !!dayObj.cancelled },
              { date: dayObj.date, meals: [{ name: "Lunch", description: dayObj.lunch }], cancelled: !!dayObj.cancelled }
            ];
            currentWeek = {
              year: startYear,
              week: weekNumDay,
              date: dateTemp.toISOString().split("T")[0],
              meals: days,
              fetchedAt: menuData.fetchedAt,
              sourceUrl: menuData.sourceUrl,
              weeks: [] // Tom array om inga veckor finns i JSON-data
            };
          } else if (weekNumDay === todayWeekNum) {
            const days = [
              { date: dayObj.date, meals: [{ name: "Frukost", description: dayObj.breakfast }], cancelled: !!dayObj.cancelled },
              { date: dayObj.date, meals: [{ name: "Lunch", description: dayObj.lunch }], cancelled: !!dayObj.cancelled }
            ];
            currentWeek = {
              year: startYear,
              week: weekNumDay,
              date: dateTemp.toISOString().split("T")[0],
              meals: days,
              fetchedAt: menuData.fetchedAt,
              sourceUrl: menuData.sourceUrl,
              weeks: [] // Tom array om inga veckor finns i JSON-data
            };
          }
        }
      }
    } else {
      console.warn("Warning: Inga days eller weeks-array hittades");
    }

    return currentWeek;
  } catch (err) {
    console.error("Fehler vid hämtning av matsedel:", err.message);
    
    // Returnera en falsk men gynnad vecka med dagens datum om felet är tillfällig
    if (menuData.status === "ok") {
      try {
        const todayStr = new Date().toISOString().split("T")[0];
        currentWeek = {
          year: menuData.year,
          week: null,
          date: todayStr,
          meals: [
            { date: todayStr, meals: [{ name: "Frukost", description: "Felsökning..." }], cancelled: false },
            { date: todayStr, meals: [{ name: "Lunch", description: "Felsökning..." }], cancelled: false }
          ],
          fetchedAt: menuData.fetchedAt,
          sourceUrl: menuData.sourceUrl,
          weeks: [] // Tom array om inga veckor finns i JSON-data
        };
      } catch (e) {
        console.error("Fehler vid skapande av fallback-vecka:", e);
      }
    } else {
      throw err;
    }
  }
}

// Hämta väder för Gävle från Open-Meteo API
async function getWeather() {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=60.67800&longitude=17.13183&current=temperature_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,rain_sum&temperature_unit=celsius&wind_speed_unit=kmh&windscale=no&timezone=Europe%2FStockholm&forecast_days=5";
  
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Weather API svarade inte`);
    }
    return await response.json();
  } catch (err) {
    console.error("Fehler vid hämtning av väder:", err.message);
    return null;
  }
}

// Rendera matsedel för vecka
async function renderMenu(weekData) {
  const menuGrid = document.getElementById("menu-grid");
  
  if (!weekData || !weekData.meals || weekData.meals.length === 0) {
    menuGrid.innerHTML = '<span class="loading-message">Hämtar senaste matsedeln…</span>';
    return;
  }

  const today = new Date();
  const daysToShow = [];

  for (const mealGroup of weekData.meals) {
    if (!mealGroup.date || !mealGroup.meals || mealGroup.meals.length === 0) continue;

    // Parseera datum till objekt
    const dateObj = new Date(mealGroup.date);
    
    // Kontrollera om detta är idag
    const isToday = today.toDateString() === dateObj.toDateString();
    
    // Lägg till dag i visningslista
    daysToShow.push({
      date: mealGroup.date,
      meals: mealGroup.meals
    });
  }

  // Sortera dagar efter datum (från morgondag förbi)
  daysToShow.sort((a, b) => new Date(a.date) - new Date(b.date));

  // Om det finns idag, lägg till idag först
  const todayEntry = daysToShow.find(d => d.date === today.toISOString().split("T")[0]);
  if (todayEntry) {
    daysToShow.shift(); // Ta bort från ordlista
    daysToShow.unshift(todayEntry); // Lägg till i början
  } else {
    // Om det inte finns idag, lägg till en tom entry för idag
    daysToShow.unshift({
      date: today.toISOString().split("T")[0],
      meals: [{ date: today.toISOString().split("T")[0], meals: [] }]
    });
  }

  // Rendera vardag i matsedel
  const menuContainer = document.createElement("div");
  daysToShow.forEach(day => {
    const dayDiv = document.createElement("div");
    dayDiv.className = "menu-day";
    
    // Datumrubrik
    const dateHeader = document.createElement("div");
    dateHeader.className = "menu-date-header";
    dateHeader.innerHTML = `<strong>${day.date}</strong>`;
    dayDiv.appendChild(dateHeader);

    // Matvaror för denna dag
    day.meals.forEach(meal => {
      const mealDiv = document.createElement("div");
      mealDiv.className = "meal-item";
      
      if (meal.cancelled) {
        mealDiv.innerHTML = `<span class="cancelled-text">😔 Lunch ställs in</span>`;
      } else {
        mealDiv.innerHTML = `
          <span class="meal-name">${meal.meals[0].name}</span>
          ${meal.meals[0].description ? `<span class="meal-description">${meal.meals[0].description}</span>` : ''}
        `;
      }

      dayDiv.appendChild(mealDiv);
    });

    menuContainer.appendChild(dayDiv);
  });

  menuGrid.innerHTML = "";
  menuGrid.appendChild(menuContainer);
}

// Rendera kalendern
function renderCalendar() {
  const calendarBody = document.getElementById("calendar-body");
  
  // Hitta alla helgdagar och frilägen från JSON-data
  const holidays = [
    ...NYNAS_SKOLA_HOLIDAYS_2027,
    ...(CALENDAR_ROWS || []).filter(row => row.description).map(row => ({
      year: row.weekNum.substring(0, 4),
      date: row.from + "-01", // Starta med första dagen i perioden
      dayOfWeek: "torsdag",
      label: row.description
    }))
  ];

  calendarBody.innerHTML = "";

  for (const holiday of holidays) {
    const row = document.createElement("tr");
    
    const weekCell = document.createElement("td");
    weekCell.textContent = holiday.year + "-W??"; // Veckonummer behöver beräknas
    
    const fromCell = document.createElement("td");
    fromCell.textContent = holiday.date;

    const toCell = document.createElement("td");
    toCell.textContent = holiday.date;

    const descCell = document.createElement("td");
    descCell.textContent = holiday.label || "";

    row.appendChild(weekCell);
    row.appendChild(fromCell);
    row.appendChild(toCell);
    row.appendChild(descCell);

    calendarBody.appendChild(row);
  }
}

// Rendera väder
async function renderWeather(weatherData) {
  const weatherStatus = document.getElementById("weather-status");
  const weatherCurrent = document.getElementById("weather-current");
  const weatherForecast = document.getElementById("weather-forecast");

  if (!weatherData) {
    weatherStatus.textContent = "⚠️ Väderinfo: Ingen data från API";
    weatherCurrent.innerHTML = "<p>Väderdata kunde inte laddas</p>";
    return;
  }

  const current = weatherData.current;
  const daily = weatherData.daily;

  // Växelväderbeskrivning
  function getWeatherDescription(code) {
    const codes = {
      0: "Klar", 1: "Delvis molnigt", 2: "Molnigt", 3: "Tungt molnigt", 45: "Dunst",
      48: "Dunsta", 51: "Finregn", 53: "Lätt regn", 55: "Tyngre regn", 61: "Regn",
      63: "Mellersta regnet", 65: "Starka regnstänk", 71: "Snöflingor", 73: "Kornsnö",
      75: "Byar snö", 77: "Snöblandning", 80: "Regnsnöt", 81: "Mellersta regnsnöet",
      82: "Hård snö", 85: "Överskottsregn", 86: "Hårt regn och kornsnö", 95: "Virusvarning",
      96: "Raderhållning", 99: "Nisselbyar"
    };

    const key = Object.keys(codes).find(k => code >= parseInt(k));
    return key ? codes[key] : `Väderkod ${code}`;
  }

  // Aktuellt väder
  weatherCurrent.innerHTML = `
    <h3>Just nu:</h3>
    <p>Temperatur: ${current.temperature_2m}°C</p>
    <p>Vädertyp: ${getWeatherDescription(current.weather_code)}</p>
    <p>Vind: ${current.wind_speed_10m} km/h</p>
  `;

  // Veckoförutsägelse
  const forecastHtml = [];
  for (let i = 0; i < Math.min(5, daily.weather_code.length); i++) {
    const date = new Date(daily.time[i]);
    const dateStr = date.toLocaleDateString("sv-SE", { weekday: "short", day: "numeric", month: "short" });
    forecastHtml.push(`
      <div class="forecast-day">
        <strong>${dateStr}</strong> - ${getWeatherDescription(daily.weather_code[i])}
        <br>Mina/Måx: ${daily.temperature_2m_min[i]}°C / ${daily.temperature_2m_max[i]}°C
      </div>
    `);
  }

  weatherForecast.innerHTML = `<h3>Nästa 5 dagar:</h3><ul>${forecastHtml.join("")}</ul>`;
}

// Huvudinitiering
document.addEventListener("DOMContentLoaded", async () => {
  // Kontrollera om vi har startvecka
  if (currentWeek) {
    console.log(`Vecka ${currentWeek} vald som start`);
  }

  // Hämta matsedel, väder och kalender data
  try {
    const weekData = await getMenu();
    const weatherData = await getWeather();

    // Rendera alla sektioner
    renderMenu(weekData);
    renderCalendar();
    renderWeather(weatherData);

    // Uppdatera uppdateringstidpunkt i footer
    document.getElementById("last-updated").textContent = 
      `Sidans inlägg publicerad senast: ${new Date().toLocaleString("sv-SE")}`;

  } catch (err) {
    console.error("Huvudfel vid initiering:", err.message);
    
    // Visa felmeddelande till användaren
    const menuGrid = document.getElementById("menu-grid");
    menuGrid.innerHTML = `<span class="error-message">Fehler: Kunde inte ladda matsedeln. Försök igen senare.</span>`;
  }

  // Lägg till evenemang för veckoknappar
  const previousWeekBtn = document.getElementById("previous-week");
  const nextWeekBtn = document.getElementById("next-week");
  
  if (previousWeekBtn && nextWeekBtn) {
    previousWeekBtn.addEventListener("click", () => navigateWeek(-1));
    nextWeekBtn.addEventListener("click", () => navigateWeek(1));
  }

  // Lägg till evenemang för veckaväljare
  const weekSelect = document.getElementById("week-select");
  if (weekSelect) {
    populateWeekSelect();
    weekSelect.addEventListener("change", (e) => {
      const weekNum = parseInt(e.target.value);
      navigateToWeek(weekNum);
    });
  }

  // Konfigurerar veckokopieringsdel
  const shareButton = document.getElementById("week-share-button");
  if (shareButton) {
    shareButton.addEventListener("click", copyWeekLink);
  }

  // Konfigurerar uppdateringsknapp
  const refreshButton = document.getElementById("refresh-button");
  if (refreshButton) {
    refreshButton.addEventListener("click", async () => {
      await loadFreshMenu();
    });
  }

  // Konfigurerar skrivet/PDF-knapp
  const printButton = document.getElementById("print-button");
  if (printButton) {
    printButton.addEventListener("click", () => window.print());
  }

  // Konfigurerar inställningsknappen
  const settingsButton = document.getElementById("settings-button");
  const settingsPanel = document.getElementById("settings-panel");
  
  if (settingsButton && settingsPanel) {
    settingsButton.addEventListener("click", toggleSettings);
    
    // Dölj panel om den redan är öppen på sidan
    if (!settingsPanel.classList.contains("hidden")) {
      toggleSettings();
    }
  }

  function navigateWeek(delta) {
    const newWeek = currentWeek + delta;
    navigateToWeek(newWeek);
  }

  function navigateToWeek(weekNum) {
    // Försök att hämta matsedel för den nya veckan
    fetch(`./data/menu.json?t=${Date.now()}`)
      .then(async response => {
        if (!response.ok) throw new Error("Server svarade inte");
        const menuData = await response.json();
        
        // Beräkna veckonummer baserat på datum i JSON-data
        let targetWeek = null;
        
        for (const weekItem of menuData.weeks || []) {
          if (weekItem.week === weekNum) {
            targetWeek = { year: menuData.year, week: weekItem.week };
            break;
          }
        }
        
        // Om veckan inte finns i JSON-data, använd dagens datum
        if (!targetWeek && !menuData.weeks) {
          const todayStr = new Date().toISOString().split("T")[0];
          targetWeek = { year: menuData.year, week: null };
          
          // Skapa matsedeldata för idag
          currentWeek = {
            year: menuData.year,
            week: null,
            date: todayStr,
            meals: [
              { date: todayStr, meals: [{ name: "Frukost", description: "Veckans lunch..." }], cancelled: false },
              { date: todayStr, meals: [{ name: "Lunch", description: "Veckans lunch..." }], cancelled: false }
            ],
            fetchedAt: menuData.fetchedAt,
            sourceUrl: menuData.sourceUrl,
            weeks: []
          };
        } else {
          // Använd veckans data för att rendera matsedel
          const weekItem = menuData.weeks.find(w => w.week === weekNum);
          if (weekItem) {
            const dateObj = new Date(weekItem.date);
            currentWeek = {
              year: menuData.year,
              week: weekItem.week,
              date: weekItem.date,
              meals: [
                { date: weekItem.date, meals: [{ name: "Frukost", description: weekItem.meals.breakfast }], cancelled: !!weekItem.cancelled },
                { date: weekItem.date, meals: [{ name: "Lunch", description: weekItem.meals.lunch }], cancelled: !!weekItem.cancelled }
              ],
              fetchedAt: menuData.fetchedAt,
              sourceUrl: menuData.sourceUrl,
              weeks: []
            };
          }
        }
        
        renderMenu(currentWeek);
      })
      .catch(err => {
        console.error("Fehler vid navigering till vecka:", err.message);
        const menuGrid = document.getElementById("menu-grid");
        menuGrid.innerHTML = `<span class="error-message">Fejl: Kunde inte ladda matsedeln för vecka ${weekNum}. Försök igen senare.</span>`;
      });
  }

  function populateWeekSelect() {
    const select = document.getElementById("week-select");
    select.innerHTML = "";
    
    // Filtrera veckor baserat på inställningar (kompakt vy, visning av framtida veckor)
    let filteredWeeks = weeks;
    
    if (!document.getElementById("show-weeks").checked || !document.getElementById("hide-past-weeks").checked) {
      // Använd alla veckor
      filteredWeeks = weeks.filter(week => {
        const date = new Date(week.dateStr);
        return date.getTime() <= new Date().getTime();
      });
    } else if (document.getElementById("hide-past-weeks").checked) {
      // Visa bara framtida veckor
      filteredWeeks = weeks.filter(week => {
        const date = new Date(week.dateStr);
        return date.getTime() > new Date().getTime();
      });
    }

    for (const week of filteredWeeks) {
      const option = document.createElement("option");
      option.value = week.weekNum;
      option.textContent = `Vecka ${week.weekNum} (${week.dateStr.substring(0, 10)})`;
      select.appendChild(option);
    }

    // Välj nuvarande vecka eller vald vecka
    if (currentWeek) {
      const currentOption = select.querySelector(`option[value="${currentWeek.weekNum || ""}"]`);
      if (currentOption) {
        currentOption.selected = true;
      }
    }
  }

  function toggleSettings() {
    const settingsPanel = document.getElementById("settings-panel");
    settingsPanel.classList.toggle("hidden");
    
    if (!settingsPanel.classList.contains("hidden")) {
      settingsPanel.style.setProperty("display", "flex", "!important");
      // Försök att ladda sparade inställningar
      const savedSettings = JSON.parse(localStorage.getItem("meal-settings") || "{}");
      
      if (savedSettings.showWeeks) {
        document.getElementById("show-weeks").checked = true;
      } else {
        document.getElementById("show-weeks").checked = false;
      }

      if (savedSettings.hidePastWeeks !== undefined) {
        document.getElementById("hide-past-weeks").checked = savedSettings.hidePastWeeks;
      }

      if (savedSettings.compactViews) {
        document.getElementById("compact-views").checked = true;
        applyCompactView();
      } else {
        document.getElementById("compact-views").checked = false;
      }

      if (savedSettings.hideWeekNumbers) {
        document.getElementById("hide-week-numbers").checked = true;
      } else {
        document.getElementById("hide-week-numbers").checked = false;
      }

      if (savedSettings.showUpcomingWeeks) {
        document.getElementById("show-upcoming-weeks").checked = true;
      } else {
        document.getElementById("show-upcoming-weeks").checked = false;
      }
      
      applySettings();
    } else {
      // Spara inställningar när panelen stängs
      saveSettings();
    }
  }

  function applyCompactView() {
    const menuContainer = document.querySelector(".menu-grid .loading-message")?.nextElementSibling;
    if (menuContainer) {
      // Applicera kompakt stilar till matsedeln
      menuContainer.style.setProperty("--line-height", "1.2");
      menuContainer.style.setProperty("--font-size", "0.9em");
      
      // Dölj laddningsmeddelande om det finns
      const loadingMessage = document.querySelector(".loading-message");
      if (loadingMessage) {
        loadingMessage.classList.add("hidden");
      }
    }
  }

  function applySettings() {
    // Här är vi kan applicera alla spara inställningar till UI
  }

  function saveSettings() {
    const settings = {
      showWeeks: document.getElementById("show-weeks").checked,
      hidePastWeeks: document.getElementById("hide-past-weeks").checked,
      compactViews: document.getElementById("compact-views").checked,
      hideWeekNumbers: document.getElementById("hide-week-numbers").checked,
      showUpcomingWeeks: document.getElementById("show-upcoming-weeks").checked
    };

    localStorage.setItem("meal-settings", JSON.stringify(settings));
  }

  // Ladda sparade inställningar när sidan laddas
  const savedSettings = JSON.parse(localStorage.getItem("meal-settings") || "{}");
  if (savedSettings) {
    document.getElementById("show-weeks").checked = savedSettings.showWeeks ?? true;
    document.getElementById("hide-past-weeks").checked = savedSettings.hidePastWeeks ?? true;
    document.getElementById("compact-views").checked = savedSettings.compactViews ?? false;
    document.getElementById("hide-week-numbers").checked = savedSettings.hideWeekNumbers ?? false;
    document.getElementById("show-upcoming-weeks").checked = savedSettings.showUpcomingWeeks ?? false;
  }

  // Hämta veckanummer för dagens datum och validera kalendern
  const weekNum = getWeekNumber(new Date());
  console.log(`Nuvarande datum: ${new Date().toLocaleDateString("sv-SE")}, Vecka: ${weekNum}`);

  // Försök att ladda matsedel data direkt för dagens vecka om JSON-data är tillgänglig
  fetch("./data/menu.json?t=" + Date.now())
    .then(response => response.json())
    .then(menuData => {
      console.log("Matsedelsdata uppdaterad:", menuData);
      
      if (menuData.status === "ok") {
        // Använd dagens datum om veckanummer inte finns i JSON-data
        const todayStr = new Date().toISOString().split("T")[0];
        
        currentWeek = {
          year: menuData.year,
          week: null,
          date: todayStr,
          meals: [
            { date: todayStr, meals: [{ name: "Frukost", description: menuData.days?.[0]?.breakfast || "Information" }], cancelled: !!menuData.days?.[0]?.cancelled },
            { date: todayStr, meals: [{ name: "Lunch", description: menuData.days?.[1]?.lunch || "Information" }], cancelled: !!menuData.days?.[1]?.cancelled }
          ],
          fetchedAt: menuData.fetchedAt,
          sourceUrl: menuData.sourceUrl,
          weeks: [] // Tom array om inga veckor finns i JSON-data
        };

        renderMenu(currentWeek);
        
        // Om det finns en startvecka, navigera dit
        if (START_WEEK && START_WEEK !== null) {
          navigateToWeek(parseInt(START_WEEK));
        }
      } else {
        console.warn("Varning: matsedeldata har fel status:", menuData.status);
      }
    })
    .catch(err => {
      console.error("Fehler vid hämtning av matsedelsdata:", err.message);
      
      // Visa standardmeddelande om felet
      const menuGrid = document.getElementById("menu-grid");
      menuGrid.innerHTML = `<span class="error-message">Fehler: Kunde inte ladda matsedeln. Försök igen senare.</span>`;
    });

  // Konfigurerar veckodelning av knappen
  function copyWeekLink() {
    const currentUrl = window.location.href.split("?")[0];
    const urlObj = new URL(window.location.href);
    
    if (!currentWeek) {
      document.getElementById("week-share-status").textContent = "Veckolänk kunde inte genereras";
      return;
    }

    // Lägg till veckonummer i URL-parametrar om de saknas
    const params = new URLSearchParams(urlObj.search);
    
    if (currentWeek.week !== null && !params.has("vecka")) {
      urlObj.searchParams.set("vecka", currentWeek.week.toString());
    }

    const shareUrl = urlObj.href;
    navigator.clipboard.writeText(shareUrl).then(() => {
      document.getElementById("week-share-status").textContent = 
        "Veckolänk kopierad! Öppen länken i en ny flik för att dela med vänner.";
      
      // Dölj delningsstatus efter 3 sekunder
      setTimeout(() => {
        document.getElementById("week-share-status").classList.add("hidden");
      }, 3000);
    }).catch(err => {
      console.error("Kunde inte kopiera länk:", err);
      document.getElementById("week-share-status").textContent = "Länken kunde inte kopieras till urklipp";
    });
  }

  function loadFreshMenu() {
    fetch("./data/menu.json?t=" + Date.now())
      .then(response => response.json())
      .then(menuData => {
        console.log("Matsedel uppdaterad:", menuData);
        
        if (menuData.status === "ok") {
          const todayStr = new Date().toISOString().split("T")[0];
          
          currentWeek = {
            year: menuData.year,
            week: null,
            date: todayStr,
            meals: [
              { date: todayStr, meals: [{ name: "Frukost", description: menuData.days?.[0]?.breakfast || "Information" }], cancelled: !!menuData.days?.[0]?.cancelled },
              { date: todayStr, meals: [{ name: "Lunch", description: menuData.days?.[1]?.lunch || "Information" }], cancelled: !!menuData.days?.[1]?.cancelled }
            ],
            fetchedAt: menuData.fetchedAt,
            sourceUrl: menuData.sourceUrl,
            weeks: [] // Tom array om inga veckor finns i JSON-data
          };

          renderMenu(currentWeek);
          
          // Uppdatera kalendern också
          const holidays = [
            ...NYNAS_SKOLA_HOLIDAYS_2027,
            ...(CALENDAR_ROWS || []).filter(row => row.description).map(row => ({
              year: row.weekNum.substring(0, 4),
              date: row.from + "-01", // Starta med första dagen i perioden
              dayOfWeek: "torsdag",
              label: row.description
            }))
          ];

          const calendarBody = document.getElementById("calendar-body");
          calendarBody.innerHTML = "";

          for (const holiday of holidays) {
            const row = document.createElement("tr");
            
            const weekCell = document.createElement("td");
            weekCell.textContent = holiday.year + "-W??"; // Veckonummer behöver beräknas
            
            const fromCell = document.createElement("td");
            fromCell.textContent = holiday.date;

            const toCell = document.createElement("td");
            toCell.textContent = holiday.date;

            const descCell = document.createElement("td");
            descCell.textContent = holiday.label || "";

            row.appendChild(weekCell);
            row.appendChild(fromCell);
            row.appendChild(toCell);
            row.appendChild(descCell);

            calendarBody.appendChild(row);
          }

          // Rendera kalendern
          renderCalendar();
        }
      })
      .catch(err => {
        console.error("Fehler vid uppdatering av matsedel:", err.message);
      });
  }

  // Visa veckodelningsstatus om länken redan innehåller en startvecka
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has("vecka") && !START_WEEK) {
    const weekNum = parseInt(urlParams.get("vecka"));
    if (!isNaN(weekNum)) {
      navigateToWeek(weekNum);
    }
    
    // Kopiera länken till urklipp automatiskt
    setTimeout(() => {
      copyWeekLink();
    }, 500);
  }
});
