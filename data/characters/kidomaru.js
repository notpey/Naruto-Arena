module.exports = {
    "id": "kidomaru",
    "characterId": "kidomaru",
    "name": "Kidōmaru",
    "facePicture": "https://i.imgur.com/XhUrHnJ.png",
    "characterdeescription": "A member of the Sound Five, Kidoumaru resembles a spider in both appearance and fighting style. Kidoumaru is able to trap enemies in his web while assaulting them from afar with both spiders and powerful arrows.",
    "skills": [
        {
            "id": "kidomaru-golden-boomerangs",
            "name": "Golden Boomerangs",
            "skillimage": "https://i.imgur.com/brlvcAM.png",
            "skilldescription": "Kidōmaru deals 20 physical damage to an enemy. For 1 turn, any skill they use will have +1 cooldown.",
            "energy": [
                "Bloodline"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 20,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_golden_boomerangs_cooldownpenalty",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "usedSkillCooldownIncrease": 1,
                        "tooltipText": "Any skill this character uses has its cooldown increased by 1."
                    }
                }
            ]
        },
        {
            "id": "kidomaru-summoning-kyodaigumo",
            "name": "Summoning: Kyodaigumo",
            "skillimage": "https://i.imgur.com/U8Gbi7x.png",
            "skilldescription": "Kidōmaru gains 10 permanent damage reduction. For the rest of the game, each turn, he will use Tangled Trap and Golden Kunai Trap on random enemies. This skill becomes Rain of Spiders after use and ends if Kidōmaru dies.",
            "energy": [
                "Ninjutsu",
                "Random"
            ],
            "target": "self-and-all-enemies",
            "cooldown": 0,
            "classes": [],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_summoning_kyodaigumo_reduction",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "damageReductionFlat": 10,
                        "tooltipText": "This character has 10 damage reduction."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_summoning_kyodaigumo_transform",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "kidomaru-summoning-kyodaigumo": "kidomaru-rain-of-spiders"
                        },
                        "tooltipText": "Summoning: Kyodaigumo becomes Rain of Spiders."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_summoning_kyodaigumo_spiders",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "removeOnSourceDeath": true,
                        "cannotBeCleansed": true,
                        "tooltipText": "Each turn, Kidōmaru uses Tangled Trap and Golden Kunai Trap on random enemies: one deals 15 less non-affliction damage and has its cooldowns increased by 1 for 1 turn; the other takes 20 damage and has its cooldowns frozen if they use a skill.",
                        "rules": [
                            {
                                "when": {
                                    "event": "turnEnds"
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "kidomaru_kyodaigumo_tangled_trap",
                                        "duration": 1,
                                        "on": "randomEnemy",
                                        "fresh": true,
                                        "metadata": {
                                            "harmful": true,
                                            "turnDurationAnchor": "source_turn",
                                            "invisible": true,
                                            "hideTooltipFromUnitOwner": true,
                                            "usedSkillCooldownIncrease": 1,
                                            "nonAfflictionDamageDebuffFlat": 15,
                                            "tooltipText": "This character deals 15 less non-affliction damage, and any skill they use has its cooldown increased by 1.",
                                            "rules": [
                                                {
                                                    "when": {
                                                        "event": "ownerUsesSkill"
                                                    },
                                                    "do": [
                                                        {
                                                            "type": "apply_status",
                                                            "statusId": "kidomaru_trap_sprung",
                                                            "duration": 1,
                                                            "metadata": {
                                                                "harmful": true,
                                                                "turnDurationAnchor": "source_turn",
                                                                "invisible": true,
                                                                "hideTooltipFromUnitOwner": true,
                                                                "tooltipText": "This character set off one of Kidōmaru's traps: Spider War Bow: Terrible Split deals 10 more damage to them."
                                                            },
                                                            "on": "owner"
                                                        }
                                                    ]
                                                }
                                            ]
                                        }
                                    }
                                ]
                            },
                            {
                                "when": {
                                    "event": "turnEnds"
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "kidomaru_kyodaigumo_golden_kunai_trap",
                                        "duration": 1,
                                        "metadata": {
                                            "harmful": true,
                                            "hideTooltipFromUnitOwner": true,
                                            "turnDurationAnchor": "source_turn",
                                            "triggerOnEnemyHarmfulSkill": true,
                                            "triggerOnlyOnOwnerSkillUse": true,
                                            "triggerOnOwnerHelpfulSkill": true,
                                            "counterDamageAttributedToStatusSource": true,
                                            "counterCancelsSkill": false,
                                            "counterDamage": 20,
                                            "tooltipText": "If this character uses any skill, it still works, they take 20 damage, and their cooldowns are frozen for 1 turn.",
                                            "counterEffectsToAttacker": [
                                                {
                                                    "type": "apply_status",
                                                    "statusId": "kidomaru_golden_kunai_trap_freezecooldowns_on_trigger",
                                                    "duration": 1,
                                                    "metadata": {
                                                        "harmful": true,
                                                        "turnDurationAnchor": "source_turn",
                                                        "freezeCooldowns": true,
                                                        "tooltipText": "This character's cooldowns are frozen: they don't count down."
                                                    }
                                                },
                                                {
                                                    "type": "apply_status",
                                                    "statusId": "kidomaru_trap_sprung",
                                                    "duration": 1,
                                                    "metadata": {
                                                        "harmful": true,
                                                        "turnDurationAnchor": "source_turn",
                                                        "invisible": true,
                                                        "hideTooltipFromUnitOwner": true,
                                                        "tooltipText": "This character set off one of Kidōmaru's traps: Spider War Bow: Terrible Split deals 10 more damage to them."
                                                    }
                                                }
                                            ],
                                            "invisible": true
                                        },
                                        "on": "randomEnemy",
                                        "fresh": true
                                    }
                                ]
                            }
                        ]
                    }
                }
            ]
        },
        {
            "id": "kidomaru-tangled-trap",
            "name": "Tangled Trap",
            "skillimage": "https://i.imgur.com/gJH0Dqh.png",
            "skilldescription": "Target an enemy for 1 turn, invisible to them. This turn, they will deal 15 less non-affliction damage and any skill they use will have +1 cooldown. This skill becomes Golden Kunai Trap after use.",
            "energy": [
                "Ninjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_tangled_trap_transform",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "kidomaru-tangled-trap": "kidomaru-golden-kunai-trap"
                        },
                        "tooltipText": "Tangled Trap becomes Golden Kunai Trap.",
                        "invisible": true,
                        "hideTooltipFromEnemy": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_tangled_trap_cooldownpenalty",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "usedSkillCooldownIncrease": 1,
                        "tooltipText": "Any skill this character uses has its cooldown increased by 1.",
                        "invisible": true,
                        "hideTooltipFromUnitOwner": true,
                        "rules": [
                            {
                                "when": {
                                    "event": "ownerUsesSkill"
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "kidomaru_trap_sprung",
                                        "duration": 1,
                                        "metadata": {
                                            "harmful": true,
                                            "turnDurationAnchor": "source_turn",
                                            "invisible": true,
                                            "hideTooltipFromUnitOwner": true,
                                            "tooltipText": "This character set off one of Kidōmaru's traps: Spider War Bow: Terrible Split deals 10 more damage to them."
                                        },
                                        "on": "owner"
                                    }
                                ]
                            }
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_tangled_trap_weaken",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character deals 15 less non-affliction damage.",
                        "nonAfflictionDamageDebuffFlat": 15,
                        "invisible": true,
                        "hideTooltipFromUnitOwner": true
                    }
                }
            ]
        },
        {
            "id": "kidomaru-golden-armor",
            "name": "Golden Armor",
            "skillimage": "https://i.imgur.com/4rPvLUo.png",
            "skilldescription": "Kidōmaru becomes invulnerable for 1 turn.",
            "energy": [
                "Random"
            ],
            "target": "self",
            "cooldown": 4,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_golden_armor_invulnerable",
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
            "id": "kidomaru-spider-war-bow-terrible-split",
            "name": "Spider War Bow: Terrible Split",
            "skillimage": "https://i.imgur.com/5e3KVQ9.png",
            "skilldescription": "Kidōmaru deals 45 piercing physical damage to an enemy. This damage is increased by 10 if the target triggered Tangled Trap or Golden Kunai Trap last turn. This skill ignores counters, reflects, and invulnerability. If this skill kills, its cooldown is refreshed.",
            "energy": [
                "Bloodline",
                "Ninjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 1,
            "classes": [
                "Physical",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 45,
                    "scope": "target",
                    "metadata": {
                        "ignoreDamageReduction": true
                    }
                },
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "target",
                    "metadata": {
                        "ignoreDamageReduction": true
                    },
                    "condition": {
                        "scope": "target",
                        "statusId": "kidomaru_trap_sprung"
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "cannotBeCountered": true,
            "ignoreInvulnerability": true
        },
        {
            "id": "kidomaru-rain-of-spiders",
            "name": "Rain of Spiders",
            "skillimage": "https://i.imgur.com/IaoQ5Il.png",
            "skilldescription": "Affect all enemies with Tangled Trap and Golden Kunai Trap for 1 turn, invisible to them.",
            "energy": [
                "Ninjutsu"
            ],
            "target": "all-enemy",
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_rain_of_spiders_cooldownpenalty",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "usedSkillCooldownIncrease": 1,
                        "tooltipText": "Any skill this character uses has its cooldown increased by 1.",
                        "invisible": true,
                        "hideTooltipFromUnitOwner": true,
                        "rules": [
                            {
                                "when": {
                                    "event": "ownerUsesSkill"
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "kidomaru_trap_sprung",
                                        "duration": 1,
                                        "metadata": {
                                            "harmful": true,
                                            "turnDurationAnchor": "source_turn",
                                            "invisible": true,
                                            "hideTooltipFromUnitOwner": true,
                                            "tooltipText": "This character set off one of Kidōmaru's traps: Spider War Bow: Terrible Split deals 10 more damage to them."
                                        },
                                        "on": "owner"
                                    }
                                ]
                            }
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_rain_of_spiders_weaken",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character deals 15 less non-affliction damage.",
                        "nonAfflictionDamageDebuffFlat": 15,
                        "invisible": true,
                        "hideTooltipFromUnitOwner": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_rain_of_spiders_trap",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "hideTooltipFromUnitOwner": true,
                        "turnDurationAnchor": "source_turn",
                        "triggerOnEnemyHarmfulSkill": true,
                        "triggerOnlyOnOwnerSkillUse": true,
                        "triggerOnOwnerHelpfulSkill": true,
                        "counterDamageAttributedToStatusSource": true,
                        "counterCancelsSkill": false,
                        "counterDamage": 20,
                        "tooltipText": "If this character uses any skill, it still works, they take 20 damage, and their cooldowns are frozen for 1 turn.",
                        "counterEffectsToAttacker": [
                            {
                                "type": "apply_status",
                                "statusId": "kidomaru_rain_of_spiders_freezecooldowns",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "freezeCooldowns": true,
                                    "tooltipText": "This character's cooldowns are frozen: they don't count down."
                                }
                            },
                            {
                                "type": "apply_status",
                                "statusId": "kidomaru_trap_sprung",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "invisible": true,
                                    "hideTooltipFromUnitOwner": true,
                                    "tooltipText": "This character set off one of Kidōmaru's traps: Spider War Bow: Terrible Split deals 10 more damage to them."
                                }
                            }
                        ],
                        "invisible": true
                    }
                }
            ],
            "hiddenFromSelectionViewer": true
        },
        {
            "id": "kidomaru-golden-kunai-trap",
            "name": "Golden Kunai Trap",
            "skillimage": "https://i.imgur.com/OLcba4o.png",
            "skilldescription": "Target an enemy for 1 turn, invisible to them. If they use a skill this turn, they will take 20 piercing physical* damage and have their cooldowns paralyzed. This skill becomes Tangled Trap after use.",
            "energy": [
                "Ninjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Strategic",
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kidomaru_golden_kunai_trap_trap",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "hideTooltipFromUnitOwner": true,
                        "turnDurationAnchor": "source_turn",
                        "triggerOnEnemyHarmfulSkill": true,
                        "triggerOnlyOnOwnerSkillUse": true,
                        "triggerOnOwnerHelpfulSkill": true,
                        "counterDamageAttributedToStatusSource": true,
                        "counterCancelsSkill": false,
                        "counterDamage": 20,
                        "tooltipText": "If this character uses any skill, it still works, they take 20 damage, and their cooldowns are frozen for 1 turn.",
                        "counterEffectsToAttacker": [
                            {
                                "type": "apply_status",
                                "statusId": "kidomaru_golden_kunai_trap_freezecooldowns_on_trigger",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "freezeCooldowns": true,
                                    "tooltipText": "This character's cooldowns are frozen: they don't count down."
                                }
                            },
                            {
                                "type": "apply_status",
                                "statusId": "kidomaru_trap_sprung",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "invisible": true,
                                    "hideTooltipFromUnitOwner": true,
                                    "tooltipText": "This character set off one of Kidōmaru's traps: Spider War Bow: Terrible Split deals 10 more damage to them."
                                }
                            }
                        ]
                    }
                },
                {
                    "type": "remove_status",
                    "statusId": "kidomaru_tangled_trap_transform",
                    "scope": "self"
                }
            ],
            "hiddenFromSelectionViewer": true
        }
    ],
    "passive": {
        "name": "Cursed Seal: Kidōmaru",
        "icon": "https://i.imgur.com/S3ZxRAd.png",
        "description": "Quest: Your team has increased or paralyzed 5 enemy cooldowns.\nReward: Golden Boomerangs becomes Spider War Bow: Terrible Split.",
        "awakening": {
            "statusId": "kidomaru_cursed_seal_kid_maru_awakened",
            "progressTooltipTextTemplate": "Quest: reach 5 progress (progress comes for each time Kidōmaru's team increases or freezes an enemy cooldown). Progress: {awakeningProgress}/5.\n\nReward: Kidōmaru Golden Boomerangs becomes Spider War Bow: Terrible Split and changes appearance.",
            "completedTooltipText": "Cursed Seal: Kidōmaru is complete. Kidōmaru Golden Boomerangs becomes Spider War Bow: Terrible Split and changes appearance.",
            "metadata": {
                "helpful": true,
                "permanent": true,
                "cannotBeCleansed": true,
                "skillReplacements": {
                    "kidomaru-golden-boomerangs": "kidomaru-spider-war-bow-terrible-split"
                },
                "facePictureOverride": "https://i.imgur.com/GD0kyk7.png"
            },
            "progressGoal": 5,
            "progressEvents": [
                {
                    "when": {
                        "event": "cooldownIncreased",
                        "whose": "team"
                    },
                    "amount": 1,
                    "perEventAmount": true
                }
            ]
        },
        "rules": [
            {
                "when": {
                    "event": "ownerKills",
                    "relation": "enemy",
                    "skillIds": [
                        "kidomaru-spider-war-bow-terrible-split"
                    ]
                },
                "do": [
                    {
                        "type": "clear_cooldown",
                        "skillIds": [
                            "kidomaru-spider-war-bow-terrible-split"
                        ],
                        "on": "owner"
                    }
                ]
            }
        ]
    },
    "requiredMissionId": "the-search-for-kidomaru"
};
