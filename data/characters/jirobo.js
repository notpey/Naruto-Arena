module.exports = {
    "id": "jirobo",
    "characterId": "jirobo",
    "name": "Jirōbō",
    "facePicture": "https://i.imgur.com/oyKq2tS.png",
    "characterdeescription": "A member of the Sound Five, Jiroubou is the largest member of the team, and while he appears calm, is actually arrogant and easy to anger. Jiroubou uses his fists to attack his enemies or can manipulate the battleground around him.",
    "skills": [
        {
            "id": "jirobo-arhat-fist",
            "name": "Arhat Fist",
            "skillimage": "https://i.imgur.com/NE4fPYa.png",
            "skilldescription": "Jirōbō destroys an enemy's destructible defense and deals 30 physical damage to them. Next turn, Earth Mausoleum Dumpling will deal 10 extra physical damage.",
            "energy": [
                "Taijutsu",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "destroy_destructible_defense",
                    "scope": "target"
                },
                {
                    "type": "damage",
                    "amount": 30,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "jirobo_arhat_fist_skillboost",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillDamageBonuses": {
                            "jirobo-earth-mausoleum-dumpling": 10
                        },
                        "tooltipText": "Earth Mausoleum Dumpling deals 10 additional damage."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "jirobo_arhat_fist_skillcost",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "randomCostReductionForSkillIds": {
                            "jirobo-earth-mausoleum-dumpling": 1
                        },
                        "tooltipText": "Earth Mausoleum Dumpling costs 1 less random chakra."
                    },
                    "condition": {
                        "scope": "self",
                        "statusId": "jirobo_cursed_seal_jir_b_awakened"
                    }
                }
            ]
        },
        {
            "id": "jirobo-earth-mausoleum-dumpling",
            "name": "Earth Mausoleum Dumpling",
            "skillimage": "https://i.imgur.com/2TeUNb7.png",
            "skilldescription": "Jirōbō deals 20 physical damage to all enemies. Next turn, Arhat Fist will deal 10 extra physical damage.",
            "energy": [
                "Taijutsu",
                "Random"
            ],
            "target": "all-enemy",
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
                    "statusId": "jirobo_earth_mausoleum_dumpling_skillboost",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillDamageBonuses": {
                            "jirobo-arhat-fist": 10
                        },
                        "tooltipText": "Arhat Fist deals 10 additional damage."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "jirobo_earth_mausoleum_dumpling_skillcost",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "randomCostReductionForSkillIds": {
                            "jirobo-arhat-fist": 1
                        },
                        "tooltipText": "Arhat Fist costs 1 less random chakra."
                    },
                    "condition": {
                        "scope": "self",
                        "statusId": "jirobo_cursed_seal_jir_b_awakened"
                    }
                }
            ]
        },
        {
            "id": "jirobo-earth-prison-of-magnificent-nothingness",
            "name": "Earth Prison of Magnificent Nothingness",
            "skillimage": "https://i.imgur.com/GUMHHRA.png",
            "skilldescription": "Jirōbō gains 50 destructible defense and targets one enemy. Until the defense is destroyed or Jirōbō dies, that enemy will deal 10 less non-affliction damage and will have a chakra stolen each turn. After the first turn, each turn that this skill is active will also increase Jirōbō's damage by 5 permanently. Jirōbō may not use other skills while in effect.",
            "energy": [
                "Ninjutsu",
                "Ninjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 6,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "jirobo_earth_prison_of_magnificent_nothingness_defense",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 50 destructible defense. While it lasts, Jirōbō's damage increases by 5 each turn, permanently.",
                        "destructibleDefensePoints": 50,
                        "rules": [
                            {
                                "when": {
                                    "event": "turnEnds"
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "jirobo_earth_prison_growth",
                                        "duration": 99,
                                        "on": "owner",
                                        "metadata": {
                                            "helpful": true,
                                            "damageBonusFlat": 5,
                                            "mergeNumericAddKeys": [
                                                "damageBonusFlat"
                                            ],
                                            "cannotBeCleansed": true,
                                            "tooltipTextTemplate": "This character deals {damageBonusFlat} additional damage.",
                                            "tooltipText": "This character deals 5 additional damage."
                                        }
                                    }
                                ]
                            }
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "jirobo_earth_prison_of_magnificent_nothingness_stealchakraeachturn",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "Each turn, 1 random chakra is stolen from this character's team.",
                        "turnEndDrainRandomToSource": 1,
                        "triggerOnApply": true,
                        "endsWithCasterStatusId": "jirobo_earth_prison_of_magnificent_nothingness_defense"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "jirobo_earth_prison_of_magnificent_nothingness_lockskills",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "cannotBeCleansed": true,
                        "tooltipText": "This character cannot use Arhat Fist, Earth Mausoleum Dumpling and Terra Shield.",
                        "cannotUseSkillIndices": [
                            0,
                            1,
                            3
                        ],
                        "endsWithCasterStatusId": "jirobo_earth_prison_of_magnificent_nothingness_defense"
                    },
                    "condition": {
                        "scope": "self",
                        "missingStatusId": "jirobo_cursed_seal_jir_b_awakened"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "jirobo_earth_prison_of_magnificent_nothingness_classboost",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character's Physical skills deal 10 less damage.",
                        "endsWithCasterStatusId": "jirobo_earth_prison_of_magnificent_nothingness_defense",
                        "damageDebuffBySkillClass": {
                            "Physical": 10
                        }
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "jirobo_earth_prison_of_magnificent_nothingness_classboost_2",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character's Chakra skills deal 10 less damage.",
                        "damageDebuffBySkillClass": {
                            "Chakra": 10
                        },
                        "endsWithCasterStatusId": "jirobo_earth_prison_of_magnificent_nothingness_defense"
                    }
                }
            ],
            "actorCondition": {
                "missingStatusId": "jirobo_earth_prison_of_magnificent_nothingness_defense"
            }
        },
        {
            "id": "jirobo-terra-shield",
            "name": "Terra Shield",
            "skillimage": "https://i.imgur.com/xbyBzLp.png",
            "skilldescription": "Jirōbō becomes invulnerable for 1 turn.",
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
                    "statusId": "jirobo_terra_shield_invulnerable",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "This character is invulnerable."
                    }
                }
            ]
        }
    ],
    "passive": {
        "name": "Cursed Seal: Jirōbō",
        "icon": "https://i.imgur.com/TrBB16f.png",
        "description": "Quest: Your team has removed or stolen 5 enemy chakra.\nReward: Arhat Fist and Earth Mausoleum Dumpling will reduce each other's cost by 1 random chakra for 1 turn when used, and they will be enabled during Earth Prison of Magnificent Nothingness.",
        "awakening": {
            "statusId": "jirobo_cursed_seal_jir_b_awakened",
            "progressTooltipTextTemplate": "Quest: reach 5 progress (progress comes for each time Jirōbō's team removes or steals an enemy chakra). Progress: {awakeningProgress}/5.\n\nReward: Jirōbō changes appearance.",
            "completedTooltipText": "Cursed Seal: Jirōbō is complete. Jirōbō changes appearance.",
            "metadata": {
                "helpful": true,
                "permanent": true,
                "cannotBeCleansed": true,
                "facePictureOverride": "https://i.imgur.com/GCECuAB.png"
            },
            "progressGoal": 5,
            "progressEvents": [
                {
                    "when": {
                        "event": "chakraRemoved",
                        "whose": "team"
                    },
                    "amount": 1,
                    "perEventAmount": true
                }
            ]
        }
    }
};
