// ACP Character Editor: adjust live characters with the Concept Drafts card layout.
// The form edits a deep copy of the saved character; anything it doesn't show (effect logic,
// engine flags) is carried through untouched. The server validates the shape on save.
(function () {
  'use strict';
  const CHAKRA = ['Taijutsu', 'Bloodline', 'Ninjutsu', 'Genjutsu', 'Random'];
  const RULES = [
    ['cannotBeCountered', "Can't be countered"],
    ['cannotBeReflected', "Can't be reflected"],
    ['ignoreInvulnerability', 'Ignores invulnerability'],
    ['hiddenFromSelectionViewer', 'Hidden on the selection screen'],
  ];
  // Text and icon fields players see in tooltips, wherever they sit in a skill or passive.
  const TOOLTIP_KEYS = ['tooltipText', 'tooltipTextTemplate', 'stackTooltipTextTemplate', 'statusIcon'];
  const FIELD_LABELS = {
    name: 'Name', facePicture: 'Face picture', characterdeescription: 'Description', requiredMissionId: 'Unlock mission',
    tags: 'Tags', characterId: 'Character id', maxHealth: 'Maximum health', startingHealth: 'Starting health', skillimage: 'Image', skilldescription: 'Description', energy: 'Chakra cost',
    cooldown: 'Cooldown', classes: 'Classes', target: 'Target', icon: 'Image', description: 'Description',
    amount: 'Amount', duration: 'Duration', tooltipText: 'Tooltip', tooltipTextTemplate: 'Tooltip template',
    stackTooltipTextTemplate: 'Stack tooltip', statusIcon: 'Status icon',
    cannotBeCountered: "Can't be countered", cannotBeReflected: "Can't be reflected",
    ignoreInvulnerability: 'Ignores invulnerability', hiddenFromSelectionViewer: 'Hidden on selection screen',
  };
  const NEW_CHARACTER = {
    id: 'new-character', characterId: 'new-character', name: 'New Character', facePicture: '', characterdeescription: '',
    skills: [1, 2, 3, 4].map(n => ({ id: `new-character-skill-${n}`, name: `Skill ${n}`, skillimage: '', skilldescription: '', energy: n === 4 ? [] : ['Random'], target: n === 4 ? 'self' : 'single-enemy', damage: 0, cooldown: n === 4 ? 4 : 0, classes: n === 4 ? ['Instant'] : [], effects: [] })),
  };

  const $ = id => document.getElementById(id);
  const form = $('character-form');
  const list = $('roster-list');
  const saveButton = $('save-character');
  const state = $('save-state');
  const preview = $('preview-content');
  const changesContent = $('changes-content');
  const raw = $('raw-json');

  const ARCS = (window.NarutoRosterCatalog && window.NarutoRosterCatalog.arcs) || [];
  const ACTION_LABELS = { create: 'Created', edit: 'Edited', retire: 'Retired', restore: 'Brought back', 'code-update': 'Code update', patch: 'Balance patch' };

  let roster = [];
  let revisions = {};
  let accessPolicies = null;
  let missions = [];
  let knownClasses = [];
  let knownTargets = [];
  let original = null;
  let working = null;
  // Draft mode: the working copy is an editor draft (not live) rather than a roster character.
  let isNew = false;
  let draftMeta = null;
  let drafts = [];
  let patch = [];        // the shared balance patch: [{ characterId, character, stale, ... }]
  let inPatch = null;    // the open character's patch entry, when it has one
  let builder = null;
  // The sentence view is the default; the full block builder is an owner-only Advanced view.
  let advancedView = false;
  const SL = window.CharacterSentences || null;
  let view = 'edit';
  // The Rules and Test bench tabs (character-rules-editor.js, character-test-bench.js).
  let rulesEditor = null;
  let testBench = null;
  let busy = false;
  let uploadPath = null;
  let historyFor = '';
  let builderCatalog = null;
  let currentChecks = [];

  // ---------- helpers ----------
  const clone = value => JSON.parse(JSON.stringify(value));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  }
  function imageSrc(url) {
    const value = String(url || '').trim();
    if (!value) return '';
    return window.localCharacterImage ? window.localCharacterImage(value) : value;
  }
  function getAt(object, path) { return path.reduce((value, key) => (value == null ? undefined : value[key]), object); }
  function setAt(object, path, value) {
    const parent = getAt(object, path.slice(0, -1));
    if (parent && typeof parent === 'object') parent[path[path.length - 1]] = value;
  }
  function pathAttr(path) { return escapeHtml(JSON.stringify(path)); }
  function humanize(value) {
    return String(value || '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, ch => ch.toUpperCase());
  }
  function statusName(statusId) {
    const prefix = String(working?.characterId || '').replace(/-/g, '_') + '_';
    const id = String(statusId || '');
    const name = humanize(id.startsWith(prefix) ? id.slice(prefix.length) : id);
    // "gaara_sand_sphere" on Gaara of the Desert: "Sand Sphere".
    const short = window.CharacterSentences && working ? `${window.CharacterSentences.contextFor({ name: working.name }).name} ` : '';
    return short && name.toLowerCase().startsWith(short.toLowerCase()) && name.length > short.length ? name.slice(short.length) : name;
  }
  function scopeLabel(scope) {
    return ({ target: 'target', self: 'self', 'all-enemy': 'all enemies', 'all-allies': 'all allies', 'all-ally': 'all allies', 'other-allies': 'other allies' })[scope] || humanize(scope).toLowerCase();
  }
  async function request(url, options) {
    const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || `Request failed (${response.status}).`);
      error.status = response.status;
      throw error;
    }
    return data;
  }
  function setState(message, tone) {
    state.textContent = message;
    state.className = tone ? `is-${tone}` : '';
  }

  // ---------- change tracking ----------
  function diff(before, after, path, out) {
    if (same(before, after)) return out;
    const leaf = v => v == null || typeof v !== 'object' || (Array.isArray(v) && v.every(item => item == null || typeof item !== 'object'));
    if (leaf(before) || leaf(after) || Array.isArray(before) !== Array.isArray(after)) {
      out.push({ path, before, after });
      return out;
    }
    new Set([...Object.keys(before), ...Object.keys(after)]).forEach(key => diff(before[key], after[key], path.concat(Array.isArray(before) ? Number(key) : key), out));
    return out;
  }
  function changes() { return original && working ? diff(original, working, [], []) : []; }
  function labelFor(path) {
    const parts = [];
    let base = working;
    let index = 0;
    if (path[0] === 'skills') {
      const skill = working.skills?.[path[1]];
      parts.push(skill?.name || `Skill ${path[1] + 1}`);
      base = skill; index = 2;
    } else if (path[0] === 'passive') {
      parts.push(`Passive (${working.passive?.name || 'unnamed'})`);
      base = working.passive; index = 1;
    }
    if (path[index] === 'effects') {
      const effect = base?.effects?.[path[index + 1]];
      const status = effect?.statusId ? statusName(effect.statusId) : '';
      parts.push(status && status !== parts[0] ? status : status ? 'Status' : `Effect ${path[index + 1] + 1} (${humanize(effect?.type)})`);
      index += 2;
      if (path[index] === 'metadata') index += 1;
    }
    const rest = path.slice(index).filter(part => part !== 'metadata');
    const last = rest[rest.length - 1];
    const context = rest.slice(0, -1).map(part => (typeof part === 'number' ? `#${part + 1}` : humanize(part))).join(' › ');
    const setting = typeof last === 'string' && builderCatalog && builderCatalog.statusSettings && builderCatalog.statusSettings[last];
    parts.push(`${context ? `${context} › ` : ''}${FIELD_LABELS[last] || (setting ? setting.label.replace(/^…/, '') : last === undefined ? 'Value' : humanize(last))}`);
    return parts.join(' · ');
  }
  function formatValue(value) {
    if (value === undefined) return '—';
    if (Array.isArray(value)) return value.length ? value.join(', ') : 'none';
    if (value === '' || value === null) return 'empty';
    const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
    return text.length > 140 ? `${text.slice(0, 140)}…` : text;
  }
  // Numbers changed but the description text didn't: a likely out-of-date tooltip. Any number in
  // what the skill does counts (damage, turns, a status's defense or reduction...).
  function staleDescriptions() {
    if (!original || !working) return [];
    return (working.skills || []).map((skill, i) => {
      const before = original.skills?.[i];
      if (!before || before.skilldescription !== skill.skilldescription) return null;
      const numbersChanged = diff(before.effects || [], skill.effects || [], [], [])
        .some(change => typeof change.before === 'number' || typeof change.after === 'number');
      return numbersChanged ? i : null;
    }).filter(i => i !== null);
  }
  // ---------- checks ----------
  function runChecks() {
    currentChecks = working && builderCatalog && window.CharacterBuilderChecks
      ? window.CharacterBuilderChecks.checkCharacter(working, { catalog: builderCatalog, roster })
      : [];
    const errors = currentChecks.filter(issue => issue.level === 'error').length;
    const badge = $('checks-count');
    badge.hidden = !currentChecks.length;
    badge.textContent = String(errors || currentChecks.length);
    badge.classList.toggle('is-error', errors > 0);
    badge.title = `${errors} problem${errors === 1 ? '' : 's'}, ${currentChecks.length - errors} warning${currentChecks.length - errors === 1 ? '' : 's'}`;
  }
  function renderChecks() {
    const content = $('checks-content');
    if (!builderCatalog) { content.innerHTML = '<p class="ce-muted">Checks are unavailable: the engine catalog could not be loaded.</p>'; return; }
    if (!currentChecks.length) { content.innerHTML = '<p class="ce-checks-clear">No problems found. The engine will read everything on this character.</p>'; return; }
    const section = (level, title, note) => {
      const list = currentChecks.filter(issue => issue.level === level);
      if (!list.length) return '';
      return `<section class="ce-check-group is-${level}"><h3>${title} <span>${list.length}</span></h3><p class="ce-muted">${note}</p><ul>${list.map(issue => `<li><strong>${escapeHtml(issue.where)}</strong><span>${escapeHtml(issue.message)}</span></li>`).join('')}</ul></section>`;
    };
    content.innerHTML = section('error', 'Problems', 'The engine will ignore or misread these. Fix them before saving.') +
      section('warning', 'Worth a look', 'These work, but may not be what you meant.');
  }
  async function loadCatalog() {
    try { builderCatalog = (await request('/api/admin/builder-catalog')).catalog || null; }
    catch (_) { builderCatalog = null; }
  }

  function refreshStatus() {
    runChecks();
    const count = changes().length;
    const badge = $('changes-count');
    badge.hidden = !count;
    badge.textContent = String(count);
    saveButton.hidden = !working;
    saveButton.disabled = busy || !working || (!count && !inPatch?.stale);
    saveButton.textContent = busy ? 'Saving…' : isNew ? 'Save draft' : inPatch ? 'Update patch' : count ? `Save ${count} change${count === 1 ? '' : 's'}` : 'Save changes';
    const addButton = $('add-to-patch');
    addButton.hidden = !working || isNew || Boolean(inPatch) || Boolean(original?.retired);
    addButton.disabled = busy || !count;
    $('revert-character').hidden = !count;
    $('publish-draft').hidden = !isNew;
    $('publish-draft').disabled = busy;
    const savedState = isNew ? 'draft, not live' : inPatch ? 'in the balance patch, not live yet' : original?.retired ? 'retired' : hiddenFromPlayers(original?.characterId) ? 'saved · staff only' : inEarlyAccess(original?.characterId) ? 'saved · Jonin+ early access' : 'saved and live';
    if (!busy && working) setState(count ? `${count} unsaved change${count === 1 ? '' : 's'}` : `${working.name} · ${savedState}`);
    renderList();
    renderDrafts();
    renderPatch();
    const stale = staleDescriptions();
    document.querySelectorAll('[data-stale-hint]').forEach(node => { node.hidden = !stale.includes(Number(node.dataset.staleHint)); });
    document.querySelectorAll('[data-card-stale]').forEach(node => { node.hidden = !cardTooltipStale(JSON.parse(node.dataset.cardStale)); });
  }

  // ---------- roster list ----------
  function renderList() {
    const query = $('roster-search').value.trim().toLowerCase();
    const visible = roster.filter(c => `${c.name} ${c.characterId}`.toLowerCase().includes(query));
    if (!visible.length) { list.innerHTML = `<p class="empty">${roster.length ? 'No characters match.' : 'No characters loaded.'}</p>`; return; }
    const dirtyId = working && !isNew && changes().length ? original.characterId : '';
    list.innerHTML = visible.map(c => `<button type="button" class="draft-item ce-roster-item${working && !isNew && c.characterId === original.characterId ? ' active' : ''}${c.retired ? ' is-retired' : ''}" data-character-id="${escapeHtml(c.characterId)}">
      <img src="${escapeHtml(imageSrc(c.facePicture))}" alt="" loading="lazy">
      <span><strong>${escapeHtml(c.name)}${c.characterId === dirtyId ? ' <span class="ce-dirty-dot" title="Unsaved changes">●</span>' : ''}</strong><small>${escapeHtml(c.characterId)}${patchEntry(c.characterId) ? ' · in patch' : ''}${c.retired ? ' · retired' : hiddenFromPlayers(c.characterId) ? ' · staff only' : inEarlyAccess(c.characterId) ? ' · early access' : c.requiredMissionId ? ' · mission unlock' : ''}</small></span>
    </button>`).join('');
    list.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { img.style.visibility = 'hidden'; }, { once: true }));
  }

  function renderDrafts() {
    const box = $('drafts-list');
    if (!box) return;
    if (!drafts.length) { box.innerHTML = '<p class="empty">No drafts. New characters and Character Creator concepts start here.</p>'; return; }
    box.innerHTML = drafts.map(d => `<button type="button" class="draft-item ce-roster-item${isNew && draftMeta && draftMeta.id === d.id ? ' active' : ''}" data-draft-id="${escapeHtml(d.id)}">
      ${d.facePicture ? `<img src="${escapeHtml(imageSrc(d.facePicture))}" alt="" loading="lazy">` : `<span class="ce-initial" aria-hidden="true">${escapeHtml((d.name || '?').trim().charAt(0).toUpperCase())}</span>`}
      <span><strong>${escapeHtml(d.name)}${isNew && draftMeta && draftMeta.id === d.id && changes().length ? ' <span class="ce-dirty-dot" title="Unsaved changes">●</span>' : ''}</strong><small>${escapeHtml(d.source && d.source.type === 'concept' ? `from concept · ${d.updatedBy || ''}` : `draft · ${d.updatedBy || ''}`)}</small></span>
    </button>`).join('');
    box.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { img.style.visibility = 'hidden'; }, { once: true }));
  }
  async function loadDrafts() {
    try { drafts = (await request('/api/admin/editor-drafts')).drafts || []; }
    catch (_) { drafts = []; }
    renderDrafts();
  }

  // ---------- balance patch ----------
  // Live characters' changes wait here, then all go live together when the patch is published.
  const patchEntry = characterId => patch.find(entry => entry.characterId === characterId) || null;
  const liveVersion = characterId => roster.find(c => c.characterId === characterId) || null;
  function patchChangeCount(entry) {
    const live = liveVersion(entry.characterId);
    return live ? diff(live, entry.character, [], []).length : 0;
  }
  function renderPatch() {
    const box = $('patch-panel');
    if (!box) return;
    if (!patch.length) {
      box.innerHTML = '<p class="empty">Nothing waiting. Open a live character, make your changes, then press <strong>Add to patch</strong> instead of Save.</p>';
      return;
    }
    const openId = working && !isNew && original ? original.characterId : '';
    const blocked = patch.some(entry => entry.stale || entry.missing);
    box.innerHTML = `<div class="draft-list ce-patch-list">${patch.map(entry => {
      const live = liveVersion(entry.characterId);
      const count = patchChangeCount(entry);
      const note = entry.missing ? 'no longer in the roster' : entry.stale ? 'saved live since · review' : `${count} change${count === 1 ? '' : 's'} · ${entry.updatedBy || entry.addedBy || ''}`;
      const face = (live && live.facePicture) || entry.character.facePicture;
      return `<button type="button" class="draft-item ce-roster-item${entry.characterId === openId ? ' active' : ''}" data-patch-id="${escapeHtml(entry.characterId)}">
        ${face ? `<img src="${escapeHtml(imageSrc(face))}" alt="" loading="lazy">` : '<span class="ce-initial" aria-hidden="true">?</span>'}
        <span><strong>${escapeHtml(entry.character.name || entry.characterId)}${entry.characterId === openId && changes().length ? ' <span class="ce-dirty-dot" title="Not in the patch yet">●</span>' : ''}</strong><small class="${entry.stale || entry.missing ? 'ce-patch-warn' : ''}">${escapeHtml(note)}</small></span>
      </button>`;
    }).join('')}</div>
      <div class="ce-patch-actions">
        <button type="button" class="button" id="publish-patch"${busy || blocked ? ' disabled' : ''}>Publish patch</button>
        <button type="button" class="text-button danger" id="discard-patch"${busy ? ' disabled' : ''}>Discard</button>
      </div>
      <p class="ce-patch-hint">${blocked ? 'Review the characters marked above before publishing.' : `${patch.length} character${patch.length === 1 ? '' : 's'} go${patch.length === 1 ? 'es' : ''} live together.`}</p>`;
    box.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { img.style.visibility = 'hidden'; }, { once: true }));
  }
  async function loadPatch() {
    try { patch = (await request('/api/admin/balance-patch')).entries || []; }
    catch (_) { patch = []; }
    renderPatch();
  }
  function checksAllowSave(verb) {
    const problems = currentChecks.filter(issue => issue.level === 'error').length;
    if (problems && !confirm(`The Checks tab found ${problems} problem${problems === 1 ? '' : 's'} the engine will ignore or misread. ${verb} anyway?`)) { setView('checks'); return false; }
    return true;
  }
  // Adds the open live character's changes to the patch, or updates its patch version.
  async function saveToPatch() {
    if (!working || isNew || busy) return;
    syncOngoingClasses();
    if (view === 'raw' && raw.dataset.dirty === 'true') { setState('Apply or discard your Raw data edits first.', 'error'); return; }
    const adding = !inPatch;
    if (!checksAllowSave(adding ? 'Add to the patch' : 'Update the patch')) return;
    busy = true;
    refreshStatus();
    setState(adding ? 'Adding to the patch…' : 'Updating the patch…');
    try {
      const data = await request(`/api/admin/balance-patch/${encodeURIComponent(original.characterId)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ character: working, baseRevision: revisions[original.characterId] || '' }) });
      patch = data.entries || [];
      inPatch = patchEntry(original.characterId);
      original = clone(working);
      busy = false;
      renderAll();
      setState(adding ? `Added ${working.name} to the balance patch. Nothing changes in the game until the patch is published.`
        : `Updated ${working.name} in the balance patch.`, 'success');
    } catch (error) {
      busy = false;
      refreshStatus();
      setState(error.message || 'The patch could not be saved.', 'error');
    }
  }
  async function removeFromPatch() {
    if (!inPatch || busy) return;
    const name = working.name;
    if (!confirm(`Take ${name} out of the balance patch? Their patch changes are thrown away; the live version stays as it is.`)) return;
    try {
      patch = (await request(`/api/admin/balance-patch/${encodeURIComponent(inPatch.characterId)}`, { method: 'DELETE' })).entries || [];
      select(inPatch.characterId);
      setState(`Took ${name} out of the balance patch.`, 'success');
    } catch (error) {
      setState(error.message, 'error');
    }
  }
  async function publishPatch() {
    if (busy || !patch.length) return;
    if (working && changes().length) { setState(inPatch ? 'Update the patch or discard your changes before publishing.' : 'Save or discard your changes to the open character before publishing.', 'error'); return; }
    const names = patch.map(entry => entry.character.name || entry.characterId);
    const list = names.length > 6 ? `${names.slice(0, 6).join(', ')} and ${names.length - 6} more`
      : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    if (!confirm(`Publish the balance patch?\n\n${list} change${names.length === 1 ? 's' : ''} at once for every new match. Matches in progress finish on the old version.`)) return;
    busy = true;
    refreshStatus();
    setState('Publishing the patch…');
    try {
      const data = await request('/api/admin/balance-patch/publish', { method: 'POST' });
      const openId = working && !isNew && original ? original.characterId : '';
      await loadRoster();
      await loadPatch();
      busy = false;
      if (openId && liveVersion(openId)) select(openId); else renderAll();
      setState(`Balance patch published: ${data.published.length} character${data.published.length === 1 ? '' : 's'} changed for new matches.`, 'success');
    } catch (error) {
      busy = false;
      await loadPatch();
      refreshStatus();
      setState(error.message || 'The patch could not be published.', 'error');
    }
  }
  async function discardPatch() {
    if (busy || !patch.length) return;
    if (!confirm(`Discard the whole balance patch (${patch.length} character${patch.length === 1 ? '' : 's'})? This can't be undone. The live game isn't affected.`)) return;
    try {
      await request('/api/admin/balance-patch', { method: 'DELETE' });
      const wasOpen = inPatch && inPatch.characterId;
      patch = [];
      if (wasOpen) select(wasOpen); else refreshStatus();
      setState('Balance patch discarded.', 'success');
    } catch (error) {
      setState(error.message, 'error');
    }
  }

  // ---------- edit form ----------
  function field(path, kind, attrs) {
    const value = getAt(working, path);
    return `data-path="${pathAttr(path)}" data-kind="${kind}" ${attrs || ''} value="${escapeHtml(value ?? '')}"`;
  }
  function art(path, label) {
    const url = getAt(working, path) || '';
    return `<div class="inline-art"><div class="inline-art-preview" data-art="${pathAttr(path)}">${url ? `<img src="${escapeHtml(imageSrc(url))}" alt="${escapeHtml(label)}">` : escapeHtml(label)}</div><input type="text" placeholder="Image URL or upload" aria-label="${escapeHtml(label)} URL" ${field(path, 'text')}>${uploadButton(path, label)}</div>`;
  }
  function uploadButton(path, label) {
    return `<button type="button" class="ce-upload" data-upload="${pathAttr(path)}" aria-label="Upload ${escapeHtml(label)}">Upload</button>`;
  }
  function stepper(path, label, max) {
    return `<span class="ce-stepper" role="group" aria-label="${escapeHtml(label)}"><button type="button" data-step="${pathAttr(path)}" data-delta="-1" aria-label="Decrease ${escapeHtml(label)}">−</button><input type="number" min="0" max="${max}" inputmode="numeric" aria-label="${escapeHtml(label)}" ${field(path, 'int', `data-max="${max}"`)}><button type="button" data-step="${pathAttr(path)}" data-delta="1" aria-label="Increase ${escapeHtml(label)}">+</button></span>`;
  }
  function chakraControls(skillIndex) {
    const energy = working.skills[skillIndex].energy || [];
    return `<div class="chakra-cost-field" role="group" aria-label="Chakra cost"><span class="chakra-cost-heading">Chakra cost</span><div class="chakra-cost-controls">${CHAKRA.map(type => {
      const count = energy.filter(entry => entry === type).length;
      return `<span class="chakra-cost-item ce-chakra${count ? ' has-cost' : ''}" title="${type}"><span class="chakra-square ${type.toLowerCase()}" aria-hidden="true"></span><button type="button" data-chakra="${skillIndex}" data-type="${type}" data-delta="-1" aria-label="Remove ${type}" ${count ? '' : 'disabled'}>−</button><b aria-label="${type} cost">${count}</b><button type="button" data-chakra="${skillIndex}" data-type="${type}" data-delta="1" aria-label="Add ${type}">+</button></span>`;
    }).join('')}</div></div>`;
  }
  function classControls(skillIndex) {
    const classes = working.skills[skillIndex].classes || [];
    const options = knownClasses.filter(name => !classes.includes(name));
    return `<div class="ce-classes" role="group" aria-label="Skill classes"><span class="chakra-cost-heading">Classes</span><div class="ce-chips">${classes.map((name, i) => `<span class="ce-chip">${escapeHtml(name)}<button type="button" data-remove-class="${skillIndex}" data-class-index="${i}" aria-label="Remove ${escapeHtml(name)}">×</button></span>`).join('') || '<span class="ce-muted">None</span>'}
      <select data-add-class="${skillIndex}" aria-label="Add a class"><option value="">+ Add class</option>${options.map(name => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('')}<option value="__custom">Other…</option></select></div></div>`;
  }
  function targetSelect(skillIndex) {
    const current = working.skills[skillIndex].target || '';
    const options = knownTargets.includes(current) ? knownTargets : [current, ...knownTargets];
    return `<label>Target <select data-path="${pathAttr(['skills', skillIndex, 'target'])}" data-kind="text">${options.map(target => `<option value="${escapeHtml(target)}"${target === current ? ' selected' : ''}>${escapeHtml(humanize(target))}</option>`).join('')}</select></label>`;
  }
  // Collects tooltip text and status icons anywhere below `object`, skipping paths already shown.
  function tooltipFields(object, basePath, skip) {
    const found = [];
    (function walk(value, path) {
      if (!value || typeof value !== 'object') return;
      Object.keys(value).forEach(key => {
        const next = path.concat(Array.isArray(value) ? Number(key) : key);
        if (TOOLTIP_KEYS.includes(key) && typeof value[key] === 'string') {
          if (!skip(next)) found.push(next);
        } else walk(value[key], next);
      });
    })(object, basePath);
    return found;
  }
  function tooltipInput(path, label) {
    const key = path[path.length - 1];
    if (key === 'statusIcon') {
      const url = getAt(working, path) || '';
      return `<div class="ce-tip ce-tip-icon"><span>${escapeHtml(label)}</span><span class="ce-tip-icon-row"><span class="ce-tip-thumb" data-art="${pathAttr(path)}">${url ? `<img src="${escapeHtml(imageSrc(url))}" alt="">` : ''}</span><input type="text" aria-label="${escapeHtml(label)} URL" ${field(path, 'text')}>${uploadButton(path, label)}</span></div>`;
    }
    return `<label class="ce-tip"><span>${escapeHtml(label)}</span><textarea rows="2" data-path="${pathAttr(path)}" data-kind="text">${escapeHtml(getAt(working, path))}</textarea></label>`;
  }
  function effectRows(skillIndex) {
    const effects = working.skills[skillIndex].effects || [];
    const rows = effects.map((effect, i) => {
      const base = ['skills', skillIndex, 'effects', i];
      const meta = effect.metadata || {};
      const name = effect.statusId ? statusName(effect.statusId) : '';
      const inputs = [];
      if (typeof effect.amount === 'number') inputs.push(`<label>Amount ${stepper(base.concat('amount'), `${name || humanize(effect.type)} amount`, 999)}</label>`);
      if (typeof effect.duration === 'number') inputs.push(`<label>Turns ${stepper(base.concat('duration'), `${name || humanize(effect.type)} duration`, 99)}<small class="ce-hint">99 = permanent</small></label>`);
      const tips = ['tooltipText', 'tooltipTextTemplate', 'statusIcon'].filter(key => typeof meta[key] === 'string').map(key => tooltipInput(base.concat('metadata', key), FIELD_LABELS[key]));
      if (!inputs.length && !tips.length) return '';
      return `<div class="ce-effect"><div class="ce-effect-head"><strong>${escapeHtml(humanize(effect.type))}</strong><span>${escapeHtml(scopeLabel(effect.scope))}${name ? ` · ${escapeHtml(name)}` : ''}${effect.condition ? ' · conditional' : ''}</span></div>${inputs.length ? `<div class="ce-effect-numbers">${inputs.join('')}</div>` : ''}${tips.join('')}</div>`;
    }).filter(Boolean);
    const shown = path => path[2] === 'effects' && path[4] === 'metadata' && path.length === 6;
    const nested = tooltipFields(working.skills[skillIndex], ['skills', skillIndex], shown).map(path => tooltipInput(path, labelFor(path).split(' · ').slice(1).join(' · ')));
    const total = rows.length + nested.length;
    if (!total) return `<p class="ce-muted ce-effects-empty">No adjustable effects. Use Raw data for effect logic.</p>`;
    return `<details class="inline-skill-more ce-effects"><summary>Effects &amp; tooltips (${total})</summary><div>${rows.join('')}${nested.length ? `<div class="ce-effect"><div class="ce-effect-head"><strong>Triggered effects</strong><span>counters, reactions, follow-ups</span></div>${nested.join('')}</div>` : ''}</div></details>`;
  }
  function ruleToggles(skillIndex) {
    const skill = working.skills[skillIndex];
    return `<details class="inline-skill-more"><summary>Rules</summary><div>${RULES.map(([key, label]) => `<label class="check-field"><input type="checkbox" data-path="${pathAttr(['skills', skillIndex, key])}" data-kind="flag" ${skill[key] ? 'checked' : ''}>${escapeHtml(label)}</label>`).join('')}</div></details>`;
  }
  function skillCard(skill, i) {
    const isAlternate = Boolean(skill.hiddenFromSelectionViewer || skill.baseSkillId);
    const count = working.skills.length;
    const actions = builder || SL ? `<span class="cb-actions">${i > 0 ? `<button type="button" class="cb-link" data-bact="move-skill" data-bskill="${i}" data-bdir="-1" aria-label="Move skill ${i + 1} up">Up</button>` : ''}${i < count - 1 ? `<button type="button" class="cb-link" data-bact="move-skill" data-bskill="${i}" data-bdir="1" aria-label="Move skill ${i + 1} down">Down</button>` : ''}<button type="button" class="cb-link cb-danger" data-bact="remove-skill" data-bskill="${i}" aria-label="Remove skill ${i + 1}">Remove</button></span>` : '';
    const mechanics = SL && !advancedView
      ? `${sentenceSection(skill, i)}${skillExtras(skill, i)}`
      : builder
      ? `<section class="cb-skill-effects"><h3>What it does</h3>${builder.effects(['skills', i, 'effects'])}</section>
      <details class="inline-skill-more" data-open-key="skills.${i}.rules"${skillHasRules(skill) ? ' open' : ''}><summary>Rules and requirements</summary><div>${builder.skillRules(i)}</div></details>`
      : `${effectRows(i)}${ruleToggles(i)}`;
    return `<article class="inline-skill-card${isAlternate ? ' alternate' : ''}" data-skill="${i}">
      <div class="inline-card-title"><div class="inline-skill-title"><span class="skill-order">${i + 1}</span><input maxlength="80" placeholder="Skill name" aria-label="Skill ${i + 1} name" ${field(['skills', i, 'name'], 'text')}></div>${isAlternate ? '<span class="ce-badge">Alternate</span>' : ''}${actions}</div>
      <div class="inline-skill-main">${art(['skills', i, 'skillimage'], 'Skill image')}<textarea rows="4" maxlength="4000" placeholder="Skill description" aria-label="Skill ${i + 1} description" data-path="${pathAttr(['skills', i, 'skilldescription'])}" data-kind="text">${escapeHtml(skill.skilldescription)}</textarea></div>
      <p class="ce-stale" data-stale-hint="${i}" hidden>You changed numbers on this skill. Check the description still matches.</p>
      <div class="inline-skill-footer ce-skill-footer"><label>Cooldown ${stepper(['skills', i, 'cooldown'], `Skill ${i + 1} cooldown`, 99)}</label>${targetSelect(i)}${classControls(i)}${chakraControls(i)}</div>
      ${mechanics}
    </article>`;
  }
  // ---------- sentence view ----------
  // Plain lines for everyday mechanics; anything else is a "special" card with only its numbers editable.
  function slContext(skill) { return SL.contextFor(working, skill); }
  function whoOptions(field, ctx) {
    const excluded = SL.excludedWho ? SL.excludedWho(field) : (field.exclude || []);
    return SL.WHO.filter(who => !excluded.includes(who.id))
      .map(who => ({ id: who.id, label: who.label.replace('{name}', ctx.name) }));
  }
  function slBlank(field, value, at, ctx) {
    const data = `data-sl="${pathAttr(at)}" data-sl-field="${escapeHtml(field.key)}"`;
    if (field.kind === 'number') return `<input type="number" class="sl-num" ${data} value="${escapeHtml(value ?? '')}" min="${field.min ?? 0}" max="${field.max ?? 999}" aria-label="${escapeHtml(field.label)}">`;
    if (field.kind === 'turns') {
      return `<span class="sl-turns">for <input type="number" class="sl-num" ${data} value="${escapeHtml(value ?? 1)}" min="1" max="99" aria-label="Turns"> ${Number(value) === 1 ? 'turn' : 'turns'}${Number(value) >= 99 ? ' (permanent)' : ''}</span>`;
    }
    if (field.kind === 'label') return `<strong class="sl-fixed">${escapeHtml(value || '')}</strong>`;
    if (field.kind === 'image') return `<span class="sl-image">${art(at.concat(field.path), field.label)}</span>`;
    // Several skills (by id) or skill slots (1st to 4th skill, by position) as tick boxes.
    if (field.kind === 'skills' || field.kind === 'slots') {
      const chosen = (Array.isArray(value) ? value : []).map(String);
      const choices = field.kind === 'slots'
        ? ctx.skills.filter(skill => !skill.alternate).slice(0, 4).map((skill, index) => ({ id: String(index), label: skill.name }))
        : ctx.skills.map(skill => ({ id: skill.id, label: `${skill.name}${skill.alternate ? ' (alternate)' : ''}` }));
      chosen.filter(id => !choices.some(choice => choice.id === id)).forEach(id => choices.push({ id, label: field.kind === 'slots' ? `skill ${Number(id) + 1}` : `${id} (missing)` }));
      return `<span class="sl-multi" role="group" aria-label="${escapeHtml(field.label)}">${choices.map(choice =>
        `<label class="sl-check"><input type="checkbox" ${data} value="${escapeHtml(choice.id)}"${chosen.includes(choice.id) ? ' checked' : ''}>${escapeHtml(choice.label)}</label>`).join('') || '<span class="ce-muted">No skills yet</span>'}</span>`;
    }
    let options;
    if (field.kind === 'status') {
      options = (ctx.statuses || []).map(entry => ({ id: entry.id, label: entry.label }));
      if (!options.length) options.push({ id: '', label: '(this character has no statuses yet)' });
      if (value && !options.some(option => option.id === value)) options.unshift({ id: value, label: `${humanId(value)} (not made by this character)` });
    } else if (field.kind === 'skill') {
      options = [
        ...(field.allowAll ? [{ id: '', label: `all of ${ctx.name}'s skills` }] : []),
        ...ctx.skills.map(skill => ({ id: skill.id, label: `${skill.name}${skill.alternate ? ' (alternate)' : ''}` })),
        ...(field.allowNew ? [{ id: '__new', label: 'a new alternate skill…' }] : []),
      ];
      if (value && !options.some(option => option.id === value)) options.unshift({ id: value, label: `${value} (missing)` });
    } else if (field.kind === 'stack') {
      options = ctx.stacks.map(stack => ({ id: stack.id, label: stack.label }));
      if (value && !options.some(option => option.id === value)) options.unshift({ id: value, label: `${String(value).split('|')[1] || value} (missing)` });
    } else {
      options = field.kind === 'who' ? whoOptions(field, ctx) : field.options;
    }
    return `<select class="sl-select" ${data} aria-label="${escapeHtml(field.label)}">${options.map(option => `<option value="${escapeHtml(option.id)}"${option.id === value ? ' selected' : ''}>${escapeHtml(option.label)}</option>`).join('')}</select>`;
  }
  // A part names a blank only the first time it appears: "cost [1] less [Taijutsu] chakra" uses the
  // word "chakra" after the chakra blank, so a second "chakra" is that word, not a second dropdown.
  function slBlankParts(sentence) {
    const keys = new Set(sentence.fields.map(field => field.key));
    const seen = new Set();
    return sentence.parts.map(part => {
      const blank = keys.has(part) && !seen.has(part);
      if (blank) seen.add(part);
      return blank;
    });
  }
  function slSentence(sentence, values, at, ctx) {
    const fields = Object.fromEntries(sentence.fields.map(field => [field.key, field]));
    const blanks = slBlankParts(sentence);
    // Words are spaced, but punctuation sits against the word before it ("for 1 turn, if").
    const html = sentence.parts.map((part, index) => {
      const piece = blanks[index] ? slBlank(fields[part], values[part], at, ctx) : `<span>${escapeHtml(part.replace(/\{name\}/g, ctx.name))}</span>`;
      return index > 0 && !blanks[index] && /^[,.:;)]/.test(part) ? piece : ` ${piece}`;
    }).join('').trim();
    return sentence.parts[0] === 'turns' ? html.replace('<span class="sl-turns">for', '<span class="sl-turns">For') : html;
  }
  function humanId(id) {
    const prefix = String(working.characterId || '').replace(/-/g, '_') + '_';
    const text = String(id || '');
    return humanize(text.startsWith(prefix) ? text.slice(prefix.length) : text);
  }
  // Every number inside a special effect, labelled by the status it belongs to ("Ninja Wire Trap: turns").
  const NUMBER_NAMES = { duration: 'turns', amount: 'amount', conditionalAmount: 'amount when the condition is met',
    skillCooldownOverridesBySkillId: 'cooldown', skillDamageBonuses: 'extra damage', skillHealingBonuses: 'extra healing',
    skillDurationBonuses: 'extra turns', randomCostIncreaseForSkillIds: 'extra random chakra' };
  function numberName(key, owner) {
    if (key === 'amount' && owner && owner.type) return { damage: 'damage', heal: 'healing', health_steal_damage: 'damage' }[owner.type] || (/chakra/.test(owner.type) ? 'chakra' : 'amount');
    if (/Duration$/.test(key)) return 'turns';
    if (NUMBER_NAMES[key]) return NUMBER_NAMES[key];
    const known = builderCatalog && ((builderCatalog.statusSettings || {})[key] || (builderCatalog.effectSettings || {})[key]);
    const label = known ? known.label.replace(/^…/, '') : humanize(key);
    return label.charAt(0).toLowerCase() + label.slice(1);
  }
  function slNumbers(value, path, context, out, depth) {
    if (depth > 5 || !value || typeof value !== 'object') return out;
    const here = value.statusId ? humanId(value.statusId) : value.type && builderCatalog && builderCatalog.effectTypes && builderCatalog.effectTypes[value.type] ? builderCatalog.effectTypes[value.type].label : context;
    Object.entries(value).forEach(([key, entry]) => {
      const next = path.concat(Array.isArray(value) ? Number(key) : key);
      if (typeof entry === 'number') {
        const skill = (working.skills || []).find(item => item && item.id === key);
        if (skill && path.length) {
          out.push({ path: next, label: `${skill.name}: ${numberName(path[path.length - 1], {})}`, value: entry });
          return;
        }
        const owner = key === 'counterStatusDuration' && value.counterStatusId ? humanId(value.counterStatusId) : here;
        out.push({ path: next, label: `${owner ? `${owner}: ` : ''}${numberName(key, value)}`, value: entry });
      } else if (entry && typeof entry === 'object' && !['skillReplacements', 'skillCostOverridesBySkillId', 'skillTargetOverrides'].includes(key)) {
        slNumbers(entry, next, here, out, depth + 1);
      }
    });
    return out;
  }
  function slSpecial(effect, at, title) {
    const type = builderCatalog && builderCatalog.effectTypes && builderCatalog.effectTypes[effect && effect.type];
    const name = title || `${type ? type.label : humanize(effect && effect.type)}${effect && effect.statusId ? `: ${humanId(effect.statusId)}` : ''}`;
    const tooltip = effect && effect.metadata && (effect.metadata.tooltipText || effect.metadata.tooltipTextTemplate);
    const numbers = slNumbers(effect, at, title || '', [], 0).slice(0, 16);
    return `<div class="sl-special-head"><span class="sl-tag">Special</span><strong>${escapeHtml(name)}</strong></div>
      ${tooltip ? `<p class="sl-special-text">${escapeHtml(tooltip)}</p>` : ''}
      ${numbers.length ? `<div class="sl-numbers">${numbers.map(entry => `<label>${escapeHtml(entry.label)}<input type="number" class="sl-num" data-path="${pathAttr(entry.path)}" data-kind="number" value="${escapeHtml(entry.value)}"></label>`).join('')}</div>` : ''}
      <p class="sl-note">How this works can only be changed in the Advanced view. You can tune its numbers here.</p>`;
  }
  function slLine(effect, i, j, count, ctx) {
    const at = ['skills', i, 'effects', j];
    const found = SL.readEffect(effect);
    const moves = `${j > 0 ? `<button type="button" class="cb-link" data-sl-move="${pathAttr(at)}" data-dir="-1" aria-label="Move line ${j + 1} up">Up</button>` : ''}${j < count - 1 ? `<button type="button" class="cb-link" data-sl-move="${pathAttr(at)}" data-dir="1" aria-label="Move line ${j + 1} down">Down</button>` : ''}`;
    const remove = `<button type="button" class="cb-link cb-danger" data-sl-remove="${pathAttr(at)}" aria-label="Remove line ${j + 1}">Remove</button>`;
    const delay = found && found.values.delay ? found.values.delay : 0;
    const when = found && (delay || SL.canDelay(found.sentence))
      ? `<select class="sl-select sl-delay" data-sl-delay="${pathAttr(at)}" aria-label="When line ${j + 1} happens">${SL.DELAYS.map(option => `<option value="${option.id}"${Number(option.id) === delay ? ' selected' : ''}>${escapeHtml(option.label)}</option>`).join('')}${delay > 3 ? `<option value="${delay}" selected>In ${delay} turns:</option>` : ''}</select> `
      : '';
    const card = !found && SL.readStatusCard ? SL.readStatusCard(effect) : null;
    // A plain status line can grow into a card: "+ Add to this status" puts a second part on the same status.
    const growable = found && !delay && SL.BY_ID[found.sentence].status && effect.type === 'apply_status' ? SL.cardAddable(effect) : [];
    const grow = growable.length ? `<div class="sl-tools sl-grow"><select class="sl-add" data-sl-card-add="${pathAttr(at)}" aria-label="Add to this status"><option value="">+ Add to this status</option>${growable.map(sentence => `<option value="${escapeHtml(sentence.id)}">${escapeHtml(sentence.label)}</option>`).join('')}</select></div>` : '';
    const follow = found && !delay && ['counter', 'trap'].includes(found.sentence) ? slFollowUps(effect, at, ctx) : '';
    const body = found ? `<span class="sl-sentence">${when}${slSentence(SL.BY_ID[found.sentence], found.values, at, ctx)}</span>${follow}${slIf(found, at, j, ctx)}${slLifetime(effect, at, ctx)}${delay ? '' : statusRules(effect, at)}${grow}`
      : card ? slCard(effect, card, at, ctx, { index: j })
        : `<div class="sl-special">${slSpecial(effect, at)}</div>`;
    const invisible = effect && effect.type === 'apply_status'
      ? `<label class="sl-check sl-invisible" title="Hide this effect from the other team (See invisible skills still shows it)."><input type="checkbox" data-sl-invisible="${pathAttr(at)}" ${SL.isInvisible(effect) ? 'checked' : ''}>Invisible</label>`
      : '';
    return `<li class="sl-line${found ? '' : card ? ' is-card' : ' is-special'}"><span class="sl-index">${j + 1}</span><div class="sl-body">${body}</div><span class="sl-actions">${invisible}${moves}${remove}</span></li>`;
  }
  // ---------- what happens to whoever sets off a counter or trap ----------
  // Extra lines that land on the enemy who set it off: "Freeze their cooldowns for 1 turn".
  function slFollowUps(effect, at, ctx) {
    const found = SL.readFollowUps(effect);
    const items = found.map((entry, k) => {
      const remove = `<button type="button" class="cb-link cb-danger" data-sl-follow-remove="${pathAttr(at)}" data-follow="${k}" aria-label="Remove">Remove</button>`;
      if (!entry) return `<li class="sl-card-line"><span class="sl-sentence sl-muted">A special effect (open Show details to see it).</span>${remove}</li>`;
      const sentence = SL.BY_ID[entry.sentence];
      const fields = Object.fromEntries(sentence.fields.map(field => [field.key, field]));
      const blanks = slBlankParts(sentence);
      const html = sentence.parts.map((part, index) => {
        const field = blanks[index] ? fields[part] : null;
        const piece = field && field.kind === 'who' ? '<span>them</span>'
          : field ? slBlank(field, entry.values[part], at, ctx).replace(/data-sl="/g, `data-follow="${k}" data-sl-follow="`)
            : `<span>${escapeHtml(part.replace(/\{name\}/g, ctx.name))}</span>`;
        return index > 0 && !field && /^[,.:;)]/.test(part) ? piece : ` ${piece}`;
      }).join('').trim()
        // "Freeze the cooldowns of them" reads "Freeze their cooldowns".
        .replace(/<span>([^<]*?)the ([^<]*?) of<\/span> <span>them<\/span>/, '<span>$1their $2</span>')
        .replace(/<span>skills of<\/span> <span>them<\/span>/, '<span>of their skills</span>');
      return `<li class="sl-card-line"><span class="sl-sentence">${html}</span>${remove}</li>`;
    }).join('');
    const choices = SL.SENTENCES.filter(sentence => SL.canFollowUp(sentence.id));
    const add = `<select class="sl-add" data-sl-follow-add="${pathAttr(at)}" aria-label="Add what happens to them"><option value="">+ Add what happens to them</option>${choices.map(sentence => `<option value="${escapeHtml(sentence.id)}">${escapeHtml(sentence.label)}</option>`).join('')}</select>`;
    return `<div class="sl-follow"><span class="sl-muted">Whoever sets it off also:</span>${items ? `<ol class="sl-card-lines">${items}</ol>` : ''}<div class="sl-tools">${add}</div></div>`;
  }
  function followInput(target) {
    const at = JSON.parse(target.dataset.slFollow);
    const effect = getAt(working, at);
    const k = Number(target.dataset.follow);
    const entry = effect && SL.readFollowUps(effect)[k];
    if (!entry) return;
    const field = SL.BY_ID[entry.sentence].fields.find(item => item.key === target.dataset.slField);
    if (!field) return;
    let value = target.value;
    if (field.kind === 'skills' || field.kind === 'slots') value = slMultiValue(field, entry.values[field.key], target);
    if (field.kind === 'number' || field.kind === 'turns') {
      if (value === '') return;
      value = Math.max(field.min ?? (field.kind === 'turns' ? 1 : 0), Math.min(field.max ?? 999, Math.round(Number(value) || 0)));
    }
    SL.writeFollowUp(effect, k, { [field.key]: value }, slContext(working.skills[at[1]]));
    if (target.tagName === 'SELECT' || target.type === 'checkbox') rerenderForm(); else refreshStatus();
  }
  // ---------- status cards ----------
  // A status that does several things: who has it and for how long on top, then a sentence for each
  // part a sentence knows, then each remaining setting on its own line in plain words.
  const SUB_LETTERS = 'abcdefghijklmnopqrstuvwxyz';
  function whoLabel(id, ctx) {
    const known = SL.WHO.find(entry => entry.id === id);
    return known ? known.label.replace('{name}', ctx.name) : humanize(id).toLowerCase();
  }
  // The status at `at`. A starting status is stored without its type and recipient; it is read as
  // a status on the character (its settings object is shared, so edits land on the saved one).
  function cardEffect(at) {
    const owner = getAt(working, at);
    if (!owner || typeof owner !== 'object') return null;
    return at[0] === 'startStatuses' ? { type: 'apply_status', scope: 'self', ...owner } : owner;
  }
  function cardContext(at) {
    return at[0] === 'skills' ? slContext(working.skills[at[1]] || {}) : slContext({ name: (working.passive && working.passive.name) || 'passive' });
  }
  // Who the card can be on: every recipient each of its parts accepts.
  function cardWhoChoices(card) {
    return SL.WHO.filter(who => card.parts.every(part => {
      const sentence = SL.BY_ID[part.sentence];
      if (sentence.fixedWho) return who.id === sentence.fixedWho;
      const field = sentence.fields.find(entry => entry.kind === 'who');
      return !field || !SL.excludedWho(field).includes(who.id);
    }));
  }
  // One part as its sentence, without the who and turns blanks (the card's header has those).
  function slPartSentence(sentence, values, at, p, ctx, card) {
    const fields = Object.fromEntries(sentence.fields.map(field => [field.key, field]));
    const blanks = slBlankParts(sentence);
    const pieces = [];
    let afterTurns = false;
    sentence.parts.forEach((part, index) => {
      const field = blanks[index] ? fields[part] : null;
      if (field && field.kind === 'turns') { afterTurns = true; return; }
      let text = field ? '' : part.replace(/\{name\}/g, ctx.name);
      if (!field && afterTurns && /^\s*,\s*$/.test(text)) { afterTurns = false; return; }
      afterTurns = false;
      if (!field && !pieces.length) {
        text = text.replace(/^[\s,.:;]+/, '');
        if (!text) return;
        text = text.charAt(0).toUpperCase() + text.slice(1);
      }
      const piece = field && field.kind === 'who' ? `<span>${escapeHtml(whoLabel(card.who, ctx))}</span>`
        : field ? slBlank(field, values[part], at, ctx).replace(/data-sl="/g, `data-sl-part="${p}" data-sl-card="`)
          : `<span>${escapeHtml(text)}</span>`;
      pieces.push(!field && pieces.length && /^[,.:;)]/.test(text) ? piece : ` ${piece}`);
    });
    return pieces.join('').trim();
  }
  // A plain name for a value inside a setting: a skill, a status, a stack, a setting, or as it is.
  function nameForId(value, ctx) {
    if (typeof value === 'boolean') return value ? 'yes' : 'no';
    if (typeof value !== 'string') return String(value);
    const skill = ctx.skills.find(entry => entry.id === value);
    if (skill) return skill.name;
    if (ctx.statuses.some(entry => entry.id === value)) return ctx.statusName(value);
    const stack = ctx.stacks.find(entry => entry.key === value);
    if (stack) return stack.label;
    const setting = builderCatalog && builderCatalog.statusSettings && builderCatalog.statusSettings[value];
    if (setting) return setting.label.replace(/^…/, '');
    return value;
  }
  // A setting's value in words. An object uses its fields' labels from the catalog; numbers that
  // have their own box below are left out.
  function summarizeSetting(value, ctx, known, skipNumbers) {
    const atom = entry => (Array.isArray(entry) ? entry.map(atom).join(', ') : entry && typeof entry === 'object' ? '…' : nameForId(entry, ctx));
    if (Array.isArray(value)) return value.length ? atom(value) : 'none';
    if (value && typeof value === 'object') {
      const fields = (known && known.fields) || {};
      const text = Object.entries(value).filter(([, entry]) => !(skipNumbers && typeof entry === 'number'))
        .map(([key, entry]) => `${fields[key] ? fields[key].label : nameForId(key, ctx)}: ${atom(entry)}`).join(' · ');
      return text.length > 200 ? `${text.slice(0, 200)}…` : text;
    }
    return atom(value);
  }
  // One remaining setting, labelled in plain words, with the parts an admin can safely change.
  function slSetting(base, key, value, ctx, removable) {
    const known = builderCatalog && builderCatalog.statusSettings && builderCatalog.statusSettings[key];
    const label = known ? known.label.replace(/^…/, '') : humanize(key);
    const help = known && known.description ? ` title="${escapeHtml(known.description)}"` : '';
    const path = base.concat(key);
    let control;
    if (typeof value === 'boolean') {
      control = `<label class="sl-check"${help}><input type="checkbox" data-path="${pathAttr(path)}" data-kind="flag" ${value ? 'checked' : ''}>${escapeHtml(label)}</label>`;
    } else if (typeof value === 'number') {
      control = `<label class="sl-setting-num"${help}>${escapeHtml(label)} <input type="number" class="sl-num" data-path="${pathAttr(path)}" data-kind="number" value="${escapeHtml(value)}"></label>`;
    } else if (typeof value === 'string' && known && known.kind === 'image') {
      control = `<span class="sl-setting-label"${help}>${escapeHtml(label)}</span><span class="sl-image">${art(path, label)}</span>`;
    } else if (typeof value === 'string' && known && ['text', 'longtext'].includes(known.kind)) {
      control = `<label class="sl-setting-num"${help}>${escapeHtml(label)} <input type="text" class="sl-num sl-text" data-path="${pathAttr(path)}" data-kind="text" value="${escapeHtml(value)}"></label>`;
    } else {
      const numbers = value && typeof value === 'object' ? slNumbers(value, path, '', [], 0).slice(0, 12)
        .map(entry => ({ ...entry, label: cardNumberLabel(entry, path, known, ctx) })) : [];
      const summary = summarizeSetting(value, ctx, known, numbers.length > 0);
      control = `<span class="sl-setting-label"${help}>${escapeHtml(label)}${summary ? `: <span class="sl-setting-value">${escapeHtml(summary)}</span>` : ''}</span>${numbers.length
        ? `<span class="sl-numbers sl-setting-numbers">${numbers.map(entry => `<label>${escapeHtml(entry.label || 'amount')}<input type="number" class="sl-num" data-path="${pathAttr(entry.path)}" data-kind="number" value="${escapeHtml(entry.value)}"></label>`).join('')}</span>` : ''}`;
    }
    // A stack's counter name is how other skills find the stack, so it stays.
    const remove = removable && !(known && known.kind === 'counterKey') ? `<button type="button" class="cb-link cb-danger" data-sl-setting-remove="${pathAttr(path)}" aria-label="Remove ${escapeHtml(label)}">Remove</button>` : '';
    return `<li class="sl-card-line is-setting"><span class="sl-sub" aria-hidden="true">·</span><div class="sl-setting">${control}</div>${remove}</li>`;
  }
  // The label for a number inside an object setting: the catalog's field label ("Multiplier"), or
  // the skill or stack it is for ("Sand Flow Stacks").
  function cardNumberLabel(entry, base, known, ctx) {
    const key = entry.path[entry.path.length - 1];
    if (entry.path.length === base.length + 1 && known && known.fields && known.fields[key]) return known.fields[key].label;
    return typeof key === 'string' ? nameForId(key, ctx) : entry.label;
  }
  // Numbers changed on a status but its hand-written tooltip didn't: players may read old numbers.
  function cardTooltipStale(at) {
    const before = original && getAt(original, at);
    const now = getAt(working, at);
    if (!before || !now || before.statusId !== now.statusId) return false;
    const meta = now.metadata || {};
    if (meta.tooltipTextTemplate || meta.tooltipText !== (before.metadata || {}).tooltipText) return false;
    return diff(before, now, [], []).some(change => typeof change.before === 'number' || typeof change.after === 'number');
  }
  // "gaara_sand_sphere" on Gaara of the Desert reads "Sand Sphere".
  function cardTitle(statusId, ctx) {
    const title = humanId(statusId) || 'Status';
    const lead = `${ctx.name} `;
    return title.toLowerCase().startsWith(lead.toLowerCase()) && title.length > lead.length ? title.slice(lead.length) : title;
  }
  function slCard(effect, card, at, ctx, options) {
    const always = at[0] === 'startStatuses';
    const meta = effect.metadata || {};
    const attr = `data-sl-card="${pathAttr(at)}"`;
    const choices = cardWhoChoices(card);
    const who = always ? escapeHtml(ctx.name)
      : choices.length > 1 && choices.some(entry => entry.id === card.who)
        ? `<select class="sl-select" ${attr} data-card-key="who" aria-label="Who has it">${choices.map(entry => `<option value="${entry.id}"${entry.id === card.who ? ' selected' : ''}>${escapeHtml(entry.label.replace('{name}', ctx.name))}</option>`).join('')}</select>`
        : `<strong>${escapeHtml(whoLabel(card.who, ctx))}</strong>`;
    const turns = always ? '<span class="sl-muted">(always)</span>'
      : `<span class="sl-turns">for <input type="number" class="sl-num" ${attr} data-card-key="turns" min="1" max="99" value="${escapeHtml(card.turns)}" aria-label="Turns"> ${card.turns === 1 ? 'turn' : 'turns'}${card.turns >= 99 ? ' (the rest of the match)' : ''}</span>`;
    const kind = meta.harmful ? '<span class="sl-chip is-harmful">Harmful</span>' : meta.helpful ? '<span class="sl-chip is-helpful">Helpful</span>' : '';
    const parts = card.parts.map((part, p) => `<li class="sl-card-line"><span class="sl-sub">${SUB_LETTERS[p] || '·'}</span><span class="sl-sentence">${slPartSentence(SL.BY_ID[part.sentence], part.values, at, p, ctx, card)}</span><button type="button" class="cb-link cb-danger" data-sl-card-remove="${pathAttr(at)}" data-part="${p}" aria-label="Remove part ${SUB_LETTERS[p]}">Remove</button></li>`).join('');
    const settings = card.settings.map(key => slSetting(at.concat('metadata'), key, meta[key], ctx, true)).join('') +
      card.extras.map(key => slSetting(at, key, effect[key], ctx, false)).join('');
    const condition = always ? ''
      : card.specialCondition ? '<p class="sl-note">This status only lands under a special condition. Change it in the Advanced view.</p>'
        : slIf({ condition: card.condition }, at, options.index, ctx);
    const tipKey = typeof meta.tooltipTextTemplate === 'string' ? 'tooltipTextTemplate' : 'tooltipText';
    const tip = `<label class="sl-card-tip"><span>Players see</span><textarea rows="2" maxlength="1000" data-path="${pathAttr(at.concat(['metadata', tipKey]))}" data-kind="text" placeholder="What players read when they hover over the status">${escapeHtml(meta[tipKey] || '')}</textarea>${tipKey === 'tooltipTextTemplate' ? '<small class="sl-muted">Words in {braces} are filled in with the live number during the match.</small>' : ''}</label>
      <p class="ce-stale sl-card-stale" data-card-stale="${pathAttr(at)}"${cardTooltipStale(at) ? '' : ' hidden'}>You changed numbers on this status. Check what players see still matches.</p>`;
    const addable = SL.cardAddable(effect);
    const add = addable.length ? `<select class="sl-add" data-sl-card-add="${pathAttr(at)}" aria-label="Add to this status"><option value="">+ Add to this status</option>${addable.map(sentence => `<option value="${escapeHtml(sentence.id)}">${escapeHtml(sentence.label)}</option>`).join('')}</select>` : '';
    const details = builderCatalog && builderCatalog.advancedAllowed
      ? `<details class="sl-card-details" data-open-key="card.${at.join('.')}"><summary>Show details</summary><pre>${escapeHtml(JSON.stringify(always ? getAt(working, at) : effect, null, 2))}</pre></details>` : '';
    const empty = !card.parts.length && !card.settings.length && !card.extras.length ? '<li class="sl-card-line"><span class="sl-sub">·</span><span class="sl-muted">Nothing yet. Add what this status does.</span></li>' : '';
    return `<div class="sl-card">
      <div class="sl-card-head"><span class="sl-tag">Status</span><strong>${escapeHtml(cardTitle(effect.statusId, ctx))}</strong><span class="sl-card-on">on ${who} ${turns}</span>${kind}</div>
      ${condition ? `<div class="sl-card-cond">${condition}</div>` : ''}
      <ol class="sl-card-lines">${parts}${settings}${empty}</ol>
      <div class="sl-card-foot">${tip}${always ? '' : slLifetime(effect, at, ctx)}${always ? '' : statusRules(effect, at)}<div class="sl-tools">${add}${details}</div></div>
    </div>`;
  }
  // A blank on a card changed: its header (who, turns) or one blank of one part.
  function cardInput(target) {
    const at = JSON.parse(target.dataset.slCard);
    const effect = cardEffect(at);
    const card = effect && SL.readStatusCard(effect);
    if (!card) return;
    const owner = getAt(working, at);
    const key = target.dataset.cardKey;
    if (key === 'who') { owner.scope = target.value; rerenderForm(); return; }
    if (key === 'turns') {
      if (target.value === '') return;
      owner.duration = Math.max(1, Math.min(99, Math.round(Number(target.value) || 1)));
      refreshStatus();
      return;
    }
    const p = Number(target.dataset.slPart);
    const part = card.parts[p];
    if (!part) return;
    const field = SL.BY_ID[part.sentence].fields.find(entry => entry.key === target.dataset.slField);
    if (!field) return;
    let value = target.value;
    if (field.kind === 'skills' || field.kind === 'slots') value = slMultiValue(field, part.values[field.key], target);
    if (field.kind === 'number' || field.kind === 'turns') {
      if (value === '') return;
      value = Math.max(field.min ?? 0, Math.min(field.max ?? 999, Math.round(Number(value) || 0)));
    }
    if (field.kind === 'skill' && value === '__new') value = newAlternateSkill(part.values.from);
    SL.writeCardPart(effect, p, { [field.key]: value }, cardContext(at));
    if (target.tagName === 'SELECT' || target.type === 'checkbox' || field.kind === 'skill') rerenderForm(); else refreshStatus();
  }
  // The check on a line: a sentence's, or a status card's.
  function lineCondition(effect) {
    const found = SL.readEffect(effect);
    if (found) return found.condition || null;
    const card = SL.readStatusCard ? SL.readStatusCard(effect) : null;
    return card ? card.condition : null;
  }
  // "Only if the target has at most [50] health": a health check on a line that happens now.
  function slIf(found, at, j, ctx) {
    if (found.delayed) return '';
    const chosen = found.condition ? found.condition.id : '';
    const option = SL.CONDITIONS.find(entry => entry.id === chosen);
    const health = found.condition && found.condition.health !== undefined ? found.condition.health : 50;
    const options = SL.CONDITIONS.map(entry => `<option value="${entry.id}"${entry.id === chosen ? ' selected' : ''}>${escapeHtml(entry.label.replace('{name}', ctx.name))}</option>`).join('');
    // "Only if Jirobo has [Cursed Seal: quest complete]": any status this character makes, quests included.
    const status = option && option.status
      ? ` <select class="sl-select" data-sl-if-status="${pathAttr(at)}" aria-label="Status">${(ctx.statuses || []).concat(found.condition.status && !(ctx.statuses || []).some(entry => entry.id === found.condition.status)
        ? [{ id: found.condition.status, label: `${humanId(found.condition.status)} (not made by this character)` }] : [])
        .map(entry => `<option value="${escapeHtml(entry.id)}"${entry.id === found.condition.status ? ' selected' : ''}>${escapeHtml(entry.label)}</option>`).join('') || '<option value="">(no statuses yet)</option>'}</select>`
      : '';
    // "Only if the target is an enemy" needs no number.
    const number = chosen && !(option && (option.status || option.relation))
      ? ` <input type="number" class="sl-num" data-sl-if-health="${pathAttr(at)}" value="${escapeHtml(health)}" min="0" max="999" aria-label="Health"> health`
      : '';
    return `<span class="sl-if"><select class="sl-select sl-if-pick" data-sl-if="${pathAttr(at)}" aria-label="When line ${j + 1} applies">${options}</select>${status}${number}</span>`;
  }
  // "Ends early": when a status from this line ends before its turns run out. Shown folded, with a
  // summary of what is set, so an everyday line stays short.
  function slLifetime(effect, at, ctx) {
    if (!effect || effect.type !== 'apply_status') return '';
    const meta = effect.metadata || {};
    const parent = meta.endsWithCasterStatusId || '';
    // "Ends once no one has Constricting Sand Prison from Gaara": the status Gaara placed on anyone.
    const placed = meta.endsWithPlacedStatusId || '';
    const placedList = placed && !(ctx.statuses || []).some(entry => entry.id === placed)
      ? [{ id: placed, label: `${humanId(placed)} (not made by this character)` }, ...(ctx.statuses || [])] : (ctx.statuses || []);
    const others = (ctx.statuses || []).filter(entry => entry.id !== effect.statusId);
    const list = parent && !others.some(entry => entry.id === parent) ? [{ id: parent, label: `${humanId(parent)} (not made by this character)` }, ...others] : others;
    const summary = [meta.removeOnSourceDeath ? `ends if ${ctx.name} dies` : '', parent ? `ends when ${ctx.statusName(parent)} ends` : '',
      placed ? `ends once no one has ${ctx.statusName(placed)}` : ''];
    // How it behaves: can't be removed, adds up when used again, one enemy at a time...
    const onEnemy = at[0] === 'skills' ? SL.landsOnEnemy(effect, working.skills[at[1]]) : false;
    const options = SL.statusOptions(effect, onEnemy);
    const short = { cleanse: "can't be cleansed", remove: "can't be removed", ignore: "can't be ignored", stack: 'adds up', single: 'one enemy at a time', healed: 'ends when healed', shielded: 'only while shielded',
      used: 'ends once its holder uses a skill', unbreakable: "enemies can't destroy it" };
    options.filter(option => option.on).forEach(option => summary.push(short[option.id]));
    const said = summary.filter(Boolean).join(', ');
    const switches = options.map(option => `<label class="sl-check"><input type="checkbox" data-sl-life="${pathAttr(at)}" data-life="option" data-option="${option.id}"${option.on ? ' checked' : ''}>${escapeHtml(option.label)}</label>`).join('');
    return `<details class="sl-life"><summary>Options${said ? `: ${escapeHtml(said)}` : ''}</summary>
      ${switches}
      <label class="sl-check"><input type="checkbox" data-sl-life="${pathAttr(at)}" data-life="death"${meta.removeOnSourceDeath ? ' checked' : ''}>Ends if ${escapeHtml(ctx.name)} dies</label>
      <label class="sl-extra-num">Ends when this ends on ${escapeHtml(ctx.name)}: <select class="sl-select" data-sl-life="${pathAttr(at)}" data-life="parent" aria-label="Ends with">
        <option value="">(nothing else)</option>${list.map(entry => `<option value="${escapeHtml(entry.id)}"${entry.id === parent ? ' selected' : ''}>${escapeHtml(entry.label)}</option>`).join('')}</select></label>
      <p class="sl-note">Pick a destructible defense to end this when the defense is destroyed. The other status must be on ${escapeHtml(ctx.name)}.</p>
      <label class="sl-extra-num">Ends once no one has this from ${escapeHtml(ctx.name)}: <select class="sl-select" data-sl-life="${pathAttr(at)}" data-life="placed" aria-label="Ends once no one has">
        <option value="">(nothing else)</option>${placedList.map(entry => `<option value="${escapeHtml(entry.id)}"${entry.id === placed ? ' selected' : ''}>${escapeHtml(entry.label)}</option>`).join('')}</select></label>
      <p class="sl-note">For a status ${escapeHtml(ctx.name)} puts on someone else: this ends as soon as nobody carries it any more.</p>
    </details>`;
  }
  function slAddPicker(attrs, filter, label = '+ Add a line') {
    const groups = {};
    SL.SENTENCES.filter(filter || (sentence => !sentence.triggerOnly)).forEach(sentence => { (groups[sentence.group] = groups[sentence.group] || []).push(sentence); });
    return `<select class="sl-add" ${attrs} aria-label="${escapeHtml(label.replace(/^\+ /, ''))}"><option value="">${escapeHtml(label)}</option>${Object.entries(groups).map(([group, list]) =>
      `<optgroup label="${escapeHtml(group)}">${list.map(sentence => `<option value="${escapeHtml(sentence.id)}">${escapeHtml(sentence.label)}</option>`).join('')}</optgroup>`).join('')}</select>`;
  }
  function sentenceSection(skill, i) {
    const ctx = slContext(skill);
    const effects = skill.effects || [];
    return `<section class="sl-section"><h3>What it does</h3>
      ${effects.length ? `<ol class="sl-lines">${effects.map((effect, j) => slLine(effect, i, j, effects.length, ctx)).join('')}</ol>` : '<p class="sl-empty">Nothing yet. Add a line for each thing the skill does, in order.</p>'}
      <div class="sl-tools">${slAddPicker(`data-sl-add="${i}"`)}<button type="button" class="cb-link" data-sl-describe="${i}">Write the description from these lines</button></div>
    </section>`;
  }
  // The few skill rules admins commonly need, as plain switches.
  function skillExtras(skill, i) {
    const flag = (key, label) => `<label class="sl-check"><input type="checkbox" data-path="${pathAttr(['skills', i, key])}" data-kind="flag" ${skill[key] ? 'checked' : ''}>${escapeHtml(label)}</label>`;
    const number = (key, label, hint) => `<label class="sl-extra-num">${escapeHtml(label)}<input type="number" class="sl-num" min="0" max="20" placeholder="${escapeHtml(hint)}" data-path="${pathAttr(['skills', i, key])}" data-kind="number" value="${escapeHtml(skill[key] ?? '')}"></label>`;
    const actor = skill.actorCondition || {};
    const targeting = skill.targetCondition || {};
    const statuses = characterStatuses();
    const statusSelect = (key, label, value) => `<label class="sl-extra-num">${escapeHtml(label)} <select class="sl-select" data-sl-cond="${i}" data-cond-place="actorCondition" data-cond-key="${key}">
      <option value="">(no rule)</option>${statusOptions(statuses, value)}</select></label>`;
    const statusChecks = (key, label) => {
      const chosen = Array.isArray(targeting[key]) ? targeting[key] : [];
      const list = statuses.concat(chosen.filter(id => !statuses.some(entry => entry.id === id)).map(id => ({ id, label: `${humanId(id)} (not made by ${working.name || 'this character'})` })));
      return `<fieldset class="sl-cond-list"><legend>${escapeHtml(label)}</legend>${list.length ? list.map(entry => `<label class="sl-check"><input type="checkbox" data-sl-cond="${i}" data-cond-place="targetCondition" data-cond-key="${key}" value="${escapeHtml(entry.id)}" ${chosen.includes(entry.id) ? 'checked' : ''}>${escapeHtml(entry.label)}</label>`).join('') : '<span class="ce-muted">This character has no statuses yet.</span>'}</fieldset>`;
    };
    const notAffected = `<label class="sl-check"><input type="checkbox" data-sl-cond="${i}" data-cond-place="targetCondition" data-cond-key="notAffectedByThisSkill" ${targeting.notAffectedByThisSkill ? 'checked' : ''}>Can't be used on a target already affected by it</label>`;
    // "Ignores invulnerability once Kurama has at least [2] [Calamity stacks]".
    const ctx = slContext(skill);
    const stackRule = skill.ignoreInvulnerabilityAtStacks || null;
    const stackValue = stackRule ? `${stackRule.statusId}|${stackRule.metadataKey}` : '';
    const stackChoices = ctx.stacks.filter(stack => stack.metadata || stack.id === stackValue);
    const invulnerableAtStacks = stackChoices.length || stackRule
      ? `<label class="sl-extra-num">Ignores invulnerability once ${escapeHtml(ctx.name)} has at least
          <input type="number" class="sl-num" min="1" max="99" data-sl-invul-count="${i}" value="${escapeHtml(stackRule ? stackRule.value : 2)}" aria-label="Stacks needed">
          <select class="sl-select" data-sl-invul-stack="${i}" aria-label="Stack"><option value="">(no rule)</option>${stackChoices.map(stack =>
            `<option value="${escapeHtml(stack.id)}"${stack.id === stackValue ? ' selected' : ''}>${escapeHtml(stack.label)}</option>`).join('')}</select></label>`
      : '';
    return `<details class="inline-skill-more sl-extras" data-open-key="skills.${i}.extras"><summary>Extras</summary><div class="sl-extras-body">
      ${number('maxUses', 'Uses per match', 'no limit')}${number('startingCooldown', 'Starts on cooldown for', '0')}
      ${flag('cannotBeCountered', "Can't be countered")}${flag('ignoreInvulnerability', 'Ignores invulnerability')}${flag('hiddenFromSelectionViewer', 'Alternate form (hidden on selection)')}
      ${invulnerableAtStacks}
      ${flag('invisible', 'Invisible (everything it applies is hidden from the other team)')}
      <div class="sl-extras-rules"><strong>When it can be used</strong>
        ${statusSelect('statusId', `Only while ${slContext(skill).name} has`, actor.statusId)}
        ${statusSelect('missingStatusId', `Not while ${slContext(skill).name} has`, actor.missingStatusId)}
      </div>
      <div class="sl-extras-rules"><strong>Who it can target</strong>
        ${notAffected}
        ${statusChecks('statusIdsAny', 'Only characters affected by any of')}
        ${statusChecks('missingStatusIdsAny', 'Not characters affected by any of')}
      </div>
    </div></details>`;
  }
  // Every status this character's skills, passive and starting statuses create, named for the
  // skill they come from: "Sand Shield (from Sand Shield)".
  function characterStatuses() {
    const found = [];
    const visit = (value, from) => {
      if (Array.isArray(value)) { value.forEach(entry => visit(entry, from)); return; }
      if (!value || typeof value !== 'object') return;
      if (typeof value.statusId === 'string' && value.statusId && (value.type === 'apply_status' || value.metadata) && !found.some(entry => entry.id === value.statusId)) {
        const name = humanId(value.statusId);
        found.push({ id: value.statusId, label: from && from !== name ? `${name} (from ${from})` : name });
      }
      Object.values(value).forEach(entry => visit(entry, from));
    };
    (working.skills || []).forEach(skill => visit(skill.effects, skill.name));
    if (working.passive) visit(working.passive, working.passive.name);
    visit(working.startStatuses, 'starting status');
    return found;
  }
  function statusOptions(statuses, value) {
    const list = value && !statuses.some(entry => entry.id === value) ? [{ id: value, label: `${humanId(value)} (not made by this character)` }, ...statuses] : statuses;
    return list.map(entry => `<option value="${escapeHtml(entry.id)}"${entry.id === value ? ' selected' : ''}>${escapeHtml(entry.label)}</option>`).join('');
  }
  // Writes one part of a skill's "When it can be used" or "Who it can target" rules, keeping the rest.
  function slCondition(target) {
    const skill = working.skills[Number(target.dataset.slCond)];
    if (!skill) return;
    const place = target.dataset.condPlace;
    const key = target.dataset.condKey;
    const condition = { ...(skill[place] || {}) };
    if (target.type === 'checkbox' && key === 'notAffectedByThisSkill') {
      if (target.checked) condition[key] = true; else delete condition[key];
    } else if (target.type === 'checkbox') {
      const list = new Set(Array.isArray(condition[key]) ? condition[key] : []);
      if (target.checked) list.add(target.value); else list.delete(target.value);
      if (list.size) condition[key] = Array.from(list); else delete condition[key];
    } else if (target.value) {
      condition[key] = target.value;
    } else {
      delete condition[key];
    }
    if (Object.keys(condition).length) skill[place] = condition; else delete skill[place];
    refreshStatus();
  }
  // Passive: permanent bonuses as "always active" lines; its other mechanics as special cards.
  function alwaysActiveSection() {
    const ctx = slContext({ name: working.passive ? working.passive.name : 'passive' });
    const statuses = Array.isArray(working.startStatuses) ? working.startStatuses : [];
    const lines = statuses.map((spec, index) => {
      const at = ['startStatuses', index];
      const found = SL.readEffect({ type: 'apply_status', scope: 'self', ...specWithoutAlways(spec) });
      const remove = `<button type="button" class="cb-link cb-danger" data-sl-remove="${pathAttr(at)}" aria-label="Remove">Remove</button>`;
      if (found && (found.values.who === 'self' || SL.BY_ID[found.sentence].fixedWho === 'self')) {
        const sentence = SL.BY_ID[found.sentence];
        const fields = sentence.fields.filter(field => field.key !== 'who' && field.kind !== 'turns');
        const blanks = slBlankParts(sentence);
        const parts = sentence.parts.map((part, index) => ({ part, blank: blanks[index] })).filter(entry => entry.part !== 'turns')
          .map(({ part, blank }) => (part === 'who' ? escapeHtml(ctx.name) : blank && fields.some(field => field.key === part) ? slBlank(fields.find(field => field.key === part), found.values[part], at, ctx) : escapeHtml(part.replace(/\{name\}/g, ctx.name))));
        return `<li class="sl-line"><span class="sl-index">${index + 1}</span><div class="sl-body"><span class="sl-sentence" data-sl-always="1">${parts.join(' ')} <span class="sl-muted">(always)</span></span></div><span class="sl-actions">${remove}</span></li>`;
      }
      const card = SL.readStatusCard ? SL.readStatusCard(cardEffect(at)) : null;
      if (card) return `<li class="sl-line is-card"><span class="sl-index">${index + 1}</span><div class="sl-body">${slCard(cardEffect(at), card, at, ctx, { index })}</div><span class="sl-actions">${remove}</span></li>`;
      return `<li class="sl-line is-special"><span class="sl-index">${index + 1}</span><div class="sl-body"><div class="sl-special">${slSpecial({ ...spec, type: 'apply_status' }, at, humanId(spec.statusId) || 'Starting status')}</div></div><span class="sl-actions">${remove}</span></li>`;
    }).join('');
    const passive = working.passive || {};
    const quest = passive.awakening ? SL.readQuest(passive.awakening) : null;
    const specialFeatures = Object.keys(passive).filter(key => !['name', 'icon', 'description', 'awakening', 'startingHealth'].includes(key));
    const features = specialFeatures.map(key => {
      const field = builderCatalog && builderCatalog.passiveFields && builderCatalog.passiveFields[key];
      const title = key === 'awakening' ? 'Quest' : field ? field.label : humanize(key);
      const value = passive[key];
      const body = value && typeof value === 'object' ? slSpecial(value, ['passive', key], title) : slSpecial({ [key]: value }, ['passive'], title);
      return `<li class="sl-line is-special"><span class="sl-index">·</span><div class="sl-body"><div class="sl-special">${body}</div></div></li>`;
    }).join('');
    return `${questCard(quest)}<section class="sl-section"><h3>Always active</h3>
      ${lines || features ? `<ol class="sl-lines">${lines}${features}</ol>` : `<p class="sl-empty">Nothing yet. Add what the passive always does.</p>`}
      <div class="sl-tools">${slAddPicker('data-sl-add-always="1"', canBeAlways)}</div>
    </section>${triggerSection()}`;
  }
  // A line can be always active if it is a lasting status the character can carry themself.
  function canBeAlways(sentence) {
    if (!sentence.status) return false;
    if (sentence.fixedWho) return sentence.fixedWho === 'self';
    const who = sentence.fields.find(field => field.kind === 'who');
    return Boolean(who) && !SL.excludedWho(who).includes('self');
  }
  // "When something happens": passive lines that run on an event (stored as the passive's rules).
  function triggerSection() {
    const passive = working.passive || {};
    const rules = Array.isArray(passive.rules) ? passive.rules : [];
    const ctx = slContext({ name: passive.name || 'passive' });
    const lines = triggerLines(rules, ['passive', 'rules'], ctx);
    return `<section class="sl-section"><h3>When something happens</h3>
      ${lines ? `<ol class="sl-lines">${lines}</ol>` : '<p class="sl-empty">Nothing yet. Add what the passive does when something happens: at low health, when hit, on a kill, when the match starts…</p>'}
      <div class="sl-tools">${slAddPicker('data-sl-add-trigger="1"', sentence => SL.canTrigger(sentence.id))}</div>
    </section>`;
  }
  // Who a rule's lines call "{name}": the character for a passive or a status on themself, "the
  // holder" for a status on someone else (an ally's shield, an enemy's mark).
  function ruleContext(at) {
    if (at[0] !== 'skills') return slContext({ name: (working.passive && working.passive.name) || 'passive' });
    const skill = working.skills[at[1]] || {};
    const status = getAt(working, at.slice(0, 4)) || {};
    const ctx = slContext(skill);
    return (status.scope || 'target') === 'self' ? ctx : { ...ctx, name: 'the holder' };
  }
  // "While it lasts, when something happens": a status's own trigger lines.
  function statusRules(effect, at) {
    if (!effect || effect.type !== 'apply_status' || at[0] !== 'skills') return '';
    const rules = effect.metadata && Array.isArray(effect.metadata.rules) ? effect.metadata.rules : [];
    const base = at.concat(['metadata', 'rules']);
    const lines = triggerLines(rules, base, ruleContext(base.concat([0])));
    return `<details class="sl-life sl-when"${rules.length ? ' open' : ''}><summary>While it lasts, when something happens${rules.length ? ` (${rules.length})` : ''}</summary>
      ${lines ? `<ol class="sl-lines">${lines}</ol>` : '<p class="sl-note">For example: when the holder is hit by a Physical skill, make them invulnerable for 1 turn. Or: each turn, put a trap on a random enemy.</p>'}
      <div class="sl-tools">${slAddPicker(`data-sl-add-trigger="${pathAttr(base)}"`, sentence => SL.canTrigger(sentence.id), '+ Add what happens')}</div>
    </details>`;
  }
  function triggerLines(rules, base, ctx) {
    const V = window.CharacterRulesVocab;
    return rules.map((rule, r) => {
      const at = base.concat([r]);
      const remove = `<button type="button" class="cb-link cb-danger" data-sl-remove="${pathAttr(at)}" aria-label="Remove trigger ${r + 1}">Remove</button>`;
      const found = SL.readTrigger(rule);
      if (!found) {
        const text = V ? V.describeRule(rule, { statusName: humanId, skillName: ctx.skillName, isPassive: base[0] === 'passive' }) : 'A rule.';
        return `<li class="sl-line is-special"><span class="sl-index">${r + 1}</span><div class="sl-body"><div class="sl-special"><div class="sl-special-head"><span class="sl-tag">Rule</span></div><p class="sl-special-text">${escapeHtml(text)}</p><p class="sl-note">This one has checks or several actions. Edit it in the Rules tab.</p></div></div><span class="sl-actions">${remove}</span></li>`;
      }
      const once = `<label class="sl-check sl-invisible" title="Only the first time it happens in a match."><input type="checkbox" data-sl-trigger="${pathAttr(at)}" data-trigger-key="once" ${found.once ? 'checked' : ''}>Only once</label>`;
      return `<li class="sl-line"><span class="sl-index">${r + 1}</span><div class="sl-body"><span class="sl-sentence">${slTriggerSentence(found, at, ctx)}</span></div><span class="sl-actions">${once}${remove}</span></li>`;
    }).join('');
  }
  function slTriggerSentence(found, at, ctx) {
    const attr = `data-sl-trigger="${pathAttr(at)}"`;
    const nameIn = text => text.replace(/\{name\}/g, ctx.name);
    const event = SL.TRIGGER_EVENTS.find(entry => entry.id === found.event);
    const eventSelect = `<select class="sl-select" ${attr} data-trigger-key="event" aria-label="When">${SL.TRIGGER_EVENTS.map(entry => `<option value="${entry.id}"${entry.id === found.event ? ' selected' : ''}>${escapeHtml(nameIn(entry.label))}</option>`).join('')}</select>`;
    const below = event && event.below ? ` <input type="number" class="sl-num" min="1" max="999" ${attr} data-trigger-key="below" value="${escapeHtml(found.below)}" aria-label="Health">` : '';
    const skill = event && event.skill ? ` <select class="sl-select" ${attr} data-trigger-key="skill" aria-label="Which skill"><option value="">(any skill)</option>${ctx.skills.map(entry => `<option value="${escapeHtml(entry.id)}"${entry.id === found.skill ? ' selected' : ''}>${escapeHtml(entry.name)}</option>`).join('')}</select>` : '';
    // Part of a skill name, so allies' skills count too ("Major Summoning"). Blank: any skill.
    const name = event && event.name ? ` <input type="text" class="sl-num rr-text" ${attr} data-trigger-key="nameIncludes" value="${escapeHtml(found.nameIncludes || '')}" placeholder="any skill" aria-label="Skill name includes">` : '';
    const sentence = SL.BY_ID[found.sentence];
    const fields = Object.fromEntries(sentence.fields.map(field => [field.key, field]));
    const targets = SL.triggerTargets(found.sentence, found.event);
    const blanks = slBlankParts(sentence);
    const body = sentence.parts.map((part, index) => {
      const field = blanks[index] ? fields[part] : null;
      let piece;
      if (field && field.kind === 'who') {
        piece = targets.length > 1
          ? `<select class="sl-select" ${attr} data-trigger-key="on" aria-label="${escapeHtml(field.label)}">${targets.map(target => `<option value="${target.id}"${target.id === found.on ? ' selected' : ''}>${escapeHtml(nameIn(target.label))}</option>`).join('')}</select>`
          : `<span>${escapeHtml(nameIn((targets[0] || { label: '{name}' }).label))}</span>`;
      } else if (field && field.kind === 'image') {
        piece = `<span class="sl-image">${art(at.concat(['do', 0]).concat(field.path), field.label)}</span>`;
      } else if (field) {
        piece = slBlank(field, found.values[part], at, ctx).replace(/data-sl="/g, 'data-sl-trigger="');
      } else {
        piece = `<span>${escapeHtml(nameIn(part))}</span>`;
      }
      return index > 0 && !field && /^[,.:;)]/.test(part) ? piece : ` ${piece}`;
    }).join('').trim();
    return `${found.once ? 'The first time' : 'When'} ${eventSelect}${below}${skill}${name}: ${body}`;
  }
  // One blank of a trigger line changed.
  function slTriggerInput(target) {
    const at = JSON.parse(target.dataset.slTrigger);
    const rule = getAt(working, at);
    const found = rule && SL.readTrigger(rule);
    if (!found) return;
    const key = target.dataset.triggerKey || target.dataset.slField;
    const ctx = ruleContext(at);
    let value = target.type === 'checkbox' ? target.checked : target.value;
    const field = SL.BY_ID[found.sentence].fields.find(entry => entry.key === key);
    if (field && (field.kind === 'skills' || field.kind === 'slots')) value = slMultiValue(field, found.values[key], target);
    if (key === 'below' || (field && (field.kind === 'number' || field.kind === 'turns'))) {
      if (value === '') return;
      const min = key === 'below' ? 1 : field.min ?? (field.kind === 'turns' ? 1 : 0);
      const max = key === 'below' ? 999 : field.max ?? 999;
      value = Math.max(min, Math.min(max, Math.round(Number(value) || 0)));
    }
    if (field && field.kind === 'skill' && value === '__new') value = newAlternateSkill(found.values.from);
    SL.writeTrigger(rule, { [key]: value }, ctx);
  }
  function questCard(quest) {
    const passive = working.passive || {};
    if (passive.awakening && !quest) {
      return `<section class="sl-section"><h3>Quest</h3><ol class="sl-lines"><li class="sl-line is-special"><span class="sl-index">1</span><div class="sl-body"><div class="sl-special">${slSpecial(passive.awakening, ['passive', 'awakening'], 'Quest')}</div></div></li></ol></section>`;
    }
    if (!quest) {
      return `<section class="sl-section"><h3>Quest</h3><p class="sl-empty">No quest. A quest is a goal the character completes during a match, like using 4 skills, for a permanent reward.</p><div class="sl-tools"><button type="button" class="cb-link" data-sl-quest="add">Add a quest</button></div></section>`;
    }
    const ctx = slContext({ name: passive.name });
    const at = ['passive', 'awakening'];
    const num = (key, value, label) => `<input type="number" class="sl-num" min="0" max="99" data-sl-quest-field="${key}" value="${escapeHtml(value)}" aria-label="${escapeHtml(label)}">`;
    const check = (key, on, label, body) => `<li class="sl-reward"><label class="sl-check"><input type="checkbox" data-sl-quest-toggle="${key}" ${on ? 'checked' : ''}><span>${label}</span></label>${body || ''}</li>`;
    const skillSelect = (attrs, value, label) => `<select class="sl-select" ${attrs} aria-label="${escapeHtml(label)}">${ctx.skills.map(skill => `<option value="${escapeHtml(skill.id)}"${skill.id === value ? ' selected' : ''}>${escapeHtml(skill.name)}${skill.alternate ? ' (alternate)' : ''}</option>`).join('')}</select>`;
    const goalOptions = [['skills', `${ctx.name} uses skills`], ['stuns', `${ctx.name}'s team stuns enemies`], ['events', 'progress from things that happen']];
    const goal = `<select class="sl-select" data-sl-quest-field="goal" aria-label="Quest goal">${goalOptions.map(([id, label]) => `<option value="${id}"${quest.goal === id ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select>`;
    const nameIn = text => text.replace(/\{name\}/g, ctx.name);
    // What adds progress to an event quest: one row each, "+1 each time Kimimaro's team counters an enemy skill".
    const events = quest.goal === 'events' ? `<ul class="sl-rewards">${(quest.events || []).map((entry, index) => `<li class="sl-reward">
        <span>+</span><input type="number" class="sl-num" min="1" max="99" data-sl-quest-event="${index}" data-quest-key="amount" value="${escapeHtml(entry.amount)}" aria-label="Progress">
        <span>${SL.QUEST_EVENTS.find(event => event.id === entry.id && event.each) ? 'for each time' : 'each time'}</span>
        <select class="sl-select" data-sl-quest-event="${index}" data-quest-key="id" aria-label="What counts">${SL.QUEST_EVENTS.map(event => `<option value="${event.id}"${event.id === entry.id ? ' selected' : ''}>${escapeHtml(nameIn(event.label))}</option>`).join('')}</select>
        <button type="button" class="cb-link cb-danger" data-sl-quest="remove-event" data-index="${index}">Remove</button></li>`).join('')}</ul>
      <div class="sl-tools"><select class="sl-add" data-sl-quest-add-event="1" aria-label="Add something that counts"><option value="">+ Add something that counts</option>${SL.QUEST_EVENTS.map(event => `<option value="${event.id}">${escapeHtml(nameIn(event.label))}</option>`).join('')}</select></div>
      <p class="sl-note">Only things that worked count: a counter that cancelled the skill, an invulnerability that wasn't blocked. Using a counter skill or an invulnerability skill doesn't count by itself.</p>` : '';
    // Every skill the reward swaps (Kimimaro swaps all four).
    const swaps = [...(quest.swapFrom ? [{ from: quest.swapFrom, to: quest.swapTo }] : []), ...(quest.moreSwaps || [])];
    const swapRows = swaps.map((swap, index) => `<div class="sl-swap">${skillSelect(`data-sl-quest-swap="${index}" data-quest-key="from"`, swap.from, 'Skill')} <span>becomes</span> ${skillSelect(`data-sl-quest-swap="${index}" data-quest-key="to"`, swap.to, 'Becomes')}${swaps.length > 1 ? ` <button type="button" class="cb-link cb-danger" data-sl-quest="remove-swap" data-index="${index}">Remove</button>` : ''}</div>`).join('');
    return `<section class="sl-section"><h3>Quest</h3>
      <p class="sl-sentence">After ${goal} ${quest.goal === 'events' ? `reaches ${num('skills', quest.skills, 'Progress needed')} progress` : `${num('skills', quest.skills, quest.goal === 'stuns' ? 'Stuns needed' : 'Skills to use')} ${quest.goal === 'stuns' ? 'times' : 'skills'}`}, ${escapeHtml(ctx.name)} completes the quest and:</p>
      ${quest.goal === 'stuns' ? '<p class="sl-note">Each enemy stunned by a skill of the team counts once.</p>' : ''}
      ${events}
      <ul class="sl-rewards">
        ${check('heal', quest.heal > 0, 'heals', quest.heal > 0 ? `${num('heal', quest.heal, 'Healing each turn')} <span>health each turn</span>` : '<span class="sl-muted">health each turn</span>')}
        ${check('reduction', quest.reduction > 0, 'takes', quest.reduction > 0 ? `${num('reduction', quest.reduction, 'Less damage taken')} <span>less damage</span>` : '<span class="sl-muted">less damage</span>')}
        ${check('boost', quest.boost > 0, 'deals', quest.boost > 0 ? `${num('boost', quest.boost, 'More damage dealt')} <span>more damage</span>` : '<span class="sl-muted">more damage</span>')}
        ${check('partialStuns', quest.partialStuns, 'ignores partial stuns')}
        ${check('swap', swaps.length > 0, swaps.length > 1 ? 'turns skills into others' : 'turns a skill into another', swaps.length ? `<div class="sl-swaps">${swapRows}<button type="button" class="cb-link" data-sl-quest="add-swap">+ Swap another skill</button></div>` : '')}
        ${check('portrait', typeof quest.portrait === 'string', 'changes portrait', typeof quest.portrait === 'string' ? `<span class="sl-image">${art(['passive', 'awakening', 'metadata', 'facePictureOverride'], 'Portrait after the quest')}</span>` : '')}
      </ul>
      <p class="sl-note">For anything else the quest unlocks (lifting a lock, cheaper skills), add a line under "When something happens" with "${escapeHtml(ctx.name)}'s quest is completed", or give a skill line the condition "Only if ${escapeHtml(ctx.name)} has ${escapeHtml(passive.name || 'the passive')}: quest complete".</p>
      <div class="sl-tools"><button type="button" class="cb-link cb-danger" data-sl-quest="remove">Remove quest</button></div>
    </section>`;
  }
  // The quest's swaps as one list, and back: the first is swapFrom/swapTo, the rest moreSwaps.
  function questSwapList(quest) {
    return [...(quest.swapFrom ? [{ from: quest.swapFrom, to: quest.swapTo }] : []), ...(quest.moreSwaps || [])];
  }
  function questSwapValues(list) {
    const swaps = list.filter(swap => swap && swap.from);
    return { swapFrom: swaps[0] ? swaps[0].from : '', swapTo: swaps[0] ? swaps[0].to : '', moreSwaps: swaps.slice(1) };
  }
  function questContext() { return SL.contextFor(working, { name: (working.passive && working.passive.name) || 'quest' }); }
  function questChange(change) {
    const passive = working.passive;
    if (!passive) return;
    const previous = passive.awakening ? SL.readQuest(passive.awakening) : null;
    const values = { ...(previous || { goal: 'skills', skills: 4, heal: 5, reduction: 0, boost: 0, partialStuns: false, swapFrom: '', swapTo: '', portrait: null }), ...change };
    // An event quest starts with one thing that counts.
    if (values.goal === 'events' && !(Array.isArray(values.events) && values.events.length)) values.events = [{ id: SL.QUEST_EVENTS[0].id, amount: 1 }];
    if (values.goal !== 'events') delete values.events;
    if (Array.isArray(values.moreSwaps) && !values.moreSwaps.length) delete values.moreSwaps;
    SL.writeQuest(passive, values, previous, questContext());
  }

  function specWithoutAlways(spec) {
    const copy = JSON.parse(JSON.stringify(spec || {}));
    if (copy.metadata) { delete copy.metadata.permanent; delete copy.metadata.cannotBeCleansed; }
    return copy;
  }

  function skillHasRules(skill) {
    const base = ['id', 'name', 'skillimage', 'skilldescription', 'energy', 'cooldown', 'classes', 'target', 'effects', 'damage'];
    return Object.keys(skill || {}).some(key => !base.includes(key));
  }
  function passiveSection() {
    const passive = working.passive;
    const bar = `<div class="inline-section-bar"><h2>Passive skill</h2>${passive
      ? '<button type="button" class="text-button danger" id="toggle-passive">Remove passive</button>'
      : '<button type="button" class="button secondary" id="toggle-passive">Add passive</button>'}</div>`;
    const starting = builder && (advancedView || !SL)
      ? `<section class="passive-section cb-start-section"><div class="inline-section-bar"><h2>Starting statuses</h2><span class="ce-muted">Statuses the character has from turn 1. Put a passive's lasting mechanics here.</span></div><div class="inline-passive-card">${builder.startStatuses()}</div></section>`
      : '';
    if (!passive) return `<section class="passive-section">${bar}</section>${starting}`;
    const card = `<div class="inline-card-title"><input maxlength="80" placeholder="Passive name" aria-label="Passive name" ${field(['passive', 'name'], 'text')}></div>
      <div class="inline-character-main">${art(['passive', 'icon'], 'Passive image')}<textarea rows="3" maxlength="4000" placeholder="What does this passive do?" aria-label="Passive description" data-path="${pathAttr(['passive', 'description'])}" data-kind="text">${escapeHtml(passive.description)}</textarea></div>
      <div class="inline-character-bottom"><label title="Leave blank to start the match at full health.">Starts the match with <input type="number" min="1" max="999" step="1" placeholder="full" ${field(['passive', 'startingHealth'], 'number')}> health</label></div>`;
    if (SL && !advancedView) {
      return `<section class="passive-section">${bar}<div class="inline-passive-card">${card}${alwaysActiveSection()}</div></section>`;
    }
    if (builder) {
      return `<section class="passive-section">${bar}<div class="inline-passive-card">${card}
        <details class="inline-skill-more" data-open-key="passive.features" open><summary>Passive features</summary><div>${builder.passiveFeatures()}</div></details>
        <details class="inline-skill-more" data-open-key="passive.quest"${passive.awakening ? ' open' : ''}><summary>Quest</summary><div>${builder.questEditor()}</div></details>
      </div></section>${starting}`;
    }
    const tips = tooltipFields(passive, ['passive'], () => false).map(path => tooltipInput(path, labelFor(path).split(' · ').slice(1).join(' · ')));
    return `<section class="passive-section">${bar}<div class="inline-passive-card">${card}
      ${tips.length ? `<details class="inline-skill-more ce-effects"><summary>Passive tooltips &amp; icons (${tips.length})</summary><div><div class="ce-effect">${tips.join('')}</div></div></details>` : ''}
    </div></section>`;
  }
  // Concept notes and conversion notes carried over from the Character Creator.
  function draftNotes() {
    if (!isNew || !draftMeta) return '';
    const notes = draftMeta.notes || {};
    const problems = draftMeta.problems || [];
    const skillNotes = (notes.skills || []).filter(entry => entry.notes);
    const any = problems.length || notes.general || notes.unlock || notes.passive || skillNotes.length;
    if (!any) return '';
    return `<details class="ce-notes" data-open-key="draft.notes" open><summary>From the concept${draftMeta.source && draftMeta.source.name ? `: ${escapeHtml(draftMeta.source.name)}` : ''}</summary>
      ${problems.length ? `<ul class="ce-notes-problems">${problems.map(text => `<li>${escapeHtml(text)}</li>`).join('')}</ul>` : ''}
      ${notes.general ? `<p><strong>Notes</strong>${escapeHtml(notes.general)}</p>` : ''}
      ${notes.unlock ? `<p><strong>Unlock</strong>${escapeHtml(notes.unlock)}</p>` : ''}
      ${notes.passive ? `<p><strong>Passive</strong>${escapeHtml(notes.passive)}</p>` : ''}
      ${skillNotes.map(entry => `<p><strong>${escapeHtml(entry.name || 'Skill')}</strong>${escapeHtml(entry.notes)}</p>`).join('')}
    </details>`;
  }
  function renderForm() {
    const missionOptions = [`<option value="">None (always available)</option>`].concat(missions.map(m => `<option value="${escapeHtml(m.missionId)}"${m.missionId === working.requiredMissionId ? ' selected' : ''}>${escapeHtml(m.title || m.name || m.missionId)}</option>`));
    if (working.requiredMissionId && !missions.some(m => m.missionId === working.requiredMissionId)) missionOptions.push(`<option value="${escapeHtml(working.requiredMissionId)}" selected>${escapeHtml(working.requiredMissionId)} (not found)</option>`);
    const catalogArc = window.NarutoRosterCatalog && window.NarutoRosterCatalog.getArc({ characterId: working.characterId });
    const arcField = catalogArc
      ? `<label>Arc <input readonly value="${escapeHtml(catalogArc.label)}" title="This character's arc is set in roster-catalog.js."></label>`
      : `<label>Arc <select data-path="${pathAttr(['arc'])}" data-kind="optional">${[`<option value="">None</option>`].concat(ARCS.map(arc => `<option value="${escapeHtml(arc.id)}"${arc.id === working.arc ? ' selected' : ''}>${escapeHtml(arc.label)}</option>`)).join('')}</select></label>`;
    form.innerHTML = `${statusBanner()}${draftNotes()}<section class="inline-character">
        <div class="inline-card-title"><input maxlength="80" placeholder="Character name" aria-label="Character name" ${field(['name'], 'text')}></div>
        <div class="inline-character-main">${art(['facePicture'], 'Portrait')}<textarea rows="5" maxlength="4000" placeholder="Character description" aria-label="Character description" data-path="${pathAttr(['characterdeescription'])}" data-kind="text">${escapeHtml(working.characterdeescription)}</textarea></div>
        <div class="inline-character-bottom"><label>Character id <input ${isNew ? '' : 'readonly title="Ids can\'t change on a live character."'} ${field(['characterId'], 'id')}></label><label>Mission to unlock <select data-path="${pathAttr(['requiredMissionId'])}" data-kind="mission">${missionOptions.join('')}</select></label>${arcField}<label>Tags <input placeholder="none" data-path="${pathAttr(['tags'])}" data-kind="list" value="${escapeHtml((working.tags || []).join(', '))}"></label><label title="The most health this character can have. Characters start the match at full health unless their passive sets a starting health.">Maximum health <input type="number" min="1" max="999" step="1" placeholder="100" ${field(['maxHealth'], 'number')}></label></div>
      </section>
      ${passiveSection()}
      <section class="skills-section"><div class="inline-section-bar"><h2>Skills</h2>${builder || SL ? '<button type="button" class="button secondary" data-sl-add-skill="1">Add skill</button>' : '<span class="ce-muted">Add, remove, or reorder skills in Raw data.</span>'}</div><div class="inline-skill-grid${builder ? ' cb-skill-list' : ''}">${working.skills.map(skillCard).join('')}</div></section>${builder ? builder.datalists() : ''}`;
    form.querySelectorAll('[data-art] img').forEach(img => img.addEventListener('error', () => { img.replaceWith(document.createTextNode('No image')); }, { once: true }));
    fitTextareas(form);
  }

  function rerenderForm() {
    const open = new Set([...form.querySelectorAll('details[data-open-key]')].filter(d => d.open).map(d => d.dataset.openKey));
    const closed = new Set([...form.querySelectorAll('details[data-open-key]')].filter(d => !d.open).map(d => d.dataset.openKey));
    if (builder) { builder.openKeys.forEach(key => { open.add(key); closed.delete(key); }); builder.openKeys.clear(); }
    const scroll = window.scrollY;
    renderForm();
    form.querySelectorAll('details[data-open-key]').forEach(d => {
      if (open.has(d.dataset.openKey)) d.open = true;
      else if (closed.has(d.dataset.openKey)) d.open = false;
    });
    fitTextareas(form);
    window.scrollTo(0, scroll);
    refreshStatus();
  }
  function setupBuilder() {
    if (!builderCatalog || !window.CharacterBlockBuilder) return;
    builder = window.CharacterBlockBuilder.create({
      catalog: builderCatalog,
      escapeHtml,
      imageSrc,
      getCharacter: () => working,
      getRoster: () => roster,
      getMissions: () => missions,
      onChange: () => refreshStatus(),
      onStructure: () => rerenderForm(),
    });
  }

  // ---------- live status: retired, staff only, or playable ----------
  function hiddenFromPlayers(characterId) {
    return accessPolicies?.[characterId]?.player?.visibility === 'hidden';
  }
  function inEarlyAccess(characterId) {
    return accessPolicies?.[characterId]?.player?.visibility === 'early_access';
  }
  function statusBanner() {
    if (isNew) return `<p class="ce-status is-draft"><span><strong>Draft.</strong> Not in the game yet: save as often as you like, then Publish to add it to the roster as staff only. Players can't see it until you release it.</span></p>`;
    if (inPatch) {
      const count = patchChangeCount({ characterId: original.characterId, character: original });
      const live = liveVersion(original.characterId);
      return `<p class="ce-status is-patch"><span><strong>In the balance patch.</strong> ${count} change${count === 1 ? '' : 's'} from the live version, waiting to go live with the rest of the patch. Edits here update the patch, not the game.${inPatch.stale ? ` <em>Someone saved ${escapeHtml(live ? live.name : 'this character')} live after it was added. Check History, then press Update patch to keep this version.</em>` : ''}</span><button type="button" class="button secondary" id="remove-from-patch">Take out of patch</button></p>`;
    }
    if (original?.retired) return `<p class="ce-status is-retired"><span><strong>Retired.</strong> Hidden everywhere and can't be picked. Saved teams and match history that use them are untouched.</span><button type="button" class="button secondary" id="restore-character">Bring back</button></p>`;
    if (accessPolicies && inEarlyAccess(original.characterId)) return `<p class="ce-status is-staff"><span><strong>Jonin+ early access.</strong> Jonin, Sannin and Kage supporters can play this character in quick and private battles. Everyone else can't see them yet.</span><button type="button" class="button secondary" id="release-character">Release to players</button></p>`;
    if (accessPolicies && hiddenFromPlayers(original.characterId)) return `<p class="ce-status is-staff"><span><strong>Staff only.</strong> Players can't see or pick this character yet.</span><button type="button" class="button secondary" id="release-character">Release to players</button></p>`;
    return '';
  }
  async function setPlayerVisibility(characterId, visible) {
    const data = await request('/api/admin/character-access');
    const policies = { ...(data.policies || {}) };
    const player = { ...(policies[characterId]?.player || { unlock: 'inherit' }), visibility: visible ? 'visible' : 'hidden' };
    if (player.visibility === 'visible' && (player.unlock || 'inherit') === 'inherit') delete policies[characterId];
    else policies[characterId] = { player };
    accessPolicies = (await request('/api/admin/character-access', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ policies }) })).policies || policies;
  }
  async function loadAccess() {
    try { accessPolicies = (await request('/api/admin/character-access')).policies || {}; }
    catch (_) { accessPolicies = null; }
  }

  // ---------- image upload ----------
  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('That file could not be read.'));
      reader.readAsDataURL(file);
    });
  }
  async function uploadArt(file) {
    const path = uploadPath;
    uploadPath = null;
    if (!file || !path || !working) return;
    if (file.size > 2 * 1024 * 1024) { setState('That image is over 2 MB. Pick a smaller one.', 'error'); return; }
    setState('Uploading image…');
    try {
      const data = await request('/api/admin/character-art', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dataUrl: await readFileAsDataUrl(file) }) });
      setAt(working, path, data.url);
      const input = form.querySelector(`[data-path="${CSS.escape(JSON.stringify(path))}"], [data-bpath="${CSS.escape(JSON.stringify(path))}"]`);
      if (input) input.value = data.url;
      updateArt(path);
      refreshStatus();
      setState(`Image uploaded (${data.width}×${data.height}). Save to make it live.`, 'success');
    } catch (error) {
      setState(error.message || 'The image could not be uploaded.', 'error');
    }
  }

  // ---------- history ----------
  async function renderHistory() {
    const content = $('history-content');
    if (isNew || !original) { content.innerHTML = '<p class="ce-muted">History starts when the draft is published to the roster.</p>'; return; }
    const characterId = original.characterId;
    historyFor = characterId;
    content.innerHTML = '<p class="ce-muted">Loading history…</p>';
    let entries;
    try { entries = (await request(`/api/admin/characters/${encodeURIComponent(characterId)}/history`)).entries || []; }
    catch (error) { if (historyFor === characterId) content.innerHTML = `<p class="ce-warning">${escapeHtml(error.message)}</p>`; return; }
    if (historyFor !== characterId || view !== 'history') return;
    if (!entries.length) { content.innerHTML = '<p class="ce-muted">No saved versions yet. Versions are recorded from now on, each time someone saves this character or a code update changes it.</p>'; return; }
    content.innerHTML = `<ol class="ce-history-list">${entries.map((entry, i) => {
      const changeList = entry.before && entry.after ? diff(entry.before, entry.after, [], []) : [];
      const when = new Date(entry.savedAt);
      const rows = changeList.slice(0, 40).map(change => `<tr><td>${escapeHtml(labelFor(change.path))}</td><td class="ce-before">${escapeHtml(formatValue(change.before))}</td><td class="ce-after">${escapeHtml(formatValue(change.after))}</td></tr>`).join('');
      return `<li class="ce-history-entry">
        <div class="ce-history-head"><strong>${escapeHtml(ACTION_LABELS[entry.action] || humanize(entry.action))}</strong><span>${escapeHtml(entry.savedBy || 'Unknown')} · <time datetime="${escapeHtml(entry.savedAt)}">${escapeHtml(when.toLocaleString())}</time>${changeList.length ? ` · ${changeList.length} change${changeList.length === 1 ? '' : 's'}` : ''}</span></div>
        ${rows ? `<details><summary>What changed</summary><table class="ce-change-table"><thead><tr><th>What</th><th>Before</th><th>After</th></tr></thead><tbody>${rows}</tbody></table>${changeList.length > 40 ? `<p class="ce-muted">…and ${changeList.length - 40} more.</p>` : ''}</details>` : ''}
        <div class="ce-history-actions">${entry.after ? `<button type="button" class="text-button" data-load-version="${i}" data-side="after">Load this version</button>` : ''}${entry.before ? `<button type="button" class="text-button" data-load-version="${i}" data-side="before">Load the version before this</button>` : ''}</div>
      </li>`;
    }).join('')}</ol>`;
    content.querySelectorAll('[data-load-version]').forEach(button => button.addEventListener('click', () => {
      const entry = entries[Number(button.dataset.loadVersion)];
      const version = entry && entry[button.dataset.side];
      if (!version || !confirmLeave()) return;
      // Retiring and bringing back have their own buttons, so loading a version keeps the current state.
      working = clone(version);
      working.characterId = original.characterId;
      if (original.retired) working.retired = true; else delete working.retired;
      view = 'changes';
      renderAll();
      setState('Version loaded into the editor. Review the Changes tab, then save to make it live.', 'success');
    }));
  }

  // Descriptions grow to show their full text instead of scrolling inside a small box.
  function fitTextareas(root) {
    root.querySelectorAll('textarea').forEach(area => {
      if (!area.offsetParent) return; // Inside a closed section; fitted when it opens.
      area.style.height = 'auto';
      area.style.height = `${area.scrollHeight + 2}px`;
    });
  }

  // ---------- preview ----------
  function renderPreview() {
    const pips = skill => (skill.energy || []).map(type => `<span class="concept-pip ${escapeHtml(type.toLowerCase())}" title="${escapeHtml(type)}"></span>`).join('') || 'None';
    const img = (url, label, cls) => `<div class="${cls}">${url ? `<img src="${escapeHtml(imageSrc(url))}" alt="${escapeHtml(label)}">` : escapeHtml(label)}</div>`;
    const mission = missions.find(m => m.missionId === working.requiredMissionId);
    preview.innerHTML = `<div class="concept-head">${img(working.facePicture, 'Portrait', 'concept-face')}<div class="concept-head-info"><h3>${escapeHtml(working.name)}</h3><p></p><div class="concept-head-meta"><span>${escapeHtml(working.characterId)}</span><span>${mission ? `Unlock: ${escapeHtml(mission.title || mission.missionId)}` : 'Available from the start'}</span></div></div></div>
      ${working.passive ? `<article class="concept-passive"><div class="concept-skill-head">${img(working.passive.icon, 'Passive', 'concept-skill-image')}<div><span class="alternate-label">Passive skill</span><h4>${escapeHtml(working.passive.name)}</h4><p></p></div></div></article>` : ''}
      <div class="concept-skills">${working.skills.map((skill, i) => `<article class="concept-skill${skill.hiddenFromSelectionViewer ? ' alternate' : ''}"><div class="concept-skill-head">${img(skill.skillimage, skill.name || 'Skill', 'concept-skill-image')}<div>${skill.hiddenFromSelectionViewer ? '<span class="alternate-label">Alternate skill</span>' : ''}<h4>${escapeHtml(skill.name || `Skill ${i + 1}`)}</h4><p data-desc="${i}"></p></div></div><div class="concept-skill-meta"><div><span class="lbl">Cooldown</span><span class="val">${skill.cooldown ? escapeHtml(skill.cooldown) : 'None'}</span></div><div><span class="lbl">Classes</span><span class="val">${escapeHtml((skill.classes || []).join(', ') || 'None')}</span></div><div><span class="lbl">Chakra cost</span><span class="val concept-pips">${pips(skill)}</span></div></div></article>`).join('')}</div>`;
    const names = working.skills.map(s => s.name).concat(working.passive ? [working.passive.name] : []);
    const describe = (node, text) => { if (window.renderSkillDescription) window.renderSkillDescription(node, text || '', names); else node.textContent = text || ''; };
    describe(preview.querySelector('.concept-head-info p'), working.characterdeescription);
    if (working.passive) describe(preview.querySelector('.concept-passive p'), working.passive.description);
    preview.querySelectorAll('[data-desc]').forEach(node => describe(node, working.skills[Number(node.dataset.desc)].skilldescription));
    preview.querySelectorAll('img').forEach(image => image.addEventListener('error', () => { if (image.parentElement) image.parentElement.textContent = image.alt; }, { once: true }));
  }

  function changeTable(list) {
    return `<table class="ce-change-table"><thead><tr><th>What</th><th>Before</th><th>After</th></tr></thead><tbody>${list.map(change => `<tr><td>${escapeHtml(labelFor(change.path))}</td><td class="ce-before">${escapeHtml(formatValue(change.before))}</td><td class="ce-after">${escapeHtml(formatValue(change.after))}</td></tr>`).join('')}</tbody></table>`;
  }
  function renderChanges() {
    const list = changes();
    // In the patch: what publishing will change, compared with the live version.
    const live = inPatch ? liveVersion(original.characterId) : null;
    const fromLive = live ? diff(live, working, [], []) : [];
    const subtitle = document.querySelector('[data-panel="changes"] .view-heading p');
    if (subtitle) subtitle.textContent = live ? 'Edits not yet in the patch, then everything the patch changes when it is published.' : 'Everything that will go live when you save.';
    const patchSection = live ? `<h3 class="ce-changes-sub">When the patch is published (compared with live)</h3>${fromLive.length ? changeTable(fromLive) : '<p class="ce-muted">Same as the live version.</p>'}` : '';
    if (!list.length) { changesContent.innerHTML = `${live ? '<h3 class="ce-changes-sub">Not in the patch yet</h3>' : ''}<p class="ce-muted">No unsaved changes.</p>${patchSection}`; return; }
    const stale = staleDescriptions();
    changesContent.innerHTML = `${stale.length ? `<p class="ce-warning">Numbers changed on ${stale.map(i => `<strong>${escapeHtml(working.skills[i].name)}</strong>`).join(', ')} but the description didn't. Check it still matches before saving.</p>` : ''}
      ${live ? '<h3 class="ce-changes-sub">Not in the patch yet</h3>' : ''}${changeTable(list)}${patchSection}`;
  }

  function setView(next) {
    if (view === 'raw' && next !== 'raw' && raw.dataset.dirty === 'true' && !confirm('Leave Raw data without applying your JSON edits?')) return;
    view = next;
    document.querySelectorAll('[data-view]').forEach(button => {
      const active = button.dataset.view === view;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    $('empty-state').hidden = Boolean(working);
    document.querySelector('.creator-tabs').hidden = !working; // the views only mean something once a character is open
    document.querySelectorAll('[data-panel]').forEach(panel => { panel.hidden = !working || panel.dataset.panel !== view; });
    if (!working) return;
    if (view === 'edit') fitTextareas(form);
    if (view === 'preview') renderPreview();
    if (view === 'changes') renderChanges();
    if (view === 'history') renderHistory();
    if (view === 'checks') renderChecks();
    if (view === 'rules' && rulesEditor) rulesEditor.render();
    if (view === 'bench' && testBench) testBench.render();
    if (view === 'raw') { raw.value = JSON.stringify(working, null, 2); raw.dataset.dirty = 'false'; $('raw-state').textContent = ''; }
  }

  function renderAll() {
    const technical = Boolean(builderCatalog && builderCatalog.advancedAllowed);
    $('export-character').hidden = !working || !technical;
    $('raw-tab').hidden = !technical;
    // Rules and the test bench are part of the Advanced view.
    $('rules-tab').hidden = !technical;
    $('bench-tab').hidden = !technical;
    if (!technical && ['raw', 'rules', 'bench'].includes(view)) view = 'edit';
    $('delete-character').hidden = !working || isNew || Boolean(original?.retired) || Boolean(inPatch);
    $('discard-draft').hidden = !working || !isNew;
    if (working) renderForm();
    setView(view);
    refreshStatus();
  }

  // ---------- loading & selecting ----------
  function confirmLeave() {
    return !working || !changes().length || confirm('Discard your unsaved changes?');
  }
  function collectVocabulary() {
    const classes = new Set();
    const targets = new Set();
    roster.forEach(c => (c.skills || []).forEach(s => { (s.classes || []).forEach(name => classes.add(name)); if (s.target) targets.add(s.target); }));
    knownClasses = [...classes].sort();
    knownTargets = [...targets].sort();
  }
  async function loadRoster() {
    try {
      const data = await request('/api/admin/characters');
      roster = Array.isArray(data.characters) ? data.characters : [];
      revisions = data.revisions || {};
      collectVocabulary();
      renderList();
    } catch (error) {
      list.innerHTML = `<p class="empty">${escapeHtml(error.status === 403 || error.status === 401 ? 'Sign in with an admin account to edit characters.' : error.message)}</p>`;
      setState(error.message, 'error');
    }
  }
  async function loadMissions() {
    try { missions = (await request('/api/admin/missions')).missions || []; }
    catch (_) { missions = []; }
  }
  function select(characterId) {
    const found = roster.find(c => c.characterId === characterId);
    if (!found) { setState(`No character with id ${characterId}.`, 'error'); return; }
    // A character in the balance patch opens on its patch version.
    inPatch = patchEntry(characterId);
    original = clone(inPatch ? inPatch.character : found);
    working = clone(original);
    isNew = false;
    draftMeta = null;
    const url = new URL(location.href); url.searchParams.set('character', characterId); url.searchParams.delete('draft'); history.replaceState(null, '', url);
    if (view === 'raw' || view === 'changes') view = 'edit';
    renderAll();
  }
  function showDraft(draft) {
    draftMeta = { id: draft.id, notes: draft.notes, problems: draft.problems || [], source: draft.source };
    inPatch = null;
    original = clone(draft.character);
    working = clone(draft.character);
    isNew = true;
    if (view === 'raw' || view === 'changes' || view === 'history') view = 'edit';
    const url = new URL(location.href); url.searchParams.set('draft', draft.id); url.searchParams.delete('character'); history.replaceState(null, '', url);
    renderAll();
  }
  async function openDraft(id) {
    try {
      const data = await request(`/api/admin/editor-drafts/${encodeURIComponent(id)}`);
      showDraft(data.draft);
    } catch (error) {
      setState(error.status === 404 ? 'That draft no longer exists.' : error.message, 'error');
    }
  }
  // New characters start as a saved draft, so work is never lost between sessions.
  async function startNew() {
    const taken = new Set([...roster.map(c => c.characterId), ...drafts.map(d => d.characterId)]);
    let n = 1;
    while (taken.has(n === 1 ? 'new-character' : `new-character-${n}`)) n += 1;
    const id = n === 1 ? 'new-character' : `new-character-${n}`;
    const character = clone(NEW_CHARACTER);
    character.id = id;
    character.characterId = id;
    character.skills.forEach((skill, index) => { skill.id = `${id}-skill-${index + 1}`; delete skill.damage; });
    try {
      const data = await request('/api/admin/editor-drafts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ character }) });
      await loadDrafts();
      view = 'edit';
      showDraft(data.draft);
      setState('Draft created. Build the character, then Publish when it\'s ready.', 'success');
    } catch (error) {
      setState(error.message, 'error');
    }
  }

  // ---------- editing ----------
  function readInput(target) {
    const path = JSON.parse(target.dataset.path);
    const kind = target.dataset.kind;
    let value = target.value;
    if (kind === 'flag') {
      if (target.checked) setAt(working, path, true);
      else delete getAt(working, path.slice(0, -1))[path[path.length - 1]];
      return path;
    }
    if (kind === 'number') {
      if (value === '') { delete getAt(working, path.slice(0, -1))[path[path.length - 1]]; return path; }
      value = Number(value);
      if (!Number.isFinite(value)) return null;
    }
    if (kind === 'int') {
      if (value === '') return null;
      value = Math.min(Number(target.dataset.max) || 999, Math.max(0, Math.round(Number(value) || 0)));
    }
    if (kind === 'id') {
      value = value.toLowerCase().replace(/[^a-z0-9-]/g, '-');
      // A new character's internal and skill ids follow its character id.
      const previous = working.characterId;
      working.id = value;
      (working.skills || []).forEach(skill => {
        if (typeof skill.id === 'string' && skill.id.startsWith(`${previous}-`)) skill.id = value + skill.id.slice(previous.length);
      });
    }
    if (kind === 'list') {
      value = value.split(',').map(entry => entry.trim()).filter(Boolean);
      if (!value.length && !getAt(working, path)) return path;
    }
    if (kind === 'optional' && !value) {
      delete getAt(working, path.slice(0, -1))[path[path.length - 1]];
      return path;
    }
    if (kind === 'mission' && !value) {
      // Keep however "no mission" was stored originally, so it doesn't register as a change.
      if (original && original.requiredMissionId !== undefined && !original.requiredMissionId) working.requiredMissionId = original.requiredMissionId;
      else delete working.requiredMissionId;
      return path;
    }
    setAt(working, path, value);
    return path;
  }
  function updateArt(path) {
    const box = form.querySelector(`[data-art="${CSS.escape(JSON.stringify(path))}"]`);
    if (!box) return;
    const url = getAt(working, path);
    box.textContent = url ? '' : 'No image';
    if (url) {
      const img = document.createElement('img');
      img.alt = '';
      img.src = imageSrc(url);
      img.addEventListener('error', () => { box.textContent = 'Image not found'; }, { once: true });
      box.append(img);
    }
  }
  form.addEventListener('input', event => {
    const target = event.target;
    if (target.dataset.slCard !== undefined) { cardInput(target); return; }
    if (target.dataset.slFollow !== undefined) { followInput(target); return; }
    if (target.dataset.slFollowAdd !== undefined) {
      const id = target.value;
      target.value = '';
      const at = JSON.parse(target.dataset.slFollowAdd);
      const effect = getAt(working, at);
      if (id && effect && SL.addFollowUp(effect, id, slContext(working.skills[at[1]]), slStartValues(id, at[1]) || undefined)) rerenderForm();
      return;
    }
    if (target.dataset.slCardAdd !== undefined) {
      const id = target.value;
      target.value = '';
      const at = JSON.parse(target.dataset.slCardAdd);
      const effect = cardEffect(at);
      if (id && effect && SL.addCardPart(effect, id, cardContext(at), slStartValues(id, at[0] === 'skills' ? at[1] : -1) || undefined)) rerenderForm();
      return;
    }
    if (target.dataset.slDelay || target.dataset.slInvisible || target.dataset.slCond !== undefined) return;
    if (target.dataset.slTrigger) { if (target.type === 'number') { slTriggerInput(target); refreshStatus(); } return; }
    if (target.dataset.sl) { slInput(target); return; }
    if (target.dataset.slQuestField) {
      const key = target.dataset.slQuestField;
      let value = target.value;
      if (key === 'goal') { questChange({ goal: value }); rerenderForm(); return; }
      if (!['swapFrom', 'swapTo'].includes(key)) { if (value === '') return; value = Math.max(key === 'skills' ? 1 : 0, Math.min(99, Math.round(Number(value) || 0))); }
      questChange({ [key]: value });
      refreshStatus();
      return;
    }
    if (target.dataset.slQuestToggle) {
      const key = target.dataset.slQuestToggle;
      const on = target.checked;
      const defaults = { heal: 5, reduction: 10, boost: 5 };
      if (key === 'partialStuns') questChange({ partialStuns: on });
      else if (key === 'portrait') questChange({ portrait: on ? '' : null });
      else if (key === 'swap') {
        const from = working.skills.find(skill => !skill.hiddenFromSelectionViewer) || working.skills[0] || {};
        const to = working.skills.find(skill => skill.hiddenFromSelectionViewer && skill.id !== from.id);
        questChange(on ? { swapFrom: from.id, swapTo: to ? to.id : newAlternateSkill(from.id) } : { swapFrom: '', swapTo: '', moreSwaps: [] });
      } else questChange({ [key]: on ? defaults[key] : 0 });
      rerenderForm();
      return;
    }
    if (builder && target.dataset.bpath && !target.dataset.bact) {
      builder.input(target);
      if (target.tagName === 'TEXTAREA') { target.style.height = 'auto'; target.style.height = `${target.scrollHeight + 2}px`; }
      if (target.closest('.cb-image')) updateArt(JSON.parse(target.dataset.bpath));
      return;
    }
    if (!target.dataset.path) return;
    const path = readInput(target);
    if (target.tagName === 'TEXTAREA') { target.style.height = 'auto'; target.style.height = `${target.scrollHeight + 2}px`; }
    if (path && ['skillimage', 'facePicture', 'icon', 'statusIcon', 'facePictureOverride'].includes(path[path.length - 1])) updateArt(path);
    if (path && path.join('.') === 'skills.' + path[1] + '.name') {
      const order = target.closest('[data-skill]');
      if (order) order.setAttribute('aria-label', target.value);
    }
    refreshStatus();
  });
  form.addEventListener('toggle', event => { if (event.target.open) fitTextareas(event.target); }, true);
  form.addEventListener('change', event => {
    const target = event.target;
    if (target.dataset.slDelay) {
      const at = JSON.parse(target.dataset.slDelay);
      const list = getAt(working, at.slice(0, -1));
      if (Array.isArray(list) && SL.setDelay(list, Number(at[at.length - 1]), Number(target.value), slContext(working.skills[at[1]]))) rerenderForm();
      return;
    }
    if (target.dataset.slIf) {
      const at = JSON.parse(target.dataset.slIf);
      const effect = getAt(working, at);
      const condition = lineCondition(effect);
      const statuses = slContext(working.skills[at[1]]).statuses;
      SL.setCondition(effect, target.value, condition && condition.health !== undefined ? condition.health : 50,
        (condition && condition.status) || ((statuses.find(entry => entry.quest) || statuses[0] || {}).id || ''));
      rerenderForm();
      return;
    }
    // Quest: one thing that counts changed, one was added, or a swap changed.
    if (target.dataset.slQuestEvent !== undefined || target.dataset.slQuestAddEvent || target.dataset.slQuestSwap !== undefined) {
      const quest = working.passive && working.passive.awakening ? SL.readQuest(working.passive.awakening) : null;
      if (!quest) return;
      if (target.dataset.slQuestAddEvent) {
        const id = target.value;
        target.value = '';
        if (id) questChange({ events: [...(quest.events || []), { id, amount: 1 }] });
      } else if (target.dataset.slQuestEvent !== undefined) {
        const index = Number(target.dataset.slQuestEvent);
        const key = target.dataset.questKey;
        const value = key === 'amount' ? Math.max(1, Math.min(99, Math.round(Number(target.value) || 1))) : target.value;
        questChange({ events: (quest.events || []).map((entry, i) => (i === index ? { ...entry, [key]: value } : entry)) });
      } else {
        const index = Number(target.dataset.slQuestSwap);
        const key = target.dataset.questKey;
        questChange(questSwapValues(questSwapList(quest).map((swap, i) => (i === index ? { ...swap, [key]: target.value } : swap))));
      }
      rerenderForm();
      return;
    }
    if (target.dataset.slIfStatus) {
      const effect = getAt(working, JSON.parse(target.dataset.slIfStatus));
      const condition = lineCondition(effect);
      if (condition) SL.setCondition(effect, condition.id, 0, target.value);
      rerenderForm();
      return;
    }
    if (target.dataset.slLife) {
      const effect = getAt(working, JSON.parse(target.dataset.slLife));
      if (!effect || effect.type !== 'apply_status') return;
      const metadata = effect.metadata || (effect.metadata = {});
      if (target.dataset.life === 'option') {
        SL.setStatusOption(effect, target.dataset.option, target.checked);
      } else if (target.dataset.life === 'death') {
        if (target.checked) metadata.removeOnSourceDeath = true; else delete metadata.removeOnSourceDeath;
      } else if (target.dataset.life === 'placed') {
        if (target.value) metadata.endsWithPlacedStatusId = target.value; else delete metadata.endsWithPlacedStatusId;
      } else if (target.value) metadata.endsWithCasterStatusId = target.value;
      else delete metadata.endsWithCasterStatusId;
      rerenderForm();
      return;
    }
    if (target.dataset.slIfHealth) {
      const effect = getAt(working, JSON.parse(target.dataset.slIfHealth));
      const condition = lineCondition(effect);
      if (condition && target.value !== '') SL.setCondition(effect, condition.id, target.value);
      refreshStatus();
      return;
    }
    if (target.dataset.slInvulStack !== undefined || target.dataset.slInvulCount !== undefined) {
      const index = Number(target.dataset.slInvulStack ?? target.dataset.slInvulCount);
      const skill = working.skills[index];
      if (!skill) return;
      const row = target.closest('.sl-extra-num');
      const choice = row.querySelector('[data-sl-invul-stack]').value;
      const count = Math.max(1, Math.min(99, Math.round(Number(row.querySelector('[data-sl-invul-count]').value) || 1)));
      if (!choice) delete skill.ignoreInvulnerabilityAtStacks;
      else {
        const [statusId, metadataKey] = choice.split('|');
        skill.ignoreInvulnerabilityAtStacks = { statusId, metadataKey, value: count };
      }
      refreshStatus();
      return;
    }
    if (target.dataset.slInvisible) {
      const at = JSON.parse(target.dataset.slInvisible);
      SL.setInvisible(getAt(working, at), target.checked, working.skills[at[1]]);
      refreshStatus();
      return;
    }
    if (target.dataset.slCond !== undefined) { slCondition(target); return; }
    if (target.dataset.slTrigger) {
      slTriggerInput(target);
      if (target.type === 'number') refreshStatus(); else rerenderForm();
      return;
    }
    if (target.dataset.slAddTrigger !== undefined) {
      const id = target.value;
      target.value = '';
      if (id) slAddTrigger(id, target.dataset.slAddTrigger === '1' ? undefined : JSON.parse(target.dataset.slAddTrigger));
      return;
    }
    if (target.dataset.slAdd !== undefined || target.dataset.slAddAlways !== undefined) {
      const id = target.value;
      target.value = '';
      if (id) slAdd(target, id);
      return;
    }
    if (builder && target.dataset.bact && target.tagName === 'SELECT') {
      const value = target.value;
      target.value = '';
      builder.action(target, value);
      return;
    }
    if (target.dataset.addClass !== undefined) {
      const skill = working.skills[Number(target.dataset.addClass)];
      let name = target.value;
      if (name === '__custom') name = (prompt('Class name (for example Physical or Instant*):') || '').trim();
      if (name && !skill.classes.includes(name)) skill.classes.push(name);
      if (name && !knownClasses.includes(name)) knownClasses.push(name);
      if (SL && SL.syncOngoingClass) SL.syncOngoingClass(skill);
      rerenderSkill(Number(target.dataset.addClass));
      return;
    }
    if (target.dataset.path && (target.tagName === 'SELECT' || target.type === 'checkbox')) { readInput(target); refreshStatus(); }
  });
  form.addEventListener('click', event => {
    const step = event.target.closest('[data-step]');
    if (step) {
      const path = JSON.parse(step.dataset.step);
      const input = step.parentElement.querySelector('input');
      const max = Number(input.dataset.max) || 999;
      const next = Math.min(max, Math.max(0, (Number(getAt(working, path)) || 0) + Number(step.dataset.delta)));
      setAt(working, path, next);
      input.value = String(next);
      refreshStatus();
      return;
    }
    const chakra = event.target.closest('[data-chakra]');
    if (chakra) {
      const index = Number(chakra.dataset.chakra);
      const skill = working.skills[index];
      const type = chakra.dataset.type;
      const energy = (skill.energy || []).slice();
      if (Number(chakra.dataset.delta) > 0) {
        // Keep the existing order and add new chakra next to matching types.
        const at = energy.lastIndexOf(type);
        if (at === -1) energy.push(type); else energy.splice(at + 1, 0, type);
      } else {
        const at = energy.lastIndexOf(type);
        if (at !== -1) energy.splice(at, 1);
      }
      skill.energy = energy;
      rerenderSkill(index, `[data-chakra="${index}"][data-type="${type}"][data-delta="${chakra.dataset.delta}"]`);
      return;
    }
    const removeClass = event.target.closest('[data-remove-class]');
    if (removeClass) {
      const index = Number(removeClass.dataset.removeClass);
      working.skills[index].classes.splice(Number(removeClass.dataset.classIndex), 1);
      if (SL && SL.syncOngoingClass) SL.syncOngoingClass(working.skills[index]);
      rerenderSkill(index);
      return;
    }
    const upload = event.target.closest('[data-upload]');
    if (upload) {
      uploadPath = JSON.parse(upload.dataset.upload);
      $('art-file').value = '';
      $('art-file').click();
      return;
    }
    const questButton = event.target.closest('[data-sl-quest]');
    if (questButton) {
      const act = questButton.dataset.slQuest;
      const quest = working.passive && working.passive.awakening ? SL.readQuest(working.passive.awakening) : null;
      const index = Number(questButton.dataset.index);
      if (act === 'add') questChange({});
      else if (act === 'remove-event' && quest) questChange({ events: (quest.events || []).filter((entry, i) => i !== index) });
      else if (act === 'add-swap' && quest) {
        const swaps = questSwapList(quest);
        const used = new Set(swaps.map(swap => swap.from));
        const from = working.skills.find(skill => !skill.hiddenFromSelectionViewer && !used.has(skill.id)) || working.skills[0] || {};
        const to = working.skills.find(skill => skill.hiddenFromSelectionViewer && !swaps.some(swap => swap.to === skill.id));
        questChange(questSwapValues([...swaps, { from: from.id, to: to ? to.id : newAlternateSkill(from.id) }]));
      } else if (act === 'remove-swap' && quest) questChange(questSwapValues(questSwapList(quest).filter((swap, i) => i !== index)));
      else if (act === 'remove' && confirm('Remove the quest and its rewards?')) delete working.passive.awakening;
      rerenderForm();
      return;
    }
    const followRemove = event.target.closest('[data-sl-follow-remove]');
    if (followRemove) {
      const at = JSON.parse(followRemove.dataset.slFollowRemove);
      const effect = getAt(working, at);
      const ctx = at[0] === 'skills' ? slContext(working.skills[at[1]]) : null;
      if (effect && SL.removeFollowUp(effect, Number(followRemove.dataset.follow), ctx)) rerenderForm();
      return;
    }
    const cardRemove = event.target.closest('[data-sl-card-remove]');
    if (cardRemove) {
      const effect = cardEffect(JSON.parse(cardRemove.dataset.slCardRemove));
      const removeAt = JSON.parse(cardRemove.dataset.slCardRemove);
      if (effect && SL.removeCardPart(effect, Number(cardRemove.dataset.part), cardContext(removeAt))) rerenderForm();
      return;
    }
    const settingRemove = event.target.closest('[data-sl-setting-remove]');
    if (settingRemove) {
      const path = JSON.parse(settingRemove.dataset.slSettingRemove);
      const parent = getAt(working, path.slice(0, -1));
      if (parent && typeof parent === 'object') delete parent[path[path.length - 1]];
      rerenderForm();
      return;
    }
    const slButton = event.target.closest('[data-sl-remove], [data-sl-move], [data-sl-describe], [data-sl-add-skill]');
    if (slButton) { slClick(slButton); return; }
    const builderButton = event.target.closest('button[data-bact]');
    if (builder && builderButton) { builder.action(builderButton); return; }
    if (event.target.id === 'restore-character') { restoreCharacter(); return; }
    if (event.target.id === 'remove-from-patch') { removeFromPatch(); return; }
    if (event.target.id === 'release-character') { releaseCharacter(); return; }
    if (event.target.id === 'toggle-passive') {
      if (working.passive) {
        if (!confirm(`Remove ${working.passive.name || 'this passive'}? Its mechanics go with it.`)) return;
        delete working.passive;
      } else {
        working.passive = { name: '', icon: '', description: '' };
      }
      rerenderForm();
    }
  });
  // Sentence edits: read the line's current values, change one blank, write it back in place.
  function slInput(target) {
    const at = JSON.parse(target.dataset.sl);
    const always = at[0] === 'startStatuses';
    const owner = getAt(working, at);
    if (!owner) return;
    const effect = always ? { type: 'apply_status', scope: 'self', ...specWithoutAlways(owner) } : owner;
    const found = SL.readEffect(effect);
    if (!found) return;
    const sentence = SL.BY_ID[found.sentence];
    const field = sentence.fields.find(entry => entry.key === target.dataset.slField);
    let value = target.value;
    if (field && (field.kind === 'skills' || field.kind === 'slots')) value = slMultiValue(field, found.values[field.key], target);
    if (field && (field.kind === 'number' || field.kind === 'turns')) {
      if (value === '') return;
      value = Math.max(field.min ?? (field.kind === 'turns' ? 1 : 0), Math.min(field.max ?? 999, Math.round(Number(value) || 0)));
    }
    if (field && field.kind === 'skill' && value === '__new') {
      value = newAlternateSkill(found.values.from);
      const next = { ...found.values, [target.dataset.slField]: value };
      SL.writeLine(effect, next, found.values, slContext(working.skills[at[1]]));
      rerenderForm();
      return;
    }
    const next = { ...found.values, [target.dataset.slField]: value };
    if (always) sentence.write(effect, next, found.values, slContext({}));
    else SL.writeLine(effect, next, found.values, slContext(working.skills[at[1]]));
    if (always) {
      owner.duration = 99;
      owner.metadata = { ...effect.metadata, permanent: true, cannotBeCleansed: true };
    }
    refreshStatus();
  }
  // A tick box in a "several skills" blank: the list with that skill (or slot) added or taken out.
  function slMultiValue(field, current, target) {
    const set = new Set((Array.isArray(current) ? current : []).map(String));
    if (target.checked) set.add(target.value); else set.delete(target.value);
    const list = [...set];
    return field.kind === 'slots' ? list.map(Number).filter(Number.isInteger).sort((a, b) => a - b) : list;
  }
  function newAlternateSkill(fromId) {
    const from = working.skills.find(skill => skill.id === fromId) || working.skills[0] || {};
    const name = `${from.name || 'Skill'} (Transformed)`;
    let id = `${working.characterId}-${String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`;
    while (working.skills.some(skill => skill.id === id)) id += '-2';
    working.skills.push({ id, name, skillimage: from.skillimage || '', skilldescription: '', energy: (from.energy || []).slice(),
      target: from.target || 'single-enemy', cooldown: from.cooldown || 0, classes: (from.classes || []).slice(), effects: [],
      hiddenFromSelectionViewer: true, useBaseSkillCooldown: true });
    return id;
  }
  // Starting values for a template line, filled from this character where it helps.
  function slStartValues(id, skillIndex) {
    const values = SL.defaults(id);
    const ctx = slContext(working.skills[skillIndex] || {});
    if (id === 'gainStack') {
      const existing = ctx.stacks.filter(stack => stack.metadata).map(stack => stack.label);
      const name = (prompt(existing.length
        ? `What are the stacks called? To add to a stack another skill already gives, use its name: ${existing.join(', ')}.`
        : 'What are the stacks called? For example: Clone, Pill, Sand Flow.') || '').trim();
      if (!name) return null;
      values.name = name;
    }
    if (id === 'damagePerStack' || id === 'spendStacks') {
      const stacks = ctx.stacks.filter(stack => stack.metadata);
      if (!stacks.length) { setState('Add a "Gain a stack" line first, so there is a stack to count.', 'error'); return null; }
      values.stack = stacks[0].id;
    }
    // Lines about other skills start on the first other skill ("Arhat Fist makes Earth Mausoleum Dumpling...").
    const sentence = SL.BY_ID[id];
    if (sentence && sentence.fields.some(field => field.kind === 'skills')) {
      const own = working.skills[skillIndex];
      const other = working.skills.find(skill => skill !== own && !skill.hiddenFromSelectionViewer) || own;
      values.skills = other && other.id ? [other.id] : [];
    }
    if (sentence && sentence.fields.some(field => field.kind === 'status')) {
      values.status = (ctx.statuses[0] || {}).id || '';
    }
    if (id === 'transform') {
      const own = working.skills[skillIndex];
      const from = working.skills.find(skill => skill !== own && !skill.hiddenFromSelectionViewer) || own;
      values.from = from.id;
      const alternate = working.skills.find(skill => skill.hiddenFromSelectionViewer && skill.id !== from.id);
      values.to = alternate ? alternate.id : newAlternateSkill(from.id);
    }
    return values;
  }
  function slAdd(target, id) {
    const sentence = SL.BY_ID[id];
    if (!sentence) return;
    if (target.dataset.slAddAlways !== undefined) {
      const ctx = slContext({ name: (working.passive && working.passive.name) || 'passive' });
      const effect = sentence.create({ ...(slStartValues(id, -1) || SL.defaults(id)), who: 'self', turns: 99 }, ctx);
      const spec = { statusId: effect.statusId, duration: 99, metadata: { ...effect.metadata, permanent: true, cannotBeCleansed: true } };
      delete spec.metadata.turnDurationAnchor;
      (working.startStatuses = working.startStatuses || []).push(spec);
    } else {
      const skill = working.skills[Number(target.dataset.slAdd)];
      if (!skill) return;
      const values = slStartValues(id, Number(target.dataset.slAdd));
      if (!values) return;
      (skill.effects = skill.effects || []).push(sentence.create(values, slContext(skill)));
      if (SL.syncOngoingClass) SL.syncOngoingClass(skill);
    }
    rerenderForm();
  }
  // A new "when something happens" line on the passive.
  // A new "when" line on the passive, or on a status (base: the path of its rules list).
  function slAddTrigger(id, base = ['passive', 'rules']) {
    const owner = getAt(working, base.slice(0, -1));
    if (!owner || typeof owner !== 'object') return;
    const onStatus = base[0] === 'skills';
    const values = slStartValues(id, onStatus ? base[1] : -1);
    if (!values) return;
    const helpful = ['self', 'all-allies', undefined].includes(values.who);
    const ctx = ruleContext(base.concat([0]));
    // A status's lines start on what usually matters while it lasts: being hit, or each turn.
    const event = onStatus ? (helpful ? 'damaged' : 'turnEnds') : (helpful ? 'healthBelow' : 'enemySkillOnOwner');
    const rule = SL.createTrigger(event, id, values, ctx);
    (owner.rules = Array.isArray(owner.rules) ? owner.rules : []).push(rule);
    rerenderForm();
  }
  function slClick(button) {
    if (button.dataset.slAddSkill !== undefined) {
      const list = working.skills || (working.skills = []);
      let id = `${working.characterId}-skill-${list.length + 1}`;
      while (list.some(skill => skill.id === id)) id += '-new';
      list.push({ id, name: `Skill ${list.length + 1}`, skillimage: '', skilldescription: '', energy: ['Random'], target: 'single-enemy', cooldown: 0, classes: ['Instant'], effects: [] });
      rerenderForm();
      return;
    }
    if (button.dataset.slDescribe !== undefined) {
      const skill = working.skills[Number(button.dataset.slDescribe)];
      const text = SL.describeSkill(skill, working);
      if (!text) { setState('Add some lines first. Special mechanics need describing by hand.', 'error'); return; }
      if (skill.skilldescription && skill.skilldescription.trim() && !confirm('Replace the current description with one written from the lines?')) return;
      skill.skilldescription = text;
      rerenderForm();
      return;
    }
    const at = JSON.parse(button.dataset.slRemove || button.dataset.slMove);
    const list = getAt(working, at.slice(0, -1));
    const index = Number(at[at.length - 1]);
    if (!Array.isArray(list)) return;
    if (button.dataset.slRemove) {
      list.splice(index, 1);
      if (at[0] === 'startStatuses' && !list.length) delete working.startStatuses;
      if (at[0] === 'passive' && at[1] === 'rules' && !list.length) delete working.passive.rules;
      // A status's own "when" lines: an empty list goes away with the last one.
      if (at[at.length - 2] === 'rules' && at[at.length - 3] === 'metadata' && !list.length) delete getAt(working, at.slice(0, -2)).rules;
    } else {
      const to = index + Number(button.dataset.dir);
      if (to < 0 || to >= list.length) return;
      [list[index], list[to]] = [list[to], list[index]];
    }
    rerenderForm();
  }
  // Admins on the server's advanced list can switch to the full block builder.
  function setAdvanced(on) {
    advancedView = Boolean(on && builder && builderCatalog && builderCatalog.advancedAllowed);
    try { localStorage.setItem('ce-advanced-view', advancedView ? '1' : '0'); } catch (_) {}
    const toggle = $('advanced-view');
    if (toggle) { toggle.hidden = !(builderCatalog && builderCatalog.advancedAllowed); toggle.textContent = advancedView ? 'Simple view' : 'Advanced view'; }
    if (working) rerenderForm();
  }

  // Re-renders one skill card, keeping its open sections and the focused control.
  function rerenderSkill(index, focusSelector) {
    const card = form.querySelector(`[data-skill="${index}"]`);
    if (!card) return;
    const openSections = [...card.querySelectorAll('details')].map(details => details.open);
    const wrapper = document.createElement('div');
    wrapper.innerHTML = skillCard(working.skills[index], index).trim();
    const fresh = wrapper.firstElementChild;
    fresh.querySelectorAll('details').forEach((details, i) => { details.open = Boolean(openSections[i]); });
    card.replaceWith(fresh);
    fitTextareas(fresh);
    const focus = focusSelector && fresh.querySelector(focusSelector);
    if (focus && !focus.disabled) focus.focus();
    refreshStatus();
  }

  // ---------- saving ----------
  // Statuses placed by Action and Control skills end with their user (Control ones also when the user
  // is stunned). The engine reads that from each status's ongoing class, so saving fills it in
  // wherever an Action or Control skill's status is missing it.
  // Live-number tooltips also get their saved text brought in line with the numbers.
  function syncOngoingClasses() {
    if (!working || !SL || !SL.syncOngoingClass) return 0;
    const tooltips = SL.refreshTemplatedTooltips ? SL.refreshTemplatedTooltips(working) : 0;
    return (working.skills || []).reduce((sum, skill) => sum + SL.syncOngoingClass(skill), 0) + tooltips;
  }
  async function save() {
    if (!working || busy) return;
    syncOngoingClasses();
    if (!String(working.name || '').trim()) { setState('Give the character a name before saving.', 'error'); return; }
    if (view === 'raw' && raw.dataset.dirty === 'true') { setState('Apply or discard your Raw data edits first.', 'error'); return; }
    if (isNew) { await saveDraft(); return; }
    if (inPatch) { await saveToPatch(); return; }
    const problems = currentChecks.filter(issue => issue.level === 'error').length;
    if (problems && !confirm(`The Checks tab found ${problems} problem${problems === 1 ? '' : 's'} the engine will ignore or misread. Save anyway?`)) {
      setView('checks');
      return;
    }
    busy = true;
    refreshStatus();
    setState('Saving…');
    try {
      const url = isNew ? '/api/admin/characters' : `/api/admin/characters/${encodeURIComponent(original.characterId)}`;
      const headers = { 'Content-Type': 'application/json' };
      if (!isNew && revisions[original.characterId]) headers['X-Character-Revision'] = revisions[original.characterId];
      const data = await request(url, { method: isNew ? 'POST' : 'PUT', headers, body: JSON.stringify(working) });
      const saved = data.character || working;
      if (data.revision) revisions[saved.characterId] = data.revision;
      if (data.hiddenFromPlayers && accessPolicies) accessPolicies[saved.characterId] = { player: { visibility: 'hidden', unlock: 'inherit' } };
      const count = isNew ? 0 : changes().length;
      const index = roster.findIndex(c => c.characterId === (original ? original.characterId : saved.characterId));
      if (index === -1) roster.push(clone(saved)); else roster[index] = clone(saved);
      collectVocabulary();
      original = clone(saved);
      working = clone(saved);
      const wasNew = isNew;
      isNew = false;
      busy = false;
      const pageUrl = new URL(location.href); pageUrl.searchParams.set('character', saved.characterId); history.replaceState(null, '', pageUrl);
      renderAll();
      setState(wasNew
        ? `Created ${saved.name}. ${data.hiddenFromPlayers ? 'Staff can play them now; release them to players when they’re ready.' : 'They’re in the live roster.'}`
        : `Saved ${count} change${count === 1 ? '' : 's'} to ${saved.name}. Live for new matches; matches in progress finish on the old version.`, 'success');
    } catch (error) {
      busy = false;
      refreshStatus();
      setState(error.message || 'The character could not be saved.', 'error');
    }
  }

  async function saveDraft() {
    if (!draftMeta) return false;
    syncOngoingClasses();
    busy = true;
    refreshStatus();
    setState('Saving draft…');
    try {
      const data = await request(`/api/admin/editor-drafts/${encodeURIComponent(draftMeta.id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ character: working }) });
      original = clone(data.draft.character);
      working = clone(data.draft.character);
      busy = false;
      const index = drafts.findIndex(d => d.id === draftMeta.id);
      if (index !== -1) drafts[index] = { ...drafts[index], name: data.draft.name, characterId: data.draft.characterId, facePicture: data.draft.facePicture, updatedBy: data.draft.updatedBy };
      refreshStatus();
      setState(`Draft saved. It isn't in the game until you publish it.`, 'success');
      return true;
    } catch (error) {
      busy = false;
      refreshStatus();
      setState(error.message || 'The draft could not be saved.', 'error');
      return false;
    }
  }
  // Publishing adds the draft to the live roster (staff only at first) and removes the draft.
  async function publishDraft() {
    if (!isNew || !draftMeta || busy) return;
    if (roster.some(c => c.characterId === working.characterId)) { setState(`A live character already uses the id "${working.characterId}". Change the character id first.`, 'error'); return; }
    const problems = currentChecks.filter(issue => issue.level === 'error').length;
    if (problems && !confirm(`The Checks tab found ${problems} problem${problems === 1 ? '' : 's'} the engine will ignore or misread. Publish anyway?`)) { setView('checks'); return; }
    if (!confirm(`Publish ${working.name} to the roster? They start as staff only, so admins and moderators can test them before you release them to players.`)) return;
    if (changes().length && !(await saveDraft())) return;
    busy = true;
    refreshStatus();
    setState('Publishing…');
    try {
      const data = await request('/api/admin/characters', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(working) });
      const saved = data.character || working;
      if (data.revision) revisions[saved.characterId] = data.revision;
      if (data.hiddenFromPlayers && accessPolicies) accessPolicies[saved.characterId] = { player: { visibility: 'hidden', unlock: 'inherit' } };
      roster.push(clone(saved));
      collectVocabulary();
      await request(`/api/admin/editor-drafts/${encodeURIComponent(draftMeta.id)}`, { method: 'DELETE' }).catch(() => {});
      await loadDrafts();
      busy = false;
      select(saved.characterId);
      setState(`Published ${saved.name}. Staff can play them now; release them to players when they're ready.`, 'success');
    } catch (error) {
      busy = false;
      refreshStatus();
      setState(error.message || 'The draft could not be published.', 'error');
    }
  }
  async function discardDraft() {
    if (!isNew || !draftMeta || busy) return;
    if (!confirm(`Discard the draft "${working.name}"? This can't be undone.`)) return;
    try {
      await request(`/api/admin/editor-drafts/${encodeURIComponent(draftMeta.id)}`, { method: 'DELETE' });
      original = null; working = null; isNew = false; draftMeta = null;
      const url = new URL(location.href); url.searchParams.delete('draft'); history.replaceState(null, '', url);
      await loadDrafts();
      renderAll();
      setState('Draft discarded.', 'success');
    } catch (error) {
      setState(error.message, 'error');
    }
  }

  // Characters are retired, never deleted: matches, saved teams and stats refer to roster
  // positions, so a retired character keeps its place but is hidden and can't be picked.
  async function removeCharacter() {
    if (!original || busy) return;
    if (!working || changes().length) { setState('Save or discard your changes before retiring this character.', 'error'); return; }
    if (!confirm(`Retire ${original.name}?

They disappear from character selection, the shop, missions and the Tower for everyone. Matches in progress finish normally. You can bring them back any time.`)) return;
    busy = true;
    try {
      const data = await request(`/api/admin/characters/${encodeURIComponent(original.characterId)}`, { method: 'DELETE' });
      busy = false;
      applySaved(data);
      setState(`Retired ${original.name}. Use Bring back to return them to the roster.`, 'success');
    } catch (error) {
      busy = false;
      setState(error.message, 'error');
    }
  }
  async function restoreCharacter() {
    if (!original || busy) return;
    if (changes().length) { setState('Save or discard your changes first.', 'error'); return; }
    const next = clone(original);
    delete next.retired;
    busy = true;
    try {
      const data = await request(`/api/admin/characters/${encodeURIComponent(original.characterId)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Character-Revision': revisions[original.characterId] || '' }, body: JSON.stringify(next) });
      busy = false;
      applySaved(data);
      setState(`${original.name} is back in the roster for new matches.`, 'success');
    } catch (error) {
      busy = false;
      setState(error.message, 'error');
    }
  }
  function applySaved(data) {
    const saved = data.character;
    if (!saved) return;
    if (data.revision) revisions[saved.characterId] = data.revision;
    const index = roster.findIndex(c => c.characterId === saved.characterId);
    if (index !== -1) roster[index] = clone(saved);
    original = clone(saved);
    working = clone(saved);
    renderAll();
  }
  async function releaseCharacter() {
    if (!original || busy) return;
    if (!confirm(`Release ${original.name} to players? They'll appear on character selection for everyone who has them unlocked.`)) return;
    busy = true;
    try {
      await setPlayerVisibility(original.characterId, true);
      busy = false;
      renderAll();
      setState(`${original.name} is released to players.`, 'success');
    } catch (error) {
      busy = false;
      setState(error.message, 'error');
    }
  }

  // ---------- wiring ----------
  list.addEventListener('click', event => {
    const item = event.target.closest('[data-character-id]');
    if (!item || (working && !isNew && original && item.dataset.characterId === original.characterId)) return;
    if (confirmLeave()) select(item.dataset.characterId);
  });
  $('roster-search').addEventListener('input', renderList);
  $('drafts-list').addEventListener('click', event => {
    const item = event.target.closest('[data-draft-id]');
    if (!item || (isNew && draftMeta && item.dataset.draftId === draftMeta.id)) return;
    if (confirmLeave()) openDraft(item.dataset.draftId);
  });
  $('publish-draft').addEventListener('click', publishDraft);
  $('add-to-patch').addEventListener('click', saveToPatch);
  $('patch-panel').addEventListener('click', event => {
    if (event.target.closest('#publish-patch')) { publishPatch(); return; }
    if (event.target.closest('#discard-patch')) { discardPatch(); return; }
    const item = event.target.closest('[data-patch-id]');
    if (!item || (working && !isNew && original && item.dataset.patchId === original.characterId)) return;
    if (!liveVersion(item.dataset.patchId)) { setState("That character is no longer in the roster. Discard the patch to clear it.", 'error'); return; }
    if (confirmLeave()) select(item.dataset.patchId);
  });
  $('discard-draft').addEventListener('click', discardDraft);
  $('refresh-roster').addEventListener('click', async () => {
    if (!confirmLeave()) return;
    const current = original && original.characterId;
    await loadRoster();
    if (current && roster.some(c => c.characterId === current)) select(current);
  });
  $('new-character').addEventListener('click', () => { if (confirmLeave()) startNew(); });
  saveButton.addEventListener('click', save);
  $('revert-character').addEventListener('click', () => {
    if (!original || !confirm('Discard all unsaved changes to this character?')) return;
    working = clone(original);
    renderAll();
  });
  $('delete-character').addEventListener('click', removeCharacter);
  $('art-file').addEventListener('change', event => uploadArt(event.target.files && event.target.files[0]));
  $('export-character').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(working, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${working.characterId || 'character'}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
  raw.addEventListener('input', () => { raw.dataset.dirty = 'true'; $('raw-state').textContent = 'Not applied yet'; });
  $('raw-apply').addEventListener('click', () => {
    let parsed;
    try { parsed = JSON.parse(raw.value); }
    catch (error) { $('raw-state').textContent = `That isn't valid JSON: ${error.message}`; return; }
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.skills)) { $('raw-state').textContent = 'The character needs a skills list.'; return; }
    if (!isNew && parsed.characterId !== original.characterId) { $('raw-state').textContent = "The character id can't change on a live character."; return; }
    working = parsed;
    raw.dataset.dirty = 'false';
    rerenderForm();
    $('raw-state').textContent = 'Applied. Review the Changes tab, then save.';
  });
  $('raw-reset').addEventListener('click', () => { raw.value = JSON.stringify(working, null, 2); raw.dataset.dirty = 'false'; $('raw-state').textContent = ''; });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); if (!saveButton.disabled) save(); }
  });
  window.addEventListener('beforeunload', event => { if (working && changes().length) { event.preventDefault(); event.returnValue = ''; } });

  (async () => {
    await Promise.all([loadRoster(), loadMissions(), loadAccess(), loadCatalog(), loadDrafts(), loadPatch()]);
    setupBuilder();
    if (window.CharacterRulesEditor) {
      rulesEditor = window.CharacterRulesEditor.mount({ container: $('rules-content'), getWorking: () => working,
        onChange: refreshStatus, statusName });
    }
    if (window.CharacterTestBench) {
      testBench = window.CharacterTestBench.mount({ container: $('bench-content'), getWorking: () => working,
        getRoster: () => roster, request });
    }
    let savedAdvanced = false;
    try { savedAdvanced = localStorage.getItem('ce-advanced-view') === '1'; } catch (_) {}
    setAdvanced(savedAdvanced);
    $('advanced-view').addEventListener('click', () => setAdvanced(!advancedView));
    const params = new URLSearchParams(location.search);
    if (params.get('draft')) await openDraft(params.get('draft'));
    else if (params.get('character')) select(params.get('character'));
    else renderAll();
  })();
})();
