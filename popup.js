const fields = [
  "noiseEnabled",
  "fingerprintEnabled",
  "decoySearchesEnabled",
  "decoyVisitsEnabled"
];

async function load() {
  const settings = await chrome.storage.local.get({
    noiseEnabled: true,
    fingerprintEnabled: true,
    decoySearchesEnabled: true,
    decoyVisitsEnabled: true,
    minIntervalMinutes: 4,
    maxIntervalMinutes: 12,
    eventLog: []
  });

  for (const field of fields) {
    document.getElementById(field).checked = settings[field];
  }
  document.getElementById("minInterval").value = settings.minIntervalMinutes;
  document.getElementById("maxInterval").value = settings.maxIntervalMinutes;

  renderLog(settings.eventLog);
}

function renderLog(eventLog) {
  const list = document.getElementById("eventLog");
  list.innerHTML = "";
  if (!eventLog.length) {
    const li = document.createElement("li");
    li.textContent = "No activity yet.";
    list.appendChild(li);
    return;
  }
  for (const entry of eventLog.slice(0, 10)) {
    const li = document.createElement("li");
    const time = new Date(entry.ts).toLocaleTimeString();
    li.textContent = `${time} — ${entry.msg}`;
    list.appendChild(li);
  }
}

function attachListeners() {
  for (const field of fields) {
    document.getElementById(field).addEventListener("change", (e) => {
      chrome.storage.local.set({ [field]: e.target.checked });
    });
  }

  document.getElementById("minInterval").addEventListener("change", (e) => {
    chrome.storage.local.set({ minIntervalMinutes: Number(e.target.value) });
  });
  document.getElementById("maxInterval").addEventListener("change", (e) => {
    chrome.storage.local.set({ maxIntervalMinutes: Number(e.target.value) });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  load();
  attachListeners();
});
