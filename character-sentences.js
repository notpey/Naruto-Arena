// Character Editor sentences: everyday mechanics as plain fill-in-the-blank lines.
//
// Each sentence is exactly one engine effect. A sentence can create its effect, recognise an
// existing effect as itself (so live characters open as sentences too), and update an effect's
// numbers and choices in place. Updating never renames a status or replaces a hand-written tooltip,
// because other skills' conditions may refer to them. Effects no sentence recognises are shown by
// the editor as special mechanics whose numbers can be tuned.
//
// The shapes copy what the live roster uses: helpful effects on the user count down on the user's
// turns; harmful effects on others count down on the caster's turns (turnDurationAnchor
// 'source_turn'), so "for 1 turn" means until the caster's next turn.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CharacterSentences = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const WHO = [
    { id: 'target', label: 'the target' },
    { id: 'self', label: '{name}' },
    { id: 'all-enemy', label: 'all enemies' },
    { id: 'all-other-enemy', label: 'the other enemies' },
    { id: 'all-allies', label: '{name} and allies' },
    { id: 'all-other-allies', label: "{name}'s allies (not {name})" },
  ];
  // "The other enemies" are every enemy except the one the skill targets (Temari's splash damage).
  // Lines that exclude "all enemies" exclude them too; lines that exclude "{name} and allies"
  // exclude "{name}'s allies" too.
  const excludedWho = field => {
    let list = (field && field.exclude) || [];
    if (list.includes('all-enemy')) list = list.concat('all-other-enemy');
    if (list.includes('all-allies')) list = list.concat('all-other-allies');
    return list;
  };
  const many = who => ['all-enemy', 'all-other-enemy', 'all-allies', 'all-other-allies'].includes(who);
  const WHO_IDS = WHO.map(entry => entry.id);
  const DAMAGE_KINDS = [
    { id: 'normal', label: 'normal' },
    { id: 'piercing', label: 'piercing' },
    { id: 'affliction', label: 'affliction' },
  ];
  // Physical or Chakra damage (metadata.damageType), or whatever the skill's classes say.
  const DAMAGE_TYPES = [
    { id: '', label: '(by skill class)' },
    { id: 'physical', label: 'physical' },
    { id: 'chakra', label: 'chakra' },
  ];
  const typeWord = type => (type ? `${type} ` : '');
  // Which damage a reduction works against.
  const AGAINST = [
    { id: 'all', label: 'all damage' },
    { id: 'physical', label: 'physical damage' },
    { id: 'chakra', label: 'chakra damage' },
  ];
  const REDUCTION_KEYS = {
    'all|normal': 'damageReductionFlat', 'all|unpierceable': 'unpierceableDamageReductionFlat',
    'physical|normal': 'physicalDamageReductionFlat', 'physical|unpierceable': 'unpierceablePhysicalDamageReductionFlat',
    'chakra|normal': 'chakraDamageReductionFlat', 'chakra|unpierceable': 'unpierceableChakraDamageReductionFlat',
  };
  const STARTS = [
    { id: 'now', label: 'starting this turn' },
    { id: 'next', label: 'starting the following turn' },
  ];
  // Damage reduction is ignored by piercing damage unless it is unpierceable.
  const REDUCTION_KINDS = [
    { id: 'normal', label: '(piercing ignores it)' },
    { id: 'unpierceable', label: 'that piercing cannot ignore' },
  ];
  const STUN_KINDS = [
    { id: 'all', label: 'all' },
    { id: 'physical', label: 'Physical' },
    { id: 'chakra', label: 'Chakra' },
    { id: 'strategic', label: 'Strategic' },
    { id: 'physical,chakra', label: 'Physical and Chakra' },
    { id: 'physical,strategic', label: 'Physical and Strategic' },
    { id: 'non-strategic', label: 'non-Strategic' },
  ];
  // The stun kind a list of classes is, in any order ("chakra, physical" is Physical and Chakra).
  const stunKindId = list => {
    const wanted = (Array.isArray(list) ? list : []).map(entry => String(entry).toLowerCase()).sort().join(',');
    const kind = STUN_KINDS.find(entry => entry.id.split(',').sort().join(',') === wanted);
    return kind ? kind.id : null;
  };
  const CHAKRA = [
    { id: 'random', label: 'random' },
    { id: 'taijutsu', label: 'Taijutsu' },
    { id: 'bloodline', label: 'Bloodline' },
    { id: 'ninjutsu', label: 'Ninjutsu' },
    { id: 'genjutsu', label: 'Genjutsu' },
  ];
  // Settings a status may carry and still count as a plain sentence: presentation and timing.
  // They're kept untouched when the sentence is edited.
  const KEEP = ['tooltipText', 'tooltipTextTemplate', 'helpful', 'harmful', 'statusIcon', 'sourceSkillName',
    'turnDurationAnchor', 'hideTooltipFromEnemy', 'hideTooltipFromUnitOwner', 'invisible', 'cannotBeCleansed',
    'permanent', 'removeOnSourceDeath', 'ongoingClass', 'triggerOnApply', 'turnEndTrigger', 'fromPassive', 'hideTooltip', 'passiveAwakening',
    // How long it lasts ("ends if the user dies", "ends when another status ends") and how it is protected.
    'endsWithCasterStatusId', 'endsWithOwnerStatusId', 'cannotBeRemoved', 'cannotBeIgnored', 'exactSelfDamage',
    // "Adds up when used again" and "only on one enemy at a time".
    'mergeNumericAddKeys', 'uniqueEnemyMarkFromSource', 'endsWhenHealed', 'activeOnlyWhileOwnerHasDestructibleDefense',
    // "While this lasts, when something happens": the status's own Character Rules.
    'rules',
    // More options: ends after its holder acts, ends with a status the user placed on anyone, and
    // destructible defense enemy effects can't destroy.
    'endsAfterOwnerUsesSkill', 'endsWithPlacedStatusId', 'defenseCannotBeDestroyedByEnemies'];
  // Skill classes a line can pick (Mental is the same class as Strategic).
  const CLASS_CHOICES = [
    { id: 'Physical', label: 'Physical' },
    { id: 'Chakra', label: 'Chakra' },
    { id: 'Strategic', label: 'Strategic' },
    { id: 'Affliction', label: 'Affliction' },
  ];
  // Which skills an invulnerability works against: all, one class, or all but Strategic.
  const INVULNERABLE_TO = [
    { id: '', label: '(to all skills)' },
    { id: 'Physical', label: 'to Physical skills' },
    { id: 'Chakra', label: 'to Chakra skills' },
    { id: 'Strategic', label: 'to Strategic skills' },
    { id: 'Affliction', label: 'to Affliction skills' },
    { id: 'non-strategic', label: 'to all but Strategic skills' },
  ];
  const invulnerableToLabel = id => (INVULNERABLE_TO.find(entry => entry.id === (id || '')) || INVULNERABLE_TO[0]).label;
  // Which of someone's skills cost more: all of them, harmful ones, or one class.
  const COST_MORE_WHICH = [
    { id: '', label: '(all)' },
    { id: 'harmful', label: 'harmful' },
    { id: 'Physical', label: 'Physical' },
    { id: 'Chakra', label: 'Chakra' },
    { id: 'Strategic', label: 'Strategic' },
  ];
  const costMoreLabel = id => (COST_MORE_WHICH.find(entry => entry.id === id) || { label: id }).label;
  // Chakra types every skill can cost more of (taijutsuCostIncrease...). Harmful-only and class-only
  // increases are always random chakra.
  const TYPED_COST_INCREASE = ['taijutsu', 'bloodline', 'ninjutsu', 'genjutsu'];
  const costMoreChakra = v => (!v.which && TYPED_COST_INCREASE.includes(v.chakra) ? cap(v.chakra) : 'random');
  // Which enemy skills set off "hurt enemies who use skills on them", and what the damage is.
  const RETALIATE_BY = [
    { id: '', label: 'skill' },
    { id: 'harmful', label: 'harmful skill' },
    { id: 'Physical', label: 'Physical skill' },
    { id: 'Chakra', label: 'Chakra skill' },
    { id: 'Strategic', label: 'Strategic skill' },
  ];
  const RETALIATE_HIT = [
    { id: '', label: 'damage' },
    { id: 'piercing', label: 'piercing damage' },
    { id: 'physical', label: 'physical damage' },
    { id: 'piercing-physical', label: 'piercing physical damage' },
    { id: 'chakra', label: 'chakra damage' },
    { id: 'piercing-chakra', label: 'piercing chakra damage' },
  ];
  const retaliateWhat = by => {
    const label = (RETALIATE_BY.find(entry => entry.id === (by || '')) || RETALIATE_BY[0]).label;
    return `${/^[AEIOU]/.test(label) ? 'an' : 'a'} ${label}`;
  };
  const retaliateHit = hit => (RETALIATE_HIT.find(entry => entry.id === (hit || '')) || RETALIATE_HIT[0]).label;
  const MORE_LESS = [
    { id: 'more', label: 'more' },
    { id: 'less', label: 'less' },
  ];
  const SENTENCE_WHAT = {
    both: 'unable to reduce damage or become invulnerable',
    reduce: 'unable to reduce damage',
    invulnerable: 'unable to become invulnerable',
  };
  // Which protection "Chosen skills get past protection" ignores, and its setting.
  const PIERCE_KEYS = {
    invulnerability: 'ignoreInvulnerabilityForSkillIds',
    reduction: 'ignoreDamageReductionForSkillIds',
    defense: 'ignoreDestructibleDefenseForSkillIds',
    counters: 'uncounterableSkillIds',
    reflects: 'unreflectableSkillIds',
  };
  // "Leaf Whirlwind ignores invulnerability", "Drilling Air Bullet can't be countered or reflected".
  const pierceText = (v, ctx) => {
    const one = (v.skills || []).length === 1;
    const what = { reduction: 'damage reduction', defense: 'destructible defense' }[v.what] || 'invulnerability';
    if (v.what === 'counters') return `${skillList(v.skills, ctx)} can't be countered`;
    if (v.what === 'reflects') return `${skillList(v.skills, ctx)} can't be reflected`;
    if (v.what === 'counters-reflects') return `${skillList(v.skills, ctx)} can't be countered or reflected`;
    return `${skillList(v.skills, ctx)} ignore${one ? 's' : ''} ${what}`;
  };
  const skillList = (ids, ctx) => {
    const names = (Array.isArray(ids) ? ids : []).map(id => ctx.skillName(id));
    if (!names.length) return 'no skills yet';
    return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  };
  const slotList = (slots, ctx) => skillList((Array.isArray(slots) ? slots : []).map(slot => {
    const skill = (ctx.skills || []).filter(entry => !entry.alternate)[slot];
    return skill ? skill.id : `skill ${slot + 1}`;
  }), ctx);
  const sameMapValue = map => {
    const values = Object.values(map || {});
    return values.length && values.every(value => value === values[0]) ? values[0] : null;
  };

  const plural = (n, word) => `${n} ${word}${Number(n) === 1 ? '' : 's'}`;
  const slug = value => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const whoText = (who, ctx, form) => {
    const name = (ctx && ctx.name) || 'the user';
    if (who === 'self') return form === 'object' ? name : name;
    if (who === 'target') return form === 'subject' ? 'The target' : 'the target';
    if (who === 'all-enemy') return form === 'subject' ? 'All enemies' : 'all enemies';
    if (who === 'all-other-enemy') return form === 'subject' ? 'The other enemies' : 'the other enemies';
    if (who === 'all-allies') return form === 'subject' ? `${name} and allies` : `${name} and allies`;
    if (who === 'all-other-allies') return `${name}'s allies`;
    return 'the target';
  };
  const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
  const turnsText = turns => (Number(turns) >= 99 ? 'for the rest of the match' : `for ${plural(turns, 'turn')}`);

  // A status-based sentence: core setting keys, how values map to and from them, and its wording.
  function statusSentence(def) {
    return {
      ...def,
      status: true,
      create(values, ctx) {
        const harmful = def.harmful(values);
        const metadata = { [harmful ? 'harmful' : 'helpful']: true };
        if (harmful && values.who !== 'self') metadata.turnDurationAnchor = 'source_turn';
        Object.assign(metadata, def.toSettings(values));
        if (def.extraSettings) Object.assign(metadata, def.extraSettings(values));
        metadata.tooltipText = def.tooltip(values, ctx);
        return {
          type: 'apply_status',
          statusId: ctx.newStatusId(def.id),
          duration: Math.max(1, Number(values.turns) || 1),
          scope: def.fixedWho || values.who,
          metadata,
        };
      },
      read(effect) {
        if (!effect || effect.type !== 'apply_status' || effect.condition || !WHO_IDS.includes(effect.scope || 'target')) return null;
        const keys = Object.keys(effect).filter(key => !['type', 'statusId', 'duration', 'scope', 'metadata', 'fresh'].includes(key));
        if (keys.length) return null;
        const metadata = effect.metadata || {};
        const core = Object.keys(metadata).filter(key => !KEEP.includes(key));
        if (!core.length || core.some(key => !def.keys.includes(key))) return null;
        if (def.fixedWho && (effect.scope || 'target') !== def.fixedWho) return null;
        const values = def.fromSettings(metadata);
        if (!values) return null;
        // A line with a fixed recipient has no "who" blank.
        return { ...(def.fixedWho ? {} : { who: effect.scope || 'target' }), turns: Number(effect.duration) || 1, ...values };
      },
      write(effect, values, previous, ctx) {
        effect.scope = def.fixedWho || values.who;
        effect.duration = Math.max(1, Number(values.turns) || 1);
        const metadata = effect.metadata || (effect.metadata = {});
        const next = def.toSettings(values);
        // Only rewrite the core settings when they actually change, so untouched effects stay as saved.
        if (JSON.stringify(def.toSettings(previous || {})) !== JSON.stringify(next)) {
          def.keys.forEach(key => { delete metadata[key]; });
          Object.assign(metadata, next);
          // A tooltip with live numbers keeps its saved text in step with the new numbers.
          if (metadata.tooltipTextTemplate) metadata.tooltipText = renderTemplate(metadata.tooltipTextTemplate, metadata);
        }
        if (!metadata.tooltipTextTemplate && (!metadata.tooltipText || metadata.tooltipText === def.tooltip(previous, ctx))) {
          metadata.tooltipText = def.tooltip(values, ctx);
        }
      },
    };
  }
  // "{afflictionDefensePoints}" -> the setting's value, the way the battle shows a live-number tooltip.
  // Unknown names are left as they are (a counter that only exists in battle).
  function renderTemplate(template, metadata) {
    return String(template).replace(/\{(\w+)\}/g, (whole, key) => (metadata && metadata[key] !== undefined && typeof metadata[key] !== 'object' ? String(metadata[key]) : whole));
  }
  // Brings every saved live-number tooltip text in line with its numbers (run before saving).
  function refreshTemplatedTooltips(character) {
    let changed = 0;
    const visit = value => {
      if (Array.isArray(value)) { value.forEach(visit); return; }
      if (!value || typeof value !== 'object') return;
      if (value.metadata && typeof value.metadata.tooltipTextTemplate === 'string' && value.metadata.tooltipTextTemplate &&
        typeof value.metadata.tooltipText === 'string' && !/\{\w+\}/.test(renderTemplate(value.metadata.tooltipTextTemplate, value.metadata))) {
        const next = renderTemplate(value.metadata.tooltipTextTemplate, value.metadata);
        if (next !== value.metadata.tooltipText) { value.metadata.tooltipText = next; changed += 1; }
      }
      Object.values(value).forEach(visit);
    };
    visit(character && character.skills);
    visit(character && character.startStatuses);
    return changed;
  }

  const SENTENCES = [
    // ------------------------------------------------------------- damage and healing
    {
      // Damage the user deals to themself, on top of whatever the skill does to its target. The
      // skill's target does not change who this lands on. "Exactly" means the user's own damage
      // bonuses don't raise it and their damage reduction and destructible defense don't stop it.
      id: 'selfDamage', group: 'Damage', label: 'Take damage yourself',
      fields: [
        { key: 'amount', label: 'Damage', kind: 'number', min: 0, max: 999, default: 10 },
        { key: 'kind', label: 'Kind', kind: 'choice', options: DAMAGE_KINDS, default: 'affliction' },
        { key: 'exact', label: 'Bonuses', kind: 'choice', default: 'exact', options: [
          { id: 'exact', label: '(exactly this much)' },
          { id: 'boosted', label: "(raised by the user's damage bonuses)" },
        ] },
        { key: 'lethal', label: 'Can kill', kind: 'choice', default: 'can', options: [
          { id: 'can', label: 'that can kill' },
          { id: 'cannot', label: "that can't kill" },
        ] },
      ],
      parts: ['{name} takes', 'amount', 'kind', 'damage', 'exact', 'lethal'],
      create(values) {
        const metadata = { ...kindSettings(values.kind),
          ...(values.exact !== 'boosted' ? { exactSelfDamage: true } : {}),
          ...(values.lethal === 'cannot' ? { minimumHp: 1 } : {}) };
        return { type: 'damage', amount: Number(values.amount) || 0, scope: 'self', ...(Object.keys(metadata).length ? { metadata } : {}) };
      },
      read(effect) {
        if (!effect || effect.type !== 'damage' || effect.condition || effect.scope !== 'self') return null;
        if (Object.keys(effect).some(key => !['type', 'amount', 'scope', 'metadata'].includes(key))) return null;
        const metadata = { ...(effect.metadata || {}) };
        const exact = metadata.exactSelfDamage === true ? 'exact' : 'boosted';
        const lethal = Number(metadata.minimumHp) === 1 ? 'cannot' : 'can';
        delete metadata.exactSelfDamage;
        if (lethal === 'cannot') delete metadata.minimumHp;
        const kind = readKind(metadata);
        if (kind === null) return null;
        return { amount: Number(effect.amount) || 0, kind, exact, lethal };
      },
      write(effect, values) {
        const fresh = this.create(values);
        effect.amount = fresh.amount;
        if (fresh.metadata) effect.metadata = fresh.metadata; else delete effect.metadata;
      },
      describe: (v, ctx) => `${ctx.name} takes ${v.amount} ${v.kind === 'normal' ? '' : `${v.kind} `}damage${v.lethal === 'cannot' ? ", which can't kill them" : ''}.`,
    },
    {
      id: 'damage', group: 'Damage', label: 'Deal damage',
      fields: [
        { key: 'amount', label: 'Damage', kind: 'number', min: 0, max: 999, default: 20 },
        { key: 'kind', label: 'Kind', kind: 'choice', options: DAMAGE_KINDS, default: 'normal' },
        { key: 'type', label: 'Type', kind: 'choice', options: DAMAGE_TYPES, default: '' },
        { key: 'who', label: 'To', kind: 'who', default: 'target', exclude: ['self', 'all-allies'] },
      ],
      parts: ['Deal', 'amount', 'kind', 'type', 'damage to', 'who'],
      create(values) {
        const effect = { type: 'damage', amount: Number(values.amount) || 0, scope: values.who };
        const metadata = { ...kindSettings(values.kind), ...(values.type ? { damageType: values.type } : {}) };
        if (Object.keys(metadata).length) effect.metadata = metadata;
        return effect;
      },
      read(effect) {
        if (!effect || effect.type !== 'damage' || effect.condition || !WHO_IDS.includes(effect.scope || 'target')) return null;
        if (Object.keys(effect).some(key => !['type', 'amount', 'scope', 'metadata'].includes(key))) return null;
        const metadata = { ...(effect.metadata || {}) };
        const type = readDamageType(metadata);
        if (type === null) return null;
        delete metadata.damageType;
        delete metadata.skillClasses;
        const kind = readKind(metadata);
        if (kind === null) return null;
        return { amount: Number(effect.amount) || 0, kind, type, who: effect.scope || 'target' };
      },
      write(effect, values, previous) {
        effect.amount = Number(values.amount) || 0;
        effect.scope = values.who;
        // Keep the existing damage settings unless the kind or type itself was changed.
        if (previous && previous.kind === values.kind && previous.type === values.type) return;
        const metadata = { ...kindSettings(values.kind), ...(values.type ? { damageType: values.type } : {}) };
        if (Object.keys(metadata).length) effect.metadata = metadata; else delete effect.metadata;
      },
      describe: (v, ctx) => `${ctx.name} deals ${v.amount} ${v.kind === 'normal' ? '' : `${v.kind} `}${typeWord(v.type)}damage to ${whoText(v.who, ctx)}.`,
    },
    {
      // Yashamaru's Friendly Deception: damage equal to the health the user has lost, never more
      // than a limit (whatever bonuses would add). It is worked out when the skill is used, so it
      // can't wait for a later turn.
      id: 'missingHealthDamage', group: 'Damage', label: 'Deal damage equal to missing health', noDelay: true,
      fields: [
        { key: 'kind', label: 'Kind', kind: 'choice', options: DAMAGE_KINDS, default: 'normal' },
        { key: 'type', label: 'Type', kind: 'choice', options: DAMAGE_TYPES, default: '' },
        { key: 'most', label: 'At most', kind: 'number', min: 1, max: 999, default: 25 },
        { key: 'who', label: 'To', kind: 'who', default: 'target', exclude: ['self', 'all-allies'] },
      ],
      parts: ['Deal', 'kind', 'type', "damage equal to {name}'s missing health (at most", 'most', ') to', 'who'],
      create(values) {
        return { type: 'damage', amount: 0, scope: values.who, metadata: { amountFromSourceMissingHp: true,
          maxAmount: Math.max(1, Number(values.most) || 1), ...kindSettings(values.kind), ...(values.type ? { damageType: values.type } : {}) } };
      },
      read(effect) {
        if (!effect || effect.type !== 'damage' || effect.condition || !WHO_IDS.includes(effect.scope || 'target')) return null;
        if (Object.keys(effect).some(key => !['type', 'amount', 'scope', 'metadata'].includes(key))) return null;
        const metadata = { ...(effect.metadata || {}) };
        if (metadata.amountFromSourceMissingHp !== true || Number(effect.amount) || !(Number(metadata.maxAmount) > 0)) return null;
        const most = Number(metadata.maxAmount);
        delete metadata.amountFromSourceMissingHp;
        delete metadata.maxAmount;
        const type = readDamageType(metadata);
        if (type === null) return null;
        delete metadata.damageType;
        delete metadata.skillClasses;
        const kind = readKind(metadata);
        if (kind === null) return null;
        return { kind, type, most, who: effect.scope || 'target' };
      },
      write(effect, values, previous) {
        effect.amount = 0;
        effect.scope = values.who;
        const metadata = effect.metadata || (effect.metadata = {});
        metadata.maxAmount = Math.max(1, Number(values.most) || 1);
        // Keep the existing damage settings unless the kind or type itself was changed.
        if (previous && previous.kind === values.kind && previous.type === values.type) return;
        ['afflictionDamage', 'ignoreDamageReduction', 'ignoreDestructibleDefense', 'damageType', 'skillClasses'].forEach(key => { delete metadata[key]; });
        Object.assign(metadata, kindSettings(values.kind), values.type ? { damageType: values.type } : {});
      },
      describe: (v, ctx) => `${ctx.name} deals ${v.kind === 'normal' ? '' : `${v.kind} `}${typeWord(v.type)}damage to ${whoText(v.who, ctx)} equal to ${ctx.name}'s missing health, at most ${v.most}.`,
    },
    {
      // Explosive Finale: "all enemies take 25 affliction damage, 10 more to the one who ended
      // Manipulating Attack Blades". The extra lands on anyone carrying the chosen status.
      id: 'damageVsStatus', group: 'Damage', label: 'Deal damage, more to anyone with a status',
      fields: [
        { key: 'amount', label: 'Damage', kind: 'number', min: 0, max: 999, default: 20 },
        { key: 'kind', label: 'Kind', kind: 'choice', options: DAMAGE_KINDS, default: 'normal' },
        { key: 'type', label: 'Type', kind: 'choice', options: DAMAGE_TYPES, default: '' },
        { key: 'who', label: 'To', kind: 'who', default: 'target', exclude: ['self', 'all-allies'] },
        { key: 'extra', label: 'Extra damage', kind: 'number', min: 1, max: 999, default: 10 },
        { key: 'status', label: 'Status', kind: 'status', default: '' },
      ],
      parts: ['Deal', 'amount', 'kind', 'type', 'damage to', 'who', ', and', 'extra', 'more to anyone who has', 'status'],
      create(values) {
        return { type: 'damage', amount: Number(values.amount) || 0, scope: values.who, metadata: { ...kindSettings(values.kind),
          ...(values.type ? { damageType: values.type } : {}),
          bonusIfTargetStatus: { statusId: values.status || '', amount: Math.max(1, Number(values.extra) || 1) } } };
      },
      read(effect) {
        if (!effect || effect.type !== 'damage' || effect.condition || !WHO_IDS.includes(effect.scope || 'target')) return null;
        if (Object.keys(effect).some(key => !['type', 'amount', 'scope', 'metadata'].includes(key))) return null;
        const metadata = { ...(effect.metadata || {}) };
        const bonus = metadata.bonusIfTargetStatus;
        if (!bonus || typeof bonus !== 'object' || typeof bonus.statusId !== 'string' ||
          Object.keys(bonus).some(key => !['statusId', 'amount'].includes(key))) return null;
        delete metadata.bonusIfTargetStatus;
        const type = readDamageType(metadata);
        if (type === null) return null;
        delete metadata.damageType;
        delete metadata.skillClasses;
        const kind = readKind(metadata);
        if (kind === null) return null;
        return { amount: Number(effect.amount) || 0, kind, type, who: effect.scope || 'target',
          extra: Number(bonus.amount) || 0, status: bonus.statusId };
      },
      write(effect, values, previous) {
        effect.amount = Number(values.amount) || 0;
        effect.scope = values.who;
        const metadata = effect.metadata || (effect.metadata = {});
        metadata.bonusIfTargetStatus = { statusId: values.status || '', amount: Math.max(1, Number(values.extra) || 1) };
        if (previous && previous.kind === values.kind && previous.type === values.type) return;
        ['afflictionDamage', 'ignoreDamageReduction', 'ignoreDestructibleDefense', 'damageType', 'skillClasses'].forEach(key => { delete metadata[key]; });
        Object.assign(metadata, kindSettings(values.kind), values.type ? { damageType: values.type } : {});
      },
      describe: (v, ctx) => `${ctx.name} deals ${v.amount} ${v.kind === 'normal' ? '' : `${v.kind} `}${typeWord(v.type)}damage to ${whoText(v.who, ctx)}, and ${v.extra} more to anyone who has ${ctx.statusName(v.status)}.`,
    },
    {
      id: 'heal', group: 'Damage', label: 'Heal',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'amount', label: 'Health', kind: 'number', min: 0, max: 999, default: 15 },
      ],
      parts: ['Heal', 'who', 'for', 'amount', 'health'],
      create: values => ({ type: 'heal', amount: Number(values.amount) || 0, scope: values.who }),
      read(effect) {
        if (!effect || effect.type !== 'heal' || effect.condition || effect.metadata || !WHO_IDS.includes(effect.scope || 'target')) return null;
        if (Object.keys(effect).some(key => !['type', 'amount', 'scope'].includes(key))) return null;
        return { who: effect.scope || 'target', amount: Number(effect.amount) || 0 };
      },
      write(effect, values) { effect.amount = Number(values.amount) || 0; effect.scope = values.who; },
      describe: (v, ctx) => `${ctx.name} heals ${whoText(v.who, ctx) === ctx.name ? 'themself' : whoText(v.who, ctx)} for ${v.amount} health.`,
    },
    statusSentence({
      id: 'damageOverTime', group: 'Damage', label: 'Damage each turn',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'target', exclude: ['all-allies'] },
        { key: 'amount', label: 'Damage', kind: 'number', min: 0, max: 999, default: 10 },
        { key: 'kind', label: 'Kind', kind: 'choice', options: DAMAGE_KINDS, default: 'affliction' },
        { key: 'type', label: 'Type', kind: 'choice', options: DAMAGE_TYPES, default: '' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 2 },
        { key: 'starts', label: 'Starts', kind: 'choice', options: STARTS, default: 'now' },
      ],
      parts: ['Deal', 'amount', 'kind', 'type', 'damage each turn to', 'who', 'turns', ',', 'starts'],
      keys: ['turnEndDamage', 'afflictionDamage', 'ignoreTargetDamageReduction', 'turnEndSkillClasses', 'triggerOnApply'],
      harmful: () => true,
      toSettings: v => ({ turnEndDamage: Number(v.amount) || 0,
        ...(v.kind === 'affliction' ? { afflictionDamage: true } : v.kind === 'piercing' ? { ignoreTargetDamageReduction: true } : {}),
        ...(v.type ? { turnEndSkillClasses: [cap(v.type)] } : {}),
        ...(v.starts === 'next' ? {} : { triggerOnApply: true }) }),
      // Damage a character puts on themself each turn is exactly its amount (their own bonuses don't raise it).
      extraSettings: v => ({ turnEndTrigger: 'source_turn', ...(v.who === 'self' ? { exactSelfDamage: true } : {}) }),
      fromSettings(m) {
        if (!(m.turnEndDamage > 0)) return null;
        const type = readTypeList(m.turnEndSkillClasses);
        if (type === null) return null;
        return { amount: m.turnEndDamage, kind: m.afflictionDamage ? 'affliction' : m.ignoreTargetDamageReduction ? 'piercing' : 'normal',
          type, starts: m.triggerOnApply ? 'now' : 'next' };
      },
      tooltip: v => `This character takes ${v.amount} ${v.kind === 'normal' ? '' : `${v.kind} `}${typeWord(v.type)}damage each turn.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} take${many(v.who) ? '' : 's'} ${v.amount} ${v.kind === 'normal' ? '' : `${v.kind} `}${typeWord(v.type)}damage each turn ${turnsText(v.turns)}${v.starts === 'next' ? ', starting the following turn' : ''}.`,
    }),
    statusSentence({
      id: 'healOverTime', group: 'Damage', label: 'Heal each turn',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'amount', label: 'Health', kind: 'number', min: 0, max: 999, default: 5 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 3 },
        { key: 'starts', label: 'Starts', kind: 'choice', options: STARTS, default: 'next' },
      ],
      parts: ['Heal', 'who', 'for', 'amount', 'health each turn', 'turns', ',', 'starts'],
      keys: ['turnEndHealFlat', 'triggerOnApply'],
      harmful: () => false,
      toSettings: v => ({ turnEndHealFlat: Number(v.amount) || 0, ...(v.starts === 'now' ? { triggerOnApply: true } : {}) }),
      fromSettings: m => (m.turnEndHealFlat > 0 ? { amount: m.turnEndHealFlat, starts: m.triggerOnApply ? 'now' : 'next' } : null),
      tooltip: v => `This character heals ${v.amount} health each turn.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} heal${many(v.who) ? '' : 's'} ${v.amount} health each turn ${turnsText(v.turns)}${v.starts === 'now' ? ', starting this turn' : ''}.`,
    }),

    // ------------------------------------------------------------- control
    statusSentence({
      id: 'stun', group: 'Control', label: 'Stun',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'target', exclude: ['all-allies'] },
        { key: 'skills', label: 'Skills', kind: 'choice', options: STUN_KINDS, default: 'all' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Stun', 'skills', 'skills of', 'who', 'turns'],
      keys: ['cannotUseSkills', 'cannotUseSkillClasses', 'cannotUseNonStrategicSkills'],
      harmful: () => true,
      toSettings: v => (v.skills === 'all' ? { cannotUseSkills: true }
        : v.skills === 'non-strategic' ? { cannotUseNonStrategicSkills: true }
          : { cannotUseSkillClasses: String(v.skills).split(',') }),
      fromSettings(m) {
        if (m.cannotUseSkills === true && !m.cannotUseSkillClasses) return { skills: 'all' };
        if (m.cannotUseNonStrategicSkills === true && !m.cannotUseSkills && !m.cannotUseSkillClasses) return { skills: 'non-strategic' };
        if (Array.isArray(m.cannotUseSkillClasses) && !m.cannotUseSkills) {
          const id = stunKindId(m.cannotUseSkillClasses);
          return id ? { skills: id } : null;
        }
        return null;
      },
      tooltip: v => (v.skills === 'all' ? 'This character is stunned.' : `This character's ${stunLabel(v.skills)} skills are stunned.`),
      describe: (v, ctx) => (v.skills === 'all'
        ? `${cap(whoText(v.who, ctx))} ${many(v.who) ? 'are' : 'is'} stunned ${turnsText(v.turns)}.`
        : `${cap(whoText(v.who, ctx))}'${many(v.who) ? '' : 's'} ${stunLabel(v.skills)} skills are stunned ${turnsText(v.turns)}.`),
    }),
    statusSentence({
      id: 'cantBeHealed', group: 'Control', label: "Can't be healed",
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'target', exclude: ['all-allies'] },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Stop', 'who', 'from being healed', 'turns'],
      keys: ['healReceivedMultiplier'],
      harmful: () => true,
      toSettings: () => ({ healReceivedMultiplier: 0 }),
      fromSettings: m => (m.healReceivedMultiplier === 0 ? {} : null),
      tooltip: () => 'This character cannot be healed.',
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} can't be healed ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      // All skills can cost more of one chakra type ("1 additional Taijutsu chakra"); skills of
      // one kind (harmful, a class) only cost more random chakra.
      id: 'costMore', group: 'Control', label: 'Skills cost more',
      fields: [
        { key: 'which', label: 'Which skills', kind: 'choice', options: COST_MORE_WHICH, default: '' },
        { key: 'who', label: 'Who', kind: 'who', default: 'target', exclude: ['all-allies'] },
        { key: 'amount', label: 'Extra chakra', kind: 'number', min: 1, max: 5, default: 1 },
        { key: 'chakra', label: 'Type', kind: 'choice', options: CHAKRA, default: 'random' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Make the', 'which', 'skills of', 'who', 'cost', 'amount', 'more', 'chakra', 'chakra', 'turns'],
      keys: ['randomCostIncrease', 'randomCostIncreaseForSkillClasses', 'randomCostIncreaseForHarmfulSkills',
        ...TYPED_COST_INCREASE.map(type => `${type}CostIncrease`)],
      harmful: () => true,
      toSettings: v => {
        const amount = Number(v.amount) || 1;
        if (!v.which && TYPED_COST_INCREASE.includes(v.chakra)) return { [`${v.chakra}CostIncrease`]: amount };
        return !v.which ? { randomCostIncrease: amount }
          : v.which === 'harmful' ? { randomCostIncreaseForHarmfulSkills: amount }
            : { randomCostIncreaseForSkillClasses: { [v.which]: amount } };
      },
      fromSettings(m) {
        const keys = this.keys.filter(key => m[key] !== undefined);
        if (keys.length !== 1) return null;
        const typed = TYPED_COST_INCREASE.find(type => keys[0] === `${type}CostIncrease`);
        if (typed) return m[keys[0]] > 0 ? { which: '', amount: m[keys[0]], chakra: typed } : null;
        if (m.randomCostIncrease > 0) return { which: '', amount: m.randomCostIncrease, chakra: 'random' };
        if (m.randomCostIncreaseForHarmfulSkills > 0) return { which: 'harmful', amount: m.randomCostIncreaseForHarmfulSkills, chakra: 'random' };
        const map = m.randomCostIncreaseForSkillClasses;
        const entries = map && typeof map === 'object' && !Array.isArray(map) ? Object.entries(map) : [];
        if (entries.length !== 1 || !(Number(entries[0][1]) > 0)) return null;
        const found = COST_MORE_WHICH.find(entry => entry.id && entry.id === entries[0][0]);
        return found ? { which: found.id, amount: Number(entries[0][1]), chakra: 'random' } : null;
      },
      tooltip: v => `This character's ${v.which ? `${costMoreLabel(v.which)} ` : ''}skills cost ${v.amount} additional ${costMoreChakra(v)} chakra.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))}'${many(v.who) ? '' : 's'} ${v.which ? `${costMoreLabel(v.which)} ` : ''}skills cost ${v.amount} more ${costMoreChakra(v)} chakra ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      id: 'costLess', group: 'Chakra', label: 'Skills cost less',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self' },
        { key: 'amount', label: 'Less chakra', kind: 'number', min: 1, max: 5, default: 1 },
        { key: 'chakra', label: 'Type', kind: 'choice', options: CHAKRA, default: 'random' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Make the skills of', 'who', 'cost', 'amount', 'less', 'chakra', 'chakra', 'turns'],
      keys: CHAKRA.map(entry => `${entry.id}CostReduction`),
      harmful: () => false,
      toSettings: v => ({ [`${v.chakra || 'random'}CostReduction`]: Number(v.amount) || 1 }),
      fromSettings(m) {
        const set = CHAKRA.filter(entry => m[`${entry.id}CostReduction`] !== undefined);
        if (set.length !== 1 || !(m[`${set[0].id}CostReduction`] > 0)) return null;
        return { chakra: set[0].id, amount: m[`${set[0].id}CostReduction`] };
      },
      tooltip: v => `This character's skills cost ${v.amount} less ${chakraWord(v.chakra)} chakra.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))}'${many(v.who) ? '' : 's'} skills cost ${v.amount} less ${chakraWord(v.chakra)} chakra ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      id: 'weaken', group: 'Control', label: 'Deal less damage',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'target', exclude: ['all-allies'] },
        { key: 'amount', label: 'Less damage', kind: 'number', min: 1, max: 99, default: 10 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Make', 'who', 'deal', 'amount', 'less non-affliction damage', 'turns'],
      keys: ['nonAfflictionDamageDebuffFlat'],
      harmful: () => true,
      toSettings: v => ({ nonAfflictionDamageDebuffFlat: Number(v.amount) || 0 }),
      fromSettings: m => (m.nonAfflictionDamageDebuffFlat > 0 ? { amount: m.nonAfflictionDamageDebuffFlat } : null),
      tooltip: v => `This character deals ${v.amount} less non-affliction damage.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} deal${many(v.who) ? '' : 's'} ${v.amount} less non-affliction damage ${turnsText(v.turns)}.`,
    }),

    // ------------------------------------------------------------- protection and boosts
    statusSentence({
      id: 'invulnerable', group: 'Protection', label: 'Invulnerable',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'against', label: 'Against', kind: 'choice', options: INVULNERABLE_TO, default: '' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Make', 'who', 'invulnerable', 'against', 'turns'],
      keys: ['invulnerable', 'invulnerableToSkillClasses', 'invulnerableToNonStrategicSkills'],
      harmful: () => false,
      toSettings: v => (!v.against ? { invulnerable: true }
        : v.against === 'non-strategic' ? { invulnerableToNonStrategicSkills: true }
          : { invulnerableToSkillClasses: [v.against] }),
      fromSettings(m) {
        const keys = ['invulnerable', 'invulnerableToSkillClasses', 'invulnerableToNonStrategicSkills'].filter(key => m[key] !== undefined);
        if (keys.length !== 1) return null;
        if (m.invulnerable === true) return { against: '' };
        if (m.invulnerableToNonStrategicSkills === true) return { against: 'non-strategic' };
        const list = m.invulnerableToSkillClasses;
        if (!Array.isArray(list) || list.length !== 1) return null;
        const found = CLASS_CHOICES.find(entry => entry.id === String(list[0]) || entry.id.toLowerCase() === String(list[0]));
        return found ? { against: found.id } : null;
      },
      tooltip: v => (!v.against ? 'This character is invulnerable.'
        : `This character is invulnerable ${invulnerableToLabel(v.against)}.`),
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} become${many(v.who) ? '' : 's'} invulnerable${v.against ? ` ${invulnerableToLabel(v.against)}` : ''} ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      id: 'reduction', group: 'Protection', label: 'Damage reduction',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'amount', label: 'Less damage taken', kind: 'number', min: 1, max: 99, default: 10 },
        { key: 'against', label: 'Against', kind: 'choice', options: AGAINST, default: 'all' },
        { key: 'pierce', label: 'Piercing', kind: 'choice', options: REDUCTION_KINDS, default: 'normal' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Give', 'who', 'amount', 'damage reduction against', 'against', 'pierce', 'turns'],
      keys: Object.values(REDUCTION_KEYS),
      harmful: () => false,
      toSettings: v => ({ [REDUCTION_KEYS[`${v.against || 'all'}|${v.pierce || 'normal'}`]]: Number(v.amount) || 0 }),
      fromSettings(m) {
        const set = Object.entries(REDUCTION_KEYS).filter(([, key]) => m[key] !== undefined);
        if (set.length !== 1 || !(m[set[0][1]] > 0)) return null;
        const [against, pierce] = set[0][0].split('|');
        return { amount: m[set[0][1]], against, pierce };
      },
      tooltip: v => {
        const what = v.against && v.against !== 'all' ? `${v.against} ` : '';
        return v.pierce === 'unpierceable'
          ? `This character has ${v.amount} ${what}damage reduction that piercing damage cannot ignore.`
          : `This character has ${v.amount} ${what}damage reduction.`;
      },
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} gain${many(v.who) ? '' : 's'} ${v.amount} ${v.pierce === 'unpierceable' ? 'unpierceable ' : ''}${v.against && v.against !== 'all' ? `${v.against} ` : ''}damage reduction ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      id: 'afflictionDefense', group: 'Protection', label: 'Affliction defense',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'amount', label: 'Defense', kind: 'number', min: 1, max: 999, default: 20 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 2 },
      ],
      parts: ['Give', 'who', 'amount', 'affliction defense (it only absorbs affliction damage)', 'turns'],
      keys: ['afflictionDefensePoints'],
      harmful: () => false,
      toSettings: v => ({ afflictionDefensePoints: Number(v.amount) || 0 }),
      extraSettings: () => ({ tooltipTextTemplate: 'This character has {afflictionDefensePoints} affliction defense: it absorbs affliction damage.' }),
      fromSettings: m => (m.afflictionDefensePoints > 0 ? { amount: m.afflictionDefensePoints } : null),
      tooltip: v => `This character has ${v.amount} affliction defense: it absorbs affliction damage.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} gain${many(v.who) ? '' : 's'} ${v.amount} points of affliction defense ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      id: 'retaliate', group: 'Protection', label: 'Hurt enemies who use skills on them',
      fields: [
        { key: 'by', label: 'Skills', kind: 'choice', options: RETALIATE_BY, default: 'harmful' },
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'amount', label: 'Damage', kind: 'number', min: 1, max: 999, default: 5 },
        { key: 'hit', label: 'Damage kind', kind: 'choice', options: RETALIATE_HIT, default: '' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Enemies who use a', 'by', 'on', 'who', 'take', 'amount', 'hit', 'turns'],
      keys: ['onEnemySkillTargetedDamageToSourceAmount', 'onEnemySkillTargetedDamageToSourceIgnoreDamageReduction',
        'onEnemySkillTargetedDamageToSourceSkillClasses', 'onEnemySkillTargetedHarmfulOnly', 'onEnemySkillTargetedSkillClassesAny'],
      harmful: () => false,
      toSettings(v) {
        const settings = { onEnemySkillTargetedDamageToSourceAmount: Number(v.amount) || 1 };
        if (String(v.hit || '').includes('piercing')) settings.onEnemySkillTargetedDamageToSourceIgnoreDamageReduction = true;
        const counts = String(v.hit || '').replace('piercing', '').replace('-', '');
        if (counts) settings.onEnemySkillTargetedDamageToSourceSkillClasses = [cap(counts)];
        if (v.by === 'harmful') settings.onEnemySkillTargetedHarmfulOnly = true;
        else if (v.by) settings.onEnemySkillTargetedSkillClassesAny = [v.by];
        return settings;
      },
      fromSettings(m) {
        if (!(Number(m.onEnemySkillTargetedDamageToSourceAmount) > 0)) return null;
        const counts = m.onEnemySkillTargetedDamageToSourceSkillClasses;
        let hitClass = '';
        if (counts !== undefined) {
          if (!Array.isArray(counts) || counts.length !== 1 || !['physical', 'chakra'].includes(String(counts[0]).toLowerCase())) return null;
          if (!['Physical', 'Chakra'].includes(String(counts[0]))) return null;
          hitClass = String(counts[0]).toLowerCase();
        }
        const pierce = m.onEnemySkillTargetedDamageToSourceIgnoreDamageReduction;
        if (pierce !== undefined && pierce !== true) return null;
        const hit = pierce ? (hitClass ? `piercing-${hitClass}` : 'piercing') : hitClass;
        const harmful = m.onEnemySkillTargetedHarmfulOnly;
        const classes = m.onEnemySkillTargetedSkillClassesAny;
        if (harmful !== undefined && harmful !== true) return null;
        let by = harmful ? 'harmful' : '';
        if (classes !== undefined) {
          if (harmful || !Array.isArray(classes) || classes.length !== 1) return null;
          const found = RETALIATE_BY.find(entry => entry.id && entry.id === String(classes[0]));
          if (!found) return null;
          by = found.id;
        }
        return { by, amount: Number(m.onEnemySkillTargetedDamageToSourceAmount), hit };
      },
      tooltip: v => `Enemies who use ${retaliateWhat(v.by)} on this character take ${v.amount} ${retaliateHit(v.hit)}.`,
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, enemies who use ${retaliateWhat(v.by)} on ${whoText(v.who, ctx)} take ${v.amount} ${retaliateHit(v.hit)}.`,
    }),
    {
      id: 'marker', group: 'Signature mechanics', label: 'A status other lines can check',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'target' },
        { key: 'kind', label: 'Kind', kind: 'choice', options: [{ id: 'harmful', label: 'harmful' }, { id: 'helpful', label: 'helpful' }], default: 'harmful' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Put a', 'kind', 'status on', 'who', 'turns'],
      status: true,
      create(values, ctx) {
        const harmful = values.kind !== 'helpful';
        const metadata = { [harmful ? 'harmful' : 'helpful']: true };
        if (harmful && values.who !== 'self') metadata.turnDurationAnchor = 'source_turn';
        metadata.tooltipText = this.tooltip(values, ctx);
        return { type: 'apply_status', statusId: ctx.newStatusId('status'), duration: Math.max(1, Number(values.turns) || 1), scope: values.who, metadata };
      },
      read(effect) {
        if (!statusShapeOk(effect) || !WHO_IDS.includes(effect.scope || 'target')) return null;
        const metadata = effect.metadata || {};
        if (Object.keys(metadata).some(key => !KEEP.includes(key))) return null;
        if (Boolean(metadata.harmful) === Boolean(metadata.helpful)) return null;
        return { who: effect.scope || 'target', kind: metadata.harmful ? 'harmful' : 'helpful', turns: Number(effect.duration) || 1 };
      },
      write(effect, values, previous, ctx) {
        effect.scope = values.who;
        effect.duration = Math.max(1, Number(values.turns) || 1);
        const metadata = effect.metadata || (effect.metadata = {});
        if (values.kind !== previous.kind) {
          delete metadata.harmful;
          delete metadata.helpful;
          metadata[values.kind === 'helpful' ? 'helpful' : 'harmful'] = true;
        }
        if (!metadata.tooltipTextTemplate && (!metadata.tooltipText || metadata.tooltipText === this.tooltip(previous, ctx))) metadata.tooltipText = this.tooltip(values, ctx);
      },
      tooltip: (v, ctx) => `This character is affected by ${(ctx && ctx.skillLabel) || 'a skill'}.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} ${many(v.who) ? 'are' : 'is'} affected by ${(ctx && ctx.skillLabel) || 'this skill'} ${turnsText(v.turns)}.`,
    },
    statusSentence({
      id: 'cannotDie', group: 'Protection', label: "Can't die",
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Make', 'who', 'unable to die', 'turns'],
      keys: ['cannotDie'],
      harmful: () => false,
      toSettings: () => ({ cannotDie: true }),
      fromSettings: m => (m.cannotDie === true ? {} : null),
      tooltip: () => "This character can't die: their health can't drop below 1.",
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} can't die ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      // Yashamaru's Explosive Purpose: his allies may pick him as the target of their single-enemy
      // skills that deal damage (the whole skill lands on him, as it would on an enemy).
      id: 'allyTargetable', group: 'Protection', label: "Allies' damaging skills can target them",
      fields: [{ key: 'turns', label: 'Turns', kind: 'turns', default: 1 }],
      parts: ["Let {name}'s allies target {name} with their damaging skills", 'turns'],
      keys: ['targetableByAllyDamagingSkills'],
      fixedWho: 'self',
      harmful: () => false,
      toSettings: () => ({ targetableByAllyDamagingSkills: true }),
      fromSettings: m => (m.targetableByAllyDamagingSkills === true ? {} : null),
      tooltip: () => "This character's allies can target them with damaging skills.",
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, ${ctx.name}'s allies can target ${ctx.name} with their damaging skills.`,
    }),
    statusSentence({
      id: 'stunsCostMore', group: 'Protection', label: "Stuns don't stop, but cost more",
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'amount', label: 'Extra random chakra', kind: 'number', min: 1, max: 5, default: 1 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Let', 'who', 'use skills while stunned, for', 'amount', 'more random chakra each', 'turns'],
      keys: ['stunsBecomeRandomCost'],
      harmful: () => false,
      toSettings: v => ({ stunsBecomeRandomCost: Number(v.amount) || 1 }),
      fromSettings: m => (m.stunsBecomeRandomCost > 0 ? { amount: m.stunsBecomeRandomCost } : null),
      tooltip: v => `Stuns don't stop this character: while stunned, the skills they lock cost ${v.amount} more random chakra.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} can use skills while stunned, but they cost ${v.amount} more random chakra ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      // Supreme Sand Claw: "25 destructible defense, plus 10 for each Sand Claw stack they carry". The
      // stacks are read from whoever gets the defense. With 0 defense and no stacks, nothing is given.
      id: 'defensePerStack', group: 'Protection', label: 'Destructible defense that grows with their stacks',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'target', exclude: ['all-enemy'] },
        { key: 'amount', label: 'Defense', kind: 'number', min: 0, max: 999, default: 20 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
        { key: 'per', label: 'Extra per stack', kind: 'number', min: 1, max: 99, default: 10 },
        { key: 'stack', label: 'Stack', kind: 'stack', default: '' },
      ],
      parts: ['Give', 'who', 'amount', 'destructible defense', 'turns', ', plus', 'per', 'for each', 'stack', 'they carry'],
      keys: ['destructibleDefensePoints', 'scaleFromHolderStatusMetadata'],
      harmful: () => false,
      toSettings: v => {
        const [statusId, metadataKey] = String(v.stack || '|').split('|');
        return { destructibleDefensePoints: Number(v.amount) || 0, scaleFromHolderStatusMetadata: {
          statusId, metadataKey, multiplier: Number(v.per) || 0, targetKeys: ['destructibleDefensePoints'] } };
      },
      extraSettings: () => ({ tooltipTextTemplate: 'This character has {destructibleDefensePoints} destructible defense.' }),
      fromSettings(m) {
        const scale = m.scaleFromHolderStatusMetadata;
        if (!scale || typeof scale !== 'object' || Array.isArray(scale) ||
          Object.keys(scale).some(key => !['statusId', 'metadataKey', 'multiplier', 'targetKeys'].includes(key))) return null;
        if (!Array.isArray(scale.targetKeys) || scale.targetKeys.join() !== 'destructibleDefensePoints') return null;
        return { amount: Number(m.destructibleDefensePoints) || 0, per: Number(scale.multiplier) || 0,
          stack: `${scale.statusId || ''}|${scale.metadataKey || ''}` };
      },
      tooltip: v => `This character has ${v.amount} destructible defense.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} gain${many(v.who) ? '' : 's'} ${v.amount} points of destructible defense ${turnsText(v.turns)}, plus ${v.per} for each ${ctx.stackName(v.stack)} stack they carry.`,
    }),
    statusSentence({
      // Shukaku Take-Over: "Gaara gains destructible defense equal to his current health. It can't be
      // destroyed by enemy effects" (damage still wears it down).
      id: 'defenseFromHealth', group: 'Protection', label: 'Destructible defense equal to their health',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 99 },
        { key: 'protect', label: 'Enemy effects', kind: 'choice', default: 'protected', options: [
          { id: 'protected', label: "(enemy effects can't destroy it)" },
          { id: '', label: '(enemy effects can destroy it)' },
        ] },
      ],
      parts: ['Give', 'who', 'destructible defense equal to their current health', 'turns', 'protect'],
      keys: ['destructibleDefenseFromHolderHealth', 'defenseCannotBeDestroyedByEnemies'],
      harmful: () => false,
      toSettings: v => ({ destructibleDefenseFromHolderHealth: true, ...(v.protect === 'protected' ? { defenseCannotBeDestroyedByEnemies: true } : {}) }),
      extraSettings: v => ({ tooltipTextTemplate: `This character has {destructibleDefensePoints} destructible defense.${v.protect === 'protected' ? " Enemy effects can't destroy it." : ''}` }),
      fromSettings: m => (m.destructibleDefenseFromHolderHealth === true
        ? { protect: m.defenseCannotBeDestroyedByEnemies === true ? 'protected' : '' } : null),
      tooltip: v => `This character has destructible defense equal to their health.${v.protect === 'protected' ? " Enemy effects can't destroy it." : ''}`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} gain${many(v.who) ? '' : 's'} destructible defense equal to their current health ${turnsText(v.turns)}${v.protect === 'protected' ? ", which enemy effects can't destroy" : ''}.`,
    }),
    statusSentence({
      // "Afterwards" lets what is left heal its holder when it runs out (Sand Reconstruction).
      id: 'defense', group: 'Protection', label: 'Destructible defense',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'amount', label: 'Defense', kind: 'number', min: 1, max: 999, default: 20 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 2 },
        { key: 'after', label: 'Afterwards', kind: 'choice', default: '', options: [
          { id: '', label: '(nothing more)' },
          { id: 'heal', label: '; when it runs out, they heal by the defense left' },
        ] },
      ],
      parts: ['Give', 'who', 'amount', 'destructible defense', 'turns', 'after'],
      keys: ['destructibleDefensePoints', 'healRemainingDefenseOnExpire'],
      harmful: () => false,
      toSettings: v => ({ destructibleDefensePoints: Number(v.amount) || 0, ...(v.after === 'heal' ? { healRemainingDefenseOnExpire: true } : {}) }),
      fromSettings: m => (m.destructibleDefensePoints > 0 && (m.healRemainingDefenseOnExpire === undefined || m.healRemainingDefenseOnExpire === true)
        ? { amount: m.destructibleDefensePoints, after: m.healRemainingDefenseOnExpire ? 'heal' : '' } : null),
      tooltip: v => `This character has ${v.amount} destructible defense.${v.after === 'heal' ? ' When it runs out, this character heals by the defense left.' : ''}`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} gain${many(v.who) ? '' : 's'} ${v.amount} points of destructible defense ${turnsText(v.turns)}${v.after === 'heal' ? ', healing by whatever is left of it when it runs out' : ''}.`,
    }),
    statusSentence({
      id: 'boost', group: 'Protection', label: 'Deal more damage',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'amount', label: 'More damage', kind: 'number', min: 1, max: 99, default: 5 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 2 },
      ],
      parts: ['Make', 'who', 'deal', 'amount', 'more damage', 'turns'],
      keys: ['damageBonusFlat'],
      harmful: () => false,
      toSettings: v => ({ damageBonusFlat: Number(v.amount) || 0 }),
      fromSettings: m => (m.damageBonusFlat > 0 ? { amount: m.damageBonusFlat } : null),
      tooltip: v => `This character deals ${v.amount} additional damage.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} deal${many(v.who) ? '' : 's'} ${v.amount} additional damage ${turnsText(v.turns)}.`,
    }),

    // ------------------------------------------------------------- damage modifiers
    statusSentence({
      // "While this lasts, Kusanagi deals 10 extra damage" -- only the named skills change.
      id: 'skillBoost', group: 'Damage modifiers', label: 'Chosen skills deal more or less damage',
      fields: [
        { key: 'skills', label: 'Skills', kind: 'skills', default: [] },
        { key: 'amount', label: 'Damage', kind: 'number', min: 1, max: 99, default: 10 },
        { key: 'direction', label: 'More or less', kind: 'choice', options: MORE_LESS, default: 'more' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
        { key: 'until', label: 'Used up', kind: 'choice', default: '', options: [
          { id: '', label: '(the whole time)' },
          { id: 'used', label: ', or until one of them is used' },
        ] },
      ],
      parts: ['Make', 'skills', 'deal', 'amount', 'direction', 'damage', 'turns', 'until'],
      keys: ['skillDamageBonuses', 'removeSelfOnSkillUseSkillIds'],
      fixedWho: 'self',
      harmful: () => false,
      toSettings: v => {
        const skills = (Array.isArray(v.skills) ? v.skills : []).filter(Boolean);
        const amount = (Number(v.amount) || 0) * (v.direction === 'less' ? -1 : 1);
        return { skillDamageBonuses: Object.fromEntries(skills.map(id => [id, amount])),
          ...(v.until === 'used' && skills.length ? { removeSelfOnSkillUseSkillIds: skills } : {}) };
      },
      fromSettings(m) {
        const map = m.skillDamageBonuses;
        if (!map || typeof map !== 'object' || Array.isArray(map)) return null;
        // A line with no skills chosen yet reads with its starting numbers.
        if (!Object.keys(map).length && m.removeSelfOnSkillUseSkillIds === undefined) return { skills: [], amount: 10, direction: 'more', until: '' };
        const value = sameMapValue(map);
        if (!value) return null;
        const skills = Object.keys(map);
        const used = m.removeSelfOnSkillUseSkillIds;
        if (used !== undefined && (!Array.isArray(used) || used.slice().sort().join() !== skills.slice().sort().join())) return null;
        return { skills, amount: Math.abs(value), direction: value < 0 ? 'less' : 'more', until: used ? 'used' : '' };
      },
      tooltip: (v, ctx) => `${skillList(v.skills, ctx)} deal${(v.skills || []).length === 1 ? 's' : ''} ${v.amount} ${v.direction === 'less' ? 'less' : 'additional'} damage.`,
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, ${skillList(v.skills, ctx)} deal${(v.skills || []).length === 1 ? 's' : ''} ${v.amount} ${v.direction === 'less' ? 'less' : 'extra'} damage${v.until === 'used' ? ' (used up once used)' : ''}.`,
    }),
    statusSentence({
      // Gai's allies dealing 5 extra Physical damage: only skills of that class change.
      id: 'classBoost', group: 'Damage modifiers', label: 'Skills of a class deal more or less damage',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'self', exclude: ['all-enemy'] },
        { key: 'cls', label: 'Class', kind: 'choice', options: CLASS_CHOICES, default: 'Physical' },
        { key: 'amount', label: 'Damage', kind: 'number', min: 1, max: 99, default: 5 },
        { key: 'direction', label: 'More or less', kind: 'choice', options: MORE_LESS, default: 'more' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Make the', 'cls', 'skills of', 'who', 'deal', 'amount', 'direction', 'damage', 'turns'],
      keys: ['damageBonusBySkillClass', 'damageDebuffBySkillClass'],
      harmful: v => v.direction === 'less',
      toSettings: v => ({ [v.direction === 'less' ? 'damageDebuffBySkillClass' : 'damageBonusBySkillClass']: { [v.cls || 'Physical']: Number(v.amount) || 0 } }),
      fromSettings(m) {
        const set = ['damageBonusBySkillClass', 'damageDebuffBySkillClass'].filter(key => m[key] !== undefined);
        if (set.length !== 1) return null;
        const entries = Object.entries(m[set[0]] || {});
        if (entries.length !== 1 || !(entries[0][1] > 0)) return null;
        const cls = CLASS_CHOICES.find(entry => entry.id.toLowerCase() === String(entries[0][0]).toLowerCase());
        if (!cls) return null;
        return { cls: cls.id, amount: entries[0][1], direction: set[0] === 'damageDebuffBySkillClass' ? 'less' : 'more' };
      },
      tooltip: v => `This character's ${v.cls} skills deal ${v.amount} ${v.direction === 'less' ? 'less' : 'additional'} damage.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))}'${many(v.who) ? '' : 's'} ${v.cls} skills deal ${v.amount} ${v.direction === 'less' ? 'less' : 'extra'} damage ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      // Gamabunta: "they take 5 extra damage from Affliction skills", whoever uses those skills.
      id: 'takeMore', group: 'Damage modifiers', label: 'Take more damage from a class',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'target', exclude: ['all-allies'] },
        { key: 'amount', label: 'Damage', kind: 'number', min: 1, max: 99, default: 5 },
        { key: 'cls', label: 'Class', kind: 'choice', options: CLASS_CHOICES, default: 'Affliction' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Make', 'who', 'take', 'amount', 'more damage from', 'cls', "skills (anyone's)", 'turns'],
      keys: ['damageTakenBonusBySkillClass'],
      harmful: () => true,
      toSettings: v => ({ damageTakenBonusBySkillClass: { [v.cls || 'Affliction']: Number(v.amount) || 0 } }),
      fromSettings(m) {
        const entries = Object.entries(m.damageTakenBonusBySkillClass || {});
        if (entries.length !== 1 || !(entries[0][1] > 0)) return null;
        const cls = CLASS_CHOICES.find(entry => entry.id.toLowerCase() === String(entries[0][0]).toLowerCase());
        return cls ? { cls: cls.id, amount: entries[0][1] } : null;
      },
      tooltip: v => `This character takes ${v.amount} additional damage from ${v.cls} skills.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} take${many(v.who) ? '' : 's'} ${v.amount} extra damage from ${v.cls} skills ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      // Toad Mouth Bind, Dead Demon Consuming Seal: the target's protections stop working.
      id: 'cantProtect', group: 'Damage modifiers', label: "Can't reduce damage or become invulnerable",
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'target', exclude: ['all-allies'] },
        { key: 'what', label: 'What', kind: 'choice', default: 'both', options: [
          { id: 'both', label: 'unable to reduce damage or become invulnerable' },
          { id: 'reduce', label: 'unable to reduce damage' },
          { id: 'invulnerable', label: 'unable to become invulnerable' },
        ] },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Make', 'who', 'what', 'turns'],
      keys: ['cannotReduceDamage', 'cannotBecomeInvulnerable'],
      harmful: () => true,
      toSettings: v => ({ ...(v.what !== 'invulnerable' ? { cannotReduceDamage: true } : {}),
        ...(v.what !== 'reduce' ? { cannotBecomeInvulnerable: true } : {}) }),
      fromSettings(m) {
        const reduce = m.cannotReduceDamage === true;
        const invulnerable = m.cannotBecomeInvulnerable === true;
        if (!reduce && !invulnerable) return null;
        return { what: reduce && invulnerable ? 'both' : reduce ? 'reduce' : 'invulnerable' };
      },
      tooltip: v => ({ both: 'This character cannot reduce damage or become invulnerable.', reduce: 'This character cannot reduce damage.',
        invulnerable: 'This character cannot become invulnerable.' })[v.what] || '',
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} ${many(v.who) ? 'are' : 'is'} ${(SENTENCE_WHAT[v.what] || '')} ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      // "Leaf Whirlwind ignores invulnerability while this lasts."
      id: 'skillsPierce', group: 'Damage modifiers', label: 'Chosen skills get past protection',
      fields: [
        { key: 'skills', label: 'Skills', kind: 'skills', default: [] },
        { key: 'what', label: 'Ignore', kind: 'choice', default: 'invulnerability', options: [
          { id: 'invulnerability', label: 'invulnerability' },
          { id: 'reduction', label: 'damage reduction' },
          { id: 'defense', label: 'destructible defense' },
          { id: 'counters', label: 'counters (they can\'t be countered)' },
          { id: 'reflects', label: 'reflects (they can\'t be reflected)' },
          { id: 'counters-reflects', label: 'counters and reflects' },
        ] },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Let', 'skills', 'ignore', 'what', 'turns'],
      keys: Object.values(PIERCE_KEYS),
      fixedWho: 'self',
      harmful: () => false,
      toSettings: v => {
        const skills = (Array.isArray(v.skills) ? v.skills : []).filter(Boolean);
        if (v.what === 'counters-reflects') return { uncounterableSkillIds: skills, unreflectableSkillIds: skills.slice() };
        return { [PIERCE_KEYS[v.what] || PIERCE_KEYS.invulnerability]: skills };
      },
      fromSettings(m) {
        const set = Object.entries(PIERCE_KEYS).filter(([, key]) => m[key] !== undefined);
        if (set.some(([, key]) => !Array.isArray(m[key]))) return null;
        if (set.length === 2 && set.every(([what]) => what === 'counters' || what === 'reflects') &&
          m.uncounterableSkillIds.join() === m.unreflectableSkillIds.join()) {
          return { what: 'counters-reflects', skills: m.uncounterableSkillIds.slice() };
        }
        if (set.length !== 1) return null;
        return { what: set[0][0], skills: m[set[0][1]].slice() };
      },
      tooltip: (v, ctx) => `${pierceText(v, ctx)}.`,
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, ${pierceText(v, ctx)}.`,
    }),

    // ------------------------------------------------------------- skill modifiers
    statusSentence({
      // Replaces "One skill costs less": any number of skills, more or less random chakra.
      id: 'skillCost', group: 'Skill modifiers', label: 'Chosen skills cost more or less',
      fields: [
        { key: 'skills', label: 'Skills', kind: 'skills', default: [] },
        { key: 'amount', label: 'Random chakra', kind: 'number', min: 1, max: 5, default: 1 },
        { key: 'direction', label: 'More or less', kind: 'choice', options: MORE_LESS, default: 'less' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Make', 'skills', 'cost', 'amount', 'direction', 'random chakra', 'turns'],
      keys: ['randomCostReductionForSkillIds', 'randomCostIncreaseForSkillIds'],
      fixedWho: 'self',
      harmful: () => false,
      toSettings: v => ({ [v.direction === 'more' ? 'randomCostIncreaseForSkillIds' : 'randomCostReductionForSkillIds']:
        Object.fromEntries((Array.isArray(v.skills) ? v.skills : []).filter(Boolean).map(id => [id, Number(v.amount) || 1])) }),
      fromSettings(m) {
        const set = ['randomCostReductionForSkillIds', 'randomCostIncreaseForSkillIds'].filter(key => m[key] !== undefined);
        if (set.length !== 1 || !m[set[0]] || typeof m[set[0]] !== 'object') return null;
        // A line with no skills chosen yet reads with its starting numbers.
        if (!Object.keys(m[set[0]]).length) return { skills: [], amount: 1, direction: set[0] === 'randomCostIncreaseForSkillIds' ? 'more' : 'less' };
        const value = sameMapValue(m[set[0]]);
        if (!(value > 0)) return null;
        return { skills: Object.keys(m[set[0]]), amount: value, direction: set[0] === 'randomCostIncreaseForSkillIds' ? 'more' : 'less' };
      },
      tooltip: (v, ctx) => `${skillList(v.skills, ctx)} cost${(v.skills || []).length === 1 ? 's' : ''} ${v.amount} ${v.direction === 'more' ? 'more' : 'less'} random chakra.`,
      describe: (v, ctx) => `${skillList(v.skills, ctx)} cost${(v.skills || []).length === 1 ? 's' : ''} ${v.amount} ${v.direction === 'more' ? 'more' : 'less'} random chakra ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      // A lockout, not a stun: stun immunity and "ignores partial stuns" don't lift it.
      id: 'lockSkills', group: 'Skill modifiers', label: "Can't use chosen skills",
      fields: [
        { key: 'slots', label: 'Skills', kind: 'slots', default: [] },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['{name} cannot use', 'slots', 'turns'],
      keys: ['cannotUseSkillIndices'],
      fixedWho: 'self',
      harmful: () => false,
      toSettings: v => ({ cannotUseSkillIndices: (Array.isArray(v.slots) ? v.slots : []).map(Number).filter(n => Number.isInteger(n) && n >= 0).sort() }),
      extraSettings: () => ({ cannotBeCleansed: true }),
      fromSettings: m => (Array.isArray(m.cannotUseSkillIndices) ? { slots: m.cannotUseSkillIndices.map(Number) } : null),
      tooltip: (v, ctx) => `This character cannot use ${slotList(v.slots, ctx)}.`,
      describe: (v, ctx) => `${ctx.name} cannot use ${slotList(v.slots, ctx)} ${turnsText(v.turns)}.`,
    }),
    statusSentence({
      // Tangled Trap: whatever skill the target uses next goes on a longer cooldown.
      id: 'cooldownPenalty', group: 'Skill modifiers', label: 'Skills they use get a longer cooldown',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'target', exclude: ['all-allies'] },
        { key: 'amount', label: 'Extra turns', kind: 'number', min: 1, max: 5, default: 1 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ['Any skill', 'who', 'uses gets', 'amount', 'extra turns of cooldown', 'turns'],
      keys: ['usedSkillCooldownIncrease'],
      harmful: () => true,
      toSettings: v => ({ usedSkillCooldownIncrease: Number(v.amount) || 1 }),
      fromSettings: m => (m.usedSkillCooldownIncrease > 0 ? { amount: m.usedSkillCooldownIncrease } : null),
      tooltip: v => `Any skill this character uses has its cooldown increased by ${v.amount}.`,
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, any skill ${whoText(v.who, ctx)} use${many(v.who) ? '' : 's'} gets ${plural(v.amount, 'extra turn')} of cooldown.`,
    }),
    statusSentence({
      // Golden Kunai Trap's "cooldowns paralyzed": cooldowns don't count down while it lasts.
      id: 'freezeCooldowns', group: 'Skill modifiers', label: 'Freeze cooldowns',
      fields: [
        { key: 'who', label: 'Who', kind: 'who', default: 'target', exclude: ['all-allies'] },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
      ],
      parts: ["Freeze the cooldowns of", 'who', 'turns'],
      keys: ['freezeCooldowns'],
      harmful: () => true,
      toSettings: () => ({ freezeCooldowns: true }),
      fromSettings: m => (m.freezeCooldowns === true ? {} : null),
      tooltip: () => "This character's cooldowns are frozen: they don't count down.",
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))}'${many(v.who) ? '' : 's'} cooldowns are frozen ${turnsText(v.turns)}.`,
    }),

    statusSentence({
      id: 'portrait', group: 'Protection', label: 'Change portrait', noDelay: true,
      fields: [
        { key: 'who', label: 'Whose', kind: 'who', default: 'self' },
        { key: 'image', label: 'Portrait', kind: 'image', default: '', path: ['metadata', 'facePictureOverride'] },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 2 },
      ],
      parts: ['Change the portrait of', 'who', 'to', 'image', 'turns'],
      keys: ['facePictureOverride'],
      harmful: v => v.who !== 'self' && v.who !== 'all-allies',
      toSettings: v => ({ facePictureOverride: String(v.image || '') }),
      fromSettings: m => (typeof m.facePictureOverride === 'string' ? { image: m.facePictureOverride } : null),
      tooltip: () => 'This character has transformed.',
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} ${many(v.who) ? 'change' : 'changes'} appearance ${turnsText(v.turns)}.`,
    }),

    // ------------------------------------------------------------- chakra and cleanup
    // Chakra every turn. Removing takes chakra away from the other team; stealing moves it to this team.
    statusSentence({
      id: 'gainChakraEachTurn', group: 'Chakra', label: 'Gain chakra each turn',
      fields: [
        { key: 'amount', label: 'Chakra', kind: 'number', min: 1, max: 5, default: 1 },
        { key: 'chakra', label: 'Type', kind: 'choice', options: CHAKRA, default: 'random' },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 99 },
        { key: 'starts', label: 'Starts', kind: 'choice', options: STARTS, default: 'now' },
      ],
      parts: ["{name}'s team gains", 'amount', 'chakra', 'chakra each turn', 'turns', ',', 'starts'],
      keys: ['turnEndGainChakra', 'triggerOnApply'],
      fixedWho: 'self',
      harmful: () => false,
      toSettings: v => ({ turnEndGainChakra: { chakraType: v.chakra || 'random', amount: Number(v.amount) || 1 },
        ...(v.starts === 'next' ? {} : { triggerOnApply: true }) }),
      fromSettings(m) {
        const gain = m.turnEndGainChakra;
        if (!gain || typeof gain !== 'object' || !gain.chakraType) return null;
        const chakra = String(gain.chakraType).toLowerCase();
        if (!CHAKRA.some(entry => entry.id === chakra)) return null;
        return { amount: Number(gain.amount) || 1, chakra, starts: m.triggerOnApply ? 'now' : 'next' };
      },
      tooltip: v => `This character's team gains ${v.amount} ${chakraWord(v.chakra)} chakra each turn.`,
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, ${ctx.name}'s team gains ${v.amount} ${chakraWord(v.chakra)} chakra each turn${v.starts === 'next' ? ', starting the following turn' : ''}.`,
    }),
    statusSentence({
      id: 'removeChakraEachTurn', group: 'Chakra', label: 'Remove chakra each turn',
      fields: [
        { key: 'who', label: 'From', kind: 'who', default: 'target', exclude: ['self', 'all-allies'] },
        { key: 'amount', label: 'Chakra', kind: 'number', min: 1, max: 5, default: 1 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 2 },
        { key: 'starts', label: 'Starts', kind: 'choice', options: STARTS, default: 'next' },
      ],
      parts: ['Remove', 'amount', "random chakra each turn from the team of", 'who', 'turns', ',', 'starts'],
      keys: ['turnEndRemoveRandomChakra', 'triggerOnApply'],
      harmful: () => true,
      toSettings: v => ({ turnEndRemoveRandomChakra: Number(v.amount) || 1, ...(v.starts === 'now' ? { triggerOnApply: true } : {}) }),
      extraSettings: () => ({ turnEndTrigger: 'source_turn' }),
      fromSettings: m => (m.turnEndRemoveRandomChakra > 0 ? { amount: m.turnEndRemoveRandomChakra, starts: m.triggerOnApply ? 'now' : 'next' } : null),
      tooltip: v => `This character's team loses ${v.amount} random chakra each turn.`,
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, the team of ${whoText(v.who, ctx)} loses ${v.amount} random chakra each turn${v.starts === 'now' ? ', starting this turn' : ''}.`,
    }),
    statusSentence({
      id: 'stealChakraEachTurn', group: 'Chakra', label: 'Steal chakra each turn',
      fields: [
        { key: 'who', label: 'From', kind: 'who', default: 'target', exclude: ['self', 'all-allies'] },
        { key: 'amount', label: 'Chakra', kind: 'number', min: 1, max: 5, default: 1 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 2 },
        { key: 'starts', label: 'Starts', kind: 'choice', options: STARTS, default: 'next' },
      ],
      parts: ['Steal', 'amount', "random chakra each turn from the team of", 'who', 'turns', ',', 'starts'],
      keys: ['turnEndDrainRandomToSource', 'triggerOnApply'],
      harmful: () => true,
      toSettings: v => ({ turnEndDrainRandomToSource: Number(v.amount) || 1, ...(v.starts === 'now' ? { triggerOnApply: true } : {}) }),
      extraSettings: () => ({ turnEndTrigger: 'source_turn' }),
      fromSettings: m => (m.turnEndDrainRandomToSource > 0 ? { amount: m.turnEndDrainRandomToSource, starts: m.triggerOnApply ? 'now' : 'next' } : null),
      tooltip: v => `Each turn, ${v.amount} random chakra is stolen from this character's team.`,
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, ${ctx.name} steals ${v.amount} random chakra each turn from the team of ${whoText(v.who, ctx)}${v.starts === 'now' ? ', starting this turn' : ''}.`,
    }),
    {
      // Ends a status early: lifts a lock once a quest is done, ends a stance, cleans up a mark.
      id: 'removeStatus', group: 'Chakra', label: 'Remove a status',
      fields: [
        { key: 'status', label: 'Status', kind: 'status', default: '' },
        { key: 'who', label: 'From', kind: 'who', default: 'self' },
      ],
      parts: ['Remove', 'status', 'from', 'who'],
      create: v => ({ type: 'remove_status', statusId: v.status || '', scope: v.who }),
      read(effect) {
        if (!effect || effect.type !== 'remove_status' || effect.condition || effect.metadata || typeof effect.statusId !== 'string') return null;
        if (Object.keys(effect).some(key => !['type', 'statusId', 'scope'].includes(key))) return null;
        return { status: effect.statusId, who: effect.scope || 'target' };
      },
      write(effect, v) { effect.statusId = v.status || ''; effect.scope = v.who; },
      describe: (v, ctx) => `${ctx.statusName(v.status)} is removed from ${whoText(v.who, ctx)}.`,
    },
    {
      id: 'gainChakra', group: 'Chakra', label: 'Gain chakra',
      fields: [
        { key: 'amount', label: 'Chakra', kind: 'number', min: 1, max: 5, default: 1 },
        { key: 'chakra', label: 'Type', kind: 'choice', options: CHAKRA, default: 'random' },
      ],
      parts: ['Gain', 'amount', 'chakra', 'chakra'],
      create: v => ({ type: 'gain_chakra', amount: Number(v.amount) || 1, chakraType: v.chakra }),
      read(effect) {
        if (!effect || effect.type !== 'gain_chakra' || effect.condition || effect.metadata) return null;
        if (Object.keys(effect).some(key => !['type', 'amount', 'chakraType', 'scope'].includes(key))) return null;
        return { amount: Number(effect.amount) || 1, chakra: String(effect.chakraType || 'random').toLowerCase() };
      },
      write(effect, v) { effect.amount = Number(v.amount) || 1; effect.chakraType = v.chakra; },
      describe: (v, ctx) => `${ctx.name} gains ${v.amount} ${v.chakra === 'random' ? 'random' : cap(v.chakra)} chakra.`,
    },
    {
      id: 'removeChakra', group: 'Chakra', label: 'Remove chakra',
      fields: [
        { key: 'amount', label: 'Chakra', kind: 'number', min: 1, max: 5, default: 1 },
        { key: 'chakra', label: 'Type', kind: 'choice', options: CHAKRA, default: 'random' },
      ],
      parts: ['Remove', 'amount', 'chakra', "chakra from the target's team"],
      create: v => (v.chakra === 'random'
        ? { type: 'remove_random_chakra', amount: Number(v.amount) || 1, scope: 'target' }
        : { type: 'remove_chakra', amount: Number(v.amount) || 1, chakraType: v.chakra, scope: 'target' }),
      read(effect) {
        if (!effect || effect.condition || effect.metadata) return null;
        if (effect.type === 'remove_random_chakra' && Object.keys(effect).every(key => ['type', 'amount', 'scope'].includes(key))) return { amount: Number(effect.amount) || 1, chakra: 'random' };
        if (effect.type === 'remove_chakra' && Object.keys(effect).every(key => ['type', 'amount', 'scope', 'chakraType'].includes(key))) return { amount: Number(effect.amount) || 1, chakra: String(effect.chakraType || 'random').toLowerCase() };
        return null;
      },
      write(effect, v) {
        const fresh = this.create(v);
        // An "only if" check on the line stays; only the chakra itself is rebuilt.
        const condition = effect.condition;
        const scope = effect.scope;
        Object.keys(effect).forEach(key => { delete effect[key]; });
        Object.assign(effect, fresh);
        if (scope !== undefined) effect.scope = scope; else delete effect.scope;
        if (condition !== undefined) effect.condition = condition;
      },
      describe: v => `The target's team loses ${v.amount} ${v.chakra === 'random' ? 'random' : cap(v.chakra)} chakra.`,
    },
    {
      id: 'stealChakra', group: 'Chakra', label: 'Steal chakra',
      fields: [{ key: 'amount', label: 'Chakra', kind: 'number', min: 1, max: 5, default: 1 }],
      parts: ['Steal', 'amount', "random chakra from the target's team"],
      create: v => ({ type: 'steal_chakra', amount: Number(v.amount) || 1, scope: 'target' }),
      read(effect) {
        if (!effect || effect.type !== 'steal_chakra' || effect.condition || effect.metadata) return null;
        if (Object.keys(effect).some(key => !['type', 'amount', 'scope'].includes(key))) return null;
        return { amount: Number(effect.amount) || 1 };
      },
      write(effect, v) { effect.amount = Number(v.amount) || 1; },
      describe: (v, ctx) => `${ctx.name} steals ${v.amount} random chakra from the target's team.`,
    },
    {
      id: 'cleanse', group: 'Chakra', label: 'Remove harmful effects',
      fields: [{ key: 'who', label: 'From', kind: 'who', default: 'self', exclude: ['all-enemy'] }],
      parts: ['Remove harmful effects from', 'who'],
      create: v => ({ type: 'cleanse_statuses', scope: v.who, harmfulOnly: true }),
      read(effect) {
        if (!effect || effect.type !== 'cleanse_statuses' || effect.condition || effect.metadata || effect.harmfulOnly !== true) return null;
        if (Object.keys(effect).some(key => !['type', 'scope', 'harmfulOnly'].includes(key))) return null;
        return { who: effect.scope || 'target' };
      },
      write(effect, v) { effect.scope = v.who; },
      describe: (v, ctx) => `Harmful effects are removed from ${whoText(v.who, ctx)}.`,
    },
    {
      id: 'removeAfflictions', group: 'Chakra', label: 'Remove enemy afflictions',
      fields: [{ key: 'who', label: 'From', kind: 'who', default: 'target', exclude: ['all-enemy'] }],
      parts: ['Remove enemy afflictions (affliction damage over time) from', 'who'],
      create: v => ({ type: 'cleanse_statuses', scope: v.who, sourceRelation: 'enemy', metadataAny: ['afflictionDamage'] }),
      read(effect) {
        if (!effect || effect.type !== 'cleanse_statuses' || effect.condition || effect.metadata || effect.harmfulOnly) return null;
        if (Object.keys(effect).some(key => !['type', 'scope', 'sourceRelation', 'metadataAny'].includes(key))) return null;
        if (effect.sourceRelation !== 'enemy' || !Array.isArray(effect.metadataAny) || effect.metadataAny.join() !== 'afflictionDamage') return null;
        return { who: effect.scope || 'target' };
      },
      write(effect, v) { effect.scope = v.who; },
      describe: (v, ctx) => `Enemy afflictions are removed from ${whoText(v.who, ctx)}.`,
    },
    {
      id: 'breakDefense', group: 'Chakra', label: 'Destroy destructible defense',
      fields: [{ key: 'who', label: 'Whose', kind: 'who', default: 'target', exclude: ['self', 'all-allies'] }],
      parts: ['Destroy the destructible defense of', 'who'],
      create: v => ({ type: 'destroy_destructible_defense', scope: v.who }),
      read(effect) {
        if (!effect || effect.type !== 'destroy_destructible_defense' || effect.condition || effect.metadata || effect.amount !== undefined) return null;
        if (Object.keys(effect).some(key => !['type', 'scope'].includes(key))) return null;
        return { who: effect.scope || 'target' };
      },
      write(effect, v) { effect.scope = v.who; },
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))}'s destructible defense is destroyed.`,
    },
  ];

  // ------------------------------------------------------------- signature mechanics
  // Guided versions of the distinctive mechanics the live roster uses. Each copies a proven shape:
  // counters (Sasuke), traps (Iruka, Kankuro), transforms (Oboro), marks (Tenten), stacks (Naruto, Chouji).
  const CANCEL = [
    { id: 'cancel', label: 'is cancelled' },
    { id: 'land', label: 'still works' },
  ];
  const TRAP_WHEN = [
    { id: 'harmful', label: 'a harmful skill' },
    { id: 'damaging', label: 'a damaging skill' },
    { id: 'any', label: 'any skill' },
  ];
  const COUNTER_KEYS = ['triggerOnEnemyHarmfulSkill', 'counterCancelsSkill', 'counterDamage', 'counterStatusId',
    'counterStatusDuration', 'counterStatusMetadata', 'counterDamageAttributedToStatusSource',
    'triggerOnEnemyHarmfulSkillClassesAny', 'triggerOnEnemyHarmfulNonStrategic', 'trapReappliesSelf',
    'counterDamageIgnoresReduction', 'counterDamageSkillClasses', 'counterEffectsToAttacker'];
  // Which enemy skills set a counter or trap off.
  const SET_OFF_BY = [
    { id: '', label: 'skill' },
    { id: 'Physical', label: 'Physical skill' },
    { id: 'Chakra', label: 'Chakra skill' },
    { id: 'Strategic', label: 'Strategic skill' },
    { id: 'Affliction', label: 'Affliction skill' },
    { id: 'nonStrategic', label: 'non-Strategic skill' },
  ];
  const REPEAT = [
    { id: 'once', label: '(then it ends)' },
    { id: 'keep', label: '(and it keeps working)' },
  ];
  const COUNTER_HIT = [
    { id: '', label: 'damage' },
    { id: 'piercing', label: 'piercing damage' },
    { id: 'physical', label: 'physical damage' },
    { id: 'piercing-physical', label: 'piercing physical damage' },
  ];
  const setOffLabel = id => (SET_OFF_BY.find(entry => entry.id === (id || '')) || SET_OFF_BY[0]).label;
  const readSetOff = m => {
    if (m.triggerOnEnemyHarmfulNonStrategic === true && !m.triggerOnEnemyHarmfulSkillClassesAny) return 'nonStrategic';
    const list = m.triggerOnEnemyHarmfulSkillClassesAny;
    if (list === undefined) return '';
    if (!Array.isArray(list) || list.length !== 1) return null;
    const found = CLASS_CHOICES.find(entry => entry.id.toLowerCase() === String(list[0]).toLowerCase());
    return found ? found.id : null;
  };
  const readCounterHit = m => {
    const classes = m.counterDamageSkillClasses;
    if (classes !== undefined && !(Array.isArray(classes) && classes.length === 1 && String(classes[0]).toLowerCase() === 'physical')) return null;
    const pierce = m.counterDamageIgnoresReduction === true;
    return classes ? (pierce ? 'piercing-physical' : 'physical') : (pierce ? 'piercing' : '');
  };
  const TRAP_KEYS = [...COUNTER_KEYS, 'triggerOnlyOnOwnerSkillUse', 'triggerOnlyOnDamagingSkill', 'triggerOnOwnerHelpfulSkill'];
  const onlyKeys = (metadata, allowed) => Object.keys(metadata || {}).every(key => KEEP.includes(key) || allowed.includes(key));
  const statusShapeOk = effect => effect && effect.type === 'apply_status' && !effect.condition &&
    Object.keys(effect).every(key => ['type', 'statusId', 'duration', 'scope', 'metadata', 'fresh'].includes(key));
  // The stun a counter or trap puts on whoever sets it off: a full stun, or one of the partial stuns.
  const stunOk = metadata => !metadata || (Object.keys(metadata).every(key => ['harmful', 'cannotUseSkills', 'cannotUseSkillClasses', 'cannotUseNonStrategicSkills', 'tooltipText'].includes(key)) &&
    readStunKind(metadata) !== null);
  const readStunKind = m => {
    if (!m) return 'all';
    if (m.cannotUseSkills === true && !m.cannotUseSkillClasses) return 'all';
    if (m.cannotUseNonStrategicSkills === true && !m.cannotUseSkills && !m.cannotUseSkillClasses) return 'non-strategic';
    if (Array.isArray(m.cannotUseSkillClasses) && !m.cannotUseSkills) {
      return stunKindId(m.cannotUseSkillClasses);
    }
    return null;
  };
  const stunSettings = kind => (kind === 'all' || !kind ? { cannotUseSkills: true }
    : kind === 'non-strategic' ? { cannotUseNonStrategicSkills: true } : { cannotUseSkillClasses: String(kind).split(',') });
  function counterSettings(values, statusId, base) {
    const metadata = { ...base, counterCancelsSkill: values.cancel !== 'land' };
    if (values.setOff === 'nonStrategic') metadata.triggerOnEnemyHarmfulNonStrategic = true;
    else if (values.setOff) metadata.triggerOnEnemyHarmfulSkillClassesAny = [values.setOff];
    if (values.repeat === 'keep') metadata.trapReappliesSelf = true;
    if (Number(values.damage) > 0) {
      metadata.counterDamage = Number(values.damage);
      if (String(values.hit || '').includes('piercing')) metadata.counterDamageIgnoresReduction = true;
      if (String(values.hit || '').includes('physical')) metadata.counterDamageSkillClasses = ['Physical'];
    }
    if (Number(values.stun) > 0) {
      const kind = values.stunWhat || 'all';
      metadata.counterStatusId = `${statusId}_stun`;
      metadata.counterStatusDuration = Number(values.stun);
      metadata.counterStatusMetadata = { harmful: true, ...stunSettings(kind),
        tooltipText: kind === 'all' ? 'This character is stunned.' : `This character's ${stunLabel(kind)} skills are stunned.` };
    }
    return metadata;
  }
  // The values every counter and trap shares, read from its settings.
  function readCounterValues(m) {
    const setOff = readSetOff(m);
    const hit = readCounterHit(m);
    if (setOff === null || hit === null) return null;
    return { setOff, repeat: m.trapReappliesSelf === true ? 'keep' : 'once', hit,
      stunWhat: m.counterStatusMetadata ? readStunKind(m.counterStatusMetadata) : 'all' };
  }
  function counterOutcome(values) {
    const parts = [];
    const hitWord = (COUNTER_HIT.find(entry => entry.id === (values.hit || '')) || COUNTER_HIT[0]).label;
    if (Number(values.damage) > 0) parts.push(`take ${values.damage} ${hitWord}`);
    if (Number(values.stun) > 0) {
      parts.push(values.stunWhat && values.stunWhat !== 'all'
        ? `have their ${stunLabel(values.stunWhat)} skills stunned for ${plural(values.stun, 'turn')}`
        : `are stunned for ${plural(values.stun, 'turn')}`);
    }
    return parts.length ? parts.join(' and ') : 'suffer nothing else';
  }
  const repeatText = values => (values.repeat === 'keep' ? ' It keeps working after it goes off.' : '');
  // "a harmful Physical skill", "any skill", "a damaging skill"...
  const trapWhat = values => {
    const base = (TRAP_WHEN.find(w => w.id === values.when) || TRAP_WHEN[0]).label;
    if (!values.setOff) return base;
    return base.replace(/skill$/, setOffLabel(values.setOff)).replace(/^a (?=[AEIOU])/, 'an ');
  };
  // Counters and traps are rebuilt from their values, keeping the status name, the stun's name,
  // presentation settings and any hand-written tooltip.
  function writeCounter(effect, values, previous, ctx, sentence) {
    const keep = effect.metadata || {};
    const fresh = sentence.create(values, { ...ctx, newStatusId: () => effect.statusId });
    effect.scope = fresh.scope;
    effect.duration = fresh.duration;
    const metadata = { ...fresh.metadata };
    if (keep.counterStatusId && metadata.counterStatusId) metadata.counterStatusId = keep.counterStatusId;
    KEEP.forEach(key => { if (keep[key] !== undefined && key !== 'tooltipText') metadata[key] = keep[key]; });
    if (Array.isArray(keep.counterEffectsToAttacker)) metadata.counterEffectsToAttacker = keep.counterEffectsToAttacker;
    // A hand-written tooltip stays; the one the editor wrote is rewritten, follow-ups included.
    const wrote = [sentence.tooltip(previous, ctx), withFollowUps(sentence.tooltip(previous, ctx), effect, ctx)];
    if (keep.tooltipText && !wrote.includes(keep.tooltipText)) metadata.tooltipText = keep.tooltipText;
    else metadata.tooltipText = withFollowUps(sentence.tooltip(values, ctx), effect, ctx);
    if (JSON.stringify(values) === JSON.stringify(previous)) return; // nothing changed: leave the saved effect alone
    effect.metadata = metadata;
  }

  const TRIGGER_ONLY = [
    {
      id: 'resetCooldown', group: 'Skill modifiers', label: "Reset a skill's cooldown", triggerOnly: true,
      fields: [{ key: 'skills', label: 'Skills', kind: 'skills', default: [] }],
      parts: ['Reset the cooldown of', 'skills'],
      create: values => ({ type: 'clear_cooldown', skillIds: Array.isArray(values.skills) ? values.skills.slice() : [], scope: 'self' }),
      read(effect) {
        if (!effect || effect.type !== 'clear_cooldown' || effect.condition) return null;
        if (Object.keys(effect).some(key => !['type', 'skillIds', 'scope'].includes(key))) return null;
        if ((effect.scope || 'self') !== 'self' || !Array.isArray(effect.skillIds)) return null;
        return { skills: effect.skillIds.slice() };
      },
      write(effect, values) { effect.skillIds = Array.isArray(values.skills) ? values.skills.slice() : []; },
      describe: (v, ctx) => `The cooldown of ${skillList(v.skills, ctx)} is reset.`,
    },
  ];
  const SIGNATURE = [
    {
      id: 'counter', group: 'Signature mechanics', label: 'Counter', cardKeys: COUNTER_KEYS,
      fields: [
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
        { key: 'setOff', label: 'Set off by', kind: 'choice', options: SET_OFF_BY, default: '' },
        { key: 'who', label: 'Protects', kind: 'who', default: 'self', exclude: ['all-enemy', 'all-allies'] },
        { key: 'cancel', label: 'Their skill', kind: 'choice', options: CANCEL, default: 'cancel' },
        { key: 'damage', label: 'Damage', kind: 'number', min: 0, max: 999, default: 0 },
        { key: 'hit', label: 'Damage kind', kind: 'choice', options: COUNTER_HIT, default: '' },
        { key: 'stun', label: 'Stun turns', kind: 'number', min: 0, max: 5, default: 1 },
        { key: 'stunWhat', label: 'Stun', kind: 'choice', options: STUN_KINDS, default: 'all' },
        { key: 'repeat', label: 'After it goes off', kind: 'choice', options: REPEAT, default: 'once' },
      ],
      parts: ['turns', ', the first enemy who uses a harmful', 'setOff', 'on', 'who', 'is countered', 'repeat', '. Their skill', 'cancel', '. They take', 'damage', 'hit', 'and are stunned for', 'stun', 'turns (0 for none):', 'stunWhat', 'skills.'],
      create(values, ctx) {
        const statusId = ctx.newStatusId('counter');
        const effect = { type: 'apply_status', statusId, duration: Math.max(1, Number(values.turns) || 1), scope: values.who,
          metadata: counterSettings(values, statusId, { helpful: true, hideTooltipFromEnemy: true, triggerOnEnemyHarmfulSkill: true }) };
        effect.metadata.tooltipText = this.tooltip(values, ctx);
        return effect;
      },
      read(effect) {
        if (!statusShapeOk(effect) || !['self', 'target'].includes(effect.scope || 'target')) return null;
        const m = effect.metadata || {};
        if (m.triggerOnEnemyHarmfulSkill !== true || m.triggerOnlyOnOwnerSkillUse || !onlyKeys(m, COUNTER_KEYS) || !stunOk(m.counterStatusMetadata)) return null;
        const shared = readCounterValues(m);
        if (!shared) return null;
        return { turns: Number(effect.duration) || 1, who: effect.scope || 'target', cancel: m.counterCancelsSkill === false ? 'land' : 'cancel',
          damage: Number(m.counterDamage) || 0, stun: m.counterStatusMetadata ? Number(m.counterStatusDuration) || 0 : 0, ...shared };
      },
      write(effect, values, previous, ctx) { writeCounter(effect, values, previous, ctx, this); },
      tooltip: v => `The first enemy to use a harmful ${setOffLabel(v.setOff)} on this character is countered: their skill ${v.cancel === 'land' ? 'still works' : 'is cancelled'}, and they ${counterOutcome(v)}.${repeatText(v)}`,
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, the first enemy who uses a harmful ${setOffLabel(v.setOff)} on ${whoText(v.who, ctx)} is countered: their skill ${v.cancel === 'land' ? 'still works' : 'is cancelled'}, and they ${counterOutcome(v)}.${repeatText(v)}`,
    },
    {
      id: 'trap', group: 'Signature mechanics', label: 'Trap', cardKeys: TRAP_KEYS,
      fields: [
        { key: 'turns', label: 'Turns', kind: 'turns', default: 1 },
        { key: 'who', label: 'Trapped', kind: 'who', default: 'target', exclude: ['self', 'all-allies'] },
        { key: 'when', label: 'Uses', kind: 'choice', options: TRAP_WHEN, default: 'harmful' },
        { key: 'setOff', label: 'Of class', kind: 'choice', options: SET_OFF_BY.map(entry => (entry.id ? { ...entry, label: `(${entry.label.replace(' skill', '')} only)` } : { id: '', label: '(any class)' })), default: '' },
        { key: 'cancel', label: 'Their skill', kind: 'choice', options: CANCEL, default: 'land' },
        { key: 'damage', label: 'Damage', kind: 'number', min: 0, max: 999, default: 20 },
        { key: 'hit', label: 'Damage kind', kind: 'choice', options: COUNTER_HIT, default: '' },
        { key: 'stun', label: 'Stun turns', kind: 'number', min: 0, max: 5, default: 0 },
        { key: 'stunWhat', label: 'Stun', kind: 'choice', options: STUN_KINDS, default: 'all' },
        { key: 'repeat', label: 'After it goes off', kind: 'choice', options: REPEAT, default: 'once' },
      ],
      parts: ['turns', ', if', 'who', 'uses', 'when', 'setOff', ', that skill', 'cancel', 'repeat', '. They take', 'damage', 'hit', 'and are stunned for', 'stun', 'turns (0 for none):', 'stunWhat', 'skills.'],
      create(values, ctx) {
        const statusId = ctx.newStatusId('trap');
        const base = { harmful: true, hideTooltipFromUnitOwner: true, turnDurationAnchor: 'source_turn',
          triggerOnEnemyHarmfulSkill: true, triggerOnlyOnOwnerSkillUse: true };
        if (values.when === 'damaging') base.triggerOnlyOnDamagingSkill = true;
        if (values.when === 'any') base.triggerOnOwnerHelpfulSkill = true;
        if (Number(values.damage) > 0) base.counterDamageAttributedToStatusSource = true;
        const effect = { type: 'apply_status', statusId, duration: Math.max(1, Number(values.turns) || 1), scope: values.who,
          metadata: counterSettings(values, statusId, base) };
        effect.metadata.tooltipText = this.tooltip(values, ctx);
        return effect;
      },
      read(effect) {
        if (!statusShapeOk(effect) || !['target', 'all-enemy'].includes(effect.scope || 'target')) return null;
        const m = effect.metadata || {};
        if (m.triggerOnEnemyHarmfulSkill !== true || m.triggerOnlyOnOwnerSkillUse !== true || !onlyKeys(m, TRAP_KEYS) || !stunOk(m.counterStatusMetadata)) return null;
        if (m.triggerOnlyOnDamagingSkill && m.triggerOnOwnerHelpfulSkill) return null;
        const shared = readCounterValues(m);
        if (!shared) return null;
        return { turns: Number(effect.duration) || 1, who: effect.scope || 'target',
          when: m.triggerOnlyOnDamagingSkill ? 'damaging' : m.triggerOnOwnerHelpfulSkill ? 'any' : 'harmful',
          cancel: m.counterCancelsSkill === false ? 'land' : 'cancel', damage: Number(m.counterDamage) || 0,
          stun: m.counterStatusMetadata ? Number(m.counterStatusDuration) || 0 : 0, ...shared };
      },
      write(effect, values, previous, ctx) { writeCounter(effect, values, previous, ctx, this); },
      tooltip: v => `If this character uses ${trapWhat(v)}, it ${v.cancel === 'land' ? 'still works' : 'is cancelled'} and they ${counterOutcome(v)}.${repeatText(v)}`,
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, if ${whoText(v.who, ctx)} use${many(v.who) ? '' : 's'} ${trapWhat(v)}, it ${v.cancel === 'land' ? 'still works' : 'is cancelled'} and they ${counterOutcome(v)}.${repeatText(v)}`,
    },
    {
      id: 'transform', group: 'Signature mechanics', label: 'Transform a skill', cardKeys: ['skillReplacements'],
      fields: [
        { key: 'turns', label: 'Turns', kind: 'turns', default: 2 },
        { key: 'from', label: 'Skill', kind: 'skill', default: '' },
        { key: 'to', label: 'Becomes', kind: 'skill', default: '', allowNew: true },
      ],
      parts: ['turns', ',', 'from', 'becomes', 'to'],
      create(values, ctx) {
        return { type: 'apply_status', statusId: ctx.newStatusId('transform'), duration: Math.max(1, Number(values.turns) || 1), scope: 'self',
          metadata: { helpful: true, skillReplacements: { [values.from]: values.to }, tooltipText: this.tooltip(values, ctx) } };
      },
      read(effect) {
        if (!statusShapeOk(effect) || (effect.scope || 'target') !== 'self') return null;
        const m = effect.metadata || {};
        const swaps = m.skillReplacements && typeof m.skillReplacements === 'object' ? Object.entries(m.skillReplacements) : [];
        if (swaps.length !== 1 || !onlyKeys(m, ['skillReplacements'])) return null;
        return { turns: Number(effect.duration) || 1, from: swaps[0][0], to: swaps[0][1] };
      },
      write(effect, values, previous, ctx) {
        effect.duration = Math.max(1, Number(values.turns) || 1);
        const metadata = effect.metadata || (effect.metadata = {});
        if (previous.from !== values.from || previous.to !== values.to) metadata.skillReplacements = { [values.from]: values.to };
        if (!metadata.tooltipTextTemplate && (!metadata.tooltipText || metadata.tooltipText === this.tooltip(previous, ctx))) metadata.tooltipText = this.tooltip(values, ctx);
      },
      tooltip: (v, ctx) => `${ctx.skillName(v.from)} becomes ${ctx.skillName(v.to)}.`,
      describe: (v, ctx) => `${cap(turnsText(v.turns))}, ${ctx.skillName(v.from)} becomes ${ctx.skillName(v.to)}.`,
    },
    {
      id: 'mark', group: 'Signature mechanics', label: 'Mark an enemy', cardKeys: ['bonusDamageFromSourceSkillsFlat', 'bonusDamageFromSourceCharacterId', 'bonusDamageAppliesToSkillIds'],
      fields: [
        { key: 'who', label: 'Marked', kind: 'who', default: 'target', exclude: ['self', 'all-allies'] },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 3 },
        { key: 'amount', label: 'More damage', kind: 'number', min: 1, max: 99, default: 10 },
        { key: 'skill', label: 'From', kind: 'skill', default: '', allowAll: true },
      ],
      parts: ['Mark', 'who', 'turns', ': they take', 'amount', 'more damage from', 'skill'],
      create(values, ctx) {
        const metadata = { harmful: true, turnDurationAnchor: 'source_turn', bonusDamageFromSourceSkillsFlat: Number(values.amount) || 0,
          bonusDamageFromSourceCharacterId: ctx.characterId };
        if (values.skill) metadata.bonusDamageAppliesToSkillIds = [values.skill];
        metadata.tooltipText = this.tooltip(values, ctx);
        return { type: 'apply_status', statusId: ctx.newStatusId('mark'), duration: Math.max(1, Number(values.turns) || 1), scope: values.who, metadata };
      },
      read(effect) {
        if (!statusShapeOk(effect) || !['target', 'all-enemy'].includes(effect.scope || 'target')) return null;
        const m = effect.metadata || {};
        if (!(m.bonusDamageFromSourceSkillsFlat > 0) || !m.bonusDamageFromSourceCharacterId ||
          !onlyKeys(m, ['bonusDamageFromSourceSkillsFlat', 'bonusDamageFromSourceCharacterId', 'bonusDamageAppliesToSkillIds'])) return null;
        const ids = m.bonusDamageAppliesToSkillIds;
        if (Array.isArray(ids) && ids.length > 1) return null;
        return { who: effect.scope || 'target', turns: Number(effect.duration) || 1, amount: m.bonusDamageFromSourceSkillsFlat, skill: Array.isArray(ids) ? ids[0] : '' };
      },
      write(effect, values, previous, ctx) {
        effect.scope = values.who;
        effect.duration = Math.max(1, Number(values.turns) || 1);
        const metadata = effect.metadata || (effect.metadata = {});
        metadata.bonusDamageFromSourceSkillsFlat = Number(values.amount) || 0;
        if (previous.skill !== values.skill) {
          if (values.skill) metadata.bonusDamageAppliesToSkillIds = [values.skill]; else delete metadata.bonusDamageAppliesToSkillIds;
        }
        if (!metadata.tooltipTextTemplate && (!metadata.tooltipText || metadata.tooltipText === this.tooltip(previous, ctx))) metadata.tooltipText = this.tooltip(values, ctx);
      },
      tooltip: (v, ctx) => `This character takes ${v.amount} more damage from ${v.skill ? ctx.skillName(v.skill) : `${ctx.name}'s skills`}.`,
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} ${many(v.who) ? 'are' : 'is'} marked ${turnsText(v.turns)}, taking ${v.amount} more damage from ${v.skill ? ctx.skillName(v.skill) : `${ctx.name}'s skills`}.`,
    },
    {
      id: 'gainStack', group: 'Signature mechanics', label: 'Gain a stack', cardKeys: ['stackMetadataKey', 'stackDelta', 'stackMax'],
      askName: true,
      fields: [
        { key: 'name', label: 'Stack', kind: 'label', default: 'Stack' },
        { key: 'max', label: 'Most', kind: 'number', min: 1, max: 99, default: 5 },
      ],
      parts: ['Gain 1', 'name', '(up to', 'max', ')'],
      create(values, ctx) {
        const key = stackKey(values.name);
        // A stack with this name already exists (another skill gives it): add to the same stack, so
        // every skill counts toward one total, with the same limit, tooltip and icon.
        const existing = (ctx.stacks || []).find(stack => stack.key === key && stack.metadata);
        if (existing) {
          return { type: 'apply_status', statusId: existing.statusId, duration: 99, scope: 'self',
            metadata: { ...existing.metadata, stackMetadataKey: key, stackDelta: 1 } };
        }
        return { type: 'apply_status', statusId: ctx.newStatusId(slug(values.name) || 'stacks'), duration: 99, scope: 'self',
          metadata: { helpful: true, cannotBeCleansed: true, stackMetadataKey: key, stackDelta: 1, stackMax: Number(values.max) || 5,
            tooltipTextTemplate: `${ctx.name}'s ${values.name} stacks: {${key}}.` } };
      },
      read(effect) {
        if (!statusShapeOk(effect) || (effect.scope || 'target') !== 'self') return null;
        const m = effect.metadata || {};
        if (typeof m.stackMetadataKey !== 'string' || m.stackDelta !== 1 || !onlyKeys(m, ['stackMetadataKey', 'stackDelta', 'stackMax'])) return null;
        return { name: stackLabel(m.stackMetadataKey), max: Number(m.stackMax) || 1 };
      },
      write(effect, values) { (effect.metadata || (effect.metadata = {})).stackMax = Number(values.max) || 1; },
      describe: (v, ctx) => `${ctx.name} gains 1 ${v.name} (up to ${v.max}).`,
    },
    {
      id: 'damagePerStack', group: 'Signature mechanics', label: 'Damage that grows with stacks',
      fields: [
        { key: 'amount', label: 'Damage', kind: 'number', min: 0, max: 999, default: 20 },
        { key: 'kind', label: 'Kind', kind: 'choice', options: DAMAGE_KINDS, default: 'normal' },
        { key: 'type', label: 'Type', kind: 'choice', options: DAMAGE_TYPES, default: '' },
        { key: 'who', label: 'To', kind: 'who', default: 'target', exclude: ['self', 'all-allies'] },
        { key: 'per', label: 'Extra per stack', kind: 'number', min: 1, max: 99, default: 5 },
        { key: 'stack', label: 'Stack', kind: 'stack', default: '' },
      ],
      parts: ['Deal', 'amount', 'kind', 'type', 'damage to', 'who', ', plus', 'per', 'for each', 'stack'],
      create(values) {
        const [statusId, metadataKey] = String(values.stack || '|').split('|');
        return { type: 'damage', amount: Number(values.amount) || 0, scope: values.who,
          metadata: { ...kindSettings(values.kind), ...(values.type ? { damageType: values.type } : {}),
            bonusPerStatusMetadata: { statusId, metadataKey, multiplier: Number(values.per) || 0, scope: 'self' } } };
      },
      read(effect) {
        if (!effect || effect.type !== 'damage' || effect.condition || !WHO_IDS.includes(effect.scope || 'target')) return null;
        if (Object.keys(effect).some(key => !['type', 'amount', 'scope', 'metadata'].includes(key))) return null;
        const m = effect.metadata || {};
        const bonus = m.bonusPerStatusMetadata;
        if (!bonus || (bonus.scope && bonus.scope !== 'self') || Object.keys(m).some(key => !['bonusPerStatusMetadata', 'afflictionDamage', 'ignoreDamageReduction', 'damageType', 'skillClasses'].includes(key))) return null;
        if (Object.keys(bonus).some(key => !['statusId', 'metadataKey', 'multiplier', 'scope'].includes(key))) return null;
        // Physical or Chakra: damageType, or the older "Damage classes" of just that class.
        const type = readDamageType(m);
        if (type === null) return null;
        return { amount: Number(effect.amount) || 0, kind: m.afflictionDamage ? 'affliction' : m.ignoreDamageReduction ? 'piercing' : 'normal',
          type, who: effect.scope || 'target', per: Number(bonus.multiplier) || 0, stack: `${bonus.statusId}|${bonus.metadataKey}` };
      },
      write(effect, values, previous) {
        effect.amount = Number(values.amount) || 0;
        effect.scope = values.who;
        const metadata = effect.metadata || (effect.metadata = {});
        const bonus = metadata.bonusPerStatusMetadata || (metadata.bonusPerStatusMetadata = {});
        bonus.multiplier = Number(values.per) || 0;
        if (previous.stack !== values.stack) {
          const [statusId, metadataKey] = String(values.stack || '|').split('|');
          bonus.statusId = statusId;
          bonus.metadataKey = metadataKey;
        }
        if (previous.kind !== values.kind) {
          delete metadata.afflictionDamage;
          delete metadata.ignoreDamageReduction;
          Object.assign(metadata, kindSettings(values.kind));
        }
        if ((previous.type || '') !== (values.type || '')) {
          delete metadata.damageType;
          delete metadata.skillClasses;
          if (values.type) metadata.damageType = values.type;
        }
      },
      describe: (v, ctx) => `${ctx.name} deals ${v.amount} ${v.kind === 'normal' ? '' : `${v.kind} `}${typeWord(v.type)}damage to ${whoText(v.who, ctx)}, plus ${v.per} for each ${ctx.stackName(v.stack)}.`,
    },
    {
      // Spends every stack once the skill's damage is done, so "plus N for each stack" counts them
      // on every target first. The stack's key rides along only so the line can name it again.
      // Usually the user's own stacks; Supreme Sand Claw uses up the stacks on everyone it hits.
      id: 'spendStacks', group: 'Signature mechanics', label: 'Use up all stacks after the damage',
      fields: [
        { key: 'stack', label: 'Stack', kind: 'stack', default: '' },
        { key: 'who', label: 'From', kind: 'who', default: 'self' },
      ],
      parts: ['Remove all', 'stack', 'stacks from', 'who', 'after the damage'],
      create(values) {
        const [statusId, metadataKey] = String(values.stack || '|').split('|');
        return { type: 'remove_status', statusId, scope: values.who || 'self', metadata: { deferUntilAfterDamage: true, stackMetadataKey: metadataKey } };
      },
      read(effect) {
        if (!effect || effect.type !== 'remove_status' || effect.condition || !WHO_IDS.includes(effect.scope || 'target') || typeof effect.statusId !== 'string') return null;
        if (Object.keys(effect).some(key => !['type', 'statusId', 'scope', 'metadata'].includes(key))) return null;
        const m = effect.metadata || {};
        if (m.deferUntilAfterDamage !== true || typeof m.stackMetadataKey !== 'string' || !onlyKeys(m, ['deferUntilAfterDamage', 'stackMetadataKey'])) return null;
        return { stack: `${effect.statusId}|${m.stackMetadataKey}`, who: effect.scope || 'target' };
      },
      write(effect, values) {
        const [statusId, metadataKey] = String(values.stack || '|').split('|');
        effect.statusId = statusId;
        effect.scope = values.who || 'self';
        (effect.metadata || (effect.metadata = {})).stackMetadataKey = metadataKey;
      },
      describe: (v, ctx) => ((v.who || 'self') === 'self' ? `${ctx.name} then loses all ${ctx.stackName(v.stack)} stacks.`
        : `${cap(whoText(v.who, ctx))} then lose${many(v.who) ? '' : 's'} all ${ctx.stackName(v.stack)} stacks.`),
    },
    {
      // Sand Claw: each hit puts 1 more Sand Claw stack on the target, for other lines to count
      // ("10 more damage for each Sand Claw stack they carry"). The status keeps the stack count.
      id: 'stackOn', group: 'Signature mechanics', label: 'Put a stack on someone', cardKeys: ['stackMetadataKey', 'stackDelta', 'stackMax'],
      askName: true,
      fields: [
        { key: 'name', label: 'Stack', kind: 'label', default: 'Stack' },
        { key: 'who', label: 'On', kind: 'who', default: 'target', exclude: ['self'] },
        { key: 'max', label: 'Most', kind: 'number', min: 1, max: 99, default: 99 },
        { key: 'turns', label: 'Turns', kind: 'turns', default: 99 },
        { key: 'kind', label: 'Kind', kind: 'choice', options: [{ id: 'harmful', label: 'harmful' }, { id: 'helpful', label: 'helpful' }], default: 'harmful' },
      ],
      parts: ['Put 1', 'name', 'stack on', 'who', '(up to', 'max', ')', 'turns', ', as a', 'kind', 'status'],
      create(values, ctx) {
        const key = stackKey(values.name);
        const harmful = values.kind !== 'helpful';
        const metadata = { [harmful ? 'harmful' : 'helpful']: true, ...(harmful ? { turnDurationAnchor: 'source_turn' } : {}),
          stackMetadataKey: key, stackDelta: 1, stackMax: Number(values.max) || 99,
          tooltipTextTemplate: `${values.name} stacks: {${key}}.` };
        return { type: 'apply_status', statusId: ctx.newStatusId(slug(values.name) || 'stacks'), duration: Math.max(1, Number(values.turns) || 1),
          scope: values.who || 'target', metadata };
      },
      read(effect) {
        if (!statusShapeOk(effect) || !WHO_IDS.includes(effect.scope || 'target') || (effect.scope || 'target') === 'self') return null;
        const m = effect.metadata || {};
        // Running totals for the tooltip ("takes {sandClawDamage} damage") ride along unchanged.
        if (typeof m.stackMetadataKey !== 'string' || m.stackDelta !== 1 || !onlyKeys(m, ['stackMetadataKey', 'stackDelta', 'stackMax', 'stackDerivedNumericKeys'])) return null;
        if (Boolean(m.harmful) === Boolean(m.helpful)) return null;
        return { name: stackLabel(m.stackMetadataKey), who: effect.scope || 'target', max: Number(m.stackMax) || 1,
          turns: Number(effect.duration) || 1, kind: m.harmful ? 'harmful' : 'helpful' };
      },
      write(effect, values, previous) {
        effect.scope = values.who || 'target';
        effect.duration = Math.max(1, Number(values.turns) || 1);
        const metadata = effect.metadata || (effect.metadata = {});
        metadata.stackMax = Number(values.max) || 1;
        if (previous && previous.kind !== values.kind) {
          delete metadata.harmful;
          delete metadata.helpful;
          delete metadata.turnDurationAnchor;
          metadata[values.kind === 'helpful' ? 'helpful' : 'harmful'] = true;
          if (values.kind !== 'helpful') metadata.turnDurationAnchor = 'source_turn';
        }
      },
      describe: (v, ctx) => `${cap(whoText(v.who, ctx))} get${many(v.who) ? '' : 's'} 1 ${v.name} stack (up to ${v.max}) ${turnsText(v.turns)}.`,
    },
    {
      // Supreme Sand Claw: "25 damage to all enemies, plus 10 for each Sand Claw stack they carry".
      // The stacks are counted on whoever is hit. With 0 damage, those without stacks take nothing.
      id: 'damagePerTheirStack', group: 'Signature mechanics', label: 'Damage that grows with their stacks',
      fields: [
        { key: 'amount', label: 'Damage', kind: 'number', min: 0, max: 999, default: 20 },
        { key: 'kind', label: 'Kind', kind: 'choice', options: DAMAGE_KINDS, default: 'normal' },
        { key: 'type', label: 'Type', kind: 'choice', options: DAMAGE_TYPES, default: '' },
        { key: 'who', label: 'To', kind: 'who', default: 'target', exclude: ['self', 'all-allies'] },
        { key: 'per', label: 'Extra per stack', kind: 'number', min: 1, max: 99, default: 10 },
        { key: 'stack', label: 'Stack', kind: 'stack', default: '' },
      ],
      parts: ['Deal', 'amount', 'kind', 'type', 'damage to', 'who', ', plus', 'per', 'for each', 'stack', 'stack they carry'],
      create(values) {
        const [statusId, metadataKey] = String(values.stack || '|').split('|');
        return { type: 'damage', amount: Number(values.amount) || 0, scope: values.who,
          metadata: { ...kindSettings(values.kind), ...(values.type ? { damageType: values.type } : {}),
            bonusPerStatusMetadata: { statusId, metadataKey, multiplier: Number(values.per) || 0, scope: 'target' } } };
      },
      read(effect) {
        if (!effect || effect.type !== 'damage' || effect.condition || !WHO_IDS.includes(effect.scope || 'target')) return null;
        if (Object.keys(effect).some(key => !['type', 'amount', 'scope', 'metadata'].includes(key))) return null;
        const m = { ...(effect.metadata || {}) };
        const bonus = m.bonusPerStatusMetadata;
        if (!bonus || typeof bonus !== 'object' || bonus.scope !== 'target' ||
          Object.keys(bonus).some(key => !['statusId', 'metadataKey', 'multiplier', 'scope'].includes(key))) return null;
        delete m.bonusPerStatusMetadata;
        const type = readDamageType(m);
        if (type === null) return null;
        delete m.damageType;
        delete m.skillClasses;
        const kind = readKind(m);
        if (kind === null) return null;
        return { amount: Number(effect.amount) || 0, kind, type, who: effect.scope || 'target', per: Number(bonus.multiplier) || 0,
          stack: `${bonus.statusId || ''}|${bonus.metadataKey || ''}` };
      },
      write(effect, values, previous) {
        effect.amount = Number(values.amount) || 0;
        effect.scope = values.who;
        const metadata = effect.metadata || (effect.metadata = {});
        const bonus = metadata.bonusPerStatusMetadata || (metadata.bonusPerStatusMetadata = { scope: 'target' });
        bonus.multiplier = Number(values.per) || 0;
        if (previous.stack !== values.stack) {
          const [statusId, metadataKey] = String(values.stack || '|').split('|');
          bonus.statusId = statusId;
          bonus.metadataKey = metadataKey;
        }
        if (previous.kind !== values.kind || (previous.type || '') !== (values.type || '')) {
          ['afflictionDamage', 'ignoreDamageReduction', 'ignoreDestructibleDefense', 'damageType', 'skillClasses'].forEach(key => { delete metadata[key]; });
          Object.assign(metadata, kindSettings(values.kind), values.type ? { damageType: values.type } : {});
        }
      },
      describe: (v, ctx) => `${ctx.name} deals ${v.amount} ${v.kind === 'normal' ? '' : `${v.kind} `}${typeWord(v.type)}damage to ${whoText(v.who, ctx)}, plus ${v.per} for each ${ctx.stackName(v.stack)} stack they carry.`,
    },
  ];

  function stackKey(name) {
    const words = String(name || 'stack').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    return words.map((word, index) => (index === 0 ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())).join('') || 'stacks';
  }
  function stackLabel(key) {
    return String(key || '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, ch => ch.toUpperCase());
  }

  SENTENCES.push(...SIGNATURE, ...TRIGGER_ONLY);

  // ------------------------------------------------------------- quests
  // A simple quest: after using N skills, the character awakens and gains rewards. Shapes copy
  // Naruto's and Sakura's quests; anything more involved stays a special mechanic.
  // The goal: 'skills' (the character uses N skills) or 'stuns' (the team stuns enemies N times).
  // values.skills holds N for either goal.
  const QUEST_GOALS = [
    { id: 'skills', key: 'afterOwnerSkillUses', progress: '{awakeningSkillUses}' },
    { id: 'stuns', key: 'afterTeamStuns', progress: '{awakeningTeamStuns}' },
    // Progress from events: each listed event adds to the progress (awakening.progressEvents).
    { id: 'events', key: 'progressGoal', progress: '{awakeningProgress}' },
  ];
  // What can add progress to an event quest. Each is one engine event ("when"). "each" events add
  // their own amount (1 for each chakra removed, 1 for each cooldown raised).
  const QUEST_EVENTS = [
    { id: 'teamInvulnerable', label: "{name}'s team becomes invulnerable", when: { event: 'becomesInvulnerable', whose: 'team' } },
    { id: 'ownerInvulnerable', label: '{name} becomes invulnerable', when: { event: 'becomesInvulnerable' } },
    { id: 'teamCounters', label: "{name}'s team counters an enemy skill", when: { event: 'counterSucceeds', whose: 'team' } },
    { id: 'ownerCounters', label: '{name} counters an enemy skill', when: { event: 'counterSucceeds' } },
    { id: 'teamReflects', label: "{name}'s team reflects an enemy skill", when: { event: 'reflectSucceeds', whose: 'team' } },
    { id: 'teamTraps', label: "a trap or reaction of {name}'s team goes off", when: { event: 'trapSprung', whose: 'team' } },
    { id: 'teamRemovesChakra', label: "{name}'s team removes or steals an enemy chakra", when: { event: 'chakraRemoved', whose: 'team' }, each: true },
    { id: 'teamRaisesCooldown', label: "{name}'s team increases or freezes an enemy cooldown", when: { event: 'cooldownIncreased', whose: 'team' }, each: true },
    { id: 'usesSkill', label: '{name} uses a skill', when: { event: 'ownerUsesSkill' } },
    { id: 'usesPhysical', label: '{name} uses a Physical skill', when: { event: 'ownerUsesSkill', classesAny: ['Physical'] } },
    { id: 'ownerStuns', label: '{name} stuns an enemy', when: { event: 'ownerStuns' } },
    { id: 'ownerKills', label: '{name} defeats an enemy', when: { event: 'ownerKills', relation: 'enemy' } },
    { id: 'takesDamage', label: '{name} takes damage', when: { event: 'damaged' } },
    { id: 'turnEnds', label: "{name}'s team ends a turn", when: { event: 'turnEnds' } },
    { id: 'undamagedTurn', label: '{name} ends a turn without taking damage', when: { event: 'undamagedTurn' } },
    { id: 'allyDies', label: 'an ally of {name} dies', when: { event: 'unitDies', who: 'ally' } },
  ];
  const questGoal = id => QUEST_GOALS.find(goal => goal.id === id) || QUEST_GOALS[0];
  const QUEST_KEYS = ['statusId', 'afterOwnerSkillUses', 'afterTeamStuns', 'progressGoal', 'progressEvents', 'progressTooltipTextTemplate', 'completedTooltipText', 'metadata'];
  const QUEST_REWARD_KEYS = ['turnEndHealFlat', 'damageReductionFlat', 'damageBonusFlat', 'ignoresPartialStuns', 'skillReplacements', 'facePictureOverride'];
  const QUEST_KEEP = ['helpful', 'permanent', 'cannotBeCleansed', 'sourceSkillName', 'tooltipText', 'statusIcon'];
  // A stored progress event as one of QUEST_EVENTS ({ id, amount }), or null.
  function readQuestEvent(entry) {
    if (!entry || typeof entry !== 'object' || !entry.when) return null;
    if (Object.keys(entry).some(key => !['when', 'amount', 'perEventAmount'].includes(key))) return null;
    const known = QUEST_EVENTS.find(event => sameWhen(entry.when, event.when) && Boolean(entry.perEventAmount) === Boolean(event.each));
    return known ? { id: known.id, amount: Number(entry.amount ?? 1) || 1 } : null;
  }
  function storeQuestEvent(entry) {
    const known = QUEST_EVENTS.find(event => event.id === entry.id) || QUEST_EVENTS[0];
    return { when: { ...known.when }, amount: Math.max(1, Math.round(Number(entry.amount) || 1)), ...(known.each ? { perEventAmount: true } : {}) };
  }
  function readQuest(quest) {
    if (!quest || typeof quest !== 'object') return null;
    if (Object.keys(quest).some(key => !QUEST_KEYS.includes(key))) return null;
    const goals = QUEST_GOALS.filter(goal => quest[goal.key] !== undefined);
    if (goals.length !== 1 || !(quest[goals[0].key] > 0)) return null;
    const isEvents = goals[0].id === 'events';
    if (isEvents !== (quest.progressEvents !== undefined)) return null;
    const events = isEvents ? (Array.isArray(quest.progressEvents) ? quest.progressEvents : null) : [];
    if (!events) return null;
    const readEvents = events.map(readQuestEvent);
    if (readEvents.some(entry => !entry)) return null;
    const m = quest.metadata || {};
    if (Object.keys(m).some(key => !QUEST_REWARD_KEYS.includes(key) && !QUEST_KEEP.includes(key))) return null;
    const swaps = m.skillReplacements && typeof m.skillReplacements === 'object' ? Object.entries(m.skillReplacements) : [];
    return {
      goal: goals[0].id,
      skills: Number(quest[goals[0].key]),
      ...(isEvents ? { events: readEvents } : {}),
      heal: Number(m.turnEndHealFlat) || 0,
      reduction: Number(m.damageReductionFlat) || 0,
      boost: Number(m.damageBonusFlat) || 0,
      partialStuns: m.ignoresPartialStuns === true,
      swapFrom: swaps.length ? swaps[0][0] : '',
      swapTo: swaps.length ? swaps[0][1] : '',
      // Every skill after the first that the reward also swaps (Kimimaro's four), only when there are any.
      ...(swaps.length > 1 ? { moreSwaps: swaps.slice(1).map(([from, to]) => ({ from, to })) } : {}),
      // A new portrait once the quest is done (null: no change).
      portrait: typeof m.facePictureOverride === 'string' ? m.facePictureOverride : null,
    };
  }
  const questSwaps = values => [
    ...(values.swapFrom && values.swapTo ? [{ from: values.swapFrom, to: values.swapTo }] : []),
    ...(Array.isArray(values.moreSwaps) ? values.moreSwaps.filter(swap => swap && swap.from && swap.to) : []),
  ];
  function questRewardsText(values, ctx) {
    const parts = [];
    if (values.heal > 0) parts.push(`heals ${values.heal} health each turn`);
    if (values.reduction > 0) parts.push(`takes ${values.reduction} less damage`);
    if (values.boost > 0) parts.push(`deals ${values.boost} more damage`);
    if (values.partialStuns) parts.push('ignores partial stuns');
    questSwaps(values).forEach(swap => parts.push(`${ctx.skillName(swap.from)} becomes ${ctx.skillName(swap.to)}`));
    if (typeof values.portrait === 'string') parts.push('changes appearance');
    if (!parts.length) return 'gains nothing yet';
    return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  }
  // "+1 each time Kimimaro's team becomes invulnerable or counters an enemy skill".
  function questEventsText(events, ctx) {
    const list = (Array.isArray(events) ? events : []).map(entry => {
      const known = QUEST_EVENTS.find(event => event.id === entry.id) || QUEST_EVENTS[0];
      const amount = Number(entry.amount) || 1;
      return `${amount === 1 ? '' : `${amount} `}${known.each ? 'for each time ' : 'each time '}${known.label.replace(/\{name\}/g, ctx.name)}`;
    });
    if (!list.length) return 'nothing counts yet';
    return list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} or ${list[list.length - 1]}`;
  }
  function questTexts(values, ctx, passiveName) {
    const rewards = questRewardsText(values, ctx);
    const goal = questGoal(values.goal);
    const task = goal.id === 'stuns' ? `${ctx.name}'s team stuns enemies ${values.skills} times`
      : goal.id === 'events' ? `reach ${values.skills} progress (progress comes ${questEventsText(values.events, ctx)})`
        : `${ctx.name} uses ${values.skills} skills`;
    return {
      progress: `Quest: ${task}. Progress: ${goal.progress}/${values.skills}.\n\nReward: ${ctx.name} ${rewards}.`,
      completed: `${passiveName || 'The quest'} is complete. ${ctx.name} ${rewards}.`,
    };
  }
  function questMetadata(values, base) {
    const metadata = { ...(base || {}) };
    QUEST_REWARD_KEYS.forEach(key => { delete metadata[key]; });
    if (values.heal > 0) metadata.turnEndHealFlat = values.heal;
    if (values.reduction > 0) metadata.damageReductionFlat = values.reduction;
    if (values.boost > 0) metadata.damageBonusFlat = values.boost;
    if (values.partialStuns) metadata.ignoresPartialStuns = true;
    const swaps = questSwaps(values);
    if (swaps.length) metadata.skillReplacements = Object.fromEntries(swaps.map(swap => [swap.from, swap.to]));
    if (typeof values.portrait === 'string') metadata.facePictureOverride = values.portrait;
    return metadata;
  }
  // Writes a quest onto a passive: creates it, or updates it in place keeping hand-written tooltips.
  function writeQuest(passive, values, previous, ctx) {
    const texts = questTexts(values, ctx, passive.name);
    const goal = questGoal(values.goal);
    const storedEvents = goal.id === 'events' ? (Array.isArray(values.events) ? values.events : []).map(storeQuestEvent) : null;
    if (!passive.awakening) {
      passive.awakening = {
        statusId: ctx.newStatusId('awakened'),
        [goal.key]: values.skills,
        ...(storedEvents ? { progressEvents: storedEvents } : {}),
        progressTooltipTextTemplate: texts.progress,
        completedTooltipText: texts.completed,
        metadata: questMetadata(values, { helpful: true, permanent: true, cannotBeCleansed: true }),
      };
      return;
    }
    const quest = passive.awakening;
    const old = previous ? questTexts(previous, ctx, passive.name) : null;
    QUEST_GOALS.forEach(entry => { if (entry.key !== goal.key) delete quest[entry.key]; });
    quest[goal.key] = values.skills;
    if (storedEvents) quest.progressEvents = storedEvents; else delete quest.progressEvents;
    if (!previous || JSON.stringify(questMetadata(previous, {})) !== JSON.stringify(questMetadata(values, {}))) {
      quest.metadata = questMetadata(values, quest.metadata);
    }
    if (!quest.progressTooltipTextTemplate || (old && quest.progressTooltipTextTemplate === old.progress)) quest.progressTooltipTextTemplate = texts.progress;
    if (!quest.completedTooltipText || (old && quest.completedTooltipText === old.completed)) quest.completedTooltipText = texts.completed;
  }

  // A damage effect's settings as one of the three kinds, or null for anything else.
  function readKind(metadata) {
    const keys = Object.keys(metadata || {});
    if (!keys.length) return 'normal';
    if (keys.length === 1 && metadata.ignoreDamageReduction === true) return 'piercing';
    if (keys.every(key => ['afflictionDamage', 'ignoreDamageReduction', 'ignoreDestructibleDefense'].includes(key)) && metadata.afflictionDamage === true) return 'affliction';
    return null;
  }
  // The damage type: damageType, or an older "Damage classes" of just Physical or Chakra.
  function readDamageType(metadata) {
    if (metadata.damageType !== undefined) {
      if (metadata.skillClasses !== undefined) return null;
      return ['physical', 'chakra'].includes(metadata.damageType) ? metadata.damageType : null;
    }
    return metadata.skillClasses === undefined ? '' : readTypeList(metadata.skillClasses);
  }
  function readTypeList(list) {
    if (list === undefined) return '';
    if (!Array.isArray(list) || list.length !== 1) return null;
    const type = String(list[0]).toLowerCase();
    return ['physical', 'chakra'].includes(type) ? type : null;
  }
  function kindSettings(kind) {
    if (kind === 'piercing') return { ignoreDamageReduction: true };
    if (kind === 'affliction') return { afflictionDamage: true };
    return {};
  }
  function chakraWord(id) {
    return id === 'random' || !id ? 'random' : cap(id);
  }
  function stunLabel(id) {
    return (STUN_KINDS.find(kind => kind.id === id) || { label: id }).label;
  }

  const BY_ID = Object.fromEntries(SENTENCES.map(sentence => [sentence.id, sentence]));

  // Which sentence (if any) an existing effect is, and its values. A line that happens later
  // (see "timing" below) reads as its sentence with values.delay set to the turns it waits.
  // A line that only happens on a health check ("only if the target has 50 health or less") reads
  // as its sentence plus found.condition. Other conditions stay special.
  function readEffect(effect) {
    if (effect && effect.condition) {
      const condition = readCondition(effect.condition);
      if (!condition) return null;
      const { condition: _ignored, ...plain } = effect;
      for (const sentence of SENTENCES) {
        const values = sentence.read(plain);
        if (values) return { sentence: sentence.id, values, condition };
      }
      // A line that waits and has a check: the check is made when the skill is used.
      const delayed = readDelayed(plain);
      return delayed ? { ...delayed, condition } : null;
    }
    for (const sentence of SENTENCES) {
      const values = sentence.read(effect);
      if (values) return { sentence: sentence.id, values };
    }
    return readDelayed(effect);
  }

  // ------------------------------------------------------------- health checks on a line
  // The game checks health before the skill's damage lands, so "deal 25 if above 50" and
  // "deal 35 if 50 or less" make one hit, never both.
  // A line can also depend on a status: "only if Jirobo has completed his quest" is "only if Jirobo
  // has [the quest's reward status]".
  const CONDITIONS = [
    { id: '', label: 'Always' },
    { id: 'target-atMost', label: 'Only if the target has at most' },
    { id: 'target-above', label: 'Only if the target has more than' },
    { id: 'self-atMost', label: 'Only if {name} has at most' },
    { id: 'self-above', label: 'Only if {name} has more than' },
    { id: 'self-has', label: 'Only if {name} has', status: true },
    { id: 'self-lacks', label: "Only if {name} doesn't have", status: true },
    { id: 'target-has', label: 'Only if the target has', status: true },
    { id: 'target-lacks', label: "Only if the target doesn't have", status: true },
    // A skill that can target allies or enemies (Sand Claw) does one thing to an enemy, another to an ally.
    { id: 'target-enemy', label: 'Only if the target is an enemy', relation: true },
    { id: 'target-ally', label: 'Only if the target is an ally', relation: true },
  ];
  function readCondition(condition) {
    if (!condition || typeof condition !== 'object' || Array.isArray(condition)) return null;
    const keys = Object.keys(condition);
    const who = condition.scope === 'target' ? 'target' : 'self';
    if (keys.length === 1 && ['enemy', 'ally'].includes(condition.targetRelation)) return { id: `target-${condition.targetRelation}` };
    if (keys.every(key => ['scope', 'statusId'].includes(key)) && typeof condition.statusId === 'string') return { id: `${who}-has`, status: condition.statusId };
    if (keys.every(key => ['scope', 'missingStatusId'].includes(key)) && typeof condition.missingStatusId === 'string') return { id: `${who}-lacks`, status: condition.missingStatusId };
    if (keys.some(key => !['scope', 'sourceCurrentHpAtMost', 'sourceCurrentHpAtLeast'].includes(key))) return null;
    const atMost = Number(condition.sourceCurrentHpAtMost);
    const atLeast = Number(condition.sourceCurrentHpAtLeast);
    if (Number.isFinite(atMost) && !('sourceCurrentHpAtLeast' in condition)) return { id: `${who}-atMost`, health: atMost };
    if (Number.isFinite(atLeast) && !('sourceCurrentHpAtMost' in condition)) return { id: `${who}-above`, health: Math.max(0, atLeast - 1) };
    return null;
  }
  // Puts a check on a line ({ id, health } or { id, status }), or takes it off (id '').
  function setCondition(effect, id, health, status) {
    if (!effect) return;
    const [who, test] = String(id || '').split('-');
    if (!who || !test) { delete effect.condition; return; }
    if (test === 'enemy' || test === 'ally') { effect.condition = { targetRelation: test }; return; }
    if (test === 'has' || test === 'lacks') {
      const statusId = String(status || '');
      effect.condition = test === 'has' ? { scope: who, statusId } : { scope: who, missingStatusId: statusId };
      return;
    }
    const value = Math.max(0, Math.min(999, Math.round(Number(health) || 0)));
    effect.condition = test === 'atMost'
      ? { scope: who, sourceCurrentHpAtMost: value }
      : { scope: who, sourceCurrentHpAtLeast: value + 1 };
  }
  function conditionText(condition, ctx) {
    const subject = condition.id.startsWith('target') ? 'the target' : ctx.name;
    if (condition.id === 'target-enemy') return 'if the target is an enemy';
    if (condition.id === 'target-ally') return 'if the target is an ally';
    if (condition.id.endsWith('-has')) return `if ${subject} has ${ctx.statusName(condition.status)}`;
    if (condition.id.endsWith('-lacks')) return `if ${subject} doesn't have ${ctx.statusName(condition.status)}`;
    return condition.id.endsWith('atMost') ? `if ${subject} has ${condition.health} health or less` : `if ${subject} has more than ${condition.health} health`;
  }

  // ------------------------------------------------------------- timing: "the following turn"
  // A line can happen on a later turn. It is wrapped in a status that runs the line when the
  // status ends: the shape Kankuro's poison and Oboro's kunai use. The status lands on whoever
  // the line affects, so each enemy hit by a delayed area line carries their own. Only effects
  // that also work from inside a status can wait.
  const TRIGGERED_TYPES = ['damage', 'heal', 'apply_status', 'cleanse_statuses', 'gain_chakra', 'health_steal_damage'];
  const DELAYS = [
    { id: '0', label: 'Now:' },
    { id: '1', label: 'The following turn:' },
    { id: '2', label: 'In 2 turns:' },
    { id: '3', label: 'In 3 turns:' },
  ];
  const delayText = turns => (Number(turns) === 1 ? 'the following turn' : `in ${turns} turns`);
  function canDelay(sentenceId) {
    const sentence = BY_ID[sentenceId];
    if (!sentence || sentence.noDelay || sentence.group === 'Signature mechanics') return false;
    const sample = sentence.create(defaults(sentenceId), { name: '', skills: [], stacks: [], skillName: id => id, stackName: id => id, statusName: id => id, statuses: [], newStatusId: id => id });
    return Boolean(sample) && TRIGGERED_TYPES.includes(sample.type);
  }
  const isHarmfulLine = effect => effect.type === 'damage' || effect.type === 'health_steal_damage' ||
    Boolean(effect.metadata && effect.metadata.harmful);
  function delayTooltip(sentence, values, ctx, turns) {
    return `${cap(delayText(turns))}: ${sentence.describe(values, ctx)}`;
  }
  // A waiting damage line uses the user's damage bonuses when it lands (sourceDamageBonuses); the
  // line itself reads and writes without that switch, which rides along.
  const BONUS_KEY = 'sourceDamageBonuses';
  function withoutBonusSwitch(inner) {
    if (!inner || !inner.metadata || inner.metadata[BONUS_KEY] !== true) return inner;
    const { [BONUS_KEY]: _on, ...metadata } = inner.metadata;
    const next = { ...inner, metadata };
    if (!Object.keys(metadata).length) delete next.metadata;
    return next;
  }
  function withBonusSwitch(inner) {
    if (!inner || inner.type !== 'damage') return inner;
    return { ...inner, metadata: { ...(inner.metadata || {}), [BONUS_KEY]: true } };
  }
  function readDelayed(effect) {
    if (!effect || effect.type !== 'apply_status' || effect.condition) return null;
    if (Object.keys(effect).some(key => !['type', 'statusId', 'duration', 'scope', 'metadata', 'fresh'].includes(key))) return null;
    const metadata = effect.metadata || {};
    if (!Array.isArray(metadata.onExpireEffects) || metadata.onExpireEffects.length !== 1) return null;
    if (Object.keys(metadata).some(key => key !== 'onExpireEffects' && !KEEP.includes(key))) return null;
    const inner = metadata.onExpireEffects[0];
    if (!inner || typeof inner !== 'object' || !TRIGGERED_TYPES.includes(inner.type)) return null;
    const view = { ...withoutBonusSwitch(inner), scope: effect.scope || 'target' };
    for (const sentence of SENTENCES) {
      if (sentence.noDelay || sentence.group === 'Signature mechanics') continue;
      const values = sentence.read(view);
      if (values) return { sentence: sentence.id, values: { ...values, delay: Number(effect.duration) || 1 }, delayed: true };
    }
    return null;
  }
  // Writes a line's new values, whether it happens now or later.
  function writeLine(effect, values, previous, ctx) {
    const found = readEffect(effect);
    if (!found) return;
    const sentence = BY_ID[found.sentence];
    if (!found.delayed) { sentence.write(effect, values, previous, ctx); return; }
    const metadata = effect.metadata;
    const saved = metadata.onExpireEffects[0];
    const bonuses = Boolean(saved && saved.metadata && saved.metadata[BONUS_KEY] === true);
    const view = { ...withoutBonusSwitch(saved), scope: effect.scope || 'target' };
    sentence.write(view, values, previous, ctx);
    effect.scope = view.scope || effect.scope;
    const inner = { ...view };
    // A status's effects land on the status's owner; keep a saved "target" as it was.
    if (saved.scope !== undefined) inner.scope = saved.scope; else delete inner.scope;
    metadata.onExpireEffects = [bonuses ? withBonusSwitch(inner) : inner];
    if (!metadata.tooltipTextTemplate && (!metadata.tooltipText || metadata.tooltipText === delayTooltip(sentence, previous || found.values, ctx, effect.duration))) {
      metadata.tooltipText = delayTooltip(sentence, values, ctx, effect.duration);
    }
  }
  // Makes the line at effects[index] happen now (0) or that many turns later. Returns true if it changed.
  function setDelay(effects, index, delay, ctx) {
    const effect = effects[index];
    const found = readEffect(effect);
    if (!found) return false;
    const sentence = BY_ID[found.sentence];
    const turns = Math.max(0, Math.min(5, Math.round(Number(delay) || 0)));
    if (found.delayed) {
      const metadata = effect.metadata;
      if (turns === 0) {
        const inner = { ...withoutBonusSwitch(metadata.onExpireEffects[0]), scope: effect.scope || 'target' };
        if (inner.type === 'gain_chakra') delete inner.scope;
        // The check goes back onto the line itself.
        if (effect.condition) inner.condition = effect.condition;
        effects[index] = inner;
        return true;
      }
      const before = delayTooltip(sentence, found.values, ctx, effect.duration);
      effect.duration = turns;
      if (!metadata.tooltipTextTemplate && (!metadata.tooltipText || metadata.tooltipText === before)) metadata.tooltipText = delayTooltip(sentence, found.values, ctx, turns);
      return true;
    }
    if (turns === 0 || !canDelay(found.sentence) || !TRIGGERED_TYPES.includes(effect.type)) return false;
    const scope = effect.scope || (effect.type === 'gain_chakra' ? 'self' : 'target');
    const inner = { ...effect };
    delete inner.scope;
    // A check is made when the skill is used, so it sits on the waiting status, not on the line.
    const condition = inner.condition;
    delete inner.condition;
    const harmful = isHarmfulLine(effect);
    const metadata = { [harmful ? 'harmful' : 'helpful']: true };
    if (harmful && scope !== 'self') metadata.turnDurationAnchor = 'source_turn';
    metadata.tooltipText = delayTooltip(sentence, found.values, ctx, turns);
    metadata.onExpireEffects = [withBonusSwitch(inner)];
    effects[index] = { type: 'apply_status', statusId: ctx.newStatusId('later'), duration: turns, scope, metadata, ...(condition ? { condition } : {}) };
    return true;
  }

  // ------------------------------------------------------------- passive triggers
  // A passive line that happens when something happens: "When Tsunade's health drops below 30:
  // heal Tsunade for 30". It is one Character Rule on the passive ({ when, do: [one action],
  // once? }), so the Rules tab shows the same thing. Any line that can also run from a status works.
  const TRIGGER_EVENTS = [
    { id: 'matchStart', label: 'the match starts', when: { event: 'matchStart' } },
    { id: 'turnEnds', label: "{name}'s team ends a turn", when: { event: 'turnEnds' } },
    // The enemy team's turn ending is the moment just before {name}'s own turn begins.
    { id: 'turnStarts', label: "{name}'s team starts a turn", when: { event: 'turnEnds', whose: 'enemy' } },
    { id: 'ownerUsesSkill', label: '{name} uses a skill', when: { event: 'ownerUsesSkill' }, skill: true },
    { id: 'teamUsesSkill', label: '{name} or an ally uses a skill whose name includes', when: { event: 'teamUsesSkill' }, name: true },
    { id: 'enemySkillOnOwner', label: 'an enemy uses a harmful skill on {name}', when: { event: 'enemySkillOnOwner', harmfulOnly: true }, attacker: true },
    { id: 'damaged', label: '{name} takes damage', when: { event: 'damaged' } },
    { id: 'damagedByAlly', label: '{name} takes damage from an ally', when: { event: 'damaged', fromAllyOnly: true } },
    { id: 'enemyPhysicalOnOwner', label: 'an enemy uses a Physical skill on {name}', when: { event: 'enemySkillOnOwner', classesAny: ['Physical'] }, attacker: true },
    { id: 'undamagedTurn', label: "{name}'s team ends a turn in which {name} took no damage", when: { event: 'undamagedTurn' } },
    { id: 'healthBelow', label: "{name}'s health drops below", when: { event: 'healthBelow', who: 'owner' }, below: true },
    { id: 'ownerKills', label: '{name} defeats an enemy with', when: { event: 'ownerKills', relation: 'enemy' }, skill: true },
    { id: 'ownerStuns', label: '{name} stuns an enemy', when: { event: 'ownerStuns' } },
    { id: 'ownerDies', label: '{name} dies', when: { event: 'unitDies', who: 'owner' } },
    { id: 'allyDies', label: 'an ally of {name} dies', when: { event: 'unitDies', who: 'ally' } },
    { id: 'enemyDies', label: 'an enemy dies', when: { event: 'unitDies', who: 'enemy' } },
    { id: 'skillCountered', label: "an enemy counters {name}'s skill", when: { event: 'skillCountered' } },
    { id: 'enemyPaysMore', label: 'an enemy uses a skill that costs more than usual', when: { event: 'enemyPaysMore' } },
    // These happen only when it worked: a counter that cancels, an invulnerability that isn't blocked.
    { id: 'hitByPhysical', label: '{name} is hit by an enemy Physical skill', when: { event: 'damaged', classesAny: ['Physical'], fromEnemyOnly: true }, attacker: true },
    { id: 'ownerCounters', label: '{name} counters an enemy skill', when: { event: 'counterSucceeds' }, attacker: true },
    { id: 'teamCounters', label: "{name}'s team counters an enemy skill", when: { event: 'counterSucceeds', whose: 'team' }, attacker: true },
    { id: 'ownerInvulnerable', label: '{name} becomes invulnerable', when: { event: 'becomesInvulnerable' } },
    { id: 'teamInvulnerable', label: '{name} or an ally becomes invulnerable', when: { event: 'becomesInvulnerable', whose: 'team' } },
    { id: 'teamReflects', label: "{name}'s team reflects an enemy skill", when: { event: 'reflectSucceeds', whose: 'team' }, attacker: true },
    { id: 'teamRemovesChakra', label: "{name}'s team removes or steals enemy chakra", when: { event: 'chakraRemoved', whose: 'team' } },
    { id: 'teamRaisesCooldown', label: "{name}'s team increases or freezes an enemy cooldown", when: { event: 'cooldownIncreased', whose: 'team' } },
    { id: 'questCompleted', label: "{name}'s quest is completed", when: { event: 'questCompleted' } },
  ];
  // Who a trigger line lands on, and the sentence recipient it reads as.
  const TRIGGER_TARGETS = [
    { id: 'owner', label: '{name}', scope: 'self' },
    { id: 'attacker', label: 'the attacker', scope: 'target', attacker: true },
    { id: 'oppositeEnemy', label: 'the enemy opposite {name}', scope: 'target' },
    { id: 'randomEnemy', label: 'a random enemy', scope: 'target' },
    { id: 'enemies', label: 'all enemies', scope: 'all-enemy' },
    { id: 'allies', label: '{name} and allies', scope: 'all-allies' },
    { id: 'otherAllies', label: "{name}'s allies (not {name})", scope: 'all-other-allies' },
  ];
  // Traps and marks too: "each turn, put a trap on a random enemy" (Kidomaru's spiders). And stacks:
  // "each turn, gain 1 Attack Blades" (Yashamaru's Manipulating Attack Blades).
  // Stacks on others and damage that counts them: "when Gaara uses Sand Claw, deal 10 piercing damage
  // to all enemies for each Sand Claw stack they carry" (Shukaku Gaara).
  const TRIGGER_EXTRA_SENTENCES = ['portrait', 'transform', 'removeStatus', 'resetCooldown', 'marker', 'trap', 'mark', 'gainStack',
    'stackOn', 'damagePerTheirStack'];
  // Effect types a trigger line can run: everything a status can run, plus removing a status.
  const TRIGGER_TYPES = TRIGGERED_TYPES.concat(['remove_status', 'clear_cooldown']);
  function canTrigger(sentenceId) {
    return TRIGGER_EXTRA_SENTENCES.includes(sentenceId) || canDelay(sentenceId);
  }
  // The recipients a line may use after a given event, from the sentence's own "who" exclusions.
  function triggerTargets(sentenceId, eventId) {
    const sentence = BY_ID[sentenceId];
    const event = TRIGGER_EVENTS.find(entry => entry.id === eventId) || TRIGGER_EVENTS[0];
    const field = sentence && sentence.fields.find(entry => entry.kind === 'who');
    const fixed = sentence && (sentence.fixedWho || (sentence.id === 'transform' ? 'self' : null));
    const excluded = field ? excludedWho(field) : [];
    return TRIGGER_TARGETS.filter(target => {
      if (target.attacker && !event.attacker) return false;
      if (fixed || !field) return target.scope === 'self';
      return !excluded.includes(target.scope);
    });
  }
  const sameWhen = (a, b) => JSON.stringify(Object.keys(a).sort().map(key => [key, a[key]])) === JSON.stringify(Object.keys(b).sort().map(key => [key, b[key]]));
  // Which event a rule's "when" is, with its blanks (health number, skill), or null.
  function readTriggerWhen(when) {
    if (!when || typeof when !== 'object') return null;
    for (const event of TRIGGER_EVENTS) {
      const rest = { ...when };
      let below = 0;
      let skill = '';
      let nameIncludes = '';
      if (event.below) {
        below = Number(rest.below) || 0;
        delete rest.below;
      }
      if (event.name) {
        nameIncludes = typeof rest.nameIncludes === 'string' ? rest.nameIncludes : '';
        delete rest.nameIncludes;
      }
      if (event.skill && Array.isArray(rest.skillIds)) {
        if (rest.skillIds.length > 1) continue;
        skill = rest.skillIds[0] || '';
        delete rest.skillIds;
      }
      if (sameWhen(rest, event.when)) return { event: event.id, below, skill, nameIncludes };
    }
    return null;
  }
  // A passive rule as a trigger line, or null when it is something the Rules tab must edit.
  function readTrigger(rule) {
    if (!rule || typeof rule !== 'object' || Object.keys(rule).some(key => !['when', 'do', 'once', 'if'].includes(key))) return null;
    if (Array.isArray(rule.if) && rule.if.length) return null;
    if (!Array.isArray(rule.do) || rule.do.length !== 1) return null;
    const when = readTriggerWhen(rule.when);
    if (!when) return null;
    const { on = 'owner', ...effect } = rule.do[0] || {};
    const target = TRIGGER_TARGETS.find(entry => entry.id === on);
    if (!target || !TRIGGER_TYPES.includes(effect.type)) return null;
    const view = effect.type === 'gain_chakra' ? effect : { ...effect, scope: target.scope };
    if (effect.type === 'clear_cooldown' && on !== 'owner') return null;
    for (const sentence of SENTENCES) {
      if (!canTrigger(sentence.id)) continue;
      const values = sentence.read(view);
      if (values) return { ...when, once: Boolean(rule.once), on, sentence: sentence.id, values };
    }
    return null;
  }
  // A new trigger line: the sentence's starting values, landing on whoever fits it best.
  function createTrigger(eventId, sentenceId, values, ctx) {
    const event = TRIGGER_EVENTS.find(entry => entry.id === eventId) || TRIGGER_EVENTS[0];
    const sentence = BY_ID[sentenceId];
    const allowed = triggerTargets(sentenceId, event.id);
    const wanted = values.who === 'self' ? 'owner' : values.who === 'all-enemy' ? 'enemies' : values.who === 'all-allies' ? 'allies'
      : values.who === 'all-other-allies' ? 'otherAllies' : event.attacker ? 'attacker' : 'oppositeEnemy';
    const target = allowed.find(entry => entry.id === wanted) || allowed[0] || TRIGGER_TARGETS[0];
    const effect = sentence.create({ ...values, who: target.scope }, ctx);
    const { scope, ...action } = effect;
    // A status a passive puts on someone else ends when the passive's owner dies, like every
    // other mark a passive leaves (Gai's aura on his allies ends with Gai).
    if (action.type === 'apply_status' && target.id !== 'owner') {
      action.metadata = { ...(action.metadata || {}), removeOnSourceDeath: true };
    }
    const when = { ...event.when };
    if (event.below) when.below = 50;
    return { when, do: [{ ...action, on: target.id }], ...(event.below ? { once: true } : {}) };
  }
  // Changes one part of a trigger line in place: the event, its blanks, "only once", who it lands
  // on, or one of the sentence's own blanks. Status names and hand-written tooltips are kept.
  function writeTrigger(rule, change, ctx) {
    const found = readTrigger(rule);
    if (!found) return;
    if ('event' in change || 'below' in change || 'skill' in change || 'nameIncludes' in change) {
      const event = TRIGGER_EVENTS.find(entry => entry.id === (change.event || found.event)) || TRIGGER_EVENTS[0];
      const when = { ...event.when };
      if (event.below) when.below = Math.max(1, Math.min(999, Number('below' in change ? change.below : found.below) || 50));
      const skill = 'skill' in change ? change.skill : found.skill;
      if (event.skill && skill) when.skillIds = [skill];
      const nameIncludes = String('nameIncludes' in change ? change.nameIncludes : found.nameIncludes || '').trim();
      if (event.name && nameIncludes) when.nameIncludes = nameIncludes;
      rule.when = when;
      // The attacker only exists when an enemy uses a skill on the holder.
      if (found.on === 'attacker' && !event.attacker) rule.do[0].on = 'oppositeEnemy';
      return;
    }
    if ('once' in change) {
      if (change.once) rule.once = true; else delete rule.once;
      return;
    }
    const sentence = BY_ID[found.sentence];
    const action = rule.do[0];
    const on = change.on || found.on;
    const target = TRIGGER_TARGETS.find(entry => entry.id === on) || TRIGGER_TARGETS[0];
    const { on: _old, ...effect } = action;
    const view = effect.type === 'gain_chakra' ? effect : { ...effect, scope: TRIGGER_TARGETS.find(entry => entry.id === found.on).scope };
    const values = { ...found.values, ...change, who: target.scope };
    delete values.on;
    sentence.write(view, values, found.values, ctx);
    const { scope, ...next } = view;
    rule.do[0] = { ...next, on: target.id };
  }

  // ------------------------------------------------------------- invisible lines
  // An invisible status is hidden from the other team: from its owner's team when it sits on an
  // enemy, from the enemy when it sits on the user's own team. "See invisible skills" shows it.
  const ENEMY_SCOPES = ['all-enemy', 'all-other-enemy', 'other-enemies', 'random-enemy', 'random-other-enemy', 'two-random-enemies'];
  function landsOnEnemy(effect, skill) {
    const scope = effect.scope || 'target';
    if (ENEMY_SCOPES.includes(scope)) return true;
    return scope === 'target' && /enemy/.test(String((skill && skill.target) || ''));
  }
  const isInvisible = effect => Boolean(effect && effect.type === 'apply_status' && effect.metadata && effect.metadata.invisible);
  function setInvisible(effect, on, skill) {
    if (!effect || effect.type !== 'apply_status') return;
    const metadata = effect.metadata || (effect.metadata = {});
    const hideKey = landsOnEnemy(effect, skill) ? 'hideTooltipFromUnitOwner' : 'hideTooltipFromEnemy';
    if (on) {
      metadata.invisible = true;
      metadata[hideKey] = true;
    } else {
      delete metadata.invisible;
      delete metadata[hideKey];
    }
  }
  function defaults(sentenceId) {
    const sentence = BY_ID[sentenceId];
    return Object.fromEntries((sentence ? sentence.fields : []).map(field => [field.key, field.default]));
  }
  // The name lines use for a character: the given name ("Uzumaki Naruto" -> "Naruto"), without a
  // version mark ("Hatake Kakashi (S)" -> "Kakashi") or a title ("Gaara of the Desert" -> "Gaara").
  // Titles that come after the name ("Sandaime Hokage" is Sandaime, not Hokage).
  const TITLES = ['hokage', 'kazekage', 'mizukage', 'raikage', 'tsuchikage', 'sannin'];
  function shortName(full) {
    const text = String(full || '');
    // A pair or group ("Zōri & Waraji", "Demon Brothers") keeps its whole name.
    if (/&|\band\b|\b(brothers|siblings|twins)\b/i.test(text)) return text.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim() || 'This character';
    const plain = text.replace(/\([^)]*\)/g, ' ')
      // Levels and versions are not names: "Cursed Seal Sasuke Lv. 2" is Sasuke.
      .replace(/\b(lv|lvl|level)\.?\s*\d+\b/gi, ' ').replace(/\bv\d+\b/gi, ' ').replace(/\bbody double\b/gi, ' ')
      .split(/\s+of\s+/i)[0].trim();
    const words = plain.split(/\s+/).filter(word => word && !/^\d+$/.test(word));
    if (!words.length) return 'This character';
    if (/\bof\b/i.test(text)) return words[0];
    while (words.length > 1 && TITLES.includes(words[words.length - 1].toLowerCase())) words.pop();
    return words[words.length - 1];
  }
  // A context for one character: its name, and fresh status names that don't clash.
  function contextFor(character, skill) {
    const taken = new Set();
    JSON.stringify(character || {}, (key, value) => { if (key === 'statusId' && typeof value === 'string') taken.add(value); return value; });
    const name = shortName(character && character.name);
    const skills = ((character && character.skills) || []).filter(entry => entry && entry.id)
      .map(entry => ({ id: entry.id, name: entry.name || entry.id, alternate: Boolean(entry.hiddenFromSelectionViewer) }));
    // Stacks this character keeps (from "Gain a stack" lines anywhere on it).
    const stacks = [];
    JSON.stringify(character || {}, (key, value) => {
      if (value && typeof value === 'object' && typeof value.statusId === 'string' && value.metadata && typeof value.metadata.stackMetadataKey === 'string') {
        const id = `${value.statusId}|${value.metadata.stackMetadataKey}`;
        if (!stacks.some(entry => entry.id === id)) {
          stacks.push({ id, statusId: value.statusId, key: value.metadata.stackMetadataKey,
            label: stackLabel(value.metadata.stackMetadataKey),
            // Only a "Gain a stack" line carries the stack's settings (limit, tooltip, icon).
            metadata: value.type === 'apply_status' && value.metadata.stackDelta ? { ...value.metadata } : null });
        } else if (value.type === 'apply_status' && value.metadata.stackDelta) {
          const entry = stacks.find(stack => stack.id === id);
          if (!entry.metadata) entry.metadata = { ...value.metadata };
        }
      }
      return value;
    });
    // Two stacks with one name (Sand Claw on enemies and Sand Claw on allies) get told apart.
    const shared = stacks.filter(entry => stacks.filter(other => other.label === entry.label).length > 1);
    shared.forEach(entry => {
      const m = entry.metadata || {};
      entry.label = `${entry.label} (${m.harmful ? 'on enemies' : m.helpful ? 'on allies' : entry.statusId.replace(/_/g, ' ')})`;
    });
    // Every status this character's skills, passive and starting statuses create, named in words.
    // The quest's reward status reads "Cursed Seal: quest complete".
    const statuses = [];
    const prefix = `${String((character && character.characterId) || '').replace(/-/g, '_')}_`;
    const words = id => {
      const text = String(id || '');
      const bare = prefix.length > 1 && text.startsWith(prefix) ? text.slice(prefix.length) : text;
      return bare.replace(/_/g, ' ').replace(/^./, ch => ch.toUpperCase());
    };
    const quest = character && character.passive && character.passive.awakening;
    if (quest && typeof quest.statusId === 'string' && quest.statusId) {
      statuses.push({ id: quest.statusId, label: `${character.passive.name || 'Quest'}: quest complete`, quest: true });
    }
    const visitStatuses = (value, from) => {
      if (Array.isArray(value)) { value.forEach(entry => visitStatuses(entry, from)); return; }
      if (!value || typeof value !== 'object') return;
      if (typeof value.statusId === 'string' && value.statusId && (value.type === 'apply_status' || value.metadata) &&
        !statuses.some(entry => entry.id === value.statusId)) {
        statuses.push({ id: value.statusId, label: from ? `${words(value.statusId)} (from ${from})` : words(value.statusId) });
      }
      Object.values(value).forEach(entry => visitStatuses(entry, from));
    };
    ((character && character.skills) || []).forEach(entry => visitStatuses(entry && entry.effects, entry && entry.name));
    if (character && character.passive) visitStatuses(character.passive, character.passive.name);
    visitStatuses(character && character.startStatuses, 'starting status');
    return {
      name,
      // The skill the line belongs to, for a plain status's tooltip ("affected by Sand Binding").
      skillLabel: (skill && skill.name) || '',
      characterId: (character && character.characterId) || '',
      skills,
      stacks,
      statuses,
      statusName: id => (statuses.find(entry => entry.id === id) || { label: words(id) || 'a status' }).label.replace(/ \(from [^)]*\)$/, ''),
      skillName: id => (skills.find(entry => entry.id === id) || { name: id || 'a skill' }).name,
      stackName: id => (stacks.find(entry => entry.id === id) || { label: String(id || '').split('|')[1] || 'stack' }).label,
      newStatusId(kind) {
        const base = slug(`${(character && character.characterId) || 'character'}_${(skill && skill.name) || 'skill'}_${kind}`);
        let id = base;
        let n = 2;
        while (taken.has(id)) { id = `${base}_${n}`; n += 1; }
        taken.add(id);
        return id;
      },
    };
  }

  // ------------------------------------------------------------- status cards
  // A status that does several things isn't one sentence: Gaara's Sand Sphere gives destructible
  // defense, hurts enemies who target him and ends when he uses another skill. It reads as a card:
  // the status itself (who has it, for how long), one sentence for each part a sentence knows, and
  // every remaining setting on its own line. Editing a part rewrites only that part's settings, so
  // the rest of the status stays exactly as saved.
  const CARD_TOP = ['type', 'statusId', 'duration', 'scope', 'metadata', 'fresh', 'condition'];
  // The settings a sentence owns inside a card. Traps are tried before counters: a trap is a
  // counter that only goes off when its owner acts.
  const cardKeysOf = sentence => sentence.cardKeys || (sentence.status && sentence.keys) || null;
  const CARD_SENTENCES = SENTENCES.filter(sentence => cardKeysOf(sentence) && sentence.id !== 'counter')
    .concat(SENTENCES.filter(sentence => sentence.id === 'counter'));
  // A copy of the status holding only its presentation settings and `keys`, for one sentence to read.
  function cardSub(effect, keys) {
    const source = effect.metadata || {};
    const metadata = {};
    Object.keys(source).forEach(key => { if (KEEP.includes(key) || keys.includes(key)) metadata[key] = source[key]; });
    return { type: 'apply_status', statusId: effect.statusId, duration: effect.duration, scope: effect.scope, metadata };
  }
  // { who, turns, parts: [{ sentence, values, keys }], settings: [keys], extras: [keys], condition,
  // specialCondition } for any status, or null for anything else. Parts and settings together cover
  // every setting; extras are settings on the effect itself (applyToSource...). A recipient no
  // sentence offers (a random ally) still reads; its parts are then settings.
  function readStatusCard(effect) {
    if (!effect || effect.type !== 'apply_status' || !effect.metadata || typeof effect.metadata !== 'object' || Array.isArray(effect.metadata)) return null;
    const core = Object.keys(effect.metadata).filter(key => !KEEP.includes(key));
    const used = new Set();
    const parts = [];
    CARD_SENTENCES.forEach(sentence => {
      const keys = cardKeysOf(sentence);
      const own = core.filter(key => keys.includes(key) && !used.has(key));
      if (!own.length) return;
      let values = null;
      try { values = sentence.read(cardSub(effect, own)); } catch (_) { values = null; }
      if (!values) return;
      parts.push({ sentence: sentence.id, values, keys: own });
      own.forEach(key => used.add(key));
    });
    const condition = effect.condition ? readCondition(effect.condition) : null;
    return { who: effect.scope || 'target', turns: Number(effect.duration) || 1, parts, settings: core.filter(key => !used.has(key)),
      extras: Object.keys(effect).filter(key => !CARD_TOP.includes(key)), condition, specialCondition: Boolean(effect.condition && !condition) };
  }
  // Presentation settings a sentence may switch as part of its meaning ("starting this turn").
  const cardTimingKeys = sentence => (cardKeysOf(sentence) || []).filter(key => KEEP.includes(key));
  // Changes one part of a card. `change` holds the blanks that changed; who and turns stay the card's.
  function writeCardPart(effect, partIndex, change, ctx) {
    const card = readStatusCard(effect);
    const part = card && card.parts[partIndex];
    if (!part) return false;
    const sentence = BY_ID[part.sentence];
    const fixed = { turns: card.turns, ...(sentence.fixedWho ? {} : { who: card.who }) };
    const previous = { ...part.values, ...fixed };
    const next = { ...previous, ...change, ...fixed };
    const sub = cardSub(effect, part.keys);
    sentence.write(sub, next, previous, { ...ctx, newStatusId: () => effect.statusId });
    const metadata = effect.metadata;
    const written = sub.metadata || {};
    const own = Object.keys(written).filter(key => !KEEP.includes(key));
    // A timing switch only this part uses follows the part ("starting this turn" on or off).
    const others = card.parts.filter((entry, index) => index !== partIndex).flatMap(entry => cardTimingKeys(BY_ID[entry.sentence]));
    const timing = cardTimingKeys(sentence).filter(key => !others.includes(key));
    const follows = key => own.includes(key) || timing.includes(key);
    // Rebuilt in the saved order, so an unchanged part leaves the status exactly as it was.
    const order = [...Object.keys(metadata), ...Object.keys(written).filter(key => follows(key) && !(key in metadata))];
    const rebuilt = {};
    order.forEach(key => {
      if (part.keys.includes(key) && !own.includes(key)) return;
      const value = follows(key) ? written[key] : metadata[key];
      if (value !== undefined) rebuilt[key] = value;
    });
    Object.keys(metadata).forEach(key => { delete metadata[key]; });
    Object.assign(metadata, rebuilt);
    if (typeof metadata.tooltipTextTemplate === 'string' && typeof metadata.tooltipText === 'string') metadata.tooltipText = renderTemplate(metadata.tooltipTextTemplate, metadata);
    return true;
  }
  // The sentences that can join a card: lasting statuses whose settings the card doesn't have yet.
  function cardAddable(effect) {
    const card = readStatusCard(effect);
    if (!card || !WHO_IDS.includes(card.who)) return [];
    const core = Object.keys(effect.metadata).filter(key => !KEEP.includes(key));
    // A helpful status takes helpful parts and a harmful one harmful parts: cleanses and
    // "ignore harmful effects" look at the whole status.
    const marked = effect.metadata.harmful ? true : effect.metadata.helpful ? false : null;
    return SENTENCES.filter(sentence => sentence.status && sentence.keys && !sentence.cardKeys &&
      (marked === null || Boolean(sentence.harmful(defaults(sentence.id))) === marked) &&
      !(sentence.fixedWho && sentence.fixedWho !== card.who) &&
      !sentence.keys.some(key => core.includes(key)) &&
      !excludedWho((sentence.fields || []).find(field => field.kind === 'who')).includes(card.who));
  }
  // Adds a sentence's settings to a card, with the sentence's starting values.
  const CARD_ADD_TIMING = ['triggerOnApply', 'turnEndTrigger', 'exactSelfDamage', 'cannotBeCleansed'];
  function addCardPart(effect, sentenceId, ctx, values) {
    const sentence = BY_ID[sentenceId];
    if (!sentence || !cardAddable(effect).includes(sentence)) return false;
    const card = readStatusCard(effect);
    const fresh = sentence.create({ ...defaults(sentenceId), ...(values || {}), turns: card.turns, ...(sentence.fixedWho ? {} : { who: card.who }) },
      { ...ctx, newStatusId: () => effect.statusId });
    const metadata = effect.metadata;
    const wasAuto = autoCardTooltip(effect, ctx);
    Object.entries(fresh.metadata || {}).forEach(([key, value]) => {
      if (!KEEP.includes(key) || (CARD_ADD_TIMING.includes(key) && metadata[key] === undefined)) metadata[key] = value;
    });
    if (wasAuto) metadata.tooltipText = cardTooltip(effect, ctx);
    return true;
  }
  // Takes one part out of a card, or one remaining setting (by its key).
  function removeCardPart(effect, partIndex, ctx) {
    const card = readStatusCard(effect);
    const part = card && card.parts[partIndex];
    if (!part) return false;
    const wasAuto = ctx ? autoCardTooltip(effect, ctx) : false;
    part.keys.forEach(key => { delete effect.metadata[key]; });
    if (wasAuto) {
      const next = cardTooltip(effect, ctx);
      if (next) effect.metadata.tooltipText = next;
    }
    return true;
  }
  // The tooltip the card's parts write together: each part's own tooltip, in order.
  function cardTooltip(effect, ctx) {
    const card = readStatusCard(effect);
    if (!card) return '';
    return card.parts.map(part => {
      const sentence = BY_ID[part.sentence];
      return typeof sentence.tooltip === 'function'
        ? sentence.tooltip({ ...part.values, turns: card.turns, ...(sentence.fixedWho ? {} : { who: card.who }) }, ctx) : '';
    }).filter(Boolean).join(' ');
  }
  // True when the status's tooltip is the one its parts wrote (nobody has reworded it), so adding
  // or removing a part may rewrite it. Hand-written tooltips and live-number templates stay as they are.
  function autoCardTooltip(effect, ctx) {
    const metadata = effect && effect.metadata;
    if (!metadata || metadata.tooltipTextTemplate || !ctx) return false;
    const card = readStatusCard(effect);
    if (!card || card.settings.length || card.extras.length) return false;
    return !metadata.tooltipText || metadata.tooltipText === cardTooltip(effect, ctx);
  }
  // The card in words, for a description: each part it knows, in order.
  function describeCard(effect, ctx) {
    const card = readStatusCard(effect);
    if (!card || !card.parts.length) return '';
    return card.parts.map(part => {
      const sentence = BY_ID[part.sentence];
      return sentence.describe({ ...part.values, turns: card.turns, ...(sentence.fixedWho ? {} : { who: card.who }) }, ctx);
    }).join(' ');
  }

  // A description written from the skill's sentences (special mechanics are left out).
  function describeSkill(skill, character) {
    const ctx = contextFor(character, skill);
    return (skill.effects || []).map(effect => {
      const found = readEffect(effect);
      if (!found) {
        // A status card: its known parts, with its check in front when it has a plain one.
        const card = readStatusCard(effect);
        const text = card && !card.specialCondition ? describeCard(effect, ctx) : '';
        if (!text || !card.condition) return text;
        return `${cap(conditionText(card.condition, ctx))}, ${text.charAt(0).toLowerCase()}${text.slice(1)}`;
      }
      const text = BY_ID[found.sentence].describe(found.values, ctx);
      // "The following turn, the target is stunned", but names keep their capital.
      const rest = /^(The|All|Harmful|Enemy) /.test(text) ? `${text.charAt(0).toLowerCase()}${text.slice(1)}` : text;
      if (found.condition) {
        // Area lines check each enemy's own health: "…are stunned for 1 turn if they have 50 health or less."
        if (found.condition.id.startsWith('target') && !['target-enemy', 'target-ally'].includes(found.condition.id) &&
          ['all-enemy', 'all-other-enemy'].includes(found.values.who)) {
          const id = found.condition.id;
          const test = id.endsWith('-has') ? `if they have ${ctx.statusName(found.condition.status)}`
            : id.endsWith('-lacks') ? `if they don't have ${ctx.statusName(found.condition.status)}`
              : `if they have ${id.endsWith('atMost') ? `${found.condition.health} health or less` : `more than ${found.condition.health} health`}`;
          return `${text.replace(/\.$/, '')} ${test}.`;
        }
        if (found.delayed) return `${cap(conditionText(found.condition, ctx))}, ${delayText(found.values.delay)}, ${rest}`;
        return `${cap(conditionText(found.condition, ctx))}, ${rest}`;
      }
      if (['counter', 'trap'].includes(found.sentence) && !found.delayed) return withFollowUps(text, effect, ctx);
      return found.delayed ? `${cap(delayText(found.values.delay))}, ${rest}` : text;
    }).filter(Boolean).join(' ');
  }

  // ------------------------------------------------------------- what happens to whoever sets it off
  // A counter or trap can do more to the enemy who sets it off than damage and a stun: freeze their
  // cooldowns, put a bleed on them, mark them for a later skill. Each is a line, kept in the
  // counter's "effects on whoever set it off", and lands on that enemy.
  const FOLLOW_KEY = 'counterEffectsToAttacker';
  const isCounterLine = effect => {
    const found = readEffect(effect);
    return Boolean(found && !found.delayed && ['counter', 'trap'].includes(found.sentence));
  };
  // Lines that can land on the enemy who set it off.
  function canFollowUp(sentenceId) {
    const sentence = BY_ID[sentenceId];
    if (!sentence || !canDelay(sentenceId) || sentence.fixedWho) return false;
    const who = sentence.fields.find(field => field.kind === 'who');
    if (!who || excludedWho(who).includes('target')) return false;
    // Only harm: damage, or a harmful status (a bleed, a stun, frozen cooldowns...).
    const sample = sentence.create({ ...defaults(sentenceId), who: 'target' }, { name: '', skills: [], stacks: [], statuses: [],
      skillName: id => id, stackName: id => id, statusName: id => id, newStatusId: id => id });
    return sample.type === 'damage' || (sample.type === 'apply_status' && Boolean(sample.metadata && sample.metadata.harmful));
  }
  // The follow-ups as lines: [{ sentence, values }], or null for one no line reads.
  function readFollowUps(effect) {
    const list = effect && effect.metadata && Array.isArray(effect.metadata[FOLLOW_KEY]) ? effect.metadata[FOLLOW_KEY] : [];
    return list.map(entry => {
      const found = entry && readEffect({ ...entry, scope: 'target' });
      return found && !found.delayed && !found.condition && canFollowUp(found.sentence) ? { sentence: found.sentence, values: found.values } : null;
    });
  }
  function addFollowUp(effect, sentenceId, ctx, values) {
    if (!isCounterLine(effect) || !canFollowUp(sentenceId)) return false;
    const before = counterTooltips(effect, ctx);
    const fresh = BY_ID[sentenceId].create({ ...defaults(sentenceId), ...(values || {}), who: 'target' }, ctx);
    const { scope, ...entry } = fresh;
    const metadata = effect.metadata;
    (metadata[FOLLOW_KEY] = Array.isArray(metadata[FOLLOW_KEY]) ? metadata[FOLLOW_KEY] : []).push(entry);
    refreshCounterTooltip(effect, ctx, before);
    return true;
  }
  function writeFollowUp(effect, index, change, ctx) {
    const list = effect && effect.metadata && effect.metadata[FOLLOW_KEY];
    const found = readFollowUps(effect)[index];
    if (!found) return false;
    const before = counterTooltips(effect, ctx);
    const view = { ...list[index], scope: 'target' };
    const values = { ...found.values, ...change, who: 'target' };
    BY_ID[found.sentence].write(view, values, found.values, ctx);
    const saved = list[index];
    const next = { ...view };
    if (saved.scope === undefined) delete next.scope;
    list[index] = next;
    refreshCounterTooltip(effect, ctx, before);
    return true;
  }
  function removeFollowUp(effect, index, ctx) {
    const list = effect && effect.metadata && effect.metadata[FOLLOW_KEY];
    if (!Array.isArray(list) || !list[index]) return false;
    const before = ctx ? counterTooltips(effect, ctx) : null;
    list.splice(index, 1);
    if (!list.length) delete effect.metadata[FOLLOW_KEY];
    if (before) refreshCounterTooltip(effect, ctx, before);
    return true;
  }
  // A line about "the target" retold about whoever set it off: "The target takes 10 damage" becomes
  // "they take 10 damage", "the team of the target loses" becomes "their team loses".
  const theyVerb = word => ({ is: 'are', has: 'have', was: 'were' }[word] ||
    (/ies$/.test(word) ? word.replace(/ies$/, 'y') : /(sh|ch|x|ss|z)es$/.test(word) ? word.replace(/es$/, '') : word.replace(/s$/, '')));
  function followUpLines(effect, ctx) {
    return readFollowUps(effect).filter(Boolean).map(found => {
      const line = BY_ID[found.sentence].describe(found.values, ctx)
        .replace(/^The target's /, 'their ')
        .replace(/^The target (\w+)/, (all, verb) => `they ${theyVerb(verb)}`)
        .replace(/the team of the target/g, 'their team')
        .replace(/the target's /g, 'their ')
        .replace(/the target/g, 'them')
        .replace(/\.$/, '');
      return line.charAt(0).toLowerCase() + line.slice(1);
    });
  }
  // "Whoever sets it off also: their cooldowns are frozen for 1 turn."
  function describeFollowUps(effect, ctx) {
    const lines = followUpLines(effect, ctx);
    return lines.length ? ` Whoever sets it off also: ${lines.join('; ')}.` : '';
  }
  // A counter's or trap's sentence with its follow-ups: when the follow-ups are all it does,
  // "they suffer nothing else" gives way to them.
  function withFollowUps(text, effect, ctx) {
    const lines = followUpLines(effect, ctx);
    if (!lines.length) return text;
    if (/,? and they suffer nothing else\./.test(text)) return text.replace(/,? and they suffer nothing else\./, `. Whoever sets it off: ${lines.join('; ')}.`);
    return `${text}${describeFollowUps(effect, ctx)}`;
  }
  // The tooltips the editor could have written for this counter or trap (without and with its
  // follow-ups), so a hand-written one is never replaced.
  function counterTooltips(effect, ctx) {
    const found = readEffect(effect);
    if (!found || found.delayed || !['counter', 'trap'].includes(found.sentence)) return [];
    const base = BY_ID[found.sentence].tooltip(found.values, ctx);
    return [base, withFollowUps(base, effect, ctx)];
  }
  function refreshCounterTooltip(effect, ctx, before) {
    const metadata = effect.metadata || {};
    if (metadata.tooltipText && !before.includes(metadata.tooltipText)) return;
    const now = counterTooltips(effect, ctx);
    if (now.length) metadata.tooltipText = now[1];
  }

  // ------------------------------------------------------------- status options
  // Switches for how a status behaves, shown on its line or card. Each is one engine setting
  // (the numbers it adds up are the status's own).
  const STATUS_OPTIONS = [
    { id: 'cleanse', label: "Can't be removed by effects that remove statuses", key: 'cannotBeCleansed' },
    { id: 'remove', label: "Can't be removed at all, not even by name", key: 'cannotBeRemoved' },
    { id: 'ignore', label: "Can't be ignored (effects that ignore harmful statuses still feel it)", key: 'cannotBeIgnored', harmfulOnly: true },
    { id: 'stack', label: 'Adds up when used again (its numbers add to the ones already there)', key: 'mergeNumericAddKeys', numbers: true },
    { id: 'single', label: 'Only on one enemy at a time (using it on a new enemy ends it on the old one)', key: 'uniqueEnemyMarkFromSource', enemyOnly: true },
    { id: 'healed', label: 'Ends when its holder is healed (a bleed)', key: 'endsWhenHealed', harmfulOnly: true },
    { id: 'shielded', label: 'Works only while its holder has destructible defense', key: 'activeOnlyWhileOwnerHasDestructibleDefense' },
    { id: 'used', label: 'Ends once its holder uses a skill (after that skill lands)', key: 'endsAfterOwnerUsesSkill' },
    { id: 'unbreakable', label: "Enemy effects can't destroy this destructible defense (damage still wears it down)", key: 'defenseCannotBeDestroyedByEnemies', defenseOnly: true },
  ];
  const givesDefense = metadata => metadata.destructibleDefensePoints !== undefined || metadata.destructibleDefenseFromHolderHealth === true ||
    Boolean(metadata.scaleFromHolderStatusMetadata);
  // The numbers a status carries that could add up: its own settings, not presentation or timing.
  function statusNumbers(effect) {
    const metadata = (effect && effect.metadata) || {};
    return Object.keys(metadata).filter(key => !KEEP.includes(key) && typeof metadata[key] === 'number' && metadata[key] > 0);
  }
  // The options that make sense for this status, each with whether it is on.
  function statusOptions(effect, onEnemy) {
    if (!effect || effect.type !== 'apply_status') return [];
    const metadata = effect.metadata || {};
    return STATUS_OPTIONS.filter(option => {
      if (option.harmfulOnly && !metadata.harmful) return false;
      if (option.defenseOnly && !givesDefense(metadata)) return false;
      if (option.enemyOnly && !(metadata.harmful && onEnemy)) return false;
      if (option.numbers && !statusNumbers(effect).length && !Array.isArray(metadata.mergeNumericAddKeys)) return false;
      return true;
    }).map(option => ({ id: option.id, label: option.label,
      on: option.numbers ? Array.isArray(metadata[option.key]) && metadata[option.key].length > 0 : metadata[option.key] === true }));
  }
  function setStatusOption(effect, id, on) {
    const option = STATUS_OPTIONS.find(entry => entry.id === id);
    if (!option || !effect || effect.type !== 'apply_status') return false;
    const metadata = effect.metadata || (effect.metadata = {});
    if (!on) { delete metadata[option.key]; return true; }
    if (option.numbers) {
      const keys = statusNumbers(effect);
      if (!keys.length) return false;
      metadata[option.key] = keys;
      // The tooltip shows the running total: "deals 5 additional damage" becomes a live number.
      if (!metadata.tooltipTextTemplate && typeof metadata.tooltipText === 'string') {
        let template = metadata.tooltipText;
        keys.forEach(key => { template = template.replace(new RegExp(`\\b${metadata[key]}\\b`), `{${key}}`); });
        if (template !== metadata.tooltipText) metadata.tooltipTextTemplate = template;
      }
    } else metadata[option.key] = true;
    return true;
  }

  // ------------------------------------------------------------- ongoing class
  // A skill with the Action or Control class ties the statuses it places to its user: Action and
  // Control statuses end when the user dies, and Control ones also when the user is stunned or the
  // target turns invulnerable. The engine reads that from each status's ongoingClass, so every
  // status such a skill places needs it.
  function expectedOngoingClass(skill) {
    const classes = ((skill && skill.classes) || []).map(entry => String(entry).trim().toLowerCase());
    return classes.includes('action') ? 'action' : classes.includes('control') ? 'control' : null;
  }
  const lastingStatus = effect => effect && effect.type === 'apply_status' && effect.metadata &&
    ((Number(effect.duration) || 0) >= 1 || effect.metadata.infiniteDuration);
  // Sets the ongoing class on the skill's statuses that are missing it. Returns how many changed.
  function syncOngoingClass(skill) {
    const expected = expectedOngoingClass(skill);
    if (!expected) return 0;
    let changed = 0;
    ((skill && skill.effects) || []).forEach(effect => {
      if (!lastingStatus(effect) || effect.metadata.ongoingClass === expected) return;
      effect.metadata.ongoingClass = expected;
      changed += 1;
    });
    return changed;
  }
  // The statuses of a skill whose ongoing class doesn't match the skill's Action or Control class.
  function ongoingClassProblems(skill) {
    const expected = expectedOngoingClass(skill);
    if (!expected) return [];
    return ((skill && skill.effects) || []).filter(effect => lastingStatus(effect) && effect.metadata.ongoingClass !== expected)
      .map(effect => ({ statusId: effect.statusId, expected, found: effect.metadata.ongoingClass || null }));
  }

  return { SENTENCES, BY_ID, WHO, DELAYS, CONDITIONS, readEffect, readCondition, setCondition, writeLine, setDelay, canDelay, isInvisible, setInvisible, excludedWho,
    TRIGGER_EVENTS, TRIGGER_TARGETS, canTrigger, triggerTargets, readTrigger, createTrigger, writeTrigger,
    defaults, contextFor, describeSkill, stackKey, stackLabel, readQuest, writeQuest, QUEST_EVENTS, QUEST_GOALS, CLASS_CHOICES,
    syncOngoingClass, ongoingClassProblems, refreshTemplatedTooltips, statusOptions, setStatusOption, landsOnEnemy,
    canFollowUp, readFollowUps, addFollowUp, writeFollowUp, removeFollowUp, describeFollowUps, counterTooltips,
    readStatusCard, writeCardPart, cardAddable, addCardPart, removeCardPart, describeCard, renderTemplate, PRESENTATION_KEYS: KEEP };
});
