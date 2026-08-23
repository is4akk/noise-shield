// ===== Noise Shield background service worker =====
// Generates decoy search traffic and decoy site visits to dilute
// tracker/advertiser profiles, on a randomized schedule.

const DEFAULT_SETTINGS = {
  noiseEnabled: true,
  fingerprintEnabled: true,
  minIntervalMinutes: 1,
  maxIntervalMinutes: 10,
  decoySearchesEnabled: true,
  decoyVisitsEnabled: true
};

const SEARCH_ENGINES = [
  (q) => `https://duckduckgo.com/html/?q=${encodeURIComponent(q)}`,
  (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  (q) => `https://search.brave.com/search?q=${encodeURIComponent(q)}`,
  (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`
];

// Broad, unrelated topic pool so generated "interest" noise doesn't
// cluster into a coherent (and therefore re-identifiable) profile.
const TOPIC_WORDS = [
  "sourdough starter troubleshooting", "vintage synthesizer repair", "alpine hiking gear",
  "ancient roman coins", "beekeeping for beginners", "electric car battery chemistry",
  "used pickup truck listings", "watercolor painting techniques", "home espresso setup",
  "medieval castle architecture", "freshwater aquarium fish", "budget travel Balkans",
  "3d printer nozzle clog fix", "houseplant propagation", "vinyl record grading",
  "cast iron skillet seasoning", "board game night ideas", "urban beekeeping laws",
  "marathon training plan", "used bookstore near me", "chess opening theory",
  "diy solar panel install", "knife sharpening stones", "camper van conversion",
  "wild mushroom foraging", "guitar pedal building", "letterpress printing supplies",
  "cheese making at home", "kayak fishing tips", "vintage camera lenses"
];

const DECOY_SITES = [
  "https://en.wikipedia.org/wiki/Special:Random",
  "https://www.reddit.com/r/all/",
  "https://news.ycombinator.com/",
  "https://www.bbc.com/news",
  "https://www.imdb.com/chart/top/",
  "https://www.goodreads.com/",
  "https://www.allrecipes.com/",
  "https://www.weather.gov/",
  "https://www.nationalgeographic.com/",
  "https://www.npr.org/",
  "https://www.theverge.com/",
  "https://www.cnet.com/",
  "https://www.buzzfeed.com/",
  "https://www.ted.com/talks",
  "https://www.tripadvisor.com/",
  "https://www.lonelyplanet.com/",
  "https://www.archdaily.com/",
  "https://www.artstation.com/",
  "https://www.behance.net/",
  "https://www.youtube.com/feed/trending",
  "https://www.twitch.tv/directory",
  "https://www.stackoverflow.com/",
  "https://www.medium.com/",
  "https://www.quora.com/",
  "https://www.khanacademy.org/",
  "https://www.coursera.org/",
  "https://www.edx.org/",
  "https://www.udemy.com/",
  "https://www.codecademy.com/",
  "https://www.amazon.com/"
];

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function getSettings() {
  const stored = await chrome.storage.local.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...stored };
}

async function fireDecoySearch() {
  const engine = pick(SEARCH_ENGINES);
  const query = pick(TOPIC_WORDS);
  const url = engine(query);
  try {
    // no-cors / background fetch — mimics a query without disrupting the user's tabs
    await fetch(url, { method: "GET", credentials: "omit", mode: "no-cors" });
    await logEvent(`decoy search: "${query}"`);
  } catch (e) {
    await logEvent(`decoy search failed: ${e.message}`);
  }
}

async function fireDecoyVisit() {
  const url = pick(DECOY_SITES);
  try {
    await fetch(url, { method: "GET", credentials: "omit", mode: "no-cors" });
    await logEvent(`decoy visit: ${url}`);
  } catch (e) {
    await logEvent(`decoy visit failed: ${e.message}`);
  }
}

async function logEvent(msg) {
  const { eventLog = [] } = await chrome.storage.local.get("eventLog");
  eventLog.unshift({ msg, ts: Date.now() });
  await chrome.storage.local.set({ eventLog: eventLog.slice(0, 50) });
}

async function scheduleNext() {
  const settings = await getSettings();
  const minutes = randomBetween(settings.minIntervalMinutes, settings.maxIntervalMinutes);
  await chrome.alarms.create("noiseTick", { delayInMinutes: minutes });
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== "noiseTick") return;
  const settings = await getSettings();
  if (settings.noiseEnabled) {
    if (settings.decoySearchesEnabled && Math.random() < 0.6) await fireDecoySearch();
    if (settings.decoyVisitsEnabled && Math.random() < 0.4) await fireDecoyVisit();
  }
  // Must be awaited: MV3 service workers can be torn down as soon as the
  // listener's promise settles, and an un-awaited scheduleNext() here would
  // sometimes get killed before chrome.alarms.create() actually ran —
  // silently ending the noise cycle for good (this was the "stopped working" bug).
  await scheduleNext();
});

chrome.runtime.onInstalled.addListener(async () => {
  const settings = await getSettings();
  await chrome.storage.local.set(settings);
  await scheduleNext();
});

chrome.runtime.onStartup.addListener(async () => {
  await scheduleNext();
});

// Safety net: if the alarm ever goes missing (e.g. it was dropped by the
// bug above on an older install, or cleared some other way), re-arm it the
// next time the service worker wakes up for any reason.
chrome.runtime.onMessage.addListener(() => {
  chrome.alarms.get("noiseTick", (alarm) => {
    if (!alarm) scheduleNext();
  });
});
