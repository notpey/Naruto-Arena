module.exports = {
    "id": "kimimaro",
    "characterId": "kimimaro",
    "name": "Kimimaro",
    "facePicture": "https://i.imgur.com/oC5Q8hX.png",
    "characterdeescription": "A member of the Sound Five, Kimimaro was the leader, and the strongest of the team before his illness. Kimimaro's bloodline grants him unstoppable offensive power, however, his illness is slowly killing him, giving him precious little time.",
    "skills": [
        {
            "id": "kimimaro-bone-sword",
            "name": "Bone Sword",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-123-the-leaf_s-handsome-devil_/cap_10-09_ccb9.jpg",
            "skilldescription": "Kimimaro deals 25 physical damage to an enemy, ignoring counters and reflects. Kimimaro also takes 5 affliction* damage.",
            "energy": [
                "Taijutsu"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Affliction*",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 25,
                    "scope": "target"
                },
                {
                    "type": "damage",
                    "amount": 5,
                    "scope": "self",
                    "metadata": {
                        "afflictionDamage": true,
                        "exactSelfDamage": true
                    }
                }
            ],
            "cannotBeCountered": true
        },
        {
            "id": "kimimaro-dance-of-the-camellia",
            "name": "Dance of the Camellia",
            "skillimage": "https://i.imgur.com/xC8MDIQ.png",
            "skilldescription": "The following turn, Kimimaro will deal 10 physical damage to all enemies and will become invulnerable to physical skills for 1 turn, invisible to them. During this time, all physical skill used on him will be countered and the countered enemies will take 10 physical damage. Kimimaro takes 10 affliction* damage when this skill ends. This skill cannot be countered or reflected and ends if he dies.",
            "energy": [
                "Bloodline"
            ],
            "target": "all-enemy",
            "cooldown": 2,
            "classes": [
                "Physical",
                "Affliction*",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_dance_of_the_camellia_later",
                    "duration": 1,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The following turn: Kimimaro deals 10 damage to all enemies.",
                        "onExpireEffects": [
                            {
                                "type": "damage",
                                "amount": 10,
                                "metadata": {
                                    "sourceDamageBonuses": true
                                }
                            }
                        ],
                        "invisible": true,
                        "hideTooltipFromUnitOwner": true,
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_dance_of_the_camellia_later_2",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "The following turn: Kimimaro becomes invulnerable to Physical skills for 1 turn.",
                        "onExpireEffects": [
                            {
                                "type": "apply_status",
                                "statusId": "kimimaro_dance_of_the_camellia_invulnerable",
                                "duration": 1,
                                "metadata": {
                                    "helpful": true,
                                    "tooltipText": "This character is invulnerable to Physical skills.",
                                    "invulnerableToSkillClasses": [
                                        "Physical"
                                    ]
                                }
                            }
                        ],
                        "invisible": true,
                        "hideTooltipFromEnemy": true,
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_dance_of_the_camellia_counter",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "hideTooltipFromEnemy": true,
                        "triggerOnEnemyHarmfulSkill": true,
                        "counterCancelsSkill": true,
                        "triggerOnEnemyHarmfulSkillClassesAny": [
                            "Physical"
                        ],
                        "trapReappliesSelf": true,
                        "counterDamage": 10,
                        "tooltipText": "The first enemy to use a harmful Physical skill on this character is countered: their skill is cancelled, and they take 10 damage. It keeps working after it goes off.",
                        "invisible": true,
                        "removeOnSourceDeath": true
                    }
                }
            ],
            "cannotBeCountered": true
        },
        {
            "id": "kimimaro-harden-bones",
            "name": "Harden Bones",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-124-the-beast-within/cap_12-02_bac9.jpg",
            "skilldescription": "Kimimaro gains 5 permanent destructible defense. Permanently, his physical damage will be increased by 5.",
            "energy": [
                "Random"
            ],
            "target": "self",
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_harden_bones_boost",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "damageBonusFlat": 5,
                        "tooltipText": "This character deals 5 additional damage.",
                        "mergeNumericAddKeys": [
                            "damageBonusFlat"
                        ],
                        "tooltipTextTemplate": "This character deals {damageBonusFlat} additional damage."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_harden_bones_defense",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 5 destructible defense.",
                        "destructibleDefensePoints": 5,
                        "mergeNumericAddKeys": [
                            "destructibleDefensePoints"
                        ],
                        "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense."
                    }
                }
            ]
        },
        {
            "id": "kimimaro-ribcage-defense",
            "name": "Ribcage Defense",
            "skillimage": "https://i.imgur.com/NgObkLl.png",
            "skilldescription": "Kimimaro becomes invulnerable for 1 turn.",
            "energy": [
                "Random"
            ],
            "target": "self",
            "cooldown": 4,
            "classes": [
                "Instant",
                "Strategic"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_ribcage_defense_invulnerable",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "This character is invulnerable."
                    }
                }
            ]
        },
        {
            "id": "kimimaro-spine-whip-blade",
            "name": "Spine Whip-Blade",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-127-vengeful-strike_-the-bracken-dance/cap_00-04-13_e700.jpg",
            "skilldescription": "Kimimaro deals 25 physical damage to an enemy, which cannot be countered or reflected and ignores invulnerability. If the target is affected by any form of defense (damage reduction, destructible defense, invulnerability, counters, reflects), this skill also stuns their physical skills for 1 turn. Kimimaro takes 5 affliction* damage.",
            "energy": [
                "Taijutsu"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Affliction",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 25,
                    "scope": "target"
                },
                {
                    "type": "damage",
                    "amount": 5,
                    "scope": "self",
                    "metadata": {
                        "afflictionDamage": true,
                        "exactSelfDamage": true
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "cannotBeCountered": true
        },
        {
            "id": "kimimaro-dance-of-the-seedling-fern",
            "name": "Dance of the Seedling Fern",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-127-vengeful-strike_-the-bracken-dance/cap_00-13-02_401d.jpg",
            "skilldescription": "The following turn, all enemies will take 30 physical damage and deal 30 less non-affliction damage for 1 turn, invisible to them. During this time, all physical skills used on Kimimaro will be countered and the countered enemies will also have their physical and strategic skills stunned by this skill for 1 turn. When this skill ends, Kimimaro takes 30 affliction damage. This skill cannot be countered or reflected and ends if he dies.",
            "energy": [
                "Bloodline",
                "Random"
            ],
            "target": "self-and-all-enemies",
            "cooldown": 2,
            "classes": [
                "Physical",
                "Affliction",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_dance_of_the_seedling_fern_later",
                    "duration": 1,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The following turn: Kimimaro deals 30 damage to all enemies.",
                        "onExpireEffects": [
                            {
                                "type": "damage",
                                "amount": 30,
                                "metadata": {
                                    "sourceDamageBonuses": true
                                }
                            }
                        ],
                        "invisible": true,
                        "hideTooltipFromUnitOwner": true,
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_dance_of_the_seedling_fern_later_2",
                    "duration": 1,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The following turn: All enemies deal 30 less non-affliction damage for 1 turn.",
                        "onExpireEffects": [
                            {
                                "type": "apply_status",
                                "statusId": "kimimaro_dance_of_the_seedling_fern_weaken",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "tooltipText": "This character deals 30 less non-affliction damage.",
                                    "nonAfflictionDamageDebuffFlat": 30
                                }
                            }
                        ],
                        "invisible": true,
                        "hideTooltipFromUnitOwner": true,
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_dance_of_the_seedling_fern_counter",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "hideTooltipFromEnemy": true,
                        "triggerOnEnemyHarmfulSkill": true,
                        "counterCancelsSkill": true,
                        "triggerOnEnemyHarmfulSkillClassesAny": [
                            "Physical"
                        ],
                        "trapReappliesSelf": true,
                        "tooltipText": "Every enemy who uses a harmful Physical skill on this character is countered: their skill is cancelled, and their Physical and Strategic skills are stunned for 1 turn.",
                        "invisible": true,
                        "removeOnSourceDeath": true,
                        "counterStatusId": "kimimaro_dance_of_the_seedling_fern_counter_stun",
                        "counterStatusDuration": 1,
                        "counterStatusMetadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "strategic"
                            ],
                            "tooltipText": "This character's Physical and Strategic skills are stunned."
                        }
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_dance_of_the_seedling_fern_later_3",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "harmful": true,
                        "tooltipText": "The following turn: Kimimaro takes 30 affliction damage.",
                        "onExpireEffects": [
                            {
                                "type": "damage",
                                "amount": 30,
                                "metadata": {
                                    "afflictionDamage": true,
                                    "exactSelfDamage": true,
                                    "sourceDamageBonuses": true
                                }
                            }
                        ],
                        "invisible": true,
                        "hideTooltipFromEnemy": true
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "cannotBeCountered": true
        },
        {
            "id": "kimimaro-dance-of-the-clematis",
            "name": "Dance of the Clematis",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-127-vengeful-strike_-the-bracken-dance/cap_00-04-34_45c1.jpg",
            "skilldescription": "Kimimaro destroys an enemy's destructible defense and deals 40 piercing physical damage to them. This skill cannot be countered or reflected and ignores invulnerability. Kimimaro takes 10 affliction* damage.",
            "energy": [
                "Taijutsu",
                "Bloodline"
            ],
            "target": "single-enemy",
            "cooldown": 1,
            "classes": [
                "Physical",
                "Affliction",
                "Instant"
            ],
            "effects": [
                {
                    "type": "destroy_destructible_defense",
                    "scope": "target"
                },
                {
                    "type": "damage",
                    "amount": 40,
                    "scope": "target"
                },
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "self",
                    "metadata": {
                        "afflictionDamage": true,
                        "exactSelfDamage": true
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "ignoreInvulnerability": true,
            "cannotBeCountered": true
        },
        {
            "id": "kimimaro-cursed-seal-agility",
            "name": "Cursed Seal Agility",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-126-showdown-gaara-vs-kimimaro_/cap_21-03_853f.jpg",
            "skilldescription": "Kimimaro becomes invulnerable for 1 turn.",
            "energy": [
                "Random"
            ],
            "target": "self",
            "cooldown": 4,
            "classes": [
                "Instant",
                "Strategic"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kimimaro_cursed_seal_agility_invulnerable",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "This character is invulnerable."
                    }
                }
            ],
            "hiddenFromSelectionViewer": true
        }
    ],
    "passive": {
        "name": "Cursed Seal: Kimimaro",
        "icon": "https://i.imgur.com/4WzgpiG.png",
        "description": "Quest: Your team has successfully become invulnerable or countered enemy skills 5 times.\nReward: Kimimaro's skills are replaced by stronger versions of themselves.",
        "awakening": {
            "statusId": "kimimaro_cursed_seal_kimimaro_awakened",
            "progressTooltipTextTemplate": "Quest: reach 5 progress (progress comes each time Kimimaro's team counters an enemy skill or each time Kimimaro's team becomes invulnerable). Progress: {awakeningProgress}/5.\n\nReward: Kimimaro Bone Sword becomes Spine Whip-Blade, Dance of the Camellia becomes Dance of the Seedling Fern, Harden Bones becomes Dance of the Clematis, Ribcage Defense becomes Cursed Seal Agility and changes appearance.",
            "completedTooltipText": "Cursed Seal: Kimimaro is complete. Kimimaro Bone Sword becomes Spine Whip-Blade, Dance of the Camellia becomes Dance of the Seedling Fern, Harden Bones becomes Dance of the Clematis, Ribcage Defense becomes Cursed Seal Agility and changes appearance.",
            "metadata": {
                "helpful": true,
                "permanent": true,
                "cannotBeCleansed": true,
                "skillReplacements": {
                    "kimimaro-bone-sword": "kimimaro-spine-whip-blade",
                    "kimimaro-dance-of-the-camellia": "kimimaro-dance-of-the-seedling-fern",
                    "kimimaro-harden-bones": "kimimaro-dance-of-the-clematis",
                    "kimimaro-ribcage-defense": "kimimaro-cursed-seal-agility"
                },
                "facePictureOverride": "https://i.imgur.com/YXkiHHF.png"
            },
            "progressGoal": 5,
            "progressEvents": [
                {
                    "when": {
                        "event": "counterSucceeds",
                        "whose": "team"
                    },
                    "amount": 1
                },
                {
                    "when": {
                        "event": "becomesInvulnerable",
                        "whose": "team"
                    },
                    "amount": 1
                }
            ]
        }
    },
    "requiredMissionId": "the-search-for-kimimaro"
};
