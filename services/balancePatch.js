'use strict';

// Balance patch: one shared list of character changes that admins build up in the Character
// Editor and publish together. Publishing swaps every patched character into the roster in one
// update, so new matches see either none of the patch or all of it.
const BALANCE_PATCH_KEY = 'balance_patch';

// entries: [{ characterId, character, baseRevision }]. revisionOf(character) fingerprints a
// live character the same way the editor's save conflict check does.
// Returns { next, problems }: the patched roster, or the reasons it can't be published.
const buildPatchedRoster = (currentCharacters, entries, { revisionOf, validate }) => {
    const roster = Array.isArray(currentCharacters) ? currentCharacters : [];
    const problems = [];
    if (!Array.isArray(entries) || !entries.length) {
        return { next: null, problems: ['The balance patch is empty.'] };
    }
    const next = roster.slice();
    entries.forEach((entry) => {
        const index = next.findIndex((character) => character?.characterId === entry.characterId);
        const name = entry.character?.name || entry.characterId;
        if (index === -1) {
            problems.push(`${name} is no longer in the roster. Take them out of the patch.`);
            return;
        }
        if (entry.character?.characterId !== entry.characterId) {
            problems.push(`${name}'s character id changed in the patch. Take them out and add them again.`);
            return;
        }
        if (entry.baseRevision && revisionOf(roster[index]) !== entry.baseRevision) {
            problems.push(`${roster[index].name || name} was saved live after being added to the patch. ` +
                'Open them, check the patch version, then press Update patch to keep it.');
            return;
        }
        const errors = validate(entry.character);
        if (errors.length) {
            problems.push(`${name}: ${errors.join(' ')}`);
            return;
        }
        next[index] = entry.character;
    });
    return problems.length ? { next: null, problems } : { next, problems: [] };
};

// The stored document's entries as a list, oldest first.
const patchEntries = (doc) => Object.values(doc?.entries || {})
    .filter((entry) => entry && entry.characterId && entry.character)
    .sort((a, b) => new Date(a.addedAt || 0) - new Date(b.addedAt || 0));

module.exports = { BALANCE_PATCH_KEY, buildPatchedRoster, patchEntries };
