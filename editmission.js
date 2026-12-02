(function () {
  const list = document.getElementById("mission-list");
  const listSearch = document.getElementById("mission-list-search");
  const listSort = document.getElementById("mission-list-sort");
  const status = document.getElementById("mission-editor-status");
  const fields = {
    missionId: document.getElementById("mission-id"),
    title: document.getElementById("mission-title"),
    levelRequirement: document.getElementById("mission-level-requirement"),
    missionRank: document.getElementById("mission-rank"),
    reward: document.getElementById("mission-reward"),
    rewardCharacter: document.getElementById("mission-reward-character"),
    rewardCharacters: document.getElementById("mission-reward-characters"),
    modeQuick: document.getElementById("mission-mode-quick"),
    modeLadder: document.getElementById("mission-mode-ladder"),
    image: document.getElementById("mission-image"),
    imageAlt: document.getElementById("mission-image-alt"),
    characterName: document.getElementById("mission-character-name"),
    portrait: document.getElementById("mission-portrait"),
    portraitAlt: document.getElementById("mission-portrait-alt"),
    sortOrder: document.getElementById("mission-sort-order"),
    hidden: document.getElementById("mission-hidden"),
  };
  const goalBox = document.getElementById("mission-goals");
  const addBtn = document.getElementById("mission-add-button");
  const reloadBtn = document.getElementById("mission-reload-button");
  const addGoalBtn = document.getElementById("mission-add-goal");
  const saveBtn = document.getElementById("mission-save-button");
  const deleteBtn = document.getElementById("mission-delete-button");
  const goalPopup = document.getElementById("mission-goal-popup");
  const goalPopupTitle = document.getElementById("mission-goal-popup-title");
  const goalTypeField = document.getElementById("mission-goal-type");
  const goalTextField = document.getElementById("mission-goal-text");
  const goalTextWrap = document.getElementById("mission-goal-text-field");
  const goalCharacterWrap = document.getElementById("mission-goal-character-field");
  const goalCharacterField = document.getElementById("mission-goal-character");
  const goalCharacterTwoWrap = document.getElementById("mission-goal-character-two-field");
  const goalCharacterTwoField = document.getElementById("mission-goal-character-two");
  const goalTagWrap = document.getElementById("mission-goal-tag-field");
  const goalTagField = document.getElementById("mission-goal-tag");
  const goalTagLabelWrap = document.getElementById("mission-goal-tag-label-field");
  const goalTagLabelField = document.getElementById("mission-goal-tag-label");
  const goalCountWrap = document.getElementById("mission-goal-count-field");
  const goalCountLabel = document.getElementById("mission-goal-count-label");
  const goalCountField = document.getElementById("mission-goal-count");
  const goalRankWrap = document.getElementById("mission-goal-rank-field");
  const goalRankField = document.getElementById("mission-goal-rank");
  const goalPopupSave = document.getElementById("mission-goal-save");
  const goalPopupCancel = document.getElementById("mission-goal-cancel");
  const goalTypeHelp = document.getElementById("mission-goal-type-help");
  const goalCharactersWrap = document.getElementById("mission-goal-characters-field");
  const goalCharactersLabel = document.getElementById("mission-goal-characters-label");
  const goalCharactersHelp = document.getElementById("mission-goal-characters-help");
  const goalGroupNameWrap = document.getElementById("mission-goal-group-name-field");
  const goalGroupNameField = document.getElementById("mission-goal-group-name");
  const goalGroupNameHelp = document.getElementById("mission-goal-group-name-help");
  const goalSkillsWrap = document.getElementById("mission-goal-skills-field");
  const goalSkillClassWrap = document.getElementById("mission-goal-skill-class-field");
  const goalSkillClassField = document.getElementById("mission-goal-skill-class");
  const goalTagTitle = document.getElementById("mission-goal-tag-title");
  const goalTagAnyone = document.getElementById("mission-goal-tag-anyone");
  const goalTagLabelTitle = goalTagLabelWrap ? goalTagLabelWrap.querySelector(".ap-label") : null;
  // Goal types that pick several characters from a list.
  const MULTI_CHARACTER_GOALS = ["win_matches_any", "win_streak_any", "win_matches_against_any", "kill_enemies"];
  // Goal types that count something in the battle; they only need a number.
  const COUNT_ONLY_GOALS = ["heal_allies", "heal_health", "use_anti_heal"];
  // Old names for the exam teams (Teams 9 and 10 were swapped); shown as the right team.
  const LEGACY_GROUPS = { "exam-team-8": "team-8", "exam-team-9": "team-10", "exam-team-10": "team-9" };

  // A list of tick boxes with a filter box. Ticked values that aren't in the list (a character
  // not built yet) stay ticked and are shown at the top.
  function createChecklist(root, getItems, filterPlaceholder) {
    root.innerHTML = "";
    const filter = document.createElement("input");
    filter.type = "search";
    filter.className = "ap-input";
    filter.placeholder = filterPlaceholder;
    filter.autocomplete = "off";
    filter.dataset.noDirty = "true";
    const box = document.createElement("div");
    box.className = "ap-checklist-items";
    const picked = document.createElement("p");
    picked.className = "ap-checklist-picked";
    root.append(filter, box, picked);
    let selected = [];
    const labelFor = (value) => {
      const item = getItems().find((entry) => entry.value === value);
      return item ? item.label : value;
    };
    function updatePicked() {
      picked.textContent = selected.length ? "Ticked: " + selected.map(labelFor).join(", ") : "None ticked.";
    }
    function render() {
      const query = filter.value.trim().toLowerCase();
      const items = getItems();
      const known = new Set(items.map((item) => item.value));
      const all = selected.filter((value) => !known.has(value))
        .map((value) => ({ value, label: value, hint: "not on the roster yet" }))
        .concat(items);
      const ordered = all.filter((item) => selected.includes(item.value))
        .concat(all.filter((item) => !selected.includes(item.value)));
      box.innerHTML = "";
      ordered
        .filter((item) => !query || (item.label + " " + (item.hint || "") + " " + item.value).toLowerCase().includes(query))
        .forEach((item) => {
          const row = document.createElement("label");
          row.className = "ap-checklist-item";
          const input = document.createElement("input");
          input.type = "checkbox";
          input.checked = selected.includes(item.value);
          input.addEventListener("change", () => {
            selected = input.checked
              ? selected.concat(item.value)
              : selected.filter((value) => value !== item.value);
            updatePicked();
          });
          const name = document.createElement("span");
          name.textContent = item.label;
          row.append(input, name);
          if (item.hint) {
            const hint = document.createElement("span");
            hint.className = "ap-checklist-hint";
            hint.textContent = item.hint;
            row.append(hint);
          }
          box.appendChild(row);
        });
      if (!box.children.length) {
        const empty = document.createElement("p");
        empty.className = "ap-checklist-hint";
        empty.textContent = "Nothing matches.";
        box.appendChild(empty);
      }
      updatePicked();
    }
    filter.addEventListener("input", render);
    return {
      set(values) {
        selected = Array.from(new Set((Array.isArray(values) ? values : []).filter(Boolean)));
        filter.value = "";
        render();
      },
      get() { return selected.slice(); },
      render,
    };
  }
  // Characters as checklist items; two characters sharing a name show their ID.
  function characterItems() {
    const counts = {};
    characterCatalog.forEach((character) => { counts[character.name] = (counts[character.name] || 0) + 1; });
    return characterCatalog.map((character) => ({
      value: character.characterId,
      label: character.name,
      hint: counts[character.name] > 1 ? character.characterId : "",
    }));
  }
  function skillItems() {
    return characterCatalog.flatMap((character) => (character.skills || []).map((skill) => ({
      value: skill.id, label: skill.name, hint: character.name,
    })));
  }
  function findSkill(skillId) {
    for (const character of characterCatalog) {
      const skill = (character.skills || []).find((entry) => entry.id === skillId);
      if (skill) return { skill, character };
    }
    return null;
  }
  const goalCharacters = createChecklist(document.getElementById("mission-goal-characters"), characterItems, "Filter characters");
  const goalSkills = createChecklist(document.getElementById("mission-goal-skills"), skillItems, "Filter skills or characters");
  const excludedCharacters = createChecklist(document.getElementById("mission-excluded-characters"), characterItems, "Filter characters");
  const excludedLabelField = document.getElementById("mission-excluded-label");
  const requiredMissions = createChecklist(document.getElementById("mission-required-missions"), () =>
    missions.filter((mission) => mission.missionId !== selectedId).map((mission) => ({
      value: mission.missionId, label: mission.title, hint: "Level " + (mission.level_requirement || 1),
    })), "Filter missions");
  let missions = [];
  let selectedId = "";
  let characterCatalog = [];
  let goalItems = [];
  let editingGoalIndex = null;
  // Unsaved-change tracking for the open mission.
  const editorBody = document.getElementById("mission-editor-body");
  const saveBar = document.getElementById("mission-savebar");
  let dirty = false;
  // Missions added this visit and not saved yet: their ID follows the title until the first save.
  const unsavedIds = new Set();
  let idTouched = false;
  function setDirty(value) {
    dirty = value;
    if (saveBar) saveBar.classList.toggle("is-dirty", value);
    if (value) setStatus("Unsaved changes.");
  }
  function confirmDiscard() {
    return !dirty || window.confirm("You have unsaved changes to this mission. Discard them?");
  }
  function uniqueMissionId(base, ignoreId) {
    const root = slugify(base) || "mission";
    let candidate = root;
    let n = 2;
    while (missions.some((m) => m.missionId === candidate && m.missionId !== ignoreId)) {
      candidate = root + "-" + n;
      n += 1;
    }
    return candidate;
  }

  const slugify = (v) => String(v || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const cleanList = (v) => (Array.isArray(v) ? v.map((x) => String(x || "").trim()).filter(Boolean) : []);
  const cleanModes = (v) => {
    const list = Array.isArray(v) ? v : [];
    const modes = list.map((x) => String(x || "").trim().toLowerCase()).filter((x) => x === "quick" || x === "ladder");
    if (!modes.length) {
      return ["quick", "ladder"];
    }
    return Array.from(new Set(modes));
  };
  const normalizeCharacterId = (v) => String(v || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const normalizeGoal = (entry) => {
    if (typeof entry === "string") {
      const text = entry.trim();
      if (!text) return null;
      const reachRankMatch = text.match(/^Reach\s+rank\s+(\d+)(?:\.\s*\(0\/\d+\))?$/i);
      if (reachRankMatch) {
        return {
          type: "reach_rank",
          rank: Number(reachRankMatch[1]) || 0,
        };
      }
      const winMatchesMatch = text.match(/^Win\s+(\d+)\s+matches?\s+with\s+(.+?)(?:\.\s*\(0\/\d+\))?$/i);
      if (winMatchesMatch) {
        const characterName = String(winMatchesMatch[2] || "").trim();
        return {
          type: "win_matches",
          character_id: normalizeCharacterId(characterName),
          character_name: characterName,
          wins: Number(winMatchesMatch[1]) || 0,
        };
      }
      const winSameTeamMatch = text.match(/^Win\s+(\d+)\s+games?\s+with\s+(.+?)\s+and\s+(.+?)\s+on\s+the\s+same\s+team(?:\.\s*\(0\/\d+\))?$/i);
      if (winSameTeamMatch) {
        const firstCharacterName = String(winSameTeamMatch[2] || "").trim();
        const secondCharacterName = String(winSameTeamMatch[3] || "").trim();
        return {
          type: "win_matches_same_team",
          character_ids: [normalizeCharacterId(firstCharacterName), normalizeCharacterId(secondCharacterName)].filter(Boolean),
          character_names: [firstCharacterName, secondCharacterName].filter(Boolean),
          wins: Number(winSameTeamMatch[1]) || 0,
        };
      }
      const winStreakMatch = text.match(/^Win\s+(\d+)\s+battles?\s+in\s+a\s+row\s+with\s+(.+?)(?:\.\s*\(0\/\d+\))?$/i);
      if (winStreakMatch) {
        const characterName = String(winStreakMatch[2] || "").trim();
        return {
          type: "win_streak",
          character_id: normalizeCharacterId(characterName),
          character_name: characterName,
          wins: Number(winStreakMatch[1]) || 0,
        };
      }
      return { type: "text", text };
    }
    const source = entry && typeof entry === "object" ? entry : {};
    const type = String(source.type || source.goalType || source.kind || "text").trim().toLowerCase();
    const wins = Number(source.wins ?? source.count ?? source.target ?? 0) || 0;
    const characterId = normalizeCharacterId(source.character_id || source.characterId || source.character || "");
    const characterName = String(source.character_name || source.characterName || "").trim();
    const rank = Number(source.rank ?? source.level ?? source.target ?? source.goal ?? source.value ?? 0) || 0;
    if (type === "reach_rank") {
      if (!rank) return null;
      return {
        type: "reach_rank",
        rank,
      };
    }
    if (type === "win_matches_same_team") {
      const characterIds = (
        Array.isArray(source.character_ids)
          ? source.character_ids
          : [
              source.character_id || source.characterId || source.character || "",
              source.teammate_character_id || source.teammateCharacterId || source.character_two_id || source.characterTwoId || "",
            ]
      ).map(normalizeCharacterId).filter(Boolean);
      const uniqueCharacterIds = Array.from(new Set(characterIds)).slice(0, 2);
      const characterNames = (
        Array.isArray(source.character_names)
          ? source.character_names
          : [
              source.character_name || source.characterName || uniqueCharacterIds[0] || "",
              source.teammate_character_name || source.teammateCharacterName || source.character_two_name || source.characterTwoName || uniqueCharacterIds[1] || "",
            ]
      ).map((value) => String(value || "").trim());
      if (!wins || uniqueCharacterIds.length < 2) return null;
      return {
        type,
        character_ids: uniqueCharacterIds,
        character_names: [
          characterNames[0] || uniqueCharacterIds[0],
          characterNames[1] || uniqueCharacterIds[1],
        ],
        wins,
      };
    }
    if (["win_matches_tag", "win_matches_against_tag", "win_matches_all_team_tag", "win_matches_tag_members"].includes(type)) {
      const tag = String(source.character_tag || source.characterTag || "").trim().toLowerCase();
      return wins && tag ? { type, character_tag: tag, character_name: characterName, wins } : null;
    }
    if (type === "win_matches" || type === "win_streak") {
      if (!wins) return null;
      return {
        type,
        character_id: characterId,
        character_name: characterName || characterId,
        wins,
      };
    }
    if (type === "win_streak_any" || type === "win_matches_any") {
      const characterIds = (Array.isArray(source.character_ids) ? source.character_ids : [])
        .map(normalizeCharacterId)
        .filter(Boolean);
      const uniqueCharacterIds = Array.from(new Set(characterIds));
      const rawCharacterNames = Array.isArray(source.character_names) ? source.character_names : [];
      const characterNames = uniqueCharacterIds.map((id, idx) => String(rawCharacterNames[idx] || id || "").trim());
      const groupLabel = String(source.character_name || source.group_label || "").trim();
      if (!wins || (uniqueCharacterIds.length < 2 && !groupLabel)) return null;
      return {
        type,
        character_ids: uniqueCharacterIds,
        character_names: characterNames,
        ...(groupLabel ? { character_name: groupLabel } : {}),
        wins,
      };
    }
    if (type === "use_skill") {
      const skillIds = Array.from(new Set([source.skill_id || source.skillId || ""]
        .concat(Array.isArray(source.skill_ids) ? source.skill_ids : [])
        .map((value) => String(value || "").trim().toLowerCase()).filter(Boolean)));
      const skillName = String(source.skill_name || source.skillName || "").trim();
      if (!wins || !skillIds.length) return null;
      return {
        type: "use_skill",
        skill_id: skillIds[0],
        ...(skillIds.length > 1 ? { skill_ids: skillIds } : {}),
        skill_name: skillName,
        character_id: characterId,
        character_name: characterName || characterId,
        wins,
      };
    }
    if (type === "win_matches_against_any" || type === "kill_enemies") {
      const characterIds = Array.from(new Set((Array.isArray(source.character_ids) ? source.character_ids : [])
        .map(normalizeCharacterId).filter(Boolean)));
      if (!wins) return null;
      if (type === "win_matches_against_any") {
        return characterIds.length ? { type, character_ids: characterIds, character_name: characterName, wins } : null;
      }
      const tag = String(source.character_tag || source.characterTag || "").trim().toLowerCase();
      return {
        type, wins,
        ...(characterIds.length ? { character_ids: characterIds, character_name: characterName } : {}),
        ...(tag ? { character_tag: tag, target_name: String(source.target_name || source.targetName || "").trim() } : {}),
      };
    }
    if (COUNT_ONLY_GOALS.includes(type)) {
      return wins ? { type, wins } : null;
    }
    if (type === "use_skill_class") {
      const skillClass = String(source.skill_class || source.skillClass || "").toLowerCase().replace(/[^a-z]/g, "");
      return wins && skillClass ? { type, skill_class: skillClass, wins } : null;
    }
    const text = String(source.text || source.value || source.label || source.description || "").trim();
    return text ? { type: "text", text } : null;
  };
  const normalizeGoals = (list, legacyWinStreak = null) => {
    const normalized = (Array.isArray(list) ? list : []).map(normalizeGoal).filter(Boolean);
    const streakWins = Number(legacyWinStreak && legacyWinStreak.wins ? legacyWinStreak.wins : 0) || 0;
    const streakCharacterId = normalizeCharacterId(
      legacyWinStreak && (legacyWinStreak.character_id || legacyWinStreak.characterId)
    );
    if (
      streakWins > 0 &&
      streakCharacterId &&
      !normalized.some((goal) => goal.type === "win_streak")
    ) {
      normalized.push({
        type: "win_streak",
        character_id: streakCharacterId,
        character_name:
          String(legacyWinStreak.character_name || legacyWinStreak.characterName || "").trim() ||
          streakCharacterId,
        wins: streakWins,
      });
    }
    return normalized;
  };
  function populateCharacterSelect(select, value) {
    if (!select) {
      return;
    }
    const current = normalizeCharacterId(value);
    select.innerHTML = "";
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = "None";
    select.appendChild(empty);
    // Names only; two characters sharing a name are told apart by number.
    const seenNames = {};
    characterCatalog.forEach((character) => {
      if (!character || !character.characterId) {
        return;
      }
      const option = document.createElement("option");
      option.value = character.characterId;
      seenNames[character.name] = (seenNames[character.name] || 0) + 1;
      option.textContent = seenNames[character.name] > 1 ? `${character.name} (${seenNames[character.name]})` : character.name;
      select.appendChild(option);
    });
    // A character not built yet (or not on the roster) stays chosen instead of being cleared.
    if (current && !characterCatalog.some((character) => character.characterId === current)) {
      const missing = document.createElement("option");
      missing.value = current;
      missing.textContent = current + " (not on the roster yet)";
      select.appendChild(missing);
    }
    select.value = current;
  }
  // Skill classes as used on the roster (Physical, Chakra, Mental...).
  function populateSkillClasses(value) {
    const classes = new Set(["physical", "chakra", "mental", "affliction", "strategic"]);
    characterCatalog.forEach((character) => (character.skills || []).forEach((skill) =>
      (skill.classes || []).forEach((entry) => {
        const key = String(entry || "").toLowerCase().replace(/[^a-z]/g, "");
        if (key) classes.add(key);
      })));
    if (value) classes.add(value);
    goalSkillClassField.innerHTML = "";
    Array.from(classes).sort().forEach((key) => {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = key.charAt(0).toUpperCase() + key.slice(1);
      goalSkillClassField.appendChild(option);
    });
    goalSkillClassField.value = value || "physical";
  }
  function goalSummary(goal) {
    const normalized = normalizeGoal(goal);
    if (!normalized) return "";
    if (normalized.type === "reach_rank") {
      return `Reach rank ${normalized.rank}.`;
    }
    if (normalized.type === "win_matches") {
      const label = normalized.character_name || normalized.character_id;
      return `Win ${normalized.wins} battles${label ? " with " + label : ""}.`;
    }
    if (normalized.type === "win_streak") {
      const label = normalized.character_name || normalized.character_id;
      return `Win ${normalized.wins} battles in a row${label ? " with " + label : ""}.`;
    }
    if (normalized.type === "win_matches_same_team") {
      const names = Array.isArray(normalized.character_names) ? normalized.character_names : normalized.character_ids;
      return `Win ${normalized.wins} games with ${names[0] || normalized.character_ids[0]} and ${names[1] || normalized.character_ids[1]} on the same team.`;
    }
    if (normalized.type === "win_streak_any") {
      const label = normalized.character_name || (normalized.character_names || []).join(" or ");
      return `Win ${normalized.wins} battles in a row with ${label}.`;
    }
    if (normalized.type === "win_matches_any") {
      const label = normalized.character_name || (normalized.character_names || []).join(" or ");
      return `Win ${normalized.wins} battles with ${label}.`;
    }
    if (["win_matches_tag", "win_matches_against_tag", "win_matches_all_team_tag", "win_matches_tag_members"].includes(normalized.type)) {
      const label = normalized.character_name || normalized.character_tag;
      if (normalized.type === "win_matches_against_tag") return `Win ${normalized.wins} battles against a team with ${label}.`;
      if (normalized.type === "win_matches_all_team_tag") return `Win ${normalized.wins} battles with all three teammates from ${label}.`;
      if (normalized.type === "win_matches_tag_members") return `Earn ${normalized.wins} winning-team credits with ${label} (one per teammate).`;
      return `Win ${normalized.wins} battles with ${label}.`;
    }
    if (normalized.type === "use_skill") {
      if (normalized.skill_ids) return `Use ${normalized.skill_name || "any of " + normalized.skill_ids.length + " skills"} ${normalized.wins} times.`;
      const label = normalized.character_name || normalized.character_id;
      return `Use ${label ? label + "'s " : ""}"${normalized.skill_name || normalized.skill_id}" ${normalized.wins} times.`;
    }
    const namesOf = (ids) => (ids || []).map((id) => (characterCatalog.find((entry) => entry.characterId === id) || {}).name || id).join(" or ");
    if (normalized.type === "win_matches_against_any") {
      return `Win ${normalized.wins} battles against ${normalized.character_name || namesOf(normalized.character_ids)}.`;
    }
    if (normalized.type === "kill_enemies") {
      const by = normalized.character_ids ? " with " + (normalized.character_name || namesOf(normalized.character_ids)) : "";
      return `Kill ${normalized.wins} ${normalized.target_name || normalized.character_tag || "enemies"}${by}.`;
    }
    if (normalized.type === "heal_allies") return `Heal allies ${normalized.wins} times.`;
    if (normalized.type === "heal_health") return `Heal ${normalized.wins} health.`;
    if (normalized.type === "use_anti_heal") return `Use ${normalized.wins} anti-heal effects.`;
    if (normalized.type === "use_skill_class") {
      return `Use ${normalized.wins} ${normalized.skill_class.charAt(0).toUpperCase() + normalized.skill_class.slice(1)} skills.`;
    }
    return normalized.text || "";
  }
  const GOAL_TYPE_LABELS = {
    text: "Shown to players, not tracked",
    reach_rank: "Reach a rank",
    win_matches: "Win battles with a character",
    win_streak: "Win in a row with a character",
    win_matches_same_team: "Two characters on one team",
    win_matches_tag: "Teammate from a group",
    win_matches_against_tag: "Against a team from a group",
    win_matches_all_team_tag: "Whole team from a group",
    win_matches_tag_members: "Each group teammate counts",
    win_streak_any: "Win in a row with any of several characters",
    win_matches_any: "Win with any of several characters",
    win_matches_against_any: "Win against any of several characters",
    kill_enemies: "Kill enemies",
    heal_allies: "Heal allies",
    heal_health: "Heal health",
    use_anti_heal: "Anti-heal effects",
    use_skill: "Use skills",
    use_skill_class: "Skills of one class",
  };
  // Goal types the form can edit; others are kept exactly as they are.
  function isEditableGoal(goal) {
    const normalized = normalizeGoal(goal);
    return Boolean(normalized && goalTypeField && Array.from(goalTypeField.options).some((option) => option.value === normalized.type));
  }
  function goalMeta(goal) {
    const normalized = normalizeGoal(goal);
    if (!normalized) return "";
    return GOAL_TYPE_LABELS[normalized.type] || "Goal";
  }
  function renderGoalList() {
    goalBox.innerHTML = "";
    if (!goalItems.length) {
      const empty = document.createElement("p");
      empty.className = "goal-empty";
      empty.textContent = "No goals yet. Add one so players know how to finish the mission.";
      goalBox.appendChild(empty);
      return;
    }
    goalItems.forEach((goal, index) => {
      const row = document.createElement("div");
      row.className = "goal-row";
      const text = document.createElement("div");
      text.className = "goal-row-text";
      const summary = document.createElement("span");
      summary.className = "goal-row-summary";
      summary.textContent = goalSummary(goal) || "Untitled goal";
      const meta = document.createElement("span");
      meta.className = "goal-row-meta";
      meta.textContent = goalMeta(goal);
      text.append(summary, meta);
      const actions = document.createElement("div");
      actions.className = "goal-row-actions";
      if (isEditableGoal(goal)) {
        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "ap-btn is-quiet";
        edit.textContent = "Edit";
        edit.addEventListener("click", () => openGoalPopup(goal, index));
        actions.append(edit);
      } else {
        const kept = document.createElement("span");
        kept.className = "goal-row-meta";
        kept.textContent = "Kept as is";
        kept.title = "This kind of goal can't be edited here; saving keeps it unchanged.";
        actions.append(kept);
      }
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "ap-btn is-quiet goal-remove";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove goal: " + (goalSummary(goal) || "untitled"));
      remove.addEventListener("click", () => {
        goalItems.splice(index, 1);
        renderGoalList();
        setDirty(true);
      });
      actions.append(remove);
      row.append(text, actions);
      goalBox.appendChild(row);
    });
  }
  function syncGoalPopupFields() {
    if (!goalTypeField) return;
    const goalType = goalTypeField.value;
    const isSingleCharacterWin = goalType === "win_matches" || goalType === "win_streak";
    const isSameTeamWin = goalType === "win_matches_same_team";
    const isTagWin = ["win_matches_tag", "win_matches_against_tag", "win_matches_all_team_tag", "win_matches_tag_members"].includes(goalType);
    const isMultiCharacter = MULTI_CHARACTER_GOALS.includes(goalType);
    const isKill = goalType === "kill_enemies";
    const isSkills = goalType === "use_skill";
    const isSkillClass = goalType === "use_skill_class";
    const isWinGoal = isSingleCharacterWin || isSameTeamWin || isTagWin || isMultiCharacter ||
      isSkills || isSkillClass || COUNT_ONLY_GOALS.includes(goalType);
    const isRankGoal = goalType === "reach_rank";
    const COUNT_LABELS = {
      win_streak: "Wins in a row", win_streak_any: "Wins in a row", kill_enemies: "Kills needed",
      heal_allies: "Heals needed", heal_health: "Health to heal", use_anti_heal: "Anti-heal effects needed",
      use_skill: "Uses needed", use_skill_class: "Uses needed",
    };
    if (goalCountLabel) {
      goalCountLabel.textContent = COUNT_LABELS[goalType] || "Battles needed";
    }
    const TYPE_HELP = {
      kill_enemies: "Counts every enemy your characters defeat, win or lose.",
      heal_allies: "Counts every time one of the player's characters is healed, win or lose.",
      heal_health: "Adds up the health the player's characters regain from healing, win or lose.",
      use_anti_heal: "Counts every effect landed on an enemy that stops or cuts their healing, win or lose.",
      use_skill: "Counts every use of the ticked skills, win or lose.",
      use_skill_class: "Counts every use of a skill with the chosen class, win or lose.",
      win_matches_against_any: "Counts a win against a team with any one of the ticked characters.",
    };
    if (goalTypeHelp) {
      goalTypeHelp.textContent = TYPE_HELP[goalType] || "Tracked goals count automatically; custom text is only shown to players.";
    }
    goalCharactersWrap.hidden = !isMultiCharacter;
    goalCharactersLabel.textContent = isKill ? "Killed by (optional)"
      : goalType === "win_matches_against_any" ? "Enemy characters" : "Characters";
    goalCharactersHelp.textContent = isKill ? "Leave all unticked to count kills by any character."
      : goalType === "win_matches_against_any" ? "A win against a team with any one of these counts."
      : "Any one of the ticked characters counts.";
    goalGroupNameWrap.hidden = !(isMultiCharacter || isSkills);
    goalGroupNameHelp.textContent = isSkills ? 'e.g. "any Rasengan skill" shows as "Use any Rasengan skill 20 times." Leave empty to list the skills.'
      : isKill ? 'Who made the kill, e.g. "any Gaara". Leave empty if anyone can.'
      : 'e.g. "any Gaara" shows as "Win 4 battles with any Gaara."';
    goalSkillsWrap.hidden = !isSkills;
    goalSkillClassWrap.hidden = !isSkillClass;
    if (goalTagTitle) goalTagTitle.textContent = isKill ? "Enemies killed" : "Group of characters";
    if (goalTagLabelTitle) goalTagLabelTitle.textContent = isKill ? "Enemy name shown to players" : "Group name shown to players";
    if (goalTagAnyone) {
      goalTagAnyone.hidden = !isKill;
      goalTagAnyone.disabled = !isKill;
      if (!isKill && goalTagField.value === "") goalTagField.value = "konoha-genin";
    }
    if (goalTextWrap) {
      goalTextWrap.hidden = goalType !== "text";
    }
    if (goalCharacterWrap) {
      goalCharacterWrap.hidden = !(isSingleCharacterWin || isSameTeamWin);
    }
    if (goalCharacterTwoWrap) {
      goalCharacterTwoWrap.hidden = !isSameTeamWin;
    }
    goalTagWrap.hidden = !(isTagWin || isKill);
    goalTagLabelWrap.hidden = !(isTagWin || isKill);
    if (goalCountWrap) {
      goalCountWrap.hidden = !isWinGoal;
    }
    if (goalRankWrap) {
      goalRankWrap.hidden = !isRankGoal;
    }
  }
  function fillGoalPopup(goal = null, index = null) {
    editingGoalIndex = Number.isInteger(index) ? index : null;
    const defaultCharacter = normalizeCharacterId(fields.rewardCharacter && fields.rewardCharacter.value) || (characterCatalog[0] && characterCatalog[0].characterId) || "";
    const defaultName = (characterCatalog.find((entry) => entry.characterId === defaultCharacter) || {}).name || defaultCharacter;
    const normalized = normalizeGoal(goal) || { type: "win_matches", character_id: defaultCharacter, character_name: defaultName, wins: 10 };
    const sameTeamCharacterIds = Array.isArray(normalized.character_ids) ? normalized.character_ids : [];
    if (goalTypeField) {
      goalTypeField.value = normalized.type === "text" ? "text" : normalized.type;
    }
    if (goalTextField) {
      goalTextField.value = normalized.type === "text" ? normalized.text || "" : goalSummary(normalized);
    }
    populateCharacterSelect(goalCharacterField, normalized.character_id || sameTeamCharacterIds[0] || defaultCharacter);
    populateCharacterSelect(goalCharacterTwoField, sameTeamCharacterIds[1] || "");
    const isKill = normalized.type === "kill_enemies";
    const tag = LEGACY_GROUPS[normalized.character_tag] || normalized.character_tag || "";
    goalTagField.value = tag || (isKill ? "" : "konoha-genin");
    goalTagLabelField.value = isKill ? normalized.target_name || "" : normalized.character_name || "";
    goalCharacters.set(MULTI_CHARACTER_GOALS.includes(normalized.type) ? normalized.character_ids || [] : []);
    goalGroupNameField.value = normalized.type === "use_skill" ? normalized.skill_name || ""
      : MULTI_CHARACTER_GOALS.includes(normalized.type) ? normalized.character_name || "" : "";
    goalSkills.set(normalized.type === "use_skill" ? normalized.skill_ids || [normalized.skill_id] : []);
    populateSkillClasses(normalized.skill_class || "physical");
    if (goalCountField) {
      goalCountField.value = normalized.wins ? String(normalized.wins) : "10";
    }
    if (goalRankField) {
      goalRankField.value = normalized.rank ? String(normalized.rank) : "10";
    }
    syncGoalPopupFields();
  }
  function openGoalPopup(goal = null, index = null) {
    fillGoalPopup(goal, index);
    if (goalPopupTitle) {
      goalPopupTitle.textContent = Number.isInteger(index) ? "Edit goal" : "Add goal";
    }
    if (goalPopup) {
      goalPopup.hidden = false;
      goalPopup.classList.add("visible");
    }
    if (goalPopup) goalPopup.scrollIntoView({ block: "nearest", behavior: "smooth" });
    if (goalTypeField) {
      goalTypeField.focus({ preventScroll: true });
    }
  }
  function closeGoalPopup() {
    if (goalPopup) {
      goalPopup.hidden = true;
      goalPopup.classList.remove("visible");
    }
    editingGoalIndex = null;
  }
  function readGoalFromPopup() {
    const goalType = goalTypeField ? goalTypeField.value : "text";
    if (goalType === "reach_rank") {
      return {
        type: "reach_rank",
        rank: Number(goalRankField && goalRankField.value ? goalRankField.value : 0) || 0,
      };
    }
    if (goalType === "win_matches_same_team") {
      const wins = Number(goalCountField && goalCountField.value ? goalCountField.value : 0) || 0;
      const firstCharacterId = normalizeCharacterId(goalCharacterField && goalCharacterField.value ? goalCharacterField.value : "");
      const secondCharacterId = normalizeCharacterId(goalCharacterTwoField && goalCharacterTwoField.value ? goalCharacterTwoField.value : "");
      const firstCharacter = characterCatalog.find((character) => character.characterId === firstCharacterId);
      const secondCharacter = characterCatalog.find((character) => character.characterId === secondCharacterId);
      return {
        type: "win_matches_same_team",
        character_ids: [firstCharacterId, secondCharacterId],
        character_names: [
          firstCharacter ? firstCharacter.name : firstCharacterId,
          secondCharacter ? secondCharacter.name : secondCharacterId,
        ],
        wins,
      };
    }
    if (["win_matches_tag", "win_matches_against_tag", "win_matches_all_team_tag", "win_matches_tag_members"].includes(goalType)) {
      return { type: goalType, character_tag: goalTagField.value,
        character_name: goalTagLabelField.value.trim(), wins: Number(goalCountField.value) || 0 };
    }
    const count = Number(goalCountField && goalCountField.value ? goalCountField.value : 0) || 0;
    const groupName = goalGroupNameField.value.trim();
    const characterNameOf = (id) => (characterCatalog.find((entry) => entry.characterId === id) || {}).name || id;
    if (MULTI_CHARACTER_GOALS.includes(goalType)) {
      const characterIds = goalCharacters.get();
      const names = characterIds.map(characterNameOf);
      if (goalType === "kill_enemies") {
        return {
          type: goalType, wins: count, character_ids: characterIds,
          character_name: groupName || names.join(" or "),
          character_tag: goalTagField.value, target_name: goalTagLabelField.value.trim(),
        };
      }
      return {
        type: goalType, character_ids: characterIds, character_names: names,
        character_name: groupName || names.join(" or "), wins: count,
      };
    }
    if (COUNT_ONLY_GOALS.includes(goalType)) {
      return { type: goalType, wins: count };
    }
    if (goalType === "use_skill_class") {
      return { type: goalType, skill_class: goalSkillClassField.value, wins: count };
    }
    if (goalType === "use_skill") {
      const skillIds = goalSkills.get();
      if (skillIds.length === 1) {
        const found = findSkill(skillIds[0]);
        return {
          type: goalType, skill_id: skillIds[0], wins: count,
          skill_name: groupName || (found ? found.skill.name : skillIds[0]),
          character_id: found && !groupName ? found.character.characterId : "",
          character_name: found && !groupName ? found.character.name : "",
        };
      }
      return {
        type: goalType, skill_id: skillIds[0] || "", skill_ids: skillIds, wins: count,
        skill_name: groupName || skillIds.map((id) => (findSkill(id) || { skill: { name: id } }).skill.name).join(" or "),
      };
    }
    if (goalType === "win_matches" || goalType === "win_streak") {
      const wins = Number(goalCountField && goalCountField.value ? goalCountField.value : 0) || 0;
      const characterId = normalizeCharacterId(goalCharacterField && goalCharacterField.value ? goalCharacterField.value : "");
      const selectedCharacter = characterCatalog.find((character) => character.characterId === characterId);
      return {
        type: goalType,
        character_id: characterId,
        character_name: selectedCharacter ? selectedCharacter.name : characterId,
        wins,
      };
    }
    return {
      type: "text",
      text: String(goalTextField && goalTextField.value ? goalTextField.value : "").trim(),
    };
  }
  function saveGoalFromPopup() {
    setDirty(true);
    const nextGoal = normalizeGoal(readGoalFromPopup());
    if (!nextGoal) {
      setStatus("Enter a valid goal before saving.", "error");
      return;
    }
    if (editingGoalIndex === null) {
      goalItems.push(nextGoal);
    } else {
      goalItems[editingGoalIndex] = nextGoal;
    }
    renderGoalList();
    closeGoalPopup();
    setStatus("Goal saved.", "success");
  }
  function refreshCharacterSelects(mission) {
    populateCharacterSelect(fields.rewardCharacter, mission && mission.reward_character ? mission.reward_character : "");
    populateCharacterSelect(goalCharacterField, (characterCatalog[0] && characterCatalog[0].characterId) || "");
    populateCharacterSelect(goalCharacterTwoField, "");
  }
  const norm = (m = {}, i = 0) => {
    const t = String(m.title || m.name || `Mission ${i + 1}`).trim();
    const levelRequirement = Number(
      m.level_requirement ??
      m.levelRequirement ??
      m.rank_requirement?.level ??
      m.rankRequirement?.level ??
      m.rank ??
      0
    ) || 0;
    const rewardCharacter = String(m.reward_character || m.rewardCharacter || m.rewardCharacterId || "").trim();
    const winStreak = m.win_streak || m.winStreak || {};
    const streakCharacter = String(winStreak.character_id || winStreak.characterId || "").trim();
    return {
      missionId: slugify(m.missionId || m.id || t) || `mission-${i + 1}`,
      title: t,
      level_requirement: levelRequirement,
      mission_rank: String(m.mission_rank || "").toLowerCase(),
      revision: Number(m.revision) || 0,
      rank: levelRequirement ? String(levelRequirement) : "",
      reward: String(m.reward || "").trim(),
      reward_character: rewardCharacter,
      reward_characters: Array.isArray(m.reward_characters) ? m.reward_characters.map(normalizeCharacterId).filter(Boolean) : [],
      win_streak: {
        character_id: streakCharacter,
        wins: Number(winStreak.wins || 0) || 0,
      },
      mode_restriction: { allowed_modes: cleanModes(m.mode_restriction?.allowed_modes || m.modeRestriction?.allowedModes) },
      image: String(m.image || "").trim(),
      imageAlt: String(m.imageAlt || `${t} mission artwork`).trim(),
      characterName: String(m.characterName || "").trim(),
      portrait: String(m.portrait || "").trim(),
      portraitAlt: String(m.portraitAlt || `${m.characterName || t} portrait`).trim(),
      requirements: cleanList(m.requirements),
      required_mission_ids: cleanList(m.required_mission_ids).map(slugify).filter(Boolean),
      excluded_character_ids: cleanList(m.excluded_character_ids).map(normalizeCharacterId).filter(Boolean),
      excluded_label: String(m.excluded_label || "").trim(),
      goals: normalizeGoals(m.goals),
      available: m.available !== false,
      hidden: m.hidden === true,
      sortOrder: Number.isFinite(Number(m.sortOrder)) ? Number(m.sortOrder) : i + 1,
    };
  };
  const normList = (list) => (Array.isArray(list) ? list : []).map(norm).filter((m) => m.missionId && m.title).sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0) || a.title.localeCompare(b.title));
  function setStatus(message, state) {
    status.textContent = message || "";
    if (state) status.dataset.state = state;
    else delete status.dataset.state;
  }
  function getModeValues() {
    return cleanModes([
      fields.modeQuick && fields.modeQuick.checked ? "quick" : "",
      fields.modeLadder && fields.modeLadder.checked ? "ladder" : ""
    ]);
  }
  function fillEditor(m = { missionId: "", title: "", level_requirement: 0, reward: "", reward_character: "", win_streak: { character_id: "", wins: 0 }, mode_restriction: { allowed_modes: ["quick", "ladder"] }, image: "", imageAlt: "", characterName: "", portrait: "", portraitAlt: "", requirements: [], goals: [], sortOrder: missions.length + 1 }) {
    fields.missionId.value = m.missionId || "";
    fields.title.value = m.title || "";
    fields.levelRequirement.value = String(m.level_requirement || "");
    fields.missionRank.value = m.mission_rank || "";
    fields.hidden.checked = m.hidden === true;
    fields.reward.value = m.reward || "";
    refreshCharacterSelects(m);
    fields.rewardCharacters.value = (m.reward_characters || []).join(", ");
    const allowedModes = Array.isArray(m.mode_restriction && m.mode_restriction.allowed_modes)
      ? m.mode_restriction.allowed_modes
      : [];
    fields.modeQuick.checked = allowedModes.indexOf("quick") !== -1;
    fields.modeLadder.checked = allowedModes.indexOf("ladder") !== -1;
    fields.image.value = m.image || "";
    fields.imageAlt.value = m.imageAlt || "";
    fields.characterName.value = m.characterName || "";
    fields.portrait.value = m.portrait || "";
    fields.portraitAlt.value = m.portraitAlt || "";
    fields.sortOrder.value = String(m.sortOrder || "");
    requiredMissions.set(m.required_mission_ids || []);
    excludedCharacters.set(m.excluded_character_ids || []);
    excludedLabelField.value = m.excluded_label || "";
    goalItems = normalizeGoals(m.goals, m.win_streak);
    renderGoalList();
    closeGoalPopup();
    idTouched = false;
    setDirty(false);
  }
  function buildMission() {
    const allowedModes = getModeValues();
    const winStreakGoal = goalItems.find((goal) => goal && goal.type === "win_streak") || null;
    return norm({
      missionId: fields.missionId.value,
      title: fields.title.value,
      level_requirement: Number(fields.levelRequirement.value) || 0,
      mission_rank: fields.missionRank.value,
      hidden: fields.hidden.checked,
      revision: Number(missions.find((mission) => mission.missionId === selectedId)?.revision) || 0,
      reward: fields.reward.value,
      reward_character: fields.rewardCharacter.value,
      reward_characters: fields.rewardCharacters.value.split(",").map(normalizeCharacterId).filter(Boolean),
      win_streak: {
        character_id: String(winStreakGoal && winStreakGoal.character_id ? winStreakGoal.character_id : "").trim(),
        wins: Number(winStreakGoal && winStreakGoal.wins ? winStreakGoal.wins : 0) || 0,
      },
      mode_restriction: { allowed_modes: allowedModes },
      image: fields.image.value,
      imageAlt: fields.imageAlt.value,
      characterName: fields.characterName.value,
      portrait: fields.portrait.value,
      portraitAlt: fields.portraitAlt.value,
      requirements: [],
      required_mission_ids: requiredMissions.get(),
      excluded_character_ids: excludedCharacters.get(),
      excluded_label: excludedLabelField.value,
      goals: goalItems.map((goal) => normalizeGoal(goal)).filter(Boolean),
      available: true,
      sortOrder: Number(fields.sortOrder.value) || missions.length + 1,
    }, 0);
  }
  function characterNameForMission(m) {
    const characterId = normalizeCharacterId(m && m.reward_character ? m.reward_character : "");
    if (!characterId) return "";
    const character = characterCatalog.find((entry) => entry.characterId === characterId);
    return character ? character.name : characterId;
  }
  function renderList() {
    const q = String(listSearch.value || "").trim().toLowerCase();
    list.innerHTML = "";
    let filtered = missions.filter((m) => !q || m.title.toLowerCase().includes(q) || m.missionId.toLowerCase().includes(q) || String(m.level_requirement || "").toLowerCase().includes(q));
    if (listSort && listSort.value === "character") {
      filtered = filtered.slice().sort((a, b) => {
        const nameA = characterNameForMission(a);
        const nameB = characterNameForMission(b);
        // Missions with no linked character sort after every grouped character.
        if (!nameA && nameB) return 1;
        if (nameA && !nameB) return -1;
        return nameA.localeCompare(nameB) || a.title.localeCompare(b.title);
      });
    }
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "ap-empty";
      empty.textContent = String(listSearch.value || "").trim() ? "No mission matches that search." : "No missions yet. Add one to get started.";
      list.appendChild(empty);
      return;
    }
    const RANK_LABELS = { dc: "D & C", b: "B", a: "A", s: "S" };
    filtered.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("role", "listitem");
      btn.className = "mission-row" + (m.missionId === selectedId ? " is-selected" : "");
      if (m.missionId === selectedId) btn.setAttribute("aria-current", "true");
      const characterId = normalizeCharacterId(m.reward_character || "");
      const character = characterCatalog.find((entry) => entry.characterId === characterId);
      const face = document.createElement("img");
      face.className = "ap-avatar";
      face.alt = "";
      face.loading = "lazy";
      const faceSrc = m.portrait || (character && character.facePicture) || "";
      face.src = faceSrc && window.localCharacterImage ? window.localCharacterImage(faceSrc) : (faceSrc || "found-remaster.png");
      face.addEventListener("error", () => { face.src = "found-remaster.png"; });
      const text = document.createElement("span");
      text.className = "ap-who-text";
      const t = document.createElement("span");
      t.className = "ap-who-name";
      t.textContent = m.title + (m.hidden ? " (hidden)" : "") + (unsavedIds.has(m.missionId) ? " (not saved)" : "");
      const meta = document.createElement("span");
      meta.className = "ap-who-sub";
      const goalCount = Array.isArray(m.goals) ? m.goals.length : 0;
      const rank = RANK_LABELS[m.mission_rank] ? RANK_LABELS[m.mission_rank] + " rank · " : "";
      meta.textContent = rank + "Level " + (m.level_requirement || 1) + " · " + goalCount + (goalCount === 1 ? " goal" : " goals") +
        (character ? " · unlocks " + character.name : "");
      text.append(t, meta);
      btn.addEventListener("click", () => {
        if (m.missionId === selectedId) return;
        if (!confirmDiscard()) return;
        selectedId = m.missionId;
        fillEditor(m);
        renderList();
        setStatus("");
      });
      btn.append(face, text);
      list.appendChild(btn);
    });
  }
  function upsertMission(next) {
    const dup = missions.findIndex((m) => m.missionId === next.missionId && m.missionId !== selectedId);
    if (dup !== -1) throw new Error("Mission ID is already in use.");
    const idx = missions.findIndex((m) => m.missionId === selectedId);
    if (idx === -1) missions.push(next);
    else missions[idx] = next;
    missions = normList(missions);
    selectedId = next.missionId;
  }
  function deleteSelected() {
    if (!selectedId) return;
    missions = missions.filter((m) => m.missionId !== selectedId);
    selectedId = missions[0] ? missions[0].missionId : "";
    fillEditor(missions.find((m) => m.missionId === selectedId) || undefined);
  }
  async function loadMissions() {
    setStatus("Loading missions...");
    try {
      const [missionsResponse, charactersResponse] = await Promise.all([
        fetch("/api/admin/missions", { credentials: "same-origin" }),
        fetch("/api/characters/catalog", { credentials: "same-origin" }),
      ]);
      const missionData = await missionsResponse.json().catch(() => ({}));
      const characterData = await charactersResponse.json().catch(() => ({}));
      if (!missionsResponse.ok) throw new Error(missionData && missionData.error ? missionData.error : "Unable to load missions.");
      characterCatalog = Array.isArray(characterData && characterData.characters)
        ? characterData.characters
            .map((character) => ({
              characterId: normalizeCharacterId(character && character.characterId ? character.characterId : ""),
              name: String(character && character.name ? character.name : "").trim(),
              facePicture: String(character && character.facePicture ? character.facePicture : "").trim(),
              skills: (Array.isArray(character && character.skills) ? character.skills : [])
                .filter((skill) => skill && skill.id)
                .map((skill) => ({ id: String(skill.id), name: String(skill.name || skill.id), classes: Array.isArray(skill.classes) ? skill.classes : [] })),
            }))
            .filter((character) => character.characterId && character.name)
        : [];
      missions = normList(missionData && Array.isArray(missionData.missions) ? missionData.missions : []);
      unsavedIds.clear();
      selectedId = missions[0] ? missions[0].missionId : "";
      fillEditor(missions[0] || null);
      renderList();
      setStatus("");
    } catch (err) {
      setStatus(err && err.message ? err.message : "Unable to reach the server.", "error");
    }
  }
  async function persistCatalog(successMessage) {
    const res = await fetch("/api/admin/missions", {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ missions })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data && data.error ? data.error : "Unable to save missions.");
    missions = normList(data && Array.isArray(data.missions) ? data.missions : missions);
    setStatus(successMessage, "success");
  }
  async function saveMissions() {
    if (!fields.missionId.value.trim() && fields.title.value.trim()) {
      fields.missionId.value = uniqueMissionId(fields.title.value, selectedId);
    }
    const current = buildMission();
    if (!current.missionId || !current.title) {
      setStatus("Give the mission a title before saving.", "error");
      return;
    }
    try {
      upsertMission(current);
      const res = await fetch("/api/admin/missions", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ missions })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data && data.error ? data.error : "Unable to save missions.");
      missions = normList(data && Array.isArray(data.missions) ? data.missions : missions);
      unsavedIds.delete(selectedId);
      unsavedIds.delete(current.missionId);
      selectedId = current.missionId;
      fillEditor(missions.find((m) => m.missionId === selectedId) || current);
      renderList();
      setStatus("Saved. It's live on the Missions page.", "success");
    } catch (err) {
      setStatus(err && err.message ? err.message : "Unable to save missions.", "error");
    }
  }
  listSearch.addEventListener("input", renderList);
  if (listSort) listSort.addEventListener("change", renderList);
  addBtn.addEventListener("click", () => {
    if (!confirmDiscard()) return;
    const next = norm({ missionId: uniqueMissionId("new-mission"), title: "New mission", level_requirement: 1, reward_character: "", win_streak: { character_id: "", wins: 0 }, mode_restriction: { allowed_modes: ["quick", "ladder"] }, requirements: [], goals: [], sortOrder: missions.length + 1 }, missions.length);
    missions.push(next);
    unsavedIds.add(next.missionId);
    selectedId = next.missionId;
    fillEditor(next);
    renderList();
    setDirty(true);
    setStatus("New mission. Fill it in, then Save mission.");
    fields.title.focus();
    fields.title.select();
  });
  reloadBtn.addEventListener("click", () => { if (confirmDiscard()) loadMissions(); });
  if (editorBody) {
    editorBody.addEventListener("input", (event) => {
      if (goalPopup && goalPopup.contains(event.target)) return;
      if (event.target && event.target.dataset && event.target.dataset.noDirty) return;
      if (event.target === fields.missionId) idTouched = true;
      if (event.target === fields.title && unsavedIds.has(selectedId) && !idTouched) {
        fields.missionId.value = uniqueMissionId(fields.title.value || "new-mission", selectedId);
      }
      setDirty(true);
    });
    editorBody.addEventListener("change", (event) => {
      if (goalPopup && goalPopup.contains(event.target)) return;
      if (event.target && event.target.dataset && event.target.dataset.noDirty) return;
      setDirty(true);
    });
  }
  window.addEventListener("beforeunload", (event) => {
    if (dirty) { event.preventDefault(); event.returnValue = ""; }
  });
  addGoalBtn.addEventListener("click", () => openGoalPopup());
  saveBtn.addEventListener("click", saveMissions);
  deleteBtn.addEventListener("click", async () => {
    const doomed = missions.find((m) => m.missionId === selectedId);
    if (!doomed) return;
    if (unsavedIds.has(selectedId)) {
      unsavedIds.delete(selectedId);
      deleteSelected();
      renderList();
      setStatus("Discarded the unsaved mission.", "success");
      return;
    }
    if (!window.confirm("Delete \u201c" + doomed.title + "\u201d? It disappears from the Missions page right away, and players lose their progress on it.")) return;
    const before = missions.slice();
    deleteSelected();
    try {
      await persistCatalog("Deleted \u201c" + doomed.title + "\u201d.");
      renderList();
    } catch (err) {
      missions = before;
      selectedId = doomed.missionId;
      fillEditor(doomed);
      renderList();
      setStatus(err && err.message ? err.message : "The mission couldn't be deleted.", "error");
    }
  });
  if (goalTypeField) {
    goalTypeField.addEventListener("change", syncGoalPopupFields);
  }
  if (goalPopupCancel) {
    goalPopupCancel.addEventListener("click", closeGoalPopup);
  }
  if (goalPopupSave) {
    goalPopupSave.addEventListener("click", saveGoalFromPopup);
  }
  if (goalPopup) {
    goalPopup.addEventListener("click", (event) => {
      if (event.target === goalPopup) {
        closeGoalPopup();
      }
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && goalPopup && !goalPopup.hidden) {
      closeGoalPopup();
    }
  });
  if (goalCharacterField) {
    goalCharacterField.addEventListener("change", () => {
      if (goalTypeField && goalTypeField.value === "win_matches" && goalTextField) {
        const selectedCharacter = characterCatalog.find((character) => character.characterId === goalCharacterField.value);
        const characterName = selectedCharacter ? selectedCharacter.name : goalCharacterField.value;
        const count = Number(goalCountField && goalCountField.value ? goalCountField.value : 0) || 21;
        goalTextField.value = `Win ${count} matches with ${characterName}.`;
      }
    });
  }
  if (goalCountField) {
    goalCountField.addEventListener("input", () => {
      if (goalTypeField && goalTypeField.value === "win_matches" && goalTextField) {
        const selectedCharacter = characterCatalog.find((character) => character.characterId === goalCharacterField.value);
        const characterName = selectedCharacter ? selectedCharacter.name : goalCharacterField.value;
        const count = Number(goalCountField.value || 0) || 0;
        goalTextField.value = `Win ${count} matches with ${characterName}.`;
      }
    });
  }
  if (goalTextField) {
    goalTextField.addEventListener("input", () => {
      if (goalTypeField && goalTypeField.value === "text") {
        return;
      }
    });
  }
  // Image preview wiring
  const missionImageThumb = document.getElementById("mission-image-thumb");
  const missionPortraitThumb = document.getElementById("mission-portrait-thumb");
  function updateImageThumbs() {
    const imgUrl = fields.image ? fields.image.value.trim() : "";
    const portUrl = fields.portrait ? fields.portrait.value.trim() : "";
    // A preview shows only when there is a link to show.
    [[missionImageThumb, imgUrl], [missionPortraitThumb, portUrl]].forEach(([thumb, url]) => {
      if (!thumb) return;
      if (url) thumb.src = url; else thumb.removeAttribute("src");
      thumb.hidden = !url;
    });
  }
  if (fields.image) fields.image.addEventListener("input", updateImageThumbs);
  if (fields.portrait) fields.portrait.addEventListener("input", updateImageThumbs);

  // Autopopulate the character-name/portrait fields from the linked
  // reward character instead of requiring the same identity to be
  // typed/pasted in twice.
  if (fields.rewardCharacter) {
    fields.rewardCharacter.addEventListener("change", () => {
      const character = characterCatalog.find(
        (entry) => entry.characterId === fields.rewardCharacter.value
      );
      if (!character) return;
      if (fields.characterName) fields.characterName.value = character.name;
      if (fields.portrait) fields.portrait.value = character.facePicture;
      if (fields.portraitAlt) fields.portraitAlt.value = character.name;
      updateImageThumbs();
    });
  }

  const origFillEditor = fillEditor;
  fillEditor = function(m) {
    origFillEditor(m);
    updateImageThumbs();
  };

  loadMissions();
}());
