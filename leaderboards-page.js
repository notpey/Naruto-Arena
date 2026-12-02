(function () {
  var PROFILE_LOOKUP_KEY = "narutoProfileLookupUser";

  var CATEGORIES = {
    ladder: { title: "PLAYER LEVELS", key: "topPlayerLevels", unit: "Level", nameKey: "username" },
    streak: { title: "CURRENT STREAK", key: "topCurrentStreaks", unit: "streak", nameKey: "username" },
    wins: { title: "WINS", key: "topWins", unit: "wins", nameKey: "username" },
    highest: { title: "HIGHEST STREAK", key: "topHighestStreaks", unit: "streak", nameKey: "username" },
    clans: { title: "CLAN LEVELS", key: "topClanLevels", unit: "Level", nameKey: "clanName" }
  };

  var board = document.getElementById("lb-board");
  var bigTitle = document.getElementById("lb-bigtitle");
  var searchInput = document.getElementById("lb-search-input");
  var cats = Array.prototype.slice.call(document.querySelectorAll(".lb-cat"));

  var state = { category: "ladder", query: "", boards: null, loaded: false, failed: false };


  function profileLink(username) {
    var a = document.createElement("a");
    a.href = "profile.html";
    a.textContent = username || "Unknown";
    a.addEventListener("click", function () {
      try { sessionStorage.setItem(PROFILE_LOOKUP_KEY, String(username || "").trim().slice(0, 64)); } catch (e) {}
    });
    return a;
  }
  function clanLink(clanName) {
    var a = document.createElement("a");
    var safe = String(clanName || "").trim();
    a.href = safe ? "clanprofile.html?clan=" + encodeURIComponent(safe) : "clanprofile.html";
    a.textContent = clanName || "Unknown";
    return a;
  }

  function render() {
    if (!board) return;
    var cat = CATEGORIES[state.category];
    if (bigTitle) bigTitle.textContent = cat.title;
    if (searchInput) {
      var noun = cat.nameKey === "clanName" ? "clans" : "players";
      searchInput.placeholder = "Search " + noun;
      searchInput.setAttribute("aria-label", "Search " + noun);
    }

    var boards = state.boards || {};
    var allEntries = Array.isArray(boards[cat.key]) ? boards[cat.key] : [];
    var entries = allEntries;

    var q = state.query.trim().toLowerCase();
    if (q) {
      entries = entries.filter(function (entry) { return String(entry[cat.nameKey] || "").toLowerCase().indexOf(q) !== -1; });
    }

    board.innerHTML = "";

    if (!state.loaded) {
      board.innerHTML = '<div class="lb-board-empty">Loading rankings…</div>';
      return;
    }
    if (state.failed) {
      board.innerHTML = '<div class="lb-board-empty">Unable to load rankings right now.</div>';
      return;
    }
    if (!entries.length) {
      board.innerHTML = '<div class="lb-board-empty">' + (q ? "No matching rankings." : "No rankings in this category yet.") + '</div>';
      return;
    }

    entries.forEach(function (entry) {
      var rank = allEntries.indexOf(entry) + 1;
      var row = document.createElement("div");
      row.className = "lb-standing-row";
      var place = document.createElement("span");
      place.className = "lb-standing-rank";
      place.textContent = String(rank).padStart(2, "0");
      var name = document.createElement("span");
      name.className = "lb-standing-name";
      name.appendChild(cat.nameKey === "clanName" ? clanLink(entry.clanName) : profileLink(entry.username));
      var value = document.createElement("span");
      value.className = "lb-standing-value";
      value.textContent = cat.unit === "Level"
        ? "Level " + (Number(entry.value) || 0).toLocaleString()
        : (Number(entry.value) || 0).toLocaleString() + " " + cat.unit;
      row.appendChild(place);
      row.appendChild(name);
      row.appendChild(value);
      board.appendChild(row);
    });
  }

  // ── tab wiring ──────────────────────────────────────────
  cats.forEach(function (btn) {
    btn.addEventListener("click", function () {
      cats.forEach(function (b) { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      state.category = btn.getAttribute("data-cat");
      board.setAttribute("aria-labelledby", btn.id);
      state.query = "";
      if (searchInput) searchInput.value = "";
      render();
    });
    btn.addEventListener("keydown", function (event) {
      var index = cats.indexOf(btn);
      var next = event.key === "ArrowRight" ? (index + 1) % cats.length
        : event.key === "ArrowLeft" ? (index - 1 + cats.length) % cats.length
        : event.key === "Home" ? 0 : event.key === "End" ? cats.length - 1 : -1;
      if (next < 0) return;
      event.preventDefault();
      cats[next].focus();
      cats[next].click();
    });
  });
  if (searchInput) {
    searchInput.addEventListener("input", function () { state.query = searchInput.value || ""; render(); });
  }

  // ── Clan Ladder (dedicated section) ──────────────────────
  var clanBoard = document.getElementById("lb-clanboard");
  function renderClanLadder() {
    if (!clanBoard) return;
    if (!state.loaded) { clanBoard.innerHTML = '<div class="lb-clan-empty">Loading clan rankings…</div>'; return; }
    if (state.failed) { clanBoard.innerHTML = '<div class="lb-clan-empty">Clan rankings are unavailable right now.</div>'; return; }
    var clans = (state.boards && Array.isArray(state.boards.topClanLevels)) ? state.boards.topClanLevels : [];
    clanBoard.innerHTML = "";
    if (!clans.length) {
      clanBoard.innerHTML = '<div class="lb-clan-empty">No clan rankings yet — clans appear here once they start playing clan ladder games.</div>';
      return;
    }
    clans.forEach(function (c, i) {
      var rank = i + 1;
      var row = document.createElement("div");
      row.className = "lb-clan-row" + (rank <= 3 ? " r" + rank : "");
      var rk = document.createElement("div");
      rk.className = "lb-clan-rank";
      rk.textContent = rank;
      var name = document.createElement("div");
      name.className = "lb-clan-name";
      name.appendChild(clanLink(c.clanName));
      var meta = document.createElement("div");
      meta.className = "lb-clan-meta";
      meta.textContent = "Level " + (Number(c.value) || 1) + (c.members ? " · " + c.members + " member" + (c.members === 1 ? "" : "s") : "");
      row.appendChild(rk); row.appendChild(name); row.appendChild(meta);
      clanBoard.appendChild(row);
    });
  }

  // ── data load ───────────────────────────────────────────
  fetch("/api/leaderboards/sidebar", { credentials: "same-origin" })
    .then(function (res) { return res.ok ? res.json() : Promise.reject(new Error("bad status")); })
    .then(function (data) {
      state.boards = (data && data.leaderboards) ? data.leaderboards : {};
      state.loaded = true;
      render();
      renderClanLadder();
    })
    .catch(function () {
      state.loaded = true;
      state.failed = true;
      render();
      renderClanLadder();
    });

  render();
  renderClanLadder();
})();
