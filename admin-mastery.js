// ACP Character Mastery section: the mastery settings, and looking up and adjusting one player.
// The server checks and saves everything; this page only shows forms and sends what admins enter.
(function () {
    "use strict";
    var root = document.querySelector('[data-acp-section="mastery"]');
    if (!root) return;

    var settingsEl = root.querySelector("[data-mastery-settings]");
    var settingsMessageEl = root.querySelector("[data-mastery-settings-message]");
    var saveButton = root.querySelector("[data-mastery-save]");
    var reloadButton = root.querySelector("[data-mastery-reload]");
    var searchForm = root.querySelector("[data-mastery-search-form]");
    var searchInput = root.querySelector("[data-mastery-search]");
    var resultsEl = root.querySelector("[data-mastery-results]");
    var playerEl = root.querySelector("[data-mastery-player]");

    var state = { loaded: false, loading: null, config: null, modes: [], numerals: [], characters: [], player: null, busy: false };

    // ---------- helpers ----------

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    function fetchJson(url, options) {
        return fetch(url, Object.assign({ credentials: "same-origin", cache: "no-store" }, options || {})).then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (data) {
                if (!res.ok) throw new Error((data && data.error) || "Something went wrong. Please try again.");
                return data;
            });
        });
    }

    function sendJson(method, url, body) {
        return fetchJson(url, { method: method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    }

    function formatNumber(value) {
        return Math.max(0, Number(value) || 0).toLocaleString("en-US");
    }

    function setMessage(target, text, isError) {
        if (!target) return;
        target.textContent = text || "";
        target.style.color = isError ? "#ffb0b0" : "";
    }

    function numberInput(value, label, min) {
        var input = el("input", "acp-access-search");
        input.type = "number";
        input.min = String(min);
        input.step = "1";
        input.value = String(value);
        input.setAttribute("aria-label", label);
        return input;
    }

    function field(labelText, control) {
        var label = el("label", "acp-mastery-field");
        label.appendChild(el("span", "", labelText));
        label.appendChild(control);
        return label;
    }

    // ---------- settings ----------

    function renderSettings() {
        settingsEl.textContent = "";
        var config = state.config;
        if (!config) {
            settingsEl.appendChild(el("p", "acp-mastery-empty", "The mastery settings could not be loaded."));
            return;
        }

        var enabledLabel = el("label", "acp-mastery-check");
        var enabled = el("input");
        enabled.type = "checkbox";
        enabled.checked = config.enabled;
        enabled.setAttribute("data-field", "enabled");
        enabledLabel.appendChild(enabled);
        enabledLabel.appendChild(document.createTextNode("Players earn Character Mastery (when off, no XP is given and mastery is hidden from players; nobody loses XP)"));
        settingsEl.appendChild(enabledLabel);

        var amounts = el("div", "acp-mastery-fields");
        var win = numberInput(config.winXp, "Mastery XP for a win", 0);
        win.setAttribute("data-field", "winXp");
        var loss = numberInput(config.lossXp, "Mastery XP for a loss", 0);
        loss.setAttribute("data-field", "lossXp");
        amounts.appendChild(field("Mastery XP for a win (each character)", win));
        amounts.appendChild(field("Mastery XP for a loss (each character)", loss));
        settingsEl.appendChild(amounts);

        var modes = el("fieldset", "acp-mastery-modes");
        modes.appendChild(el("legend", "", "Battles that give Mastery XP. A player who surrenders never earns any."));
        state.modes.forEach(function (mode) {
            var label = el("label", "acp-mastery-check");
            var box = el("input");
            box.type = "checkbox";
            box.value = mode.id;
            box.checked = config.eligibleModes.indexOf(mode.id) !== -1;
            box.setAttribute("data-mode", mode.id);
            label.appendChild(box);
            label.appendChild(document.createTextNode(mode.label));
            modes.appendChild(label);
        });
        settingsEl.appendChild(modes);

        var wrap = el("div", "acp-ranks");
        wrap.style.padding = "0";
        var table = el("table", "acp-table acp-mastery-levels");
        var head = el("thead");
        var headRow = el("tr");
        ["Level", "Name", "Total Mastery XP needed"].forEach(function (text) { headRow.appendChild(el("th", "", text)); });
        head.appendChild(headRow);
        table.appendChild(head);
        var body = el("tbody");
        config.levels.forEach(function (level, index) {
            var row = el("tr");
            row.appendChild(el("td", "", "Mastery " + (state.numerals[index] || index)));
            var nameCell = el("td");
            var name = el("input", "acp-rank-input");
            name.type = "text";
            name.maxLength = 30;
            name.value = level.name;
            name.setAttribute("aria-label", "Name of Mastery " + state.numerals[index]);
            name.setAttribute("data-level-name", String(index));
            nameCell.appendChild(name);
            row.appendChild(nameCell);
            var xpCell = el("td");
            if (index === 0) {
                xpCell.textContent = "0 (every character starts here)";
            } else {
                var xp = el("input", "acp-rank-input");
                xp.type = "number";
                xp.min = "1";
                xp.step = "1";
                xp.value = String(level.xp);
                xp.setAttribute("aria-label", "Total XP needed for Mastery " + state.numerals[index]);
                xp.setAttribute("data-level-xp", String(index));
                xpCell.appendChild(xp);
            }
            row.appendChild(xpCell);
            body.appendChild(row);
        });
        table.appendChild(body);
        wrap.appendChild(table);
        settingsEl.appendChild(wrap);
        settingsEl.appendChild(el("p", "acp-note", "The XP column is the total a player needs with one character, not the extra needed after the level before. Each level must need more than the one above it."));
    }

    function readSettings() {
        var value = function (selector) { return settingsEl.querySelector(selector); };
        return {
            enabled: value('[data-field="enabled"]').checked,
            winXp: Number(value('[data-field="winXp"]').value),
            lossXp: Number(value('[data-field="lossXp"]').value),
            eligibleModes: Array.prototype.slice.call(settingsEl.querySelectorAll("[data-mode]"))
                .filter(function (box) { return box.checked; })
                .map(function (box) { return box.value; }),
            levels: state.config.levels.map(function (level, index) {
                var name = value('[data-level-name="' + index + '"]');
                var xp = value('[data-level-xp="' + index + '"]');
                return { name: name ? name.value : level.name, xp: index === 0 ? 0 : Number(xp ? xp.value : level.xp) };
            })
        };
    }

    function load(force) {
        if (state.loading && !force) return state.loading;
        if (state.loaded && !force) return Promise.resolve();
        setMessage(settingsMessageEl, "");
        state.loading = fetchJson("/api/admin/mastery/config").then(function (data) {
            state.config = data.config;
            state.modes = data.modes || [];
            state.numerals = data.numerals || [];
            state.characters = (data.characters || []).slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
            state.loaded = true;
            renderSettings();
        }).catch(function (error) {
            state.config = null;
            renderSettings();
            setMessage(settingsMessageEl, error.message, true);
        }).then(function () { state.loading = null; });
        return state.loading;
    }

    saveButton.addEventListener("click", function () {
        if (!state.config || state.busy) return;
        state.busy = true;
        saveButton.disabled = true;
        setMessage(settingsMessageEl, "Saving...");
        sendJson("PUT", "/api/admin/mastery/config", { config: readSettings() }).then(function (data) {
            state.config = data.config;
            renderSettings();
            setMessage(settingsMessageEl, data.message || "Saved.");
            if (state.player) openPlayer(state.player.username);
        }).catch(function (error) {
            setMessage(settingsMessageEl, error.message, true);
        }).then(function () {
            state.busy = false;
            saveButton.disabled = false;
        });
    });
    reloadButton.addEventListener("click", function () { load(true); });

    // ---------- players ----------

    searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var search = searchInput.value.trim();
        resultsEl.textContent = "";
        if (!search) return;
        fetchJson("/api/admin/mastery/players?search=" + encodeURIComponent(search)).then(function (data) {
            var players = data.players || [];
            if (!players.length) {
                resultsEl.appendChild(el("span", "acp-mastery-empty", "No player's name starts with \"" + search + "\"."));
                return;
            }
            players.forEach(function (username) {
                var button = el("button", "acp-button secondary", username);
                button.type = "button";
                button.addEventListener("click", function () { openPlayer(username); });
                resultsEl.appendChild(button);
            });
            if (players.length === 1) openPlayer(players[0]);
        }).catch(function (error) {
            resultsEl.appendChild(el("span", "acp-mastery-empty", error.message));
        });
    });

    function openPlayer(username) {
        playerEl.textContent = "";
        playerEl.appendChild(el("p", "acp-mastery-empty", "Loading " + username + "..."));
        return fetchJson("/api/admin/mastery/players/" + encodeURIComponent(username)).then(function (data) {
            state.player = data;
            renderPlayer();
        }).catch(function (error) {
            playerEl.textContent = "";
            playerEl.appendChild(el("p", "acp-mastery-empty", error.message));
        });
    }

    function describeChange(entry) {
        var when = new Date(entry.at);
        var date = isNaN(when.getTime()) ? "" : when.toLocaleString();
        var character = state.characters.find(function (c) { return c.characterId === entry.characterId; });
        var name = character ? character.name : entry.characterId;
        var what = entry.action === "reset" ? "reset " + name + " to 0"
            : entry.action === "set" ? "set " + name + " to " + formatNumber(entry.after)
            : (entry.change >= 0 ? "gave " : "took ") + formatNumber(Math.abs(entry.change)) + " XP " + (entry.change >= 0 ? "to " : "from ") + name;
        return { date: date, text: (entry.by || "An admin") + " " + what + " (" + formatNumber(entry.before) + " → " + formatNumber(entry.after) + ")", reason: entry.reason };
    }

    function renderPlayer() {
        var data = state.player;
        playerEl.textContent = "";
        if (!data) return;
        var head = el("div", "acp-mastery-player-head");
        head.appendChild(el("span", "", data.username));
        head.appendChild(el("span", "", formatNumber(data.totals.xp) + " Mastery XP across " + data.totals.charactersWithProgress + " characters"));
        playerEl.appendChild(head);

        var rows = data.characters.slice().sort(function (a, b) { return b.xp - a.xp; });
        if (rows.length) {
            var wrap = el("div", "acp-ranks");
            wrap.style.padding = "12px 0";
            var table = el("table", "acp-table");
            table.style.minWidth = "520px";
            var headRow = el("tr");
            ["Character", "Mastery level", "Mastery XP"].forEach(function (text) { headRow.appendChild(el("th", "", text)); });
            var thead = el("thead");
            thead.appendChild(headRow);
            table.appendChild(thead);
            var body = el("tbody");
            rows.forEach(function (entry) {
                var row = el("tr");
                row.appendChild(el("td", "", entry.name));
                row.appendChild(el("td", "", entry.label));
                row.appendChild(el("td", "", formatNumber(entry.xp)));
                body.appendChild(row);
            });
            table.appendChild(body);
            wrap.appendChild(table);
            playerEl.appendChild(wrap);
        } else {
            playerEl.appendChild(el("p", "acp-mastery-empty", data.username + " has no Mastery XP with any character yet."));
        }

        playerEl.appendChild(renderAdjustForm(data.username));

        var log = Array.isArray(data.log) ? data.log : [];
        playerEl.appendChild(el("p", "acp-mastery-field", "Change history"));
        if (!log.length) {
            playerEl.appendChild(el("p", "acp-mastery-empty", "No admin changes yet."));
            return;
        }
        var list = el("ul", "acp-mastery-log");
        log.forEach(function (entry) {
            var line = describeChange(entry);
            var item = el("li");
            item.appendChild(el("strong", "", line.text));
            item.appendChild(document.createTextNode(" · " + line.reason + (line.date ? " · " + line.date : "")));
            list.appendChild(item);
        });
        playerEl.appendChild(list);
    }

    function renderAdjustForm(username) {
        var form = el("form", "acp-mastery-adjust");
        var character = el("select", "acp-access-select");
        character.setAttribute("aria-label", "Character");
        state.characters.forEach(function (entry) {
            var option = el("option", "", entry.name + (entry.retired ? " (retired)" : ""));
            option.value = entry.characterId;
            character.appendChild(option);
        });
        var action = el("select", "acp-access-select");
        action.setAttribute("aria-label", "Change");
        [["add", "Give or take XP"], ["set", "Set an exact total"], ["reset", "Reset to 0"]].forEach(function (pair) {
            var option = el("option", "", pair[1]);
            option.value = pair[0];
            action.appendChild(option);
        });
        var amount = numberInput(0, "Amount", -10000000);
        var amountField = field("XP (use a minus sign to take XP away)", amount);
        var reason = el("input", "acp-access-search acp-mastery-reason");
        reason.type = "text";
        reason.maxLength = 200;
        reason.placeholder = "Why are you making this change?";
        reason.setAttribute("aria-label", "Reason");
        var submit = el("button", "acp-button", "Apply change");
        submit.type = "submit";
        var message = el("div", "acp-rank-message");
        message.setAttribute("role", "status");
        message.style.flexBasis = "100%";

        action.addEventListener("change", function () {
            amountField.hidden = action.value === "reset";
            amountField.querySelector("span").textContent = action.value === "set"
                ? "New total XP"
                : "XP (use a minus sign to take XP away)";
        });

        form.appendChild(field("Character", character));
        form.appendChild(field("Change", action));
        form.appendChild(amountField);
        form.appendChild(field("Reason", reason));
        form.appendChild(submit);
        form.appendChild(message);

        form.addEventListener("submit", function (event) {
            event.preventDefault();
            var picked = state.characters.find(function (entry) { return entry.characterId === character.value; });
            if (action.value === "reset" && !window.confirm("Reset " + username + "'s mastery with " + (picked ? picked.name : character.value) + " to 0 XP?")) return;
            submit.disabled = true;
            setMessage(message, "Saving...");
            sendJson("POST", "/api/admin/mastery/players/" + encodeURIComponent(username) + "/characters/" + encodeURIComponent(character.value), {
                action: action.value,
                amount: Number(amount.value),
                reason: reason.value
            }).then(function (data) {
                return openPlayer(username).then(function () {
                    var notice = playerEl.querySelector(".acp-mastery-adjust .acp-rank-message");
                    setMessage(notice, data.message || "Saved.");
                });
            }).catch(function (error) {
                setMessage(message, error.message, true);
                submit.disabled = false;
            });
        });
        return form;
    }

    function routeFromHash() {
        if (String(location.hash || "").replace("#", "") === "mastery") load(false);
    }
    window.addEventListener("hashchange", routeFromHash);
    routeFromHash();
})();
