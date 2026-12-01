// ACP Player Accounts: find a player, see where they are, and edit their account in plain fields.
// The raw account document stays available under Advanced for rare fixes.
(function () {
  "use strict";
  var root = document.getElementById("players");
  if (!root) return;

  var PAGE_SIZE = 25;
  var FALLBACK_AVATAR = "found-remaster.png";
  var TIERS = [["", "Not a supporter"], ["genin", "Genin"], ["chunin", "Chunin"], ["jonin", "Jonin (plays early access characters)"], ["sannin", "Sannin"], ["kage", "Kage"]];
  var TIER_LABELS = { genin: "Genin", chunin: "Chunin", jonin: "Jonin", sannin: "Sannin", kage: "Kage" };
  var ROLES = [["player", "Member"], ["moderator", "Moderator (all characters unlocked, for testing)"], ["global_moderator", "Global Moderator (Character Creator access)"], ["admin", "Admin (full control panel)"]];
  var ROLE_LABELS = { admin: "Admin", global_moderator: "Global mod", moderator: "Moderator" };

  var $ = function (selector) { return root.querySelector(selector); };
  var rowsEl = $("[data-player-rows]");
  var tableEl = $("[data-player-table]");
  var pagerEl = $("[data-player-pager]");
  var detailEl = $("[data-player-detail]");
  var errorEl = $("[data-player-error]");
  var filterEl = $("[data-player-filter]");
  var searchEl = $("[data-player-search]");

  var state = {
    players: [],
    loaded: false,
    filter: "all",
    search: "",
    sort: { key: "lastSeen", dir: "desc" },
    page: 0,
    selected: "",
    account: null,   // { username, document, blood, bloodLedger }
    dirty: false,
    rawDirty: false,
    busy: false
  };

  // ---------- helpers ----------

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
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

  function send(method, url, body) {
    return fetchJson(url, { method: method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  }

  function fmt(value) {
    return Math.max(0, Math.round(Number(value) || 0)).toLocaleString("en-US");
  }

  function ago(iso) {
    if (!iso) return "Never";
    var minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (minutes < 2) return "Just now";
    if (minutes < 60) return minutes + " min ago";
    var hours = Math.round(minutes / 60);
    if (hours < 24) return hours + " h ago";
    var days = Math.round(hours / 24);
    if (days < 45) return days + (days === 1 ? " day ago" : " days ago");
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function longDate(iso) {
    if (!iso) return "Unknown";
    var date = new Date(iso);
    return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }

  function avatar(src, large) {
    var img = el("img", "ap-avatar" + (large ? " is-large" : ""));
    img.alt = "";
    img.loading = "lazy";
    img.src = src || FALLBACK_AVATAR;
    img.addEventListener("error", function () { if (img.getAttribute("src") !== FALLBACK_AVATAR) img.src = FALLBACK_AVATAR; });
    return img;
  }

  function badges(target, player) {
    if (ROLE_LABELS[player.role]) target.appendChild(el("span", "ap-badge is-staff", ROLE_LABELS[player.role]));
    if (TIER_LABELS[player.supporterTier]) target.appendChild(el("span", "ap-badge is-supporter", TIER_LABELS[player.supporterTier]));
  }

  // ---------- list ----------

  function ratio(player) {
    var total = player.wins + player.losses;
    return total ? player.wins / total : -1;
  }

  function sortValue(player, key) {
    if (key === "username") return player.username.toLowerCase();
    if (key === "ratio") return ratio(player);
    if (key === "lastSeen") return player.online ? Infinity : (player.lastSeenAt ? new Date(player.lastSeenAt).getTime() : 0);
    return Number(player[key]) || 0;
  }

  function matchesFilter(player, filter) {
    if (filter === "online") return player.online;
    if (filter === "staff") return Boolean(ROLE_LABELS[player.role]);
    if (filter === "supporters") return Boolean(TIER_LABELS[player.supporterTier]);
    return true;
  }

  function visiblePlayers() {
    var query = state.search.trim().toLowerCase();
    return state.players.filter(function (player) {
      if (!matchesFilter(player, state.filter)) return false;
      if (!query) return true;
      return (player.username + " " + player.clan + " " + player.title).toLowerCase().indexOf(query) !== -1;
    }).sort(function (a, b) {
      var av = sortValue(a, state.sort.key);
      var bv = sortValue(b, state.sort.key);
      var result = av < bv ? -1 : av > bv ? 1 : 0;
      if (state.sort.dir === "desc") result = -result;
      return result || a.username.localeCompare(b.username);
    });
  }

  function renderList() {
    filterEl.querySelectorAll("[data-count]").forEach(function (node) {
      var key = node.getAttribute("data-count");
      node.textContent = state.loaded ? fmt(state.players.filter(function (p) { return matchesFilter(p, key); }).length) : "";
    });
    filterEl.querySelectorAll("button").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-filter") === state.filter));
    });
    tableEl.querySelectorAll("th[data-sort]").forEach(function (th) {
      if (th.getAttribute("data-sort") === state.sort.key) th.setAttribute("aria-sort", state.sort.dir === "asc" ? "ascending" : "descending");
      else th.removeAttribute("aria-sort");
    });
    if (!state.loaded) return;

    var players = visiblePlayers();
    var pages = Math.max(1, Math.ceil(players.length / PAGE_SIZE));
    state.page = Math.min(state.page, pages - 1);
    var shown = players.slice(state.page * PAGE_SIZE, (state.page + 1) * PAGE_SIZE);
    rowsEl.innerHTML = "";
    if (!shown.length) {
      var tr = el("tr");
      var td = el("td");
      td.colSpan = 6;
      var empty = el("div", "ap-empty");
      empty.appendChild(el("strong", "", state.search ? "No player matches “" + state.search + "”" : "Nobody in this list"));
      empty.appendChild(document.createTextNode(state.filter === "online" ? "Nobody is online right now." : "Try another filter or search."));
      td.appendChild(empty);
      tr.appendChild(td);
      rowsEl.appendChild(tr);
    }
    shown.forEach(function (player) {
      var tr = el("tr", "is-clickable" + (player.username === state.selected ? " is-selected" : ""));
      tr.tabIndex = 0;
      tr.setAttribute("aria-label", "Open " + player.username);
      tr.addEventListener("click", function () { selectPlayer(player.username); });
      tr.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectPlayer(player.username); }
      });

      var whoCell = el("td");
      var who = el("span", "ap-who");
      who.appendChild(avatar(player.avatarUrl));
      var text = el("span", "ap-who-text");
      text.appendChild(el("span", "ap-who-name", player.username));
      var sub = el("span", "ap-who-sub");
      badges(sub, player);
      if (player.title) sub.appendChild(el("span", "", "“" + player.title + "”"));
      if (player.clan) sub.appendChild(el("span", "", player.clan));
      text.appendChild(sub);
      // On a phone the Last seen column folds into the player cell.
      var phoneSeen = el("span", "ap-who-sub ap-phone-only");
      var phoneDot = el("span", "ap-dot" + (player.online ? " is-online" : ""));
      phoneDot.setAttribute("aria-hidden", "true");
      phoneSeen.appendChild(phoneDot);
      phoneSeen.appendChild(el("span", "", player.online ? (player.where || "Online now") : "Seen " + ago(player.lastSeenAt).toLowerCase()));
      text.appendChild(phoneSeen);
      who.appendChild(text);
      whoCell.appendChild(who);
      tr.appendChild(whoCell);

      tr.appendChild(el("td", "is-num", String(player.level)));
      var total = player.wins + player.losses;
      tr.appendChild(el("td", "is-num ap-hide-phone" + (total ? "" : " is-muted"), total ? player.wins + "–" + player.losses + " · " + Math.round((player.wins / total) * 100) + "%" : "No games"));
      tr.appendChild(el("td", "is-num", fmt(player.ryo)));
      tr.appendChild(el("td", "is-num ap-hide-phone" + (player.blood ? "" : " is-muted"), fmt(player.blood)));
      var seen = el("td", "ap-hide-phone");
      var seenWrap = el("span", "ap-who-sub");
      var dot = el("span", "ap-dot" + (player.online ? " is-online" : ""));
      dot.setAttribute("aria-hidden", "true");
      seenWrap.appendChild(dot);
      seenWrap.appendChild(el("span", "", player.online ? (player.where || "Online now") : ago(player.lastSeenAt)));
      seen.appendChild(seenWrap);
      tr.appendChild(seen);
      rowsEl.appendChild(tr);
    });

    pagerEl.hidden = players.length <= PAGE_SIZE;
    pagerEl.innerHTML = "";
    if (!pagerEl.hidden) {
      pagerEl.appendChild(el("span", "", "Showing " + fmt(state.page * PAGE_SIZE + 1) + "–" + fmt(state.page * PAGE_SIZE + shown.length) + " of " + fmt(players.length)));
      var buttons = el("span", "ap-toolbar");
      buttons.style.margin = "0";
      var prev = el("button", "ap-btn", "Previous");
      prev.type = "button";
      prev.disabled = state.page === 0;
      prev.addEventListener("click", function () { state.page -= 1; renderList(); });
      var next = el("button", "ap-btn", "Next");
      next.type = "button";
      next.disabled = state.page >= pages - 1;
      next.addEventListener("click", function () { state.page += 1; renderList(); });
      buttons.appendChild(prev);
      buttons.appendChild(next);
      pagerEl.appendChild(buttons);
    }
  }

  function loadPlayers() {
    return fetchJson("/api/admin/users").then(function (data) {
      state.players = (Array.isArray(data.users) ? data.users : []).map(function (user) {
        return {
          username: String(user.username || ""),
          role: String(user.role || "player"),
          supporterTier: String(user.supporterTier || ""),
          avatarUrl: user.avatarUrl || "",
          level: Number(user.level) || 1,
          wins: Number(user.wins) || 0,
          losses: Number(user.losses) || 0,
          ryo: Number(user.ryo) || 0,
          blood: Number(user.blood) || 0,
          title: user.title || "",
          clan: user.clan || "",
          lastSeenAt: user.lastSeenAt || null,
          online: Boolean(user.online),
          where: user.where || ""
        };
      });
      state.loaded = true;
      errorEl.hidden = true;
      renderList();
    }).catch(function (error) {
      errorEl.textContent = "Player accounts couldn't be loaded: " + (error.message || "the server didn't answer") + ".";
      errorEl.hidden = false;
      rowsEl.innerHTML = "";
    });
  }

  // ---------- detail ----------

  function confirmDiscard() {
    return !state.dirty || window.confirm("You have unsaved changes to " + state.selected + ". Discard them?");
  }

  function selectPlayer(username) {
    if (username === state.selected && state.account) return;
    if (!confirmDiscard()) return;
    state.selected = username;
    state.account = null;
    state.dirty = false;
    state.rawDirty = false;
    renderList();
    detailEl.innerHTML = "";
    var loading = el("div", "ap-empty", "Loading " + username + "...");
    detailEl.appendChild(loading);
    var url = new URL(location.href);
    url.searchParams.set("user", username);
    history.replaceState(null, "", url);
    fetchJson("/api/admin/users/" + encodeURIComponent(username)).then(function (data) {
      if (state.selected !== username) return;
      state.account = { username: data.username || username, document: data.document || {}, blood: data.blood || 0, bloodLedger: data.bloodLedger || [] };
      renderDetail();
      // On narrow screens the panel sits below the list; bring it into view.
      if (window.matchMedia("(max-width: 1100px)").matches) detailEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }).catch(function (error) {
      detailEl.innerHTML = "";
      var failed = el("div", "ap-empty");
      failed.appendChild(el("strong", "", "Couldn't open " + username));
      failed.appendChild(document.createTextNode(error.message || "The server didn't answer."));
      detailEl.appendChild(failed);
    });
  }

  function field(label, control, help, wide) {
    var wrap = el("label", "ap-field" + (wide ? " is-wide" : ""));
    wrap.appendChild(el("span", "ap-label", label));
    wrap.appendChild(control);
    if (help) wrap.appendChild(el("span", "ap-help", help));
    return wrap;
  }

  function select(options, value, name) {
    var node = el("select", "ap-select");
    node.name = name;
    options.forEach(function (pair) { node.appendChild(new Option(pair[1], pair[0])); });
    node.value = value;
    return node;
  }

  function number(value, name, min) {
    var node = el("input", "ap-input num");
    node.type = "number";
    node.step = "1";
    node.min = String(min || 0);
    node.name = name;
    node.value = String(Math.max(0, Math.round(Number(value) || 0)));
    return node;
  }

  function group(title, note) {
    var section = el("section", "ap-group");
    section.appendChild(el("h3", "", title));
    if (note) section.appendChild(el("p", "ap-group-note", note));
    return section;
  }

  function renderDetail() {
    var account = state.account;
    var doc = account.document;
    var profile = doc.profile || {};
    var ladder = profile.ladder || {};
    var player = state.players.find(function (p) { return p.username === account.username; }) || {};
    detailEl.innerHTML = "";

    var body = el("div", "ap-detail-body");
    var head = el("div", "ap-detail-head");
    head.appendChild(avatar(profile.avatarUrl, true));
    var headText = el("div", "");
    headText.style.minWidth = "0";
    headText.appendChild(el("h2", "", account.username));
    var meta = el("div", "ap-detail-meta");
    var dot = el("span", "ap-dot" + (player.online ? " is-online" : ""));
    dot.setAttribute("aria-hidden", "true");
    meta.appendChild(dot);
    meta.appendChild(el("span", "", player.online ? (player.where || "Online now") : "Last seen " + ago(player.lastSeenAt).toLowerCase()));
    meta.appendChild(el("span", "", "· Joined " + longDate(doc.createdAt)));
    badges(meta, { role: doc.role, supporterTier: doc.supporter && doc.supporter.tier });
    headText.appendChild(meta);
    var profileLink = el("a", "ap-backlink", "Public profile");
    profileLink.insertAdjacentHTML("beforeend", '<svg class="ap-link-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4"/></svg>');
    profileLink.href = "profile.html?user=" + encodeURIComponent(account.username);
    profileLink.target = "_blank";
    profileLink.rel = "noopener";
    profileLink.style.display = "inline-block";
    profileLink.style.marginTop = "6px";
    headText.appendChild(profileLink);
    head.appendChild(headText);
    body.appendChild(head);

    var inputs = {};
    var markDirty = function () { setDirty(true); };

    var access = group("Rank and supporter tier");
    var accessFields = el("div", "ap-fields");
    inputs.role = select(ROLES, String(doc.role || "player"), "role");
    accessFields.appendChild(field("Site rank", inputs.role, "Staff ranks see and play every character.", true));
    inputs.tier = select(TIERS, doc.supporter && doc.supporter.tier || "", "tier");
    accessFields.appendChild(field("Supporter tier", inputs.tier, "Set this from their Patreon tier. Jonin and above can play early access characters.", true));
    access.appendChild(accessFields);
    body.appendChild(access);

    var look = group("Title");
    inputs.title = el("input", "ap-input");
    inputs.title.maxLength = 40;
    inputs.title.placeholder = "Leave empty to show their ladder rank";
    inputs.title.value = profile.equippedTitle || "";
    look.appendChild(field("Shown under their name in battle", inputs.title, "Players can't change their own title. Up to 40 characters.", true));
    body.appendChild(look);

    var record = group("Ryo and ladder record", "Level " + (ladder.level || 1) + (ladder.rank ? " · " + ladder.rank : "") + ". The level follows the experience points.");
    var recordFields = el("div", "ap-fields");
    inputs.ryo = number(profile.ryo, "ryo");
    recordFields.appendChild(field("Ryo", inputs.ryo));
    inputs.exp = number(ladder.experiencePoints, "exp");
    recordFields.appendChild(field("Ladder experience", inputs.exp));
    inputs.wins = number(ladder.wins, "wins");
    recordFields.appendChild(field("Ladder wins", inputs.wins));
    inputs.losses = number(ladder.losses, "losses");
    recordFields.appendChild(field("Ladder losses", inputs.losses));
    record.appendChild(recordFields);
    body.appendChild(record);

    Object.keys(inputs).forEach(function (key) {
      inputs[key].addEventListener("input", markDirty);
      inputs[key].addEventListener("change", markDirty);
    });

    body.appendChild(renderBlood());

    // Advanced: the whole account document, for the rare fix the fields above don't cover.
    var advanced = el("details", "ap-advanced");
    var summary = el("summary");
    summary.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    summary.appendChild(document.createTextNode("Advanced: raw account data"));
    advanced.appendChild(summary);
    var advancedBody = el("div", "ap-advanced-body");
    advancedBody.appendChild(el("p", "ap-group-note", "Every stored field, for fixes the fields above can't make. Edits here are saved with Save changes; the fields above win where both change the same thing. Blood and skins can't be changed here."));
    var raw = el("textarea", "ap-textarea is-code");
    raw.spellcheck = false;
    raw.setAttribute("aria-label", "Raw account data");
    raw.value = JSON.stringify(doc, null, 2);
    raw.addEventListener("input", function () { state.rawDirty = true; setDirty(true); });
    advancedBody.appendChild(raw);
    advanced.appendChild(advancedBody);
    var advancedGroup = el("section", "ap-group");
    advancedGroup.appendChild(advanced);
    body.appendChild(advancedGroup);
    detailEl.appendChild(body);

    var bar = el("div", "ap-savebar");
    var message = el("p", "ap-message", "No unsaved changes.");
    message.setAttribute("aria-live", "polite");
    bar.appendChild(message);
    var discard = el("button", "ap-btn is-quiet", "Discard");
    discard.type = "button";
    discard.disabled = true;
    discard.addEventListener("click", function () {
      state.dirty = false;
      state.rawDirty = false;
      renderDetail();
    });
    bar.appendChild(discard);
    var save = el("button", "ap-btn is-primary", "Save changes");
    save.type = "button";
    save.disabled = true;
    save.addEventListener("click", function () { saveAccount(inputs, raw); });
    bar.appendChild(save);
    detailEl.appendChild(bar);
    state.ui = { bar: bar, message: message, save: save, discard: discard };
    setDirty(state.dirty);
  }

  function setDirty(dirty) {
    state.dirty = dirty;
    if (!state.ui) return;
    state.ui.bar.classList.toggle("is-dirty", dirty);
    state.ui.save.disabled = !dirty || state.busy;
    state.ui.discard.disabled = !dirty || state.busy;
    if (dirty) setMessage("Unsaved changes.", "");
  }

  function setMessage(text, tone) {
    if (!state.ui) return;
    state.ui.message.textContent = text;
    state.ui.message.className = "ap-message" + (tone ? " is-" + tone : "");
  }

  function saveAccount(inputs, raw) {
    var account = state.account;
    var doc;
    try {
      doc = state.rawDirty ? JSON.parse(raw.value || "{}") : JSON.parse(JSON.stringify(account.document));
    } catch (error) {
      setMessage("The raw account data isn't valid. Fix it under Advanced or press Discard.", "error");
      return;
    }
    doc.role = inputs.role.value;
    doc.supporter = { tier: inputs.tier.value };
    doc.profile = doc.profile && typeof doc.profile === "object" ? doc.profile : {};
    doc.profile.equippedTitle = inputs.title.value.trim();
    doc.profile.ryo = Math.max(0, Math.round(Number(inputs.ryo.value) || 0));
    doc.profile.ladder = doc.profile.ladder && typeof doc.profile.ladder === "object" ? doc.profile.ladder : {};
    doc.profile.ladder.experiencePoints = Math.max(0, Math.round(Number(inputs.exp.value) || 0));
    doc.profile.ladder.wins = Math.max(0, Math.round(Number(inputs.wins.value) || 0));
    doc.profile.ladder.losses = Math.max(0, Math.round(Number(inputs.losses.value) || 0));
    // Level follows experience on the server; drop the stored level so the new EXP decides it.
    if (Number(account.document.profile && account.document.profile.ladder && account.document.profile.ladder.experiencePoints) !== doc.profile.ladder.experiencePoints) {
      delete doc.profile.ladder.level;
    }

    state.busy = true;
    state.ui.save.disabled = true;
    setMessage("Saving...", "");
    send("PUT", "/api/admin/users/" + encodeURIComponent(account.username), doc).then(function (data) {
      var saved = data.user || doc;
      var newName = saved.username || account.username;
      state.account = { username: newName, document: saved, blood: account.blood, bloodLedger: account.bloodLedger };
      state.selected = newName;
      state.busy = false;
      state.dirty = false;
      state.rawDirty = false;
      renderDetail();
      setMessage("Saved " + newName + ".", "success");
      loadPlayers();
    }).catch(function (error) {
      state.busy = false;
      setDirty(true);
      setMessage(error.message || "The account couldn't be saved.", "error");
    });
  }

  // Blood is given immediately (one guarded write on the server), never through Save changes.
  function renderBlood() {
    var account = state.account;
    var section = group("Blood", "The Black Market currency. Given right away, no need to save. Use a negative number to take Blood back.");
    var balance = el("div", "ap-balance");
    balance.appendChild(el("strong", "num", fmt(account.blood)));
    balance.appendChild(el("span", "", "Blood"));
    section.appendChild(balance);
    var form = el("div", "ap-inline");
    var amount = el("input", "ap-input num");
    amount.type = "number";
    amount.step = "1";
    amount.placeholder = "Amount";
    amount.setAttribute("aria-label", "Blood to give");
    var reason = el("input", "ap-input");
    reason.maxLength = 120;
    reason.placeholder = "Reason, e.g. December Jonin reward";
    reason.setAttribute("aria-label", "Reason");
    var give = el("button", "ap-btn", "Give Blood");
    give.type = "button";
    form.appendChild(amount);
    form.appendChild(reason);
    form.appendChild(give);
    section.appendChild(form);
    var status = el("p", "ap-message");
    status.style.marginTop = "8px";
    status.setAttribute("aria-live", "polite");
    section.appendChild(status);
    give.addEventListener("click", function () {
      var value = Number(amount.value);
      if (!Number.isInteger(value) || value === 0) {
        status.textContent = "Enter a whole number of Blood (negative to take some back).";
        status.className = "ap-message is-error";
        return;
      }
      give.disabled = true;
      status.textContent = value > 0 ? "Giving Blood..." : "Taking Blood back...";
      status.className = "ap-message";
      send("POST", "/api/admin/users/" + encodeURIComponent(account.username) + "/blood", { amount: value, note: reason.value }).then(function (data) {
        account.blood = data.blood;
        account.bloodLedger = data.bloodLedger || [];
        balance.firstChild.textContent = fmt(data.blood);
        amount.value = "";
        reason.value = "";
        renderHistory(history, account.bloodLedger);
        status.textContent = data.message || "Done.";
        status.className = "ap-message is-success";
        var listed = state.players.find(function (p) { return p.username === account.username; });
        if (listed) { listed.blood = data.blood; renderList(); }
      }).catch(function (error) {
        status.textContent = error.message || "That change couldn't be made.";
        status.className = "ap-message is-error";
      }).then(function () { give.disabled = false; });
    });
    var history = el("ul", "ap-history");
    renderHistory(history, account.bloodLedger);
    section.appendChild(history);
    return section;
  }

  function renderHistory(list, ledger) {
    list.innerHTML = "";
    (Array.isArray(ledger) ? ledger : []).slice(0, 10).forEach(function (entry) {
      var item = el("li");
      var value = Number(entry.amount) || 0;
      item.appendChild(el("span", value >= 0 ? "is-plus" : "is-minus", (value > 0 ? "+" : "") + value));
      item.appendChild(el("span", "", String(entry.reason || "") + (entry.by ? " · " + entry.by : "")));
      item.appendChild(el("span", "ap-history-when", ago(entry.at)));
      list.appendChild(item);
    });
    if (!list.children.length) list.appendChild(el("li", "ap-history-when", "No Blood given or spent yet."));
  }

  // ---------- wiring ----------

  filterEl.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-filter]");
    if (!button) return;
    state.filter = button.getAttribute("data-filter");
    state.page = 0;
    renderList();
  });
  searchEl.addEventListener("input", function () {
    state.search = searchEl.value;
    state.page = 0;
    renderList();
  });
  tableEl.querySelector("thead").addEventListener("click", function (event) {
    var th = event.target.closest("th[data-sort]");
    if (!th) return;
    var key = th.getAttribute("data-sort");
    state.sort = state.sort.key === key
      ? { key: key, dir: state.sort.dir === "asc" ? "desc" : "asc" }
      : { key: key, dir: key === "username" ? "asc" : "desc" };
    renderList();
  });
  $("[data-player-reload]").addEventListener("click", loadPlayers);
  window.addEventListener("beforeunload", function (event) {
    if (state.dirty) { event.preventDefault(); event.returnValue = ""; }
  });

  renderList();
  loadPlayers().then(function () {
    var requested = new URLSearchParams(location.search).get("user");
    if (requested) {
      var match = state.players.find(function (p) { return p.username.toLowerCase() === requested.toLowerCase(); });
      if (match) selectPlayer(match.username);
    }
  });
  // Keep online dots fresh without disturbing an open edit.
  setInterval(function () { if (!document.hidden && !state.dirty) loadPlayers(); }, 30000);
})();
