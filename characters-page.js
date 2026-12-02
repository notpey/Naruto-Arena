(function () {
  var roster = Array.isArray(window.characters) ? window.characters
    : (typeof characters !== "undefined" && Array.isArray(characters) ? characters : []);
  var missionByMissionId = new Map();

  var searchInput = document.getElementById("gi-search-input");
  var listView = document.getElementById("gi-list-view");
  var detailView = document.getElementById("gi-detail-view");
  var grid = document.getElementById("gi-grid");
  var characterCount = document.getElementById("gi-character-count");
  var BASE_SKILL_COUNT = 4;

  function charId(c) {
    return String((c && (c.characterId || c.id)) || "").trim();
  }
  function charDesc(c) {
    if (!c) return "";
    if (typeof c.characterdescription === "string" && c.characterdescription.trim()) return c.characterdescription.trim();
    if (typeof c.characterdeescription === "string" && c.characterdeescription.trim()) return c.characterdeescription.trim();
    return "No character description is available yet.";
  }
  function visibleSkills(c) {
    var s = c && Array.isArray(c.skills) ? c.skills : [];
    // Alternate forms with their own name (Raikiri) belong on this page, badged via
    // isAlternateSkill below. Same-named alternates (Haku's area Flying Needles) are the
    // same skill working differently, so skill-visibility.js leaves them out.
    if (window.ArenaSkillVisibility) return window.ArenaSkillVisibility.previewSkills(s);
    return s.filter(function (sk) { return sk && !sk.omitFromSelectionViewer; });
  }
  function isAlternateSkill(sk, index) {
    if (!sk) return false;
    if (sk.alternate === true || sk.isAlternate === true || sk.alt === true) return true;
    return index >= BASE_SKILL_COUNT;
  }
  function findById(id) {
    id = String(id || "").trim();
    for (var i = 0; i < roster.length; i++) { if (charId(roster[i]) === id) return i; }
    return -1;
  }
  function getParam() {
    try { return new URLSearchParams(window.location.search).get("character") || ""; }
    catch (e) { return ""; }
  }

  if (characterCount) characterCount.textContent = String(roster.length).padStart(2, "0");

  // ── GRID ────────────────────────────────────────────────
  function renderGrid(query) {
    if (!grid) return;
    query = String(query || "").trim().toLowerCase();
    var list = roster.filter(function (c) {
      return !query || String(c && c.name || "").toLowerCase().indexOf(query) !== -1;
    });
    grid.innerHTML = "";
    if (!list.length) {
      grid.innerHTML = '<div class="gi-empty">No characters matched your search. Try a shorter name or clear the search.</div>';
      return;
    }
    list.forEach(function (c) {
      var a = document.createElement("a");
      a.className = "gi-tile";
      a.href = "charactersandskills.html?character=" + encodeURIComponent(charId(c));
      var img = document.createElement("img");
      img.loading = "lazy";
      img.src = c && c.facePicture ? String(c.facePicture) : "deadcharacter-remaster.png?v=2";
      img.onerror = function () { this.src = "deadcharacter-remaster.png?v=2"; };
      img.alt = c && c.name ? String(c.name) : "Character";
      var name = document.createElement("div");
      name.className = "gi-tile-name";
      name.textContent = c && c.name ? String(c.name) : "Unknown";
      a.appendChild(img);
      a.appendChild(name);
      grid.appendChild(a);
    });
  }

  // ── PIPS ────────────────────────────────────────────────
  function pips(energy) {
    var wrap = document.createElement("span");
    wrap.className = "gi-pips";
    var items = Array.isArray(energy) ? energy : [];
    if (!items.length) { wrap.textContent = "None"; return wrap; }
    items.forEach(function (e) {
      var pip = document.createElement("span");
      pip.className = "gi-pip " + (String(e || "").trim().toLowerCase() || "random");
      pip.title = e;
      wrap.appendChild(pip);
    });
    return wrap;
  }

  // ── DETAIL ──────────────────────────────────────────────
  function renderDetail(index) {
    var c = roster[index];
    if (!detailView || !c) return;
    detailView.innerHTML = "";

    var crumb = document.createElement("div");
    crumb.className = "gi-crumb";
    crumb.innerHTML = '<a href="index.html">Naruto-Arena</a> &gt; <a href="charactersandskills.html">Characters &amp; Skills</a> &gt; <span class="cur">' +
      (c.name ? String(c.name) : "Character") + '</span>';

    var nav = document.createElement("div");
    nav.className = "gi-detail-nav";
    var back = document.createElement("a");
    back.href = "charactersandskills.html";
    back.textContent = "< Back to character list";
    back.addEventListener("click", function (e) {
      e.preventDefault();
      if (window.history && window.history.pushState) {
        window.history.pushState(null, "", "charactersandskills.html");
      }
      showList("characters");
      renderGrid(searchInput ? searchInput.value : "");
      window.scrollTo(0, 0);
    });
    var next = roster[(index + 1) % roster.length];
    var nextLink = document.createElement("a");
    nextLink.href = "charactersandskills.html?character=" + encodeURIComponent(charId(next));
    nextLink.innerHTML = 'View <span class="accent">' + (next && next.name ? String(next.name) : "Next") + '</span> ›';
    nav.appendChild(back);
    nav.appendChild(nextLink);

    var head = document.createElement("div");
    head.className = "gi-char-head";
    var face = document.createElement("img");
    face.className = "gi-char-face";
    face.src = c.facePicture ? String(c.facePicture) : "deadcharacter-remaster.png?v=2";
    face.onerror = function () { this.src = "deadcharacter-remaster.png?v=2"; };
    face.alt = c.name ? String(c.name) : "";
    var info = document.createElement("div");
    info.className = "gi-char-info";
    var titlerow = document.createElement("div");
    titlerow.className = "gi-char-titlerow";
    var nm = document.createElement("h1");
    nm.className = "gi-char-name";
    nm.textContent = c.name ? String(c.name) : "Unknown Character";
    titlerow.appendChild(nm);
    var desc = document.createElement("p");
    desc.className = "gi-char-desc";
    desc.textContent = charDesc(c);
    var meta = document.createElement("div");
    meta.className = "gi-char-meta";
    var health = document.createElement("span");
    health.textContent = "100 max health";
    meta.appendChild(health);
    var mission = document.createElement("span");
    mission.appendChild(document.createTextNode("Mission: "));
    var requiredMissionId = String(c.requiredMissionId || "").trim();
    if (requiredMissionId) {
      var requiredMission = missionByMissionId.get(requiredMissionId);
      var missionLink = document.createElement("a");
      missionLink.href = "missions.html?mission=" + encodeURIComponent(requiredMissionId);
      missionLink.textContent = requiredMission && requiredMission.title
        ? requiredMission.title
        : requiredMissionId;
      mission.appendChild(missionLink);
    } else {
      mission.appendChild(document.createTextNode("None"));
    }
    meta.appendChild(mission);
    info.appendChild(titlerow);
    info.appendChild(desc);
    info.appendChild(meta);
    head.appendChild(face);
    head.appendChild(info);

    detailView.appendChild(crumb);
    detailView.appendChild(nav);
    detailView.appendChild(head);

    if (c.passive && c.passive.name) {
      var passive = document.createElement("article");
      passive.className = "gi-passive";
      var passiveHead = document.createElement("div");
      passiveHead.className = "gi-skill-head";
      var passiveImg = document.createElement("img");
      passiveImg.className = "gi-skill-img";
      passiveImg.src = c.passive.icon || "deadcharacter-remaster.png?v=2";
      passiveImg.onerror = function () { this.src = "deadcharacter-remaster.png?v=2"; };
      passiveImg.alt = c.passive.name;
      var passiveText = document.createElement("div");
      var passiveLabel = document.createElement("span");
      passiveLabel.className = "gi-skill-kicker";
      passiveLabel.textContent = "Passive skill";
      var passiveName = document.createElement("h2");
      passiveName.className = "gi-skill-name";
      passiveName.textContent = c.passive.name;
      var passiveDescription = document.createElement("p");
      passiveDescription.className = "gi-skill-desc";
      window.renderSkillDescription(passiveDescription, c.passive.description || "", (c.skills || []).map(function (entry) { return entry && entry.name; }));
      passiveText.appendChild(passiveLabel);
      passiveText.appendChild(passiveName);
      passiveText.appendChild(passiveDescription);
      passiveHead.appendChild(passiveImg);
      passiveHead.appendChild(passiveText);
      passive.appendChild(passiveHead);
      detailView.appendChild(passive);
    }

    var skills = visibleSkills(c);
    var skillsWrap = document.createElement("div");
    skillsWrap.className = "gi-skills";
    if (!skills.length) {
      var empty = document.createElement("div");
      empty.className = "gi-empty";
      empty.textContent = "No visible skills for this character.";
      skillsWrap.appendChild(empty);
    } else {
      skills.forEach(function (sk, skillIndex) {
        var altSkill = isAlternateSkill(sk, skillIndex);
        var card = document.createElement("article");
        card.className = altSkill ? "gi-skill alt" : "gi-skill";

        var hd = document.createElement("div");
        hd.className = "gi-skill-head";
        var img = document.createElement("img");
        img.className = "gi-skill-img";
        img.src = sk.skillimage ? String(sk.skillimage) : "deadcharacter-remaster.png?v=2";
        img.onerror = function () { this.src = "deadcharacter-remaster.png?v=2"; };
        img.alt = sk.name ? String(sk.name) : "Skill";
        var col = document.createElement("div");
        var labelrow = document.createElement("div");
        labelrow.className = "gi-skill-labelrow";
        if (altSkill) {
          var altBadge = document.createElement("span");
          altBadge.className = "gi-alt-badge";
          altBadge.textContent = "Alternate Skill";
          labelrow.appendChild(altBadge);
        }
        var sname = document.createElement("div");
        sname.className = "gi-skill-name";
        sname.textContent = sk.name ? String(sk.name) : "Unknown Skill";
        var sdesc = document.createElement("p");
        sdesc.className = "gi-skill-desc";
        window.renderSkillDescription(sdesc, sk.skilldescription ? String(sk.skilldescription) : "No description available.", (c.skills || []).map(function (entry) { return entry && entry.name; }));
        col.appendChild(labelrow);
        col.appendChild(sname);
        col.appendChild(sdesc);
        hd.appendChild(img);
        hd.appendChild(col);

        var meta = document.createElement("div");
        meta.className = "gi-skill-meta";
        var cd = sk.cooldown === 0 ? "None" : (sk.cooldown != null ? String(sk.cooldown) : "None");
        var cls = Array.isArray(sk.classes)
          ? sk.classes.filter(function (x) { return String(x || "").trim().toLowerCase() !== "invisible"; })
          : [];
        var seg1 = document.createElement("span");
        seg1.className = "seg";
        seg1.innerHTML = '<span class="lbl">Cooldown</span> <span class="val">' + cd + '</span>';
        var seg2 = document.createElement("span");
        seg2.className = "seg";
        seg2.innerHTML = '<span class="lbl">Classes</span> <span class="val">' + (cls.length ? cls.join(", ") : "None") + '</span>';
        var seg3 = document.createElement("span");
        seg3.className = "seg";
        var lbl3 = document.createElement("span"); lbl3.className = "lbl"; lbl3.textContent = "Chakra cost";
        seg3.appendChild(lbl3);
        seg3.appendChild(document.createTextNode(" "));
        seg3.appendChild(pips(sk.energy));
        meta.appendChild(seg1);
        meta.appendChild(seg2);
        meta.appendChild(seg3);

        card.appendChild(hd);
        card.appendChild(meta);
        skillsWrap.appendChild(card);
      });
    }
    detailView.appendChild(skillsWrap);
  }

  // ── VIEW SWITCH ─────────────────────────────────────────
  function showList() {
    document.body.classList.remove("gi-detail-mode");
    if (detailView) { detailView.hidden = true; detailView.innerHTML = ""; }
    if (listView) listView.hidden = false;
    if (grid) grid.hidden = false;
  }

  function route() {
    var id = getParam();
    if (id) {
      var idx = findById(id);
      if (idx !== -1) {
        document.body.classList.add("gi-detail-mode");
        if (listView) listView.hidden = true;
        if (detailView) detailView.hidden = false;
        renderDetail(idx);
        window.scrollTo(0, 0);
        return;
      }
    }
    if (detailView) detailView.hidden = true;
    if (listView) listView.hidden = false;
    showList();
    renderGrid(searchInput ? searchInput.value : "");
  }
  if (searchInput) searchInput.addEventListener("input", function () { renderGrid(searchInput.value); });

  route();

  fetch("/api/characters", { credentials: "same-origin" })
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (data && data.ok && Array.isArray(data.characters) && data.characters.length) {
        roster = data.characters;
        if (characterCount) characterCount.textContent = String(roster.length).padStart(2, "0");
        if (detailView && !detailView.hidden) {
          route();
        } else {
          renderGrid(searchInput ? searchInput.value : "");
        }
      }
    })
    .catch(function () {});

  fetch("/api/missions", { credentials: "same-origin" })
    .then(function (res) { return res.json(); })
    .then(function (data) {
      (data && Array.isArray(data.missions) ? data.missions : []).forEach(function (m) {
        if (m && m.missionId) missionByMissionId.set(m.missionId, m);
      });
      // Re-render if a character detail happens to already be open, so the
      // "requirements to unlock" link picks up the mission's real title.
      if (detailView && !detailView.hidden) route();
    })
    .catch(function () {});
}());
