(function () {
  var toolsEl = document.getElementById("acp-tools");
  var rankTable = document.getElementById("acp-rank-table");
  var statusEl = document.getElementById("acp-status");
  var economyEl = document.getElementById("acp-economy");
  var errorEl = document.getElementById("acp-error");
  var rankSaveButton = document.getElementById("acp-rank-save");
  var rankResetButton = document.getElementById("acp-rank-reset");
  var rankMessage = document.getElementById("acp-rank-message");
  var accessTable = document.getElementById("acp-access-table");
  var accessSearch = document.getElementById("acp-access-search");
  var accessSaveButton = document.getElementById("acp-access-save");
  var accessReloadButton = document.getElementById("acp-access-reload");
  var accessMessage = document.getElementById("acp-access-message");
  var accessCharacters = [];
  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }
  function formatNumber(value) {
    return Math.max(0, Math.round(Number(value) || 0)).toLocaleString("en-US");
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function showError(message, status) {
    if (!errorEl) return;
    var isAuthError = status === 401 || status === 403 || String(message || '').toLowerCase().indexOf('admin access') !== -1;
    errorEl.hidden = false;
    errorEl.innerHTML =
      '<div style="background: linear-gradient(135deg, #1b1314 0%, #2f1719 100%); border: 2px solid #e11836; border-radius: 8px; padding: 20px; text-align: center; color: #ffffff; box-shadow: 0 8px 24px rgba(0,0,0,0.6); grid-column: 1 / -1; width: 100%; box-sizing: border-box;">' +
        '<h3 style="margin: 0 0 8px 0; color: #ffae42; font-size: 18px; font-weight: 700;">' + (isAuthError ? '🔒 Admin Access Required' : '⚠️ Unable to Load Control Panel Data') + '</h3>' +
        '<p style="margin: 0 0 14px 0; font-size: 14px; color: #f0ede8;">' + escapeHtml(message || "An error occurred while communicating with the server.") + '</p>' +
        (isAuthError ? '<a href="selection-login.html" class="acp-button" style="display: inline-block; text-decoration: none; padding: 8px 20px;">Log In to Admin Account</a>' : '') +
      '</div>';
    if (statusEl) statusEl.textContent = isAuthError ? "Admin login required" : "Error loading status";
    if (economyEl) economyEl.textContent = isAuthError ? "Admin login required" : "Error loading economy";
  }
  function fetchJson(url, options) {
    return fetch(url, Object.assign({ credentials: "same-origin" }, options || {}))
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) {
            var err = new Error((data && data.error) || "Request failed.");
            err.status = res.status;
            throw err;
          }
          return data;
        });
      });
  }
  function setRankMessage(message, isError) {
    if (!rankMessage) return;
    rankMessage.textContent = message || "";
    rankMessage.style.color = isError ? "#ffb0b0" : "var(--ca-parchment)";
  }
  function setAccessMessage(message, isError) {
    if (!accessMessage) return;
    accessMessage.textContent = message || "";
    accessMessage.style.color = isError ? "#ffb0b0" : "var(--ca-parchment)";
  }
  function setAccessBusy(busy) {
    if (accessSaveButton) accessSaveButton.disabled = busy;
    if (accessReloadButton) accessReloadButton.disabled = busy;
    if (accessSearch) accessSearch.disabled = busy;
    if (accessTable) accessTable.querySelectorAll("select").forEach(function (select) { select.disabled = busy; });
  }
  function filterAccessRows() {
    if (!accessTable) return;
    var query = (accessSearch && accessSearch.value || "").trim().toLocaleLowerCase();
    accessTable.querySelectorAll("tr[data-character-id]").forEach(function (row) {
      row.hidden = Boolean(query) && row.dataset.search.indexOf(query) === -1;
    });
  }
  function renderCharacterAccess(characters, policies) {
    if (!accessTable) return;
    accessCharacters = Array.isArray(characters) ? characters : [];
    accessTable.innerHTML = "";
    accessCharacters.forEach(function (character) {
      var row = document.createElement("tr");
      row.dataset.characterId = character.characterId;
      row.dataset.search = ((character.name || "") + " " + character.characterId).toLocaleLowerCase();
      var identity = document.createElement("td");
      var wrap = document.createElement("div");
      wrap.className = "acp-access-character";
      var portrait = document.createElement("img");
      portrait.src = window.localCharacterImage ? window.localCharacterImage(character.facePicture) : character.facePicture;
      portrait.alt = "";
      portrait.loading = "lazy";
      var name = document.createElement("strong");
      name.textContent = character.name || character.characterId;
      wrap.appendChild(portrait);
      wrap.appendChild(name);
      identity.appendChild(wrap);
      row.appendChild(identity);
      var memberPolicy = policies && policies[character.characterId] && policies[character.characterId].player || {};
      [["visibility", "Member visibility", [["visible", "Visible"], ["early_access", "Jonin+ early access"], ["hidden", "Hidden"]]],
        ["unlock", "Member unlock", [["inherit", "Mission or owned"], ["allow", "Always unlocked"]]]
      ].forEach(function (field) {
        var cell = document.createElement("td");
        var select = document.createElement("select");
        select.className = "acp-access-select";
        select.dataset.field = field[0];
        select.setAttribute("aria-label", (character.name || character.characterId) + " " + field[1]);
        field[2].forEach(function (choice) {
          var option = document.createElement("option");
          option.value = choice[0];
          option.textContent = choice[1];
          select.appendChild(option);
        });
        select.value = memberPolicy[field[0]] || (field[0] === "visibility" ? "visible" : "inherit");
        select.dataset.mode = select.value;
        select.addEventListener("change", function () {
          select.dataset.mode = select.value;
          setAccessMessage("Unsaved changes. Save Access to apply them.");
        });
        cell.appendChild(select);
        row.appendChild(cell);
      });
      var staffCell = document.createElement("td");
      var staffAccess = document.createElement("span");
      staffAccess.className = "acp-access-staff";
      staffAccess.textContent = "Visible and playable";
      staffCell.appendChild(staffAccess);
      row.appendChild(staffCell);
      accessTable.appendChild(row);
    });
    filterAccessRows();
    setAccessMessage(accessCharacters.length ? "Access settings loaded." : "No active characters are available.");
  }
  function collectCharacterAccess() {
    var policies = {};
    accessTable.querySelectorAll("tr[data-character-id]").forEach(function (row) {
      var visibility = row.querySelector('select[data-field="visibility"]').value;
      var unlock = row.querySelector('select[data-field="unlock"]').value;
      if (visibility !== "visible" || unlock !== "inherit") {
        policies[row.dataset.characterId] = { player: { visibility: visibility, unlock: unlock } };
      }
    });
    return policies;
  }
  function loadCharacterAccess() {
    setAccessBusy(true);
    setAccessMessage("Loading character access...");
    fetchJson("/api/admin/character-access")
      .then(function (data) { renderCharacterAccess(data.characters, data.policies); })
      .catch(function (error) { setAccessMessage(error.message || "Unable to load character access.", true); })
      .finally(function () { setAccessBusy(false); });
  }
  function saveCharacterAccess() {
    setAccessBusy(true);
    setAccessMessage("Saving character access...");
    fetchJson("/api/admin/character-access", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ policies: collectCharacterAccess() })
    })
      .then(function (data) {
        renderCharacterAccess(accessCharacters, data.policies);
        setAccessMessage("Character access saved. Changes apply to new roster and team requests.");
      })
      .catch(function (error) { setAccessMessage(error.message || "Unable to save character access.", true); })
      .finally(function () { setAccessBusy(false); });
  }
  if (accessSearch) accessSearch.addEventListener("input", filterAccessRows);
  if (accessSaveButton) accessSaveButton.addEventListener("click", saveCharacterAccess);
  if (accessReloadButton) accessReloadButton.addEventListener("click", loadCharacterAccess);
  function setRankButtonsDisabled(disabled) {
    if (rankSaveButton) rankSaveButton.disabled = disabled;
    if (rankResetButton) rankResetButton.disabled = disabled;
  }
  function renderTools(tools) {
    if (!toolsEl) return;
    toolsEl.innerHTML = "";
    (Array.isArray(tools) ? tools : []).forEach(function (tool) {
      var link = document.createElement("a");
      link.className = "acp-tool";
      link.href = tool.href || "#";
      link.innerHTML =
        '<span class="acp-tool-kicker">' + (tool.status || "Tool") + '</span>' +
        '<h3 class="acp-tool-title">' + (tool.title || "Admin Tool") + '</h3>' +
        '<p>' + (tool.description || "") + '</p>' +
        '<span class="acp-tool-cta">Open Tool</span>';
      toolsEl.appendChild(link);
    });
  }
  function renderRanks(rules) {
    if (!rankTable) return;
    rankTable.innerHTML = "";
    var levels = Array.isArray(rules && rules.levels) ? rules.levels : [];
    (Array.isArray(rules && rules.rankTiers) ? rules.rankTiers : []).forEach(function (tier) {
      var row = document.createElement("tr");
      var minLevel = Number(tier.minLevel) || 1;
      var minLevelInfo = levels.find(function (entry) { return Number(entry.level) === minLevel; }) || {};
      row.setAttribute("data-rank-row", "true");
      row.innerHTML =
        '<td><div class="acp-rank-levels">' +
        '<input class="acp-rank-input" data-field="minLevel" type="number" min="1" max="' + (rules.maxLevel || 50) + '" value="' + minLevel + '">' +
        '<span class="acp-rank-range">through level ' + (tier.maxLevel || minLevel) + '</span>' +
        '</div></td>' +
        '<td><input class="acp-rank-input acp-rank-name" data-field="rank" type="text" maxlength="40" value="' + escapeHtml(tier.rank || "") + '"></td>' +
        '<td><input class="acp-rank-input" data-field="rankHatUrl" type="text" maxlength="220" value="' + escapeHtml(tier.rankHatUrl || "") + '"></td>' +
        '<td>' + formatNumber(minLevelInfo.cumulativeExperience) + '</td>';
      rankTable.appendChild(row);
    });
    var note = document.getElementById("acp-hokage-note");
    if (note && rules && rules.hokageRequirement) {
      note.innerHTML =
        '<strong>Hokage rule:</strong> ' +
        'the #1 ladder player becomes Hokage only when they are level ' +
        rules.hokageRequirement.minLevel +
        '+. Level ' +
        (rules.maxLevel || 50) +
        ' is capped at ' +
        formatNumber(rules.maxExperiencePoints) +
        ' EXP.';
    }
    setRankMessage("");
  }
  function collectRankTiers() {
    return Array.prototype.slice.call(document.querySelectorAll("[data-rank-row]")).map(function (row) {
      var minLevelInput = row.querySelector('[data-field="minLevel"]');
      var rankInput = row.querySelector('[data-field="rank"]');
      var iconInput = row.querySelector('[data-field="rankHatUrl"]');
      return {
        minLevel: Number(minLevelInput && minLevelInput.value),
        rank: rankInput ? rankInput.value.trim() : "",
        rankHatUrl: iconInput ? iconInput.value.trim() : ""
      };
    });
  }
  function saveRankRules() {
    setRankButtonsDisabled(true);
    setRankMessage("Saving rank rules...");
    fetch("/api/admin/ladder-rules", {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rankTiers: collectRankTiers() })
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error((data && data.error) || "Unable to save rank rules.");
          return data;
        });
      })
      .then(function (data) {
        renderRanks(data.ladderRules);
        setRankMessage("Rank rules saved.");
      })
      .catch(function (error) {
        setRankMessage(error && error.message ? error.message : "Unable to save rank rules.", true);
      })
      .finally(function () {
        setRankButtonsDisabled(false);
      });
  }
  function resetRankRules() {
    setRankButtonsDisabled(true);
    setRankMessage("Restoring default Naruto-Arena ranks...");
    fetch("/api/admin/ladder-rules", {
      method: "DELETE",
      credentials: "same-origin"
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error((data && data.error) || "Unable to reset rank rules.");
          return data;
        });
      })
      .then(function (data) {
        renderRanks(data.ladderRules);
        setRankMessage("Default rank rules restored.");
      })
      .catch(function (error) {
        setRankMessage(error && error.message ? error.message : "Unable to reset rank rules.", true);
      })
      .finally(function () {
        setRankButtonsDisabled(false);
      });
  }
  if (rankSaveButton) rankSaveButton.addEventListener("click", saveRankRules);
  if (rankResetButton) rankResetButton.addEventListener("click", resetRankRules);
  fetchJson("/api/admin/control-panel")
    .then(function (data) {
      var counts = data.counts || {};
      setText("count-characters", formatNumber(counts.characters));
      setText("count-missions", formatNumber(counts.missions));
      setText("count-players", formatNumber(counts.players));
      setText("count-admins", formatNumber(counts.admins));
      if (statusEl) {
        statusEl.innerHTML =
          '<strong>Maintenance:</strong> ' +
          (data.maintenance && data.maintenance.enabled ? "Enabled" : "Disabled") +
          '<br><strong>Rank system:</strong> Naruto-Arena canon active.';
      }
      if (economyEl) {
        var economy = data.economy || {};
        economyEl.innerHTML =
          '<strong>Ladder win:</strong> ' + formatNumber(economy.ladderWinRyo) + ' Ryo<br>' +
          '<strong>Ladder loss:</strong> ' + formatNumber(economy.ladderLossRyo) + ' Ryo<br>' +
          '<strong>Quick win:</strong> ' + formatNumber(economy.quickWinRyo) + ' Ryo<br>' +
          '<strong>Quick loss:</strong> ' + formatNumber(economy.quickLossRyo) + ' Ryo';
      }
      renderTools(data.tools);
      renderRanks(data.ladderRules);
      loadCharacterAccess();
      loadBugReports();
    })
    .catch(function (error) {
      showError(error && error.message ? error.message : "Unable to load admin control panel.", error && error.status);
    });

  var bugFilterStatus = document.getElementById("acp-bug-filter-status");
  var bugRefreshBtn = document.getElementById("acp-bug-refresh");
  var bugTable = document.getElementById("acp-bugs-table");
  var bugMsg = document.getElementById("acp-bug-message");

  if (bugFilterStatus) bugFilterStatus.addEventListener("change", loadBugReports);
  if (bugRefreshBtn) bugRefreshBtn.addEventListener("click", loadBugReports);

  function loadBugReports() {
    if (!bugTable) return;
    bugTable.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--ca-dust);">Loading bug reports...</td></tr>';
    var statusFilter = bugFilterStatus ? bugFilterStatus.value : "";
    var url = "/api/admin/bugs" + (statusFilter ? "?status=" + encodeURIComponent(statusFilter) : "");

    fetchJson(url)
      .then(function (data) {
        var reports = data.reports || [];
        if (reports.length === 0) {
          bugTable.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--ca-dust);">No bug reports found.</td></tr>';
          return;
        }

        var html = "";
        reports.forEach(function (r) {
          var dateStr = r.createdAt ? new Date(r.createdAt).toLocaleString() : "N/A";
          var catBadge = '<span style="padding: 2px 6px; border-radius: 3px; font-size: 10px; text-transform: uppercase; font-weight: 900; background: rgba(232,128,26,0.15); color: #ffae42;">' + escapeHtml(r.category) + '</span>';
          var userStr = escapeHtml((r.submittedBy && r.submittedBy.username) || "Guest");
          var titleStr = '<strong>' + escapeHtml(r.title) + '</strong><br><span style="font-weight: 400; font-size: 12px; color: var(--ca-ink-soft);">' + escapeHtml(r.description) + '</span>';

          var meta = r.clientMetadata || {};
          var hasTelemetry = meta.matchId || meta.turnNumber !== undefined || (meta.battleLogs && meta.battleLogs.length > 0);
          var telemetryStr = hasTelemetry
            ? '<details><summary style="cursor:pointer; color:#2c9cdb; font-size:11px; font-weight:700;">View JSON</summary><pre style="font-size:10px; max-width:240px; overflow:auto; background:#10131c; color:#a8a095; padding:6px; border-radius:4px; margin-top:4px;">' + escapeHtml(JSON.stringify(meta, null, 2)) + '</pre></details>'
            : '<span style="color: var(--ca-dust); font-size: 11px;">None</span>';

          var statusColors = {
            open: 'color: #ffae42;',
            investigating: 'color: #2c9cdb;',
            resolved: 'color: #2f7644;',
            dismissed: 'color: #69707c;'
          };
          var statusStr = '<span style="font-weight: 900; text-transform: uppercase; font-size: 11px; ' + (statusColors[r.status] || '') + '">' + escapeHtml(r.status) + '</span>';

          var actions =
            '<div style="display: flex; gap: 4px; flex-wrap: wrap;">' +
              '<button type="button" class="acp-button" style="padding:2px 6px; font-size:9px;" data-bug-id="' + escapeHtml(r.id) + '" data-bug-status="resolved">Resolve</button>' +
              '<button type="button" class="acp-button secondary" style="padding:2px 6px; font-size:9px;" data-bug-id="' + escapeHtml(r.id) + '" data-bug-status="dismissed">Dismiss</button>' +
            '</div>';

          html += '<tr>' +
            '<td style="white-space: nowrap; font-size: 11px; color: var(--ca-ink-soft);">' + escapeHtml(dateStr) + '</td>' +
            '<td>' + catBadge + '</td>' +
            '<td>' + userStr + '</td>' +
            '<td>' + titleStr + '</td>' +
            '<td>' + telemetryStr + '</td>' +
            '<td>' + statusStr + '</td>' +
            '<td>' + actions + '</td>' +
          '</tr>';
        });
        bugTable.innerHTML = html;
      })
      .catch(function (err) {
        bugTable.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #c41e3a;">Failed to load bug reports.</td></tr>';
      });
  }

  window.updateBugStatus = function (id, nextStatus) {
    fetchJson("/api/admin/bugs/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus })
    })
      .then(function () { loadBugReports(); })
      .catch(function (err) { alert(err.message || "Failed to update status."); });
  };

  // Row buttons in the bug and promo code tables. They use data attributes, not inline
  // onclick, because the page's security policy blocks inline handlers.
  document.addEventListener("click", function (event) {
    var bugButton = event.target.closest("[data-bug-status]");
    if (bugButton) { window.updateBugStatus(bugButton.dataset.bugId, bugButton.dataset.bugStatus); return; }
    var promoButton = event.target.closest("[data-promo-id]");
    if (promoButton) window.deletePromoCode(promoButton.dataset.promoId);
  });

  // ── ACP PROMO CODE MANAGEMENT ─────────────────────────────────────
  var promoCreateBtn = document.getElementById("acp-promo-create-btn");
  var promoForm = document.getElementById("acp-promo-create-form");
  var promoCancelBtn = document.getElementById("promo-form-cancel");
  var promoSubmitBtn = document.getElementById("promo-form-submit");

  if (promoCreateBtn) promoCreateBtn.addEventListener("click", function() { if (promoForm) promoForm.style.display = "block"; });
  if (promoCancelBtn) promoCancelBtn.addEventListener("click", function() { if (promoForm) promoForm.style.display = "none"; });

  if (promoSubmitBtn) {
    promoSubmitBtn.addEventListener("click", function() {
      var code = document.getElementById("promo-form-code") ? document.getElementById("promo-form-code").value.trim() : '';
      var ryo = document.getElementById("promo-form-ryo") ? Number(document.getElementById("promo-form-ryo").value) : 0;
      var max = document.getElementById("promo-form-max") ? Number(document.getElementById("promo-form-max").value) : 100;

      if (!code) { alert("Code string is required."); return; }

      fetchJson("/api/admin/promo-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code, ryo: ryo, maxRedemptions: max })
      }).then(function() {
        if (promoForm) promoForm.style.display = "none";
        loadPromoCodes();
      }).catch(function(err) { alert(err.message || "Failed to create promo code."); });
    });
  }

  function loadPromoCodes() {
    var promoTable = document.getElementById("acp-promo-table");
    if (!promoTable) return;

    fetchJson("/api/admin/promo-codes")
      .then(function(res) {
        var codes = (res && res.promoCodes) || [];
        if (!codes.length) {
          promoTable.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--ca-dust);">No promo codes created yet.</td></tr>';
          return;
        }
        var html = '';
        codes.forEach(function(c) {
          var rewards = c.rewards || {};
          var rText = [];
          if (rewards.ryo) rText.push('🪙 ' + rewards.ryo);

          var statusStr = c.active !== false ? '<span style="color: #22c55e;">Active</span>' : '<span style="color: #ef4444;">Disabled</span>';

          html += '<tr>' +
            '<td style="font-weight: 900; color: var(--ca-orange);">' + escapeHtml(c.code) + '</td>' +
            '<td>' + (rText.join(' · ') || 'None') + '</td>' +
            '<td>' + (c.timesRedeemed || 0) + ' / ' + (c.maxRedemptions || '∞') + '</td>' +
            '<td>' + statusStr + '</td>' +
            '<td><button type="button" class="acp-button secondary" style="padding:2px 6px; font-size:9px;" data-promo-id="' + escapeHtml(c._id || c.code) + '">Delete</button></td>' +
          '</tr>';
        });
        promoTable.innerHTML = html;
      })
      .catch(function() {
        promoTable.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #ef4444;">Failed to load promo codes.</td></tr>';
      });
  }

  window.deletePromoCode = function(codeId) {
    if (!confirm("Are you sure you want to delete this promo code?")) return;
    fetchJson("/api/admin/promo-codes/" + codeId, { method: "DELETE" })
      .then(function() {
        showNotification("Promo code deleted successfully", "success");
        loadPromoCodes();
      })
      .catch(function(err) {
        showNotification(err.message || "Failed to delete promo code", "error");
      });
  };
})();
