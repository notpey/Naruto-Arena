const characters = [
    {
        "id": "uzumaki-naruto",
        "characterId": "uzumaki-naruto",
        "name": "Uzumaki Naruto",
        "facePicture": "https://i.imgur.com/NwbpKdo.png",
        "characterdeescription": "Shunned by the Hidden Leaf Village for the Nine-Tailed Fox sealed within him, Naruto Uzumaki is a mischievous young genin determined to earn everyone's recognition and one day become Hokage. Armed with his newly learned Shadow Clone Technique and an unshakable spirit, Naruto begins his journey alongside Team 7, eager to prove that he's more than the village outcast.",
        "passive": {
            "name": "Kyuubi Awakening",
            "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-016-the-broken-seal/cap_19-38_b1b8.jpg",
            "description": "Quest: Naruto uses 4 skills. Each other member of Team 7 on his team counts as 1 skill.\n\nReward: Naruto awakens the Kyuubi, healing 5 health each turn.",
            "awakening": {
                "statusId": "uzumaki_naruto_kyuubi_awakening_awakened",
                "afterOwnerSkillUses": 4,
                "allyCharacterIdsProgress": [
                    "uchiha-sasuke",
                    "haruno-sakura"
                ],
                "progressTooltipTextTemplate": "Quest: Naruto uses 4 skills. Each other member of Team 7 on his team counts as 1 skill. Progress: {awakeningSkillUses}/4.\n\nReward: Naruto awakens the Kyuubi, healing 5 health each turn.",
                "completedTooltipText": "The Kyuubi has awakened. Naruto heals 5 health each turn, Shadow Clones gives an extra Shadow Clone, and Rasengan gives 1 random chakra.",
                "metadata": {
                    "helpful": true,
                    "permanent": true,
                    "cannotBeCleansed": true,
                    "sourceSkillName": "Kyuubi Awakening",
                    "turnEndHealFlat": 5,
                    "tooltipText": "The Kyuubi has awakened. Naruto heals 5 health each turn, Shadow Clones gives an extra Shadow Clone, and Rasengan gives 1 random chakra."
                }
            }
        },
        "skills": [
            {
                "id": "uzumaki-naruto-uzumaki-naruto-combo",
                "name": "Uzumaki Naruto Combo",
                "skillimage": "https://i.imgur.com/vlSUp0N.png",
                "skilldescription": "Naruto deals 20 physical damage to an enemy. This skill deals 5 additional damage for each Shadow Clone. Naruto gains a Shadow Clone when used.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "bonusPerStatusMetadata": {
                                "statusId": "uzumaki_naruto_shadow_clones",
                                "metadataKey": "shadowClones",
                                "multiplier": 5,
                                "scope": "self"
                            }
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uzumaki_naruto_shadow_clones",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "cannotBeCleansed": true,
                            "stackMetadataKey": "shadowClones",
                            "stackDelta": 1,
                            "stackMax": 99,
                            "stackDerivedNumericKeys": {
                                "damageReductionFlat": 5
                            },
                            "consumeStackOnEnemyDamagingSkill": {
                                "metadataKey": "shadowClones"
                            },
                            "skillTargetOverrides": {
                                "uzumaki-naruto-sexy-technique": "self-or-single-ally"
                            },
                            "tooltipTextTemplate": "Naruto has {shadowClones} Shadow Clones, giving {damageReductionFlat} damage reduction. Each damaging skill he receives uses up one. Sexy Technique can target any ally."
                        }
                    }
                ]
            },
            {
                "id": "uzumaki-naruto-shadow-clones",
                "name": "Shadow Clones",
                "skillimage": "https://i.imgur.com/LpWfxe9.png",
                "skilldescription": "Naruto gains 3 Shadow Clones. Each Shadow Clone gives him 5 damage reduction and is used up when he receives a damaging skill. During Kyuubi Awakening, this skill gives an extra Shadow Clone.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "uzumaki_naruto_shadow_clones",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "cannotBeCleansed": true,
                            "stackMetadataKey": "shadowClones",
                            "stackDelta": 3,
                            "stackMax": 99,
                            "stackDerivedNumericKeys": {
                                "damageReductionFlat": 5
                            },
                            "consumeStackOnEnemyDamagingSkill": {
                                "metadataKey": "shadowClones"
                            },
                            "skillTargetOverrides": {
                                "uzumaki-naruto-sexy-technique": "self-or-single-ally"
                            },
                            "tooltipTextTemplate": "Naruto has {shadowClones} Shadow Clones, giving {damageReductionFlat} damage reduction. Each damaging skill he receives uses up one. Sexy Technique can target any ally."
                        },
                        "condition": {
                            "missingStatusId": "uzumaki_naruto_kyuubi_awakening_awakened",
                            "requireMatch": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uzumaki_naruto_shadow_clones",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "cannotBeCleansed": true,
                            "stackMetadataKey": "shadowClones",
                            "stackDelta": 4,
                            "stackMax": 99,
                            "stackDerivedNumericKeys": {
                                "damageReductionFlat": 5
                            },
                            "consumeStackOnEnemyDamagingSkill": {
                                "metadataKey": "shadowClones"
                            },
                            "skillTargetOverrides": {
                                "uzumaki-naruto-sexy-technique": "self-or-single-ally"
                            },
                            "tooltipTextTemplate": "Naruto has {shadowClones} Shadow Clones, giving {damageReductionFlat} damage reduction. Each damaging skill he receives uses up one. Sexy Technique can target any ally."
                        },
                        "condition": {
                            "statusId": "uzumaki_naruto_kyuubi_awakening_awakened",
                            "requireMatch": true
                        }
                    }
                ]
            },
            {
                "id": "uzumaki-naruto-rasengan",
                "name": "Rasengan",
                "skillimage": "https://i.imgur.com/WldaOa7.png",
                "skilldescription": "Requires 2 or more Shadow Clones. Naruto deals 40 chakra damage to one enemy. For 1 turn, that enemy is stunned and invulnerable to their allies' skills. During Kyuubi Awakening, this skill also gives Naruto 1 random chakra.",
                "energy": [
                    "Ninjutsu",
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "actorCondition": {
                    "statusMetadataAtLeast": {
                        "statusId": "uzumaki_naruto_shadow_clones",
                        "metadataKey": "shadowClones",
                        "value": 2
                    }
                },
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 40,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uzumaki_naruto_rasengan_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "invulnerableToHelpfulSkills": true,
                            "tooltipText": "This character is stunned and invulnerable to their allies' skills."
                        }
                    },
                    {
                        "type": "gain_chakra",
                        "chakraType": "random",
                        "amount": 1,
                        "scope": "self",
                        "condition": {
                            "statusId": "uzumaki_naruto_kyuubi_awakening_awakened",
                            "requireMatch": true
                        }
                    }
                ]
            },
            {
                "id": "uzumaki-naruto-sexy-technique",
                "name": "Sexy Technique",
                "skillimage": "https://i.imgur.com/9QWZkQg.png",
                "skilldescription": "Naruto becomes invulnerable for 1 turn. While Naruto has Shadow Clones, this skill can be used on any ally.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "uchiha-sasuke",
        "characterId": "uchiha-sasuke",
        "name": "Uchiha Sasuke",
        "facePicture": "https://i.imgur.com/bwuEwsM.png",
        "characterdeescription": "One of the last surviving members of the Uchiha clan, Sasuke is a gifted young shinobi driven by a single ambition: to avenge his family's massacre at the hands of his older brother, Itachi. A member of Team 7, Sasuke combines his natural talent with relentless training, mastering his clan's Fire Release techniques while gradually awakening the formidable power of the Sharingan.",
        "passive": {
            "name": "Two-Tomoe Sharingan",
            "icon": "https://i.imgur.com/IkTLWta.png",
            "description": "Quest: Sasuke uses 4 skills. Each other member of Team 7 on his team counts as 1 skill.\n\nReward: Sasuke awakens his Sharingan, unlocking Chidori and enhancing Shadow Shuriken Technique and Sasuke Evasion.",
            "awakening": {
                "statusId": "uchiha_sasuke_two_tomoe_sharingan_awakened",
                "afterOwnerSkillUses": 4,
                "allyCharacterIdsProgress": [
                    "uzumaki-naruto",
                    "haruno-sakura"
                ],
                "clearCooldownSkillIds": [
                    "uchiha-sasuke-shadow-shuriken-technique"
                ],
                "progressTooltipTextTemplate": "Quest: Sasuke uses 4 skills. Each other member of Team 7 on his team counts as 1 skill. Progress: {awakeningSkillUses}/4.\n\nReward: Sasuke awakens his Sharingan, unlocking Chidori and enhancing Shadow Shuriken Technique and Sasuke Evasion.",
                "completedTooltipText": "Two-Tomoe Sharingan has awakened. Chidori is available, and Shadow Shuriken Technique and Sasuke Evasion have 1 less cooldown.",
                "metadata": {
                    "helpful": true,
                    "permanent": true,
                    "cannotBeCleansed": true,
                    "sourceSkillName": "Two-Tomoe Sharingan",
                    "skillCooldownOverridesBySkillId": {
                        "uchiha-sasuke-shadow-shuriken-technique": 0,
                        "uchiha-sasuke-sasuke-evasion": 3
                    },
                    "tooltipText": "Two-Tomoe Sharingan has awakened. Chidori is available, and Shadow Shuriken Technique and Sasuke Evasion have 1 less cooldown."
                }
            }
        },
        "skills": [
            {
                "id": "uchiha-sasuke-shadow-shuriken-technique",
                "name": "Shadow Shuriken Technique",
                "skillimage": "https://i.imgur.com/ynDNiUT.png",
                "skilldescription": "Sasuke deals 20 physical damage to an enemy. For 1 turn, the first enemy to use a skill on Sasuke will be affected by Ninja Wire Trap. While Two-Tomoe Sharingan is active, this skill's cooldown is reduced by 1.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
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
                        "statusId": "uchiha_sasuke_shadow_shuriken_trap",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterCancelsSkill": false,
                            "counterStatusId": "uchiha_sasuke_ninja_wire_trap",
                            "counterStatusDuration": 1,
                            "counterStatusMetadata": {
                                "harmful": true,
                                "ongoingClass": "control",
                                "invisible": true,
                                "hideTooltipFromUnitOwner": true,
                                "copyTargetTotalSkillUseCountToKeys": [
                                    "skillUseCountSnapshot"
                                ],
                                "onExpireEffectsIfNoNewSkillUsed": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "uchiha_sasuke_ninja_wire_trap_stun",
                                        "duration": 1,
                                        "metadata": {
                                            "harmful": true,
                                            "cannotUseSkillClasses": [
                                                "physical"
                                            ],
                                            "tooltipText": "This character's Physical skills are stunned by Ninja Wire Trap."
                                        }
                                    }
                                ],
                                "tooltipText": "If this character does not use a new skill, their Physical skills will be stunned for 1 turn."
                            },
                            "counterApplyStatusToRecipient": {
                                "statusId": "uchiha_sasuke_dragon_flame_ready",
                                "duration": 1,
                                "metadata": {
                                    "helpful": true,
                                    "invisible": true,
                                    "hideTooltipFromEnemy": true,
                                    "ongoingClass": "control",
                                    "controlIgnoresOwnerInvulnerability": true,
                                    "skillReplacements": {
                                        "uchiha-sasuke-ninja-wire-trap": "uchiha-sasuke-dragon-flame-jutsu"
                                    },
                                    "tooltipText": "Ninja Wire Trap is replaced by Dragon Flame Jutsu.",
                                    "turnDurationAnchor": "any_turn"
                                }
                            },
                            "tooltipText": "The first enemy to use a harmful skill on Sasuke will be affected by Ninja Wire Trap."
                        }
                    }
                ]
            },
            {
                "id": "uchiha-sasuke-ninja-wire-trap",
                "name": "Ninja Wire Trap",
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-030-the-sharingan-revived-dragon-flame-jutsu_/cap_07-13_8a50.jpg",
                "skilldescription": "Sasuke targets an enemy for 1 turn, invisible to them. If the target does not use a skill during this turn, their physical skills will be stunned for 1 turn. The following turn, this skill is replaced by Dragon Flame Jutsu.",
                "energy": [],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_sasuke_ninja_wire_trap",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "control",
                            "invisible": true,
                            "hideTooltipFromUnitOwner": true,
                            "copyTargetTotalSkillUseCountToKeys": [
                                "skillUseCountSnapshot"
                            ],
                            "onExpireEffectsIfNoNewSkillUsed": [
                                {
                                    "type": "apply_status",
                                    "statusId": "uchiha_sasuke_ninja_wire_trap_stun",
                                    "duration": 1,
                                    "metadata": {
                                        "harmful": true,
                                        "cannotUseSkillClasses": [
                                            "physical"
                                        ],
                                        "tooltipText": "This character's Physical skills are stunned by Ninja Wire Trap."
                                    }
                                }
                            ],
                            "tooltipText": "If this character does not use a new skill, their Physical skills will be stunned for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_sasuke_dragon_flame_ready",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invisible": true,
                            "hideTooltipFromEnemy": true,
                            "ongoingClass": "control",
                            "controlIgnoresOwnerInvulnerability": true,
                            "skillReplacements": {
                                "uchiha-sasuke-ninja-wire-trap": "uchiha-sasuke-dragon-flame-jutsu"
                            },
                            "tooltipText": "Ninja Wire Trap is replaced by Dragon Flame Jutsu."
                        }
                    }
                ]
            },
            {
                "id": "uchiha-sasuke-chidori",
                "name": "Chidori",
                "skillimage": "https://i.imgur.com/ApGd3KB.png",
                "skilldescription": "Requires Two-Tomoe Sharingan. Sasuke deals 45 piercing chakra damage to an enemy.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "actorCondition": {
                    "statusId": "uchiha_sasuke_two_tomoe_sharingan_awakened"
                },
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 45,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    }
                ]
            },
            {
                "id": "uchiha-sasuke-sasuke-evasion",
                "name": "Sasuke Evasion",
                "skillimage": "https://i.imgur.com/dC3c6Vs.png",
                "skilldescription": "Sasuke becomes invulnerable for 1 turn. While Two-Tomoe Sharingan is active, this skill's cooldown is reduced by 1.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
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
                "id": "uchiha-sasuke-dragon-flame-jutsu",
                "name": "Dragon Flame Jutsu",
                "skillimage": "https://i.imgur.com/60VDgWY.png",
                "skilldescription": "Sasuke deals 20 chakra damage to an enemy and 10 chakra damage to all other enemies. Enemies affected by Ninja Wire Trap take an additional 15 chakra damage.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "uchiha_sasuke_ninja_wire_trap_stun",
                            "conditionalAmount": 35
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "other-enemies",
                        "condition": {
                            "scope": "target",
                            "statusId": "uchiha_sasuke_ninja_wire_trap_stun",
                            "conditionalAmount": 25
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "haruno-sakura",
        "characterId": "haruno-sakura",
        "name": "Haruno Sakura",
        "facePicture": "https://i.imgur.com/q2K5CEj.png",
        "characterdeescription": "A young kunoichi with exceptional chakra control and a sharp mind, Sakura Haruno joins Team 7 alongside Naruto Uzumaki and Sasuke Uchiha, hoping to prove herself as a capable shinobi. Though initially inexperienced in combat and often overshadowed by her teammates, Sakura's early encounters with dangerous enemies begin to test her courage and strengthen her resolve to protect those she cares about.",
        "passive": {
            "name": "Inner Sakura",
            "icon": "https://i.imgur.com/srHzKvO.png",
            "description": "Quest: Sakura uses 4 skills. Each other member of Team 7 on her team counts as 1 skill.\n\nReward: Sakura awakens her Inner Sakura, ignoring partial stuns.",
            "recordEnemyStunners": {
                "statusId": "haruno_sakura_stunned_sakuras_team",
                "statusIcon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-042-the-ultimate-battle-cha_/cap_14-45_f141.jpg",
                "tooltipText": "This character stunned Sakura's team this turn. Mental Overwhelm can target them."
            },
            "awakening": {
                "statusId": "haruno_sakura_inner_sakura_awakened",
                "afterOwnerSkillUses": 4,
                "allyCharacterIdsProgress": [
                    "uzumaki-naruto",
                    "uchiha-sasuke"
                ],
                "progressTooltipTextTemplate": "Quest: Sakura uses 4 skills. Each other member of Team 7 on her team counts as 1 skill. Progress: {awakeningSkillUses}/4.\n\nReward: Sakura awakens her Inner Sakura, ignoring partial stuns.",
                "completedTooltipText": "Inner Sakura has awakened. Sakura ignores partial stuns, and Mental Overwhelm fully stuns and deals 20 affliction damage.",
                "metadata": {
                    "helpful": true,
                    "permanent": true,
                    "cannotBeCleansed": true,
                    "sourceSkillName": "Inner Sakura",
                    "ignoresPartialStuns": true,
                    "skillReplacements": {
                        "haruno-sakura-mental-overwhelm": "haruno-sakura-inner-mental-overwhelm"
                    },
                    "tooltipText": "Inner Sakura has awakened. Sakura ignores partial stuns, and Mental Overwhelm fully stuns and deals 20 affliction damage."
                }
            }
        },
        "skills": [
            {
                "id": "haruno-sakura-sakura-kick",
                "name": "Sakura Kick",
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-011-the-land-where-a-hero-once-lived/cap_05-19_bc8e.jpg",
                "skilldescription": "Sakura deals 20 physical damage to an enemy. They will ignore healing effects for 1 turn. Rudimentary Healing will permanently heal +5 (this effect does not stack).",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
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
                        "statusId": "haruno_sakura_sakura_kick_no_heal",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "healReceivedMultiplier": 0,
                            "tooltipText": "This character ignores healing effects."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_kick_healing_bonus",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "cannotBeCleansed": true,
                            "skillHealingBonuses": {
                                "haruno-sakura-rudimentary-healing": 5
                            },
                            "tooltipText": "Sakura Kick: Rudimentary Healing heals 5 more."
                        }
                    }
                ]
            },
            {
                "id": "haruno-sakura-mental-overwhelm",
                "name": "Mental Overwhelm",
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-042-the-ultimate-battle-cha_/cap_14-45_f141.jpg",
                "skilldescription": "This skill can only be used on enemies who used a stun skill this turn. For 1 turn, Sakura will stun on that enemy the same classes that they stunned on Sakura's team. Rudimentary Healing will permanently heal +5 (this effect does not stack). During Inner Sakura this skill becomes a full stun every time, and deals 20 affliction damage to the enemy.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "targetCondition": {
                    "statusId": "haruno_sakura_stunned_sakuras_team"
                },
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_mental_overwhelm_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "copyStunLocksFromTargetStatusId": "haruno_sakura_stunned_sakuras_team",
                            "tooltipTextTemplate": "Stunned by Mental Overwhelm: {stunLocks}.",
                            "tooltipText": "Stunned by Mental Overwhelm."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_overwhelm_healing_bonus",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "cannotBeCleansed": true,
                            "skillHealingBonuses": {
                                "haruno-sakura-rudimentary-healing": 5
                            },
                            "tooltipText": "Mental Overwhelm: Rudimentary Healing heals 5 more."
                        }
                    }
                ]
            },
            {
                "id": "haruno-sakura-rudimentary-healing",
                "name": "Rudimentary Healing",
                "skillimage": "https://i.imgur.com/In5poGk.png",
                "skilldescription": "Sakura heals an ally or herself for 20 health.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "self-or-single-ally",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "heal",
                        "amount": 20,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "haruno-sakura-clone-technique",
                "name": "Clone Technique",
                "skillimage": "https://i.imgur.com/JT9UvYv.png",
                "skilldescription": "Sakura becomes invulnerable for 1 turn. Rudimentary Healing will permanently heal +5 (this effect does not stack).",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_clone_healing_bonus",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "cannotBeCleansed": true,
                            "skillHealingBonuses": {
                                "haruno-sakura-rudimentary-healing": 5
                            },
                            "tooltipText": "Clone Technique: Rudimentary Healing heals 5 more."
                        }
                    }
                ]
            },
            {
                "id": "haruno-sakura-inner-mental-overwhelm",
                "name": "Mental Overwhelm",
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-042-the-ultimate-battle-cha_/cap_14-45_f141.jpg",
                "skilldescription": "Inner Sakura: this skill can only be used on enemies who used a stun skill this turn. Sakura fully stuns that enemy for 1 turn and deals 20 affliction damage to them. Rudimentary Healing will permanently heal +5 (this effect does not stack).",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "targetCondition": {
                    "statusId": "haruno_sakura_stunned_sakuras_team"
                },
                "classes": [
                    "Chakra",
                    "Affliction",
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
                        "statusId": "haruno_sakura_mental_overwhelm_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "tooltipText": "Stunned by Mental Overwhelm: all skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_overwhelm_healing_bonus",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "cannotBeCleansed": true,
                            "skillHealingBonuses": {
                                "haruno-sakura-rudimentary-healing": 5
                            },
                            "tooltipText": "Mental Overwhelm: Rudimentary Healing heals 5 more."
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "hatake-kakashi",
        "characterId": "hatake-kakashi",
        "name": "Hatake Kakashi",
        "facePicture": "https://i.imgur.com/wmmoCGJ.png",
        "characterdeescription": "The squad leader of Team 7, known as the Copy Ninja, Kakashi is a man who puts the lives of his teammates above all else. He can copy enemy abilities with his Sharingan and finish a fight with his own Raikiri.",
        "requiredMissionId": "team-7-fights-as-a-team",
        "passive": {
            "name": "Copy Ninja",
            "icon": "https://i.imgur.com/xg8yXfM.png",
            "description": "When Sharingan Insight counters a non-unique skill, Kakashi copies it for 1 turn at a cost of 1 Random chakra."
        },
        "skills": [
            {
                "id": "hatake-kakashi-sharingan-counter",
                "name": "Sharingan Insight",
                "skillimage": "https://i.imgur.com/wrowrxL.png",
                "skilldescription": "Kakashi reveals hidden enemy effects for 1 turn and invisibly counters the first harmful skill used against him during this time. Copy Ninja may replace this skill with the countered skill for 1 turn. If no skill is countered, this skill becomes Raikiri for 1 turn, costing 1 Bloodline and 1 Random chakra.",
                "energy": [
                    "Bloodline"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant",
                    "Unique"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kakashi_sharingan_reveal",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "revealInvisibleSkills": true,
                            "hideTooltipFromEnemy": true,
                            "tooltipText": "Kakashi can see hidden enemy effects."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kakashi_sharingan_insight",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invisible": true,
                            "hideTooltipFromEnemy": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterCancelsSkill": true,
                            "counterCopySkillReplacementFor": "hatake-kakashi-sharingan-counter",
                            "counterCopySkillReplacementDuration": 1,
                            "counterCopyRequiresPassiveName": "Copy Ninja",
                            "counterCopyExcludeUniqueAndPreparation": true,
                            "counterCopiedSkillEnergy": [
                                "Random"
                            ],
                            "statusGroupId": "kakashi_sharingan_insight_group",
                            "removeStatusGroupIdOnTrigger": "kakashi_sharingan_insight_group",
                            "tooltipText": "Kakashi counters the first harmful skill used against him. Copy Ninja can then copy that skill."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kakashi_sharingan_insight_watch",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invisible": true,
                            "hideTooltip": true,
                            "hideTooltipFromEnemy": true,
                            "turnDurationAnchor": "any_turn",
                            "statusGroupId": "kakashi_sharingan_insight_group",
                            "onExpireApplyStatusToSelf": {
                                "statusId": "kakashi_insight_raikiri_ready",
                                "duration": 1,
                                "metadata": {
                                    "helpful": true,
                                    "skillReplacements": {
                                        "hatake-kakashi-sharingan-counter": "hatake-kakashi-raikiri"
                                    },
                                    "skillCostOverridesBySkillId": {
                                        "hatake-kakashi-raikiri": {
                                            "energy": [
                                                "Bloodline",
                                                "Random"
                                            ]
                                        }
                                    },
                                    "tooltipText": "Sharingan Insight is replaced by Raikiri for 1 turn. It costs 1 Bloodline and 1 Random chakra."
                                }
                            }
                        }
                    }
                ]
            },
            {
                "id": "hatake-kakashi-summoning-ninja-dogs",
                "name": "Nin-Dogs Summoning",
                "skillimage": "https://i.imgur.com/PFMVHdp.png",
                "skilldescription": "Kakashi deals 20 physical damage to one enemy and stuns their Physical and Affliction skills for 1 turn. Nin-Dogs Summoning becomes Raikiri for 1 turn, costing 1 Ninjutsu and 1 Random chakra.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "skillClasses": [
                                "Physical"
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kakashi_nin_dogs_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "affliction"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character cannot use Physical or Affliction skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kakashi_nin_dogs_raikiri_ready",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "turnDurationAnchor": "source_turn",
                            "skillReplacements": {
                                "hatake-kakashi-summoning-ninja-dogs": "hatake-kakashi-raikiri"
                            },
                            "skillCostOverridesBySkillId": {
                                "hatake-kakashi-raikiri": {
                                    "energy": [
                                        "Ninjutsu",
                                        "Random"
                                    ]
                                }
                            },
                            "tooltipText": "Nin-Dogs Summoning is replaced by Raikiri for 1 turn. It costs 1 Ninjutsu and 1 Random chakra."
                        }
                    }
                ]
            },
            {
                "id": "hatake-kakashi-earth-style-headhunter-jutsu",
                "name": "Earth Style: Headhunter Jutsu",
                "skillimage": "https://i.imgur.com/m9r8Dpo.png",
                "skilldescription": "Kakashi deals 20 physical damage to one enemy and stuns their Chakra and Strategic skills for 1 turn. This skill becomes Raikiri for 1 turn, costing 1 Taijutsu and 1 Random chakra.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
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
                        "statusId": "kakashi_headhunter_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "chakra",
                                "strategic"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character cannot use Chakra or Strategic skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kakashi_headhunter_raikiri_ready",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "turnDurationAnchor": "source_turn",
                            "skillReplacements": {
                                "hatake-kakashi-earth-style-headhunter-jutsu": "hatake-kakashi-raikiri"
                            },
                            "skillCostOverridesBySkillId": {
                                "hatake-kakashi-raikiri": {
                                    "energy": [
                                        "Taijutsu",
                                        "Random"
                                    ]
                                }
                            },
                            "tooltipText": "Headhunter Jutsu is replaced by Raikiri for 1 turn. It costs 1 Taijutsu and 1 Random chakra."
                        }
                    }
                ]
            },
            {
                "id": "hatake-kakashi-defender",
                "name": "Defender",
                "skillimage": "https://i.imgur.com/kB9dl7E.png",
                "skilldescription": "Kakashi defends the mission, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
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
                "id": "hatake-kakashi-raikiri",
                "name": "Raikiri",
                "skillimage": "https://i.imgur.com/CVE7tBQ.png",
                "skilldescription": "Kakashi deals 45 piercing Chakra damage to one enemy.",
                "energy": [
                    "Ninjutsu",
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "hiddenFromSelectionViewer": true,
                "requiresPreparation": true,
                "effects": [
                    {
                        "type": "damage",
                        "amount": 45,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "umino-iruka",
        "characterId": "umino-iruka",
        "name": "Umino Iruka (RW)",
        "facePicture": "https://i.imgur.com/snz8zD4.png",
        "characterdeescription": "A compassionate instructor at Konoha's Ninja Academy, Iruka serves as a trusted mentor and father figure to Naruto. Deeply devoted to his students, he willingly puts himself in harm's way to protect those he cares about.",
        "requiredMissionId": null,
        "passive": {
            "name": "Beloved Sensei",
            "icon": "https://i.imgur.com/fo7qWJv.png",
            "description": "Iruka's guidance strengthens his students. All allied Konoha Genin gain 10 maximum health.",
            "alliedCharacterTagMaxHealthBonus": {
                "tag": "konoha-genin",
                "amount": 10
            }
        },
        "skills": [
            {
                "id": "umino-iruka-shuriken-throw",
                "name": "Shuriken Throw",
                "skillimage": "https://i.imgur.com/LmS1XVp.png",
                "skilldescription": "Iruka throws a barrage of shuriken, dealing 20 physical damage to an enemy. If Iruka has 50 health or less, this skill deals 10 additional damage.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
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
                        "type": "damage",
                        "amount": 10,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "sourceCurrentHpAtMost": 50
                        }
                    }
                ]
            },
            {
                "id": "umino-iruka-sacrifice",
                "name": "Sacrifice",
                "skillimage": "https://i.imgur.com/KCALU7E.png",
                "skilldescription": "Iruka puts himself in harm's way to protect a teammate, making them invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "umino-iruka-sealed-bomb-square-release",
                "name": "Sealed Bomb Square Release",
                "skillimage": "https://i.imgur.com/TeDfWJB.png",
                "skilldescription": "Iruka places an invisible mark on an enemy for 1 turn. If they use a damaging skill during this time, they take 20 affliction damage. If the enemy falls to 50 health or less, their non-strategic skills are also stunned for 1 turn.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Chakra",
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "iruka_sealed_bomb_trap",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "hideTooltipFromUnitOwner": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "triggerOnlyOnOwnerSkillUse": true,
                            "triggerOnlyOnDamagingSkill": true,
                            "counterDamageAttributedToStatusSource": true,
                            "counterDamageRespectsInvulnerability": true,
                            "counterCancelsSkill": false,
                            "counterDamage": 20,
                            "counterDamageSkillClasses": [
                                "Affliction"
                            ],
                            "counterStatusId": "iruka_sealed_bomb_stun",
                            "counterStatusDuration": 1,
                            "counterStatusApplyIfTargetHpAtMost": 50,
                            "counterStatusMetadata": {
                                "harmful": true,
                                "cannotUseSkillClasses": [
                                    "physical",
                                    "energy",
                                    "mental",
                                    "ninjutsu"
                                ],
                                "tooltipText": "This character's non-strategic skills are stunned for 1 turn."
                            },
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "If this character uses a damaging skill, Sealed Bomb Square Release deals 20 affliction damage and stuns non-strategic skills if their health falls to 50 or less."
                        }
                    }
                ]
            },
            {
                "id": "umino-iruka-kunai-parry",
                "name": "Kunai Parry",
                "skillimage": "https://i.imgur.com/ZRDdP9S.png",
                "skilldescription": "Iruka deflects incoming attacks with his kunai, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "mizuki",
        "characterId": "mizuki",
        "name": "Mizuki",
        "facePicture": "https://i.imgur.com/4MCaK7l.png",
        "requiredMissionId": "a-dishonored-shinobi",
        "characterdeescription": "An instructor at the Hidden Leaf's Ninja Academy, Mizuki conceals his hunger for power beneath a sympathetic demeanor. Hoping to steal the forbidden Scroll of Seals, he manipulates Naruto's desire to become a ninja, only to have his betrayal exposed by Iruka.",
        "passive": {
            "name": "Windmill",
            "icon": "https://i.imgur.com/JDdDwn0.png",
            "description": "Mizuki can use Execution Shuriken twice. If it kills an enemy, Mizuki becomes invulnerable for 1 turn and gains one additional use.",
            "onOwnerKillSourceSkillIdsAny": [
                "mizuki-execution-shuriken"
            ],
            "onOwnerKillTargetRelation": "enemy",
            "onOwnerKillGrantSkillUse": {
                "skillId": "mizuki-execution-shuriken",
                "amount": 1
            },
            "onOwnerKillApplyStatusToSelf": {
                "statusId": "mizuki_windmill_invulnerable",
                "duration": 1,
                "fresh": true,
                "metadata": {
                    "helpful": true,
                    "invulnerable": true,
                    "tooltipText": "Mizuki is invulnerable for 1 turn after an Execution Shuriken kill."
                }
            }
        },
        "skills": [
            {
                "id": "mizuki-kunai-ambush",
                "name": "Kunai Ambush",
                "skillimage": "https://i.imgur.com/oTFkPZG.png",
                "skilldescription": "Mizuki deals 20 physical damage to one enemy. Their next helpful skill is countered for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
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
                        "statusId": "mizuki_kunai_ambush_trap",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "triggerOnOwnerHelpfulSkill": true,
                            "counterCancelsSkill": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "The next helpful skill this character uses is countered.",
                            "visibleCounter": true
                        }
                    }
                ]
            },
            {
                "id": "mizuki-execution-shuriken",
                "name": "Execution Shuriken",
                "skillimage": "https://i.imgur.com/O3Y4Q29.png",
                "skilldescription": "Mizuki deals 30 physical damage to one enemy. If the target falls to 10 health or less, they are executed. This skill can be used twice, gaining one use for each kill it makes.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "maxUses": 2,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "target",
                        "metadata": {
                            "executeBelowHpThreshold": 10
                        }
                    }
                ]
            },
            {
                "id": "mizuki-meld-in-the-shadows",
                "name": "Meld in the Shadows",
                "skillimage": "https://i.imgur.com/jETOs8w.png",
                "skilldescription": "Mizuki secretly counters the first Physical skill used against him for 1 turn. The countered enemy is then targeted by Kunai Ambush. This skill is invisible.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "mizuki_meld_in_the_shadows",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invisible": true,
                            "hideTooltipFromEnemy": true,
                            "triggerOnEnemyHarmfulSkillClassesAny": [
                                "physical"
                            ],
                            "counterCancelsSkill": true,
                            "counterEffectsToAttacker": [
                                {
                                    "type": "damage",
                                    "amount": 20
                                },
                                {
                                    "type": "apply_status",
                                    "statusId": "mizuki_kunai_ambush_trap",
                                    "duration": 2,
                                    "metadata": {
                                        "harmful": true,
                                        "triggerOnOwnerHelpfulSkill": true,
                                        "counterCancelsSkill": true,
                                        "turnDurationAnchor": "source_turn",
                                        "tooltipText": "The next helpful skill this character uses is countered."
                                    }
                                }
                            ],
                            "tooltipText": "For 1 turn, Mizuki counters the first Physical skill used against him, then hits the attacker with Kunai Ambush for 20 damage."
                        }
                    }
                ]
            },
            {
                "id": "mizuki-effortless-side-step",
                "name": "Effortless Side-step",
                "skillimage": "https://i.imgur.com/jP0RmHY.png",
                "skilldescription": "Mizuki becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "mizuki_effortless_side_step",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Mizuki is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "momochi-zabuza",
        "characterId": "momochi-zabuza",
        "name": "Zabuza Momochi",
        "facePicture": "https://i.imgur.com/8OoPNPv.png",
        "requiredMissionId": "devotion",
        "characterdeescription": "One of the Seven Ninja Swordsmen of the Mist, Zabuza Momochi is a ruthless missing-nin whose mastery of silent assassination earned him the title Demon of the Hidden Mist. Armed with the massive Kubikiribōchō, he terrorizes his opponents through concealment, overwhelming force, and deadly Water Release techniques.",
        "passive": {
            "name": "Silent Killing",
            "icon": "https://i.imgur.com/9eJkbJa.png",
            "description": "Zabuza's skills ignore invulnerability and deal 5 additional damage to invulnerable targets."
        },
        "startStatuses": [
            {
                "statusId": "zabuza_silent_killing",
                "duration": 99,
                "metadata": {
                    "helpful": true,
                    "permanent": true,
                    "cannotBeCleansed": true,
                    "fromPassive": true,
                    "hideTooltip": true,
                    "ignoreEnemyInvulnerability": true,
                    "bonusDamageAgainstInvulnerableTargets": 5
                }
            }
        ],
        "skills": [
            {
                "id": "momochi-zabuza-kubikiribocho",
                "name": "Kubikiribōchō",
                "skillimage": "https://i.imgur.com/aZfxDVs.png",
                "skilldescription": "Zabuza deals 30 physical damage to one enemy. During Hidden Mist Technique, this skill deals 10 additional damage.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "momochi-zabuza-water-prison-technique",
                "name": "Water Prison Technique",
                "skillimage": "https://i.imgur.com/dT988nl.png",
                "skilldescription": "Zabuza stuns one enemy's physical and chakra skills for 2 turns. During this time, the target is invulnerable to both allied and enemy skills.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Chakra",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "zabuza_water_prison",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "control",
                            "turnDurationAnchor": "source_turn",
                            "cannotUseSkillClasses": [
                                "physical",
                                "chakra"
                            ],
                            "invulnerable": true,
                            "invulnerableToHelpfulSkills": true,
                            "controlIgnoresOwnerInvulnerability": true,
                            "tooltipText": "This character cannot use physical or chakra skills and is invulnerable to allied and enemy skills."
                        }
                    }
                ]
            },
            {
                "id": "momochi-zabuza-hidden-mist-technique",
                "name": "Hidden Mist Technique",
                "skillimage": "https://i.imgur.com/IkZwEbi.png",
                "skilldescription": "For 2 turns, all enemies' Physical and Chakra skills cost 1 additional random chakra, Zabuza gains 5 damage reduction, and Kubikiribōchō deals 10 additional damage. This skill ends if Zabuza dies.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "self-and-all-enemies",
                "damage": 0,
                "cooldown": 3,
                "ignoreInvulnerability": true,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "zabuza_hidden_mist_cost",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "randomCostIncreaseForSkillClasses": {
                                "physical": 1,
                                "chakra": 1,
                                "energy": 1,
                                "ninjutsu": 1
                            },
                            "tooltipText": "Physical and Chakra skills cost 1 additional random chakra from Hidden Mist Technique.",
                            "removeOnSourceDeath": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "zabuza_hidden_mist_defense",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 5,
                            "skillDamageBonuses": {
                                "momochi-zabuza-kubikiribocho": 10
                            },
                            "tooltipText": "Zabuza has 5 damage reduction and Kubikiribōchō deals 10 additional damage.",
                            "removeOnSourceDeath": true
                        }
                    }
                ]
            },
            {
                "id": "momochi-zabuza-water-clone-technique",
                "name": "Water Clone Technique",
                "skillimage": "https://i.imgur.com/m1hfJAx.png",
                "skilldescription": "Zabuza becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "zabuza_water_clone",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Zabuza is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "haku",
        "characterId": "haku",
        "name": "Haku",
        "facePicture": "https://i.imgur.com/1iuyTS5.png",
        "requiredMissionId": "hidden-hunter",
        "characterdeescription": "A young shinobi gifted with the rare Ice Release kekkei genkai, Haku serves Zabuza Momochi with unwavering loyalty. Beneath a gentle demeanor lies a remarkably swift fighter whose precise senbon strikes and Demonic Mirroring Ice Crystals make escape nearly impossible.",
        "passive": {
            "name": "Sacrifice",
            "icon": "https://i.imgur.com/aBCcujF.png",
            "description": "Haku takes the damage of the first lethal attack against an ally in their place.",
            "sacrificeFirstLethalAllyAttack": true
        },
        "skills": [
            {
                "id": "haku-flying-needles-of-death",
                "name": "Flying Needles of Death",
                "skillimage": "https://i.imgur.com/1wG05K5.png",
                "skilldescription": "Haku deals 30 physical damage to one enemy. During Demonic Mirroring Ice Crystals, this skill targets all enemies.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "haku-acupuncture",
                "name": "Acupuncture",
                "skillimage": "https://i.imgur.com/dDxetJr.png",
                "skilldescription": "Haku stuns one enemy's Physical and Chakra skills for 1 turn. During Demonic Mirroring Ice Crystals, this skill targets all enemies.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "haku_acupuncture_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "chakra"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Physical and Chakra skills are stunned."
                        }
                    }
                ]
            },
            {
                "id": "haku-demonic-mirroring-ice-crystals",
                "name": "Demonic Mirroring Ice Crystals",
                "skillimage": "https://i.imgur.com/2sgPkS0.png",
                "skilldescription": "Haku becomes invulnerable for 3 turns. During this time, Flying Needles of Death and Acupuncture target all enemies.",
                "energy": [
                    "Bloodline",
                    "Ninjutsu"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "haku_mirror_guard",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "skillReplacements": {
                                "haku-flying-needles-of-death": "haku-flying-needles-of-death-mirrors",
                                "haku-acupuncture": "haku-acupuncture-mirrors"
                            },
                            "tooltipText": "Haku is invulnerable. Flying Needles of Death and Acupuncture target all enemies."
                        }
                    }
                ]
            },
            {
                "id": "haku-demon-of-the-ice",
                "name": "Demon of the Ice",
                "skillimage": "https://i.imgur.com/Jo62MEC.png",
                "skilldescription": "Haku becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "haku_demon_of_the_ice_guard",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Haku is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "haku-flying-needles-of-death-mirrors",
                "baseSkillId": "haku-flying-needles-of-death",
                "useBaseSkillCooldown": true,
                "hiddenFromSelectionViewer": true,
                "name": "Flying Needles of Death",
                "skillimage": "https://i.imgur.com/1wG05K5.png",
                "skilldescription": "Haku deals 30 physical damage to all enemies.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "all-enemy"
                    }
                ]
            },
            {
                "id": "haku-acupuncture-mirrors",
                "baseSkillId": "haku-acupuncture",
                "useBaseSkillCooldown": true,
                "hiddenFromSelectionViewer": true,
                "name": "Acupuncture",
                "skillimage": "https://i.imgur.com/dDxetJr.png",
                "skilldescription": "Haku stuns all enemies' Physical and Chakra skills for 1 turn.",
                "energy": [
                    "Bloodline"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "haku_acupuncture_stun",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "chakra"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Physical and Chakra skills are stunned."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "demon-brothers",
        "characterId": "demon-brothers",
        "name": "Demon Brothers",
        "facePicture": "https://i.imgur.com/ekQ5QZR.png",
        "characterdeescription": "Gōzu and Meizu are two ruthless missing-nin from the Hidden Mist who specialize in coordinated assassination. Concealing themselves in water, they use a deadly shuriken chain and poisoned claws to overwhelm unsuspecting enemies.",
        "requiredMissionId": "mist-ascendant",
        "passive": {
            "name": "Lust for Murder",
            "icon": "https://i.imgur.com/KBp3qQG.png",
            "description": "Demon Brothers' Physical skills deal 5 additional damage to enemies with 50 or less health."
        },
        "skills": [
            {
                "id": "demon-brothers-chain-wrap",
                "name": "Chain Wrap",
                "skillimage": "https://i.imgur.com/qm5cAjZ.png",
                "skilldescription": "Demon Brothers deal 15 physical damage to one enemy and stun their Physical skills for 1 turn. For 2 turns, this skill is replaced by Chain Shred, which can only target that enemy. If Demon Brothers are stunned, Chain Wrap ends.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "sourceCurrentHpAtLeast": 51
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "sourceCurrentHpAtMost": 50
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "demon_brothers_chain_wrap_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "control",
                            "cannotUseSkillClasses": [
                                "physical"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's Physical skills are stunned by Chain Wrap."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "demon_brothers_chain_wrap_target",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "control",
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character is wrapped in Demon Brothers' shuriken chain. Chain Shred can only target them."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "demon_brothers_chain_wrap_ready",
                        "duration": 2,
                        "scope": "self",
                        "condition": {
                            "scope": "target",
                            "statusId": "demon_brothers_chain_wrap_target",
                            "statusFromActor": true
                        },
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "control",
                            "turnDurationAnchor": "source_turn",
                            "linkedTargetStatusId": "demon_brothers_chain_wrap_target",
                            "copyTargetKeyToKeys": [
                                "linkedTargetKey"
                            ],
                            "skillReplacements": {
                                "demon-brothers-chain-wrap": "demon-brothers-chain-shred"
                            },
                            "tooltipText": "Chain Wrap is replaced by Chain Shred for 2 turns. It can only target the wrapped enemy."
                        }
                    }
                ]
            },
            {
                "id": "demon-brothers-bladed-gauntlet",
                "name": "Bladed Gauntlet",
                "skillimage": "https://i.imgur.com/SjVUKDT.png",
                "skilldescription": "Demon Brothers deal 20 physical damage to one enemy and 5 affliction damage* for 2 turns. Repeated use refreshes the poison's duration rather than stacking its damage.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant",
                    "Affliction*"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "sourceCurrentHpAtLeast": 51
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 25,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "sourceCurrentHpAtMost": 50
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "demon_brothers_bladed_gauntlet_poison",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 5,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "triggerOnApply": true,
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true,
                            "tooltipText": "This character takes 5 affliction damage from Bladed Gauntlet for 2 turns. Reapplication refreshes the duration."
                        }
                    }
                ]
            },
            {
                "id": "demon-brothers-water-melding",
                "name": "Water Melding",
                "skillimage": "https://i.imgur.com/ogryqGA.png",
                "skilldescription": "Demon Brothers conceal themselves within a puddle of water, gaining 15 destructible defense for 2 turns and 1 Taijutsu chakra.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "demon_brothers_water_melding_defense",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 15,
                            "tooltipText": "Demon Brothers have 15 destructible defense from Water Melding for 2 turns."
                        }
                    },
                    {
                        "type": "gain_chakra",
                        "amount": 1,
                        "chakraType": "taijutsu",
                        "scope": "self"
                    }
                ]
            },
            {
                "id": "demon-brothers-vanish",
                "name": "Vanish",
                "skillimage": "https://i.imgur.com/1LmsPwX.png",
                "skilldescription": "Demon Brothers becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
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
                "id": "demon-brothers-chain-shred",
                "name": "Chain Shred",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/TZmKHyi.png",
                "skilldescription": "Demon Brothers pull their shuriken chain apart, tearing through the enemy affected by Chain Wrap and dealing 45 piercing damage. Chain Wrap ends after this skill is used.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "targetCondition": {
                    "statusId": "demon_brothers_chain_wrap_target",
                    "statusFromActor": true
                },
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 45,
                        "scope": "target",
                        "condition": {
                            "all": [
                                {
                                    "scope": "target",
                                    "statusId": "demon_brothers_chain_wrap_target",
                                    "statusFromActor": true
                                },
                                {
                                    "scope": "target",
                                    "sourceCurrentHpAtLeast": 51
                                }
                            ]
                        },
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 50,
                        "scope": "target",
                        "condition": {
                            "all": [
                                {
                                    "scope": "target",
                                    "statusId": "demon_brothers_chain_wrap_target",
                                    "statusFromActor": true
                                },
                                {
                                    "scope": "target",
                                    "sourceCurrentHpAtMost": 50
                                }
                            ]
                        },
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "remove_status",
                        "statusId": "demon_brothers_chain_wrap_target",
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "demon_brothers_chain_wrap_target",
                            "statusFromActor": true
                        }
                    },
                    {
                        "type": "remove_status",
                        "statusId": "demon_brothers_chain_wrap_stun",
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "demon_brothers_chain_wrap_stun",
                            "statusFromActor": true
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "sarutobi-hiruzen",
        "characterId": "sarutobi-hiruzen",
        "name": "Hokage Hiruzen",
        "facePicture": "https://i.imgur.com/fxZCWtI.png",
        "characterdeescription": "The Third Hokage of Konohagakure, Hiruzen Sarutobi is a respected village leader responsible for guiding its shinobi and overseeing their missions. Despite his advanced age and legendary reputation, Hiruzen spends much of his time attending to village affairs, observing Naruto's antics, and ensuring the next generation receives the guidance it needs.",
        "requiredMissionId": "the-god-of-the-shinobi",
        "passive": {
            "name": "Will of Fire",
            "icon": "https://i.imgur.com/44tJLMZ.png",
            "description": "Hiruzen and his allies' damaging skills deal 5 additional non-affliction damage while they have destructible defense.",
            "teamNonAfflictionDamageBonusWhileDestructibleDefense": 5
        },
        "skills": [
            {
                "id": "sarutobi-hiruzen-crystal-ball-technique",
                "name": "Crystal Ball Technique",
                "skillimage": "https://i.imgur.com/yubcK01.png",
                "skilldescription": "Hiruzen reveals one enemy’s hidden skills for 2 turns. During this time, the first harmful skill that enemy uses against Hiruzen or his allies deals 10 less non-affliction damage, and Search Party deals 15 additional piercing damage to them.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_crystal_ball_observation",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "revealInvisibleSkillsToSourceTeam": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Hiruzen can see this character's hidden effects. Search Party deals 15 additional piercing damage to this character."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_crystal_ball_suppression",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "firstHarmfulSkillAgainstSourceTeamNonAfflictionReductionFlat": 10,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "The first harmful skill this character uses against Hiruzen's team deals 10 less non-affliction damage."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-hiruzen-mission-assignment",
                "name": "Mission Assignment",
                "skillimage": "https://i.imgur.com/ABkaTAl.png",
                "skilldescription": "Hiruzen grants himself or one ally 15 destructible defense for 2 turns. Their next single-target damaging skill during this time deals 10 additional non-affliction damage.",
                "energy": [
                    "Random"
                ],
                "target": "self-or-single-ally",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_mission_assignment_defense",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 15,
                            "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense from Mission Assignment."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_mission_assignment_bonus",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "nextSingleTargetNonAfflictionDamageBonusFlat": 10,
                            "tooltipText": "The next single-target damaging skill deals 10 additional non-affliction damage."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-hiruzen-search-party",
                "name": "Search Party",
                "skillimage": "https://i.imgur.com/OdtmZna.png",
                "skilldescription": "Hiruzen deals 20 physical damage to one enemy. If that enemy is affected by Crystal Ball Technique, this skill also deals 15 piercing damage.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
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
                        "type": "damage",
                        "amount": 15,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "sarutobi_hiruzen_crystal_ball_observation",
                            "statusFromActor": true
                        },
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true,
                            "skillClasses": [
                                "Piercing"
                            ]
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-hiruzen-hokages-guard",
                "name": "Hokage's Guard",
                "skillimage": "https://i.imgur.com/fJmy67o.png",
                "skilldescription": "Sarutobi Hiruzen becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_hokages_guard",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Hokage Hiruzen is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "gato",
        "characterId": "gato",
        "name": "Gatō",
        "requiredMissionId": "the-shipping-magnate",
        "facePicture": "https://i.imgur.com/s6JYPbl.png",
        "characterdeescription": "A ruthless shipping magnate who controls the Land of Waves through his vast fortune and an army of hired mercenaries. Gatō uses intimidation, betrayal, and his powerful influence to eliminate anyone who threatens his empire.",
        "passive": {
            "name": "Powerful Influence",
            "icon": "https://i.imgur.com/BF3LeEB.png",
            "description": "Whenever an enemy affected by Bounty Contract is killed, Gatō's team gains 2 random chakra. This effect can only occur once per contract."
        },
        "skills": [
            {
                "id": "gato-hired-help",
                "name": "Hired Help",
                "skillimage": "https://i.imgur.com/5ceH3VV.png",
                "skilldescription": "Gatō deals 20 physical damage to one enemy. If that enemy is affected by Bounty Contract, this skill instead deals 25 physical damage and stuns their Strategic skills for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "gato_bounty_contract",
                            "conditionalAmount": 25
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "gato_hired_help_strategic_stun",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "gato_bounty_contract"
                        },
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "strategic"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's Strategic skills are stunned by Hired Help."
                        }
                    }
                ]
            },
            {
                "id": "gato-bounty-contract",
                "name": "Bounty Contract",
                "skillimage": "https://i.imgur.com/T8WiPcL.png",
                "skilldescription": "Gatō places a bounty on one enemy for 3 turns. During this time, harmful skills used by Gatō's allies deal 5 additional non-affliction damage to that enemy. Only one Bounty Contract can be active at a time.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "gato_bounty_contract",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "uniqueEnemyMarkFromSource": true,
                            "bonusDamageFromSourceAlliesNonAfflictionFlat": 5,
                            "onMarkedTargetDeathGainChakra": {
                                "amount": 2
                            },
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Gatō's allies deal 5 additional non-affliction damage to this character. If this character dies, Gatō's team gains 2 random chakra."
                        }
                    }
                ]
            },
            {
                "id": "gato-no-loose-ends",
                "name": "No Loose Ends",
                "skillimage": "https://i.imgur.com/OoFNLHy.png",
                "skilldescription": "Gatō deals 15 physical damage to all enemies. If an enemy is affected by Bounty Contract, that enemy also takes 15 piercing damage and Bounty Contract ends.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "target",
                            "statusId": "gato_bounty_contract",
                            "statusFromActor": true
                        },
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "remove_status",
                        "statusId": "gato_bounty_contract",
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "target",
                            "statusId": "gato_bounty_contract",
                            "statusFromActor": true
                        },
                        "metadata": {
                            "deferUntilAfterDamage": true
                        }
                    }
                ]
            },
            {
                "id": "gato-hide-behind-the-help",
                "name": "Hide Behind the Help",
                "skillimage": "https://i.imgur.com/ypTuQ0e.png",
                "skilldescription": "Gatō becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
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
        ]
    },
    {
        "id": "zori-and-waraji",
        "characterId": "zori-and-waraji",
        "name": "Zōri & Waraji",
        "requiredMissionId": "gatos-enforcers",
        "facePicture": "https://i.imgur.com/EIsg1h5.png",
        "characterdeescription": "Mercenary swordsmen hired as personal bodyguards by Gatō, Zōri and Waraji enforce his ruthless control over the Land of Waves. The pair rely on their blades and intimidation to carry out their employer's orders, even threatening Tazuna's family to halt construction of the bridge. Working together, they overwhelm their enemies with swift strikes and relentless aggression.",
        "passive": {
            "name": "Forced Entry",
            "icon": "https://i.imgur.com/6wswhvT.png",
            "description": "At the start of the battle, Zōri & Waraji deal 10 physical damage to all enemies.",
            "startDamageAllEnemies": {
                "amount": 10,
                "classes": [
                    "Physical"
                ]
            }
        },
        "skills": [
            {
                "id": "zori-and-waraji-iaido",
                "name": "Zōri's Iaidō",
                "skillimage": "https://i.imgur.com/ghsKrge.png",
                "skilldescription": "Zōri deals 25 piercing physical damage to an enemy. For 1 turn, Waraji's Savage Slash deals an additional 10 damage.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 25,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "zori_and_waraji_savage_slash_bonus",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "turnDurationAnchor": "source_turn",
                            "skillDamageBonuses": {
                                "zori-and-waraji-savage-slash": 10
                            },
                            "tooltipText": "Waraji's Savage Slash deals 10 additional damage."
                        }
                    }
                ]
            },
            {
                "id": "zori-and-waraji-savage-slash",
                "name": "Waraji's Savage Slash",
                "skillimage": "https://i.imgur.com/yDtMIqS.png",
                "skilldescription": "Waraji destroys an enemy's destructible defense and deals 15 physical damage to them. For 1 turn, Zōri's Iaidō deals an additional 10 damage.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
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
                        "amount": 15,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "zori_and_waraji_iaido_bonus",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "turnDurationAnchor": "source_turn",
                            "skillDamageBonuses": {
                                "zori-and-waraji-iaido": 10
                            },
                            "tooltipText": "Zōri's Iaidō deals 10 additional damage."
                        }
                    }
                ]
            },
            {
                "id": "zori-and-waraji-bodyguards",
                "name": "Bodyguards",
                "skillimage": "https://i.imgur.com/51dDIFU.png",
                "skilldescription": "For 3 turns, enemy skills that target all enemies instead target only Zōri & Waraji. During this time, Zōri & Waraji have 5 damage reduction. This effect ends if they die.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "zori_and_waraji_bodyguards",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "redirectEnemyAreaSkillsToSelf": true,
                            "damageReductionFlat": 5,
                            "tooltipText": "Enemy skills that target all enemies target only Zōri & Waraji. Zōri & Waraji have 5 damage reduction."
                        }
                    }
                ]
            },
            {
                "id": "zori-and-waraji-take-cover",
                "name": "Take Cover",
                "skillimage": "https://i.imgur.com/q8dKy5X.png",
                "skilldescription": "Zōri & Waraji become invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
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
        ]
    },
    {
        "id": "yamanaka-ino",
        "characterId": "yamanaka-ino",
        "name": "Yamanaka Ino",
        "facePicture": "https://i.imgur.com/h2p3QjN.png",
        "characterdeescription": "A confident young kunoichi from Konohagakure's Yamanaka clan, Ino specializes in secret techniques that allow her to transfer her consciousness into another person's body. During the Chūnin Exams, her rivalry with Sakura reveals a clever and resourceful fighter capable of deceiving opponents into falling for her carefully prepared traps.",
        "passive": {
            "name": "Art of the Valentine",
            "icon": "https://i.imgur.com/kZPSOwC.png",
            "description": "When Ino successfully stuns an enemy, Mind Transfer Feint deals 5 additional Chakra damage on its next use.",
            "nextSkillDamageBonusOnStun": {
                "skillId": "yamanaka-ino-mind-transfer-feint",
                "amount": 5
            }
        },
        "skills": [
            {
                "id": "yamanaka-ino-mind-transfer-feint",
                "name": "Mind Transfer Feint",
                "skillimage": "https://i.imgur.com/1RddcCQ.png",
                "skilldescription": "Ino deals 20 Chakra damage to one enemy. After Ino stuns an enemy, its next use deals 5 additional Chakra damage.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "skillClasses": [
                                "Chakra"
                            ]
                        }
                    }
                ]
            },
            {
                "id": "yamanaka-ino-mind-body-switch",
                "name": "Mind Body Switch",
                "skillimage": "https://i.imgur.com/cKdM0Dy.png",
                "skilldescription": "Ino stuns one enemy for 2 turns. During this time, this skill is replaced by Forced Betrayal. If Ino is stunned, Mind Body Switch ends.",
                "energy": [
                    "Genjutsu",
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Chakra",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "ino_mind_body_switch_target",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "ongoingClass": "control",
                            "endsOnAnySourceStun": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Mind Body Switch: all skills are stunned while Ino maintains control."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "ino_mind_body_switch_active",
                        "duration": 2,
                        "scope": "self",
                        "condition": {
                            "scope": "target",
                            "statusId": "ino_mind_body_switch_target",
                            "statusFromActor": true
                        },
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "control",
                            "endsOnAnySourceStun": true,
                            "linkedTargetStatusId": "ino_mind_body_switch_target",
                            "copyTargetKeyToKeys": [
                                "linkedTargetKey"
                            ],
                            "skillReplacements": {
                                "yamanaka-ino-mind-body-switch": "yamanaka-ino-forced-betrayal"
                            },
                            "tooltipText": "Mind Body Switch is replaced by Forced Betrayal while the target is controlled."
                        }
                    }
                ]
            },
            {
                "id": "yamanaka-ino-chakra-hair-strand-trap",
                "name": "Chakra Hair Strand Trap",
                "skillimage": "https://i.imgur.com/7m4IPdu.png",
                "skilldescription": "Ino places an invisible trap on one enemy for 2 turns. The first time that enemy uses a new harmful skill, their Physical and Chakra skills are stunned for 1 turn, and the trap ends.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "ino_hair_strand_trap",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "invisible": true,
                            "hideTooltipFromUnitOwner": true,
                            "onOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillHarmfulOnly": true,
                            "onOwnerUseSkillEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "ino_hair_strand_stun",
                                    "duration": 1,
                                    "fresh": true,
                                    "scope": "self",
                                    "metadata": {
                                        "harmful": true,
                                        "cannotUseSkillClasses": [
                                            "physical",
                                            "chakra"
                                        ],
                                        "tooltipText": "Physical and Chakra skills are stunned."
                                    }
                                }
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "The next harmful skill triggers a Physical and Chakra stun."
                        }
                    }
                ]
            },
            {
                "id": "yamanaka-ino-ino-block",
                "name": "Ino Block",
                "skillimage": "https://i.imgur.com/bgwFeRq.png",
                "skilldescription": "Yamanaka Ino becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "ino_block",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Ino is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "yamanaka-ino-forced-betrayal",
                "name": "Forced Betrayal",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/TX3m6tw.png",
                "skilldescription": "Ino deals 30 physical damage to one enemy through Mind Body Switch.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "targetCondition": {
                    "statusId": "ino_mind_body_switch_target",
                    "statusFromActor": true
                },
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant",
                    "Unique"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "target",
                        "metadata": {
                            "damageSourceControlledStatusId": "ino_mind_body_switch_target"
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "sarutobi-konohamaru",
        "characterId": "sarutobi-konohamaru",
        "name": "Sarutobi Konohamaru",
        "requiredMissionId": "a-new-generation",
        "facePicture": "https://i.imgur.com/dlJ8ue3.png",
        "characterdeescription": "The spirited grandson of the Third Hokage, Konohamaru strives to escape his family's shadow through sheer grit, pranks, and an unbreakable rivalry with Naruto. In battle, he sows chaotic disruption using rudimentary traps, clumsy camouflage, and outrageous distractions to trip up opponents and protect his allies.",
        "passive": {
            "name": "Stubborn Rivalry",
            "icon": "https://i.imgur.com/j7YvGKz.png",
            "description": "Whenever Konohamaru takes 30 or more damage in a single turn, he gains 10 destructible defense for 2 turns and his next attack deals 10 additional damage.",
            "damageTakenInTurn": {
                "threshold": 30,
                "defensePoints": 10,
                "defenseDuration": 2,
                "defenseStatusId": "konohamaru_rivalry_defense",
                "attackStatusId": "konohamaru_rivalry_attack",
                "nextAttackDamage": 10
            }
        },
        "skills": [
            {
                "id": "sarutobi-konohamaru-cloak-of-invisibility-technique",
                "name": "Cloak of Invisibility Technique",
                "skillimage": "https://i.imgur.com/jYOQrWm.png",
                "skilldescription": "Konohamaru covers himself or an ally with a camouflage sheet. The target ignores all damage dealt to them for 1 turn. If the target is targeted during this turn, Konohamaru jumps out, deals 15 damage to the attacker, and stuns their Physical skills for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self-or-single-ally",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "konohamaru_invisibility_cloak",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "ignoreAllDamage": true,
                            "onEnemySkillTargetedUseStatusSource": true,
                            "onEnemySkillTargetedDamageToSourceAmount": 15,
                            "onEnemySkillTargetedApplyStatusToSource": {
                                "statusId": "konohamaru_cloak_physical_stun",
                                "duration": 1,
                                "fresh": true,
                                "metadata": {
                                    "harmful": true,
                                    "cannotUseSkillClasses": [
                                        "physical"
                                    ],
                                    "tooltipText": "Physical skills are stunned by Konohamaru."
                                }
                            },
                            "tooltipText": "This character ignores all damage. When targeted, Konohamaru deals 15 damage to the attacker and stuns their Physical skills."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-konohamaru-sexy-jutsu-konohamaru-style",
                "name": "Sexy Jutsu: Konohamaru Style",
                "skillimage": "https://i.imgur.com/VJeRkMO.png",
                "skilldescription": "Konohamaru reduces all enemies' damage by 20 for 1 turn. During this time, each new Strategic skill an enemy uses permanently reduces their non-affliction damage by 5; this stacks. These effects end if Konohamaru dies.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "konohamaru_sexy_jutsu_debuff",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "damageDebuffFlat": 20,
                            "removeOnSourceDeath": true,
                            "onOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillClassesAny": [
                                "strategic"
                            ],
                            "persistOnOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillApplyStatusToOwner": {
                                "statusId": "konohamaru_sexy_jutsu_permanent_debuff",
                                "duration": 99,
                                "metadata": {
                                    "harmful": true,
                                    "permanent": true,
                                    "removeOnSourceDeath": true,
                                    "stackMetadataKey": "nonAfflictionDamageDebuffFlat",
                                    "stackDelta": 5,
                                    "stackMax": 9999,
                                    "tooltipTextTemplate": "This character deals {nonAfflictionDamageDebuffFlat} less non-affliction damage."
                                }
                            },
                            "tooltipText": "For 1 turn, this character deals 20 less damage. Each new Strategic skill permanently reduces their non-affliction damage by 5."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-konohamaru-shuriken-and-trap-ambush",
                "name": "Shuriken & Trap Ambush",
                "skillimage": "https://i.imgur.com/9eeMP2A.png",
                "skilldescription": "Konohamaru deals 20 damage to one enemy and 10 piercing damage to all other enemies. If an enemy targets him next turn, the attacker takes 10 counter damage.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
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
                        "type": "damage",
                        "amount": 10,
                        "scope": "other-enemies",
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "konohamaru_ambush_trap",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "onEnemySkillTargetedDamageToSourceAmount": 10,
                            "tooltipText": "If Konohamaru is targeted next turn, the attacker takes 10 counter damage."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-konohamaru-replacement-technique",
                "name": "Replacement Technique",
                "skillimage": "https://i.imgur.com/kYdI5MF.png",
                "skilldescription": "Konohamaru becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "konohamaru_replacement",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Konohamaru is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "ebisu",
        "characterId": "ebisu",
        "name": "Ebisu",
        "requiredMissionId": "private-lesson",
        "facePicture": "https://i.imgur.com/knE3OeU.png",
        "characterdeescription": "A special jōnin of the Hidden Leaf Village renowned for his expertise in teaching fundamental shinobi techniques, Ebisu serves as Konohamaru's private tutor before being assigned to train Naruto for the Chūnin Exams. Though strict and often self-important, he is a capable instructor whose disciplined approach emphasizes precise chakra control and mastery of the basics.",
        "passive": {
            "name": "Mentor Fundamentals",
            "icon": "https://i.imgur.com/CjXRc1e.png",
            "description": "At the start of the match and every 3 turns thereafter, Ebisu's team gains 1 Random chakra. Whenever Ebisu or an ally uses a skill costing 2 or more chakra, that character gains 10 destructible defense for 1 turn. This defense cannot stack with itself.",
            "teamRandomChakraAtMatchStart": 1,
            "teamRandomChakraEveryOwnTurns": 3,
            "teamSkillCostDefense": {
                "minimumCost": 2,
                "points": 10,
                "duration": 1,
                "statusId": "ebisu_mentor_fundamentals_defense"
            }
        },
        "skills": [
            {
                "id": "ebisu-water-walking",
                "name": "Water Walking",
                "skillimage": "https://i.imgur.com/NdSN8te.png",
                "skilldescription": "Ebisu grants himself or one ally 10 destructible defense for 2 turns. During this time, the next skill they use costs 1 less Random chakra.",
                "energy": [
                    "Random"
                ],
                "target": "self-or-single-ally",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "ebisu_water_walking_defense",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 10,
                            "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense from Water Walking."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "ebisu_water_walking_discount",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "randomCostReduction": 1,
                            "onOwnerUseSkillTrigger": true,
                            "tooltipText": "The next skill this character uses costs 1 less Random chakra."
                        }
                    }
                ]
            },
            {
                "id": "ebisu-textbook-taijutsu",
                "name": "Textbook Taijutsu",
                "skillimage": "https://i.imgur.com/OHP9ulW.png",
                "skilldescription": "Ebisu deals 20 physical damage to one enemy. For 1 turn, the next harmful Physical skill that enemy uses will be countered, dealing 10 physical damage to them.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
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
                        "statusId": "ebisu_textbook_counter",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "triggerOnlyOnOwnerSkillUse": true,
                            "triggerOnEnemyHarmfulSkillClassesAny": [
                                "physical"
                            ],
                            "counterCancelsSkill": true,
                            "counterDamage": 10,
                            "counterDamageSkillClasses": [
                                "Physical"
                            ],
                            "counterDamageAttributedToStatusSource": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "The next harmful Physical skill this character uses is countered and deals 10 physical damage to them.",
                            "visibleCounter": true
                        }
                    }
                ]
            },
            {
                "id": "ebisu-strict-discipline",
                "name": "Strict Discipline",
                "skillimage": "https://i.imgur.com/AVnlbkW.png",
                "skilldescription": "Ebisu deals 15 affliction damage to one enemy. For 2 turns, that enemy's harmful skills cost 1 additional Random chakra. This effect cannot stack.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Affliction",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "ebisu_strict_discipline",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "randomCostIncreaseForHarmfulSkills": 1,
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "tooltipText": "Harmful skills cost 1 additional Random chakra."
                        }
                    }
                ]
            },
            {
                "id": "ebisu-to-the-skies",
                "name": "To The Skies",
                "skillimage": "https://i.imgur.com/P0U83h1.png",
                "skilldescription": "Ebisu becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "ebisu_to_the_skies",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Ebisu is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "aburame-shino",
        "characterId": "aburame-shino",
        "name": "Aburame Shino",
        "facePicture": "https://i.imgur.com/DK29xuX.png",
        "characterdeescription": "A quiet and observant genin of the Aburame clan, Shino fights alongside the parasitic kikaichū insects that inhabit his body and feed on chakra. His calculated approach to combat allows him to overwhelm opponents before they realize the danger they are in.",
        "passive": {
            "name": "Kikaichu Insects",
            "icon": "https://i.imgur.com/DTkIRmc.png",
            "description": "Shino is immune to chakra removal and stealing.",
            "immuneToChakraRemovalAndStealing": true
        },
        "skills": [
            {
                "id": "aburame-shino-female-bug",
                "name": "Female Bug",
                "skillimage": "https://i.imgur.com/NZvHesR.png",
                "skilldescription": "Shino permanently marks one enemy not already affected by Female Bug. Whenever that enemy uses a skill that costs chakra, they take 5 affliction damage for each chakra spent. Only one enemy can be marked at a time. This effect ends when Shino dies.",
                "energy": [],
                "target": "single-enemy",
                "targetCondition": {
                    "missingStatusId": "aburame_shino_female_bug"
                },
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "remove_status",
                        "statusId": "aburame_shino_female_bug",
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "target",
                            "statusId": "aburame_shino_female_bug",
                            "statusFromActor": true
                        }
                    },
                    {
                        "type": "remove_status",
                        "statusId": "aburame_shino_infestation_debuff",
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "target",
                            "statusId": "aburame_shino_infestation_debuff",
                            "statusFromActor": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "aburame_shino_female_bug",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "removeOnSourceDeath": true,
                            "onOwnerUseChakraSpentAfflictionDamagePerChakra": 5,
                            "tooltipText": "Each chakra spent on a skill deals 5 affliction damage. This mark ends when Shino dies."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "aburame_shino_infestation_debuff",
                        "duration": 99,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "aburame_shino_infestation",
                            "statusFromActor": true
                        },
                        "metadata": {
                            "harmful": true,
                            "removeOnSourceDeath": true,
                            "nonAfflictionDamageDebuffFlat": 5,
                            "tooltipText": "Infestation and Female Bug reduce this character’s non-affliction damage by 5."
                        }
                    }
                ]
            },
            {
                "id": "aburame-shino-chakra-leach",
                "name": "Chakra Leech",
                "skillimage": "https://i.imgur.com/uZIMY17.png",
                "skilldescription": "This skill has a starting cooldown of 1. Shino steals 1 chakra from an enemy. If the target is affected by Female Bug, Shino also reduces their non-affliction damage by 15 for 1 turn. If the target is affected by Infestation, they also take 10 affliction damage.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "startingCooldown": 1,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "drain_chakra_random_from_target_to_self",
                        "amount": 1,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "aburame_shino_chakra_leech_debuff",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "aburame_shino_female_bug",
                            "statusFromActor": true
                        },
                        "metadata": {
                            "harmful": true,
                            "nonAfflictionDamageDebuffFlat": 15,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character deals 15 less non-affliction damage for 1 turn."
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "aburame_shino_infestation",
                            "statusFromActor": true,
                            "requireMatch": true
                        },
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    }
                ]
            },
            {
                "id": "aburame-shino-infestation",
                "name": "Infestation",
                "skillimage": "https://i.imgur.com/vPf2DKk.png",
                "skilldescription": "Shino infests one enemy who is not already affected by Infestation. That enemy takes 10 affliction damage on the first turn, then 5 affliction damage each turn until Shino dies. If they are affected by Female Bug, they also deal 5 less non-affliction damage.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "targetCondition": {
                    "missingStatusId": "aburame_shino_infestation"
                },
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "aburame_shino_infestation",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 5,
                            "turnEndTrigger": "source_turn",
                            "removeOnSourceDeath": true,
                            "tooltipText": "This character takes 5 affliction damage each turn until Shino dies."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "aburame_shino_infestation_debuff",
                        "duration": 99,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "aburame_shino_female_bug",
                            "statusFromActor": true
                        },
                        "metadata": {
                            "harmful": true,
                            "removeOnSourceDeath": true,
                            "nonAfflictionDamageDebuffFlat": 5,
                            "tooltipText": "Infestation and Female Bug reduce this character’s non-affliction damage by 5."
                        }
                    }
                ]
            },
            {
                "id": "aburame-shino-insect-clone",
                "name": "Insect Clone",
                "skillimage": "https://i.imgur.com/O4Ar57o.png",
                "skilldescription": "Shino becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Shino is invulnerable."
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "hyuuga-hinata",
        "characterId": "hyuuga-hinata",
        "name": "Hyuuga Hinata",
        "facePicture": "https://i.imgur.com/p06GvRH.png",
        "characterdeescription": "A timid genin of the Hyuuga clan, Hinata possesses the powerful Byakugan but struggles with a lack of confidence in her own abilities. Inspired by Naruto's determination, she seeks to overcome her insecurities and prove herself worthy of her clan's legacy.",
        "passive": {
            "name": "Shy Byakugan",
            "icon": "https://i.imgur.com/G3R99oG.png",
            "description": "After 4 turns, Hinata awakens her Byakugan, permanently enhancing her skills. This effect activates early if an ally falls below 50 health.",
            "awakening": {
                "statusId": "hyuuga_hinata_shy_byakugan_awakened",
                "afterOwnerTurns": 4,
                "allyHpBelow": 50,
                "clearCooldownSkillIds": [
                    "hyuuga-hinata-hinata-gentle-fist"
                ],
                "metadata": {
                    "helpful": true,
                    "permanent": true,
                    "cannotBeCleansed": true,
                    "skillCooldownOverridesBySkillId": {
                        "hyuuga-hinata-hinata-gentle-fist": 0
                    },
                    "tooltipText": "Shy Byakugan has awakened. Hinata Gentle Fist has no cooldown and Eight Trigrams 64 Palms is available."
                }
            }
        },
        "skills": [
            {
                "id": "hyuuga-hinata-hinata-gentle-fist",
                "name": "Hinata Gentle Fist",
                "skillimage": "https://i.imgur.com/ViRXQMp.png",
                "skilldescription": "Hinata deals 15 physical damage to an enemy and reduces their non-affliction damage by 10 for 1 turn. While Shy Byakugan is active, this skill has no cooldown.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hyuuga_hinata_gentle_fist_debuff",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "nonAfflictionDamageDebuffFlat": 10,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character deals 10 less non-affliction damage for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "hyuuga-hinata-eight-trigrams-64-palms",
                "name": "Eight Trigrams 64 Palms",
                "skillimage": "https://i.imgur.com/ADoVhoI.png",
                "skilldescription": "Requires Shy Byakugan. Hinata deals 5 physical damage to all enemies, heals all allies for 5 health, and gives all allies 5 damage reduction for 1 turn. This skill's damage and healing are increased by 5 for 1 turn after use.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "actorCondition": {
                    "statusId": "hyuuga_hinata_shy_byakugan_awakened"
                },
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "heal",
                        "amount": 5,
                        "scope": "all-allies"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hyuuga_hinata_64_palms_reduction",
                        "duration": 1,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 5,
                            "tooltipText": "This character has 5 damage reduction for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hyuuga_hinata_64_palms_boost",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "hyuuga-hinata-eight-trigrams-64-palms": 5
                            },
                            "skillHealingBonuses": {
                                "hyuuga-hinata-eight-trigrams-64-palms": 5
                            },
                            "tooltipText": "Eight Trigrams 64 Palms deals 5 more damage and heals 5 more health for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "hyuuga-hinata-secret-ointment",
                "name": "Secret Ointment",
                "skillimage": "https://i.imgur.com/8y7PIEz.png",
                "skilldescription": "Hinata applies a healing ointment to herself or an ally, restoring 5 health each turn for 4 turns. During this time, all other healing received by the target is increased by 5. This effect cannot be reapplied while active.",
                "energy": [
                    "Random"
                ],
                "target": "self-or-single-ally",
                "damage": 0,
                "cooldown": 1,
                "targetCondition": {
                    "missingStatusId": "hyuuga_hinata_secret_ointment"
                },
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "hyuuga_hinata_secret_ointment",
                        "duration": 4,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "turnEndHealFlat": 5,
                            "turnEndTrigger": "source_turn",
                            "triggerOnApply": true,
                            "turnDurationAnchor": "source_turn",
                            "healReceivedBonusFlat": 5,
                            "tooltipText": "This character heals 5 health each turn for 4 turns and receives 5 additional health from other healing."
                        }
                    }
                ]
            },
            {
                "id": "hyuuga-hinata-hinata-block",
                "name": "Hinata Block",
                "skillimage": "https://i.imgur.com/ksxbj3P.png",
                "skilldescription": "Hinata becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Hinata is invulnerable."
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "inuzuka-kiba",
        "characterId": "inuzuka-kiba",
        "name": "Inuzuka Kiba",
        "facePicture": "https://i.imgur.com/1uY4Ta3.png",
        "characterdeescription": "A headstrong and competitive genin of Team 8, Kiba relies on the Inuzuka clan's heightened senses and ferocious fighting techniques to overwhelm his opponents. Confident in his abilities and eager to prove his strength, he charges into battle with reckless enthusiasm.",
        "passive": {
            "name": "Heightened Senses",
            "icon": "https://i.imgur.com/0ctBe2q.png",
            "description": "Kiba can see invisible enemy skills.",
            "revealInvisibleSkills": true
        },
        "skills": [
            {
                "id": "inuzuka-kiba-dynamic-air-marking",
                "name": "Dynamic Air Marking",
                "skillimage": "https://i.imgur.com/ImizG0d.png",
                "skilldescription": "Kiba marks an enemy for 4 turns. During this time, they cannot reduce incoming damage or become invulnerable, and their counter effects are ignored. This skill cannot be used on an enemy already affected by it.",
                "energy": [],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant",
                    "Unique"
                ],
                "targetCondition": {
                    "missingStatusId": "inuzuka_kiba_dynamic_air_marking"
                },
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_dynamic_air_marking",
                        "duration": 4,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "ignoreCounters": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character cannot reduce incoming damage or become invulnerable, and their counter effects are ignored."
                        }
                    }
                ]
            },
            {
                "id": "inuzuka-kiba-garouga",
                "name": "Garouga",
                "skillimage": "https://i.imgur.com/2zAwPJv.png",
                "skilldescription": "Kiba deals 30 physical damage to one enemy. If they are affected by Dynamic Air Marking, Garouga costs 1 less random chakra for 1 turn.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_garouga_discount",
                        "duration": 1,
                        "scope": "self",
                        "condition": {
                            "scope": "target",
                            "statusId": "inuzuka_kiba_dynamic_air_marking"
                        },
                        "metadata": {
                            "helpful": true,
                            "skillCostOverridesBySkillId": {
                                "inuzuka-kiba-garouga": {
                                    "energy": [
                                        "Taijutsu"
                                    ]
                                }
                            },
                            "tooltipText": "Garouga costs 1 less random chakra for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "inuzuka-kiba-double-headed-wolf",
                "name": "Double Headed Wolf",
                "skillimage": "https://i.imgur.com/rfOPouH.png",
                "skilldescription": "Kiba and all allies become invulnerable to enemy physical skills for 1 turn. The following turn, Garouga is replaced by Double Garouga.",
                "energy": [
                    "Bloodline"
                ],
                "target": "all-allies",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_double_headed_wolf_protection",
                        "duration": 1,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "invulnerableToSkillClasses": [
                                "physical"
                            ],
                            "tooltipText": "This character is invulnerable to enemy physical skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_double_headed_wolf_form",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "inuzuka-kiba-garouga": "inuzuka-kiba-double-garouga"
                            },
                            "tooltipText": "Garouga is replaced by Double Garouga next turn."
                        }
                    }
                ]
            },
            {
                "id": "inuzuka-kiba-smoke-bomb",
                "name": "Smoke Bomb",
                "skillimage": "https://i.imgur.com/DHgVzdv.png",
                "skilldescription": "Kiba becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_smoke_bomb",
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
                "id": "inuzuka-kiba-double-garouga",
                "name": "Double Garouga",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/jLD3s0g.png",
                "skilldescription": "Kiba deals 30 physical damage to one enemy and 30 physical damage to a different random enemy. If either is affected by Dynamic Air Marking, Garouga costs 1 less random chakra for 1 turn.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "target"
                    },
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "random-other-enemy",
                        "metadata": {
                            "randomScopeGroupKey": "kiba_double_garouga_secondary"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_garouga_discount",
                        "duration": 1,
                        "scope": "self",
                        "condition": {
                            "scope": "target",
                            "statusId": "inuzuka_kiba_dynamic_air_marking"
                        },
                        "metadata": {
                            "helpful": true,
                            "skillCostOverridesBySkillId": {
                                "inuzuka-kiba-garouga": {
                                    "energy": [
                                        "Taijutsu"
                                    ]
                                }
                            },
                            "tooltipText": "Garouga costs 1 less random chakra for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_garouga_discount",
                        "duration": 1,
                        "scope": "random-other-enemy",
                        "applyToSource": true,
                        "condition": {
                            "scope": "target",
                            "statusId": "inuzuka_kiba_dynamic_air_marking"
                        },
                        "metadata": {
                            "helpful": true,
                            "randomScopeGroupKey": "kiba_double_garouga_secondary",
                            "skillCostOverridesBySkillId": {
                                "inuzuka-kiba-garouga": {
                                    "energy": [
                                        "Taijutsu"
                                    ]
                                }
                            },
                            "tooltipText": "Garouga costs 1 less random chakra for 1 turn."
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "rock-lee",
        "characterId": "rock-lee",
        "name": "Rock Lee",
        "facePicture": "https://i.imgur.com/LUA3QK2.jpg",
        "characterdeescription": "A hardworking genin of Team Guy, Rock Lee lacks the ability to use ninjutsu or genjutsu and has devoted himself entirely to mastering taijutsu. Through relentless training and unwavering determination, he seeks to prove that hard work can overcome natural talent.",
        "passive": {
            "name": "Gate Opening",
            "icon": "https://i.imgur.com/P9VlwlX.jpg",
            "description": "Whenever Lee uses a physical skill, he opens 1 Gate, up to 5 times. Each Gate Opening increases his physical damage by 5. Upon opening his fifth Gate, Lee cleanses himself, gains 1 taijutsu chakra, takes 50 affliction damage that cannot kill him, and becomes invulnerable for 1 turn."
        },
        "startStatuses": [
            {
                "statusId": "rock_lee_gate_opening_trigger",
                "duration": 99,
                "metadata": {
                    "permanent": true,
                    "cannotBeCleansed": true,
                    "hideTooltip": true,
                    "onOwnerUseSkillTrigger": true,
                    "preserveOnOwnerUseSkillTrigger": true,
                    "onOwnerUseSkillClassesAny": [
                        "Physical"
                    ],
                    "onOwnerUseSkillApplyStatusToOwner": {
                        "statusId": "rock_lee_gate_openings",
                        "duration": 99,
                        "metadata": {
                            "helpful": true,
                            "cannotBeCleansed": true,
                            "stackMetadataKey": "gateCount",
                            "stackDelta": 1,
                            "stackMax": 5,
                            "stackDerivedNumericKeys": {
                                "gateDamageBonus": 5
                            },
                            "tooltipTextTemplate": "Lee has opened {gateCount} Gates and deals {gateDamageBonus} additional physical damage.",
                            "applyStatusAtStack": {
                                "metadataKey": "gateCount",
                                "value": 5,
                                "statusId": "rock_lee_fifth_gate_skills",
                                "duration": 99,
                                "metadata": {
                                    "helpful": true,
                                    "cannotBeCleansed": true,
                                    "onOwnerKillSourceSkillIdsAny": [
                                        "rock-lee-final-lotus"
                                    ],
                                    "onOwnerKillTargetRelation": "enemy",
                                    "onOwnerKillApplyStatusToSelf": {
                                        "statusId": "rock_lee_final_lotus_immortal",
                                        "duration": 1,
                                        "fresh": true,
                                        "metadata": {
                                            "helpful": true,
                                            "minimumHp": 1,
                                            "tooltipText": "Lee cannot be killed for 1 turn."
                                        }
                                    },
                                    "skillReplacements": {
                                        "rock-lee-remove-training-weights": "rock-lee-final-lotus"
                                    },
                                    "tooltipText": "Remove Training Weights is replaced by Final Lotus."
                                }
                            }
                        }
                    }
                }
            }
        ],
        "skills": [
            {
                "id": "rock-lee-high-speed-taijutsu",
                "name": "High Speed Taijutsu",
                "skillimage": "https://i.imgur.com/roHIgPj.jpg",
                "skilldescription": "Lee deals 15 physical damage to one enemy and becomes invulnerable to physical skills for 1 turn. On the following turn, this skill can be used again for 1 random chakra. At 3 or more Gate Openings, its first use costs 1 less random chakra.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "energyBySourceStatusMetadata": {
                    "statusId": "rock_lee_gate_openings",
                    "metadataKey": "gateCount",
                    "tiers": [
                        {
                            "min": 3,
                            "energy": [
                                "Taijutsu"
                            ]
                        }
                    ]
                },
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "harmfulOnly": true,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        }
                    },
                    {
                        "type": "gain_chakra",
                        "scope": "self",
                        "chakraType": "taijutsu",
                        "amount": 1,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        }
                    },
                    {
                        "type": "damage",
                        "scope": "self",
                        "amount": 50,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "afflictionDamage": true,
                            "minimumHp": 1,
                            "skillClasses": [
                                "Affliction"
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_fifth_gate_invulnerable",
                        "duration": 1,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Lee is invulnerable for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_fifth_gate_used",
                        "duration": 99,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "Lee has opened his fifth Gate."
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target",
                        "metadata": {
                            "bonusPerStatusMetadata": {
                                "scope": "self",
                                "statusId": "rock_lee_gate_openings",
                                "metadataKey": "gateCount",
                                "multiplier": 5
                            }
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_high_speed_physical_invulnerable",
                        "duration": 1,
                        "metadata": {
                            "helpful": true,
                            "invulnerableToSkillClasses": [
                                "physical"
                            ],
                            "tooltipText": "Lee is invulnerable to physical skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_high_speed_follow_up",
                        "duration": 1,
                        "metadata": {
                            "helpful": true,
                            "turnDurationAnchor": "source_turn",
                            "skillReplacements": {
                                "rock-lee-high-speed-taijutsu": "rock-lee-high-speed-follow-up"
                            },
                            "tooltipText": "High Speed Taijutsu can be used again next turn for 1 random chakra."
                        }
                    }
                ]
            },
            {
                "id": "rock-lee-front-lotus",
                "name": "Front Lotus",
                "skillimage": "https://i.imgur.com/xTW0rSg.jpg",
                "skilldescription": "Lee deals 35 physical damage to one enemy. At 3 or more Gate Openings, this skill costs 1 taijutsu chakra and 1 random chakra.",
                "energy": [
                    "Taijutsu",
                    "Taijutsu"
                ],
                "energyBySourceStatusMetadata": {
                    "statusId": "rock_lee_gate_openings",
                    "metadataKey": "gateCount",
                    "tiers": [
                        {
                            "min": 3,
                            "energy": [
                                "Taijutsu",
                                "Random"
                            ]
                        }
                    ]
                },
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "harmfulOnly": true,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        }
                    },
                    {
                        "type": "gain_chakra",
                        "scope": "self",
                        "chakraType": "taijutsu",
                        "amount": 1,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        }
                    },
                    {
                        "type": "damage",
                        "scope": "self",
                        "amount": 50,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "afflictionDamage": true,
                            "minimumHp": 1,
                            "skillClasses": [
                                "Affliction"
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_fifth_gate_invulnerable",
                        "duration": 1,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Lee is invulnerable for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_fifth_gate_used",
                        "duration": 99,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "Lee has opened his fifth Gate."
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 35,
                        "scope": "target",
                        "metadata": {
                            "bonusPerStatusMetadata": {
                                "scope": "self",
                                "statusId": "rock_lee_gate_openings",
                                "metadataKey": "gateCount",
                                "multiplier": 5
                            }
                        }
                    }
                ]
            },
            {
                "id": "rock-lee-remove-training-weights",
                "name": "Remove Training Weights",
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-048-gaara-vs-rock-lee-the-power-of-youth-explodes_/cap_13-42_678c.jpg",
                "skilldescription": "Lee removes his training weights, causing his physical skills to deal 10 less damage but ignore counters, reflects, and invulnerability for the rest of the battle. Lee also gains 1 random chakra. This skill cannot be used while active. At 5 Gate Openings, this skill is replaced by Final Lotus.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "actorCondition": {
                    "missingStatusId": "rock_lee_training_weights_removed"
                },
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_training_weights_removed",
                        "duration": 99,
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "damageDebuffBySkillClass": {
                                "physical": 10
                            },
                            "uncounterableSkillIds": [
                                "rock-lee-high-speed-taijutsu",
                                "rock-lee-high-speed-follow-up",
                                "rock-lee-front-lotus",
                                "rock-lee-final-lotus"
                            ],
                            "unreflectableSkillIds": [
                                "rock-lee-high-speed-taijutsu",
                                "rock-lee-high-speed-follow-up",
                                "rock-lee-front-lotus",
                                "rock-lee-final-lotus"
                            ],
                            "ignoreInvulnerabilityForSkillIds": [
                                "rock-lee-high-speed-taijutsu",
                                "rock-lee-high-speed-follow-up",
                                "rock-lee-front-lotus",
                                "rock-lee-final-lotus"
                            ],
                            "tooltipText": "Lee deals 10 less physical damage and ignores counters, reflects, and invulnerability with his physical skills."
                        }
                    },
                    {
                        "type": "gain_chakra",
                        "scope": "self",
                        "chakraType": "random",
                        "amount": 1
                    }
                ]
            },
            {
                "id": "rock-lee-lee-dodge",
                "name": "Lee Dodge",
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-048-gaara-vs-rock-lee-the-power-of-youth-explodes_/cap_12-21_5fa6.jpg",
                "skilldescription": "Lee becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_dodge",
                        "duration": 1,
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Lee is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "rock-lee-final-lotus",
                "name": "Final Lotus",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-050-the-fifth-gate-a-splendid-ninja-is-born/cap_04-41_363a.jpg",
                "skilldescription": "Lee executes one enemy. If successful, he becomes immortal for 1 turn.",
                "energy": [
                    "Taijutsu",
                    "Taijutsu",
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant",
                    "Unique"
                ],
                "effects": [
                    {
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "harmfulOnly": true,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        }
                    },
                    {
                        "type": "gain_chakra",
                        "scope": "self",
                        "chakraType": "taijutsu",
                        "amount": 1,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        }
                    },
                    {
                        "type": "damage",
                        "scope": "self",
                        "amount": 50,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "afflictionDamage": true,
                            "minimumHp": 1,
                            "skillClasses": [
                                "Affliction"
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_fifth_gate_invulnerable",
                        "duration": 1,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Lee is invulnerable for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_fifth_gate_used",
                        "duration": 99,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "Lee has opened his fifth Gate."
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 9999,
                        "scope": "target",
                        "metadata": {
                            "bonusPerStatusMetadata": {
                                "scope": "self",
                                "statusId": "rock_lee_gate_openings",
                                "metadataKey": "gateCount",
                                "multiplier": 5
                            }
                        }
                    }
                ]
            },
            {
                "id": "rock-lee-high-speed-follow-up",
                "name": "High Speed Taijutsu",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/roHIgPj.jpg",
                "skilldescription": "Lee deals 15 physical damage to one enemy and becomes invulnerable to physical skills for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "harmfulOnly": true,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        }
                    },
                    {
                        "type": "gain_chakra",
                        "scope": "self",
                        "chakraType": "taijutsu",
                        "amount": 1,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        }
                    },
                    {
                        "type": "damage",
                        "scope": "self",
                        "amount": 50,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "afflictionDamage": true,
                            "minimumHp": 1,
                            "skillClasses": [
                                "Affliction"
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_fifth_gate_invulnerable",
                        "duration": 1,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Lee is invulnerable for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_fifth_gate_used",
                        "duration": 99,
                        "condition": {
                            "all": [
                                {
                                    "statusMetadataAtLeast": {
                                        "statusId": "rock_lee_gate_openings",
                                        "metadataKey": "gateCount",
                                        "value": 5
                                    }
                                },
                                {
                                    "missingStatusId": "rock_lee_fifth_gate_used"
                                }
                            ]
                        },
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "Lee has opened his fifth Gate."
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target",
                        "metadata": {
                            "bonusPerStatusMetadata": {
                                "scope": "self",
                                "statusId": "rock_lee_gate_openings",
                                "metadataKey": "gateCount",
                                "multiplier": 5
                            }
                        }
                    },
                    {
                        "type": "apply_status",
                        "scope": "self",
                        "statusId": "rock_lee_high_speed_physical_invulnerable",
                        "duration": 1,
                        "metadata": {
                            "helpful": true,
                            "invulnerableToSkillClasses": [
                                "physical"
                            ],
                            "tooltipText": "Lee is invulnerable to physical skills."
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "tenten",
        "characterId": "tenten",
        "name": "Tenten",
        "facePicture": "https://i.imgur.com/NHZg6gh.png",
        "characterdeescription": "A hardworking genin of Team Guy, Tenten specializes in weapons combat, using summoning scrolls to unleash a vast arsenal of deadly projectiles. Determined to become a legendary kunoichi, she relies on precision, preparation, and relentless training to overcome her opponents.",
        "passive": {
            "name": "Sharp Tools",
            "icon": "https://i.imgur.com/4KEJ94b.png",
            "description": "Enemies who use a damaging skill on Tenten take 5 physical damage.",
            "onEnemySkillTargetedDamageToSourceAmount": 5,
            "onEnemySkillTargetedDamageToSourceSkillClasses": [
                "Physical"
            ],
            "onEnemySkillTargetedDamagingOnly": true
        },
        "skills": [
            {
                "id": "tenten-twin-rising-dragons",
                "name": "Twin Rising Dragons",
                "skillimage": "https://i.imgur.com/g4ksO57.png",
                "skilldescription": "Tenten deals 20 damage to one enemy and 10 damage to all others. All enemies will take 5 additional damage from 'Twin Rising Dragons Trap' and will have their Physical and Chakra damage lowered by 5 additional points from it. These marks are permanent and end when Tenten dies.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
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
                        "type": "damage",
                        "amount": 10,
                        "scope": "all-other-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tenten_twin_rising_dragons_mark",
                        "duration": 99,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "permanent": true,
                            "removeOnSourceDeath": true,
                            "bonusDamageFromSourceSkillsFlat": 5,
                            "mergeNumericAddKeys": [
                                "bonusDamageFromSourceSkillsFlat"
                            ],
                            "bonusDamageFromSourceCharacterId": "tenten",
                            "bonusDamageAppliesToSkillIds": [
                                "tenten-twin-rising-dragons-trap"
                            ],
                            "tooltipTextTemplate": "Twin Rising Dragons Trap deals {bonusDamageFromSourceSkillsFlat} additional damage and lowers Physical and Chakra damage by {bonusDamageFromSourceSkillsFlat} additional points."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tenten_twin_rising_dragons_mark",
                        "duration": 99,
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "self",
                            "statusId": "tenten_full_release_active"
                        },
                        "metadata": {
                            "harmful": true,
                            "permanent": true,
                            "removeOnSourceDeath": true,
                            "bonusDamageFromSourceSkillsFlat": 5,
                            "mergeNumericAddKeys": [
                                "bonusDamageFromSourceSkillsFlat"
                            ],
                            "bonusDamageFromSourceCharacterId": "tenten",
                            "bonusDamageAppliesToSkillIds": [
                                "tenten-twin-rising-dragons-trap"
                            ],
                            "tooltipTextTemplate": "Twin Rising Dragons Trap deals {bonusDamageFromSourceSkillsFlat} additional damage and lowers Physical and Chakra damage by {bonusDamageFromSourceSkillsFlat} additional points."
                        }
                    },
                    {
                        "type": "remove_status",
                        "statusId": "tenten_full_release_active",
                        "scope": "self",
                        "condition": {
                            "scope": "self",
                            "statusId": "tenten_full_release_active"
                        }
                    }
                ]
            },
            {
                "id": "tenten-twin-rising-dragons-trap",
                "name": "Twin Rising Dragons Trap",
                "skillimage": "https://i.imgur.com/LZze4F3.png",
                "skilldescription": "Tenten deals 5 damage to all enemies. For 1 turn, their Physical and Chakra damage is lowered by 5. All stacks of 'Twin Rising Dragons' are removed afterwards.",
                "energy": [
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tenten_twin_rising_dragons_trap_debuff",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "damageDebuffBySkillClass": {
                                "physical": 5,
                                "chakra": 5
                            },
                            "damageDebuffBySkillClassFromTargetStatus": {
                                "statusId": "tenten_twin_rising_dragons_mark",
                                "metadataKey": "bonusDamageFromSourceSkillsFlat",
                                "classes": [
                                    "physical",
                                    "chakra"
                                ]
                            },
                            "tooltipText": "This character deals 5 less Physical and Chakra damage for 1 turn."
                        }
                    },
                    {
                        "type": "remove_status",
                        "statusId": "tenten_twin_rising_dragons_mark",
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "target",
                            "statusId": "tenten_twin_rising_dragons_mark",
                            "statusFromActor": true
                        }
                    },
                    {
                        "type": "remove_status",
                        "statusId": "tenten_full_release_active",
                        "scope": "self",
                        "condition": {
                            "scope": "self",
                            "statusId": "tenten_full_release_active"
                        }
                    }
                ]
            },
            {
                "id": "tenten-twin-rising-dragons-full-release",
                "name": "Twin Rising Dragons Full Release",
                "skillimage": "https://i.imgur.com/4KGkFYx.png",
                "skilldescription": "Tenten becomes invulnerable to non-Strategic skills for 1 turn and improves her harmful skills until the next time she uses one; this does not stack. Twin Rising Dragons applies its non-damage effect twice, and Twin Rising Dragons Trap's damage reduction lasts 1 additional turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "tenten_full_release_invulnerability",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerableToNonStrategicSkills": true,
                            "tooltipText": "This character is invulnerable to non-Strategic skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tenten_full_release_active",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDurationBonuses": {
                                "tenten-twin-rising-dragons-trap": 1
                            },
                            "tooltipText": "Tenten's next harmful skill is improved. Twin Rising Dragons applies its mark twice, or Twin Rising Dragons Trap lowers Physical and Chakra damage for 1 additional turn."
                        }
                    }
                ]
            },
            {
                "id": "tenten-spiked-boulder-wall",
                "name": "Spiked Boulder Wall",
                "skillimage": "https://i.imgur.com/WcN7LHU.png",
                "skilldescription": "Tenten becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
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
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "neji-hyuuga",
        "characterId": "neji-hyuuga",
        "name": "Hyuuga Neji",
        "facePicture": "https://i.imgur.com/j5onpzd.png",
        "characterdeescription": "A gifted genin of the Hyuuga clan's branch family, Neji possesses exceptional mastery of the Byakugan and Gentle Fist fighting style. Cold and calculating, he believes that one's destiny is determined at birth and that no amount of effort can change it.",
        "passive": {
            "name": "Neji's Byakugan",
            "icon": "https://i.imgur.com/ymCAsBc.png",
            "description": "Neji's skills cannot be countered."
        },
        "skills": [
            {
                "id": "neji-hyuuga-neji-gentle-fist",
                "name": "Neji Gentle Fist",
                "skillimage": "https://i.imgur.com/svJIAbh.png",
                "skilldescription": "Neji deals 20 physical damage to one enemy for 2 turns. During this time, Eight Trigram Sixty-Four Palm will cost 1 Taijutsu, 1 Random chakra.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "cannotBeCountered": true,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "neji_hyuuga_neji_gentle_fist",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 20,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 20 physical damage from Neji Gentle Fist each turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "neji_hyuuga_gentle_fist_palm_cost",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "skillCostOverridesBySkillId": {
                                "neji-hyuuga-eight-trigrams-sixty-four-palms": {
                                    "energy": [
                                        "Taijutsu",
                                        "Random"
                                    ]
                                }
                            },
                            "tooltipText": "Eight Trigram Sixty-Four Palm costs 1 Taijutsu and 1 Random chakra."
                        }
                    }
                ]
            },
            {
                "id": "neji-hyuuga-eight-trigrams-revolving-heaven",
                "name": "Eight Trigram Heavenly Spin",
                "skillimage": "https://i.imgur.com/hB5n56N.png",
                "skilldescription": "Neji deals 15 physical damage to all enemies and becomes invulnerable for 1 turn. During this time, Eight Trigram Sixty-Four Palm will cost 1 Bloodline, 1 Random chakra.",
                "energy": [
                    "Bloodline"
                ],
                "target": "self-and-all-enemies",
                "damage": 0,
                "cooldown": 2,
                "cannotBeCountered": true,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "neji_hyuuga_heavenly_spin",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "skillCostOverridesBySkillId": {
                                "neji-hyuuga-eight-trigrams-sixty-four-palms": {
                                    "energy": [
                                        "Bloodline",
                                        "Random"
                                    ]
                                }
                            },
                            "tooltipText": "Neji is invulnerable. Eight Trigram Sixty-Four Palm costs 1 Bloodline and 1 Random chakra."
                        }
                    }
                ]
            },
            {
                "id": "neji-hyuuga-eight-trigrams-sixty-four-palms",
                "name": "Eight Trigram Sixty-Four Palm",
                "skillimage": "https://i.imgur.com/KgBRINj.png",
                "skilldescription": "Neji deals 35 physical damage to one enemy and removes 1 random chakra.",
                "energy": [
                    "Taijutsu",
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "cannotBeCountered": true,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 35,
                        "scope": "target"
                    },
                    {
                        "type": "remove_random_chakra",
                        "amount": 1,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "neji-hyuuga-byakugan-insight",
                "name": "Byakugan Insight",
                "skillimage": "https://i.imgur.com/Yw9xYPS.png",
                "skilldescription": "Neji becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "cannotBeCountered": true,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "gaara-of-the-desert",
        "characterId": "gaara-of-the-desert",
        "name": "Gaara of the Desert",
        "facePicture": "https://i.imgur.com/IiEAyw6.png",
        "characterdeescription": "A ruthless genin from the Hidden Sand Village, Gaara commands a seemingly endless supply of sand that protects him from harm and crushes his enemies. Feared for his merciless nature and mysterious abilities, he seeks to prove his existence through the lives of those who challenge him.",
        "passive": {
            "name": "Sand Flow",
            "icon": "https://i.imgur.com/qOFhrZc.png",
            "description": "Gaara has 5 unpierceable damage reduction. He gains 1 Sand Flow stack when damaged and 2 after a turn without taking damage, up to 8 stacks.",
            "unpierceableDamageReductionFlat": 5,
            "onDamageStackMetadataKey": "sandFlowStacks",
            "onDamageStackAmount": 1,
            "onUndamagedTurnStackMetadataKey": "sandFlowStacks",
            "onUndamagedTurnStackAmount": 2,
            "sandFlowStacks": 0,
            "stackCapsByKey": {
                "sandFlowStacks": 8
            },
            "stackTooltipTextTemplate": "Gaara has 5 unpierceable damage reduction and {sandFlowStacks} Sand Flow stacks (maximum 8)."
        },
        "skills": [
            {
                "id": "gaara-of-the-desert-sand-binding-coffin",
                "name": "Sand Binding Coffin",
                "skillimage": "https://i.imgur.com/3aST3cX.png",
                "skilldescription": "Gaara stuns one enemy for 1 turn and gains 2 Sand Flow stacks.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "gaara_sand_binding_coffin_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "tooltipText": "This character is stunned."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "gaara_of_the_desert_sand_flow",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "stackMetadataKey": "sandFlowStacks",
                            "stackDelta": 2,
                            "stackMax": 8,
                            "stackCapsByKey": {
                                "sandFlowStacks": 8
                            },
                            "tooltipTextTemplate": "Gaara has 5 unpierceable damage reduction and {sandFlowStacks} Sand Flow stacks (maximum 8)."
                        }
                    }
                ]
            },
            {
                "id": "gaara-of-the-desert-desert-funeral",
                "name": "Desert Funeral",
                "skillimage": "https://i.imgur.com/9do9XxC.png",
                "skilldescription": "Gaara deals 20 piercing physical damage to one enemy, plus 5 for each Sand Flow stack. All stacks are consumed. If the enemy falls to 10 health or less, they are executed.",
                "energy": [
                    "Bloodline",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 20,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "executeBelowHpThreshold": 10,
                            "bonusPerStatusMetadata": {
                                "scope": "self",
                                "statusId": "gaara_of_the_desert_sand_flow",
                                "metadataKey": "sandFlowStacks",
                                "multiplier": 5,
                                "consumeStacks": true
                            }
                        }
                    }
                ]
            },
            {
                "id": "gaara-of-the-desert-sand-sphere",
                "name": "Sand Sphere",
                "skillimage": "https://i.imgur.com/eUfA1nN.png",
                "skilldescription": "Gaara gains 25 destructible defense for 3 turns, plus 5 for each Sand Flow stack. All stacks are consumed. Enemies who use a skill on Gaara take 15 physical damage. This effect ends when Gaara uses another skill.",
                "energy": [
                    "Ninjutsu",
                    "Ninjutsu"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 5,
                "classes": [
                    "Strategic",
                    "Physical*",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "gaara_sand_sphere",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 25,
                            "scaleFromSourceStatusMetadata": {
                                "statusId": "gaara_of_the_desert_sand_flow",
                                "metadataKey": "sandFlowStacks",
                                "multiplier": 5,
                                "targetKeys": [
                                    "destructibleDefensePoints"
                                ],
                                "addToTargetKeys": true
                            },
                            "onEnemySkillTargetedDamageToSourceAmount": 15,
                            "onEnemySkillTargetedDamageToSourceSkillClasses": [
                                "Physical"
                            ],
                            "onOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillIdsAny": [
                                "gaara-of-the-desert-sand-binding-coffin",
                                "gaara-of-the-desert-desert-funeral",
                                "gaara-of-the-desert-sand-shield"
                            ],
                            "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense. Enemies who use a skill on them take 15 physical damage. This effect ends when this character uses another skill."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "gaara_of_the_desert_sand_flow",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "stackMetadataKey": "sandFlowStacks",
                            "stackDelta": -8,
                            "stackMax": 8,
                            "stackCapsByKey": {
                                "sandFlowStacks": 8
                            },
                            "tooltipTextTemplate": "Gaara has 5 unpierceable damage reduction and {sandFlowStacks} Sand Flow stacks (maximum 8)."
                        }
                    }
                ]
            },
            {
                "id": "gaara-of-the-desert-sand-shield",
                "name": "Sand Shield",
                "skillimage": "https://i.imgur.com/2oNtSkX.png",
                "skilldescription": "Gaara becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "gaara_sand_shield",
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
        ]
    },
    {
        "id": "kankuro",
        "characterId": "kankuro",
        "name": "Kankuro",
        "facePicture": "https://i.imgur.com/5uxGoSN.png",
        "characterdeescription": "A cunning genin of the Hidden Sand Village and older brother of Gaara, Kankuro specializes in controlling deadly puppets equipped with concealed weapons and traps. His deceptive fighting style allows him to outmaneuver opponents while keeping himself safely out of reach.",
        "passive": {
            "name": "Puppet Preparation",
            "icon": "https://i.imgur.com/Kya84CC.png",
            "description": "Kankuro begins the battle with 15 destructible defense. Whenever an enemy's skill is countered, this defense is renewed.",
            "onEnemySkillCounteredDefense": {
                "statusId": "kankuro_puppet_preparation_defense",
                "points": 15
            }
        },
        "startStatuses": [
            {
                "statusId": "kankuro_puppet_preparation_defense",
                "duration": 99,
                "metadata": {
                    "helpful": true,
                    "permanent": true,
                    "destructibleDefensePoints": 15,
                    "skillDurationBonuses": {
                        "kankuro-poison-bomb": 1
                    },
                    "tooltipTextTemplate": "Kankuro has {destructibleDefensePoints} destructible defense from Puppet Preparation."
                }
            }
        ],
        "skills": [
            {
                "id": "kankuro-black-secret-machine-one-shot",
                "name": "Black Secret Machine One Shot",
                "skillimage": "https://i.imgur.com/dHWzRYI.png",
                "skilldescription": "Kankuro unleashes his puppet's hidden weaponry, dealing 30 physical damage to an enemy. If the target is affected by Puppet Trap, this skill deals 15 additional damage.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "kankuro-poison-bomb",
                "name": "Poison Bomb",
                "skillimage": "https://i.imgur.com/vJFqLIY.png",
                "skilldescription": "Kankuro releases a cloud of poison, dealing 10 affliction damage to all enemies. Affected enemies ignore healing effects for 1 turn. While Puppet Preparation's destructible defense remains, the poison lasts 2 turns, dealing 10 affliction damage each turn and blocking healing for both. This skill starts on cooldown for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "startingCooldown": 1,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kankuro_poison_bomb_poison",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 10 affliction damage each turn from Poison Bomb."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kankuro_poison_bomb_no_heal",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "healReceivedMultiplier": 0,
                            "tooltipText": "This character ignores healing effects."
                        }
                    }
                ]
            },
            {
                "id": "kankuro-puppet-trap",
                "name": "Puppet Trap",
                "skillimage": "/assets/characters/kankuro-puppet-trap.jpg",
                "skilldescription": "Kankuro sets an invisible trap on an enemy for 1 turn. If they use a physical or strategic skill during this time, that skill is countered and their physical and strategic skills are stunned for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kankuro_puppet_trap",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "invisible": true,
                            "turnDurationAnchor": "source_turn",
                            "bonusDamageFromSourceSkillsFlat": 15,
                            "bonusDamageFromSourceCharacterId": "kankuro",
                            "bonusDamageAppliesToSkillIds": [
                                "kankuro-black-secret-machine-one-shot"
                            ],
                            "triggerOnlyOnOwnerSkillUse": true,
                            "triggerOnOwnerHelpfulSkill": true,
                            "triggerOnEnemyHarmfulSkillClassesAny": [
                                "strategic",
                                "physical"
                            ],
                            "counterCancelsSkill": true,
                            "counterStatusId": "kankuro_puppet_trap_stun",
                            "counterStatusDuration": 1,
                            "counterStatusMetadata": {
                                "harmful": true,
                                "cannotUseSkillClasses": [
                                    "physical",
                                    "strategic"
                                ],
                                "bonusDamageFromSourceSkillsFlat": 15,
                                "bonusDamageFromSourceCharacterId": "kankuro",
                                "bonusDamageAppliesToSkillIds": [
                                    "kankuro-black-secret-machine-one-shot"
                                ],
                                "tooltipText": "Physical and Strategic skills are stunned for 1 turn."
                            },
                            "tooltipText": "The next Physical or Strategic skill this character uses is countered and stuns their Physical and Strategic skills. While trapped, Black Secret Machine One Shot deals 15 extra damage. A counter renews Kankuro's 15 defense."
                        }
                    }
                ]
            },
            {
                "id": "kankuro-puppet-replacement-technique",
                "name": "Puppet Replacement Technique",
                "skillimage": "https://i.imgur.com/mpGOYy6.png",
                "skilldescription": "Kankuro uses a puppet to evade incoming attacks, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kankuro_puppet_replacement_invulnerable",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Kankuro is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "temari",
        "characterId": "temari",
        "name": "Temari",
        "facePicture": "https://i.imgur.com/z5lW2jl.png",
        "characterdeescription": "A confident and sharp-tongued genin of the Hidden Sand Village, Temari wields an enormous iron fan to unleash powerful wind techniques against her opponents. As the eldest of the three Sand siblings, she combines her tactical instincts with overwhelming force to control the battlefield.",
        "passive": {
            "name": "Phantom Gale",
            "icon": "https://i.imgur.com/74m04BG.png",
            "description": "Temari's winds strike unpredictably. Whenever she uses a skill, a random enemy takes 5 physical damage.",
            "onSkillUseRandomEnemyDamage": {
                "amount": 5,
                "extraTriggersStatusId": "temari_phantom_gale_growth"
            }
        },
        "skills": [
            {
                "id": "temari-cutting-whirlwind",
                "name": "Cutting Whirlwind",
                "skillimage": "https://i.imgur.com/TceZL1M.png",
                "skilldescription": "Temari unleashes a razor-sharp gust of wind, dealing 15 piercing damage to an enemy and 5 piercing damage to all other enemies. Temari also becomes invulnerable to non-Strategic skills for 1 turn.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "all-other-enemy",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "temari_cutting_whirlwind_active",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerableToNonStrategicSkills": true,
                            "skillCostOverridesBySkillId": {
                                "temari-summoning-quick-beheading-dance": {
                                    "energy": [
                                        "Ninjutsu",
                                        "Random"
                                    ]
                                }
                            },
                            "tooltipText": "Temari is invulnerable to non-Strategic skills. Summoning: Quick Beheading Dance costs 1 less Random chakra on her next turn."
                        }
                    }
                ]
            },
            {
                "id": "temari-summoning-quick-beheading-dance",
                "name": "Summoning: Quick Beheading Dance",
                "skillimage": "https://i.imgur.com/cvblibj.png",
                "skilldescription": "Temari summons Kamatari, the wind weasel, dealing 30 damage to all enemies. If used the turn after Cutting Whirlwind, this skill costs 1 less random chakra. Each use permanently increases the number of times Phantom Gale triggers by 1.",
                "energy": [
                    "Ninjutsu",
                    "Random",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "temari_phantom_gale_growth",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "stackMetadataKey": "extraTriggers",
                            "stackDelta": 1,
                            "stackMax": 9999,
                            "tooltipTextTemplate": "Phantom Gale triggers {extraTriggers} additional times whenever Temari uses a skill."
                        }
                    }
                ]
            },
            {
                "id": "temari-dust-wind",
                "name": "Dust Wind",
                "skillimage": "https://i.imgur.com/O7YnMRH.png",
                "skilldescription": "Temari kicks up a cloud of dust, making herself and all allies invulnerable for 1 turn. If enemies can be targeted, their non-affliction damage is also reduced by 20 for 1 turn. If used the turn after Cutting Whirlwind, this reduction lasts 2 turns instead.",
                "energy": [
                    "Ninjutsu",
                    "Ninjutsu"
                ],
                "target": "all-characters",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "temari_dust_wind_invulnerable",
                        "duration": 1,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "temari_dust_wind_debuff",
                        "duration": 1,
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "self",
                            "missingStatusId": "temari_cutting_whirlwind_active"
                        },
                        "metadata": {
                            "harmful": true,
                            "NonAfflictionDamageDebuff": 20,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character deals 20 less non-affliction damage for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "temari_dust_wind_debuff",
                        "duration": 2,
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "self",
                            "statusId": "temari_cutting_whirlwind_active"
                        },
                        "metadata": {
                            "harmful": true,
                            "NonAfflictionDamageDebuff": 20,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character deals 20 less non-affliction damage for 2 turns."
                        }
                    }
                ]
            },
            {
                "id": "temari-backflip",
                "name": "Backflip",
                "skillimage": "https://i.imgur.com/lnhXY2D.png",
                "skilldescription": "Temari evades incoming attacks, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "temari_backflip_invulnerable",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Temari is invulnerable for 1 turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "akadou-yoroi",
        "characterId": "akadou-yoroi",
        "requiredMissionId": "the-sounds-amongst-the-leaves",
        "name": "Akadou Yoroi",
        "facePicture": "https://i.imgur.com/U0Ziv1r.png",
        "characterdeescription": "A mysterious genin assigned to Kabuto's team during the Chuunin Exams, Yoroi secretly serves as a spy for Orochimaru. Specializing in close-range combat, he possesses the ability to absorb his opponents' chakra, gradually draining their strength while sustaining his own.",
        "passive": {
            "name": "Close Quarters",
            "icon": "https://i.imgur.com/MUx03Dx.png",
            "description": "Yoroi's chakra-absorbing abilities grant him Lifesteal: he recovers health equal to the health damage his skills deal.",
            "lifestealPercent": 100
        },
        "skills": [
            {
                "id": "akadou-yoroi-chakra-and-life-absorption",
                "name": "Chakra and Life Absorption",
                "skillimage": "https://i.imgur.com/0qvKdhQ.png",
                "skilldescription": "Yoroi concentrates his chakra-absorbing abilities, enhancing Energy Drain and Draining Assault for 3 turns.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "akadou_yoroi_chakra_and_life_absorption",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "Energy Drain steals 1 chakra on use. Draining Assault steals 1 chakra from its target each turn."
                        }
                    }
                ]
            },
            {
                "id": "akadou-yoroi-energy-drain",
                "name": "Energy Drain",
                "skillimage": "https://i.imgur.com/5WXWl5W.png",
                "skilldescription": "Yoroi strikes an enemy, dealing 20 physical damage. While enhanced by Chakra and Life Absorption, this skill also steals 1 chakra from the target.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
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
                        "type": "drain_chakra_random_from_target_to_self",
                        "amount": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "statusId": "akadou_yoroi_chakra_and_life_absorption"
                        }
                    }
                ]
            },
            {
                "id": "akadou-yoroi-draining-assault",
                "name": "Draining Assault",
                "skillimage": "https://i.imgur.com/F4ymMEe.png",
                "skilldescription": "Yoroi continuously drains an enemy, dealing 15 physical damage each turn for 3 turns. While enhanced by Chakra and Life Absorption, this skill also steals 1 chakra from the target each turn.",
                "energy": [
                    "Taijutsu",
                    "Random",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "akadou_yoroi_draining_assault_dot",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "turnEndSkillClasses": [
                                "Physical"
                            ],
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "turnEndDrainRandomToSource": 1,
                            "turnEndDrainRandomToSourceRequiresSourceStatusId": "akadou_yoroi_chakra_and_life_absorption",
                            "tooltipText": "This character takes 15 physical damage each turn for 3 turns. While Yoroi has Chakra and Life Absorption, 1 chakra is also stolen each turn."
                        }
                    }
                ]
            },
            {
                "id": "akadou-yoroi-chakra-block",
                "name": "Chakra Block",
                "skillimage": "https://i.imgur.com/MNnA4mF.png",
                "skilldescription": "Yoroi uses his chakra to defend himself, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "akadou_yoroi_chakra_block",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Yoroi is invulnerable for 1 turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "oboro",
        "characterId": "oboro",
        "name": "Oboro",
        "facePicture": "https://i.imgur.com/5Sw5ij0.png",
        "characterdeescription": "A cunning genin of the Hidden Rain Village, Oboro specializes in using illusory clones and underground ambushes to deceive his opponents. Relying on misdirection and surprise attacks, he strikes when his enemies least expect it.",
        "requiredMissionId": "double-lucky",
        "passive": {
            "name": "False Opening",
            "icon": "https://i.imgur.com/2Ne6VxL.png",
            "description": "Oboro takes 10 less non-affliction damage from the first damaging enemy skill used on him each turn.",
            "firstEnemyDamagingSkillReductionFlat": 10
        },
        "skills": [
            {
                "id": "oboro-underground-ambush",
                "name": "Underground Ambush",
                "skillimage": "https://i.imgur.com/vKrmQQx.png",
                "skilldescription": "Oboro sets an invisible ambush against all enemies for 1 turn. The first enemy to use a skill takes 20 physical damage and has their physical skills stunned for 1 turn. During Haze Clones, this effect triggers against every enemy who uses a skill. This effect ends if Oboro dies.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "oboro_underground_ambush",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "invisible": true,
                            "hideTooltipFromUnitOwner": true,
                            "turnDurationAnchor": "source_turn",
                            "removeOnSourceDeath": true,
                            "onOwnerUseSkillTrigger": true,
                            "ownerUseTriggerRequiresLivingSource": true,
                            "sharedFirstTriggerUnlessSourceStatusId": "oboro_haze_clones",
                            "onOwnerUseSkillEffects": [
                                {
                                    "type": "damage",
                                    "amount": 20,
                                    "metadata": {
                                        "skillClasses": [
                                            "Physical"
                                        ]
                                    }
                                },
                                {
                                    "type": "apply_status",
                                    "statusId": "oboro_underground_ambush_stun",
                                    "duration": 1,
                                    "fresh": true,
                                    "metadata": {
                                        "harmful": true,
                                        "cannotUseSkillClasses": [
                                            "physical"
                                        ],
                                        "turnDurationAnchor": "source_turn",
                                        "tooltipText": "This character cannot use Physical skills for 1 turn."
                                    }
                                }
                            ],
                            "tooltipText": "The next skill this character uses triggers a 20 physical damage ambush and a 1-turn Physical skill stun."
                        }
                    }
                ]
            },
            {
                "id": "oboro-exploding-kunais",
                "name": "Exploding Kunais",
                "skillimage": "https://i.imgur.com/gnjpskq.png",
                "skilldescription": "Oboro deals 10 physical damage to one enemy and 10 affliction damage the following turn. During Haze Clones, this skill targets all enemies.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "target",
                        "metadata": {
                            "skillClasses": [
                                "Physical"
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "oboro_exploding_kunais_affliction",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character takes 10 affliction damage on Oboro's following turn."
                        }
                    }
                ]
            },
            {
                "id": "oboro-haze-clones",
                "name": "Haze Clones",
                "skillimage": "https://i.imgur.com/o0DKaNj.png",
                "skilldescription": "Oboro gains 30 destructible defense for 4 turns. During this time, Underground Ambush and Exploding Kunais are enhanced.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "oboro_haze_clones",
                        "duration": 4,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 30,
                            "skillReplacements": {
                                "oboro-exploding-kunais": "oboro-exploding-kunais-haze"
                            },
                            "tooltipText": "Oboro has 30 destructible defense. Underground Ambush triggers for every enemy, and Exploding Kunais targets all enemies."
                        }
                    }
                ]
            },
            {
                "id": "oboro-fleet-of-foot",
                "name": "Fleet of Foot",
                "skillimage": "https://i.imgur.com/kUC4WTS.png",
                "skilldescription": "Oboro becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "oboro_fleet_of_foot",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Oboro is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "oboro-exploding-kunais-haze",
                "name": "Exploding Kunais",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/gnjpskq.png",
                "skilldescription": "Oboro deals 10 physical damage to all enemies and 10 affliction damage to each the following turn.",
                "energy": [
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "all-enemy",
                        "metadata": {
                            "skillClasses": [
                                "Physical"
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "oboro_exploding_kunais_affliction",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character takes 10 affliction damage on Oboro's following turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "shigure",
        "characterId": "shigure",
        "name": "Shigure",
        "facePicture": "https://i.imgur.com/VCQKYxx.png",
        "characterdeescription": "A genin of the Hidden Rain Village, Shigure specializes in manipulating concealed senbon needles using his chakra. Armed with a collection of deadly umbrellas, he overwhelms his opponents with relentless showers of precisely controlled projectiles.",
        "requiredMissionId": "a-rare-opportunity",
        "passive": {
            "name": "Needle Curtain",
            "icon": "https://i.imgur.com/fudCwzE.png",
            "description": "While Sprinkling Needles is active, any enemy that uses a new harmful skill on Shigure or his allies will receive 5 damage."
        },
        "skills": [
            {
                "id": "shigure-umbrella-toss",
                "name": "Umbrella Toss",
                "skillimage": "https://i.imgur.com/sFY25u2.png",
                "skilldescription": "Shigure launches his umbrella into the air, increasing the damage of his skills by 5 for 3 turns.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "shigure_umbrella_toss_active",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageBonusFlat": 5,
                            "tooltipText": "Shigure deals 5 additional damage with his skills."
                        }
                    }
                ]
            },
            {
                "id": "shigure-sprinkling-needles",
                "name": "Sprinkling Needles",
                "skillimage": "https://i.imgur.com/2OSrQPb.png",
                "skilldescription": "Shigure deals 10 physical damage to all enemies each turn for 3 turns. Needle Barrage can be used during this time. This skill cannot be countered or reflected.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "cannotBeCountered": true,
                "cannotBeReflected": true,
                "ignoreDamageReflection": true,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "shigure_sprinkling_needles",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "action",
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "turnEndSkillClasses": [
                                "Physical"
                            ],
                            "tooltipText": "This character takes 10 physical damage each turn from Sprinkling Needles and can be targeted by Needle Barrage."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "shigure_needle_curtain",
                        "duration": 3,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "removeOnSourceDeath": true,
                            "onEnemySkillTargetedHarmfulOnly": true,
                            "onEnemySkillTargetedUseStatusSource": true,
                            "onEnemySkillTargetedOncePerCastGroup": "shigure_needle_curtain",
                            "onEnemySkillTargetedDamageToSourceAmount": 5,
                            "onEnemySkillTargetedDamageToSourceSkillClasses": [
                                "Physical"
                            ],
                            "tooltipText": "Enemies who use a harmful skill on this team take 5 physical damage while Sprinkling Needles is active."
                        }
                    }
                ]
            },
            {
                "id": "shigure-needle-barrage",
                "name": "Needle Barrage",
                "skillimage": "https://i.imgur.com/2UNieZ7.png",
                "skilldescription": "Shigure deals 20 physical damage to one enemy affected by Sprinkling Needles.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "targetCondition": {
                    "statusId": "shigure_sprinkling_needles"
                },
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "shigure-umbrella-block",
                "name": "Umbrella Block",
                "skillimage": "https://i.imgur.com/PO7MINf.png",
                "skilldescription": "Shigure becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "shigure_umbrella_block",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Shigure is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "dosu-kinuta",
        "characterId": "dosu-kinuta",
        "name": "Kinuta Dosu",
        "facePicture": "https://i.imgur.com/d5yZAyK.png",
        "characterdeescription": "Perhaps the strongest of the three sound genin, Kinuta Dosu uses his implanted Melody Arm to amplify sound waves and increase the power of his taijutsu.",
        "requiredMissionId": "chuunin-exam-the-forest-of-death",
        "passive": {
            "name": "Sound Trio",
            "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-051-a-shadow-in-darkness-danger-approaches-sasuke/cap_09-45_1865.jpg",
            "description": "When an enemy uses a skill with increased cost, this character's physical damage is increased by 5 for one turn.",
            "onEnemyIncreasedCostSkillApplyStatusToSelf": {
                "statusId": "sound_trio_physical_bonus",
                "duration": 1,
                "metadata": {
                    "helpful": true,
                    "damageBonusBySkillClass": {
                        "physical": 5
                    },
                    "tooltipText": "This character deals 5 additional physical damage."
                }
            }
        },
        "skills": [
            {
                "id": "dosu-kinuta-vibrating-sound-drill",
                "name": "Vibrating Sound Drill",
                "skillimage": "https://i.imgur.com/RHsi6uX.png",
                "skilldescription": "Dosu deals 20 physical damage to an enemy and permanently marks them, allowing Sound Manipulation to affect them. For 1 turn, their skills cost 1 additional random chakra. Enhanced effect: the cost increase lasts 1 additional turn.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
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
                        "statusId": "dosu_kinuta_vibrating_sound_drill",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "permanent": true,
                            "tooltipText": "Sound Manipulation may be used on this character."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "dosu_kinuta_sound_cost_increase",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "randomCostIncrease": 1,
                            "tooltipText": "This character's skills cost 1 additional random chakra."
                        }
                    }
                ]
            },
            {
                "id": "dosu-kinuta-sound-manipulation",
                "name": "Sound Manipulation",
                "skillimage": "https://i.imgur.com/hz3JOSD.png",
                "skilldescription": "Dosu deals 10 affliction damage to all enemies marked by Vibrating Sound Drill. For 1 turn, their skills cost 1 additional random chakra. Enhanced effect: the affliction damage and cost increase last 1 additional turn. In both states this skill ignores invulnerability.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "targetCondition": {
                    "statusId": "dosu_kinuta_vibrating_sound_drill"
                },
                "ignoreInvulnerability": true,
                "classes": [
                    "Affliction",
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "dosu_kinuta_sound_cost_increase",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "randomCostIncrease": 1,
                            "tooltipText": "This character's skills cost 1 additional random chakra."
                        }
                    }
                ]
            },
            {
                "id": "dosu-kinuta-melody-arm-tuning",
                "name": "Melody Arm Tuning",
                "skillimage": "https://i.imgur.com/mcaE8De.png",
                "skilldescription": "The next use of Vibrating Sound Drill or Sound Manipulation will be enhanced. Vibrating Sound Drill: its chakra cost increase lasts 1 additional turn. Sound Manipulation: its affliction damage and chakra cost increase last 1 additional turn. This skill ends when Dosu uses any of those skills and cannot be used while active.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "actorCondition": {
                    "missingStatusId": "dosu_kinuta_melody_arm_tuning"
                },
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "dosu_kinuta_melody_arm_tuning",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "onOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillIdsAny": [
                                "dosu-kinuta-vibrating-sound-drill-enhanced",
                                "dosu-kinuta-sound-manipulation-enhanced"
                            ],
                            "skillReplacements": {
                                "dosu-kinuta-vibrating-sound-drill": "dosu-kinuta-vibrating-sound-drill-enhanced",
                                "dosu-kinuta-sound-manipulation": "dosu-kinuta-sound-manipulation-enhanced"
                            },
                            "tooltipText": "The next Vibrating Sound Drill or Sound Manipulation will be enhanced."
                        }
                    }
                ]
            },
            {
                "id": "dosu-kinuta-dosu-dodge",
                "name": "Dosu Dodge",
                "skillimage": "https://i.imgur.com/xCBubIe.png",
                "skilldescription": "Makes Kinuta Dosu invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "dosu_kinuta_dosu_dodge",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Dosu is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "dosu-kinuta-vibrating-sound-drill-enhanced",
                "name": "Vibrating Sound Drill",
                "hiddenFromSelectionViewer": true,
                "useBaseSkillCooldown": true,
                "skillimage": "https://i.imgur.com/RHsi6uX.png",
                "skilldescription": "Dosu deals 20 physical damage to an enemy and permanently marks them, allowing Sound Manipulation to affect them. For 2 turns, their skills cost 1 additional random chakra.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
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
                        "statusId": "dosu_kinuta_vibrating_sound_drill",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "permanent": true,
                            "tooltipText": "Sound Manipulation may be used on this character."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "dosu_kinuta_sound_cost_increase",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "randomCostIncrease": 1,
                            "tooltipText": "This character's skills cost 1 additional random chakra."
                        }
                    }
                ]
            },
            {
                "id": "dosu-kinuta-sound-manipulation-enhanced",
                "name": "Sound Manipulation",
                "hiddenFromSelectionViewer": true,
                "useBaseSkillCooldown": true,
                "skillimage": "https://i.imgur.com/hz3JOSD.png",
                "skilldescription": "Dosu deals 10 affliction damage to all enemies marked by Vibrating Sound Drill each turn for 2 turns. For 2 turns, their skills cost 1 additional random chakra. This skill ignores invulnerability.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "targetCondition": {
                    "statusId": "dosu_kinuta_vibrating_sound_drill"
                },
                "ignoreInvulnerability": true,
                "classes": [
                    "Affliction",
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "dosu_kinuta_sound_cost_increase",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "randomCostIncrease": 1,
                            "tooltipText": "This character's skills cost 1 additional random chakra."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "dosu_kinuta_sound_manipulation_affliction",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character takes 10 affliction damage on Dosu's following turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "tsuchi-kin",
        "characterId": "tsuchi-kin",
        "name": "Tsuchi Kin",
        "facePicture": "https://i.imgur.com/aSPsypU.png",
        "characterdeescription": "One of the three sound genin; Kin is a confident ninja that likes to toy with her enemies before finishing them off. Using a set of needles and bells, Kin has a number of different effects she can create to attack her enemies.",
        "requiredMissionId": "chuunin-exam-the-forest-of-death",
        "passive": {
            "name": "Sound Trio",
            "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-051-a-shadow-in-darkness-danger-approaches-sasuke/cap_09-45_1865.jpg",
            "description": "When an enemy uses a skill with increased cost, this character's physical damage is increased by 5 for one turn.",
            "onEnemyIncreasedCostSkillApplyStatusToSelf": {
                "statusId": "sound_trio_physical_bonus",
                "duration": 1,
                "metadata": {
                    "helpful": true,
                    "damageBonusBySkillClass": {
                        "physical": 5
                    },
                    "tooltipText": "This character deals 5 additional physical damage."
                }
            }
        },
        "skills": [
            {
                "id": "tsuchi-kin-illusion-bell-needles",
                "name": "Illusion Bell Needles",
                "skillimage": "https://i.imgur.com/r7SrvC3.png",
                "skilldescription": "Kin will counter the next skill used on her. This skill cannot be used while its counter is active.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 2,
                "actorCondition": {
                    "missingStatusId": "tsuchi_kin_illusion_bell_needles"
                },
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "tsuchi_kin_illusion_bell_needles",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterCancelsSkill": true,
                            "tooltipText": "The next enemy skill used on Kin will be countered.",
                            "visibleCounter": true
                        }
                    }
                ]
            },
            {
                "id": "tsuchi-kin-needle-and-bell-trap",
                "name": "Needle and Bell Trap",
                "skillimage": "https://i.imgur.com/giDdgX6.png",
                "skilldescription": "Kin deals 15 piercing physical damage to an enemy. Enemies affected by Unnerving Bells take 5 extra damage and have their strategic skills stunned for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "tsuchi_kin_unnerving_bells",
                            "conditionalAmount": 20
                        },
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tsuchi_kin_needle_and_bell_trap_stun",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "tsuchi_kin_unnerving_bells"
                        },
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "strategic"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's strategic skills are stunned."
                        }
                    }
                ]
            },
            {
                "id": "tsuchi-kin-unnerving-bells",
                "name": "Unnerving Bells",
                "skillimage": "https://i.imgur.com/G5mXyIU.png",
                "skilldescription": "An enemy will take 10 affliction damage each turn, permanently. During this time, their skills cost 1 extra genjutsu chakra to use. This effect lasts at least 2 turns, then ends when the target uses a skill. This skill cannot be used on an enemy already affected by it.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "targetCondition": {
                    "missingStatusId": "tsuchi_kin_unnerving_bells"
                },
                "classes": [
                    "Affliction",
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "remove_status",
                        "statusId": "tsuchi_kin_unnerving_bells_break",
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tsuchi_kin_unnerving_bells",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "genjutsuCostIncrease": 1,
                            "tooltipText": "This character takes 10 affliction damage each turn and their skills cost 1 additional genjutsu chakra. After 2 turns, this effect ends when they use a skill."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tsuchi_kin_unnerving_bells_grace",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "hideTooltip": true,
                            "onExpireApplyStatusToSelf": {
                                "statusId": "tsuchi_kin_unnerving_bells_break",
                                "duration": 99,
                                "metadata": {
                                    "harmful": true,
                                    "hideTooltip": true,
                                    "onOwnerUseSkillTrigger": true,
                                    "removeStatusIdsOnOwnerUseSkill": [
                                        "tsuchi_kin_unnerving_bells"
                                    ]
                                }
                            }
                        }
                    }
                ]
            },
            {
                "id": "tsuchi-kin-sharp-analysis",
                "name": "Sharp Analysis",
                "skillimage": "https://i.imgur.com/JOJymkR.png",
                "skilldescription": "Makes Tsuchi Kin invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "tsuchi_kin_sharp_analysis",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Kin is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "zaku-abumi",
        "characterId": "zaku-abumi",
        "name": "Abumi Zaku",
        "facePicture": "https://i.imgur.com/1hP3uis.png",
        "characterdeescription": "Abumi Zaku is one of the three sound genin sent to the chuunin exams. He was surgically altered with hollow tubes in his arms, allowing him to create waves of compressed air.",
        "requiredMissionId": "chuunin-exam-the-forest-of-death",
        "passive": {
            "name": "Sound Trio",
            "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-051-a-shadow-in-darkness-danger-approaches-sasuke/cap_09-45_1865.jpg",
            "description": "When an enemy uses a skill with increased cost, this character's physical damage is increased by 5 for one turn.",
            "onEnemyIncreasedCostSkillApplyStatusToSelf": {
                "statusId": "sound_trio_physical_bonus",
                "duration": 1,
                "metadata": {
                    "helpful": true,
                    "damageBonusBySkillClass": {
                        "physical": 5
                    },
                    "tooltipText": "This character deals 5 additional physical damage."
                }
            }
        },
        "skills": [
            {
                "id": "zaku-abumi-air-cutter",
                "name": "Air Cutter",
                "skillimage": "https://i.imgur.com/mUBqjVI.png",
                "skilldescription": "Zaku deals 20 physical damage to an enemy. Extreme Air Cutter may be used for 1 turn.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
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
                        "statusId": "zaku_abumi_air_cutter_follow_up",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Extreme Air Cutter may be used."
                        }
                    }
                ]
            },
            {
                "id": "zaku-abumi-sound-wall",
                "name": "Sound Wall",
                "skillimage": "https://i.imgur.com/fjsUpgG.png",
                "skilldescription": "Zaku will counter the first physical skill used on his team for 1 turn. If a skill is countered, he will gain 1 Bloodline chakra. This skill is invisible and ends if Zaku dies.",
                "energy": [
                    "Bloodline"
                ],
                "target": "all-allies",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "zaku_abumi_sound_wall",
                        "duration": 1,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "invisible": true,
                            "hideTooltipFromEnemy": true,
                            "turnDurationAnchor": "source_turn",
                            "removeOnSourceDeath": true,
                            "triggerOnEnemyHarmfulSkillClassesAny": [
                                "Physical"
                            ],
                            "counterCancelsSkill": true,
                            "statusGroupId": "zaku_abumi_sound_wall",
                            "removeStatusGroupIdOnTrigger": "zaku_abumi_sound_wall",
                            "counterEffectsToSourceOwner": [
                                {
                                    "type": "gain_chakra",
                                    "chakraType": "bloodline",
                                    "amount": 1
                                }
                            ],
                            "tooltipText": "The first physical skill used on Zaku's team will be countered and Zaku will gain 1 Bloodline chakra."
                        }
                    }
                ]
            },
            {
                "id": "zaku-abumi-extreme-air-cutter",
                "name": "Extreme Air Cutter",
                "skillimage": "https://i.imgur.com/Be54D9f.png",
                "skilldescription": "Requires Air Cutter. Zaku deals 45 physical damage to all enemies.",
                "energy": [
                    "Bloodline",
                    "Random",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "actorCondition": {
                    "statusId": "zaku_abumi_air_cutter_follow_up"
                },
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 45,
                        "scope": "all-enemy"
                    }
                ]
            },
            {
                "id": "zaku-abumi-sound-deflection",
                "name": "Sound Deflection",
                "skillimage": "https://i.imgur.com/cTyqfr0.png",
                "skilldescription": "Makes Abumi Zaku invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "zaku_abumi_sound_deflection",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Zaku is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "akimichi-chouji",
        "characterId": "akimichi-chouji",
        "name": "Akimichi Chouji",
        "facePicture": "https://i.imgur.com/5xdU5aU.png",
        "characterdeescription": "A kindhearted genin of Team 10, Chouji belongs to the Akimichi clan, whose secret techniques allow him to transform his body into a powerful weapon. Fiercely loyal to his friends, he is willing to risk his own life to unleash the devastating strength hidden within him.",
        "requiredMissionId": null,
        "passive": {
            "name": "Butterfly Mode",
            "icon": "https://i.imgur.com/wP5h73A.png",
            "description": "After consuming all 3 Akimichi Pills, Chouji enters Butterfly Mode, permanently replacing his skills. During this time, he ignores enemy non-damage effects and gains 10 damage reduction that cannot be pierced."
        },
        "skills": [
            {
                "id": "akimichi-chouji-partial-double-size",
                "name": "Partial Double Size",
                "skillimage": "https://i.imgur.com/l3hKVGM.png",
                "skilldescription": "Chouji enlarges his arm to strike an enemy, dealing 20 physical damage, increased by 10 for each Akimichi Pill consumed.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "bonusPerStatusMetadata": {
                                "scope": "self",
                                "statusId": "akimichi_chouji_akimichi_pills",
                                "metadataKey": "pillCount",
                                "multiplier": 10
                            }
                        }
                    }
                ]
            },
            {
                "id": "akimichi-chouji-meat-tank",
                "name": "Meat Tank",
                "skillimage": "https://i.imgur.com/ste25Hm.png",
                "skilldescription": "Chouji transforms into a massive rolling ball, dealing 20 physical damage to a random enemy and becoming invulnerable to physical and chakra skills for 1 turn. This skill deals 10 additional damage for each Akimichi Pill consumed.",
                "energy": [
                    "Bloodline"
                ],
                "target": "self-and-all-enemies",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "random-enemy",
                        "metadata": {
                            "bonusPerStatusMetadata": {
                                "scope": "self",
                                "statusId": "akimichi_chouji_akimichi_pills",
                                "metadataKey": "pillCount",
                                "multiplier": 10
                            }
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "akimichi_chouji_meat_tank",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerableToSkillClasses": [
                                "physical",
                                "chakra"
                            ],
                            "tooltipText": "Chouji is invulnerable to physical and chakra skills."
                        }
                    }
                ]
            },
            {
                "id": "akimichi-chouji-akimichi-pills",
                "name": "Akimichi Pills",
                "skillimage": "https://i.imgur.com/rAb2LpB.png",
                "skilldescription": "Chouji consumes one of his 3 Akimichi Pills, taking 15 affliction damage and permanently enhancing his other skills. Upon consuming his third pill, Chouji enters Butterfly Mode.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 1,
                "maxUses": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "akimichi_chouji_akimichi_pills",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "cannotBeCleansed": true,
                            "stackMetadataKey": "pillCount",
                            "stackDelta": 1,
                            "stackMax": 3,
                            "stackDerivedNumericKeys": {
                                "pillDamageBonus": 10
                            },
                            "tooltipTextTemplate": "Chouji has consumed {pillCount} Akimichi Pills. Partial Double Size and Meat Tank deal {pillDamageBonus} additional damage.",
                            "applyStatusAtStack": {
                                "metadataKey": "pillCount",
                                "value": 3,
                                "statusId": "akimichi_chouji_butterfly_mode_active",
                                "duration": 99,
                                "metadata": {
                                    "helpful": true,
                                    "permanent": true,
                                    "cannotBeCleansed": true,
                                    "ignoreHarmfulNonDamageEffects": true,
                                    "unpierceableDamageReductionFlat": 10,
                                    "facePictureOverride": "https://i.imgur.com/8560MPe.png",
                                    "skillReplacements": {
                                        "akimichi-chouji-partial-double-size": "akimichi-chouji-butterfly-finale",
                                        "akimichi-chouji-meat-tank": "akimichi-chouji-butterfly-reflexes"
                                    },
                                    "onOwnerKillSourceSkillIdsAny": [
                                        "akimichi-chouji-butterfly-finale"
                                    ],
                                    "onOwnerKillTargetRelation": "enemy",
                                    "onOwnerKillHealSelfAmount": 10,
                                    "tooltipText": "Butterfly Mode (3 Akimichi Pills consumed): Chouji ignores enemy non-damage effects and has 10 damage reduction that cannot be pierced. Butterfly Finale heals him 10 health when it kills."
                                }
                            }
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "self",
                        "metadata": {
                            "afflictionDamage": true,
                            "skillClasses": [
                                "Affliction"
                            ]
                        }
                    }
                ]
            },
            {
                "id": "akimichi-chouji-snack-time",
                "name": "Snack Time!",
                "skillimage": "https://i.imgur.com/VilAysj.png",
                "skilldescription": "Chouji takes a moment to enjoy his favorite snacks, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "akimichi_chouji_snack_time",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Chouji is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "akimichi-chouji-butterfly-finale",
                "name": "Butterfly Finale",
                "hiddenFromSelectionViewer": true,
                "useBaseSkillCooldown": true,
                "skillimage": "https://i.imgur.com/moJAxL6.png",
                "skilldescription": "Chouji concentrates his strength into a devastating strike, dealing 50 physical damage to an enemy. If this skill kills the target, Chouji heals 10 health.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant",
                    "Unique"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 50,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "akimichi-chouji-butterfly-reflexes",
                "name": "Butterfly Reflexes",
                "hiddenFromSelectionViewer": true,
                "useBaseSkillCooldown": true,
                "skillimage": "https://i.imgur.com/xnrPRos.png",
                "skilldescription": "Chouji moves with incredible speed, dealing 40 physical damage to an enemy and becoming invulnerable for 1 turn. For 1 turn, Butterfly Finale deals 10 additional damage to that enemy.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant",
                    "Unique"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 40,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "akimichi_chouji_butterfly_reflexes_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "bonusDamageFromSourceSkillsFlat": 10,
                            "bonusDamageFromSourceCharacterId": "akimichi-chouji",
                            "bonusDamageAppliesToSkillIds": [
                                "akimichi-chouji-butterfly-finale"
                            ],
                            "tooltipText": "Butterfly Finale deals 10 additional damage to this character."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "akimichi_chouji_butterfly_reflexes",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Chouji is invulnerable."
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "nara-shikamaru",
        "characterId": "nara-shikamaru",
        "name": "Nara Shikamaru",
        "facePicture": "https://i.imgur.com/4Pwe4ro.png",
        "characterdeescription": "A brilliant yet notoriously lazy genin of Team 10, Shikamaru possesses an exceptional intellect and mastery of the Nara clan's shadow techniques. Despite his carefree attitude, his cunning strategies allow him to outwit opponents and turn even the most unfavorable battles to his advantage.",
        "requiredMissionId": null,
        "passive": {
            "name": "Ninja Tactics, for Dummies",
            "icon": "https://i.imgur.com/e7udnLJ.png",
            "description": "At the start of the battle, Shikamaru secretly marks a random enemy. Shadow-Neck Bind and Shadow Imitation affect all enemies marked by this passive or Meditate.",
            "startApplyStatusToRandomEnemy": {
                "statusId": "nara_shikamaru_ninja_tactics_mark",
                "duration": 99,
                "metadata": {
                    "harmful": true,
                    "permanent": true,
                    "hideTooltipFromUnitOwner": true,
                    "statusIcon": "https://i.imgur.com/e7udnLJ.png",
                    "sourceSkillName": "Ninja Tactics, for Dummies",
                    "tooltipText": "Shikamaru has secretly marked this character. Shadow-Neck Bind and Shadow Imitation affect them."
                }
            }
        },
        "skills": [
            {
                "id": "nara-shikamaru-meditate",
                "name": "Meditate",
                "skillimage": "https://i.imgur.com/fglmxM1.png",
                "skilldescription": "Shikamaru studies an enemy's movements, marking them with Meditate for 5 turns. This skill cannot target an enemy already marked by Meditate or Ninja Tactics, for Dummies. The effect ends if Shikamaru dies.",
                "energy": [],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "targetCondition": {
                    "missingStatusIdsAny": [
                        "nara_shikamaru_meditate",
                        "nara_shikamaru_ninja_tactics_mark"
                    ]
                },
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "nara_shikamaru_meditate",
                        "duration": 5,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "removeOnSourceDeath": true,
                            "tooltipText": "Shadow-Neck Bind and Shadow Imitation affect this character."
                        }
                    }
                ]
            },
            {
                "id": "nara-shikamaru-shadow-neck-bind",
                "name": "Shadow-Neck Bind",
                "skillimage": "https://i.imgur.com/ZQXKyPQ.png",
                "skilldescription": "Shikamaru constricts his enemies with shadows, dealing 15 physical damage to all marked enemies each turn for 2 turns. During this time, affected enemies cannot reduce incoming damage or become invulnerable.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "targetCondition": {
                    "statusIdsAny": [
                        "nara_shikamaru_ninja_tactics_mark",
                        "nara_shikamaru_meditate"
                    ]
                },
                "classes": [
                    "Physical",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "nara_shikamaru_shadow_neck_bind",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "control",
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "turnEndSkillClasses": [
                                "Physical"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 15 physical damage each turn and cannot reduce damage or become invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "nara-shikamaru-shadow-imitation",
                "name": "Shadow Imitation",
                "skillimage": "https://i.imgur.com/jlKHCbs.png",
                "skilldescription": "Shikamaru binds his enemies with their own shadows, stunning the physical and chakra skills of all marked enemies for 2 turns.",
                "energy": [
                    "Bloodline",
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 3,
                "targetCondition": {
                    "statusIdsAny": [
                        "nara_shikamaru_ninja_tactics_mark",
                        "nara_shikamaru_meditate"
                    ]
                },
                "classes": [
                    "Chakra",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "nara_shikamaru_shadow_imitation",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "control",
                            "turnDurationAnchor": "source_turn",
                            "cannotUseSkillClasses": [
                                "physical",
                                "chakra"
                            ],
                            "tooltipText": "This character's physical and chakra skills are stunned."
                        }
                    }
                ]
            },
            {
                "id": "nara-shikamaru-shikamaru-hide",
                "name": "Shikamaru Hide",
                "skillimage": "https://i.imgur.com/eAbeTyw.png",
                "skilldescription": "Shikamaru conceals himself in the shadows, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "nara_shikamaru_shikamaru_hide",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Shikamaru is invulnerable."
                        }
                    }
                ]
            }
        ],
        "tags": [
            "konoha-genin"
        ]
    },
    {
        "id": "tsurugi-misumi",
        "characterId": "tsurugi-misumi",
        "name": "Tsurugi Misumi",
        "facePicture": "https://i.imgur.com/gI96GYe.png",
        "characterdeescription": "A deceptive genin of the Hidden Sound Village, Misumi possesses an unusually flexible body that allows him to twist and contort his limbs at will. Using his unnatural physique to entangle opponents and redirect incoming attacks, he specializes in immobilizing enemies before they can fight back.",
        "requiredMissionId": "twisting-sound",
        "passive": {
            "name": "Twisted Advantage",
            "icon": "https://i.imgur.com/XAt3Ht4.png",
            "description": "Whenever Misumi reflects an enemy's physical skill with Soft Physique Modification, he gains 1 random chakra."
        },
        "skills": [
            {
                "id": "tsurugi-misumi-flexible-twisting-joints",
                "name": "Flexible Twisting Joints",
                "skillimage": "https://i.imgur.com/363kxVX.png",
                "skilldescription": "Misumi twists his body to strike an enemy, dealing 15 physical damage. Tighten Joints can be used on the target for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tsurugi_misumi_flexible_twisting_joints",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Tighten Joints can be used on this character."
                        }
                    }
                ]
            },
            {
                "id": "tsurugi-misumi-soft-physique-modification",
                "name": "Soft Physique Modification",
                "skillimage": "https://i.imgur.com/4kSRPt1.png",
                "skilldescription": "Misumi secretly marks an enemy for 1 turn, reflecting all physical skills used against him onto that target. Tighten Joints can be used on the marked enemy for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "tsurugi_misumi_soft_physique_reflect",
                        "duration": 1,
                        "scope": "self",
                        "condition": {
                            "scope": "target"
                        },
                        "metadata": {
                            "helpful": true,
                            "hideTooltipFromEnemy": true,
                            "reflectNextIncomingSkill": true,
                            "reflectOnlyHarmfulSkills": true,
                            "reflectOnlySkillClasses": [
                                "Physical"
                            ],
                            "persistReflectAcrossTriggers": true,
                            "reflectToFixedTarget": true,
                            "copyTargetUsernameToKeys": [
                                "reflectTargetUsername"
                            ],
                            "copyTargetSlotToKeys": [
                                "reflectTargetSlot"
                            ],
                            "onReflectGainChakra": {
                                "chakraType": "random",
                                "amount": 1
                            },
                            "tooltipText": "Physical skills used on Misumi are reflected onto the enemy marked by Soft Physique Modification. Each reflected skill grants 1 random chakra."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tsurugi_misumi_soft_physique_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "hideTooltipFromUnitOwner": true,
                            "statusIcon": "https://i.imgur.com/4kSRPt1.png",
                            "tooltipText": "Physical skills used on Misumi are reflected onto this character, and Tighten Joints can be used on them."
                        }
                    }
                ]
            },
            {
                "id": "tsurugi-misumi-tighten-joints",
                "name": "Tighten Joints",
                "skillimage": "https://i.imgur.com/PrYadov.png",
                "skilldescription": "Misumi wraps his body around a prepared enemy, dealing 15 physical damage each turn for 2 turns and stunning their physical and strategic skills. Misumi cannot use other skills during this time.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "targetCondition": {
                    "statusIdsAny": [
                        "tsurugi_misumi_flexible_twisting_joints",
                        "tsurugi_misumi_soft_physique_mark"
                    ]
                },
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "tsurugi_misumi_tighten_joints",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "action",
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "turnEndSkillClasses": [
                                "Physical"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 15 physical damage each turn from Tighten Joints."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tsurugi_misumi_tighten_joints_stun",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "action",
                            "turnDurationAnchor": "source_turn",
                            "cannotUseSkillClasses": [
                                "physical",
                                "strategic"
                            ],
                            "tooltipText": "This character's physical and strategic skills are stunned."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tsurugi_misumi_tighten_joints_lock",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "ongoingClass": "action",
                            "cannotBeCleansed": true,
                            "cannotUseSkillIndices": [
                                0,
                                1,
                                3
                            ],
                            "tooltipText": "Misumi cannot use other skills while Tighten Joints is active."
                        }
                    }
                ]
            },
            {
                "id": "tsurugi-misumi-misumi-block",
                "name": "Misumi Block",
                "skillimage": "https://i.imgur.com/m17inXY.png",
                "skilldescription": "Misumi contorts his body to evade incoming attacks, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "tsurugi_misumi_misumi_block",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Misumi is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "shiore-orochimaru",
        "characterId": "shiore-orochimaru",
        "name": "Shiore Orochimaru",
        "facePicture": "https://i.imgur.com/fC4xg6L.png",
        "characterdeescription": "Disguised as a genin of the Hidden Grass Village, Orochimaru infiltrates the Chuunin Exams after murdering Shiore and assuming her identity. Obsessed with acquiring powerful techniques, he sets his sights on Sasuke Uchiha as a potential vessel for his forbidden ambitions.",
        "requiredMissionId": "hostile-takeover",
        "passive": {
            "name": "Cursed Seal",
            "icon": "https://i.imgur.com/YC4ewK4.png",
            "description": "Enemies struck by Cursed Seal Bite are permanently marked. Whenever a marked enemy ends an action with no remaining chakra, they take 5 affliction damage. This effect does not stack and cannot be removed, even after Orochimaru dies."
        },
        "skills": [
            {
                "id": "shiore-orochimaru-five-elements-seal",
                "name": "Five Elements Seal",
                "skillimage": "https://i.imgur.com/SZOdcEy.png",
                "skilldescription": "Orochimaru disrupts an enemy's chakra flow, increasing the cost of their skills by 1 random chakra for 3 turns.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "shiore_orochimaru_five_elements_seal",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "randomCostIncrease": 1,
                            "tooltipText": "This character's skills cost 1 additional random chakra."
                        }
                    }
                ]
            },
            {
                "id": "shiore-orochimaru-devour",
                "name": "Devour",
                "skillimage": "https://i.imgur.com/Jp5mx0x.png",
                "skilldescription": "Orochimaru marks an enemy for 3 turns. When this effect ends, the target takes 20 affliction damage, increased by 5 for each turn it remained active, and has their physical skills stunned for 1 turn. During this time, Orochimaru gains 10 damage reduction, and this skill cannot be used again.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "actorCondition": {
                    "missingStatusId": "shiore_orochimaru_devour_guard"
                },
                "classes": [
                    "Physical",
                    "Affliction",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "shiore_orochimaru_devour",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "control",
                            "turnDurationAnchor": "source_turn",
                            "turnEndTrigger": "source_turn",
                            "growPerTurn": [
                                {
                                    "key": "devourBonus",
                                    "amount": 5
                                }
                            ],
                            "expireEffectsOnEarlyEnd": true,
                            "endSourceStatusIdsOnExpire": [
                                "shiore_orochimaru_devour_guard"
                            ],
                            "onExpireEffects": [
                                {
                                    "type": "damage",
                                    "amount": 20,
                                    "metadata": {
                                        "afflictionDamage": true,
                                        "skillClasses": [
                                            "Affliction"
                                        ],
                                        "bonusFromStatusMetadataKey": "devourBonus"
                                    }
                                },
                                {
                                    "type": "apply_status",
                                    "statusId": "shiore_orochimaru_devour_stun",
                                    "duration": 1,
                                    "metadata": {
                                        "harmful": true,
                                        "cannotUseSkillClasses": [
                                            "physical"
                                        ],
                                        "tooltipText": "This character's physical skills are stunned."
                                    }
                                }
                            ],
                            "tooltipText": "When Devour ends, this character takes 20 affliction damage, increased by 5 for each turn it remained active, and has their physical skills stunned for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "shiore_orochimaru_devour_guard",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "control",
                            "controlIgnoresOwnerInvulnerability": true,
                            "damageReductionFlat": 10,
                            "tooltipText": "Orochimaru has 10 damage reduction while Devour is active, and Devour cannot be used again."
                        }
                    }
                ]
            },
            {
                "id": "shiore-orochimaru-cursed-seal-bite",
                "name": "Cursed Seal Bite",
                "skillimage": "https://i.imgur.com/LWpHTiQ.png",
                "skilldescription": "Orochimaru bites an enemy, dealing 15 affliction damage with Lifesteal and applying Cursed Seal.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Affliction",
                    "Instant",
                    "Unique"
                ],
                "effects": [
                    {
                        "type": "health_steal_damage",
                        "amount": 15,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "shiore_orochimaru_cursed_seal",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "permanent": true,
                            "cannotBeCleansed": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 5,
                            "turnEndDamageRequiresNoTeamChakra": true,
                            "statusIcon": "https://i.imgur.com/YC4ewK4.png",
                            "sourceSkillName": "Cursed Seal",
                            "tooltipText": "Cursed Seal: if this character's team has no chakra at the end of their turn, they take 5 affliction damage."
                        }
                    }
                ]
            },
            {
                "id": "shiore-orochimaru-skin-shed",
                "name": "Skin Shed",
                "skillimage": "https://i.imgur.com/wQEugXY.png",
                "skilldescription": "Orochimaru sheds his skin to evade incoming attacks, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "shiore_orochimaru_skin_shed",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Orochimaru is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "baki",
        "characterId": "baki",
        "name": "Baki",
        "facePicture": "https://i.imgur.com/6LazJdG.png",
        "characterdeescription": "A seasoned jonin of the Hidden Sand Village, Baki serves as the instructor of Gaara, Temari, and Kankuro during the Chuunin Exams. Cold and calculating, he specializes in deadly Wind Release techniques and carries out his village's secret missions with ruthless efficiency.",
        "requiredMissionId": "sand-siblings-at-war",
        "passive": {
            "name": "No Witnesses",
            "icon": "https://i.imgur.com/Y7oszT6.png",
            "description": "Baki's damaging skills execute enemies who fall to 5 health or less."
        },
        "skills": [
            {
                "id": "baki-sudden-strike",
                "name": "Sudden Strike",
                "skillimage": "https://i.imgur.com/FPdqxJa.png",
                "skilldescription": "Baki catches an enemy off guard, dealing 20 piercing chakra damage.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "executeBelowHpThreshold": 5
                        }
                    }
                ]
            },
            {
                "id": "baki-wind-blade",
                "name": "Wind Blade",
                "skillimage": "https://i.imgur.com/f5uPqEh.png",
                "skilldescription": "Baki unleashes a razor-sharp blade of wind, dealing 40 piercing chakra damage to an enemy.",
                "energy": [
                    "Ninjutsu",
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 40,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "executeBelowHpThreshold": 5
                        }
                    }
                ]
            },
            {
                "id": "baki-flak-jacket",
                "name": "Flak Jacket",
                "skillimage": "https://i.imgur.com/LLtxU8O.png",
                "skilldescription": "Baki reinforces his defenses, gaining 50 destructible defense for 4 turns. While this defense remains, he ignores enemy non-damage effects. Enemies who use a physical or chakra skill on Baki during this time permanently have the execution threshold of No Witnesses increased by 5 against them.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "baki_flak_jacket",
                        "duration": 4,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 50,
                            "activeOnlyWithDestructibleDefense": true,
                            "ignoreHarmfulNonDamageEffects": true,
                            "onEnemySkillTargetedHarmfulOnly": true,
                            "onEnemySkillTargetedSkillClassesAny": [
                                "Physical",
                                "Chakra"
                            ],
                            "onEnemySkillTargetedApplyStatusToSource": {
                                "statusId": "baki_no_witnesses_threshold",
                                "duration": 99,
                                "metadata": {
                                    "harmful": true,
                                    "permanent": true,
                                    "cannotBeCleansed": true,
                                    "executeThresholdBonusForSource": 5,
                                    "mergeNumericAddKeys": [
                                        "executeThresholdBonusForSource"
                                    ],
                                    "statusIcon": "https://i.imgur.com/Y7oszT6.png",
                                    "sourceSkillName": "No Witnesses",
                                    "tooltipTextTemplate": "Baki's No Witnesses executes this character at {executeThresholdBonusForSource} more health (5 for each physical or chakra skill they used on him during Flak Jacket)."
                                }
                            },
                            "tooltipText": "Baki has 50 destructible defense. While it remains, he ignores enemy non-damage effects, and enemies who use physical or chakra skills on him become easier to execute."
                        }
                    }
                ]
            },
            {
                "id": "baki-baki-teleportation",
                "name": "Baki Teleportation",
                "skillimage": "https://i.imgur.com/UxdiVF7.png",
                "skilldescription": "Baki swiftly evades incoming attacks, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "baki_teleportation",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Baki is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "gekko-hayate",
        "characterId": "gekko-hayate",
        "name": "Gekko Hayate",
        "facePicture": "https://i.imgur.com/xVcPeeU.png",
        "characterdeescription": "A skilled swordsman and special jonin of the Hidden Leaf Village, Hayate serves as a proctor during the Chuunin Exams. Despite his sickly appearance, he possesses remarkable speed and mastery of the Dance of the Crescent Moon, using deceptive sword techniques to overwhelm his opponents.",
        "requiredMissionId": "the-moonlight-of-the-leaf",
        "passive": {
            "name": "Fair Fight",
            "icon": "https://i.imgur.com/71oZt5q.png",
            "description": "Hayate deals 5 additional damage and ignores invulnerability when attacking the enemy directly opposite him on the battlefield.",
            "startApplyStatusToOppositeEnemy": {
                "statusId": "gekko_hayate_fair_fight_mark",
                "duration": 99,
                "metadata": {
                    "permanent": true,
                    "cannotBeCleansed": true,
                    "bonusDamageFromSourceSkillsFlat": 5,
                    "bonusDamageFromSourceCharacterId": "gekko-hayate",
                    "ignoreInvulnerabilityFromSourceCharacterId": "gekko-hayate",
                    "statusIcon": "https://i.imgur.com/71oZt5q.png",
                    "sourceSkillName": "Fair Fight",
                    "tooltipText": "This character is directly opposite Hayate. He deals 5 additional damage to them and ignores their invulnerability."
                }
            }
        },
        "skills": [
            {
                "id": "gekko-hayate-crescent-moon-slash",
                "name": "Crescent Moon Slash",
                "skillimage": "https://i.imgur.com/dHceKsI.png",
                "skilldescription": "Hayate strikes an enemy with a swift sword attack, dealing 20 physical damage and gaining 1 Crescent Moon charge.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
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
                        "scope": "self",
                        "statusId": "gekko_hayate_crescent_moon",
                        "duration": 99,
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "stackMetadataKey": "charges",
                            "stackDelta": 1,
                            "stackMax": 99,
                            "tooltipTextTemplate": "Hayate has {charges} Crescent Moon charges. Dance of the Crescent Moon deals 10 additional damage for each."
                        }
                    }
                ]
            },
            {
                "id": "gekko-hayate-dance-of-the-crescent-moon",
                "name": "Dance of the Crescent Moon",
                "skillimage": "https://i.imgur.com/w1OaCxF.png",
                "skilldescription": "Hayate unleashes a series of deceptive sword strikes, dealing 30 physical damage to an enemy, increased by 10 for each Crescent Moon charge. Hayate also becomes invulnerable for 1 turn.",
                "energy": [
                    "Genjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "target",
                        "metadata": {
                            "bonusPerStatusMetadata": {
                                "scope": "self",
                                "statusId": "gekko_hayate_crescent_moon",
                                "metadataKey": "charges",
                                "multiplier": 10
                            }
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "gekko_hayate_dance_invulnerable",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Hayate is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "gekko-hayate-eavesdrop",
                "name": "Eavesdrop",
                "skillimage": "https://i.imgur.com/e7fdZI6.png",
                "skilldescription": "Hayate secretly prepares to intercept an attack, countering the first physical or chakra skill used against him for 1 turn. If a skill is countered, he gains 1 Crescent Moon charge.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "gekko_hayate_eavesdrop",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invisible": true,
                            "hideTooltipFromEnemy": true,
                            "triggerOnEnemyHarmfulSkillClassesAny": [
                                "Physical",
                                "Chakra"
                            ],
                            "counterCancelsSkill": true,
                            "counterApplyStatusToSourceOwner": {
                                "statusId": "gekko_hayate_crescent_moon",
                                "duration": 99,
                                "metadata": {
                                    "helpful": true,
                                    "permanent": true,
                                    "stackMetadataKey": "charges",
                                    "stackDelta": 1,
                                    "stackMax": 99,
                                    "tooltipTextTemplate": "Hayate has {charges} Crescent Moon charges. Dance of the Crescent Moon deals 10 additional damage for each."
                                }
                            },
                            "tooltipText": "The first physical or chakra skill used on Hayate will be countered, granting him 1 Crescent Moon charge."
                        }
                    }
                ]
            },
            {
                "id": "gekko-hayate-backflip-dodge",
                "name": "Backflip Dodge",
                "skillimage": "https://i.imgur.com/c7o02Kj.png",
                "skilldescription": "Hayate swiftly retreats from danger, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "gekko_hayate_backflip_dodge",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Hayate is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "mitarashi-anko",
        "characterId": "mitarashi-anko",
        "name": "Mitarashi Anko",
        "facePicture": "https://i.imgur.com/98lWH8z.png",
        "characterdeescription": "A fearless special jonin of the Hidden Leaf Village, Anko serves as a proctor during the Chuunin Exams. Once a student of Orochimaru, she bears the Cursed Seal of Heaven and uses the forbidden techniques of her former master against her enemies.",
        "requiredMissionId": "the-survivor-of-the-seal",
        "passive": {
            "name": "Anko's Cursed Seal",
            "icon": "https://i.imgur.com/tuJRWvE.png",
            "description": "When Anko dies, her team gains 1 chakra.",
            "onOwnerDeathGainTeamChakra": {
                "chakraType": "random",
                "amount": 1
            }
        },
        "skills": [
            {
                "id": "mitarashi-anko-dual-pin",
                "name": "Dual Pin",
                "skillimage": "https://i.imgur.com/IZFaSKq.png",
                "skilldescription": "Anko pins an enemy with her kunai, dealing 5 piercing physical damage. For 1 turn, the target cannot reduce incoming damage or become invulnerable, and takes 5 additional damage from affliction effects. This skill is replaced by Twin Snakes Mutual Death for 1 turn.",
                "energy": [],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "mitarashi_anko_dual_pin_debuff",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "damageTakenBonusBySkillClass": {
                                "affliction": 5
                            },
                            "tooltipText": "This character cannot reduce damage or become invulnerable, takes 5 additional damage from affliction effects, and can be targeted by Twin Snakes Mutual Death."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "mitarashi_anko_dual_pin_replacement",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "mitarashi-anko-dual-pin": "mitarashi-anko-twin-snakes-mutual-death"
                            },
                            "tooltipText": "Dual Pin is replaced by Twin Snakes Mutual Death."
                        }
                    }
                ]
            },
            {
                "id": "mitarashi-anko-dragon-fire",
                "name": "Dragon Fire",
                "skillimage": "https://i.imgur.com/Kh95uYY.png",
                "skilldescription": "Anko unleashes a stream of flames, dealing 10 affliction damage to all enemies each turn for 2 turns.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "mitarashi_anko_dragon_fire",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 10 affliction damage each turn from Dragon Fire."
                        }
                    }
                ]
            },
            {
                "id": "mitarashi-anko-hidden-shadow-snake-hand",
                "name": "Hidden Shadow Snake Hand",
                "skillimage": "https://i.imgur.com/7CtEQFV.png",
                "skilldescription": "Anko unleashes a swarm of snakes from her sleeve, dealing 20 physical damage to an enemy. The target also takes 5 affliction damage each turn for the following 2 turns.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "skillClasses": [
                                "Physical"
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "mitarashi_anko_hidden_shadow_snake_hand",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 5,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character takes 5 affliction damage each turn from Hidden Shadow Snake Hand."
                        }
                    }
                ]
            },
            {
                "id": "mitarashi-anko-quick-reflexes",
                "name": "Quick Reflexes",
                "skillimage": "https://i.imgur.com/aUjk9L3.png",
                "skilldescription": "Anko swiftly evades incoming attacks, becoming invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "mitarashi_anko_quick_reflexes",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Anko is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "mitarashi-anko-twin-snakes-mutual-death",
                "name": "Twin Snakes Mutual Death",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/QmkHQ8x.png",
                "skilldescription": "Anko performs a forbidden technique, executing an enemy affected by Dual Pin. Anko is executed afterward.",
                "energy": [
                    "Ninjutsu",
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "targetCondition": {
                    "statusId": "mitarashi_anko_dual_pin_debuff"
                },
                "classes": [
                    "Affliction",
                    "Instant",
                    "Unique"
                ],
                "effects": [
                    {
                        "type": "instant_kill",
                        "scope": "target"
                    },
                    {
                        "type": "instant_kill",
                        "scope": "self"
                    }
                ]
            }
        ]
    },
    {
        "id": "young-kakashi",
        "characterId": "young-kakashi",
        "name": "Young Kakashi",
        "facePicture": "https://i.imgur.com/e0OCi7n.png",
        "characterdeescription": "A jounin at just thirteen and the son of Konoha's legendary White Fang, Kakashi is a gifted member of Team Minato. Skilled with both a blade and ninjutsu, he uses his newly implanted Sharingan to fight even when left on his own.",
        "passive": {
            "name": "Lone Wolf",
            "icon": "https://i.imgur.com/MmyKEoD.png",
            "description": "Young Kakashi deals 5 additional physical and chakra damage for each dead ally.",
            "damageBonusPerDeadAlly": {
                "amount": 5,
                "skillClassesAny": [
                    "Physical",
                    "Chakra"
                ]
            },
            "deadAllyDamageBonus": 0,
            "stackTooltipTextTemplate": "Young Kakashi deals 5 additional physical and chakra damage for each dead ally. Current damage bonus: {deadAllyDamageBonus}."
        },
        "skills": [
            {
                "id": "young-kakashi-white-fang-slash",
                "name": "White Fang Slash",
                "skillimage": "https://i.imgur.com/qm9sNZL.png",
                "skilldescription": "Young Kakashi deals 20 piercing physical damage to an enemy. This turn, that enemy's chakra removal and stealing effects remove or steal 1 less chakra. Amateur Raikiri deals 5 additional damage for 1 turn.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kakashi_white_fang_slash_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "outgoingChakraLossReduction": 1,
                            "onOutgoingControlEffectExtendSourceStatus": {
                                "statusId": "young_kakashi_implanted_sharingan",
                                "amount": 1
                            },
                            "tooltipText": "This character's chakra removal and stealing effects remove or steal 1 less chakra."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kakashi_amateur_raikiri_empowered",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "young-kakashi-amateur-raikiri": 5
                            },
                            "tooltipText": "Amateur Raikiri deals 5 additional damage."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kakashi_amateur_raikiri_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "outgoingStunDurationReduction": 1,
                            "onOutgoingControlEffectExtendSourceStatus": {
                                "statusId": "young_kakashi_implanted_sharingan",
                                "amount": 1
                            },
                            "tooltipText": "This character's stun effects stun for 1 less turn."
                        },
                        "condition": {
                            "scope": "self",
                            "statusId": "young_kakashi_implanted_sharingan"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kakashi_white_fang_slash_empowered",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "young-kakashi-white-fang-slash": 5
                            },
                            "tooltipText": "White Fang Slash deals 5 additional damage."
                        },
                        "condition": {
                            "scope": "self",
                            "statusId": "young_kakashi_implanted_sharingan"
                        }
                    }
                ]
            },
            {
                "id": "young-kakashi-amateur-raikiri",
                "name": "Amateur Raikiri",
                "skillimage": "https://i.imgur.com/AB0oyRm.png",
                "skilldescription": "Young Kakashi deals 20 piercing chakra damage to an enemy. This turn, that enemy's stun effects stun for 1 less turn. White Fang Slash deals 5 additional damage for 1 turn.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kakashi_amateur_raikiri_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "outgoingStunDurationReduction": 1,
                            "onOutgoingControlEffectExtendSourceStatus": {
                                "statusId": "young_kakashi_implanted_sharingan",
                                "amount": 1
                            },
                            "tooltipText": "This character's stun effects stun for 1 less turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kakashi_white_fang_slash_empowered",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "young-kakashi-white-fang-slash": 5
                            },
                            "tooltipText": "White Fang Slash deals 5 additional damage."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kakashi_white_fang_slash_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "outgoingChakraLossReduction": 1,
                            "onOutgoingControlEffectExtendSourceStatus": {
                                "statusId": "young_kakashi_implanted_sharingan",
                                "amount": 1
                            },
                            "tooltipText": "This character's chakra removal and stealing effects remove or steal 1 less chakra."
                        },
                        "condition": {
                            "scope": "self",
                            "statusId": "young_kakashi_implanted_sharingan"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kakashi_amateur_raikiri_empowered",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "young-kakashi-amateur-raikiri": 5
                            },
                            "tooltipText": "Amateur Raikiri deals 5 additional damage."
                        },
                        "condition": {
                            "scope": "self",
                            "statusId": "young_kakashi_implanted_sharingan"
                        }
                    }
                ]
            },
            {
                "id": "young-kakashi-implanted-sharingan",
                "name": "Implanted Sharingan",
                "skillimage": "https://i.imgur.com/b4nAfIo.png",
                "skilldescription": "For 2 turns, White Fang Slash and Amateur Raikiri share their non-damage effects. If an enemy affected by these effects uses a chakra removal, chakra stealing, or stun effect, Implanted Sharingan lasts 1 additional turn. Cannot be used while active.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 3,
                "actorCondition": {
                    "missingStatusId": "young_kakashi_implanted_sharingan"
                },
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "young_kakashi_implanted_sharingan",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "White Fang Slash and Amateur Raikiri share their non-damage effects. An affected enemy who uses a chakra removal, chakra stealing, or stun effect makes this last 1 additional turn."
                        }
                    }
                ]
            },
            {
                "id": "young-kakashi-sword-parry",
                "name": "Sword Parry",
                "skillimage": "https://i.imgur.com/BM6zhus.png",
                "skilldescription": "Young Kakashi becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "young_kakashi_sword_parry",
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
        ]
    },
    {
        "id": "uchiha-obito",
        "characterId": "uchiha-obito",
        "name": "Uchiha Obito",
        "facePicture": "https://i.imgur.com/6lzbx9E.png",
        "characterdeescription": "A chuunin of the Uchiha clan and a member of Team Minato, Obito is an inexperienced ninja determined to prove himself. Despite his shortcomings, he fights with unwavering resolve, awakening his Sharingan when pushed to his limits and supporting his allies at great personal cost.",
        "passive": {
            "name": "Obito Sharingan",
            "icon": "https://i.imgur.com/Mx3geZe.png",
            "description": "If Obito falls to 50 health or less, he permanently gains 10 damage reduction, and his damaging skills ignore destructible defense, damage reduction, invulnerability, counters, and reflects.",
            "onFirstHpAtMost": {
                "threshold": 50,
                "applyStatusToSelf": {
                    "statusId": "uchiha_obito_sharingan_awakened",
                    "duration": 99,
                    "metadata": {
                        "helpful": true,
                        "permanent": true,
                        "damageReductionFlat": 10,
                        "ignoreDamageReductionForSkillIds": [
                            "uchiha-obito-piercing-stab",
                            "uchiha-obito-goukakyuu-no-jutsu"
                        ],
                        "ignoreDestructibleDefenseForSkillIds": [
                            "uchiha-obito-piercing-stab",
                            "uchiha-obito-goukakyuu-no-jutsu"
                        ],
                        "ignoreInvulnerabilityForSkillIds": [
                            "uchiha-obito-piercing-stab",
                            "uchiha-obito-goukakyuu-no-jutsu"
                        ],
                        "uncounterableSkillIds": [
                            "uchiha-obito-piercing-stab",
                            "uchiha-obito-goukakyuu-no-jutsu"
                        ],
                        "unreflectableSkillIds": [
                            "uchiha-obito-piercing-stab",
                            "uchiha-obito-goukakyuu-no-jutsu"
                        ],
                        "sourceSkillName": "Obito Sharingan",
                        "statusIcon": "https://i.imgur.com/Mx3geZe.png",
                        "tooltipText": "This character has 10 damage reduction. Piercing Stab and Obito Goukakyuu no Jutsu ignore destructible defense, damage reduction, invulnerability, counters, and reflects."
                    }
                }
            }
        },
        "skills": [
            {
                "id": "uchiha-obito-piercing-stab",
                "name": "Piercing Stab",
                "skillimage": "https://i.imgur.com/3Mp49Qg.png",
                "skilldescription": "Obito deals 15 physical damage to an enemy. That enemy permanently takes 5 additional damage from Piercing Stab until Obito dies. This effect stacks.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_obito_piercing_stab_mark",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "permanent": true,
                            "removeOnSourceDeath": true,
                            "bonusDamageFromSourceSkillsFlat": 5,
                            "mergeNumericAddKeys": [
                                "bonusDamageFromSourceSkillsFlat"
                            ],
                            "bonusDamageFromSourceCharacterId": "uchiha-obito",
                            "bonusDamageAppliesToSkillIds": [
                                "uchiha-obito-piercing-stab"
                            ],
                            "tooltipText": "Piercing Stab deals 5 additional damage to this character until Obito dies.",
                            "tooltipTextTemplate": "Piercing Stab deals {bonusDamageFromSourceSkillsFlat} additional damage to this character until Obito dies."
                        }
                    }
                ]
            },
            {
                "id": "uchiha-obito-goukakyuu-no-jutsu",
                "name": "Obito Goukakyuu no Jutsu",
                "skillimage": "https://i.imgur.com/Z9H5tUb.png",
                "skilldescription": "Obito deals 30 chakra damage, evenly distributed among all enemies. They cannot be healed for 1 turn.",
                "energy": [
                    "Bloodline"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "all-enemy",
                        "metadata": {
                            "splitAmountEvenlyAmongRecipients": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_obito_goukakyuu_no_heal",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "healReceivedMultiplier": 0,
                            "tooltipText": "This character cannot be healed."
                        }
                    }
                ]
            },
            {
                "id": "uchiha-obito-parting-gift",
                "name": "Parting Gift",
                "skillimage": "https://i.imgur.com/T6295by.png",
                "skilldescription": "Obito takes 10 affliction* damage. For the rest of the game, an ally deals 5 additional non-affliction damage. This effect cannot be removed, and Parting Gift can only be used once.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 0,
                "maxUses": 1,
                "classes": [
                    "Strategic",
                    "Affliction*",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "self",
                        "metadata": {
                            "afflictionDamage": true,
                            "skillClasses": [
                                "Affliction"
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_obito_parting_gift",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "cannotBeCleansed": true,
                            "cannotBeRemoved": true,
                            "nonAfflictionDamageBonusFlat": 5,
                            "tooltipText": "This character deals 5 additional non-affliction damage."
                        }
                    }
                ]
            },
            {
                "id": "uchiha-obito-sparkling-parry",
                "name": "Sparkling Parry",
                "skillimage": "https://i.imgur.com/ZuHjPMI.png",
                "skilldescription": "Obito becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_obito_sparkling_parry",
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
        ]
    },
    {
        "id": "nohara-rin",
        "characterId": "nohara-rin",
        "name": "Nohara Rin",
        "facePicture": "https://i.imgur.com/2Yeevq9.png",
        "characterdeescription": "A chuunin medical ninja assigned to Team Minato, Rin is a kind and resourceful shinobi who puts her teammates' safety first. She uses her medical ninjutsu to heal allies and carefully placed traps to catch enemies off guard.",
        "passive": {
            "name": "Caretaker",
            "icon": "https://i.imgur.com/dRvfEpT.png",
            "description": "Rin's skills heal an additional 5 health if the target has 50 health or less.",
            "healBonusWhenTargetHpAtMost": {
                "threshold": 50,
                "amount": 5
            }
        },
        "skills": [
            {
                "id": "nohara-rin-pit-trap",
                "name": "Pit Trap",
                "skillimage": "https://i.imgur.com/up1Gi06.png",
                "skilldescription": "Rin places an invisible trap on an enemy. At the end of their turn, the trap deals 15 piercing physical damage. If that enemy uses a physical skill this turn, the trap deals 10 additional damage. Rin has 10 damage reduction during this skill.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "nohara_rin_pit_trap",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "invisible": true,
                            "hideTooltipFromUnitOwner": true,
                            "turnEndDamage": 15,
                            "turnEndSkillClasses": [
                                "Physical"
                            ],
                            "ignoreTargetDamageReduction": true,
                            "tooltipText": "This character takes 15 piercing physical damage at the end of their turn. If they use a physical skill this turn, the trap deals 10 additional damage.",
                            "tooltipTextTemplate": "This character takes {turnEndDamage} piercing physical damage at the end of their turn. If they use a physical skill this turn, the trap deals 10 additional damage."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "nohara_rin_pit_trap_trigger",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "invisible": true,
                            "hideTooltip": true,
                            "onOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillClassesAny": [
                                "Physical"
                            ],
                            "onOwnerUseSkillEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "nohara_rin_pit_trap",
                                    "duration": 1,
                                    "metadata": {
                                        "harmful": true,
                                        "invisible": true,
                                        "hideTooltipFromUnitOwner": true,
                                        "turnEndDamage": 10,
                                        "turnEndSkillClasses": [
                                            "Physical"
                                        ],
                                        "ignoreTargetDamageReduction": true,
                                        "tooltipText": "This character takes 15 piercing physical damage at the end of their turn. If they use a physical skill this turn, the trap deals 10 additional damage.",
                                        "tooltipTextTemplate": "This character takes {turnEndDamage} piercing physical damage at the end of their turn. If they use a physical skill this turn, the trap deals 10 additional damage.",
                                        "mergeNumericAddKeys": [
                                            "turnEndDamage"
                                        ]
                                    }
                                }
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "nohara_rin_pit_trap_guard",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invisible": true,
                            "hideTooltipFromEnemy": true,
                            "damageReductionFlat": 10,
                            "turnDurationAnchor": "any_turn",
                            "tooltipText": "This character has 10 damage reduction while Pit Trap is set."
                        }
                    }
                ]
            },
            {
                "id": "nohara-rin-healing-touch",
                "name": "Healing Touch",
                "skillimage": "https://i.imgur.com/Hywvj4g.png",
                "skilldescription": "Rin heals an ally for 20 health and removes enemy afflictions from them.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "heal",
                        "amount": 20,
                        "scope": "target"
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "target",
                        "sourceRelation": "enemy",
                        "metadataAny": [
                            "afflictionDamage"
                        ]
                    }
                ]
            },
            {
                "id": "nohara-rin-medical-kit",
                "name": "Medical Kit",
                "skillimage": "https://i.imgur.com/gfTD7t7.png",
                "skilldescription": "Rin heals an ally for 10 health each turn for 3 turns. Whenever that ally uses a physical or chakra skill during this time, they heal an additional 10 health.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "nohara_rin_medical_kit",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "turnEndHealFlat": 10,
                            "turnEndTrigger": "source_turn",
                            "triggerOnApply": true,
                            "turnDurationAnchor": "source_turn",
                            "onOwnerUseSkillTrigger": true,
                            "persistOnOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillClassesAny": [
                                "Physical",
                                "Chakra"
                            ],
                            "onOwnerUseSkillEffects": [
                                {
                                    "type": "heal",
                                    "amount": 10
                                }
                            ],
                            "tooltipText": "This character heals 10 health each turn. Whenever they use a physical or chakra skill, they heal an additional 10 health."
                        }
                    }
                ]
            },
            {
                "id": "nohara-rin-flee",
                "name": "Rin Flee",
                "skillimage": "https://i.imgur.com/LqYCr2e.png",
                "skilldescription": "Rin becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "nohara_rin_flee",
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
        ]
    },
    {
        "id": "namikaze-minato",
        "characterId": "namikaze-minato",
        "name": "Namikaze Minato",
        "facePicture": "https://i.imgur.com/MSh8yU6.png",
        "characterdeescription": "Known throughout the shinobi world as Konoha's Yellow Flash, Minato is the legendary Fourth Hokage. Renowned for his extraordinary speed and intelligence, he uses the Flying Thunder God technique and specially marked kunai to strike enemies and protect allies in the blink of an eye.",
        "requiredMissionId": "the-yellow-flash",
        "passive": {
            "name": "Flying Thunder God Mark",
            "icon": "https://i.imgur.com/qXB8HUP.png",
            "description": "The primary target of Flying Thunder God is marked for 1 turn. Whenever Minato uses Flying Thunder God, all marked characters are also targeted."
        },
        "skills": [
            {
                "id": "namikaze-minato-flying-thunder-god",
                "name": "Flying Thunder God",
                "skillimage": "https://i.imgur.com/nHMsa6Z.png",
                "skilldescription": "Minato teleports to a target. If used on an enemy, he deals 20 physical damage ignoring invulnerability. If used on an ally, they become invulnerable for 1 turn. Minato also becomes invulnerable for 1 turn. This skill costs 1 additional chakra for 1 turn after use.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-character",
                "damage": 0,
                "cooldown": 0,
                "ignoreInvulnerability": true,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "condition": {
                            "targetRelation": "enemy"
                        },
                        "metadata": {
                            "alsoTargetMarkedStatusId": "namikaze_minato_flying_thunder_god_mark"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "namikaze_minato_flying_thunder_god_guard",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "targetRelation": "ally"
                        },
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "alsoTargetMarkedStatusId": "namikaze_minato_flying_thunder_god_mark",
                            "tooltipText": "This character is invulnerable."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "namikaze_minato_flying_thunder_god_evasion",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "namikaze_minato_flying_thunder_god_mark",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "targetRelation": "enemy"
                        },
                        "metadata": {
                            "harmful": true,
                            "fromPassive": true,
                            "cannotBeCleansed": true,
                            "turnDurationAnchor": "source_turn",
                            "removeOnSourceDeath": true,
                            "statusIcon": "https://i.imgur.com/qXB8HUP.png",
                            "sourceSkillName": "Flying Thunder God Mark",
                            "tooltipText": "Minato's next Flying Thunder God also targets this character."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "namikaze_minato_flying_thunder_god_mark",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "targetRelation": "ally"
                        },
                        "metadata": {
                            "helpful": true,
                            "fromPassive": true,
                            "cannotBeCleansed": true,
                            "turnDurationAnchor": "source_turn",
                            "removeOnSourceDeath": true,
                            "statusIcon": "https://i.imgur.com/qXB8HUP.png",
                            "sourceSkillName": "Flying Thunder God Mark",
                            "tooltipText": "Minato's next Flying Thunder God also targets this character."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "namikaze_minato_flying_thunder_god_strain",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "cannotBeCleansed": true,
                            "randomCostIncreaseForSkillIds": {
                                "namikaze-minato-flying-thunder-god": 1
                            },
                            "tooltipText": "Flying Thunder God costs 1 additional random chakra."
                        }
                    }
                ]
            },
            {
                "id": "namikaze-minato-chakra-surveillance",
                "name": "Chakra Surveillance",
                "skillimage": "https://i.imgur.com/2j02iq5.png",
                "skilldescription": "For 1 turn, any enemy who uses a skill will be marked. Minato gains 1 random chakra. This skill is invisible.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "gain_chakra",
                        "chakraType": "random",
                        "amount": 1,
                        "scope": "self"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "namikaze_minato_chakra_surveillance",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "invisible": true,
                            "hideTooltipFromUnitOwner": true,
                            "turnDurationAnchor": "source_turn",
                            "onOwnerUseSkillTrigger": true,
                            "persistOnOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "namikaze_minato_flying_thunder_god_mark",
                                    "duration": 1,
                                    "metadata": {
                                        "harmful": true,
                                        "fromPassive": true,
                                        "cannotBeCleansed": true,
                                        "turnDurationAnchor": "source_turn",
                                        "removeOnSourceDeath": true,
                                        "statusIcon": "https://i.imgur.com/qXB8HUP.png",
                                        "sourceSkillName": "Flying Thunder God Mark",
                                        "tooltipText": "Minato's next Flying Thunder God also targets this character."
                                    }
                                }
                            ],
                            "tooltipText": "If this character uses a skill, they are marked by Flying Thunder God Mark."
                        }
                    }
                ]
            },
            {
                "id": "namikaze-minato-custom-kunai",
                "name": "Custom Kunai",
                "skillimage": "https://i.imgur.com/MHXulZd.png",
                "skilldescription": "Minato gives an ally a custom kunai permanently. Whenever an enemy uses a harmful skill on that ally, they are marked for 1 turn. Cannot be used on an already affected ally. This effect ends if Minato dies.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 2,
                "targetCondition": {
                    "missingStatusId": "namikaze_minato_custom_kunai"
                },
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "namikaze_minato_custom_kunai",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "removeOnSourceDeath": true,
                            "onEnemySkillTargetedHarmfulOnly": true,
                            "onEnemySkillTargetedUseStatusSource": true,
                            "onEnemySkillTargetedApplyStatusToSource": {
                                "statusId": "namikaze_minato_flying_thunder_god_mark",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "fromPassive": true,
                                    "cannotBeCleansed": true,
                                    "turnDurationAnchor": "source_turn",
                                    "removeOnSourceDeath": true,
                                    "statusIcon": "https://i.imgur.com/qXB8HUP.png",
                                    "sourceSkillName": "Flying Thunder God Mark",
                                    "tooltipText": "Minato's next Flying Thunder God also targets this character."
                                }
                            },
                            "tooltipText": "Enemies who use a harmful skill on this character are marked by Flying Thunder God Mark."
                        }
                    }
                ]
            },
            {
                "id": "namikaze-minato-reroute",
                "name": "Reroute",
                "skillimage": "https://i.imgur.com/GPfm4Fp.png",
                "skilldescription": "Minato becomes invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "namikaze_minato_reroute",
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
        ]
    },
    {
        "id": "pakkun",
        "characterId": "pakkun",
        "name": "Pakkun",
        "facePicture": "https://www.animehistory.org/uploads/screencaps/naruto-episode-072-a-mistake-from-the-past-a-face-revealed_/cap_02-06_0794.jpg",
        "characterdeescription": "Pakkun is one of Kakashi's ninken, a small but highly skilled ninja hound with an exceptional sense of smell. Though lacking in combat prowess, Pakkun specializes in tracking enemies, coordinating attacks, and protecting his allies.",
        "skills": [
            {
                "id": "pakkun-pakkun-bite",
                "name": "Pakkun Bite",
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-069-village-in-distress-a-new-a-ranked-mission_/cap_05-09_6ed2.jpg",
                "skilldescription": "Pakkun deals 10 physical damage to one enemy. If another ally uses a damaging skill on that enemy this turn, their strategic skills will be stunned for 1 turn. During 'Guardian Dog', this skill costs 1 less random chakra. If this skill is countered, Pakkun and his linked ally will each heal 10 health.",
                "energy": [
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
                        "type": "damage",
                        "amount": 10,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "pakkun-aggressive-genjutsu-dispel",
                "name": "Aggressive Genjutsu Dispel",
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-069-village-in-distress-a-new-a-ranked-mission_/cap_04-54_f5f9.jpg",
                "skilldescription": "For 2 turns, Pakkun will ignore all enemy non-damage effects. During 'Guardian Dog', his linked ally will ignore all enemy stun effects for 2 turns instead. In either case, Pakkun will deal 5 additional damage and heal 5 additional health for 2 turns.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-ally",
                "cooldown": 1,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": []
            },
            {
                "id": "pakkun-supersoft-paw",
                "name": "Supersoft Paw",
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-069-village-in-distress-a-new-a-ranked-mission_/cap_06-22_5f79.jpg",
                "skilldescription": "Pakkun heals himself for 10 health and gains 1 random chakra. During 'Guardian Dog', Pakkun will heal his linked ally for 20 health instead of healing himself.",
                "energy": [
                    "Random"
                ],
                "target": "single-ally",
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": []
            },
            {
                "id": "pakkun-guardian-dog",
                "name": "Guardian Dog",
                "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-069-village-in-distress-a-new-a-ranked-mission_/cap_06-36_1b4c.jpg",
                "skilldescription": "Pakkun links himself to one ally for 4 turns. During this time, Pakkun will be invulnerable and his other skills will gain additional effects involving his linked ally. This skill will end prematurely if the linked ally dies.",
                "energy": [
                    "Random"
                ],
                "target": "single-ally",
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": []
            }
        ],
        "passive": {
            "name": "Tracking Dog",
            "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-070-a-shirker_s-call-to-action-a-layabout-no-more_/cap_06-03_85dc.jpg",
            "description": "Whenever an enemy uses a skill on Pakkun or his linked ally, that enemy will be marked for 1 turn. Any partial stun applied to a marked enemy will become a full stun instead."
        }
    }
];

if (typeof module !== 'undefined') {
    module.exports = characters;
}
