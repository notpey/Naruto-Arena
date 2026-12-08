// Renders a news post's body. Used by the news page, the homepage feed and the newsroom preview,
// so a post reads the same everywhere. Older posts (headings and lists stored as "## " and "- "
// text, and the old separate list of character changes) render in the same layout.
(function () {
  "use strict";

  var TAGS = {
    buff: "Buff",
    nerf: "Nerf",
    adjustment: "Adjustment",
    rework: "Rework"
  };
  var SUMMARY_ORDER = [
    { key: "new", label: "New" },
    { key: "buff", label: "Buffs" },
    { key: "nerf", label: "Nerfs" },
    { key: "adjustment", label: "Adjustments" },
    { key: "rework", label: "Reworks" }
  ];
  var SVG_NS = "http://www.w3.org/2000/svg";

  function make(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = String(text);
    return element;
  }

  function characterHref(characterId) {
    var id = String(characterId || "").trim();
    return id && id !== "new-character" ? "charactersandskills.html?character=" + encodeURIComponent(id) : "";
  }

  function portrait(block, size) {
    if (!block.facePicture) return null;
    var image = make("img");
    image.src = block.facePicture;
    image.alt = block.characterName || "";
    image.width = size;
    image.height = size;
    image.loading = "lazy";
    var href = characterHref(block.characterId);
    if (!href) {
      var frame = make("span", "nr-portrait");
      frame.appendChild(image);
      return frame;
    }
    var link = make("a", "nr-portrait");
    link.href = href;
    link.title = "View " + (block.characterName || "character") + " in Characters & Skills";
    link.appendChild(image);
    return link;
  }

  function arrowIcon() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 10");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "10");
    svg.setAttribute("class", "nr-arrow");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M1 5h13M10 1l4 4-4 4");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.8");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    svg.appendChild(path);
    return svg;
  }

  // One line of a skill change. "Damage: 10 -> 15" shows the old value, an arrow and the new value
  // in bold. "Label: text" shows the label in bold. Anything else is plain text.
  function changeLine(raw) {
    var line = String(raw).replace(/^\s*[-•*]\s+/, "").trim();
    var item = make("li");
    var arrow = line.match(/^(?:([^:]{1,60}):\s*)?(.+?)\s*(?:->|=>|→|⇒)\s*(.+)$/);
    if (arrow) {
      if (arrow[1]) item.appendChild(make("span", "nr-label", arrow[1].trim() + ":"));
      item.appendChild(make("span", "nr-old", arrow[2]));
      item.appendChild(arrowIcon());
      var sr = make("span", "nr-sr", " changed to ");
      item.appendChild(sr);
      item.appendChild(make("strong", "nr-new", arrow[3]));
      return item;
    }
    var labelled = line.match(/^([^:]{1,40}):\s+(.+)$/);
    if (labelled) {
      item.appendChild(make("span", "nr-label", labelled[1] + ":"));
      item.appendChild(document.createTextNode(" " + labelled[2]));
      return item;
    }
    item.textContent = line;
    return item;
  }

  function lines(text) {
    return String(text || "").replace(/\\n/g, "\n").split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
  }

  function tagChip(tag) {
    return make("span", "nr-tag nr-tag--" + tag, tag === "new" ? "New" : TAGS[tag]);
  }

  function renderRelease(block, ctx) {
    var section = make("section", "nr-release");
    section.id = ctx.anchor("character", block.characterName);
    var face = portrait(block, 96);
    if (face) section.appendChild(face);
    else section.classList.add("nr-no-portrait");
    var copy = make("div", "nr-copy");
    var name = make(ctx.nameTag, "nr-name");
    name.appendChild(tagChip("new"));
    name.appendChild(document.createTextNode(" " + (block.characterName || "New character")));
    copy.appendChild(name);
    if (block.description) copy.appendChild(make("p", "nr-desc", block.description));
    if (block.note) copy.appendChild(make("p", "nr-note", block.note));
    section.appendChild(copy);
    ctx.section(block.characterName || "New character", section.id, "character");
    return section;
  }

  function renderChanges(block, ctx) {
    var section = make("section", "nr-change");
    section.id = ctx.anchor("character", block.characterName);
    var head = make("div", "nr-change-head");
    var face = portrait(block, 64);
    if (face) head.appendChild(face);
    var name = make(ctx.nameTag, "nr-name", block.characterName || "Changes");
    head.appendChild(name);
    if (TAGS[block.tag]) head.appendChild(tagChip(block.tag));
    section.appendChild(head);
    if (block.why) section.appendChild(make("p", "nr-why", block.why));
    (Array.isArray(block.skills) ? block.skills : []).forEach(function (skill) {
      var entries = lines(skill.text);
      if (!entries.length) return;
      var part = make("div", "nr-skill");
      var title = make("div", "nr-skill-head");
      if (skill.skillimage) {
        var icon = make("img", "nr-skill-icon");
        icon.src = skill.skillimage;
        icon.alt = "";
        icon.width = 32;
        icon.height = 32;
        icon.loading = "lazy";
        title.appendChild(icon);
      }
      title.appendChild(make("span", "nr-skill-name", skill.skillName || "General"));
      if (skill.skillId === "passive") title.appendChild(make("span", "nr-skill-kind", "Passive"));
      part.appendChild(title);
      var list = make("ul", "nr-lines");
      entries.forEach(function (entry) { list.appendChild(changeLine(entry)); });
      part.appendChild(list);
      section.appendChild(part);
    });
    ctx.section(block.characterName || "Changes", section.id, "character");
    return section;
  }

  // Older posts kept character changes in a separate list, one entry per skill. Group them by character
  // into change blocks so they read like new posts.
  function legacyChangeBlocks(changes) {
    var groups = [];
    (Array.isArray(changes) ? changes : []).forEach(function (entry) {
      if (!entry) return;
      if (typeof entry === "string") entry = { text: entry };
      var key = entry.characterId || entry.characterName || "";
      var group = key ? groups.find(function (item) { return item.key === key; }) : null;
      if (!group) {
        group = {
          key: key || "general-" + groups.length,
          type: "changes",
          characterId: entry.characterId || "",
          characterName: entry.characterName || "Other changes",
          facePicture: entry.facePicture || "",
          tag: TAGS[String(entry.changeType || "").toLowerCase()] ? String(entry.changeType).toLowerCase() : "",
          why: "",
          skills: []
        };
        groups.push(group);
      }
      group.skills.push({
        skillId: entry.skillId || "",
        skillName: entry.skillName || "General",
        skillimage: entry.skillimage || "",
        text: entry.text || ""
      });
    });
    return groups;
  }

  function postBlocks(post) {
    var blocks = post && Array.isArray(post.blocks) && post.blocks.length
      ? post.blocks
      : (post && Array.isArray(post.paragraphs) ? post.paragraphs.map(function (text) { return { type: "paragraph", text: text }; }) : []);
    var legacy = legacyChangeBlocks(post && post.changes);
    if (!legacy.length) return blocks;
    return blocks.concat([{ type: "paragraph", text: "## Character and skill changes" }], legacy);
  }

  // The summary line at the top: who is new, who got buffed, nerfed, adjusted or reworked.
  function summarize(blocks) {
    var groups = {};
    blocks.forEach(function (block) {
      if (!block || !block.characterName) return;
      var key = block.type === "release" ? "new" : block.type === "changes" ? block.tag : "";
      if (!key) return;
      groups[key] = groups[key] || [];
      if (!groups[key].some(function (item) { return item.name === block.characterName; })) {
        groups[key].push({ name: block.characterName, block: block });
      }
    });
    return SUMMARY_ORDER.filter(function (row) { return groups[row.key]; }).map(function (row) {
      return { key: row.key, label: row.label, entries: groups[row.key] };
    });
  }

  function renderSummary(rows, anchors) {
    var box = make("dl", "nr-summary");
    rows.forEach(function (row) {
      var line = make("div", "nr-summary-row nr-summary-row--" + row.key);
      line.appendChild(make("dt", "", row.label));
      var names = make("dd");
      row.entries.forEach(function (entry, index) {
        if (index) names.appendChild(document.createTextNode(", "));
        var id = anchors.get(entry.block);
        if (id) {
          var link = make("a", "", entry.name);
          link.href = "#" + id;
          names.appendChild(link);
        } else {
          names.appendChild(document.createTextNode(entry.name));
        }
      });
      line.appendChild(names);
      box.appendChild(line);
    });
    return box;
  }

  // options.headingTag: the tag for section headings ("h2" on the news page, "h3" inside a feed card).
  // options.onSection(label, id, kind): called for each heading and character, for an "On this page" list.
  // options.idPrefix: keeps anchors unique when more than one post is on the page.
  function renderBody(post, options) {
    options = options || {};
    var headingTag = options.headingTag || "h2";
    var used = {};
    var anchors = new Map();
    var ctx = {
      nameTag: headingTag === "h2" ? "h3" : "h4",
      anchor: function (kind, label) {
        var base = (options.idPrefix || "") + kind + "-" + (String(label || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section");
        var id = base;
        var n = 2;
        while (used[id]) { id = base + "-" + n; n += 1; }
        used[id] = true;
        return id;
      },
      section: function (label, id, kind) { if (options.onSection) options.onSection(label, id, kind); }
    };

    var body = make("div", "nr");
    var blocks = postBlocks(post);
    var summary = summarize(blocks);
    var summarySlot = summary.length ? make("div") : null;
    if (summarySlot) body.appendChild(summarySlot);

    blocks.forEach(function (block) {
      if (!block) return;
      if (block.type === "divider") { body.appendChild(make("hr", "nr-divider")); return; }
      if (block.type === "image") {
        if (!block.url) return;
        var figure = make("figure", "nr-figure");
        var image = make("img");
        image.src = block.url;
        image.alt = block.caption || "";
        image.loading = "lazy";
        figure.appendChild(image);
        if (block.caption) figure.appendChild(make("figcaption", "", block.caption));
        body.appendChild(figure);
        return;
      }
      if (block.type === "release") {
        var release = renderRelease(block, ctx);
        anchors.set(block, release.id);
        body.appendChild(release);
        return;
      }
      if (block.type === "changes") {
        var change = renderChanges(block, ctx);
        anchors.set(block, change.id);
        body.appendChild(change);
        return;
      }
      var value = String(block.text || "").trim();
      if (!value) return;
      if (value.indexOf("## ") === 0) {
        var heading = make(headingTag, "nr-heading", value.slice(3));
        heading.id = ctx.anchor("section", value.slice(3));
        body.appendChild(heading);
        ctx.section(heading.textContent, heading.id, "heading");
        return;
      }
      var rows = value.split("\n");
      if (rows.every(function (line) { return line.indexOf("- ") === 0; })) {
        var list = make("ul", "nr-list");
        rows.forEach(function (line) { list.appendChild(make("li", "", line.slice(2))); });
        body.appendChild(list);
        return;
      }
      body.appendChild(make("p", "nr-text", value));
    });

    if (summarySlot) summarySlot.replaceWith(renderSummary(summary, anchors));
    return body;
  }

  window.ArenaNewsRender = {
    renderBody: renderBody,
    summarize: function (post) { return summarize(postBlocks(post)); },
    tags: TAGS
  };
}());
