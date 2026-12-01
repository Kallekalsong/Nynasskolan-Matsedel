# Nynässkolan Matsedel - Persistent Project Memory

## Overview
Responsiv svensk matsedelssida för Nynässkolan i Gävle. Menyn hämtas automatiskt från Skolmatens RSS-flöde och publiceras via GitHub Pages.

**Public URL**: https://kallekalsong.github.io/Nynasskolan-Matsedel/

## Tech Stack
- **Client**: Vanilla JavaScript + DOM manipulation
- **Styling**: Custom CSS (styles.css)
- **Build**: Static site served from `index.html`
- **Deployment**: GitHub Pages (GitHub Actions CI/CD)
- **Data Format**: JSON (`data/menu.json`) served with cache-busting query params

## Architecture
### Client (`index.html`, `app.js`, `styles.css`, `assets/*`)
- Single HTML page loaded by all browsers
- `app.js` handles all client-side logic: menu rendering, weather API calls, week navigation
- Serves data from `data/menu.json` with cache-busting (`?t=Date.now()`)

### Data Pipeline
1. **Source**: Skolmaten RSS for Nynässkolan (https://skolmaten.se/api/4/rss/week/nynasskolan?locale=sv)
2. **Updater**: GitHub Actions workflow runs every hour via `scripts/fetch_menu.py`
3. **Storage**: Menu data saved to `data/menu.json` in repo
4. **Validation**: Tests run (`python -m unittest discover -s tests`) before deployment

### Deployment (GitHub Pages)
1. Push code to `main` branch
2. Configure Settings → Pages with GitHub Actions as source
3. Workflow "Uppdatera matsedel" populates menu data
4. Published URL appears in environment variable `github-pages`

## Key Features
1. **Matsedeln**: Weekly meal display with week navigation
2. **Weather Widget**: Open-Meteo API for current conditions + 5-day forecast (Gävle: 60.67800, 17.13183)
3. **Bus Schedule**: Week-based bus times from `index.html`
4. **School Calendar**: Gävle kommun holidays for 2026/2027 (update datumen annually)
5. **Week Sharing**: URL query param (`?vecka=2026-49`) + clipboard copy button
6. **Print/PDF**: "Skriv ut / PDF" button uses browser print dialog
7. **Accessibility**: High contrast mode support, keyboard navigation, ARIA labels

## Data Structure (`data/menu.json`)
```json
{
  "status": "ok",
  "school": "Nynässkolan",
  "year": 2026,
  "week": 49,
  "days": [...],
  "fetchedAt": "2026-11-30T11:46:51+00:00",
  "sourceUrl": "https://skolmaten.se/api/4/rss/week/nynasskolan?locale=sv",
  "weeks": [...],
  "weekFetchWarning": ""
}
```

Each day in `days` array contains:
- `date`: ISO date string (e.g., "2026-11-30")
- `meals`: Array of meal objects with `name` and optional `description`
- `cancelled`: Boolean for cancelled lunch service

## Weather Integration
- **Provider**: Open-Meteo public Forecast API (no API key required)
- **Location**: Gävle (Nynässkolan coordinates: 60.67800, 17.13183)
- **Update**: Every 60 seconds while page is open
- **Data**: Current temperature, weather code, wind speed + 5-day forecast
- **Fallback**: Shows error message if API unavailable

## Maintenance Commands
```bash
# Run tests before publishing
python -m unittest discover -s tests -v

# Update menu data manually (via GitHub Actions)
# Go to repo → Actions → "Uppdatera matsedel" → Run workflow

# Check git remotes
git remote -v
```

## Configuration Points
- **RSS URL & weeks ahead**: Edit `scripts/fetch_menu.py`
- **Appearance**: Modify `styles.css` and `index.html`
- **Bus schedule**: Update times in `index.html`
- **School year dates**: Refresh calendar for new academic year

## GitHub Repositories
Track changes via: `git remote -v` and `.git/config`

## Security Notes
- No secrets stored in repo or logs
- Client ID for Skolmaten API fetched dynamically at runtime (not persisted)
- Public RSS feed is the data source
- **Never commit personal data or API keys**

## Known Limitations
- Weather cache: 15-minute interval on client side
- Bus times are hardcoded in HTML (no dynamic fetching)
- School calendar needs manual update for new academic years
- GitHub Actions may run a few minutes late due to UTC scheduling
