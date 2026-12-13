(function () {
  var defaultMissionCatalog = [];

  var landingView = document.getElementById("ms-landing");
  var categoryView = document.getElementById("ms-category");
  var grid = document.getElementById("ms-grid");
  var detailView = document.getElementById("ms-detail-view");
  var statusEl = document.getElementById("ms-status");
  var searchInput = document.getElementById("ms-search-input");
  var availableOnly = document.getElementById("ms-available-only");
  var catTitle = document.getElementById("ms-cat-title");
  var catIntro = document.getElementById("ms-cat-intro");
  var landingSearchInput = document.getElementById("ms-all-search");
  var landingSearchResults = document.getElementById("ms-search-results");
  var landingSearchStatus = document.getElementById("ms-all-search-status");
  var categoriesEl = document.getElementById("ms-cats");

  var missionCatalog = [];
  var missionMap = new Map();
  var missionProgressByMissionId = {};
  var currentPlayerLevel = 1;

  // Default mission sort mirrors the character roster order (characters.js
  // array order), keyed by each mission's reward_character.
  var characterRoster = Array.isArray(window.characters)
    ? window.characters : (typeof characters !== "undefined" ? characters : []);
  var rosterIndexByCharacterId = new Map();
  characterRoster.forEach(function (c, index) {
    var id = String((c && (c.characterId || c.id)) || "").trim().toLowerCase();
    if (id && !rosterIndexByCharacterId.has(id)) rosterIndexByCharacterId.set(id, index);
  });
  function getRosterSortIndex(m) {
    var id = String((m && m.reward_character) || "").trim().toLowerCase();
    var idx = id ? rosterIndexByCharacterId.get(id) : undefined;
    return typeof idx === "number" ? idx : Number.MAX_SAFE_INTEGER;
  }

  // Rank bands by level requirement (no canonical rank field exists in the
  // mission data model, so this is the documented fallback mapping; D & C
  // are grouped together per the classic Naruto-Arena flow).
  var RANK_META = {
    dc: { label: "D & C Rank Missions", title: "D & C RANK MISSIONS", intro: "The proving grounds for new shinobi. Complete these missions to unlock Sound ninja and early roster upgrades." },
    b:  { label: "B Rank Missions", title: "B RANK MISSIONS", intro: "For experienced ninja. Face dangerous rivals and recruit the fighters who serve them." },
    a:  { label: "A Rank Missions", title: "A RANK MISSIONS", intro: "Assignments for elite ninja, with legendary leaders and powerful fighters to unlock." },
    s:  { label: "S Rank Missions", title: "S RANK MISSIONS", intro: "Reserved for the best of the best. These are the arena's most demanding assignments." }
  };
  function rankOf(m) {
    if (m && ["dc", "b", "a", "s"].indexOf(m.mission_rank) !== -1) return m.mission_rank;
    var lv = getLevelRequirementValue(m) || 1;
    if (lv >= 40) return "s";
    if (lv >= 30) return "a";
    if (lv >= 20) return "b";
    return "dc"; // level < 20 → combined D & C
  }

  function setStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.textContent = msg || "";
    statusEl.style.color = isError ? "#e06666" : "";
  }
  function slug(v) { return String(v || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function getParam(name) { try { return new URLSearchParams(window.location.search).get(name) || ""; } catch (e) { return ""; } }

  // ── normalization (ported) ─────────────────────────────
  function normalizeMissionGoal(goal) {
    if (typeof goal === "string") {
      var text = goal.trim();
      if (!text) return null;
      var m;
      if ((m = text.match(/^Reach\s+rank\s+(\d+)(?:\.\s*\(0\/\d+\))?$/i))) return { type: "reach_rank", rank: Number(m[1]) || 0 };
      if ((m = text.match(/^Win\s+(\d+)\s+matches?\s+with\s+(.+?)(?:\.\s*\(0\/\d+\))?$/i))) return { type: "win_matches", character_name: m[2].trim(), wins: Number(m[1]) || 0 };
      if ((m = text.match(/^Win\s+(\d+)\s+battles?\s+in\s+a\s+row\s+with\s+(.+?)(?:\.\s*\(0\/\d+\))?$/i))) return { type: "win_streak", character_name: m[2].trim(), wins: Number(m[1]) || 0 };
      return { type: "text", text: text };
    }
    var s = goal && typeof goal === "object" ? goal : {};
    var type = String(s.type || s.goalType || "text").trim().toLowerCase();
    var wins = Number(s.wins != null ? s.wins : (s.count != null ? s.count : 0)) || 0;
    var cname = String(s.character_name || s.characterName || s.character_id || s.characterId || "").trim();
    var rank = Number(s.rank != null ? s.rank : (s.level != null ? s.level : 0)) || 0;
    if (type === "reach_rank") return rank ? { type: "reach_rank", rank: rank } : null;
    if (type === "win_matches" || type === "win_streak") return wins ? { type: type, character_name: cname, wins: wins } : null;
    if (["win_matches_tag", "win_matches_against_tag", "win_matches_all_team_tag", "win_matches_tag_members"].indexOf(type) !== -1) {
      return wins && s.character_tag ? { type: type, character_name: cname, character_tag: String(s.character_tag), wins: wins } : null;
    }
    if (type === "win_streak_any" || type === "win_matches_any") {
      var anyNames = Array.isArray(s.character_names) ? s.character_names.filter(Boolean) : [];
      var anyIds = Array.isArray(s.character_ids) ? s.character_ids.filter(Boolean) : [];
      var groupLabel = String(s.character_name || s.group_label || "").trim();
      if (!wins || (anyNames.length < 2 && anyIds.length < 2 && !groupLabel)) return null;
      return { type: type, character_names: anyNames, group_label: groupLabel, wins: wins };
    }
    // Goals the server describes itself (several skills, kills, healing...).
    if (type !== "text" && wins && s.summary && (type !== "use_skill" || Array.isArray(s.skill_ids))) {
      return { type: "summary", summary: String(s.summary), wins: wins };
    }
    if (type === "use_skill") {
      var skillId = String(s.skill_id || s.skillId || "").trim().toLowerCase();
      var skillName = String(s.skill_name || s.skillName || "").trim();
      if (!wins || !skillId) return null;
      return { type: "use_skill", skill_id: skillId, skill_name: skillName, character_name: cname, wins: wins };
    }
    var text = String(s.text || s.value || s.label || s.description || "").trim();
    return text ? { type: "text", text: text } : null;
  }

  // The server says what a player still needs before a mission opens (level, required missions).
  function normalizeUnlock(unlock) {
    if (!unlock || typeof unlock !== "object") return null;
    return {
      locked: Boolean(unlock.locked),
      levelRequired: Number(unlock.levelRequired) || 0,
      levelMet: unlock.levelMet !== false,
      requiredMissions: (Array.isArray(unlock.requiredMissions) ? unlock.requiredMissions : []).map(function (entry) {
        return { missionId: slug(entry && entry.missionId), title: String((entry && entry.title) || "").trim(), done: Boolean(entry && entry.done) };
      }).filter(function (entry) { return entry.missionId; })
    };
  }

  function normalizeMissionCatalog(missions) {
    var list = Array.isArray(missions) ? missions : [];
    return list.map(function (mission, index) {
      var src = mission && typeof mission === "object" ? mission : {};
      var missionId = slug(src.missionId || src.id || src.title || src.name || "") || "mission-" + (index + 1);
      var level = Number(src.level_requirement != null ? src.level_requirement : (src.levelRequirement != null ? src.levelRequirement : (src.rank != null ? src.rank : 0))) || 0;
      var allowed = Array.isArray(src.mode_restriction && src.mode_restriction.allowed_modes) ? src.mode_restriction.allowed_modes : ["quick", "ladder"];
      return {
        missionId: missionId,
        title: String(src.title || src.name || "Mission " + (index + 1)).trim(),
        level_requirement: level,
        mission_rank: String(src.mission_rank || "").toLowerCase(),
        mode_restriction: { allowed_modes: allowed.filter(function (m) { return m === "quick" || m === "ladder"; }) },
        reward_character: String(src.reward_character || src.rewardCharacter || "").trim(),
        reward_characters: Array.isArray(src.reward_characters) ? src.reward_characters.map(String) : [],
        reward_character_name: String(src.reward_character_name || src.rewardCharacterName || "").trim(),
        reward: String(src.reward || "").trim(),
        win_streak: {
          character_name: String((src.win_streak && src.win_streak.character_name) || (src.winStreak && src.winStreak.characterName) || "").trim(),
          wins: Number((src.win_streak && src.win_streak.wins) || (src.winStreak && src.winStreak.wins) || 0) || 0
        },
        image: String(src.image || "").trim(),
        imageAlt: String(src.imageAlt || (src.title || "Mission") + " artwork").trim(),
        characterName: String(src.characterName || "").trim(),
        portrait: String(src.portrait || "").trim(),
        requirements: Array.isArray(src.requirements) ? src.requirements.map(function (e) { return String(e || "").trim(); }).filter(Boolean) : [],
        required_mission_ids: Array.isArray(src.required_mission_ids) ? src.required_mission_ids.map(slug).filter(Boolean) : [],
        excluded_character_ids: Array.isArray(src.excluded_character_ids) ? src.excluded_character_ids.map(String) : [],
        excluded_label: String(src.excluded_label || "").trim(),
        goals: Array.isArray(src.goals) ? src.goals.map(normalizeMissionGoal).filter(Boolean) : [],
        available: src.available !== false,
        unlock: normalizeUnlock(src.unlock),
        sortOrder: Number.isFinite(Number(src.sortOrder)) ? Number(src.sortOrder) : index + 1
      };
    }).filter(function (m) { return m.missionId && m.title; })
      .sort(function (a, b) {
        var rosterDiff = getRosterSortIndex(a) - getRosterSortIndex(b);
        if (rosterDiff !== 0) return rosterDiff;
        var levelDiff = (getLevelRequirementValue(a) || 0) - (getLevelRequirementValue(b) || 0);
        if (levelDiff !== 0) return levelDiff;
        var sortDiff = (a.sortOrder || 0) - (b.sortOrder || 0);
        return sortDiff !== 0 ? sortDiff : a.title.localeCompare(b.title);
      });
  }

  function setMissionCatalog(missions) {
    missionCatalog = normalizeMissionCatalog(missions);
    missionMap = new Map();
    missionCatalog.forEach(function (m) { missionMap.set(m.missionId, m); });
  }

  function setMissionProgress(progressByMissionId) {
    var src = progressByMissionId && typeof progressByMissionId === "object" ? progressByMissionId : {};
    var out = {};
    Object.keys(src).forEach(function (id) {
      var e = src[id] && typeof src[id] === "object" ? src[id] : {};
      var rawGP = (e.goalProgressByIndex && typeof e.goalProgressByIndex === "object") ? e.goalProgressByIndex
        : ((e.goalProgress && typeof e.goalProgress === "object") ? e.goalProgress : {});
      var gp = {};
      Object.keys(rawGP).forEach(function (gi) {
        var ni = String(parseInt(gi, 10));
        if (ni && ni !== "NaN") { var ge = rawGP[gi] || {}; gp[ni] = { count: Math.max(0, Number(ge.count != null ? ge.count : (ge.progress || 0)) || 0), done: Boolean(ge.completedAt) }; }
      });
      out[id] = { completedAt: (typeof e.completedAt === "string" || e.completedAt instanceof Date) ? e.completedAt : null, goalProgressByIndex: gp };
    });
    missionProgressByMissionId = out;
  }

  function getGoalProgress(missionId, goalIndex) {
    var mp = missionProgressByMissionId[missionId];
    var gp = mp && mp.goalProgressByIndex ? mp.goalProgressByIndex[String(goalIndex)] : null;
    // A finished goal shows as full even if its count was reset by an older server.
    if (gp && gp.done) return { count: Infinity };
    return { count: Math.max(0, Number(gp && gp.count ? gp.count : 0) || 0) };
  }
  function isMissionCompleted(missionId) {
    var mp = missionProgressByMissionId[missionId];
    return Boolean(mp && mp.completedAt);
  }

  function getLevelRequirementValue(m) {
    var v = Number(m && m.level_requirement ? m.level_requirement : 0);
    return Number.isFinite(v) && v > 0 ? v : 0;
  }
  function formatMissionGoal(goal, progress) {
    var n = normalizeMissionGoal(goal);
    if (!n) return "";
    var c = Math.max(0, Number(progress && progress.count ? progress.count : 0) || 0);
    if (n.type === "reach_rank") return "Reach rank " + n.rank + ". (" + Math.min(c, n.rank) + "/" + n.rank + ")";
    if (n.type === "win_matches") return "Win " + n.wins + " battles" + (n.character_name ? " with " + n.character_name : "") + ". (" + Math.min(c, n.wins) + "/" + n.wins + ")";
    if (n.type === "win_streak") return "Win " + n.wins + " battles in a row" + (n.character_name ? " with " + n.character_name : "") + ". (" + Math.min(c, n.wins) + "/" + n.wins + ")";
    if (n.type === "win_streak_any") return "Win " + n.wins + " battles in a row with " + (n.group_label || n.character_names.join(" or ")) + ". (" + Math.min(c, n.wins) + "/" + n.wins + ")";
    if (n.type === "win_matches_any") return "Win " + n.wins + " battles with " + (n.group_label || n.character_names.join(" or ")) + ". (" + Math.min(c, n.wins) + "/" + n.wins + ")";
    if (n.type === "win_matches_tag") return "Win " + n.wins + " battles with " + n.character_name + ". (" + Math.min(c, n.wins) + "/" + n.wins + ")";
    if (n.type === "win_matches_against_tag") return "Win " + n.wins + " battles against a team with " + n.character_name + ". (" + Math.min(c, n.wins) + "/" + n.wins + ")";
    if (n.type === "win_matches_all_team_tag") return "Win " + n.wins + " battles with all three teammates from " + n.character_name + ". (" + Math.min(c, n.wins) + "/" + n.wins + ")";
    if (n.type === "win_matches_tag_members") return "Earn " + n.wins + " winning-team credits with " + n.character_name + " (one per teammate). (" + Math.min(c, n.wins) + "/" + n.wins + ")";
    if (n.type === "use_skill") return "Use " + (n.character_name ? n.character_name + "'s " : "") + "\"" + (n.skill_name || n.skill_id) + "\" " + n.wins + " times. (" + Math.min(c, n.wins) + "/" + n.wins + ")";
    if (n.type === "summary") return n.summary + " (" + Math.min(c, n.wins) + "/" + n.wins + ")";
    return n.text || "";
  }
  function getRequiredMissions(m) {
    return (m && Array.isArray(m.required_mission_ids) ? m.required_mission_ids : [])
      .map(function (id) { return missionMap.get(id); })
      .filter(Boolean);
  }
  function getModeText(m) {
    var modes = (m && m.mode_restriction && Array.isArray(m.mode_restriction.allowed_modes)) ? m.mode_restriction.allowed_modes : [];
    if (!modes.length) return "";
    if (modes.length === 2 && modes.indexOf("quick") !== -1 && modes.indexOf("ladder") !== -1) return "Quick games and ladder games only.";
    return modes.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }).join(", ") + ".";
  }
  function getRequirementLines(m) {
    var lines = [];
    var modeText = getModeText(m);
    if (modeText) lines.push("Mode: " + modeText);
    var sw = m && m.win_streak ? m.win_streak : null;
    if (sw && sw.wins > 0 && sw.character_name) lines.push("Win " + sw.wins + " battles in a row with " + sw.character_name + ".");
    (Array.isArray(m && m.requirements) ? m.requirements : []).forEach(function (r) { if (r && lines.indexOf(r) === -1) lines.push(r); });
    getPrerequisites(m).forEach(function (required) {
      lines.push("Requires: " + required.title + (required.done ? " (completed)." : "."));
    });
    if (m && m.excluded_character_ids && m.excluded_character_ids.length) {
      lines.push("Battles won with " + (m.excluded_label || "the excluded characters") + " on your team don't count.");
    }
    return lines;
  }
  function getRewardText(m) {
    if (m && m.reward_characters && m.reward_characters.length > 1) return m.reward || "";
    var rcn = String((m && m.reward_character_name) || (m && m.reward_character) || "").trim();
    if (rcn) return "Unlock " + rcn + ".";
    return String(m && m.reward ? m.reward : "").trim();
  }
  // Required missions with whether each is done: the server's answer when it gave one.
  function getPrerequisites(m) {
    if (m && m.unlock) return m.unlock.requiredMissions;
    return getRequiredMissions(m).map(function (required) {
      return { missionId: required.missionId, title: required.title, done: isMissionCompleted(required.missionId) };
    });
  }
  function isLevelMet(m) {
    if (m && m.unlock) return m.unlock.levelMet;
    return getLevelRequirementValue(m) <= currentPlayerLevel;
  }
  function statusOf(m) {
    if (isMissionCompleted(m.missionId)) return "completed";
    if (m.available === false) return "locked";
    if (m.unlock) return m.unlock.locked ? "locked" : "available";
    if (!isLevelMet(m)) return "locked";
    if (getPrerequisites(m).some(function (required) { return !required.done; })) return "locked";
    return "available";
  }
  // What is still missing, one line each, for locked missions.
  function getUnlockSteps(m) {
    var steps = [];
    var level = getLevelRequirementValue(m);
    if (level) steps.push({ text: "Reach level " + level, done: isLevelMet(m) });
    getPrerequisites(m).forEach(function (required) {
      steps.push({ text: "Complete " + required.title, done: required.done, missionId: required.missionId });
    });
    return steps;
  }
  function buildUnlockList(m, withLinks) {
    var list = document.createElement("ul");
    list.className = "ms-unlock-list";
    getUnlockSteps(m).forEach(function (step) {
      var item = document.createElement("li");
      item.className = step.done ? "done" : "todo";
      var mark = document.createElement("span");
      mark.className = "ms-unlock-mark";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = step.done ? "✓" : "✕";
      item.appendChild(mark);
      var label = document.createElement(withLinks && step.missionId && missionMap.has(step.missionId) ? "a" : "span");
      label.textContent = step.text;
      if (label.tagName === "A") label.href = "missions.html?mission=" + encodeURIComponent(step.missionId);
      item.appendChild(label);
      var sr = document.createElement("span");
      sr.className = "sr-only";
      sr.textContent = step.done ? " (done)" : " (not done yet)";
      item.appendChild(sr);
      list.appendChild(item);
    });
    return list;
  }

  // ── CARD / CATEGORY / LANDING ───────────────────────────
  function buildCard(m) {
    var st = statusOf(m);
    var meta = RANK_META[rankOf(m)];
    // Locked missions stay in the gallery but can't be opened.
    var card = document.createElement(st === "locked" ? "div" : "a");
    card.className = "ms-card" + (st === "locked" ? " is-locked" : "");
    if (st !== "locked") card.href = "missions.html?mission=" + encodeURIComponent(m.missionId);

    var lvl = document.createElement("div");
    lvl.className = "ms-card-level";
    lvl.textContent = "Level " + (getLevelRequirementValue(m) || 1);
    var name = document.createElement("div");
    name.className = "ms-card-name";
    name.textContent = m.title;
    var section = document.createElement("div");
    section.className = "ms-card-section";
    section.textContent = "Section: " + (meta ? meta.label : "Missions");

    var art = document.createElement("div");
    art.className = "ms-card-art";
    var img = document.createElement("img");
    img.loading = "lazy";
    img.src = m.image || m.portrait || "deadcharacter.png";
    img.alt = m.imageAlt || m.title;
    var overlay = document.createElement("div");
    overlay.className = "ms-card-overlay";
    var mname = document.createElement("div");
    mname.className = "ms-card-mname";
    mname.textContent = m.characterName ? "Featuring " + m.characterName : "";
    mname.hidden = !m.characterName;
    var rankline = document.createElement("div");
    rankline.className = "ms-card-rankline";
    var rank = document.createElement("div");
    rank.className = "ms-card-rank";
    rank.innerHTML = '<span class="lbl">Level:</span> <span class="val">' + (getLevelRequirementValue(m) || "Any") + '</span>';
    var pill = document.createElement("span");
    pill.className = "ms-status-pill " + st;
    pill.textContent = st === "locked" ? "✕ Locked" : (st === "completed" ? "Completed" : "Available");
    rankline.appendChild(rank);
    rankline.appendChild(pill);
    overlay.appendChild(mname);
    overlay.appendChild(rankline);
    art.appendChild(img);
    art.appendChild(overlay);

    card.appendChild(lvl);
    card.appendChild(name);
    card.appendChild(section);
    card.appendChild(art);
    if (st === "locked") {
      var lock = document.createElement("div");
      lock.className = "ms-card-lock";
      var lockHead = document.createElement("div");
      lockHead.className = "ms-card-lock-head";
      lockHead.textContent = "To unlock this mission:";
      lock.appendChild(lockHead);
      lock.appendChild(buildUnlockList(m, true));
      card.appendChild(lock);
    } else {
      var view = document.createElement("div");
      view.className = "ms-card-view";
      view.textContent = "» View this mission";
      card.appendChild(view);
    }
    return card;
  }

  function renderCategory(rank) {
    if (!grid) return;
    var meta = RANK_META[rank];
    if (catTitle) catTitle.textContent = meta.title;
    if (catIntro) catIntro.textContent = meta.intro;

    var q = String(searchInput && searchInput.value ? searchInput.value : "").trim().toLowerCase();
    var availOnly = Boolean(availableOnly && availableOnly.checked);
    var list = missionCatalog.filter(function (m) {
      if (rankOf(m) !== rank) return false;
      if (availOnly && statusOf(m) !== "available") return false;
      if (q) {
        var hay = (m.title + " " + (m.characterName || "")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    grid.innerHTML = "";
    if (!list.length) {
      var rankHasMissions = missionCatalog.some(function (m) { return rankOf(m) === rank; });
      grid.innerHTML = '<div class="ms-empty">' + (rankHasMissions
        ? 'No ' + meta.label + ' match these filters. Try a different search or show all missions.'
        : 'No ' + meta.label + ' are available yet.') + '</div>';
      return;
    }
    list.forEach(function (m) { grid.appendChild(buildCard(m)); });
  }

  function renderLanding() {
    var counts = { dc: 0, b: 0, a: 0, s: 0 };
    missionCatalog.forEach(function (m) { counts[rankOf(m)]++; });
    Object.keys(counts).forEach(function (r) {
      var el = document.querySelector('.ms-cat-count[data-count="' + r + '"]');
      if (el) el.textContent = missionCatalog.length ? "(" + counts[r] + ")" : "";
    });
    var query = landingSearchInput ? landingSearchInput.value.trim().toLowerCase() : "";
    if (categoriesEl) categoriesEl.hidden = !!query;
    if (landingSearchResults) landingSearchResults.hidden = !query;
    if (!landingSearchStatus || !landingSearchResults) return;
    landingSearchResults.replaceChildren();
    if (!query) { landingSearchStatus.textContent = missionCatalog.length ? "Browse by rank or search all missions." : ""; return; }
    if (!missionCatalog.length) { landingSearchStatus.textContent = "Missions are unavailable right now."; return; }
    var matches = missionCatalog.filter(function (m) {
      return [m.title, m.characterName, m.reward_character_name].some(function (value) {
        return String(value || "").toLowerCase().includes(query);
      });
    });
    landingSearchStatus.textContent = matches.length ? matches.length + (matches.length === 1 ? " mission found" : " missions found") : "No missions match your search.";
    matches.forEach(function (m) { landingSearchResults.appendChild(buildCard(m)); });
  }

  // ── DETAIL ──────────────────────────────────────────────
  // A locked mission shows only what it takes to unlock it, never its goals or reward.
  function renderLockedDetail(mission) {
    var mrank = rankOf(mission);
    var mmeta = RANK_META[mrank];
    var crumb = document.createElement("div");
    crumb.className = "ms-crumb";
    crumb.innerHTML = '<a href="index.html">Naruto-Arena</a> &gt; ' +
      '<a href="missions.html">Ninja Missions</a> &gt; ' +
      '<a href="missions.html?rank=' + mrank + '">' + mmeta.label + '</a>';
    var nav = document.createElement("div");
    nav.className = "ms-detail-nav";
    var back = document.createElement("a");
    back.href = "missions.html?rank=" + mrank;
    back.textContent = "‹ Back to " + mmeta.label;
    nav.appendChild(back);
    var panel = document.createElement("section");
    panel.className = "ms-locked-panel";
    var pill = document.createElement("span");
    pill.className = "ms-status-pill locked";
    pill.textContent = "✕ Locked";
    panel.appendChild(pill);
    var title = document.createElement("h1");
    title.className = "ms-detail-title";
    title.textContent = mission.title;
    panel.appendChild(title);
    var note = document.createElement("p");
    note.className = "ms-locked-note";
    note.textContent = "This mission's goals and reward are revealed once you unlock it. To unlock it:";
    panel.appendChild(note);
    panel.appendChild(buildUnlockList(mission, true));
    detailView.appendChild(crumb);
    detailView.appendChild(nav);
    detailView.appendChild(panel);
  }

  function renderDetail(mission) {
    if (!detailView || !mission) return;
    detailView.innerHTML = "";
    if (statusOf(mission) === "locked") { renderLockedDetail(mission); return; }
    var idx = missionCatalog.indexOf(mission);
    var next = missionCatalog[(idx + 1 + missionCatalog.length) % missionCatalog.length];

    var crumb = document.createElement("div");
    var mrank = rankOf(mission);
    var mmeta = RANK_META[mrank];
    crumb.className = "ms-crumb";
    crumb.innerHTML = '<a href="index.html">Naruto-Arena</a> &gt; ' +
      '<a href="missions.html">Ninja Missions</a> &gt; ' +
      '<a href="missions.html?rank=' + mrank + '">' + mmeta.label + '</a> &gt; ' +
      '<span class="cur">' + mission.title + '</span>';

    var nav = document.createElement("div");
    nav.className = "ms-detail-nav";
    var back = document.createElement("a");
    back.href = "missions.html?rank=" + mrank;
    back.textContent = "‹ Back to " + mmeta.label;
    var nextLink = document.createElement("a");
    nextLink.href = "missions.html?mission=" + encodeURIComponent(next.missionId);
    nextLink.innerHTML = 'View <span class="accent">' + (next.characterName || next.title) + '</span> ›';
    nav.appendChild(back); nav.appendChild(nextLink);

    var lvl = document.createElement("div");
    lvl.className = "ms-detail-level";
    lvl.textContent = "Level " + (getLevelRequirementValue(mission) || 1);
    var title = document.createElement("h1");
    title.className = "ms-detail-title";
    title.textContent = mission.title;

    var gridEl = document.createElement("div");
    gridEl.className = "ms-detail-grid";

    // art column
    var art = document.createElement("img");
    art.className = "ms-detail-art";
    art.src = mission.image || mission.portrait || "deadcharacter.png";
    art.alt = mission.imageAlt || mission.title;

    // information + requirements column
    var infoCol = document.createElement("div");
    infoCol.className = "ms-detail-info";
    var infoHead = document.createElement("div"); infoHead.className = "ms-col-head"; infoHead.textContent = "› Information";
    infoCol.appendChild(infoHead);
    var lt = document.createElement("p"); lt.className = "ms-col-line"; lt.innerHTML = '<strong>Mission Type:</strong> <a href="missions.html?rank=' + mrank + '">' + mmeta.label + "</a>"; infoCol.appendChild(lt);
    if (mission.characterName) { var l3 = document.createElement("p"); l3.className = "ms-col-line"; l3.innerHTML = "<strong>Featured:</strong> " + mission.characterName; infoCol.appendChild(l3); }
    var reqLines = getRequirementLines(mission);
    var reqSub = document.createElement("div"); reqSub.className = "ms-col-sub";
    var reqHead = document.createElement("div"); reqHead.className = "ms-col-head"; reqHead.textContent = "› Requirements"; reqSub.appendChild(reqHead);
    var rLvl = document.createElement("p"); rLvl.className = "ms-col-line"; rLvl.innerHTML = "<strong>Level required:</strong> " + (getLevelRequirementValue(mission) || "Any"); reqSub.appendChild(rLvl);
    reqLines.forEach(function (r) { var p = document.createElement("p"); p.className = "ms-col-line"; p.textContent = r; reqSub.appendChild(p); });
    infoCol.appendChild(reqSub);

    // goals column
    var goalsCol = document.createElement("div");
    goalsCol.className = "ms-detail-goals";
    var goalsHead = document.createElement("div"); goalsHead.className = "ms-col-head"; goalsHead.textContent = "› Goals"; goalsCol.appendChild(goalsHead);
    var goals = Array.isArray(mission.goals) ? mission.goals : [];
    if (!goals.length) { var ge = document.createElement("p"); ge.className = "ms-col-line"; ge.textContent = "Finish the mission to unlock its reward."; goalsCol.appendChild(ge); }
    else goals.forEach(function (g, gi) { var p = document.createElement("p"); p.className = "ms-col-line"; p.textContent = formatMissionGoal(g, getGoalProgress(mission.missionId, gi)); goalsCol.appendChild(p); });

    // reward column
    var rewardCol = document.createElement("div");
    rewardCol.className = "ms-detail-reward";
    var rewardHead = document.createElement("div"); rewardHead.className = "ms-col-head reward"; rewardHead.textContent = "› Reward"; rewardCol.appendChild(rewardHead);
    var multipleRewards = mission.reward_characters && mission.reward_characters.length > 1;
    var rcn = multipleRewards
      ? getRewardText(mission).replace(/^Unlock\s+/i, "").replace(/\.$/, "")
      : String((mission.reward_character_name) || (mission.reward_character) || "").trim();
    if (rcn) {
      var rc = document.createElement("div"); rc.className = "ms-reward-char";
      var rcLabel = document.createElement("p"); rcLabel.className = "ms-col-line"; rcLabel.textContent = multipleRewards ? "Characters unlocked:" : "Character unlocked:"; rewardCol.appendChild(rcLabel);
      if (multipleRewards) {
        var portraits = document.createElement("div"); portraits.className = "ms-reward-portraits";
        mission.reward_characters.forEach(function (characterId) {
          var character = characterRoster.find(function (entry) { return entry && entry.characterId === characterId; });
          if (!character || !character.facePicture) return;
          var image = document.createElement("img"); image.src = character.facePicture;
          image.alt = character.name || characterId;
          image.addEventListener("error", function () { image.remove(); });
          portraits.appendChild(image);
        });
        rc.appendChild(portraits);
      } else if (mission.portrait) { var rimg = document.createElement("img"); rimg.src = mission.portrait; rimg.alt = rcn; rc.appendChild(rimg); }
      var rname = document.createElement("div"); rname.className = "ms-reward-name"; rname.textContent = rcn; rc.appendChild(rname);
      rewardCol.appendChild(rc);
      var completionBonus = document.createElement("p");
      completionBonus.className = "ms-col-line";
      completionBonus.style.color = "#f3cf7a";
      completionBonus.style.marginTop = "8px";
      completionBonus.innerHTML = "<strong>Bonus Reward:</strong> +250 Ryo";
      rewardCol.appendChild(completionBonus);
    } else {
      var rtext = document.createElement("p"); rtext.className = "ms-col-line"; rtext.textContent = getRewardText(mission) || "Mission completion reward."; rewardCol.appendChild(rtext);
      var completionBonus = document.createElement("p");
      completionBonus.className = "ms-col-line";
      completionBonus.style.color = "#f3cf7a";
      completionBonus.style.marginTop = "8px";
      completionBonus.innerHTML = "<strong>Bonus Reward:</strong> +250 Ryo";
      rewardCol.appendChild(completionBonus);
    }

    gridEl.appendChild(art);
    gridEl.appendChild(infoCol);
    gridEl.appendChild(goalsCol);
    gridEl.appendChild(rewardCol);

    detailView.appendChild(crumb);
    detailView.appendChild(nav);
    detailView.appendChild(lvl);
    detailView.appendChild(title);
    detailView.appendChild(gridEl);
  }

  function showOnly(view) {
    if (landingView) landingView.hidden = view !== "landing";
    if (categoryView) categoryView.hidden = view !== "category";
    if (detailView) { detailView.hidden = view !== "detail"; if (view !== "detail") detailView.innerHTML = ""; }
  }
  function route() {
    var id = getParam("mission");
    var rank = (getParam("rank") || "").toLowerCase();
    if (id && missionMap.has(id)) {
      showOnly("detail");
      renderDetail(missionMap.get(id));
      window.scrollTo(0, 0);
    } else if (RANK_META[rank]) {
      showOnly("category");
      renderCategory(rank);
      window.scrollTo(0, 0);
    } else {
      showOnly("landing");
      renderLanding();
      window.scrollTo(0, 0);
    }
  }
  // re-route on in-page query changes (e.g. browser back/forward)
  window.addEventListener("popstate", route);

  // ── load ────────────────────────────────────────────────
  async function loadPlayerLevel() {
    try {
      var res = await fetch("/api/me", { credentials: "same-origin" });
      if (!res.ok) return;
      var data = await res.json().catch(function () { return {}; });
      var level = Number(data && data.user && data.user.profile && data.user.profile.ladder && data.user.profile.ladder.level);
      if (Number.isFinite(level) && level > 0) currentPlayerLevel = level;
    } catch (e) {}
  }

  async function loadMissions() {
    try {
      setStatus("Loading missions…");
      await loadPlayerLevel();
      var res = await fetch("/api/missions", { credentials: "same-origin" });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data && data.error ? data.error : "Unable to load missions.");
      setMissionCatalog(data && Array.isArray(data.missions) ? data.missions : []);
      setMissionProgress(data && data.missionProgressByMissionId ? data.missionProgressByMissionId : {});
      if (!missionCatalog.length) { setMissionCatalog(defaultMissionCatalog); setMissionProgress({}); }
      setStatus("");
      route();
    } catch (e) {
      setMissionCatalog(defaultMissionCatalog);
      setMissionProgress({});
      setStatus("Using local mission data while the server is unavailable.", true);
      route();
    }
  }

  function refreshCategory() {
    var rank = (getParam("rank") || "").toLowerCase();
    if (RANK_META[rank] && !getParam("mission")) renderCategory(rank);
  }
  if (searchInput) searchInput.addEventListener("input", refreshCategory);
  if (availableOnly) availableOnly.addEventListener("change", refreshCategory);
  if (landingSearchInput) landingSearchInput.addEventListener("input", renderLanding);

  loadMissions();
}());
