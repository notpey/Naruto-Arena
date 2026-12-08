// The newsroom's post editor. A post is one column of blocks written top to bottom: text, headings,
// lists, dividers, pictures, new characters and character changes. Blocks are added in place from
// the "Add here" line under each block, and moved by dragging the handle or with the arrow buttons.
// site.js owns saving and the preview; it reads the post through window.ArenaNewsComposer.
(function () {
  "use strict";

  var root = document.getElementById("news-block-editor");
  if (!root) return;

  var KINDS = [
    { kind: "paragraph", label: "Text" },
    { kind: "heading", label: "Heading" },
    { kind: "list", label: "Bullet list" },
    { kind: "divider", label: "Divider" },
    { kind: "image", label: "Picture" },
    { kind: "release", label: "New character" },
    { kind: "changes", label: "Character changes" }
  ];
  var KIND_LABEL = {};
  KINDS.forEach(function (item) { KIND_LABEL[item.kind] = item.label; });
  var TAGS = [
    { id: "buff", label: "Buff" },
    { id: "nerf", label: "Nerf" },
    { id: "adjustment", label: "Adjustment" },
    { id: "rework", label: "Rework" }
  ];
  var PICKER_LIMIT = 24;

  var ICONS = {
    grip: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><g fill="currentColor"><circle cx="5.5" cy="3.5" r="1.3"/><circle cx="10.5" cy="3.5" r="1.3"/><circle cx="5.5" cy="8" r="1.3"/><circle cx="10.5" cy="8" r="1.3"/><circle cx="5.5" cy="12.5" r="1.3"/><circle cx="10.5" cy="12.5" r="1.3"/></g></svg>',
    up: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    remove: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  var blocks = [];
  var catalog = [];
  var catalogReady = false;
  var onChange = function () {};
  var nextKey = 1;
  var openMenuAt = -2; // index of the block the "Add here" menu sits under; -1 is the top of the post
  var dragKey = null;

  // ---------- helpers ----------

  function make(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = String(text);
    return element;
  }

  function iconButton(icon, label, action, key, disabled) {
    var button = make("button", "nc-icon");
    button.type = "button";
    button.innerHTML = ICONS[icon];
    button.setAttribute("aria-label", label);
    button.title = label;
    button.dataset.action = action;
    button.dataset.key = String(key);
    button.disabled = !!disabled;
    return button;
  }

  function textButton(label, action, key, className) {
    var button = make("button", className || "nc-chip", label);
    button.type = "button";
    button.dataset.action = action;
    if (key !== undefined) button.dataset.key = String(key);
    return button;
  }

  function labelled(text, control) {
    var wrapper = make("label", "nc-field");
    wrapper.appendChild(make("span", "nc-field-label", text));
    wrapper.appendChild(control);
    return wrapper;
  }

  function input(field, key, value, placeholder, className) {
    var element = make("input", className || "nc-input");
    element.type = "text";
    element.dataset.field = field;
    element.dataset.key = String(key);
    element.value = value || "";
    if (placeholder) element.placeholder = placeholder;
    return element;
  }

  function textarea(field, key, value, placeholder, className) {
    var element = make("textarea", className || "nc-input nc-textarea");
    element.dataset.field = field;
    element.dataset.key = String(key);
    element.rows = 2;
    element.value = value || "";
    if (placeholder) element.placeholder = placeholder;
    return element;
  }

  function grow(element) {
    if (!element || element.tagName !== "TEXTAREA") return;
    element.style.height = "auto";
    element.style.height = element.scrollHeight + 2 + "px";
  }

  function findBlock(key) {
    var wanted = Number(key);
    return blocks.find(function (block) { return block.key === wanted; }) || null;
  }

  function indexOfKey(key) {
    var wanted = Number(key);
    return blocks.findIndex(function (block) { return block.key === wanted; });
  }

  function character(id) {
    return id ? catalog.find(function (item) { return item.characterId === id; }) || null : null;
  }

  // The skills a change block can talk about: the passive first, then the skills in roster order.
  function characterSkills(entry) {
    if (!entry) return [];
    var list = [];
    if (entry.passive && entry.passive.name) list.push({ id: "passive", name: entry.passive.name, skillimage: entry.passive.skillimage || "", passive: true });
    (entry.skills || []).forEach(function (skill) { if (skill && skill.id) list.push({ id: skill.id, name: skill.name, skillimage: skill.skillimage || "" }); });
    return list;
  }

  function skillInfo(block, skill) {
    if (skill.skillId === "general") return { name: "General", skillimage: "", passive: false };
    var known = characterSkills(character(block.characterId)).find(function (item) { return item.id === skill.skillId; });
    return known
      ? { name: known.name, skillimage: known.skillimage, passive: !!known.passive }
      : { name: skill.skillName || skill.skillId || "Skill", skillimage: skill.skillimage || "", passive: skill.skillId === "passive" };
  }

  function newBlock(kind) {
    var block = { key: nextKey++, kind: kind, text: "" };
    if (kind === "image") { block.url = ""; block.caption = ""; }
    if (kind === "release") { block.characterId = ""; block.characterName = ""; block.facePicture = ""; block.description = ""; block.note = ""; block.query = ""; }
    if (kind === "changes") { block.characterId = ""; block.characterName = ""; block.facePicture = ""; block.tag = ""; block.why = ""; block.skills = []; block.query = ""; }
    return block;
  }

  function changed() { onChange(); }

  // ---------- reading and writing posts ----------

  function decodeBlock(stored) {
    if (!stored) return null;
    var type = stored.type || "paragraph";
    if (type === "divider") return newBlock("divider");
    if (type === "image") return Object.assign(newBlock("image"), { url: stored.url || "", caption: stored.caption || "" });
    if (type === "release") {
      return Object.assign(newBlock("release"), {
        characterId: stored.characterId || "", characterName: stored.characterName || "", facePicture: stored.facePicture || "",
        description: stored.description || "", note: stored.note || ""
      });
    }
    if (type === "changes") {
      return Object.assign(newBlock("changes"), {
        characterId: stored.characterId || "", characterName: stored.characterName || "", facePicture: stored.facePicture || "",
        tag: stored.tag || "", why: stored.why || "",
        skills: (stored.skills || []).map(function (skill) {
          return { skillId: skill.skillId || "", skillName: skill.skillName || "", skillimage: skill.skillimage || "", text: String(skill.text || "") };
        })
      });
    }
    var text = String(stored.text || "");
    if (text.indexOf("## ") === 0) return Object.assign(newBlock("heading"), { text: text.slice(3) });
    var lines = text.split("\n");
    if (lines.every(function (line) { return line.indexOf("- ") === 0; })) {
      return Object.assign(newBlock("list"), { text: lines.map(function (line) { return line.slice(2); }).join("\n") });
    }
    return Object.assign(newBlock("paragraph"), { text: text });
  }

  // Older posts kept character changes in a separate list, one entry per skill. They open here as
  // change blocks, one per character, and save in the new form.
  function legacyChangeBlocks(changes) {
    var result = [];
    (Array.isArray(changes) ? changes : []).forEach(function (entry) {
      if (!entry) return;
      if (typeof entry === "string") entry = { text: entry };
      var text = String(entry.text || "").replace(/\\n/g, "\n").trim();
      if (!text) return;
      var key = entry.characterId || entry.characterName || "";
      var block = key ? result.find(function (item) { return (item.characterId || item.characterName) === key; }) : null;
      if (!block) {
        block = Object.assign(newBlock("changes"), {
          characterId: entry.characterId || "", characterName: entry.characterName || "Other changes",
          facePicture: entry.facePicture || "", tag: TAGS.some(function (t) { return t.id === entry.changeType; }) ? entry.changeType : ""
        });
        result.push(block);
      }
      var skillId = entry.skillId || (entry.skillName ? "" : "general");
      var existing = block.skills.find(function (skill) { return skill.skillId === skillId && skill.skillName === (entry.skillName || ""); });
      if (existing) existing.text += "\n" + text;
      else block.skills.push({ skillId: skillId, skillName: entry.skillName || "", skillimage: entry.skillimage || "", text: text });
    });
    return result;
  }

  function encodeBlock(block) {
    var text = String(block.text || "").trim();
    if (block.kind === "divider") return { type: "divider", text: "" };
    if (block.kind === "paragraph") return text ? { type: "paragraph", text: text } : null;
    if (block.kind === "heading") return text ? { type: "paragraph", text: "## " + text.replace(/\s*\n\s*/g, " ") } : null;
    if (block.kind === "list") {
      var items = text.split(/\r?\n/).map(function (line) { return line.replace(/^\s*[-•*]\s*/, "").trim(); }).filter(Boolean);
      return items.length ? { type: "paragraph", text: items.map(function (line) { return "- " + line; }).join("\n") } : null;
    }
    if (block.kind === "image") {
      var url = String(block.url || "").trim();
      return url ? { type: "image", url: url, caption: String(block.caption || "").trim() } : null;
    }
    if (!block.characterId && !block.characterName) return null;
    var entry = character(block.characterId);
    var base = {
      characterId: block.characterId,
      characterName: entry ? entry.name : block.characterName,
      facePicture: entry ? entry.facePicture || "" : block.facePicture
    };
    if (block.kind === "release") {
      return Object.assign({ type: "release" }, base, { description: String(block.description || "").trim(), note: String(block.note || "").trim() });
    }
    return Object.assign({ type: "changes" }, base, {
      tag: block.tag || "",
      why: String(block.why || "").trim(),
      skills: block.skills.map(function (skill) {
        var info = skillInfo(block, skill);
        return { skillId: skill.skillId, skillName: info.name, skillimage: info.skillimage, text: String(skill.text || "").trim() };
      }).filter(function (skill) { return skill.text; })
    });
  }

  // ---------- rendering ----------

  function renderInsert(index) {
    var wrap = make("div", "nc-insert");
    var open = openMenuAt === index;
    var toggle = make("button", "nc-insert-toggle");
    toggle.type = "button";
    toggle.dataset.nc = "menu";
    toggle.dataset.at = String(index);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.innerHTML = ICONS.plus;
    toggle.appendChild(make("span", "", open ? "Close" : "Add here"));
    wrap.appendChild(toggle);
    if (open) {
      var menu = make("div", "nc-insert-menu");
      menu.setAttribute("role", "group");
      menu.setAttribute("aria-label", "Add a block");
      KINDS.forEach(function (item) {
        var button = textButton(item.label, "insert", undefined, "nc-chip" + (item.kind === "release" || item.kind === "changes" ? " is-character" : ""));
        button.dataset.kind = item.kind;
        button.dataset.at = String(index);
        menu.appendChild(button);
      });
      wrap.appendChild(menu);
    }
    return wrap;
  }

  function renderPicker(block) {
    var box = make("div", "nc-picker");
    var search = input("query", block.key, block.query, "Search the roster by name", "nc-input");
    search.setAttribute("aria-label", "Search the roster by name");
    search.dataset.picker = "1";
    box.appendChild(labelled(block.kind === "release" ? "Which character is new?" : "Whose kit changed?", search));
    var results = make("div", "nc-picker-results");
    results.dataset.pickerFor = String(block.key);
    fillPicker(results, block);
    box.appendChild(results);
    if (block.characterId || block.characterName) {
      var cancel = textButton("Keep " + (block.characterName || "current character"), "pick-cancel", block.key, "nc-link");
      box.appendChild(cancel);
    }
    return box;
  }

  function fillPicker(results, block) {
    results.replaceChildren();
    if (!catalogReady) { results.appendChild(make("p", "nc-hint", "Loading characters…")); return; }
    var query = String(block.query || "").trim().toLowerCase();
    var matches = catalog.filter(function (item) { return !query || String(item.name).toLowerCase().indexOf(query) !== -1; });
    if (!matches.length) { results.appendChild(make("p", "nc-hint", "No character matches “" + block.query + "”.")); return; }
    matches.slice(0, PICKER_LIMIT).forEach(function (item) {
      var button = make("button", "nc-pick");
      button.type = "button";
      button.dataset.action = "pick";
      button.dataset.key = String(block.key);
      button.dataset.character = item.characterId;
      if (item.facePicture) {
        var face = make("img");
        face.src = item.facePicture;
        face.alt = "";
        face.loading = "lazy";
        button.appendChild(face);
      }
      button.appendChild(make("span", "", item.name));
      results.appendChild(button);
    });
    if (matches.length > PICKER_LIMIT) {
      results.appendChild(make("p", "nc-hint", "Showing " + PICKER_LIMIT + " of " + matches.length + ". Type a name to narrow it down."));
    }
  }

  function renderCharacterHead(block, size) {
    var head = make("div", "nc-character");
    var entry = character(block.characterId);
    var face = entry ? entry.facePicture : block.facePicture;
    if (face) {
      var image = make("img", "nc-face");
      image.src = face;
      image.alt = "";
      image.width = size;
      image.height = size;
      head.appendChild(image);
    }
    var name = make("strong", "nc-character-name", entry ? entry.name : block.characterName);
    head.appendChild(name);
    head.appendChild(textButton("Change character", "repick", block.key, "nc-link"));
    return head;
  }

  function renderRelease(block, body) {
    if (block.picking || !(block.characterId || block.characterName)) { body.appendChild(renderPicker(block)); return; }
    var card = make("div", "nc-card");
    card.appendChild(renderCharacterHead(block, 72));
    var entry = character(block.characterId);
    var description = textarea("description", block.key, block.description, "A few sentences about who they are and how they play.");
    card.appendChild(labelled("Description", description));
    var rosterText = entry && entry.description ? entry.description : "";
    if (rosterText && rosterText.trim() !== String(block.description || "").trim()) {
      var row = make("div", "nc-row");
      row.appendChild(make("span", "nc-hint", "This differs from the roster description."));
      row.appendChild(textButton("Use roster description", "use-roster", block.key, "nc-link"));
      card.appendChild(row);
    }
    card.appendChild(labelled("Note (optional)", input("note", block.key, block.note, "For example: how players unlock them")));
    body.appendChild(card);
  }

  function renderChanges(block, body) {
    if (block.picking || !(block.characterId || block.characterName)) { body.appendChild(renderPicker(block)); return; }
    var card = make("div", "nc-card");
    var head = renderCharacterHead(block, 56);
    var tags = make("div", "nc-tags");
    tags.setAttribute("role", "group");
    tags.setAttribute("aria-label", "Kind of change");
    TAGS.forEach(function (tag) {
      var button = textButton(tag.label, "tag", block.key, "nc-tag nc-tag--" + tag.id);
      button.dataset.tag = tag.id;
      button.setAttribute("aria-pressed", block.tag === tag.id ? "true" : "false");
      tags.appendChild(button);
    });
    card.appendChild(head);
    var tagRow = make("div", "nc-tag-row");
    tagRow.appendChild(make("span", "nc-field-label", "Kind of change"));
    tagRow.appendChild(tags);
    card.appendChild(tagRow);
    card.appendChild(labelled("Why it changed (optional)", input("why", block.key, block.why, "One line players will read first")));

    block.skills.forEach(function (skill, index) {
      var info = skillInfo(block, skill);
      var part = make("div", "nc-skill");
      var top = make("div", "nc-skill-head");
      if (info.skillimage) {
        var icon = make("img", "nc-skill-icon");
        icon.src = info.skillimage;
        icon.alt = "";
        icon.width = 32;
        icon.height = 32;
        top.appendChild(icon);
      } else {
        top.appendChild(make("span", "nc-skill-icon nc-skill-icon--empty", info.name.charAt(0)));
      }
      top.appendChild(make("strong", "", info.name));
      if (info.passive) top.appendChild(make("span", "nc-skill-kind", "Passive"));
      var remove = iconButton("remove", "Remove " + info.name, "skill-remove", block.key);
      remove.dataset.skill = String(index);
      top.appendChild(remove);
      part.appendChild(top);
      var text = textarea("skill-text", block.key, skill.text, "One change per line. Write Damage: 20 -> 25 to show the old and new value.");
      text.dataset.skill = String(index);
      text.setAttribute("aria-label", "Changes to " + info.name);
      part.appendChild(text);
      card.appendChild(part);
    });

    var entry = character(block.characterId);
    var used = block.skills.map(function (skill) { return skill.skillId; });
    var add = make("div", "nc-add-skills");
    add.appendChild(make("span", "nc-field-label", block.skills.length ? "Add another" : "What changed?"));
    characterSkills(entry).forEach(function (skill) {
      if (used.indexOf(skill.id) !== -1) return;
      var button = textButton(skill.name + (skill.passive ? " (passive)" : ""), "skill-add", block.key, "nc-chip");
      button.dataset.skill = skill.id;
      add.appendChild(button);
    });
    if (used.indexOf("general") === -1) {
      var general = textButton("General note", "skill-add", block.key, "nc-chip");
      general.dataset.skill = "general";
      add.appendChild(general);
    }
    if (!entry && catalogReady && block.characterId) add.appendChild(make("span", "nc-hint", "This character is no longer on the roster, so their skills can't be listed."));
    card.appendChild(add);
    body.appendChild(card);
  }

  function renderImage(block, body) {
    var card = make("div", "nc-card");
    card.appendChild(labelled("Picture link", input("url", block.key, block.url, "Paste a link to the picture, for example from Imgur")));
    var url = String(block.url || "").trim();
    if (/^https:\/\//i.test(url)) {
      var preview = make("img", "nc-image-preview");
      preview.src = url;
      preview.alt = "";
      card.appendChild(preview);
    } else if (url) {
      card.appendChild(make("p", "nc-hint nc-warn", "Use a link that starts with https://"));
    }
    card.appendChild(labelled("Caption (optional)", input("caption", block.key, block.caption, "Shown under the picture")));
    body.appendChild(card);
  }

  function renderBlock(block, index) {
    var row = make("div", "nc-block nc-block--" + block.kind);
    row.dataset.key = String(block.key);

    var grip = make("button", "nc-grip");
    grip.type = "button";
    grip.innerHTML = ICONS.grip;
    grip.dataset.nc = "grip";
    grip.dataset.key = String(block.key);
    grip.setAttribute("aria-label", "Move " + KIND_LABEL[block.kind] + " block. Drag, or press the up and down arrow keys.");
    grip.title = "Drag to move";
    row.appendChild(grip);

    var body = make("div", "nc-body");
    body.appendChild(make("span", "nc-kind", KIND_LABEL[block.kind]));
    if (block.kind === "paragraph") body.appendChild(textarea("text", block.key, block.text, "Write something…", "nc-input nc-textarea nc-prose"));
    if (block.kind === "heading") body.appendChild(input("text", block.key, block.text, "Section heading", "nc-input nc-heading-input"));
    if (block.kind === "list") body.appendChild(textarea("text", block.key, block.text, "One item per line. Each line becomes a bullet.", "nc-input nc-textarea nc-prose"));
    if (block.kind === "divider") body.appendChild(make("hr", "nc-divider"));
    if (block.kind === "image") renderImage(block, body);
    if (block.kind === "release") renderRelease(block, body);
    if (block.kind === "changes") renderChanges(block, body);
    body.querySelectorAll("input, textarea").forEach(function (field) {
      if (!field.getAttribute("aria-label") && !field.closest("label")) field.setAttribute("aria-label", KIND_LABEL[block.kind]);
    });
    row.appendChild(body);

    var tools = make("div", "nc-tools");
    tools.appendChild(iconButton("up", "Move up", "up", block.key, index === 0));
    tools.appendChild(iconButton("down", "Move down", "down", block.key, index === blocks.length - 1));
    tools.appendChild(iconButton("remove", "Delete block", "remove", block.key));
    row.appendChild(tools);
    return row;
  }

  function render(focus) {
    root.replaceChildren();
    root.appendChild(renderInsert(-1));
    if (!blocks.length) root.appendChild(make("p", "nc-empty", "This post is empty. Use Add here to start writing."));
    blocks.forEach(function (block, index) {
      root.appendChild(renderBlock(block, index));
      root.appendChild(renderInsert(index));
    });
    root.querySelectorAll("textarea").forEach(grow);
    if (focus) {
      var target = root.querySelector(focus);
      if (target) target.focus();
    }
  }

  function focusBlock(key) {
    var row = root.querySelector('.nc-block[data-key="' + key + '"]');
    if (!row) return;
    var field = row.querySelector("input, textarea, .nc-pick, .nc-chip") || row.querySelector(".nc-grip");
    if (field) field.focus();
  }

  function move(key, offset, refocusGrip) {
    var index = indexOfKey(key);
    var target = index + offset;
    if (index < 0 || target < 0 || target >= blocks.length) return;
    var item = blocks.splice(index, 1)[0];
    blocks.splice(target, 0, item);
    openMenuAt = -2;
    render(refocusGrip ? '.nc-grip[data-key="' + key + '"]' : '.nc-block[data-key="' + key + '"] [data-action="' + (offset < 0 ? "up" : "down") + '"]:not(:disabled)');
    if (!refocusGrip && document.activeElement === document.body) focusBlock(key);
    changed();
  }

  // ---------- events ----------

  root.addEventListener("input", function (event) {
    var field = event.target;
    var block = findBlock(field.dataset.key);
    if (!block) return;
    var name = field.dataset.field;
    if (name === "query") {
      block.query = field.value;
      var results = root.querySelector('[data-picker-for="' + block.key + '"]');
      if (results) fillPicker(results, block);
      return;
    }
    if (name === "skill-text") block.skills[Number(field.dataset.skill)].text = field.value;
    else if (name) block[name] = field.value;
    grow(field);
    if (name === "url" || (name === "description" && block.kind === "release")) {
      // These change what else the block shows (the picture, the roster button), so redraw it.
      var position = field.selectionStart;
      render('[data-key="' + block.key + '"][data-field="' + name + '"]');
      var again = root.querySelector('[data-key="' + block.key + '"][data-field="' + name + '"]');
      if (again && position !== null) again.setSelectionRange(position, position);
    }
    changed();
  });

  root.addEventListener("keydown", function (event) {
    var target = event.target;
    // Enter in a one-line field would submit (and publish) the post.
    if (event.key === "Enter" && target.tagName === "INPUT") {
      event.preventDefault();
      if (target.dataset.picker) {
        var first = root.querySelector('[data-picker-for="' + target.dataset.key + '"] .nc-pick');
        if (first) first.click();
      }
      return;
    }
    if (target.dataset.nc === "grip" && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      move(target.dataset.key, event.key === "ArrowUp" ? -1 : 1, true);
    }
  });

  root.addEventListener("click", function (event) {
    var menuToggle = event.target.closest('[data-nc="menu"]');
    if (menuToggle) {
      var at = Number(menuToggle.dataset.at);
      openMenuAt = openMenuAt === at ? -2 : at;
      render('[data-nc="menu"][data-at="' + at + '"]');
      return;
    }
    var control = event.target.closest("button[data-action]");
    if (!control) return;
    var action = control.dataset.action;
    var block = findBlock(control.dataset.key);

    if (action === "insert") {
      var created = newBlock(control.dataset.kind);
      blocks.splice(Number(control.dataset.at) + 1, 0, created);
      openMenuAt = -2;
      render();
      focusBlock(created.key);
      changed();
      return;
    }
    if (!block) return;
    if (action === "up" || action === "down") { move(block.key, action === "up" ? -1 : 1, false); return; }
    if (action === "remove") {
      var index = indexOfKey(block.key);
      blocks.splice(index, 1);
      openMenuAt = -2;
      render();
      var neighbour = blocks[Math.min(index, blocks.length - 1)];
      if (neighbour) focusBlock(neighbour.key);
      else root.querySelector('[data-nc="menu"]').focus();
      changed();
      return;
    }
    if (action === "pick") {
      var entry = character(control.dataset.character);
      if (!entry) return;
      var switching = block.characterId !== entry.characterId;
      block.characterId = entry.characterId;
      block.characterName = entry.name;
      block.facePicture = entry.facePicture || "";
      block.picking = false;
      block.query = "";
      if (block.kind === "release" && (switching || !block.description)) block.description = entry.description || "";
      if (block.kind === "changes" && switching) block.skills = [];
      render();
      focusBlock(block.key);
      changed();
      return;
    }
    if (action === "repick") { block.picking = true; block.query = ""; render('[data-key="' + block.key + '"][data-field="query"]'); return; }
    if (action === "pick-cancel") { block.picking = false; render(); focusBlock(block.key); return; }
    if (action === "use-roster") {
      var rosterEntry = character(block.characterId);
      block.description = rosterEntry ? rosterEntry.description || "" : block.description;
      render('[data-key="' + block.key + '"][data-field="description"]');
      changed();
      return;
    }
    if (action === "tag") {
      block.tag = block.tag === control.dataset.tag ? "" : control.dataset.tag;
      render('[data-key="' + block.key + '"][data-action="tag"][data-tag="' + control.dataset.tag + '"]');
      changed();
      return;
    }
    if (action === "skill-add") {
      var skillEntry = characterSkills(character(block.characterId)).find(function (item) { return item.id === control.dataset.skill; });
      block.skills.push({
        skillId: control.dataset.skill,
        skillName: skillEntry ? skillEntry.name : "General",
        skillimage: skillEntry ? skillEntry.skillimage : "",
        text: ""
      });
      render('[data-key="' + block.key + '"][data-field="skill-text"][data-skill="' + (block.skills.length - 1) + '"]');
      changed();
      return;
    }
    if (action === "skill-remove") {
      block.skills.splice(Number(control.dataset.skill), 1);
      render();
      focusBlock(block.key);
      changed();
    }
  });

  // Dragging a block by its handle. The whole row is draggable only while the handle is held,
  // so text in the fields can still be selected with the mouse.
  root.addEventListener("pointerdown", function (event) {
    var grip = event.target.closest('[data-nc="grip"]');
    if (!grip) return;
    var row = grip.closest(".nc-block");
    if (row) row.draggable = true;
  });
  root.addEventListener("pointerup", function () {
    root.querySelectorAll('.nc-block[draggable="true"]').forEach(function (row) { row.draggable = false; });
  });
  root.addEventListener("dragstart", function (event) {
    var row = event.target.closest && event.target.closest(".nc-block");
    if (!row || !row.draggable) return;
    dragKey = Number(row.dataset.key);
    row.classList.add("is-dragging");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", KIND_LABEL[findBlock(dragKey).kind]);
  });
  function clearDropMarks() {
    root.querySelectorAll(".is-drop-before, .is-drop-after").forEach(function (row) { row.classList.remove("is-drop-before", "is-drop-after"); });
  }
  root.addEventListener("dragover", function (event) {
    if (dragKey === null) return;
    var row = event.target.closest(".nc-block");
    if (!row) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    var rect = row.getBoundingClientRect();
    var after = event.clientY > rect.top + rect.height / 2;
    clearDropMarks();
    if (Number(row.dataset.key) !== dragKey) row.classList.add(after ? "is-drop-after" : "is-drop-before");
  });
  root.addEventListener("drop", function (event) {
    if (dragKey === null) return;
    event.preventDefault();
    var row = event.target.closest(".nc-block");
    var from = indexOfKey(dragKey);
    if (row && from !== -1 && Number(row.dataset.key) !== dragKey) {
      var after = row.classList.contains("is-drop-after");
      var item = blocks.splice(from, 1)[0];
      var to = indexOfKey(row.dataset.key) + (after ? 1 : 0);
      blocks.splice(to, 0, item);
      openMenuAt = -2;
      var moved = dragKey;
      dragKey = null;
      render('.nc-grip[data-key="' + moved + '"]');
      changed();
      return;
    }
    clearDropMarks();
  });
  root.addEventListener("dragend", function () {
    dragKey = null;
    clearDropMarks();
    root.querySelectorAll(".nc-block").forEach(function (row) { row.draggable = false; row.classList.remove("is-dragging"); });
  });

  // Text boxes fit their text; a narrower window wraps it onto more lines.
  var resizeFrame = 0;
  window.addEventListener("resize", function () {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(function () { root.querySelectorAll("textarea").forEach(grow); });
  });

  window.ArenaNewsComposer = {
    setOnChange: function (callback) { onChange = typeof callback === "function" ? callback : function () {}; },
    setCatalog: function (items) {
      catalog = Array.isArray(items) ? items.slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }) : [];
      catalogReady = true;
      render();
      changed();
    },
    load: function (post) {
      openMenuAt = -2;
      blocks = (post && Array.isArray(post.blocks) ? post.blocks : []).map(decodeBlock).filter(Boolean);
      var legacy = legacyChangeBlocks(post && post.changes);
      if (legacy.length) blocks = blocks.concat([Object.assign(newBlock("heading"), { text: "Character and skill changes" })], legacy);
      render();
      changed();
    },
    reset: function () {
      openMenuAt = -2;
      blocks = [newBlock("paragraph")];
      render();
      changed();
    },
    getBlocks: function () { return blocks.map(encodeBlock).filter(Boolean); },
    // Character changes now live in the post's blocks. The separate list is kept only for older posts.
    getChanges: function () { return []; }
  };
  window.ArenaNewsComposer.reset();
}());
