// ACP Black Market section: character skins players buy with Blood.
// A skin swaps pictures only. The server checks every image and saves; this page previews and submits.
(function () {
    "use strict";
    var root = document.querySelector('[data-acp-section="blackmarket"]');
    if (!root) return;

    var STATUS_LABELS = { draft: "Draft", live: "Live", retired: "Retired" };
    var STATUS_HELP = {
        draft: "Hidden from players while you prepare it.",
        live: "For sale in the Black Market.",
        retired: "No longer sold. Players who bought it keep it."
    };
    var NAME_LIMIT = 40;
    var DESCRIPTION_LIMIT = 160;
    var MAX_PRICE = 1000;
    var FALLBACK_FACE = "found-remaster.png";

    var statsEl = root.querySelector("[data-skins-stats]");
    var listEl = root.querySelector("[data-skins-list]");
    var editorEl = root.querySelector("[data-skins-editor]");
    var errorEl = root.querySelector("[data-skins-error]");
    var searchEl = root.querySelector("[data-skins-search]");
    var newButton = root.querySelector("[data-skins-new]");
    var statusButtons = Array.prototype.slice.call(root.querySelectorAll("[data-skins-status]"));

    var state = {
        loaded: false,
        loading: null,
        skins: [],
        owners: {},
        characters: [],
        status: "all",
        search: "",
        selectedId: "",
        editor: null,
        busy: false
    };

    // ---------- helpers ----------

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    function button(className, text, onClick) {
        var node = el("button", className, text);
        node.type = "button";
        if (onClick) node.addEventListener("click", onClick);
        return node;
    }

    function fetchJson(url, options) {
        return fetch(url, Object.assign({ credentials: "same-origin", cache: "no-store" }, options || {})).then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (data) {
                if (!res.ok) throw new Error((data && data.error) || "Request failed.");
                return data;
            });
        });
    }

    function send(method, url, body) {
        return fetchJson(url, { method: method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
    }

    function image(src, className, fallback) {
        var img = el("img", className);
        img.alt = "";
        img.decoding = "async";
        if (fallback) img.addEventListener("error", function () { if (img.getAttribute("src") !== fallback) img.src = fallback; });
        img.src = src || fallback || "";
        return img;
    }

    function statusOf(skin) {
        return STATUS_LABELS[skin && skin.status] ? skin.status : "live";
    }

    function characterById(characterId) {
        return state.characters.find(function (character) { return character.characterId === characterId; }) || null;
    }

    function ownersOf(id) {
        return Number(state.owners[id]) || 0;
    }

    function showError(message) {
        errorEl.textContent = message || "";
        errorEl.hidden = !message;
    }

    // ---------- data ----------

    function load(force) {
        if (state.loading && !force) return state.loading;
        state.loading = fetchJson("/api/admin/skins").then(function (data) {
            state.skins = Array.isArray(data.skins) ? data.skins : [];
            state.owners = data.owners || {};
            state.characters = (Array.isArray(data.characters) ? data.characters : []).slice().sort(function (a, b) {
                return String(a.name).localeCompare(String(b.name));
            });
            state.loaded = true;
            state.loadError = "";
            showError("");
            render();
        }).catch(function (error) {
            state.loading = null;
            state.loadError = error.message || "The Black Market could not be loaded.";
            showError(state.loadError);
            render();
        });
        return state.loading;
    }

    // ---------- list ----------

    function visibleSkins() {
        var query = state.search.trim().toLowerCase();
        return state.skins.filter(function (skin) {
            if (state.status !== "all" && statusOf(skin) !== state.status) return false;
            if (!query) return true;
            var character = characterById(skin.characterId);
            return (String(skin.name) + " " + (character ? character.name : skin.characterId)).toLowerCase().indexOf(query) !== -1;
        }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    }

    function renderStats() {
        statsEl.innerHTML = "";
        [["Live", "live"], ["Drafts", "draft"], ["Retired", "retired"]].forEach(function (pair) {
            var count = state.skins.filter(function (skin) { return statusOf(skin) === pair[1]; }).length;
            var stat = el("div", "acp-shop-stat");
            stat.appendChild(el("dt", "", pair[0]));
            stat.appendChild(el("dd", "", String(count)));
            statsEl.appendChild(stat);
        });
    }

    function renderList() {
        listEl.innerHTML = "";
        if (!state.loaded) {
            if (state.loadError) {
                var failed = el("div", "acp-shop-empty");
                failed.appendChild(el("span", "", "The Black Market couldn't be loaded: " + state.loadError));
                failed.appendChild(button("acp-button secondary", "Try again", function () { load(true); }));
                listEl.appendChild(failed);
                return;
            }
            listEl.appendChild(el("p", "acp-shop-empty", "Loading the Black Market..."));
            return;
        }
        var skins = visibleSkins();
        if (!skins.length) {
            var empty = el("div", "acp-shop-empty");
            empty.appendChild(el("span", "", state.skins.length ? "No skins match." : "No skins yet."));
            empty.appendChild(button("acp-button secondary", "Create a skin", startNew));
            listEl.appendChild(empty);
            return;
        }
        var rows = el("ul", "acp-shop-rows");
        skins.forEach(function (skin) {
            var character = characterById(skin.characterId);
            var row = el("li", "acp-shop-row" + (skin.id === state.selectedId ? " is-selected" : ""));
            var open = button("acp-shop-row-open", null, function () { openSkin(skin.id); });
            var thumb = el("span", "acp-shop-row-thumb acp-skin-thumb");
            thumb.appendChild(image(skin.facePicture, "", FALLBACK_FACE));
            open.appendChild(thumb);
            var text = el("span", "acp-shop-row-text");
            text.appendChild(el("strong", "", skin.name));
            var meta = el("span", "acp-shop-row-meta");
            meta.appendChild(el("span", "", character ? character.name : skin.characterId));
            meta.appendChild(el("span", "", (Number(skin.price) || 0) + " Blood"));
            var owners = ownersOf(skin.id);
            meta.appendChild(el("span", "", owners + (owners === 1 ? " owner" : " owners")));
            text.appendChild(meta);
            open.appendChild(text);
            open.appendChild(el("span", "acp-shop-pill is-" + statusOf(skin), STATUS_LABELS[statusOf(skin)]));
            row.appendChild(open);
            rows.appendChild(row);
        });
        listEl.appendChild(rows);
    }

    // ---------- editor ----------

    function draftFrom(skin) {
        return {
            id: skin ? skin.id : "",
            characterId: skin ? skin.characterId : "",
            name: skin ? skin.name || "" : "",
            description: skin ? skin.description || "" : "",
            price: skin ? String(Number(skin.price) || 0) : "5",
            status: skin ? statusOf(skin) : "draft",
            facePicture: skin ? skin.facePicture || "" : "",
            skillImages: Object.assign({}, skin && skin.skillImages || {})
        };
    }

    function startNew() {
        state.selectedId = "";
        state.editor = { draft: draftFrom(null), original: null, checks: {}, message: null, dirty: false };
        render();
        var first = editorEl.querySelector("select, input");
        if (first) first.focus();
    }

    function openSkin(id) {
        if (state.editor && state.editor.dirty && !window.confirm("Discard your unsaved changes?")) return;
        var skin = state.skins.find(function (entry) { return entry.id === id; });
        if (!skin) return;
        state.selectedId = id;
        state.editor = { draft: draftFrom(skin), original: skin, checks: {}, message: null, dirty: false };
        render();
    }

    function markDirty() {
        if (state.editor) state.editor.dirty = true;
    }

    function field(labelText, control, foot) {
        var wrap = el("label", "acp-shop-field");
        wrap.appendChild(el("span", "acp-shop-field-label", labelText));
        wrap.appendChild(control);
        if (foot) wrap.appendChild(el("span", "acp-shop-field-foot", foot));
        return wrap;
    }

    // Looks the image up on Imgur so problems show before saving. Saving checks again on the server.
    function checkImage(key, url, statusEl, previewImg) {
        var editor = state.editor;
        var value = String(url || "").trim();
        if (!value) {
            delete editor.checks[key];
            statusEl.textContent = "";
            statusEl.className = "acp-shop-check-status";
            return;
        }
        statusEl.textContent = "Checking the image...";
        statusEl.className = "acp-shop-check-status is-info";
        send("POST", "/api/admin/skins/inspect-image", { url: value }).then(function (data) {
            if (state.editor !== editor) return;
            if (previewImg && data.imageUrl) previewImg.src = data.imageUrl;
            var problems = (data.errors || []).concat(data.warnings || []);
            editor.checks[key] = data.ok ? "ok" : "error";
            statusEl.textContent = data.ok
                ? "Looks good: " + data.width + "×" + data.height + " " + String(data.format || "").toUpperCase() + (problems.length ? ". " + problems.join(" ") : ".")
                : problems.join(" ");
            statusEl.className = "acp-shop-check-status " + (data.ok ? "is-success" : "is-error");
        }).catch(function (error) {
            if (state.editor !== editor) return;
            editor.checks[key] = "error";
            statusEl.textContent = error.message || "That link could not be checked.";
            statusEl.className = "acp-shop-check-status is-error";
        });
    }

    // One picture slot: the original next to the new one, with the Imgur link under them.
    function imageRow(options) {
        var row = el("div", "acp-skin-image-row");
        var pair = el("div", "acp-skin-pair");
        var original = el("figure", "acp-skin-figure");
        original.appendChild(image(options.original, "", FALLBACK_FACE));
        original.appendChild(el("figcaption", "", "Original"));
        pair.appendChild(original);
        pair.appendChild(el("span", "acp-skin-arrow", "→"));
        var next = el("figure", "acp-skin-figure is-new");
        var nextImg = image(options.value || options.original, "", FALLBACK_FACE);
        next.appendChild(nextImg);
        next.appendChild(el("figcaption", "", options.value ? "New" : "Unchanged"));
        pair.appendChild(next);
        row.appendChild(pair);

        var inputs = el("div", "acp-skin-image-fields");
        inputs.appendChild(el("span", "acp-shop-field-label", options.label));
        if (options.note) inputs.appendChild(el("span", "acp-skin-note", options.note));
        var input = el("input", "acp-shop-input");
        input.type = "url";
        input.placeholder = options.placeholder || "https://i.imgur.com/abc1234.gif";
        input.value = options.value || "";
        input.autocomplete = "off";
        input.spellcheck = false;
        input.setAttribute("aria-label", options.label + " Imgur link");
        var status = el("span", "acp-shop-check-status");
        input.addEventListener("input", function () {
            options.onChange(input.value.trim());
            markDirty();
            next.querySelector("figcaption").textContent = input.value.trim() ? "New" : "Unchanged";
            if (!input.value.trim()) nextImg.src = options.original || FALLBACK_FACE;
        });
        input.addEventListener("change", function () { checkImage(options.key, input.value, status, nextImg); });
        inputs.appendChild(input);
        inputs.appendChild(status);
        row.appendChild(inputs);
        return row;
    }

    function renderEditor() {
        editorEl.innerHTML = "";
        var editor = state.editor;
        if (!editor) {
            var empty = el("div", "acp-shop-empty");
            empty.appendChild(el("span", "", "Pick a skin on the left to edit it, or make a new one."));
            empty.appendChild(button("acp-button", "New skin", startNew));
            editorEl.appendChild(empty);
            return;
        }
        var draft = editor.draft;
        var isNew = !editor.original;
        var character = characterById(draft.characterId);

        var head = el("div", "acp-shop-editor-head");
        var titles = el("div", "");
        titles.appendChild(el("span", "acp-shop-kicker", isNew ? "New skin" : "Skin · " + STATUS_LABELS[statusOf(editor.original)]));
        titles.appendChild(el("h3", "acp-shop-editor-title", draft.name || "Untitled skin"));
        head.appendChild(titles);
        editorEl.appendChild(head);

        var form = el("div", "acp-shop-form acp-skin-form");

        // Character: chosen once. Players buy a skin for that character, so it can't move later.
        if (isNew) {
            var select = el("select", "acp-shop-input");
            select.appendChild(new Option("Choose a character", ""));
            state.characters.forEach(function (entry) { select.appendChild(new Option(entry.name, entry.characterId)); });
            select.value = draft.characterId;
            select.addEventListener("change", function () {
                draft.characterId = select.value;
                draft.skillImages = {};
                markDirty();
                render();
            });
            form.appendChild(field("Character", select, "The skin can't move to a different character after it's saved."));
        } else {
            form.appendChild(field("Character", el("span", "acp-skin-fixed", character ? character.name : draft.characterId)));
        }

        var name = el("input", "acp-shop-input");
        name.maxLength = NAME_LIMIT;
        name.value = draft.name;
        name.placeholder = "e.g. Naruto (The Movie)";
        name.addEventListener("input", function () {
            draft.name = name.value;
            markDirty();
            editorEl.querySelector(".acp-shop-editor-title").textContent = name.value || "Untitled skin";
        });
        form.appendChild(field("Skin name", name, "Up to " + NAME_LIMIT + " characters."));

        var description = el("textarea", "acp-shop-input");
        description.maxLength = DESCRIPTION_LIMIT;
        description.rows = 2;
        description.value = draft.description;
        description.placeholder = "One line players see in the Black Market (optional).";
        description.addEventListener("input", function () { draft.description = description.value; markDirty(); });
        form.appendChild(field("Description", description));

        var price = el("input", "acp-shop-input acp-shop-price");
        price.type = "number";
        price.min = "0";
        price.max = String(MAX_PRICE);
        price.step = "1";
        price.value = draft.price;
        price.addEventListener("input", function () { draft.price = price.value; markDirty(); });
        form.appendChild(field("Price in Blood", price, "Whole number from 0 to " + MAX_PRICE + "."));

        var statusWrap = el("div", "acp-shop-rarities");
        ["draft", "live", "retired"].forEach(function (status) {
            var choice = button("acp-shop-rarity-choice" + (draft.status === status ? " is-active" : ""), STATUS_LABELS[status], function () {
                draft.status = status;
                markDirty();
                render();
            });
            choice.setAttribute("aria-pressed", String(draft.status === status));
            choice.title = STATUS_HELP[status];
            statusWrap.appendChild(choice);
        });
        var statusField = el("div", "acp-shop-field");
        statusField.appendChild(el("span", "acp-shop-field-label", "Status"));
        statusField.appendChild(statusWrap);
        statusField.appendChild(el("span", "acp-shop-field-foot", STATUS_HELP[draft.status]));
        form.appendChild(statusField);

        if (!character) {
            form.appendChild(el("p", "acp-shop-message is-info", "Choose a character to add pictures."));
        } else {
            var pictures = el("div", "acp-skin-pictures");
            pictures.appendChild(el("h4", "acp-skin-heading", "Pictures"));
            pictures.appendChild(el("p", "acp-skin-note", "Upload each picture to Imgur and paste its direct link (it starts with https://i.imgur.com/). For an animated GIF, use the link that ends in .gif. Pictures must be square; 100–150px looks best."));
            pictures.appendChild(imageRow({
                key: "face",
                label: "Character picture (required)",
                original: character.facePicture,
                value: draft.facePicture,
                onChange: function (value) { draft.facePicture = value; }
            }));
            character.skills.forEach(function (skill) {
                pictures.appendChild(imageRow({
                    key: "skill:" + skill.id,
                    label: skill.name,
                    note: skill.alternate ? "Shows up during battle when another skill swaps it in." : "",
                    original: skill.skillimage,
                    value: draft.skillImages[skill.id] || "",
                    placeholder: "Leave empty to keep the original",
                    onChange: function (value) {
                        if (value) draft.skillImages[skill.id] = value;
                        else delete draft.skillImages[skill.id];
                    }
                }));
            });
            form.appendChild(pictures);
        }

        var actions = el("div", "acp-shop-actions");
        var save = button("acp-button", state.busy ? "Saving..." : isNew ? "Save skin" : "Save changes", saveSkin);
        save.disabled = state.busy;
        actions.appendChild(save);
        if (!isNew) {
            var owners = ownersOf(editor.original.id);
            actions.appendChild(el("span", "acp-shop-actions-note", owners + (owners === 1 ? " player owns it." : " players own it.")));
            if (!owners) {
                var remove = button("acp-button secondary acp-shop-danger", "Delete", deleteSkin);
                remove.disabled = state.busy;
                actions.appendChild(remove);
            }
        }
        form.appendChild(actions);
        if (editor.message) form.appendChild(el("p", "acp-shop-message is-" + editor.message.tone, editor.message.text));
        editorEl.appendChild(form);
    }

    function setMessage(text, tone) {
        if (state.editor) state.editor.message = { text: text, tone: tone };
        renderEditor();
    }

    function saveSkin() {
        var editor = state.editor;
        if (!editor || state.busy) return;
        var draft = editor.draft;
        if (!draft.characterId) return setMessage("Choose a character first.", "error");
        if (!String(draft.name).trim()) return setMessage("Give the skin a name.", "error");
        if (!String(draft.facePicture).trim()) return setMessage("Add the new character picture.", "error");
        var payload = {
            name: draft.name,
            description: draft.description,
            price: draft.price === "" ? "" : Number(draft.price),
            status: draft.status,
            facePicture: draft.facePicture,
            skillImages: draft.skillImages
        };
        if (!editor.original) payload.characterId = draft.characterId;
        state.busy = true;
        setMessage("Checking pictures and saving...", "info");
        var request = editor.original
            ? send("PATCH", "/api/admin/skins/" + encodeURIComponent(editor.original.id), payload)
            : send("POST", "/api/admin/skins", payload);
        request.then(function (data) {
            state.busy = false;
            var saved = data.skin;
            state.skins = state.skins.filter(function (skin) { return skin.id !== saved.id; }).concat([saved]);
            state.selectedId = saved.id;
            state.editor = { draft: draftFrom(saved), original: saved, checks: {}, dirty: false,
                message: { text: [data.message].concat(data.warnings || []).filter(Boolean).join(" "), tone: "success" } };
            render();
        }).catch(function (error) {
            state.busy = false;
            setMessage(error.message || "The skin could not be saved.", "error");
        });
    }

    function deleteSkin() {
        var editor = state.editor;
        if (!editor || !editor.original || state.busy) return;
        if (!window.confirm("Delete " + editor.original.name + "? This can't be undone.")) return;
        state.busy = true;
        send("DELETE", "/api/admin/skins/" + encodeURIComponent(editor.original.id)).then(function (data) {
            state.busy = false;
            state.skins = state.skins.filter(function (skin) { return skin.id !== editor.original.id; });
            state.selectedId = "";
            state.editor = null;
            render();
            showError("");
            listEl.insertBefore(el("p", "acp-shop-message is-success", data.message || "Deleted."), listEl.firstChild);
        }).catch(function (error) {
            state.busy = false;
            setMessage(error.message || "The skin could not be deleted.", "error");
        });
    }

    // ---------- wiring ----------

    function render() {
        statusButtons.forEach(function (statusButton) {
            var active = statusButton.getAttribute("data-skins-status") === state.status;
            statusButton.classList.toggle("is-active", active);
            statusButton.setAttribute("aria-pressed", String(active));
        });
        renderStats();
        renderList();
        renderEditor();
    }

    statusButtons.forEach(function (statusButton) {
        statusButton.addEventListener("click", function () {
            state.status = statusButton.getAttribute("data-skins-status") || "all";
            renderList();
            render();
        });
    });
    if (searchEl) searchEl.addEventListener("input", function () { state.search = searchEl.value; renderList(); });
    if (newButton) newButton.addEventListener("click", function () {
        if (state.editor && state.editor.dirty && !window.confirm("Discard your unsaved changes?")) return;
        startNew();
    });

    function routeFromHash() {
        if (String(location.hash || "").replace("#", "") === "blackmarket") {
            load(false);
            render();
        }
    }
    window.addEventListener("hashchange", routeFromHash);
    window.addEventListener("beforeunload", function (event) {
        if (state.editor && state.editor.dirty) {
            event.preventDefault();
            event.returnValue = "";
        }
    });
    routeFromHash();
})();
