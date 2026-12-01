// ACP Statistics page: live online list, 30-day trends, supporters and character results.
// The server computes every number; this page draws them.
(function () {
  "use strict";
  var root = document.getElementById("statistics");
  if (!root) return;

  var ONLINE_REFRESH_MS = 5000;
  var OVERVIEW_REFRESH_MS = 60000;
  var SMALL_SAMPLE = 20;
  var TIER_LABELS = { genin: "Genin", chunin: "Chunin", jonin: "Jonin", sannin: "Sannin", kage: "Kage" };
  var ROLE_LABELS = { admin: "Admin", global_moderator: "Global mod", moderator: "Moderator" };
  var FALLBACK_AVATAR = "found-remaster.png";

  var $ = function (selector) { return root.querySelector(selector); };
  var figuresEl = $("[data-stats-figures]");
  var errorEl = $("[data-stats-error]");
  var updatedEl = $("[data-stats-updated]");
  var onlinePanel = $("[data-online-panel]");
  var onlineFilter = $("[data-online-filter]");
  var charRows = $("[data-char-rows]");
  var charTable = $("[data-char-table]");
  var charMessage = $("[data-char-message]");
  var charNote = $("[data-characters-note]");

  var state = {
    overview: null,
    online: [],
    onlineFilter: "all",
    characters: null,
    charMode: "ladder",
    charPeriod: "reset",
    charBots: false,
    charSearch: "",
    sort: { key: "picks", dir: "desc" },
    lastUpdated: null
  };

  // ---------- helpers ----------

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function svg(tag, attrs) {
    var node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    return node;
  }

  function icon(paths) {
    var node = svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", "class": "ap-where-icon" });
    paths.forEach(function (d) { node.appendChild(svg("path", { d: d })); });
    return node;
  }

  function fetchJson(url, options) {
    var request = window.ArenaSession ? window.ArenaSession.fetch : fetch;
    return request(url, Object.assign({ credentials: "same-origin", cache: "no-store" }, options || {})).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error((data && data.error) || "Request failed.");
        return data;
      });
    });
  }

  function fmt(value) {
    return Math.max(0, Math.round(Number(value) || 0)).toLocaleString("en-US");
  }

  function compact(value) {
    var n = Number(value) || 0;
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
    if (n >= 1e4) return Math.round(n / 1e3) + "K";
    return fmt(n);
  }

  function shortDate(key) {
    var date = new Date(key + "T00:00:00Z");
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  }

  function duration(fromIso) {
    var minutes = Math.max(0, Math.round((Date.now() - new Date(fromIso).getTime()) / 60000));
    if (minutes < 1) return "just now";
    if (minutes < 60) return minutes + " min";
    var hours = Math.floor(minutes / 60);
    return hours + " h " + (minutes % 60) + " min";
  }

  function showError(message) {
    errorEl.textContent = message || "";
    errorEl.hidden = !message;
  }

  function markUpdated() {
    state.lastUpdated = new Date();
    updatedEl.textContent = "";
    var dot = el("span", "ap-dot is-online");
    dot.setAttribute("aria-hidden", "true");
    updatedEl.appendChild(dot);
    updatedEl.appendChild(document.createTextNode("Live · updated " + state.lastUpdated.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })));
  }

  // ---------- figures ----------

  function renderFigures(data) {
    var accounts = data.accounts || {};
    var activity = data.activity || {};
    var battles = data.battles || {};
    var supporters = data.supporters || {};
    var tiers = (supporters.byTier || []).filter(function (row) { return row.count > 0; })
      .map(function (row) { return row.count + " " + TIER_LABELS[row.tier]; });
    var figures = [
      { label: "Online now", value: state.online.length, note: "in the last " + (data.onlineWindowMinutes || 3) + " minutes", live: true },
      { label: "Active today", value: activity.active24h, note: fmt(activity.active7d) + " this week" },
      { label: "New accounts this week", value: accounts.new7d, note: fmt(accounts.new24h) + " today · " + fmt(accounts.new30d) + " in 30 days" },
      { label: "Total accounts", value: accounts.total, note: "since launch" },
      { label: "Battles today", value: battles.today, note: fmt(battles.last7d) + " this week" },
      { label: "Supporters", value: supporters.total, note: tiers.length ? tiers.join(" · ") : "none yet" }
    ];
    figuresEl.innerHTML = "";
    figures.forEach(function (figure) {
      var wrap = el("div", "ap-figure" + (figure.live ? " is-live" : ""));
      wrap.appendChild(el("dt", "", figure.label));
      var dd = el("dd");
      if (figure.live) {
        var dot = el("span", "ap-dot" + (figure.value ? " is-online" : ""));
        dot.setAttribute("aria-hidden", "true");
        dd.appendChild(dot);
        dd.setAttribute("data-online-figure", "");
      }
      dd.appendChild(document.createTextNode(fmt(figure.value)));
      wrap.appendChild(dd);
      var note = el("span", "ap-figure-note", figure.note);
      wrap.appendChild(note);
      figuresEl.appendChild(wrap);
    });
  }

  function updateOnlineFigure() {
    var dd = figuresEl.querySelector("[data-online-figure]");
    if (!dd) return;
    dd.lastChild.textContent = fmt(state.online.length);
    dd.firstChild.className = "ap-dot" + (state.online.length ? " is-online" : "");
  }

  // ---------- online list ----------

  var WHERE_ICONS = {
    battle: ["M14.5 17.5 3 6V3h3l11.5 11.5", "M13 19l6-6", "M16 16l4 4", "M19 21l2-2"],
    searching: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "M21 21l-4.3-4.3"],
    tower: ["M6 21V9l6-5 6 5v12", "M10 21v-5h4v5", "M3 21h18"],
    menu: ["M4 6h16", "M4 12h16", "M4 18h10"],
    website: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M3 12h18", "M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"]
  };

  function bucket(entry) {
    if (entry.activity === "battle") return "battle";
    if (entry.activity === "searching") return "searching";
    if (entry.activity === "menu") return "menu";
    return "other";
  }

  function renderOnline() {
    var counts = { all: state.online.length, battle: 0, searching: 0, menu: 0, other: 0 };
    state.online.forEach(function (entry) { counts[bucket(entry)] += 1; });
    onlineFilter.querySelectorAll("[data-count]").forEach(function (node) {
      node.textContent = String(counts[node.getAttribute("data-count")] || 0);
    });
    onlineFilter.querySelectorAll("button").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-filter") === state.onlineFilter));
    });
    updateOnlineFigure();

    var shown = state.online.filter(function (entry) {
      return state.onlineFilter === "all" || bucket(entry) === state.onlineFilter;
    }).sort(function (a, b) {
      var order = { battle: 0, searching: 1, menu: 2, other: 3 };
      return (order[bucket(a)] - order[bucket(b)]) || a.username.localeCompare(b.username);
    });

    onlinePanel.innerHTML = "";
    if (!shown.length) {
      var empty = el("div", "ap-empty");
      empty.appendChild(el("strong", "", state.online.length ? "Nobody here right now" : "Nobody is online"));
      empty.appendChild(document.createTextNode(state.online.length
        ? "Pick “Everyone” to see the " + fmt(state.online.length) + " people who are online."
        : "Players appear here the moment they open the game or the website."));
      onlinePanel.appendChild(empty);
      return;
    }
    var list = el("ul", "ap-online-list");
    shown.forEach(function (entry) {
      var item = el("li");
      var row = el("a", "ap-online-row");
      row.href = "playeraccounts.html?user=" + encodeURIComponent(entry.username);
      row.setAttribute("aria-label", entry.username + ", " + entry.where + (entry.detail ? " " + entry.detail : "") + ". Open their account.");

      var who = el("span", "ap-who");
      var avatar = el("img", "ap-avatar");
      avatar.alt = "";
      avatar.loading = "lazy";
      avatar.src = entry.avatarUrl || FALLBACK_AVATAR;
      avatar.addEventListener("error", function () { avatar.src = FALLBACK_AVATAR; });
      who.appendChild(avatar);
      var text = el("span", "ap-who-text");
      text.appendChild(el("span", "ap-who-name", entry.username));
      var sub = el("span", "ap-who-sub");
      sub.appendChild(el("span", "", "Level " + entry.level + (entry.rank ? " · " + entry.rank : "")));
      if (entry.clan) sub.appendChild(el("span", "", "· " + entry.clan));
      if (ROLE_LABELS[entry.role]) sub.appendChild(el("span", "ap-badge is-staff", ROLE_LABELS[entry.role]));
      if (TIER_LABELS[entry.supporterTier]) sub.appendChild(el("span", "ap-badge is-supporter", TIER_LABELS[entry.supporterTier]));
      text.appendChild(sub);
      who.appendChild(text);
      row.appendChild(who);

      var kind = entry.activity === "battle" ? "battle" : entry.activity === "searching" ? "searching"
        : entry.activity === "tower" ? "tower" : entry.activity === "menu" ? "menu" : "website";
      var where = el("span", "ap-where is-" + kind);
      where.appendChild(icon(WHERE_ICONS[kind]));
      var whereText = el("span", "ap-where-text");
      whereText.appendChild(el("span", "ap-where-label", entry.where || "Online"));
      if (entry.detail) whereText.appendChild(el("span", "ap-where-detail", entry.detail));
      where.appendChild(whereText);
      row.appendChild(where);

      var since = el("span", "ap-online-since", duration(entry.onlineSince));
      since.title = "Online since " + new Date(entry.onlineSince).toLocaleTimeString("en-US");
      row.appendChild(since);
      item.appendChild(row);
      list.appendChild(item);
    });
    onlinePanel.appendChild(list);
  }

  onlineFilter.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-filter]");
    if (!button) return;
    state.onlineFilter = button.getAttribute("data-filter");
    renderOnline();
  });

  // ---------- charts ----------

  function niceMax(value) {
    if (value <= 4) return 4;
    var magnitude = Math.pow(10, Math.floor(Math.log10(value)));
    var steps = [1, 2, 2.5, 5, 10];
    for (var i = 0; i < steps.length; i += 1) {
      if (steps[i] * magnitude >= value) return steps[i] * magnitude;
    }
    return 10 * magnitude;
  }

  // One series, one hue: a column per day, today highlighted, a tooltip on hover and focus.
  function columnChart(container, days, noun) {
    container.innerHTML = "";
    var width = 560;
    var height = 210;
    var pad = { top: 10, right: 6, bottom: 26, left: 34 };
    var plotW = width - pad.left - pad.right;
    var plotH = height - pad.top - pad.bottom;
    var max = niceMax(Math.max.apply(null, days.map(function (d) { return d.count; }).concat([1])));
    var chart = svg("svg", { viewBox: "0 0 " + width + " " + height, role: "img",
      "aria-label": noun + " per day for the last " + days.length + " days" });
    [0, 0.5, 1].forEach(function (fraction) {
      var y = pad.top + plotH - plotH * fraction;
      chart.appendChild(svg("line", { "class": fraction === 0 ? "ap-axis" : "ap-grid", x1: pad.left, x2: width - pad.right, y1: y, y2: y }));
      var tick = svg("text", { "class": "ap-tick", x: pad.left - 8, y: y + 4, "text-anchor": "end" });
      tick.textContent = compact(max * fraction);
      chart.appendChild(tick);
    });
    var band = plotW / days.length;
    var barW = Math.min(14, Math.max(3, band - 2));
    var tooltip = el("div", "ap-tooltip");
    tooltip.hidden = true;
    days.forEach(function (day, index) {
      var h = max ? (day.count / max) * plotH : 0;
      var x = pad.left + index * band + (band - barW) / 2;
      var y = pad.top + plotH - h;
      var isToday = index === days.length - 1;
      var hit = svg("rect", { "class": "ap-hit", x: pad.left + index * band, y: pad.top, width: band, height: plotH, tabindex: "0",
        "aria-label": shortDate(day.date) + ": " + fmt(day.count) + " " + noun.toLowerCase() });
      // A column with a value gets a rounded top and a square base; zero draws a hairline stub.
      var r = Math.min(4, barW / 2, h);
      var path = h > 0
        ? "M" + x + "," + (y + h) + "V" + (y + r) + "Q" + x + "," + y + " " + (x + r) + "," + y + "H" + (x + barW - r) + "Q" + (x + barW) + "," + y + " " + (x + barW) + "," + (y + r) + "V" + (y + h) + "Z"
        : "M" + x + "," + (pad.top + plotH - 1) + "h" + barW + "v1h-" + barW + "Z";
      var bar = svg("path", { "class": "ap-bar" + (isToday ? " is-today" : ""), d: path });
      var show = function () {
        tooltip.innerHTML = "";
        tooltip.appendChild(el("strong", "", fmt(day.count)));
        tooltip.appendChild(el("span", "", noun + " · " + (isToday ? "today" : shortDate(day.date))));
        var box = container.getBoundingClientRect();
        var scale = box.width / width;
        tooltip.style.left = ((pad.left + index * band + band / 2) * scale) + "px";
        tooltip.style.top = (y * scale) + "px";
        tooltip.hidden = false;
      };
      var hide = function () { tooltip.hidden = true; };
      hit.addEventListener("pointerenter", show);
      hit.addEventListener("pointerleave", hide);
      hit.addEventListener("focus", show);
      hit.addEventListener("blur", hide);
      chart.appendChild(hit);
      chart.appendChild(bar);
      // Weekly date ticks, skipping any that would crowd the "Today" label.
      if ((index % 7 === 0 && days.length - 1 - index >= 4) || isToday) {
        var label = svg("text", { "class": "ap-tick", x: pad.left + index * band + band / 2, y: height - 8, "text-anchor": isToday ? "end" : "middle" });
        label.textContent = isToday ? "Today" : shortDate(day.date);
        chart.appendChild(label);
      }
    });
    container.appendChild(chart);
    container.appendChild(tooltip);
    container.appendChild(tableView(["Day", noun], days.slice().reverse().map(function (day) { return [shortDate(day.date), fmt(day.count)]; })));
  }

  // Every chart has its numbers as a plain table one click away.
  function tableView(headers, rows) {
    var details = el("details", "ap-table-toggle");
    details.appendChild(el("summary", "", "Show as a table"));
    var table = el("table", "ap-table");
    var head = el("tr");
    headers.forEach(function (header, index) {
      var th = el("th", index ? "is-num" : "");
      th.appendChild(el("span", "", header));
      head.appendChild(th);
    });
    var thead = el("thead");
    thead.appendChild(head);
    table.appendChild(thead);
    var body = el("tbody");
    rows.forEach(function (row) {
      var tr = el("tr");
      row.forEach(function (cell, index) { tr.appendChild(el("td", index ? "is-num" : "", cell)); });
      body.appendChild(tr);
    });
    table.appendChild(body);
    var wrap = el("div", "ap-table-wrap");
    wrap.style.maxHeight = "260px";
    wrap.style.marginTop = "8px";
    wrap.appendChild(table);
    details.appendChild(wrap);
    return details;
  }

  // Ranked horizontal bars, one hue, value at the end.
  function rankedBars(container, rows) {
    container.innerHTML = "";
    var max = Math.max.apply(null, rows.map(function (row) { return row.value; }).concat([1]));
    var list = el("ul", "ap-bars");
    rows.forEach(function (row) {
      var item = el("li");
      item.appendChild(el("span", "ap-bars-name", row.name));
      var track = el("span", "ap-bars-track");
      var fill = el("span", "ap-bars-fill");
      fill.style.display = "block";
      fill.style.width = row.value ? Math.max(1, (row.value / max) * 100) + "%" : "0";
      if (!row.value) fill.classList.add("is-zero");
      track.appendChild(fill);
      item.appendChild(track);
      item.appendChild(el("span", "ap-bars-value", fmt(row.value)));
      if (row.title) item.title = row.title;
      list.appendChild(item);
    });
    container.appendChild(list);
  }

  function renderTrends(data) {
    var accounts = data.accounts || {};
    var battles = data.battles || {};
    var supporters = data.supporters || {};
    $("[data-accounts-sub]").textContent = fmt(accounts.new30d) + " new accounts in 30 days.";
    var lengthNote = battles.averageLengthMinutes != null ? " Quick and ladder battles last " + battles.averageLengthMinutes + " minutes on average." : "";
    $("[data-battles-sub]").textContent = fmt(battles.last30d) + " player battles in 30 days." + lengthNote;
    columnChart($("[data-chart='accounts']"), accounts.perDay || [], "New accounts");
    columnChart($("[data-chart='battles']"), battles.perDay || [], "Battles");

    var modes = (battles.byMode || []);
    if (modes.length) {
      rankedBars($("[data-modes]"), modes.map(function (row) {
        var bot = row.vsBot ? fmt(row.vsBot) + " against the Game Bot. " : "";
        return { name: row.label, value: row.count, title: bot + fmt(row.surrendered) + " ended in a surrender." };
      }));
      var surrender = battles.surrenderShare != null ? " " + battles.surrenderShare + "% of player battles ended in a surrender." : "";
      $("[data-modes-sub]").textContent = "Finished in the last 30 days, Tower included." + surrender;
    } else {
      $("[data-modes]").innerHTML = "";
      $("[data-modes]").appendChild(el("p", "ap-message", "No battles finished in the last 30 days."));
    }

    rankedBars($("[data-supporters]"), (supporters.byTier || []).map(function (row) {
      return { name: TIER_LABELS[row.tier] || row.tier, value: row.count };
    }));
    $("[data-supporters-sub]").textContent = supporters.total
      ? fmt(supporters.total) + (supporters.total === 1 ? " supporter. " : " supporters. ") + "Players hold " + fmt(supporters.bloodHeld) +
        " unspent Blood and own " + fmt(supporters.skinsOwned) + (supporters.skinsOwned === 1 ? " skin." : " skins.")
      : "No supporters yet. Set a player's tier in Player Accounts.";
  }

  // ---------- characters ----------

  function sortValue(row, key) {
    if (key === "name") return row.name.toLowerCase();
    if (key === "winRate") return row.winRate == null ? -1 : row.winRate;
    return Number(row[key]) || 0;
  }

  function renderCharacters() {
    var data = state.characters;
    charTable.querySelectorAll("th[data-sort]").forEach(function (th) {
      if (th.getAttribute("data-sort") === state.sort.key) th.setAttribute("aria-sort", state.sort.dir === "asc" ? "ascending" : "descending");
      else th.removeAttribute("aria-sort");
    });
    if (!data) return;
    var query = state.charSearch.trim().toLowerCase();
    var rows = data.characters.filter(function (row) { return !query || row.name.toLowerCase().indexOf(query) !== -1; });
    rows.sort(function (a, b) {
      var av = sortValue(a, state.sort.key);
      var bv = sortValue(b, state.sort.key);
      var result = av < bv ? -1 : av > bv ? 1 : 0;
      if (state.sort.dir === "desc") result = -result;
      return result || a.name.localeCompare(b.name);
    });
    charRows.innerHTML = "";
    if (!rows.length) {
      var tr = el("tr");
      var td = el("td");
      td.colSpan = 6;
      var empty = el("div", "ap-empty");
      empty.appendChild(el("strong", "", query ? "No character matches “" + state.charSearch + "”" : "No battles in this sample yet"));
      if (!query) empty.appendChild(document.createTextNode("Try another mode or a longer time period."));
      td.appendChild(empty);
      tr.appendChild(td);
      charRows.appendChild(tr);
      return;
    }
    rows.forEach(function (row) {
      var tr = el("tr", row.retired ? "is-retired" : "");
      var nameCell = el("td");
      var who = el("span", "ap-who");
      var face = el("img", "ap-avatar");
      face.alt = "";
      face.loading = "lazy";
      face.src = window.localCharacterImage ? window.localCharacterImage(row.facePicture) : row.facePicture;
      who.appendChild(face);
      var name = el("span", "ap-who-text");
      name.appendChild(el("span", "ap-who-name", row.name));
      if (row.retired) name.appendChild(el("span", "ap-who-sub", "Retired"));
      // On a phone the Wins, Losses and Pick rate columns fold into this line.
      name.appendChild(el("span", "ap-who-sub ap-phone-only", fmt(row.wins) + "–" + fmt(row.losses) + " · picked " + row.pickRate.toFixed(1) + "%"));
      who.appendChild(name);
      nameCell.appendChild(who);
      tr.appendChild(nameCell);
      tr.appendChild(el("td", "is-num", fmt(row.picks)));
      tr.appendChild(el("td", "is-num ap-hide-phone", row.pickRate.toFixed(1) + "%"));
      tr.appendChild(el("td", "is-num ap-hide-phone", fmt(row.wins)));
      tr.appendChild(el("td", "is-num ap-hide-phone", fmt(row.losses)));
      var rateCell = el("td", "is-num");
      if (row.winRate == null) {
        rateCell.appendChild(el("span", "ap-small-sample", "No results"));
      } else {
        var rate = el("span", "ap-rate");
        if (row.wins + row.losses < SMALL_SAMPLE) {
          rate.classList.add("is-small-sample");
          rate.title = "Fewer than " + SMALL_SAMPLE + " finished battles: this rate can still swing a lot.";
        }
        var track = el("span", "ap-rate-track");
        track.setAttribute("aria-hidden", "true");
        var fill = el("span", "ap-rate-fill");
        fill.style.width = row.winRate + "%";
        track.appendChild(fill);
        track.appendChild(el("span", "ap-rate-mid"));
        rate.appendChild(track);
        rate.appendChild(el("strong", "num", row.winRate.toFixed(1) + "%"));
        rateCell.appendChild(rate);
      }
      tr.appendChild(rateCell);
      charRows.appendChild(tr);
    });
  }

  function describeSample(data) {
    var modeText = { ladder: "ladder", quick: "quick", private: "private", war: "clan war", all: "player" }[data.mode] + " battles";
    var period = data.period === "reset"
      ? (data.resetAt ? "since the new sample started on " + new Date(data.resetAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "since launch (no new sample started yet)")
      : data.period === "all" ? "of all time" : "in the last " + data.period + " days";
    return fmt(data.battles) + " " + modeText + " " + period + (data.includeBots ? ", Game Bot games included" : "") +
      ". Pick rate is the share of teams that brought the character. The line on each win-rate bar marks 50%; faded bars have fewer than " + SMALL_SAMPLE + " results, so they can still swing a lot.";
  }

  function loadCharacters() {
    charRows.parentNode.classList.add("ap-stale");
    var url = "/api/admin/statistics/characters?mode=" + encodeURIComponent(state.charMode) +
      "&period=" + encodeURIComponent(state.charPeriod) + (state.charBots ? "&bots=1" : "");
    return fetchJson(url).then(function (data) {
      state.characters = data;
      charNote.textContent = describeSample(data);
      charMessage.textContent = "";
      charMessage.className = "ap-message";
      renderCharacters();
    }).catch(function (error) {
      charMessage.textContent = error.message || "Character statistics could not be loaded.";
      charMessage.className = "ap-message is-error";
    }).then(function () {
      charRows.parentNode.classList.remove("ap-stale");
    });
  }

  $("[data-char-mode]").addEventListener("click", function (event) {
    var button = event.target.closest("button[data-mode]");
    if (!button) return;
    state.charMode = button.getAttribute("data-mode");
    $("[data-char-mode]").querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b === button));
    });
    loadCharacters();
  });
  $("[data-char-period]").addEventListener("change", function (event) {
    state.charPeriod = event.target.value;
    loadCharacters();
  });
  $("[data-char-bots]").addEventListener("change", function (event) {
    state.charBots = event.target.checked;
    loadCharacters();
  });
  $("[data-char-search]").addEventListener("input", function (event) {
    state.charSearch = event.target.value;
    renderCharacters();
  });
  charTable.querySelector("thead").addEventListener("click", function (event) {
    var th = event.target.closest("th[data-sort]");
    if (!th) return;
    var key = th.getAttribute("data-sort");
    state.sort = state.sort.key === key
      ? { key: key, dir: state.sort.dir === "asc" ? "desc" : "asc" }
      : { key: key, dir: key === "name" ? "asc" : "desc" };
    renderCharacters();
  });

  $("[data-reset-sample]").addEventListener("click", function () {
    var ok = window.confirm("Start a new character sample?\n\n“Since the last new sample” will count only battles from now on. " +
      "Nothing is deleted: the other time periods still show every battle.");
    if (!ok) return;
    var button = $("[data-reset-sample]");
    button.disabled = true;
    fetchJson("/api/admin/winrates/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).then(function () {
      charMessage.textContent = "A new sample started. Battles from now on count toward it.";
      charMessage.className = "ap-message is-success";
      state.charPeriod = "reset";
      $("[data-char-period]").value = "reset";
      return loadCharacters();
    }).catch(function (error) {
      charMessage.textContent = error.message || "The sample could not be restarted.";
      charMessage.className = "ap-message is-error";
    }).then(function () { button.disabled = false; });
  });

  // ---------- loading ----------

  function loadOverview() {
    return fetchJson("/api/admin/statistics").then(function (data) {
      state.overview = data;
      state.online = Array.isArray(data.online) ? data.online : [];
      renderFigures(data);
      renderOnline();
      renderTrends(data);
      markUpdated();
      showError("");
    }).catch(function (error) {
      showError("Statistics couldn't be loaded: " + (error.message || "the server didn't answer") + ". They will retry shortly.");
    });
  }

  function loadOnline() {
    if (document.hidden) return Promise.resolve();
    return fetchJson("/api/admin/statistics/online").then(function (data) {
      state.online = Array.isArray(data.online) ? data.online : [];
      renderOnline();
      markUpdated();
    }).catch(function () { /* the next tick retries; the error banner belongs to the full refresh */ });
  }

  $("[data-stats-refresh]").addEventListener("click", function () {
    loadOverview();
    loadCharacters();
  });

  loadOverview();
  loadCharacters();
  renderCharacters();
  setInterval(loadOnline, ONLINE_REFRESH_MS);
  setInterval(function () { if (!document.hidden) loadOverview(); }, OVERVIEW_REFRESH_MS);
})();
