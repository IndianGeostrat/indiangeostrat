/**
 * INDIAN GEOSTRAT — FULL ZERO-TOUCH DAILY AUTOMATION (Code.gs)
 *
 * Pre-configured for your Google Drive "Newspaper" folder:
 *   ROOT_FOLDER_ID = 1U1QpLOE2BYQ7E00MIEyGSkva1Z5CxGCc
 *
 * What this script does automatically (no daily work needed):
 *   1. Web App (doGet): Serves live JSON mapping every date folder
 *      (YYYY / Month / "Month D, YYYY" / English, Bengali, Hindi)
 *      to your website automatically.
 *   2. ensureDailyFolders(): Automatically creates today + the next 7 days
 *      of Year / Month / Date / English, Bengali, Hindi folders in IST
 *      every midnight — works forever into 2027, 2028, and beyond!
 *   3. Optional syncToGitHub(): Automatically updates editions.json on
 *      IndianGeostrat/indiangeostrat (keeps all links before 2026-10-01 unchanged!).
 *      Just store GITHUB_TOKEN once in Project Settings -> Script Properties.
 *
 * ONE-TIME SETUP (2 minutes):
 *   1. Go to https://script.google.com -> New project -> paste this file.
 *   2. Click Deploy -> New deployment -> Web app (Execute as: Me, Access: Anyone).
 *   3. Copy the /exec URL into publish.html (Site Settings -> Apps Script URL)
 *      OR into CONFIG.DRIVE_FEED_URL in index.html.
 *   4. Run setupDailyAutomation() ONCE to enable automatic midnight IST folders
 *      (and optional hourly GitHub sync if GITHUB_TOKEN is set).
 */

const ROOT_FOLDER_ID = "1U1QpLOE2BYQ7E00MIEyGSkva1Z5CxGCc";
const PRESERVE_BEFORE_DATE = "2026-10-01"; // Never touch links before October 2026
const TIMEZONE = "Asia/Kolkata";
const DAYS_AHEAD_TO_CREATE = 7;
const CACHE_KEY = "ig_drive_feed_v3";
const CACHE_SECONDS = 300; // 5 minutes cache -> fast + stays well inside free quotas

const GITHUB_REPO = "IndianGeostrat/indiangeostrat";
const GITHUB_BRANCH = "main";
const GITHUB_PATH = "editions.json";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const MONTH_LOOKUP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12
};

const LANG_FOLDERS = [
  { name: "English", key: "eng" },
  { name: "Bengali", key: "ben" },
  { name: "Hindi",   key: "hin" }
];

// ============================================================
// 1. WEB APP ENDPOINT — LIVE DRIVE FEED FOR WEBSITE
// ============================================================
function doGet(e) {
  try {
    const force = e && e.parameter && e.parameter.fresh === "1";
    const cache = CacheService.getScriptCache();
    if (!force) {
      const cached = cache.get(CACHE_KEY);
      if (cached) {
        return ContentService.createTextOutput(cached).setMimeType(ContentService.MimeType.JSON);
      }
    }

    const editions = buildEditionsMap_();
    const payload = JSON.stringify({
      ok: true,
      schemaVersion: 2,
      updatedAt: new Date().toISOString(),
      rootFolderId: ROOT_FOLDER_ID,
      count: Object.keys(editions).length,
      editions: editions
    });
    if (payload.length < 95000) {
      cache.put(CACHE_KEY, payload, CACHE_SECONDS);
    }
    return ContentService.createTextOutput(payload).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function buildEditionsMap_() {
  const root = DriveApp.getFolderById(ROOT_FOLDER_ID);
  const editions = {};
  scanFolder_(root, 0, null, null, editions);
  return editions;
}

function scanFolder_(folder, depth, yearCtx, monthCtx, editions) {
  if (depth > 4) return;

  const subFolders = folder.getFolders();
  while (subFolders.hasNext()) {
    const sub = subFolders.next();
    const name = sub.getName().trim();

    // Check if this is a date folder (e.g. "December 19, 2026" or "19 December 2026")
    const parsedDate = parseDateFromName_(name, yearCtx, monthCtx);
    if (parsedDate) {
      // Keep links before October 2026 untouched in the website
      if (parsedDate < PRESERVE_BEFORE_DATE) continue;

      const details = inspectDayFolder_(sub);
      editions[parsedDate] = {
        url: sub.getUrl(),
        title: name,
        languages: details.languages,
        papers: details.papers,
        notes: details.fileCount > 0
          ? details.fileCount + " file(s) uploaded"
          : "Upload PDFs into English, Bengali, or Hindi folders"
      };
      continue;
    }

    // Otherwise check if Year folder ("2026", "2027", ...) or Month folder ("October", ...)
    const yearMatch = name.match(/^(20\d{2})$/);
    if (yearMatch) {
      scanFolder_(sub, depth + 1, Number(yearMatch[1]), null, editions);
      continue;
    }

    const nextMonth = parseMonthContext_(name, yearCtx);
    if (nextMonth) {
      scanFolder_(sub, depth + 1, nextMonth.year, nextMonth.month, editions);
      continue;
    }

    scanFolder_(sub, depth + 1, yearCtx, monthCtx, editions);
  }
}

function inspectDayFolder_(dayFolder) {
  const langs = [];
  const papers = {};
  let fileCount = 0;

  // Check language subfolders (English / Bengali / Hindi)
  const subs = dayFolder.getFolders();
  while (subs.hasNext()) {
    const sub = subs.next();
    const subName = sub.getName();
    const detected = detectLanguagesFromText_(subName);
    const subFiles = sub.getFiles();
    let hasFiles = false;
    while (subFiles.hasNext()) {
      subFiles.next();
      fileCount++;
      hasFiles = true;
    }
    if (detected.length) {
      detected.forEach(function (k) {
        if (!papers[k]) papers[k] = sub.getUrl();
        if (hasFiles || langs.indexOf(k) === -1) langs.push(k);
      });
    }
  }

  // Also check any PDFs dropped directly inside the day folder
  const directFiles = dayFolder.getFiles();
  while (directFiles.hasNext()) {
    const file = directFiles.next();
    fileCount++;
    const detected = detectLanguagesFromText_(file.getName());
    detected.forEach(function (k) {
      if (!papers[k]) papers[k] = file.getUrl();
      langs.push(k);
    });
  }

  const uniq = unique_(langs);
  return {
    languages: uniq.length ? uniq : ["eng", "ben", "hin"],
    papers: papers,
    fileCount: fileCount
  };
}

// ============================================================
// 2. AUTO-CREATE FUTURE YEAR / MONTH / DATE / LANGUAGE FOLDERS
// ============================================================
function ensureDailyFolders() {
  const root = DriveApp.getFolderById(ROOT_FOLDER_ID);
  const now = new Date();
  const created = [];

  for (let offset = 0; offset <= DAYS_AHEAD_TO_CREATE; offset++) {
    const dt = new Date(now.getTime() + offset * 86400000);
    const yearStr = Utilities.formatDate(dt, TIMEZONE, "yyyy");
    const monthIdx = Number(Utilities.formatDate(dt, TIMEZONE, "M")) - 1;
    const dayNum = Number(Utilities.formatDate(dt, TIMEZONE, "d"));
    const iso = Utilities.formatDate(dt, TIMEZONE, "yyyy-MM-dd");
    if (iso < PRESERVE_BEFORE_DATE) continue;

    const monthName = MONTH_NAMES[monthIdx];
    const dayFolderName = monthName + " " + dayNum + ", " + yearStr;

    const yearFolder = getOrCreateFolder_(root, yearStr);
    const monthFolder = getOrCreateFolder_(yearFolder, monthName);
    const dayFolder = getOrCreateFolder_(monthFolder, dayFolderName);

    LANG_FOLDERS.forEach(function (lang) {
      getOrCreateFolder_(dayFolder, lang.name);
    });
    created.push(iso);
  }

  CacheService.getScriptCache().remove(CACHE_KEY);
  Logger.log("Ensured folders for dates: " + created.join(", "));
  return created;
}

function getOrCreateFolder_(parent, name) {
  const iter = parent.getFoldersByName(name);
  if (iter.hasNext()) return iter.next();
  return parent.createFolder(name);
}

// ============================================================
// 3. OPTIONAL AUTO-COMMIT TO GITHUB editions.json (NO INVOLVEMENT)
//    Store GITHUB_TOKEN in Project Settings -> Script Properties
// ============================================================
function syncToGitHub() {
  const token = PropertiesService.getScriptProperties().getProperty("GITHUB_TOKEN");
  if (!token) {
    Logger.log("Skipped GitHub sync (no GITHUB_TOKEN set in Script Properties). Live Web App feed still works.");
    return;
  }

  ensureDailyFolders();
  const driveEditions = buildEditionsMap_();

  const apiUrl = "https://api.github.com/repos/" + GITHUB_REPO + "/contents/" + GITHUB_PATH;
  const headers = {
    Authorization: "Bearer " + token,
    Accept: "application/vnd.github+json"
  };

  const getRes = UrlFetchApp.fetch(apiUrl + "?ref=" + GITHUB_BRANCH, {
    method: "get",
    headers: headers,
    muteHttpExceptions: true
  });

  if (getRes.getResponseCode() !== 200) {
    throw new Error("GitHub GET failed: HTTP " + getRes.getResponseCode() + " " + getRes.getContentText());
  }

  const fileObj = JSON.parse(getRes.getContentText());
  const currentText = Utilities.newBlob(Utilities.base64Decode(fileObj.content.replace(/\s+/g, ""))).getDataAsString();
  const currentJson = JSON.parse(currentText);

  const merged = {};
  const existingEditions = currentJson.editions || {};
  Object.keys(existingEditions).forEach(function (k) {
    merged[k] = existingEditions[k];
  });

  // Only add/update dates >= 2026-10-01; pre-October links stay 100% unchanged!
  let changed = false;
  Object.keys(driveEditions).sort().forEach(function (k) {
    if (k < PRESERVE_BEFORE_DATE) return;
    const prev = JSON.stringify(merged[k] || null);
    const next = JSON.stringify(driveEditions[k]);
    if (prev !== next) {
      merged[k] = driveEditions[k];
      changed = true;
    }
  });

  if (!changed) {
    Logger.log("editions.json is already up to date.");
    return;
  }

  const sorted = {};
  Object.keys(merged).sort().forEach(function (k) { sorted[k] = merged[k]; });
  currentJson.schemaVersion = 2;
  currentJson.site = currentJson.site || {};
  currentJson.site.updatedAt = new Date().toISOString();
  currentJson.editions = sorted;

  const updatedText = JSON.stringify(currentJson, null, 2) + "\n";
  const todayIso = Utilities.formatDate(new Date(), TIMEZONE, "yyyy-MM-dd");

  const putRes = UrlFetchApp.fetch(apiUrl, {
    method: "put",
    contentType: "application/json",
    headers: headers,
    payload: JSON.stringify({
      message: "Auto-sync Drive newspaper folders (" + todayIso + ")",
      content: Utilities.base64Encode(Utilities.newBlob(updatedText, "application/json").getBytes()),
      sha: fileObj.sha,
      branch: GITHUB_BRANCH
    }),
    muteHttpExceptions: true
  });

  Logger.log("GitHub PUT status: " + putRes.getResponseCode());
}

// ============================================================
// 4. RUN THIS FUNCTION ONCE TO ACTIVATE AUTOMATIC TRIGGERS
// ============================================================
function setupDailyAutomation() {
  // Remove old duplicate triggers for these handlers
  ScriptApp.getProjectTriggers().forEach(function (t) {
    const fn = t.getHandlerFunction();
    if (fn === "ensureDailyFolders" || fn === "syncToGitHub") {
      ScriptApp.deleteTrigger(t);
    }
  });

  // Run immediately once so upcoming 7 days are created right away
  ensureDailyFolders();

  // Create future Year/Month/Date/English,Bengali,Hindi folders every midnight IST
  ScriptApp.newTrigger("ensureDailyFolders")
    .timeBased()
    .everyDays(1)
    .atHour(0)
    .inTimezone(TIMEZONE)
    .create();

  // If GITHUB_TOKEN is configured in Script Properties, also auto-update GitHub editions.json daily
  if (PropertiesService.getScriptProperties().getProperty("GITHUB_TOKEN")) {
    ScriptApp.newTrigger("syncToGitHub")
      .timeBased()
      .everyHours(6)
      .create();
    syncToGitHub();
  }

  Logger.log("Daily automation is ACTIVE!");
}

// ============================================================
// HELPERS
// ============================================================
function parseMonthContext_(name, yearCtx) {
  const lower = String(name).toLowerCase();
  const yearMatch = lower.match(/\b(20\d{2})\b/);
  const year = yearMatch ? Number(yearMatch[1]) : (yearCtx || Number(Utilities.formatDate(new Date(), TIMEZONE, "yyyy")));
  for (const key in MONTH_LOOKUP) {
    if (new RegExp("\\b" + key + "\\b", "i").test(lower)) {
      return { year: year, month: MONTH_LOOKUP[key] };
    }
  }
  return null;
}

function parseDateFromName_(name, yearCtx, monthCtx) {
  const s = String(name).trim();
  let m = s.match(/\b(20\d{2})[-_.\s](\d{1,2})[-_.\s](\d{1,2})\b/);
  if (m) return formatKey_(Number(m[1]), Number(m[2]), Number(m[3]));

  m = s.match(/\b(\d{1,2})[-_.\s](\d{1,2})[-_.\s](20\d{2})\b/);
  if (m) return formatKey_(Number(m[3]), Number(m[2]), Number(m[1]));

  m = s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)(?:,?\s+(20\d{2}))?\b/);
  if (m && MONTH_LOOKUP[m[2].toLowerCase()]) {
    const yr = m[3] ? Number(m[3]) : (yearCtx || Number(Utilities.formatDate(new Date(), TIMEZONE, "yyyy")));
    return formatKey_(yr, MONTH_LOOKUP[m[2].toLowerCase()], Number(m[1]));
  }

  m = s.match(/\b([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20\d{2}))?\b/);
  if (m && MONTH_LOOKUP[m[1].toLowerCase()]) {
    const yr = m[3] ? Number(m[3]) : (yearCtx || Number(Utilities.formatDate(new Date(), TIMEZONE, "yyyy")));
    return formatKey_(yr, MONTH_LOOKUP[m[1].toLowerCase()], Number(m[2]));
  }

  if (yearCtx && monthCtx && /^\d{1,2}$/.test(s)) {
    const day = Number(s);
    if (day >= 1 && day <= 31) return formatKey_(yearCtx, monthCtx, day);
  }
  return null;
}

function formatKey_(y, m, d) {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return y + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
}

function detectLanguagesFromText_(text) {
  const t = String(text).toLowerCase();
  const out = [];
  if (/\b(eng|english|hindu|express|times|telegraph|statesman|tribune|deccan)\b/.test(t)) out.push("eng");
  if (/\b(hin|hindi|dainik|jagran|bhaskar|amar|ujala|hindustan|navbharat|jansatta)\b/.test(t) || /[\u0900-\u097F]/.test(t)) out.push("hin");
  if (/\b(ben|bengali|bangla|anandabazar|bartaman|sangbad|ei samay|ganashakti|aajkaal)\b/.test(t) || /[\u0980-\u09FF]/.test(t)) out.push("ben");
  return unique_(out);
}

function unique_(arr) {
  return Array.from(new Set(arr));
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
