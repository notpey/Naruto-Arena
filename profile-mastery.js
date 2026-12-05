// Profile page: Character Mastery overview for the player being viewed.
// The server works out every level and total; this page only sorts, filters and draws them.
(function () {
  "use strict";
  var section = document.getElementById("profile-mastery");
  if (!section) return;

  var totalEl = document.getElementById("profile-mastery-total");
  var countEl = document.getElementById("profile-mastery-count");
  var maxEl = document.getElementById("profile-mastery-max");
  var sortEl = document.getElementById("profile-mastery-sort");
  var filterEl = document.getElementById("profile-mastery-filter");
  var listEl = document.getElementById("profile-mastery-list");
  var emptyEl = document.getElementById("profile-mastery-empty");
  var FALLBACK_FACE = "deadcharacter-remaster.png?v=2";

  var state = { username: "", data: null, request: 0 };

  function formatNumber(value) {
    return Math.max(0, Number(value) || 0).toLocaleString("en-US");
  }

  function fillLevelFilter(levels) {
    var current = filterEl.value;
    filterEl.textContent = "";
    var all = document.createElement("option");
    all.value = "";
    all.textContent = "All levels";
    filterEl.appendChild(all);
    levels.slice().reverse().forEach(function (level, reversedIndex) {
      var index = levels.length - 1 - reversedIndex;
      var option = document.createElement("option");
      option.value = String(index);
      option.textContent = "Mastery " + level.numeral + " — " + level.name;
      filterEl.appendChild(option);
    });
    filterEl.value = current;
    if (filterEl.value !== current) filterEl.value = "";
  }

  function sortRows(rows) {
    var mode = sortEl.value;
    var byName = function (a, b) { return String(a.name).localeCompare(String(b.name)); };
    return rows.slice().sort(function (a, b) {
      if (mode === "xp-asc") return a.xp - b.xp || byName(a, b);
      if (mode === "level") return b.level - a.level || b.xp - a.xp || byName(a, b);
      if (mode === "name") return byName(a, b);
      return b.xp - a.xp || byName(a, b);
    });
  }

  function renderRow(entry) {
    var row = document.createElement("li");
    row.className = "profile-mastery-row";
    var face = document.createElement("img");
    face.alt = "";
    face.loading = "lazy";
    face.addEventListener("error", function onError() {
      face.removeEventListener("error", onError);
      face.src = FALLBACK_FACE;
    });
    face.src = (window.localCharacterImage && window.localCharacterImage(entry.facePicture)) || entry.facePicture || FALLBACK_FACE;

    var body = document.createElement("div");
    body.className = "profile-mastery-body";
    var name = document.createElement("span");
    name.className = "profile-mastery-name";
    name.textContent = entry.name;

    var meta = document.createElement("span");
    meta.className = "profile-mastery-meta";
    var level = document.createElement("strong");
    level.textContent = entry.label;
    var xp = document.createElement("span");
    xp.textContent = entry.maxed || !entry.next
      ? formatNumber(entry.xp) + " XP · Max"
      : formatNumber(entry.xp) + " / " + formatNumber(entry.next.xp) + " XP";
    meta.append(level, xp);

    var bar = document.createElement("span");
    bar.className = "profile-mastery-bar";
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", entry.name + " mastery progress");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", "100");
    var progress = Math.max(0, Math.min(1, Number(entry.progress) || 0));
    bar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    var fill = document.createElement("span");
    fill.style.width = (progress * 100).toFixed(1) + "%";
    bar.appendChild(fill);

    body.append(name, meta, bar);
    row.append(face, body);
    return row;
  }

  function render() {
    var data = state.data;
    if (!data || !data.enabled) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    var top = data.levels.length - 1;
    totalEl.textContent = formatNumber(data.totals.xp);
    countEl.textContent = formatNumber(data.totals.charactersWithProgress);
    maxEl.textContent = formatNumber(data.totals.maxed);
    var maxLabel = maxEl.parentElement && maxEl.parentElement.querySelector("dt");
    if (maxLabel) maxLabel.textContent = "At Mastery " + data.levels[top].numeral;

    var filter = filterEl.value;
    var rows = sortRows(data.characters.filter(function (entry) {
      return filter === "" || String(entry.level) === filter;
    }));
    listEl.textContent = "";
    rows.forEach(function (entry) { listEl.appendChild(renderRow(entry)); });

    emptyEl.hidden = rows.length > 0;
    emptyEl.textContent = data.characters.length
      ? "No characters at this mastery level."
      : data.username + " has no Character Mastery yet. Mastery XP is earned by every character on the team in ladder and quick battles.";
  }

  async function load(username) {
    var request = ++state.request;
    state.username = username;
    try {
      var response = await window.ArenaSession.fetch("/api/users/" + encodeURIComponent(username) + "/mastery", {
        credentials: "same-origin",
        cache: "no-store"
      });
      var data = await response.json().catch(function () { return null; });
      if (request !== state.request) return;
      state.data = response.ok && data && data.ok ? data : null;
      if (state.data) fillLevelFilter(state.data.levels);
    } catch (error) {
      if (request !== state.request) return;
      state.data = null;
    }
    render();
  }

  document.addEventListener("arena:profile-shown", function (event) {
    var username = event.detail && event.detail.username ? String(event.detail.username) : "";
    if (!username) {
      section.hidden = true;
      return;
    }
    if (username === state.username && state.data) return;
    load(username);
  });
  sortEl.addEventListener("change", render);
  filterEl.addEventListener("change", render);
})();
