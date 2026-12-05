const characters = [
    {
        "id": "uzumaki-naruto",
        "characterId": "uzumaki-naruto",
        "name": "Uzumaki Naruto",
        "facePicture": "https://i.imgur.com/NwbpKdo.png",
        "characterdeescription": "Shunned by the Hidden Leaf Village for the Nine-Tailed Fox sealed within him, Naruto Uzumaki is a mischievous young genin determined to earn everyone's recognition and one day become Hokage. Armed with his newly learned Shadow Clone Technique and an unshakable spirit, Naruto begins his journey alongside Team 7, eager to prove that he's more than the village outcast.",
        "passive": {
            "name": "Kyuubi Awakening",
            "icon": "https://i.imgur.com/TxXUuaP.png",
            "description": "The first time Naruto falls to 40 or fewer health, he heals 20 health and gains 1 random chakra.",
            "onFirstHpAtMost": {
                "threshold": 40,
                "heal": 20,
                "randomChakra": 1
            }
        },
        "skills": [
            {
                "id": "uzumaki-naruto-shadow-clone-assault",
                "name": "Shadow Clone Assault",
                "skillimage": "https://i.imgur.com/VrsLUU6.png",
                "skilldescription": "Naruto deals 20 physical damage to one enemy. During Shadow Clone Technique, this skill deals 10 additional damage.",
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
                    }
                ]
            },
            {
                "id": "uzumaki-naruto-shadow-clone-technique",
                "name": "Shadow Clone Technique",
                "skillimage": "https://i.imgur.com/5QFHIrv.png",
                "skilldescription": "Naruto gains 15 damage reduction for 3 turns. During this time, Shadow Clone Assault and Demon Wind Shuriken Feint are empowered.",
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
                        "statusId": "uzumaki_naruto_shadow_clone_technique",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 15,
                            "skillDamageBonuses": {
                                "uzumaki-naruto-shadow-clone-assault": 10,
                                "uzumaki-naruto-demon-wind-shuriken-feint": 15
                            },
                            "tooltipText": "Naruto has 15 damage reduction. Shadow Clone Assault deals 10 additional damage; Demon Wind Shuriken Feint deals 15 additional damage."
                        }
                    }
                ]
            },
            {
                "id": "uzumaki-naruto-demon-wind-shuriken-feint",
                "name": "Demon Wind Shuriken Feint",
                "skillimage": "https://i.imgur.com/F2Jw7I4.png",
                "skilldescription": "Naruto deals 25 physical damage to one enemy and stuns their Physical skills for 1 turn. During Shadow Clone Technique, this skill deals 15 additional damage and ends Shadow Clone Technique.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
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
                        "amount": 25,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uzumaki_naruto_rasengan_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's Physical skills are stunned."
                        }
                    },
                    {
                        "type": "remove_status",
                        "statusId": "uzumaki_naruto_shadow_clone_technique",
                        "scope": "self",
                        "condition": {
                            "statusId": "uzumaki_naruto_shadow_clone_technique"
                        }
                    }
                ]
            },
            {
                "id": "uzumaki-naruto-sexy-technique",
                "name": "Sexy Technique",
                "skillimage": "https://i.imgur.com/lopF3Mp.png",
                "skilldescription": "Naruto Uzumaki becomes invulnerable for 1 turn.",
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
        "id": "haruno-sakura",
        "characterId": "haruno-sakura",
        "name": "Haruno Sakura",
        "facePicture": "https://i.imgur.com/q2K5CEj.png",
        "characterdeescription": "A young kunoichi with exceptional chakra control and a sharp mind, Sakura Haruno joins Team 7 alongside Naruto Uzumaki and Sasuke Uchiha, hoping to prove herself as a capable shinobi. Though initially inexperienced in combat and often overshadowed by her teammates, Sakura's early encounters with dangerous enemies begin to test her courage and strengthen her resolve to protect those she cares about.",
        "passive": {
            "name": "Exceptional Chakra Control",
            "icon": "https://i.imgur.com/srHzKvO.png",
            "description": "Destructible defense granted by Sakura's skills is increased by 5.",
            "destructibleDefenseBonusGranted": 5
        },
        "skills": [
            {
                "id": "haruno-sakura-kunai-interference",
                "name": "Kunai Interference",
                "skillimage": "https://i.imgur.com/Y4iU5Lv.png",
                "skilldescription": "Sakura deals 15 physical damage to one enemy and makes their harmful skills deal 10 less non-affliction damage for 1 turn. During Clone Technique, this skill instead affects all enemies, dealing 10 physical damage and reducing their non-affliction damage by 5 for 1 turn.",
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
                        "scope": "target",
                        "condition": {
                            "missingStatusId": "haruno_sakura_clone_technique",
                            "requireMatch": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_kunai_interference",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "missingStatusId": "haruno_sakura_clone_technique",
                            "requireMatch": true
                        },
                        "metadata": {
                            "harmful": true,
                            "nonAfflictionDamageDebuffFlat": 10,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's harmful skills deal 10 less non-affliction damage."
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "all-enemy",
                        "condition": {
                            "statusId": "haruno_sakura_clone_technique",
                            "requireMatch": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_kunai_interference",
                        "duration": 1,
                        "scope": "all-enemy",
                        "condition": {
                            "statusId": "haruno_sakura_clone_technique",
                            "requireMatch": true
                        },
                        "metadata": {
                            "harmful": true,
                            "nonAfflictionDamageDebuffFlat": 5,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's harmful skills deal 5 less non-affliction damage."
                        }
                    }
                ]
            },
            {
                "id": "haruno-sakura-guard-duty",
                "name": "Guard Duty",
                "skillimage": "https://i.imgur.com/t4I45Ck.png",
                "skilldescription": "Sakura grants herself or one ally 25 destructible defense and 10 damage reduction for 2 turns. During Clone Technique, this skill instead grants all allies 15 destructible defense and 5 damage reduction for 2 turns.",
                "energy": [
                    "Random",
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
                        "statusId": "haruno_sakura_guard_duty_defense",
                        "duration": 2,
                        "scope": "target",
                        "condition": {
                            "missingStatusId": "haruno_sakura_clone_technique",
                            "requireMatch": true
                        },
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 25,
                            "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense.",
                            "tooltipText": "This character has 25 destructible defense."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_guard_duty_reduction",
                        "duration": 2,
                        "scope": "target",
                        "condition": {
                            "missingStatusId": "haruno_sakura_clone_technique",
                            "requireMatch": true
                        },
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 10,
                            "tooltipText": "This character has 10 damage reduction."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_guard_duty_defense",
                        "duration": 2,
                        "scope": "all-allies",
                        "condition": {
                            "statusId": "haruno_sakura_clone_technique",
                            "requireMatch": true
                        },
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 15,
                            "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense.",
                            "tooltipText": "This character has 15 destructible defense."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_guard_duty_reduction",
                        "duration": 2,
                        "scope": "all-allies",
                        "condition": {
                            "statusId": "haruno_sakura_clone_technique",
                            "requireMatch": true
                        },
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 5,
                            "tooltipText": "This character has 5 damage reduction."
                        }
                    }
                ]
            },
            {
                "id": "haruno-sakura-clone-technique",
                "name": "Clone Technique",
                "skillimage": "https://i.imgur.com/6GrbwOM.png",
                "skilldescription": "Sakura gains 10 damage reduction. During this time, Kunai Interference and Guard Duty affect all eligible targets instead of one.",
                "energy": [
                    "Genjutsu"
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
                        "statusId": "haruno_sakura_clone_technique",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 10,
                            "skillTargetOverrides": {
                                "haruno-sakura-kunai-interference": "all-enemy",
                                "haruno-sakura-guard-duty": "all-allies"
                            },
                            "tooltipText": "Sakura has 10 damage reduction. Kunai Interference affects all enemies and Guard Duty affects all allies."
                        }
                    }
                ]
            },
            {
                "id": "haruno-sakura-sakura-hide",
                "name": "Sakura Hide",
                "skillimage": "https://i.imgur.com/MJNI438.png",
                "skilldescription": "Sakura Haruno becomes invulnerable for 1 turn.",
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
        "id": "uchiha-sasuke",
        "characterId": "uchiha-sasuke",
        "name": "Uchiha Sasuke",
        "facePicture": "https://i.imgur.com/bwuEwsM.png",
        "characterdeescription": "A gifted young shinobi and one of the few survivors of the Uchiha clan, Sasuke Uchiha trains relentlessly to gain the strength needed to avenge his family. Already skilled in his clan's signature Fire Release techniques, Sasuke joins Team 7, where his encounters with dangerous enemies begin to awaken the power of his Sharingan.",
        "passive": {
            "name": "Uchiha Prodigy",
            "icon": "https://i.imgur.com/3mHd0j3.png",
            "description": "Sasuke's Physical skills deal 5 additional damage to enemies affected by his Fireball Jutsu.",
            "physicalDamageBonusAgainstTargetStatus": {
                "statusId": "uchiha_sasuke_great_fireball_burn",
                "amount": 5
            }
        },
        "skills": [
            {
                "id": "uchiha-sasuke-shadow-shuriken-technique",
                "name": "Shadow Shuriken Technique",
                "skillimage": "https://i.imgur.com/ynDNiUT.png",
                "skilldescription": "Sasuke deals 20 physical damage to one enemy. If that enemy is affected by his Fireball Jutsu, this skill also stuns their Physical skills for 1 turn and ends Fireball Jutsu's remaining effect.",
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
                        "amount": 20,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_sasuke_shadow_shuriken_stun",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "uchiha_sasuke_great_fireball_burn",
                            "statusFromActor": true
                        },
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's Physical skills are stunned."
                        }
                    },
                    {
                        "type": "remove_status",
                        "statusId": "uchiha_sasuke_great_fireball_burn",
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "uchiha_sasuke_great_fireball_burn",
                            "statusFromActor": true
                        }
                    }
                ]
            },
            {
                "id": "uchiha-sasuke-great-fireball-jutsu",
                "name": "Fire Style: Great Fireball Jutsu",
                "skillimage": "https://i.imgur.com/60VDgWY.png",
                "skilldescription": "Sasuke deals 20 chakra damage to one enemy and 5 affliction damage* for 3 turns.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Chakra",
                    "Instant",
                    "Affliction*"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_sasuke_great_fireball_burn",
                        "duration": 3,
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
                            "tooltipText": "This character takes 5 affliction damage from Fire Style: Great Fireball Jutsu for 3 turns."
                        }
                    }
                ]
            },
            {
                "id": "uchiha-sasuke-sharingan",
                "name": "Sharingan",
                "skillimage": "https://i.imgur.com/IkTLWta.png",
                "skilldescription": "Sasuke activates his Sharingan, gaining 10 damage reduction for 3 turns and countering the first harmful Physical skill used against him during this time. Sharingan ends after successfully countering a skill.",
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
                        "statusId": "uchiha_sasuke_sharingan",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 10,
                            "triggerOnEnemyHarmfulSkillClassesAny": [
                                "physical"
                            ],
                            "counterCancelsSkill": true,
                            "tooltipText": "Sasuke has 10 damage reduction. The first harmful Physical skill used against him is countered, ending Sharingan."
                        }
                    }
                ]
            },
            {
                "id": "uchiha-sasuke-stealth",
                "name": "Stealth",
                "skillimage": "https://i.imgur.com/dC3c6Vs.png",
                "skilldescription": "Sasuke Uchiha becomes invulnerable for 1 turn.",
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
        "id": "inuzuka-kiba",
        "characterId": "inuzuka-kiba",
        "name": "Inuzuka Kiba",
        "facePicture": "https://i.imgur.com/qa9B7Iy.png",
        "characterdeescription": "A Genin from Team 8, Kiba is a member of the Inuzuka clan, and is both short-tempered and impulsive. Using his dog, Akamaru, Kiba is capable of powerful taijutsu or fusing with Akamaru to become a deadly double headed dog.",
        "skills": [
            {
                "id": "inuzuka-kiba-garouga",
                "name": "Garouga",
                "skillimage": "https://i.imgur.com/q3NdG8q.png",
                "skilldescription": "Inuzuka Kiba deals 20 piercing damage to one enemy. During 'Double Headed Wolf,' it deals 30 piercing damage and costs 1 Taijutsu and 1 random chakra.",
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
                    }
                ]
            },
            {
                "id": "inuzuka-kiba-double-headed-wolf",
                "name": "Double Headed Wolf",
                "skillimage": "https://i.imgur.com/cKssLAR.png",
                "skilldescription": "Inuzuka Kiba deals 10 damage to all enemies for 3 turns. During this time, 'Garouga' deals 10 additional damage and costs 1 Taijutsu and 1 random chakra. Inuzuka Kiba gains 15 points of damage reduction.",
                "energy": [
                    "Taijutsu",
                    "Bloodline"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_double_headed_wolf_damage",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 10 damage from Double Headed Wolf."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_double_headed_wolf_active",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "damageReductionFlat": 15,
                            "skillCostOverridesBySkillId": {
                                "inuzuka-kiba-garouga": {
                                    "energy": [
                                        "Taijutsu",
                                        "Random"
                                    ]
                                }
                            },
                            "tooltipText": "Kiba has 15 damage reduction, Garouga deals 10 additional damage, and Garouga costs 1 Taijutsu and 1 random chakra.",
                            "skillDamageBonuses": {
                                "inuzuka-kiba-garouga": 10
                            },
                            "ongoingClass": "action"
                        }
                    }
                ]
            },
            {
                "id": "inuzuka-kiba-dynamic-marking",
                "name": "Dynamic Marking",
                "skillimage": "https://i.imgur.com/kiVGr2x.png",
                "skilldescription": "Inuzuka Kiba targets one enemy, making them unable to reduce damage or become invulnerable for 2 turns. During this time, 'Garouga' and 'Double Headed Wolf' will deal 5 additional damage to them. This skill cannot be used on an enemy already affected by it.",
                "energy": [],
                "target": "single-enemy",
                "targetCondition": {
                    "missingStatusId": "inuzuka_kiba_dynamic_marking"
                },
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_dynamic_marking",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "bonusDamageFromSourceSkillsFlat": 5,
                            "bonusDamageFromSourceCharacterId": "inuzuka-kiba",
                            "bonusDamageAppliesToSkillIds": [
                                "inuzuka-kiba-garouga",
                                "inuzuka-kiba-double-headed-wolf"
                            ],
                            "tooltipText": "This character cannot reduce damage or become invulnerable and takes 5 additional damage from Garouga and Double Headed Wolf."
                        }
                    }
                ]
            },
            {
                "id": "inuzuka-kiba-smoke-bomb",
                "name": "Smoke Bomb",
                "skillimage": "https://i.imgur.com/CwFqO2U.png",
                "skilldescription": "Inuzuka Kiba becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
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
            "description": "Shino is immune to chakra removal and chakra stealing.",
            "immuneToChakraRemovalAndStealing": true
        },
        "skills": [
            {
                "id": "aburame-shino-female-bug",
                "name": "Female Bug",
                "skillimage": "https://i.imgur.com/NZvHesR.png",
                "skilldescription": "Shino permanently marks one enemy. Whenever that enemy uses a skill that costs chakra, they take 5 affliction damage for each chakra spent. Only one enemy can be marked at a time. This effect ends when Shino dies.",
                "energy": [],
                "target": "single-enemy",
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
                "skilldescription": "Shino sends his insects to steal 1 chakra from an enemy. If the target is affected by Female Bug, their non-affliction damage is reduced by 15 for 1 turn. If the target is affected by Infestation, they also take 10 affliction damage. This skill has a starting cooldown of 1.",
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
                "skilldescription": "Shino infests one enemy who is not already affected by Infestation. That enemy takes 5 affliction damage each turn until Shino dies. If they are affected by Female Bug, they also deal 5 less non-affliction damage.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "targetCondition": { "missingStatusId": "aburame_shino_infestation" },
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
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
            "description": "After 4 turns, Hinata awakens her Byakugan, permanently removing the cooldown of Hinata Gentle Fist and unlocking Eight Trigrams 64 Palms. This effect activates early if an ally falls below 50 health.",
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
                "skilldescription": "Hinata strikes an enemy's chakra points, dealing 15 physical damage and reducing their non-affliction damage by 10 for 1 turn. While Shy Byakugan is active, this skill has no cooldown.",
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
                "skilldescription": "Hinata releases streams of chakra from her palms, dealing 5 physical damage to all enemies, healing all allies for 5 health, and granting all allies 5 damage reduction for 1 turn. This skill deals 5 additional damage and heals 5 additional health for 1 turn after use. Requires Shy Byakugan.",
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
                "name": "Secret Oinment",
                "skillimage": "https://i.imgur.com/8y7PIEz.png",
                "skilldescription": "Hinata applies a healing ointment to herself or an ally, healing the target for 5 health each turn for 4 turns. During this time, all other healing received by the target is increased by 5. This effect cannot be reapplied while active.",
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
                "skilldescription": "Shikamaru studies an enemy's movements, marking them with Meditate for 5 turns. This skill cannot target an enemy already marked by Meditate or Ninja Tactics, for Dummies. This effect ends if Shikamaru dies.",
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
                "cooldown": 2,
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
                "skilldescription": "Shikamaru becomes invulnerable for 1 turn.",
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
        "id": "akimichi-chouji",
        "characterId": "akimichi-chouji",
        "name": "Akimichi Chouji",
        "facePicture": "https://i.imgur.com/5xdU5aU.png",
        "characterdeescription": "A kindhearted genin of Team 10, Chouji belongs to the Akimichi clan, whose secret techniques allow him to transform his body into a powerful weapon. Fiercely loyal to his friends, he is willing to risk his own life to unleash the devastating strength hidden within him.",
        "requiredMissionId": null,
        "passive": {
            "name": "Butterfly Mode",
            "icon": "https://i.imgur.com/wP5h73A.png",
            "description": "After consuming all 3 Akimichi Pills, Chouji enters Butterfly Mode, permanently replacing his skills. During Butterfly Mode, Chouji ignores enemy non-damage effects and gains 10 damage reduction that piercing damage cannot ignore."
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
                "target": "self",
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
                "skilldescription": "Chouji becomes invulnerable for 1 turn.",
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
                "skilldescription": "Chouji concentrates his strength into a strike, dealing 50 physical damage to an enemy. If this skill kills the target, Chouji heals 10 health.",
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
                "skilldescription": "Chouji strikes an enemy at high speed, dealing 40 physical damage and becoming invulnerable for 1 turn. For 1 turn, Butterfly Finale deals 10 additional damage to that enemy.",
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
        "id": "yamanaka-ino",
        "characterId": "yamanaka-ino",
        "name": "Yamanaka Ino",
        "facePicture": "https://i.imgur.com/h2p3QjN.png",
        "characterdeescription": "A confident young kunoichi from Konohagakure's Yamanaka clan, Ino specializes in secret techniques that allow her to transfer her consciousness into another person's body. During the Chūnin Exams, her rivalry with Sakura reveals a clever and resourceful fighter capable of deceiving opponents into falling for her carefully prepared traps.",
        "passive": {
            "name": "Art of the Valentine",
            "icon": "https://i.imgur.com/kZPSOwC.png",
            "description": "Whenever Ino successfully stuns an enemy, the next use of Mind Transfer Feint deals 5 additional chakra damage.",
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
                "skilldescription": "Ino deals 20 Chakra damage to one enemy. If that enemy is stunned, this skill deals 10 additional damage. After Ino stuns an enemy, its next use deals 5 additional Chakra damage.",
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
                            ],
                            "bonusDamageIfTargetStunned": 10
                        }
                    }
                ]
            },
            {
                "id": "yamanaka-ino-mind-body-switch",
                "name": "Mind Body Switch",
                "skillimage": "https://i.imgur.com/cKdM0Dy.png",
                "skilldescription": "Ino takes control of an enemy's body, stunning them for 2 turns. During this time, this skill is replaced by Forced Betrayal. If Ino is stunned, Mind Body Switch ends.",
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
                "skilldescription": "Ino sets an invisible trap using chakra-infused hair on an enemy for 2 turns. The first time the enemy uses a new harmful skill during this time, their physical and chakra skills are stunned for 1 turn, and the trap ends.",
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
                "skilldescription": "Ino becomes invulnerable for 1 turn.",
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
                "skilldescription": "Ino uses Mind Body Switch to turn an enemy against their team, dealing 30 physical damage to an enemy.",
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
        "id": "rock-lee",
        "characterId": "rock-lee",
        "name": "Rock Lee",
        "facePicture": "https://i.imgur.com/LUA3QK2.jpg",
        "characterdeescription": "A hardworking genin of Team Guy, Rock Lee lacks the ability to use ninjutsu or genjutsu and has devoted himself entirely to mastering taijutsu. Through relentless training and unwavering determination, he seeks to prove that hard work can overcome natural talent.",
        "passive": {
            "name": "Gate Opening",
            "icon": "https://i.imgur.com/P9VlwlX.jpg",
            "description": "Lee opens 1 Gate whenever he uses a physical skill, up to 5 Gates. Each Gate Opening increases his physical damage by 5. Upon opening his fifth Gate, Lee cleanses himself, gains 1 taijutsu chakra, takes 50 affliction damage that cannot kill him, and becomes invulnerable for 1 turn."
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
                                    "onOwnerKillGainChakra": {
                                        "chakraType": "taijutsu",
                                        "amount": 1
                                    },
                                    "onOwnerKillApplyStatusToSelf": {
                                        "statusId": "rock_lee_final_lotus_immortal",
                                        "duration": 1,
                                        "metadata": {
                                            "helpful": true,
                                            "minimumHp": 1,
                                            "tooltipText": "Lee cannot be killed for 1 turn."
                                        }
                                    },
                                    "skillCooldownOverridesBySkillId": {
                                        "rock-lee-high-speed-taijutsu": 0,
                                        "rock-lee-front-lotus": 0
                                    },
                                    "skillReplacements": {
                                        "rock-lee-remove-training-weights": "rock-lee-final-lotus"
                                    },
                                    "tooltipText": "High Speed Taijutsu and Front Lotus have no cooldown. Remove Training Weights is replaced by Final Lotus."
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
                "skilldescription": "Lee deals 15 physical damage to one enemy and becomes invulnerable to physical skills for 1 turn. On the following turn, this skill can be used again for 1 random chakra. At 3 or more Gate Openings, its first use costs 1 less random chakra. At 5 Gate Openings, this skill has no cooldown.",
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
                            "invulnerableToPhysicalSkills": true,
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
                "skilldescription": "Lee deals 35 physical damage to one enemy. At 3 or more Gate Openings, this skill costs 1 taijutsu chakra and 1 random chakra. At 5 Gate Openings, this skill has no cooldown.",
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
                "skilldescription": "Lee removes his training weights, causing his physical skills to deal 10 less damage but ignore counters, reflects, and invulnerability for the rest of the battle. Lee also gains 1 taijutsu chakra. This skill cannot be used while active. At 5 Gate Openings, this skill is replaced by Final Lotus.",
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
                        "chakraType": "taijutsu",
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
                "skilldescription": "Lee executes one enemy. If successful, he gains 1 taijutsu chakra and becomes immortal for 1 turn.",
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
                "skilldescription": "Lee strikes an enemy at high speed, dealing 15 physical damage and becoming invulnerable to physical skills for 1 turn.",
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
                            "invulnerableToPhysicalSkills": true,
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
            "description": "Tenten retaliates with her weapons, dealing 5 physical damage to any enemy who uses a damaging skill on her.",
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
                "skilldescription": "Tenten deals 20 damage to one enemy and 10 damage to all others. All enemies will take 5 additional damage from 'Twin Rising Dragons Trap' and will have their Physical and Chakra damage lowered by 5 additional points from it.",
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
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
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
                        "duration": 2,
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "self",
                            "statusId": "tenten_full_release_active"
                        },
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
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
                "skilldescription": "Tenten springs her weapon trap, dealing 5 physical damage to all enemies and reducing their physical and chakra damage by 5 for 1 turn. All Twin Rising Dragons stacks are removed afterward.",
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
                "skilldescription": "Tenten releases her weapon scrolls, becoming invulnerable to non-strategic skills for 1 turn and enhancing her harmful skills until she next uses one. Twin Rising Dragons applies its non-damage effect twice, and Twin Rising Dragons Trap reduces enemy damage for 1 additional turn. This enhancement does not stack.",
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
        "facePicture": "https://i.imgur.com/ExAFrus.png",
        "characterdeescription": "A member of team Gai; Neji is the most talented member of the Hyuuga clan in both mind and body. Neji can use the most powerful techniques of his clan, shutting down an enemy's chakra or defending with an absolute defense.",
        "skills": [
            {
                "id": "neji-hyuuga-neji-gentle-fist",
                "name": "Neji Gentle Fist",
                "skillimage": "https://i.imgur.com/q8jlVNU.png",
                "skilldescription": "Hyuuga Neji deals 20 damage to one enemy for 2 turns. During this time, this enemy's non-affliction damage will be lowered by 10.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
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
                            "NonAfflictionDamageDebuff": 10,
                            "tooltipText": "This character takes 20 damage and deals 10 less non-affliction damage."
                        }
                    }
                ]
            },
            {
                "id": "neji-hyuuga-eight-trigrams-revolving-heaven",
                "name": "Eight Trigrams Revolving Heaven",
                "skillimage": "https://i.imgur.com/o0ufVHY.png",
                "skilldescription": "Hyuuga Neji deals 10 damage to all enemies and becomes invulnerable for 1 turn.",
                "energy": [
                    "Bloodline"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Ninjutsu",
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
                        "statusId": "invulnerable",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "neji-hyuuga-eight-trigrams-sixty-four-palms",
                "name": "Eight Trigrams Sixty-Four Palms",
                "skillimage": "https://i.imgur.com/HsyJQsX.png",
                "skilldescription": "Hyuuga Neji deals 35 damage to one enemy and removes 1 random chakra from them.",
                "energy": [
                    "Taijutsu",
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
                        "type": "damage",
                        "amount": 35,
                        "scope": "target"
                    },
                    {
                        "type": "remove_random_chakra",
                        "amount": 1,
                        "scope": "target"
                    },
                    {
                        "type": "remove_random_chakra",
                        "amount": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "neji_hyuuga_neji_gentle_fist"
                        }
                    }
                ]
            },
            {
                "id": "neji-hyuuga-byakugan-insight",
                "name": "Byakugan Insight",
                "skillimage": "https://i.imgur.com/2eXVucA.png",
                "skilldescription": "Hyuuga Neji becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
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
            "description": "Gaara has 5 unpierceable damage reduction. He gains 1 Sand Flow stack when damaged and 2 after a turn without taking damage.",
            "unpierceableDamageReductionFlat": 5,
            "onDamageStackMetadataKey": "sandFlowStacks",
            "onDamageStackAmount": 1,
            "onUndamagedTurnStackMetadataKey": "sandFlowStacks",
            "onUndamagedTurnStackAmount": 2,
            "sandFlowStacks": 0,
            "stackTooltipTextTemplate": "Gaara has 5 unpierceable damage reduction and {sandFlowStacks} Sand Flow stacks."
        },
        "skills": [
            {
                "id": "gaara-of-the-desert-sand-binding-coffin",
                "name": "Sand Binding Coffin",
                "skillimage": "https://i.imgur.com/3aST3cX.png",
                "skilldescription": "Gaara traps an enemy in sand, stunning them for 1 turn and gaining 2 Sand Flow stacks.",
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
                            "stackMax": 9999,
                            "tooltipTextTemplate": "Gaara has 5 unpierceable damage reduction and {sandFlowStacks} Sand Flow stacks."
                        }
                    }
                ]
            },
            {
                "id": "gaara-of-the-desert-desert-funeral",
                "name": "Desert Funeral",
                "skillimage": "https://i.imgur.com/9do9XxC.png",
                "skilldescription": "Gaara crushes an enemy with his sand, dealing 20 piercing physical damage, increased by 5 for each Sand Flow stack. All Sand Flow stacks are consumed. If the target falls to 10 health or less, they are executed.",
                "energy": [
                    "Bloodline",
                    "Bloodline"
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
                "skilldescription": "Gaara gains 25 destructible defense for 3 turns, plus 5 for each Sand Flow stack. Enemies who use a skill on Gaara take 15 physical damage. This effect ends when Gaara uses another skill.",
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
            "description": "Kankuro prepares his puppet before battle, gaining 15 destructible defense at the start of the battle. Whenever an enemy skill is countered, this defense is renewed.",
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
                "skilldescription": "Kankuro releases a cloud of poison, dealing 10 affliction damage to all enemies. Affected enemies ignore healing effects for 1 turn, or 2 turns while Puppet Preparation's destructible defense remains. This skill starts on cooldown for 1 turn.",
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
                        "type": "damage",
                        "amount": 10,
                        "scope": "all-enemy",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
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
                "skilldescription": "Kankuro becomes invulnerable for 1 turn.",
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
                "skilldescription": "Temari kicks up a cloud of dust, making herself and all allies invulnerable for 1 turn. If enemies can be targeted, their non-affliction damage is also reduced by 20 for 1 turn. If used on the turn after Cutting Whirlwind, this reduction lasts 2 turns instead.",
                "energy": [
                    "Ninjutsu",
                    "Ninjutsu"
                ],
                "target": "all-enemy",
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
                "skilldescription": "Temari becomes invulnerable for 1 turn.",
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
        "id": "dosu-kinuta",
        "characterId": "dosu-kinuta",
        "name": "Kinuta Dosu",
        "facePicture": "https://i.imgur.com/d5yZAyK.png",
        "characterdeescription": "Perhaps the strongest of the three sound genin, Kinuta Dosu uses his implanted Melody Arm to amplify sound waves and increase the power of his taijutsu.",
        "requiredMissionId": "chuunin-exam-the-forest-of-death",
        "passive": {
            "name": "Sound Trio",
            "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-051-a-shadow-in-darkness-danger-approaches-sasuke/cap_09-45_1865.jpg",
            "description": "Whenever an enemy uses a skill with an increased chakra cost, this character deals 5 additional physical damage for 1 turn.",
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
                "skilldescription": "Dosu deals 20 physical damage to an enemy. For 4 turns, Sound Manipulation may be used on them. This effect renews. Enhanced effect: the enemy is permanently marked by this ability.",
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
                        "duration": 4,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Sound Manipulation may be used on this character."
                        }
                    }
                ]
            },
            {
                "id": "dosu-kinuta-sound-manipulation",
                "name": "Sound Manipulation",
                "skillimage": "https://i.imgur.com/hz3JOSD.png",
                "skilldescription": "Dosu deals 10 affliction damage to all enemies affected by Vibrating Sound Drill. For 2 turns, their physical skills will cost 1 extra chakra. Enhanced effect: affects all skills and deals damage each turn. In both states this skill ignores invulnerability.",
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
                        "statusId": "dosu_kinuta_sound_manipulation",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "randomCostIncreaseForSkillClasses": {
                                "physical": 1
                            },
                            "tooltipText": "This character's physical skills cost 1 additional random chakra."
                        }
                    }
                ]
            },
            {
                "id": "dosu-kinuta-melody-arm-tuning",
                "name": "Melody Arm Tuning",
                "skillimage": "https://i.imgur.com/mcaE8De.png",
                "skilldescription": "The next use of Vibrating Sound Drill or Sound Manipulation will be enhanced. This skill ends when Dosu uses any of those skills and cannot be used while active.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 2,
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
                "skilldescription": "Dosu becomes invulnerable for 1 turn.",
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
                "skilldescription": "Dosu deals 20 physical damage to an enemy and permanently marks them. Sound Manipulation may be used on marked enemies.",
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
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Sound Manipulation may be used on this character."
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
                "skilldescription": "Dosu deals 10 affliction damage to all enemies affected by Vibrating Sound Drill each turn for 2 turns. For 2 turns, all of their skills will cost 1 extra chakra. This skill ignores invulnerability.",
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
                        "statusId": "dosu_kinuta_sound_manipulation_enhanced",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "randomCostIncrease": 1,
                            "tooltipText": "All of this character's skills cost 1 additional random chakra."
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
            "description": "Whenever an enemy uses a skill with an increased chakra cost, this character deals 5 additional physical damage for 1 turn.",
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
                "skilldescription": "Kin will counter the next skill used on her.",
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
                        "statusId": "tsuchi_kin_illusion_bell_needles",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterCancelsSkill": true,
                            "tooltipText": "The next enemy skill used on Kin will be countered."
                        }
                    }
                ]
            },
            {
                "id": "tsuchi-kin-needle-and-bell-trap",
                "name": "Needle and Bell Trap",
                "skillimage": "https://i.imgur.com/giDdgX6.png",
                "skilldescription": "Kin deals 10 piercing physical damage to an enemy. Enemies affected by Unnerving Bells take 5 extra damage and have their strategic skills stunned for 1 turn.",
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
                        "amount": 10,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "tsuchi_kin_unnerving_bells",
                            "conditionalAmount": 15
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
                "skilldescription": "An enemy will take 10 affliction damage each turn, permanently. During this time, their skills cost 1 extra genjutsu chakra to use. This skill ends if the target uses a skill and cannot be used on an enemy already affected by it.",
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
                            "onOwnerUseSkillTrigger": true,
                            "tooltipText": "This character takes 10 affliction damage each turn and their skills cost 1 additional genjutsu chakra. This effect ends when they use a skill."
                        }
                    }
                ]
            },
            {
                "id": "tsuchi-kin-sharp-analysis",
                "name": "Sharp Analysis",
                "skillimage": "https://i.imgur.com/JOJymkR.png",
                "skilldescription": "Kin becomes invulnerable for 1 turn.",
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
            "description": "Whenever an enemy uses a skill with an increased chakra cost, this character deals 5 additional physical damage for 1 turn.",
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
                "skilldescription": "Zaku blasts an enemy with compressed air, dealing 20 physical damage. Extreme Air Cutter can be used for 1 turn.",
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
                "skilldescription": "Zaku uses compressed air to protect his team, countering the first physical skill used on his team for 1 turn. If a skill is countered, Zaku gains 1 bloodline chakra. This skill is invisible and ends if Zaku dies.",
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
                "skilldescription": "Zaku unleashes a powerful blast of compressed air, dealing 45 physical damage to all enemies. Requires Air Cutter.",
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
                "skilldescription": "Zaku becomes invulnerable for 1 turn.",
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
            }
        },
        "skills": [
            {
                "id": "young-kakashi-white-fang-slash",
                "name": "White Fang Slash",
                "skillimage": "https://i.imgur.com/qm9sNZL.png",
                "skilldescription": "Young Kakashi strikes an enemy with his father's blade, dealing 20 piercing physical damage. This turn, the target's chakra removal and stealing effects remove or steal 1 less chakra. Amateur Raikiri deals 5 additional damage for 1 turn.",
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
                "skilldescription": "Young Kakashi strikes an enemy with lightning chakra, dealing 20 piercing chakra damage. This turn, the target's stun effects last 1 less turn. White Fang Slash deals 5 additional damage for 1 turn.",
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
                "skilldescription": "Young Kakashi activates his implanted Sharingan, causing White Fang Slash and Amateur Raikiri to share their non-damage effects for 2 turns. If an enemy affected by these effects uses a chakra removal, chakra stealing, or stun effect, this effect lasts 1 additional turn. This skill cannot be used while active.",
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
            "description": "When Obito falls to 50 health or less, he awakens his Sharingan, permanently gaining 10 damage reduction. His damaging skills ignore destructible defense, damage reduction, and invulnerability, and cannot be countered or reflected.",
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
                "skilldescription": "Obito deals 15 physical damage to an enemy. That enemy permanently takes 5 additional damage from Piercing Stab until Obito dies.",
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
                            "bonusDamageFromSourceCharacterId": "uchiha-obito",
                            "bonusDamageAppliesToSkillIds": [
                                "uchiha-obito-piercing-stab"
                            ],
                            "tooltipText": "Piercing Stab deals 5 additional damage to this character until Obito dies."
                        }
                    }
                ]
            },
            {
                "id": "uchiha-obito-goukakyuu-no-jutsu",
                "name": "Obito Goukakyuu no Jutsu",
                "skillimage": "https://i.imgur.com/Z9H5tUb.png",
                "skilldescription": "Obito deals 30 chakra damage, evenly distributed among all enemies.",
                "energy": [
                    "Ninjutsu"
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
                    }
                ]
            },
            {
                "id": "uchiha-obito-parting-gift",
                "name": "Parting Gift",
                "skillimage": "https://i.imgur.com/T6295by.png",
                "skilldescription": "Obito entrusts an ally with a parting gift, taking 10 affliction* damage. The ally deals 5 additional non-affliction damage for the rest of the battle. This effect cannot be removed, and this skill can only be used once.",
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
            "description": "Rin tends to injured allies. Her skills heal an additional 5 health if the target has 50 health or less.",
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
                "skilldescription": "Rin places an invisible trap on an enemy. At the end of their turn, the trap deals 15 piercing physical damage. If that enemy uses a physical skill this turn, they also take 5 piercing damage each turn for 3 turns. Rin has 10 damage reduction during this skill.",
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
                            "tooltipText": "This character takes 15 piercing physical damage at the end of their turn. If they use a physical skill this turn, they also take 5 piercing damage each turn for 3 turns."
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
                                    "statusId": "nohara_rin_pit_trap_wound",
                                    "duration": 3,
                                    "metadata": {
                                        "harmful": true,
                                        "turnEndDamage": 5,
                                        "ignoreTargetDamageReduction": true,
                                        "tooltipText": "This character takes 5 piercing damage each turn."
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
                "skilldescription": "Rin treats an ally's injuries, healing them for 20 health and removing enemy afflictions from them.",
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
                "skilldescription": "Rin treats an ally with her medical kit, healing them for 10 health each turn for 3 turns. Whenever the ally uses a physical or chakra skill during this time, they heal an additional 10 health.",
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
        "id": "hyuuga-hanabi",
        "characterId": "hyuuga-hanabi",
        "name": "Hyuuga Hanabi",
        "facePicture": "https://i.imgur.com/UgOE7eF.png",
        "characterdeescription": "The younger sister of Hinata, Hanabi is a Hyuuga clan member who trains endlessly to prove herself. Hanabi's skills surpass her elder sister's, and while lacking in strength, Hanabi makes up for it with her tenacity and speed.",
        "skills": [
            {
                "id": "hyuuga-hanabi-gentle-fist",
                "name": "Hanabi Gentle Fist",
                "skillimage": "https://i.imgur.com/nPYcr3w.png",
                "skilldescription": "Hyuuga Hanabi deals 15 damage to one enemy for 2 turns. The following 2 turns, this enemy loses 1 random chakra each turn.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "hyuuga_hanabi_gentle_fist_dot",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 15 damage from Gentle Fist. Afterward, this character loses 1 random chakra each turn for 2 turns.",
                            "onExpireEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "hyuuga_hanabi_gentle_fist_drain",
                                    "duration": 2,
                                    "metadata": {
                                        "harmful": true,
                                        "turnEndRemoveRandomChakra": 1,
                                        "tooltipText": "This character loses 1 random chakra each turn from Gentle Fist."
                                    }
                                }
                            ]
                        }
                    }
                ]
            },
            {
                "id": "hyuuga-hanabi-eight-trigrams-revolving-heaven",
                "name": "Hanabi Eight Trigrams Revolving Heaven",
                "skillimage": "https://i.imgur.com/peE9cHB.png",
                "skilldescription": "Hyuuga Hanabi deals 15 damage to one enemy for 2 turns. The following 2 turns, this enemy deals 5 less damage.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Ninjutsu",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "hyuuga_hanabi_revolving_heaven_dot",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 15 damage from Eight Trigrams Revolving Heaven. Afterward, this character deals 5 less damage for 2 turns.",
                            "onExpireEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "hyuuga_hanabi_revolving_heaven_debuff",
                                    "duration": 2,
                                    "metadata": {
                                        "harmful": true,
                                        "damageDebuffFlat": 5,
                                        "tooltipText": "This character deals 5 less damage from Eight Trigrams Revolving Heaven."
                                    }
                                }
                            ]
                        }
                    }
                ]
            },
            {
                "id": "hyuuga-hanabi-unyielding-tenacity",
                "name": "Unyielding Tenacity",
                "skillimage": "https://i.imgur.com/8EqBz4y.png",
                "skilldescription": "For 2 turns, Hyuuga Hanabi will be unable to be killed and will ignore all enemy stun effects. During this time, 'Hanabi Gentle Fist' and 'Hanabi Eight Trigrams Revolving Heaven' will cost 1 random energy instead and Hyuuga Hanabi will deal 5 additional damage.",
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
                        "statusId": "hyuuga_hanabi_unyielding_tenacity",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "minimumHp": 1,
                            "cannotBeStunned": true,
                            "stunImmune": true,
                            "damageBonusFlat": 5,
                            "skillCostOverridesBySkillId": {
                                "hyuuga-hanabi-gentle-fist": {
                                    "energy": [
                                        "Random"
                                    ]
                                },
                                "hyuuga-hanabi-eight-trigrams-revolving-heaven": {
                                    "energy": [
                                        "Random"
                                    ]
                                }
                            },
                            "tooltipText": "Hyuuga Hanabi cannot be killed, ignores enemy stun effects, deals 5 additional damage, and Hanabi Gentle Fist and Hanabi Eight Trigrams Revolving Heaven cost 1 random chakra instead."
                        }
                    }
                ]
            },
            {
                "id": "hyuuga-hanabi-byakugan",
                "name": "Hanabi Byakugan",
                "skillimage": "https://i.imgur.com/BEe5lIp.png",
                "skilldescription": "Hyuuga Hanabi becomes invulnerable for 1 turn.",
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
                        "statusId": "hyuuga_hanabi_byakugan_invuln",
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
        "id": "teuchi",
        "characterId": "teuchi",
        "name": "Teuchi",
        "facePicture": "https://i.imgur.com/za8CSxN.png",
        "characterdeescription": "Teuchi is a citizen of the Hidden Leaf Village and the owner of Ramen Ichiraku. As a teenager, Teuchi devoted his life to making ramen, what undoubtedly makes him the most important character from the Naruto franchise. ORIGINAL DESIGN: Alexandre",
        "requiredMissionId": null,
        "skills": [
            {
                "id": "teuchi-stick-throw",
                "name": "Stick Throw",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Teuchi deals 20 damage to one enemy.",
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
                    }
                ]
            },
            {
                "id": "teuchi-ramen",
                "name": "Ramen",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Teuchi heals his allies for 15 health and gains 20 points of destructible defense for 1 turn.",
                "energy": [
                    "Random",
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
                        "type": "heal",
                        "amount": 15,
                        "scope": "all-allies"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "teuchi_ramen_defense",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 20,
                            "tooltipText": "Teuchi has 20 points of destructible defense."
                        }
                    }
                ]
            },
            {
                "id": "teuchi-ramen-ichiraku-open",
                "name": "Ramen Ichiraku: Open",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Teuchi targets all his allies. For the rest of the game, everytime an ally uses a new skill, 'Ramen' will heal 5 additional health permanently. This skill stacks and ends if Teuchi dies.",
                "energy": [],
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
                        "statusId": "teuchi_ramen_open",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "ongoingClass": "action",
                            "tooltipText": "Everytime an ally uses a new skill, Ramen will heal 5 additional health permanently."
                        }
                    }
                ]
            },
            {
                "id": "teuchi-ramen-ichiraku-closed",
                "name": "Ramen Ichiraku: Closed",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Teuchi becomes invulnerable for 1 turn, heals himself for 35 health, and ends Ramen Ichiraku: Open on his team.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    },
                    {
                        "type": "heal",
                        "amount": 35,
                        "scope": "self"
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "statusId": "teuchi_ramen_open"
                    }
                ]
            }
        ]
    },
    {
        "id": "young-minato",
        "characterId": "young-minato",
        "name": "Young Minato",
        "facePicture": "https://i.imgur.com/REfg6Ri.png",
        "characterdeescription": "Minato is a prodigy kid from the Hidden Leaf Village who is capable of fighting other shinobi in higher ranks by having faster and stronger taijutsu skills. He entered the Hidden Leaf's Academy with the dream of earning the villagers' respect and recognition by becoming Hokage. ORIGINAL DESIGN: Liann",
        "requiredMissionId": null,
        "skills": [
            {
                "id": "young-minato-speedy-flanker",
                "name": "Speedy Flanker",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Minato deals 25 damage to one enemy. If Young Minato's health is at 40 or below, this skill will also stun the enemy for 1 turn. This skill cannot be countered.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "cannotBeCountered": true,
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
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_minato_speedy_flanker_stun",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "sourceCurrentHpAtMost": 40
                        },
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character is stunned for 1 turn by Speedy Flanker if Young Minato is at 40 HP or below."
                        }
                    }
                ]
            },
            {
                "id": "young-minato-night-saviour",
                "name": "Night Saviour",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Minato removes all harmful skills from one ally and makes them invulnerable for 1 turn. If 'Highground Watcher' was used the previous turn, this invulnerability will last 2 turns instead.",
                "energy": [
                    "Random"
                ],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "cleanse_statuses",
                        "scope": "target",
                        "metadata": {
                            "cleanseHarmfulOnly": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "young-minato-night-crawler",
                "name": "Night Crawler",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "One random enemy will have 'Speedy Flanker' applied on them. One random ally will have 'Night Saviour' applied on them. These skills' conditional effects won't trigger this way. This skill cannot be countered or reflected.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "self",
                "cannotBeCountered": true,
                "cannotBeReflected": true,
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 25,
                        "scope": "random-enemy"
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "random-ally",
                        "metadata": {
                            "cleanseHarmfulOnly": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "invulnerable",
                        "duration": 1,
                        "scope": "random-ally",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "young-minato-highground-watcher",
                "name": "Highground Watcher",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Minato becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_minato_highground_watcher_primed",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "hideTooltip": true,
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "young-kushina",
        "characterId": "young-kushina",
        "name": "Young Kushina",
        "facePicture": "https://i.imgur.com/DyZ6C5C.png",
        "characterdeescription": "Kushina is a kunoichi from the Hidden Leaf Village originated from the Hidden Eddy Village's Uzumaki Clan. Due to her special origins, Kushina has a red colored hair that constantly puts her into trouble. ORIGINAL DESIGN: TheDarkLegend",
        "requiredMissionId": null,
        "skills": [
            {
                "id": "young-kushina-red-hot-habanero-rage",
                "name": "Red-Hot Habanero Rage",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Kushina gains 1 random energy. For 4 turns, Young Kushina gains 20 points of destructible defense and ignores enemy stun effects.",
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
                        "type": "gain_chakra",
                        "amount": 1,
                        "scope": "self"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kushina_habanero_rage",
                        "duration": 4,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 20,
                            "stunImmune": true,
                            "cannotBeStunned": true,
                            "tooltipText": "Young Kushina has 20 points of destructible defense and ignores enemy stun effects for 4 turns."
                        }
                    }
                ]
            },
            {
                "id": "young-kushina-fierce-punch",
                "name": "Fierce Punch",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Kushina destroys all of one enemy's destructible defense and then deals 20 damage to them. The following turn, 'Dropping Kick' will deal 20 additional damage and will first destroy its target's destructible defense.",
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
                            "clearDestructibleDefenseFirst": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kushina_fierce_punch_buff",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "hideTooltip": true,
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            },
            {
                "id": "young-kushina-dropping-kick",
                "name": "Dropping Kick",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Kushina deals 10 damage to one enemy and stuns their non-strategic skills for 1 turn. The following turn, 'Fierce Punch' will deal 10 additional damage and will stun its target's non-strategic skills for 1 turn.",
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
                        "amount": 10,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kushina_dropping_kick_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseNonStrategicSkills": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "ninjutsu",
                                "mental",
                                "affliction"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's non-strategic skills are stunned for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_kushina_dropping_kick_buff",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "hideTooltip": true,
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            },
            {
                "id": "young-kushina-skilled-landing",
                "name": "Skilled Landing",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Kushina becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "young-itachi",
        "characterId": "young-itachi",
        "name": "Young Itachi",
        "facePicture": "https://i.imgur.com/N9A11eT.png",
        "characterdeescription": "The first child born to Uchiha Mikoto and Fugaku, Itachi's childhood was marked with violence. The death and destruction he experienced at such a young age traumatised Itachi and made him a pacifist, leading to him training non-stop to achieve his dream of becoming a ninja among ninja in order to erase fighting from the world. ORIGINAL DESIGN: Liann",
        "requiredMissionId": null,
        "skills": [
            {
                "id": "young-itachi-summoning-crow",
                "name": "Summoning: Crow",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Itachi becomes unable to be killed for 1 turn and grants 1 crow stack to all enemies. For the rest of the game, everytime they use a new harmful skill, they will gain 1 crow stack. This skill can be used while active to make Young Itachi unable to be killed for 1 turn. This skill cannot be removed.",
                "energy": [],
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
                        "statusId": "young_itachi_crow_unreachable",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "minimumHp": 1,
                            "tooltipText": "Young Itachi cannot be killed."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_itachi_crow_stack",
                        "duration": 99,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "permanent": true,
                            "addCrowStackOnHarmfulSkillUse": true,
                            "tooltipText": "This character has Crow Stacks."
                        }
                    }
                ]
            },
            {
                "id": "young-itachi-demonic-illusion-mirage-crow",
                "name": "Demonic Illusion: Mirage Crow",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "For 1 turn, Young Itachi reduces all enemies' non-affliction damage by 0, increased by 5 for each crow stack they have.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "young_itachi_mirage_crow_debuff",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "damageDebuffFlatPerCrowStack": 5,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's non-affliction damage is reduced by 5 for each Crow Stack."
                        }
                    }
                ]
            },
            {
                "id": "young-itachi-illusion-walking-unseen-step",
                "name": "Illusion Walking: Unseen Step",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Itachi deals 0 piercing damage to one enemy, increased by 10 for each crow stack they have.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Mental",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 0,
                        "scope": "target",
                        "metadata": {
                            "amountPerCrowStackOnTarget": 10,
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    }
                ]
            },
            {
                "id": "young-itachi-expert-retreat",
                "name": "Expert Retreat",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Itachi becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "young-yahiko",
        "characterId": "young-yahiko",
        "name": "Young Yahiko",
        "facePicture": "https://i.imgur.com/9jHP6Qq.png",
        "characterdeescription": "The Rain Orphans were three children who lost their parents due to the Hidden Rain Village's involvement in the Second Shinobi World War. Yahiko is a stoic boy who leads his team in the fight for the survival during the war. ORIGINAL DESIGN: Liann",
        "requiredMissionId": null,
        "skills": [
            {
                "id": "young-yahiko-water-release-wild-water-wave",
                "name": "Water Release: Wild Water Wave",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Yahiko deals 5 damage to one enemy for 3 turns. During this time, if 'Lateral Kick' or 'Descending Fist' are used on this enemy, they will deal 5 additional damage and will also make this enemy deal 5 less non-affliction damage for 3 turns. This effect stacks.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "young_yahiko_wild_water_wave",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 5,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "tooltipText": "This character takes 5 damage each turn from Wild Water Wave for 3 turns."
                        }
                    }
                ]
            },
            {
                "id": "young-yahiko-lateral-kick",
                "name": "Lateral Kick",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Yahiko deals 20 damage to one enemy. For 1 turn, if this enemy uses a new physical or strategic skill, they will take 15 damage.",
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
                        "statusId": "young_yahiko_lateral_kick_trap",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "triggerOnEnemyPhysicalOrStrategicSkill": true,
                            "counterDamage": 15,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "If this character uses a new physical or strategic skill, they will take 15 damage."
                        }
                    }
                ]
            },
            {
                "id": "young-yahiko-descending-fist",
                "name": "Descending Fist",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Yahiko deals 25 damage to one enemy and becomes invulnerable to physical skills for 1 turn.",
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
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_yahiko_physical_immunity",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ignoreEnemyPhysicalDamage": true,
                            "tooltipText": "Young Yahiko is invulnerable to physical skills for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "young-yahiko-in-the-shadows",
                "name": "In the Shadows",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Yahiko becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "young-yahiko-the-rain-orphans",
                "name": "The Rain Orphans",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Everytime a character uses 'Lateral Kick', 'Winding Paper Shuriken' or 'Rinnegan Domination' while having 15 or less health, the other 2 mentioned skills will also be applied on the enemy target.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Passive"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "the_rain_orphans_passive",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "rainOrphansPassive": true,
                            "tooltipText": "Everytime a character uses Lateral Kick, Winding Paper Shuriken, or Rinnegan Domination while having 15 or less health, the other 2 mentioned skills will also be applied on the enemy target."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "young-konan",
        "characterId": "young-konan",
        "name": "Young Konan",
        "facePicture": "https://i.imgur.com/tsmObzW.png",
        "characterdeescription": "The Rain Orphans were three children who lost their parents due to the Hidden Rain Village's involvement in the Second Shinobi World War. Konan is a sweet girl who is always caring about her teammates more than about herself. ORIGINAL DESIGN: Liann",
        "requiredMissionId": null,
        "skills": [
            {
                "id": "young-konan-paper-shuriken-preparation",
                "name": "Paper Shuriken Preparation",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Until 'Winding Paper Shuriken' is used, Young Konan will deal 10 piercing damage instantly to any enemy who uses a new skill on her and during this time, everytime an enemy does so, 'Winding Paper Shuriken' will deal 10 additional damage the next time it's used. This effect stacks. This skill does not stack and will re-apply itself.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "young_konan_paper_shuriken_preparation",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "counterOnEnemySkillTargetingSelf": true,
                            "counterDamagePiercing": 10,
                            "incrementShurikenDamagePerHit": 10,
                            "tooltipText": "Until Winding Paper Shuriken is used, deals 10 piercing damage instantly to any enemy using a skill on Konan."
                        }
                    }
                ]
            },
            {
                "id": "young-konan-winding-paper-shuriken",
                "name": "Winding Paper Shuriken",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Konan deals 20 piercing damage to one enemy and makes them ignore healing effects for 1 turn.",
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
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "young_konan_ignore_healing",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "healReceivedMultiplier": 0,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character ignores healing effects for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "young-konan-origami-rose",
                "name": "Origami Rose",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Konan grants one ally 35 points of permanent destructible defense that stacks. If this skill is already active on them, they will also be unable to be killed for 2 turns.",
                "energy": [
                    "Bloodline"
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
                        "statusId": "young_konan_origami_rose",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "destructibleDefensePoints": 35,
                            "mergeNumericAddKeys": [
                                "destructibleDefensePoints"
                            ],
                            "tooltipText": "This character has 35 points of permanent destructible defense."
                        }
                    }
                ]
            },
            {
                "id": "young-konan-in-the-shadows",
                "name": "In the Shadows",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Konan becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "young-konan-the-rain-orphans",
                "name": "The Rain Orphans",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Everytime a character uses 'Lateral Kick', 'Winding Paper Shuriken' or 'Rinnegan Domination' while having 15 or less health, the other 2 mentioned skills will also be applied on the enemy target.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Passive"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "the_rain_orphans_passive",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "rainOrphansPassive": true,
                            "tooltipText": "Everytime a character uses Lateral Kick, Winding Paper Shuriken, or Rinnegan Domination while having 15 or less health, the other 2 mentioned skills will also be applied on the enemy target."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "young-nagato",
        "characterId": "young-nagato",
        "name": "Young Nagato",
        "facePicture": "https://i.imgur.com/C1aW0e7.png",
        "characterdeescription": "The Rain Orphans were three children who lost their parents due to the Hidden Rain Village's involvement in the Second Shinobi World War. Nagato is a quiet boy who is not only afraid of the world, but also afraid of himself. ORIGINAL DESIGN: Liann",
        "requiredMissionId": null,
        "skills": [
            {
                "id": "young-nagato-wind-release-gale-palm",
                "name": "Wind Release: Gale Palm",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "This skill can be used on an enemy or on an ally. If used on an enemy, they will take 20 damage and then the invulnerability effects of their new skills will last 1 less turn for 2 turns. If used on an ally, that character will deal 10 additional damage with physical and energy skills for 2 turns.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Ninjutsu",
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
                        "statusId": "young_nagato_gale_palm_debuff",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "invulnerabilityDurationReduction": 1,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "The invulnerability effects of this character's new skills will last 1 less turn for 2 turns."
                        }
                    }
                ]
            },
            {
                "id": "young-nagato-rinnegan-domination",
                "name": "Rinnegan Domination",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Nagato deals 20 piercing damage to one enemy. This skill ignores invulnerability and cannot be countered or reflected.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "cannotBeCountered": true,
                "cannotBeReflected": true,
                "ignoreInvulnerability": true,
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
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    }
                ]
            },
            {
                "id": "young-nagato-minor-almighty-push",
                "name": "Minor Almighty Push",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Nagato grants his team 10 points of unpierceable damage reduction for 1 turn. This effect is applied again for every 20 health Young Nagato has lost.",
                "energy": [
                    "Genjutsu"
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
                        "statusId": "young_nagato_minor_almighty_push",
                        "duration": 1,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "unpierceableDamageReductionFlat": 10,
                            "amountFromSourceMissingHpStep": 10,
                            "amountFromSourceMissingHpDivisor": 20,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character has 10 points of unpierceable damage reduction for 1 turn (increased by 10 for every 20 health Nagato has lost)."
                        }
                    }
                ]
            },
            {
                "id": "young-nagato-in-the-shadows",
                "name": "In the Shadows",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Young Nagato becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "young-nagato-the-rain-orphans",
                "name": "The Rain Orphans",
                "skillimage": "deadcharacter-remaster.png?v=2",
                "skilldescription": "Everytime a character uses 'Lateral Kick', 'Winding Paper Shuriken' or 'Rinnegan Domination' while having 15 or less health, the other 2 mentioned skills will also be applied on the enemy target.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Passive"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "the_rain_orphans_passive",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "rainOrphansPassive": true,
                            "tooltipText": "Everytime a character uses Lateral Kick, Winding Paper Shuriken, or Rinnegan Domination while having 15 or less health, the other 2 mentioned skills will also be applied on the enemy target."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "umino-iruka",
        "characterId": "umino-iruka",
        "name": "Umino Iruka",
        "facePicture": "https://i.imgur.com/rgSncXo.png",
        "characterdeescription": "A chunin of the Hidden Leaf Village and an instructor at the Ninja Academy, Iruka dedicates himself to guiding the next generation of shinobi. Despite losing his parents to the Nine-Tailed Fox, he becomes one of the first people to recognize Naruto Uzumaki's potential, risking his own life to protect the young ninja.",
        "requiredMissionId": "duty-of-a-sensei",
        "passive": {
            "name": "Genin Promotion",
            "icon": "https://i.imgur.com/fo7qWJv.png",
            "description": "When Iruka damages an enemy with one of his skills, the next damaging hit from another ally against that enemy deals 5 additional damage. This mark lasts 2 turns and does not stack.",
            "allyFollowupDamageMark": {
                "statusId": "iruka_genin_promotion_mark",
                "duration": 2,
                "amount": 5,
                "skillIds": [
                    "umino-iruka-shuriken-throw",
                    "umino-iruka-academy-instruction",
                    "umino-iruka-sealed-bomb-square-release"
                ]
            }
        },
        "skills": [
            {
                "id": "umino-iruka-shuriken-throw",
                "name": "Shuriken Throw",
                "skillimage": "https://i.imgur.com/LmS1XVp.png",
                "skilldescription": "Iruka deals 20 physical damage to one enemy. If they are affected by his Sealed Bomb Square Release, the trap detonates immediately.",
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
                        "amount": 25,
                        "scope": "target",
                        "metadata": {
                            "skillClasses": [
                                "Chakra"
                            ]
                        },
                        "condition": {
                            "scope": "target",
                            "statusId": "iruka_sealed_bomb_trap",
                            "statusFromActor": true
                        }
                    },
                    {
                        "type": "remove_status",
                        "statusId": "iruka_sealed_bomb_trap",
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "statusId": "iruka_sealed_bomb_trap",
                            "statusFromActor": true
                        }
                    }
                ]
            },
            {
                "id": "umino-iruka-academy-instruction",
                "name": "Academy Instruction",
                "skillimage": "https://i.imgur.com/NJMON6n.png",
                "skilldescription": "Iruka grants himself or one ally 15 destructible defense for 2 turns. For 1 turn, the first enemy to use a new harmful skill on that ally takes 10 physical damage.",
                "energy": [
                    "Random"
                ],
                "target": "self-or-single-ally",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant",
                    "Physical*"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "iruka_academy_instruction_defense",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 15,
                            "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense from Academy Instruction."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "iruka_academy_instruction_trap",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterCancelsSkill": false,
                            "counterDamageAttributedToStatusSource": true,
                            "counterDamageRespectsInvulnerability": true,
                            "counterDamage": 10,
                            "counterDamageSkillClasses": [
                                "Physical"
                            ],
                            "tooltipText": "The first enemy to use a new harmful skill on this character takes 10 physical damage."
                        }
                    }
                ]
            },
            {
                "id": "umino-iruka-sealed-bomb-square-release",
                "name": "Sealed Bomb Square Release",
                "skillimage": "https://i.imgur.com/TeDfWJB.png",
                "skilldescription": "Iruka places an invisible trap on one enemy for 2 turns. The first time they use a new harmful skill, it detonates for 25 damage and ends. Shuriken Throw can detonate it early.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "iruka_sealed_bomb_trap",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "hideTooltipFromUnitOwner": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "triggerOnlyOnOwnerSkillUse": true,
                            "counterDamageAttributedToStatusSource": true,
                            "counterDamageRespectsInvulnerability": true,
                            "counterCancelsSkill": false,
                            "counterDamage": 25,
                            "counterDamageSkillClasses": [
                                "Chakra"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "If this character uses a new harmful skill, Sealed Bomb Square Release deals 25 damage. Shuriken Throw can detonate the trap early."
                        }
                    }
                ]
            },
            {
                "id": "umino-iruka-ally-shield",
                "name": "Ally Shield",
                "skillimage": "https://i.imgur.com/sdo9YZ8.png",
                "skilldescription": "Iruka makes himself or one ally invulnerable for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "self-or-single-ally",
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
                "skilldescription": "Mizuki ambushes an enemy with his kunai, dealing 20 physical damage. For 1 turn, their next helpful skill is countered.",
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
                            "tooltipText": "The next helpful skill this character uses is countered."
                        }
                    }
                ]
            },
            {
                "id": "mizuki-execution-shuriken",
                "name": "Execution Shuriken",
                "skillimage": "https://i.imgur.com/O3Y4Q29.png",
                "skilldescription": "Mizuki hurls a shuriken at an enemy, dealing 30 physical damage. If the target falls to 10 health or less, they are executed. This skill has 2 uses and gains 1 use each time it kills an enemy.",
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
                "skilldescription": "Mizuki conceals himself in the shadows, invisibly countering the first physical skill used against him for 1 turn. If a skill is countered, the enemy who used it is affected by Kunai Ambush.",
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
                                    "duration": 1,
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
        "id": "demon-brothers",
        "characterId": "demon-brothers",
        "name": "Demon Brothers",
        "facePicture": "https://i.imgur.com/ekQ5QZR.png",
        "characterdeescription": "Gōzu and Meizu are two ruthless missing-nin from the Hidden Mist who specialize in coordinated assassination. Concealing themselves in water, they use a deadly shuriken chain and poisoned claws to overwhelm unsuspecting enemies.",
        "requiredMissionId": "mist-ascendant",
        "passive": {
            "name": "Lust for Murder",
            "icon": "https://i.imgur.com/KBp3qQG.png",
            "description": "The Demon Brothers prey on weakened enemies, dealing 5 additional damage with their physical skills to enemies with 50 health or less."
        },
        "skills": [
            {
                "id": "demon-brothers-chain-wrap",
                "name": "Chain Wrap",
                "skillimage": "https://i.imgur.com/qm5cAjZ.png",
                "skilldescription": "The Demon Brothers bind an enemy with their chain, dealing 15 physical damage and stunning their physical skills for 1 turn. For 2 turns, this skill is replaced by Chain Shred, which can only target that enemy.",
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
                "skilldescription": "The Demon Brothers strike an enemy with their poisoned gauntlets, dealing 15 physical damage and 5 affliction damage* each turn for 2 turns.",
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
                "skilldescription": "The Demon Brothers conceal themselves within a puddle of water, gaining 15 destructible defense for 2 turns and 1 taijutsu chakra.",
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
                "skilldescription": "The Demon Brothers become invulnerable for 1 turn.",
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
                "skilldescription": "The Demon Brothers pull their shuriken chain apart, tearing through the enemy affected by Chain Wrap and dealing 45 piercing damage. Chain Wrap ends after this skill is used.",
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
        "id": "haku",
        "characterId": "haku",
        "name": "Haku",
        "facePicture": "https://i.imgur.com/1iuyTS5.png",
        "requiredMissionId": "hidden-hunter",
        "characterdeescription": "A young shinobi gifted with the rare Ice Release kekkei genkai, Haku serves Zabuza Momochi with unwavering loyalty. Beneath a gentle demeanor lies a remarkably swift fighter whose precise senbon strikes and Demonic Mirroring Ice Crystals make escape nearly impossible.",
        "passive": {
            "name": "Sacrifice",
            "icon": "https://i.imgur.com/aBCcujF.png",
            "description": "Haku shields an ally from the first lethal attack against them, taking the damage in their place.",
            "sacrificeFirstLethalAllyAttack": true
        },
        "skills": [
            {
                "id": "haku-flying-needles-of-death",
                "name": "Flying Needles of Death",
                "skillimage": "https://i.imgur.com/1wG05K5.png",
                "skilldescription": "Haku throws a volley of senbon, dealing 30 physical damage to an enemy. During Demonic Mirroring Ice Crystals, this skill targets all enemies.",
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
                "skilldescription": "Haku strikes an enemy's pressure points, stunning their physical and chakra skills for 1 turn. During Demonic Mirroring Ice Crystals, this skill targets all enemies.",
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
                "skilldescription": "Haku surrounds himself with mirrors of ice, becoming invulnerable for 3 turns. During this time, Flying Needles of Death and Acupuncture target all enemies.",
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
                "skilldescription": "Haku throws senbon from his ice mirrors, dealing 30 physical damage to all enemies.",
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
                "skilldescription": "Haku strikes his enemies' pressure points, stunning all enemies' physical and chakra skills for 1 turn.",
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
        "id": "momochi-zabuza",
        "characterId": "momochi-zabuza",
        "name": "Zabuza Momochi",
        "facePicture": "https://i.imgur.com/8OoPNPv.png",
        "requiredMissionId": "devotion",
        "characterdeescription": "One of the Seven Ninja Swordsmen of the Mist, Zabuza Momochi is a ruthless missing-nin whose mastery of silent assassination earned him the title Demon of the Hidden Mist. Armed with the massive Kubikiribōchō, he terrorizes his opponents through concealment, overwhelming force, and deadly Water Release techniques.",
        "passive": {
            "name": "Silent Killing",
            "icon": "https://i.imgur.com/9eJkbJa.png",
            "description": "Zabuza relies on his silent killing techniques. His skills ignore invulnerability and deal 5 additional damage to invulnerable enemies."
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
                "skilldescription": "Zabuza deals 30 physical damage to one enemy. For the 2 turns after Hidden Mist Technique, this skill deals 10 additional damage.",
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
                        "amount": 30,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "momochi-zabuza-water-prison-technique",
                "name": "Water Prison Technique",
                "skillimage": "https://i.imgur.com/dT988nl.png",
                "skilldescription": "Zabuza traps an enemy in a sphere of water, stunning their physical and chakra skills for 2 turns. During this time, the target is invulnerable to both allied and enemy skills.",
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
                "skilldescription": "For 2 turns, all enemies' Physical and Chakra skills cost 1 additional random chakra and Zabuza gains 5 damage reduction. For the following 2 turns, Kubikiribōchō deals 10 additional damage.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "self",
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
                            "tooltipText": "Physical and Chakra skills cost 1 additional random chakra from Hidden Mist Technique."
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
                            "onExpireApplyStatusToSelf": {
                                "statusId": "zabuza_hidden_mist_attack",
                                "duration": 2,
                                "metadata": {
                                    "helpful": true,
                                    "skillDamageBonuses": {
                                        "momochi-zabuza-kubikiribocho": 10
                                    },
                                    "tooltipText": "Kubikiribōchō deals 10 additional damage."
                                }
                            },
                            "tooltipText": "Zabuza has 5 damage reduction for 2 turns. For the following 2 turns, Kubikiribōchō deals 10 additional damage."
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
        "id": "oboro",
        "characterId": "oboro",
        "name": "Oboro",
        "facePicture": "https://i.imgur.com/5Sw5ij0.png",
        "characterdeescription": "A cunning genin of the Hidden Rain Village, Oboro specializes in using illusory clones and underground ambushes to deceive his opponents. Relying on misdirection and surprise attacks, he strikes when his enemies least expect it.",
        "requiredMissionId": "double-lucky",
        "passive": {
            "name": "False Opening",
            "icon": "https://i.imgur.com/2Ne6VxL.png",
            "description": "Oboro uses deception to evade attacks, taking 10 less non-affliction damage from the first damaging enemy skill used on him each turn.",
            "firstEnemyDamagingSkillReductionFlat": 10
        },
        "skills": [
            {
                "id": "oboro-underground-ambush",
                "name": "Underground Ambush",
                "skillimage": "https://i.imgur.com/vKrmQQx.png",
                "skilldescription": "Oboro hides underground, setting an invisible ambush against all enemies for 1 turn. The first enemy to use a skill during this time takes 20 physical damage and has their physical skills stunned for 1 turn. During Haze Clones, this effect triggers against every enemy who uses a skill. This effect ends if Oboro dies.",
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
                "skilldescription": "Oboro throws explosive kunai, dealing 10 physical damage to an enemy and 10 affliction damage on the following turn. During Haze Clones, this skill targets all enemies.",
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
                            "removeOnSourceDeath": true,
                            "tooltipText": "This character takes 10 affliction damage on Oboro's following turn."
                        }
                    }
                ]
            },
            {
                "id": "oboro-haze-clones",
                "name": "Haze Clones",
                "skillimage": "https://i.imgur.com/o0DKaNj.png",
                "skilldescription": "Oboro creates illusory clones to conceal his movements, gaining 30 destructible defense for 4 turns. During this time, Underground Ambush and Exploding Kunais are enhanced.",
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
                "skilldescription": "Oboro uses his haze clones as decoys while throwing explosive kunai, dealing 10 physical damage to all enemies and 10 affliction damage to each on the following turn.",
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
                            "removeOnSourceDeath": true,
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
            "description": "While Sprinkling Needles is active, any enemy who uses a new harmful skill on Shigure or his allies takes 5 damage."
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
                "skilldescription": "Shigure deals 10 physical damage to all enemies each turn for 3 turns. Needle Barrage can be used during this time.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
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
                "skilldescription": "Shigure directs a barrage of senbon at an enemy affected by Sprinkling Needles, dealing 20 physical damage.",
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
        "id": "shiore-orochimaru",
        "characterId": "shiore-orochimaru",
        "name": "Shiore Orochimaru",
        "facePicture": "https://i.imgur.com/fC4xg6L.png",
        "characterdeescription": "Disguised as a genin of the Hidden Grass Village, Orochimaru infiltrates the Chuunin Exams after murdering Shiore and assuming her identity. Obsessed with acquiring powerful techniques, he sets his sights on Sasuke Uchiha as a potential vessel for his forbidden ambitions.",
        "requiredMissionId": "hostile-takeover",
        "passive": {
            "name": "Cursed Seal",
            "icon": "https://i.imgur.com/YC4ewK4.png",
            "description": "Orochimaru permanently marks enemies struck by Cursed Seal Bite. Whenever a marked enemy ends an action with no remaining chakra, they take 5 affliction damage. This effect does not stack and cannot be removed, even after Orochimaru dies."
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
                "skilldescription": "Orochimaru marks an enemy for 3 turns. When this effect ends, the target takes 20 affliction damage, increased by 5 for each turn it remained active, and has their physical skills stunned for 1 turn. While the mark is active, Orochimaru gains 10 damage reduction and cannot use this skill again.",
                "energy": [
                    "Bloodline",
                    "Random"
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
                "skilldescription": "Orochimaru bites an enemy, dealing 10 affliction damage with Lifesteal and applying Cursed Seal.",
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
                        "amount": 10,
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
                "skilldescription": "Orochimaru becomes invulnerable for 1 turn.",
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
                "skilldescription": "Yoroi strikes an enemy, dealing 20 physical damage. During Chakra and Life Absorption, this skill also steals 1 chakra from the target.",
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
                "skilldescription": "Yoroi continuously drains an enemy, dealing 15 physical damage each turn for 3 turns. During Chakra and Life Absorption, this skill also steals 1 chakra from the target each turn.",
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
                "skilldescription": "Yoroi becomes invulnerable for 1 turn.",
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
                "skilldescription": "Misumi wraps his body around an enemy prepared for Tighten Joints, dealing 15 physical damage each turn for 2 turns and stunning their physical and strategic skills during this time. Misumi cannot use other skills during this time.",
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
                "skilldescription": "Misumi becomes invulnerable for 1 turn.",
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
        "id": "jiroubou",
        "characterId": "jiroubou",
        "name": "Jiroubou",
        "facePicture": "https://i.imgur.com/inrbCC3.png",
        "characterdeescription": "A member of the Sound Five, Jiroubou is the largest member of the team, and while he appears calm, is actually arrogant and easy to anger. Jiroubou uses his fists to attack his enemies or can manipulate the battleground around him.",
        "requiredMissionId": "the-search-for-jiroubou",
        "skills": [
            {
                "id": "jiroubou-arhat-fist",
                "name": "Arhat Fist",
                "skillimage": "https://i.imgur.com/cBKzOKe.png",
                "skilldescription": "Jiroubou deals 30 damage to one enemy. The following turn, 'Earth Mausoleum Dumpling' will deal 10 additional damage.",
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
                        "statusId": "jiroubou_arhat_fist_bonus",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "jiroubou-earth-mausoleum-dumpling": 10
                            },
                            "removeSelfOnSkillUseSkillIds": [
                                "jiroubou-earth-mausoleum-dumpling"
                            ],
                            "tooltipText": "Earth Mausoleum Dumpling deals 10 additional damage."
                        }
                    }
                ]
            },
            {
                "id": "jiroubou-earth-mausoleum-dumpling",
                "name": "Earth Mausoleum Dumpling",
                "skillimage": "https://i.imgur.com/gKynZ3c.png",
                "skilldescription": "Jiroubou deals 20 damage to all enemies. The following turn, 'Arhat Fist' will deal 10 additional damage.",
                "energy": [
                    "Taijutsu",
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
                        "amount": 20,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "jiroubou_earth_mausoleum_dumpling_bonus",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "jiroubou-arhat-fist": 10
                            },
                            "removeSelfOnSkillUseSkillIds": [
                                "jiroubou-arhat-fist"
                            ],
                            "tooltipText": "Arhat Fist deals 10 additional damage."
                        }
                    }
                ]
            },
            {
                "id": "jiroubou-earth-prison-of-magnificent-nothingness",
                "name": "Earth Prison of Magnificent Nothingness",
                "skillimage": "https://i.imgur.com/plmoESM.png",
                "skilldescription": "For 3 turns, Jiroubou and all allies will gain 35 points of destructible defense. One target enemy loses 1 random chakra on use and will lose 1 random chakra again if the prison survives. This skill's chakra removal effect will end if Jiroubou's destructible defense is destroyed.",
                "energy": [
                    "Ninjutsu",
                    "Random",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 6,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "jiroubou_earth_prison_defense",
                        "duration": 3,
                        "scope": "all-allies",
                        "condition": {
                            "scope": "target",
                            "targetRelation": "self"
                        },
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 35,
                            "removeStatusIdsFromEnemyOnBreak": [
                                "jiroubou_earth_prison_drain"
                            ],
                            "tooltipText": "This character has 35 points of destructible defense from Earth Prison of Magnificent Nothingness. If it is destroyed, this skill's chakra drain effect will end."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "jiroubou_earth_prison_defense",
                        "duration": 3,
                        "scope": "all-allies",
                        "condition": {
                            "scope": "target",
                            "targetRelation": "ally"
                        },
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 35,
                            "tooltipText": "This character has 35 points of destructible defense from Earth Prison of Magnificent Nothingness."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "jiroubou_earth_prison_drain",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "turnEndRemoveRandomChakra": 1,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "This character loses 1 random chakra each turn while Earth Prison survives."
                        }
                    },
                    {
                        "type": "remove_random_chakra",
                        "amount": 1,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "jiroubou-terra-shield",
                "name": "Terra Shield",
                "skillimage": "https://i.imgur.com/gdsdurL.png",
                "skilldescription": "Jiroubou becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "kidoumaru",
        "characterId": "kidoumaru",
        "name": "Kidoumaru",
        "facePicture": "https://i.imgur.com/zW32e4B.png",
        "characterdeescription": "A member of the Sound Five, Kidoumaru resembles a spider in both appearance and fighting style. Kidoumaru is able to trap enemies in his web while assaulting them from afar with both spiders and powerful arrows.",
        "requiredMissionId": "the-search-for-kidoumaru",
        "skills": [
            {
                "id": "kidoumaru-spider-bow-fierce-rip",
                "name": "Spider Bow: Fierce Rip",
                "skillimage": "https://i.imgur.com/H6O53Dh.png",
                "skilldescription": "Kidoumaru deals 50 piercing damage to one enemy.",
                "energy": [
                    "Bloodline",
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
                        "amount": 50,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    }
                ]
            },
            {
                "id": "kidoumaru-summoning-kyodaigumo",
                "name": "Summoning: Kyodaigumo",
                "skillimage": "https://i.imgur.com/bOb3ubG.png",
                "skilldescription": "Kidoumaru deals 10 damage to all enemies for 5 turns. During this time, Kidoumaru will gain 10 points of damage reduction and all enemies who use a new skill will have the cooldown of that skill increased by 1.",
                "energy": [
                    "Bloodline",
                    "Ninjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 5,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kidoumaru_kyodaigumo_dot",
                        "duration": 5,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "ongoingClass": "action",
                            "tooltipText": "This character takes 10 damage each turn from Summoning: Kyodaigumo."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kidoumaru_kyodaigumo_dr",
                        "duration": 5,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 10,
                            "usedSkillCooldownPenalty": 1,
                            "tooltipText": "This character has 10 points of damage reduction. All enemies who use a new skill will have the cooldown of that skill increased by 1.",
                            "ongoingClass": "action"
                        }
                    }
                ]
            },
            {
                "id": "kidoumaru-spiral-web",
                "name": "Spiral Web",
                "skillimage": "https://i.imgur.com/9q2wtiH.png",
                "skilldescription": "Kidoumaru targets himself or one ally. The following turn, the first non-strategic skill used on the target will be countered. This skill is invisible.",
                "energy": [
                    "Bloodline"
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
                        "statusId": "kidoumaru_spiral_web",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "hideTooltipFromEnemy": true,
                            "triggerOnEnemyHarmfulNonStrategic": true,
                            "counterCancelsSkill": true,
                            "tooltipText": "The first non-strategic skill used on this character will be countered."
                        }
                    }
                ]
            },
            {
                "id": "kidoumaru-golden-armor",
                "name": "Golden Armor",
                "skillimage": "https://i.imgur.com/RdMruyD.png",
                "skilldescription": "Kidoumaru becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "tayuya",
        "characterId": "tayuya",
        "name": "Tayuya",
        "facePicture": "https://i.imgur.com/hAshWTO.png",
        "characterdeescription": "A member of the Sound Five, Tayuya is the only female member of the team, and the most foul-mouthed one too. Tayuya uses her flute to both trap her enemies in genjutsu while controlling the beasts she summons.",
        "requiredMissionId": "the-search-for-tayuya",
        "skills": [
            {
                "id": "tayuya-summoning-doki",
                "name": "Summoning: Doki",
                "skillimage": "https://i.imgur.com/SBJYjtZ.png",
                "skilldescription": "Tayuya deals 15 damage to all enemies for 2 turns. During this time, Tayuya will gain 15 points of damage reduction and 'Demonic Flute: Phantom Wave' will also remove 1 random chakra from its target if used.",
                "energy": [
                    "Genjutsu",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "tayuya_summoning_doki_active",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "This character takes 15 damage each turn from Summoning: Doki.",
                            "ongoingClass": "action"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tayuya_summoning_doki_self",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 15,
                            "tooltipText": "Tayuya has 15 damage reduction and Demonic Flute: Phantom Wave will also remove 1 random chakra.",
                            "ongoingClass": "action"
                        }
                    }
                ]
            },
            {
                "id": "tayuya-demonic-flute-phantom-wave",
                "name": "Demonic Flute: Phantom Wave",
                "skillimage": "https://i.imgur.com/vgPEfaF.png",
                "skilldescription": "Tayuya deals 10 affliction damage to one enemy. During 'Summoning: Doki', this skill will also remove 1 random chakra from its target.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    },
                    {
                        "type": "remove_random_chakra",
                        "amount": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "statusId": "tayuya_summoning_doki_self"
                        }
                    }
                ]
            },
            {
                "id": "tayuya-demonic-flute",
                "name": "Demonic Flute",
                "skillimage": "https://i.imgur.com/IfHMbxw.png",
                "skilldescription": "Tayuya stuns all enemies' non-mental skills for 1 turn.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 5,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "tayuya_demonic_flute_stun",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "cannotUseNonMentalSkills": true,
                            "tooltipText": "This character's non-mental skills are stunned.",
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            },
            {
                "id": "tayuya-insight",
                "name": "Insight",
                "skillimage": "https://i.imgur.com/sSjvCQK.png",
                "skilldescription": "Tayuya becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "sakon-and-ukon",
        "characterId": "sakon-and-ukon",
        "name": "Sakon and Ukon",
        "facePicture": "https://i.imgur.com/hCiXr6K.png",
        "characterdeescription": "A member of the Sound Five, Sakon, along with his brother Ukon, are nearly identical twins with a bloodline that let them live inside one another's body. Sakon and Ukon can double team an enemy, or invade another's body.",
        "requiredMissionId": "the-search-for-sakon",
        "skills": [
            {
                "id": "sakon-and-ukon-gattling-punch",
                "name": "Gattling Punch",
                "skillimage": "https://i.imgur.com/nB8CLYd.png",
                "skilldescription": "Sakon and Ukon deal 40 damage to one enemy. During 'Parasite Demon Demolition', this skill will deal 10 less damage.",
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
                        "amount": 40,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "sakon-and-ukon-parasite-demon-demolition",
                "name": "Parasite Demon Demolition",
                "skillimage": "https://i.imgur.com/GGykRJS.png",
                "skilldescription": "Sakon and Ukon deal 15 affliction damage to one enemy permanently. During this time, Sakon and Ukon will gain 20 points of damage reduction, that enemy will deal 5 less non-affliction damage, and 'Gattling Punch' will deal 5 less damage while active. This skill cannot be used while active. This skill ends if 'Rest' or 'Summoning: Rashoumon' are used, or if the enemy or Sakon and Ukon die.",
                "energy": [
                    "Bloodline",
                    "Bloodline"
                ],
                "target": "single-enemy",
                "actorCondition": {
                    "missingStatusId": "sakon_and_ukon_parasite_demon_demolition_self"
                },
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "sakon_and_ukon_parasite_demon_demolition_dot",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "This character takes 15 affliction damage and deals 5 less non-affliction damage from Parasite Demon Demolition.",
                            "NonAfflictionDamageDebuff": 5
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sakon_and_ukon_parasite_demon_demolition_self",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 20,
                            "skillDamageBonuses": {
                                "sakon-and-ukon-gattling-punch": -5
                            },
                            "tooltipText": "Sakon and Ukon have 20 damage reduction and Gattling Punch deals 5 less damage."
                        }
                    }
                ]
            },
            {
                "id": "sakon-and-ukon-rest",
                "name": "Rest",
                "skillimage": "https://i.imgur.com/rDxLn5c.png",
                "skilldescription": "Sakon and Ukon heal themselves for 25 health. If 'Parasite Demon Demolition' is active, they heal 35 health instead and it will end.",
                "energy": [
                    "Bloodline",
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
                        "type": "heal",
                        "amount": 25,
                        "scope": "self",
                        "condition": {
                            "scope": "self",
                            "missingStatusId": "sakon_and_ukon_parasite_demon_demolition_self"
                        }
                    },
                    {
                        "type": "heal",
                        "amount": 35,
                        "scope": "self",
                        "condition": {
                            "scope": "self",
                            "statusId": "sakon_and_ukon_parasite_demon_demolition_self"
                        }
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "statusId": "sakon_and_ukon_parasite_demon_demolition_self",
                        "count": 1
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "all-enemy",
                        "statusId": "sakon_and_ukon_parasite_demon_demolition_dot",
                        "count": 1
                    }
                ]
            },
            {
                "id": "sakon-and-ukon-summoning-rashoumon",
                "name": "Summoning: Rashoumon",
                "skillimage": "https://i.imgur.com/Py47f2p.png",
                "skilldescription": "Sakon and Ukon becomes invulnerable for 1 turn. If 'Parasite Demon Demolition' is active, it will end.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "statusId": "sakon_and_ukon_parasite_demon_demolition_self",
                        "count": 1
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "all-enemy",
                        "statusId": "sakon_and_ukon_parasite_demon_demolition_dot",
                        "count": 1
                    }
                ]
            }
        ]
    },
    {
        "id": "kimimaro",
        "characterId": "kimimaro",
        "name": "Kimimaro",
        "facePicture": "https://i.imgur.com/oC5Q8hX.png",
        "characterdeescription": "A member of the Sound Five, Kimimaro was the leader, and the strongest of the team before his illness. Kimimaro's bloodline grants him unstoppable offensive power, however, his illness is slowly killing him, giving him precious little time.",
        "requiredMissionId": "the-search-for-kimimaro",
        "skills": [
            {
                "id": "kimimaro-dance-of-the-camellia",
                "name": "Dance of the Camellia",
                "skillimage": "https://i.imgur.com/xC8MDIQ.png",
                "skilldescription": "Kimimaro deals 30 damage to one enemy. This skill cannot be countered or reflected. Kimimaro will take 5 affliction damage.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "cannotBeCountered": true,
                "cannotBeReflected": true,
                "classes": [
                    "Physical",
                    "Instant",
                    "Affliction"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "target"
                    },
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "self",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    }
                ]
            },
            {
                "id": "kimimaro-dance-of-the-clematis",
                "name": "Dance of the Clematis",
                "skillimage": "https://i.imgur.com/MIrGNsC.png",
                "skilldescription": "Kimimaro deals 40 damage to one enemy and stuns them for 1 turn. This skill cannot be countered or reflected. Kimimaro will take 10 affliction damage.",
                "energy": [
                    "Taijutsu",
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "cannotBeCountered": true,
                "cannotBeReflected": true,
                "classes": [
                    "Physical",
                    "Instant",
                    "Affliction"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 40,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kimimaro_dance_of_the_clematis_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "tooltipText": "This character is stunned by Dance of the Clematis.",
                            "turnDurationAnchor": "source_turn"
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "self",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    }
                ]
            },
            {
                "id": "kimimaro-dance-of-the-seedling-fern",
                "name": "Dance of the Seedling Fern",
                "skillimage": "https://i.imgur.com/T9Usfo0.png",
                "skilldescription": "Kimimaro deals 30 damage to all enemies and reduces their physical and chakra damage by 20 for 1 turn. This skill cannot be countered or reflected. Kimimaro will take 10 affliction damage for 2 turns.",
                "energy": [
                    "Bloodline",
                    "Random",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "cannotBeCountered": true,
                "cannotBeReflected": true,
                "classes": [
                    "Physical",
                    "Strategic",
                    "Instant",
                    "Affliction"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kimimaro_dance_of_the_seedling_fern_debuff",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "damageDebuffBySkillClass": {
                                "physical": 20,
                                "energy": 20
                            },
                            "tooltipText": "This character deals 20 less physical and chakra damage.",
                            "turnDurationAnchor": "source_turn"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kimimaro_dance_of_the_seedling_fern_self_damage",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "Kimimaro takes 10 affliction damage each turn."
                        }
                    }
                ]
            },
            {
                "id": "kimimaro-bone-defense",
                "name": "Bone Defense",
                "skillimage": "https://i.imgur.com/NgObkLl.png",
                "skilldescription": "Kimimaro becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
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
            "description": "When Anko dies, her team gains 1 random chakra.",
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
                "skilldescription": "Anko pins an enemy's hand to her own with a kunai, dealing 5 piercing physical damage. For 1 turn, the target cannot reduce incoming damage or become invulnerable and takes 5 additional damage from affliction effects. This skill is replaced by Twin Snakes Mutual Death for 1 turn.",
                "energy": [
                    "Random"
                ],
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
                "skilldescription": "Anko summons snakes from her sleeve, dealing 20 physical damage to an enemy. The target also takes 5 affliction damage each turn for the following 2 turns.",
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
                "skilldescription": "Anko becomes invulnerable for 1 turn.",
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
        "id": "gekko-hayate",
        "characterId": "gekko-hayate",
        "name": "Gekko Hayate",
        "facePicture": "https://i.imgur.com/xVcPeeU.png",
        "characterdeescription": "A skilled swordsman and special jonin of the Hidden Leaf Village, Hayate serves as a proctor during the Chuunin Exams. Despite his sickly appearance, he possesses remarkable speed and mastery of the Dance of the Crescent Moon, using deceptive sword techniques to overwhelm his opponents.",
        "requiredMissionId": "the-moonlight-of-the-leaf",
        "passive": {
            "name": "Fair Fight",
            "icon": "https://i.imgur.com/71oZt5q.png",
            "description": "Hayate deals 5 additional damage to the enemy directly opposite him on the battlefield and ignores their invulnerability when attacking them.",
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
                "skilldescription": "Hayate and his shadow clones strike from different directions, dealing 30 physical damage to an enemy, increased by 10 for each Crescent Moon charge. Hayate also becomes invulnerable for 1 turn.",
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
                        "type": "remove_status",
                        "statusId": "gekko_hayate_crescent_moon",
                        "scope": "self",
                        "metadata": {
                            "deferUntilAfterDamage": true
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
                "skilldescription": "Hayate secretly prepares to intercept an attack, countering the first physical or chakra skill used against him for 1 turn. If a skill is countered, Hayate gains 1 Crescent Moon charge.",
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
                "skilldescription": "Hayate becomes invulnerable for 1 turn.",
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
        "id": "shizune",
        "characterId": "shizune",
        "name": "Shizune",
        "facePicture": "https://i.imgur.com/V7UX5TB.png",
        "characterdeescription": "The apprentice to Tsunade, and the niece of Dan, Shizune is a calm, practical but loyal ninja of Konoha's medical squad. Shizune is agile and quick, able to attack continually when not using her powerful medical jutsu to heal her allies.",
        "requiredMissionId": "medical-training",
        "skills": [
            {
                "id": "shizune-prepared-needle-shot",
                "name": "Prepared Needle Shot",
                "skillimage": "https://i.imgur.com/eOiK0aq.png",
                "skilldescription": "Shizune deals 15 damage to one enemy and gains a prepared needle for 1 turn. If this enemy is affected by 'Poison Mist', this skill deals 10 additional damage.",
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
                            "missingStatusId": "shizune_poison_mist_dot",
                            "conditionalAmount": 25
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "shizune_prepared_needle",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "bonusDamageFromSourceSkillsFlat": 10,
                            "bonusDamageFromSourceCharacterId": "shizune",
                            "bonusDamageAppliesToSkillIds": [
                                "shizune-poison-mist"
                            ],
                            "tooltipText": "This character will take 10 additional damage from Poison Mist.",
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            },
            {
                "id": "shizune-poison-mist",
                "name": "Poison Mist",
                "skillimage": "https://i.imgur.com/B8hT2h4.png",
                "skilldescription": "Shizune deals 10 affliction damage to one enemy for 3 turns. If this enemy was hit by 'Prepared Needle Shot', the first tick deals 10 additional damage. This skill cannot be used on an enemy already being affected.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "targetCondition": {
                    "missingStatusId": "shizune_poison_mist_dot"
                },
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "shizune_poison_mist_dot",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "This character takes 10 affliction damage each turn from Poison Mist."
                        }
                    }
                ]
            },
            {
                "id": "shizune-healing-resuscitation-regeneration",
                "name": "Healing Resuscitation Regeneration",
                "skillimage": "https://i.imgur.com/8zcBYFX.png",
                "skilldescription": "Shizune heals one ally for 35 health and removes all harmful affliction skills from them.",
                "energy": [
                    "Random",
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
                        "type": "heal",
                        "amount": 35,
                        "scope": "target"
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "target",
                        "metadataAny": [
                            "afflictionDamage"
                        ],
                        "harmfulOnly": true,
                        "count": 0
                    }
                ]
            },
            {
                "id": "shizune-shizune-dodge",
                "name": "Shizune Dodge",
                "skillimage": "https://i.imgur.com/9fjcyuQ.png",
                "skilldescription": "Shizune becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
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
            "description": "Kakashi uses his Sharingan to copy enemy techniques. Whenever Sharingan Insight counters a non-unique skill, Kakashi copies it for 1 turn at a cost of 1 random chakra."
        },
        "skills": [
            {
                "id": "hatake-kakashi-sharingan-counter",
                "name": "Sharingan Insight",
                "skillimage": "https://i.imgur.com/wrowrxL.png",
                "skilldescription": "Kakashi reveals hidden enemy effects for 1 turn and invisibly counters the first harmful skill used against him during this time. Copy Ninja may replace this skill with the countered skill for 1 turn.",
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
                            "tooltipText": "Kakashi counters the first harmful skill used against him. Copy Ninja can then copy that skill."
                        }
                    }
                ]
            },
            {
                "id": "hatake-kakashi-summoning-ninja-dogs",
                "name": "Nin-Dogs Summoning",
                "skillimage": "https://i.imgur.com/PFMVHdp.png",
                "skilldescription": "Kakashi summons his ninken to restrain an enemy, dealing 20 physical damage and stunning their physical and affliction skills for 1 turn. This skill is replaced by Raikiri for 1 turn, costing 1 ninjutsu chakra and 1 random chakra.",
                "energy": [
                    "Ninjutsu"
                ],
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
                "skilldescription": "Kakashi pulls an enemy into the ground, dealing 20 physical damage and stunning their chakra and strategic skills for 1 turn. This skill is replaced by Raikiri for 1 turn, costing 1 taijutsu chakra and 1 random chakra.",
                "energy": [
                    "Taijutsu"
                ],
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
                "skilldescription": "Kakashi becomes invulnerable for 1 turn.",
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
                "skilldescription": "Kakashi strikes an enemy with lightning chakra, dealing 45 piercing chakra damage.",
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
        "id": "yuhi-kurenai",
        "characterId": "yuhi-kurenai",
        "name": "Yuhi Kurenai",
        "facePicture": "https://i.imgur.com/0KdXrps.png",
        "characterdeescription": "The squad leader of Team 8, Kurenai is a caring woman and a close companion to Asuma. Kurenai is a genjutsu master, being able to use a variety of illusions to disrupt and trap her enemies in nigh impossible to escape illusions.",
        "requiredMissionId": "team-8-scouting-at-its-best",
        "skills": [
            {
                "id": "yuhi-kurenai-demonic-illusion-entrap",
                "name": "Demonic Illusion: Entrap",
                "skillimage": "https://i.imgur.com/7TlVCo0.png",
                "skilldescription": "Yuhi Kurenai targets one enemy. For 2 turns, they will take 5 damage each turn, will be unable to reduce damage or become invulnerable, their non-affliction damage will be reduced by 10, and the cost of their skills will be increased by 1 random chakra.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Mental",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kurenai_entrap_debuff",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "nonAfflictionDamageDebuffFlat": 10,
                            "randomCostIncrease": 1,
                            "turnEndDamage": 5,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "This character takes 5 damage, cannot reduce damage or become invulnerable, deals 10 less non-affliction damage, and their skills cost 1 additional random chakra."
                        }
                    }
                ]
            },
            {
                "id": "yuhi-kurenai-illusionary-tree-meld",
                "name": "Illusionary Tree Meld",
                "skillimage": "https://i.imgur.com/eW1yYm5.png",
                "skilldescription": "Yuhi Kurenai gains 15 points of permanent destructible defense and 5 additional points for every skill Yuhi Kurenai has used. The additional destructible defense is reset when this skill is used.",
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
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "statusId": "kurenai_tree_meld_dd",
                        "count": 1
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kurenai_tree_meld_dd",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 15,
                            "tooltipText": "Kurenai has 15 points of destructible defense from Illusionary Tree Meld."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kurenai_tree_meld_growth",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "onOwnerUseSkillTrigger": true,
                            "persistOnOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "kurenai_tree_meld_dd",
                                    "duration": 99,
                                    "metadata": {
                                        "helpful": true,
                                        "destructibleDefensePoints": 5,
                                        "mergeNumericAddKeys": [
                                            "destructibleDefensePoints"
                                        ],
                                        "tooltipText": "This character has 5 permanent destructible defense from Illusionary Tree Meld."
                                    }
                                }
                            ],
                            "tooltipText": "Illusionary Tree Meld gains 5 additional destructible defense for every skill used."
                        }
                    }
                ]
            },
            {
                "id": "yuhi-kurenai-demonic-illusion-tree-binding-death",
                "name": "Demonic Illusion: Tree Binding Death",
                "skillimage": "https://i.imgur.com/OxtOFCb.png",
                "skilldescription": "Yuhi Kurenai stuns one enemy for 2 turns. The following 2 turns, this skill will be replaced by 'Tree Binding Death Attack'.",
                "energy": [
                    "Genjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kurenai_tree_binding_stun",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character is stunned by Demonic Illusion: Tree Binding Death.",
                            "ongoingClass": "control"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kurenai_tree_binding_replacement",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "yuhi-kurenai-demonic-illusion-tree-binding-death": "yuhi-kurenai-tree-binding-death-attack"
                            },
                            "tooltipText": "Demonic Illusion: Tree Binding Death is replaced by Tree Binding Death Attack.",
                            "ongoingClass": "control"
                        }
                    }
                ]
            },
            {
                "id": "yuhi-kurenai-vanishing-illusion",
                "name": "Vanishing Illusion",
                "skillimage": "https://i.imgur.com/W2xhlma.png",
                "skilldescription": "Yuhi Kurenai becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "yuhi-kurenai-tree-binding-death-attack",
                "name": "Tree Binding Death Attack",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/D9fJNxi.png",
                "skilldescription": "Yuhi Kurenai deals 25 piercing damage to one enemy affected by 'Demonic Illusion: Tree Binding Death'.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "targetCondition": {
                    "statusId": "kurenai_tree_binding_stun"
                },
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Mental",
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
                    }
                ]
            }
        ]
    },
    {
        "id": "sarutobi-asuma",
        "characterId": "sarutobi-asuma",
        "name": "Sarutobi Asuma",
        "facePicture": "https://i.imgur.com/Hk2DwUA.png",
        "characterdeescription": "The squad leader of Team 10, Asuma is the son of the 3rd Hokage; Asuma is a chronic smoker that fights to protect his allies. Asuma fights with a pair of trench knives, augmented by his chakra to a highly deadly degree.",
        "requiredMissionId": "team-10-proves-its-worth",
        "skills": [
            {
                "id": "sarutobi-asuma-sharpen-blades",
                "name": "Sharpen Blades",
                "skillimage": "https://i.imgur.com/k1FF8kx.png",
                "skilldescription": "Sarutobi Asuma sharpens his blades, replacing this skill with 'Flying Swallow' until it is used.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "asuma_flying_swallow_ready",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "sarutobi-asuma-sharpen-blades": "sarutobi-asuma-flying-swallow"
                            },
                            "tooltipText": "Sharpen Blades is replaced by Flying Swallow."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-asuma-finishing-blow",
                "name": "Finishing Blow",
                "hiddenFromSelectionViewer": false,
                "skillimage": "https://i.imgur.com/SbZfAzh.png",
                "skilldescription": "Sarutobi Asuma deals 35 piercing damage to one enemy. After use, this skill is replaced by 'Flying Kick'.",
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
                        "amount": 35,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "asuma_flying_kick_ready",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "sarutobi-asuma-finishing-blow": "sarutobi-asuma-flying-kick"
                            },
                            "tooltipText": "Finishing Blow is replaced by Flying Kick."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-asuma-self-sacrifice",
                "name": "Self-Sacrifice",
                "skillimage": "https://i.imgur.com/i3HWtZR.png",
                "skilldescription": "Sarutobi Asuma targets one ally. For 3 turns, all harmful skills used on this ally will be reflected to Sarutobi Asuma. During this time, Sarutobi Asuma can use this skill again for no cost to cancel it.",
                "energy": [
                    "Random"
                ],
                "target": "single-ally",
                "actorCondition": {
                    "missingStatusId": "asuma_self_sacrifice_active"
                },
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "asuma_self_sacrifice_reflect",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "reflectNextIncomingSkill": true,
                            "reflectToSourceCaster": true,
                            "persistReflectAcrossTriggers": true,
                            "tooltipText": "All harmful skills used on this character will be reflected to Sarutobi Asuma."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "asuma_self_sacrifice_active",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "sarutobi-asuma-self-sacrifice": "sarutobi-asuma-cancel-self-sacrifice"
                            },
                            "tooltipText": "Self-Sacrifice is replaced by a free skill that cancels it."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-asuma-knife-block",
                "name": "Knife Block",
                "skillimage": "https://i.imgur.com/e4dn075.png",
                "skilldescription": "Sarutobi Asuma becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-asuma-flying-swallow",
                "name": "Flying Swallow",
                "skillimage": "https://i.imgur.com/a50zdDY.png",
                "skilldescription": "Sarutobi Asuma deals 10 damage to all enemies for 3 turns. This ongoing action requires 'Sharpen Blades' to be used first and returns to 'Sharpen Blades' after use.",
                "energy": [
                    "Taijutsu",
                    "Ninjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "cannotBeCountered": true,
                "cannotBeReflected": true,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "asuma_flying_swallow_dot",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 10 damage from Flying Swallow."
                        }
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "statusId": "asuma_flying_swallow_ready"
                    }
                ],
                "hiddenFromSelectionViewer": true
            },
            {
                "id": "sarutobi-asuma-flying-kick",
                "name": "Flying Kick",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/skCMnBl.png",
                "skilldescription": "Sarutobi Asuma deals 35 damage to one enemy and stuns them for 1 turn. After use, this skill is replaced by 'Finishing Blow'.",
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
                        "amount": 35,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "asuma_flying_kick_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "cannotUseSkills": true,
                            "tooltipText": "This character is stunned by Flying Kick."
                        }
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "statusId": "asuma_flying_kick_ready"
                    }
                ]
            },
            {
                "id": "sarutobi-asuma-cancel-self-sacrifice",
                "name": "Self-Sacrifice",
                "hiddenFromSelectionViewer": true,
                "omitFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/i3HWtZR.png",
                "skilldescription": "Cancels Self-Sacrifice for no cost.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "cleanse_statuses",
                        "scope": "all-allies",
                        "statusId": "asuma_self_sacrifice_reflect",
                        "count": 1
                    },
                    {
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "statusId": "asuma_self_sacrifice_active",
                        "count": 1
                    }
                ]
            }
        ]
    },
    {
        "id": "maito-gai",
        "characterId": "maito-gai",
        "name": "Maito Gai",
        "facePicture": "https://i.imgur.com/Kimqis6.png",
        "characterdeescription": "The squad leader of Team Gai, and father-like figure to Lee, Gai is a passionate man that's always there for those who need him. In combat, Gai's taijutsu has no equal, being able to open the Eight Gates and pound away at all threats.",
        "requiredMissionId": "team-9-the-best-taijutsu-team",
        "skills": [
            {
                "id": "maito-gai-leaf-whirlwind",
                "name": "Leaf Whirlwind",
                "skillimage": "https://i.imgur.com/5bcxm2m.png",
                "skilldescription": "Maito Gai deals 30 damage to one enemy. During 'Sixth Gate Opening', this skill will be improved and deal 60 piercing damage that ignores invulnerability.",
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
                "id": "maito-gai-sixth-gate-opening",
                "name": "Sixth Gate Opening",
                "skillimage": "https://i.imgur.com/Lf75g0n.png",
                "skilldescription": "Maito Gai takes 30 affliction damage. This effect cannot kill Maito Gai. The following 2 turns, 'Leaf Whirlwind' will deal 60 piercing damage that ignores invulnerability. During this time, Maito Gai is invulnerable.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant",
                    "Affliction"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "gai_sixth_gate",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "minimumHpFromSelfSkillDamage": 1,
                            "skillReplacements": {
                                "maito-gai-leaf-whirlwind": "maito-gai-leaf-whirlwind-empowered",
                                "maito-gai-counter-punch": "maito-gai-morning-peacock-feint"
                            },
                            "tooltipText": "Maito Gai is invulnerable. Leaf Whirlwind is empowered and Counter Punch becomes Morning Peacock Feint."
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "self",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    }
                ]
            },
            {
                "id": "maito-gai-counter-punch",
                "name": "Counter Punch",
                "skillimage": "https://i.imgur.com/WN5AnD8.png",
                "skilldescription": "Maito Gai targets one enemy. If this enemy uses a new harmful skill the following turn, they will take 30 damage. This skill is invisible.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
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
                        "statusId": "gai_counter_punch_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "hideTooltipFromUnitOwner": true,
                            "onOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillHarmfulOnly": true,
                            "onOwnerUseSkillEffects": [
                                {
                                    "type": "damage",
                                    "amount": 30,
                                    "scope": "self"
                                }
                            ],
                            "tooltipText": "If this character uses a new harmful skill, they will take 30 damage.",
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            },
            {
                "id": "maito-gai-gai-dodge",
                "name": "Gai Dodge",
                "skillimage": "https://i.imgur.com/GtBoCxV.png",
                "skilldescription": "Maito Gai becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "maito-gai-leaf-whirlwind-empowered",
                "name": "Leaf Whirlwind",
                "hiddenFromSelectionViewer": true,
                "skillimage": "deadcharacter.png",
                "skilldescription": "Maito Gai deals 60 piercing damage to one enemy that ignores invulnerability.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "single-enemy",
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
                        "amount": 60,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    }
                ]
            },
            {
                "id": "maito-gai-morning-peacock-feint",
                "name": "Morning Peacock Feint",
                "hiddenFromSelectionViewer": true,
                "skillimage": "deadcharacter.png",
                "skilldescription": "Maito Gai targets himself or one ally. The following turn, the first harmful non-mental skill used on that target will be countered and the attacker will take 30 piercing damage. This skill is invisible.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "self-or-single-ally",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Strategic",
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "gai_morning_peacock_feint",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "hideTooltipFromEnemy": true,
                            "triggerOnEnemyHarmfulNonMental": true,
                            "counterCancelsSkill": true,
                            "counterDamage": 30,
                            "counterDamageIgnoresReduction": true,
                            "counterDamageIgnoresDestructibleDefense": true,
                            "tooltipText": "The first harmful non-mental skill used on this character will be countered and the attacker will take 30 piercing damage."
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
                "skilldescription": "Baki reinforces his defenses, gaining 50 destructible defense for 4 turns. While this defense remains, Baki ignores enemy non-damage effects. Whenever an enemy uses a physical or chakra skill on Baki during this time, the execution threshold of No Witnesses against that enemy is permanently increased by 5.",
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
                                    "tooltipText": "Baki's No Witnesses executes this character at 5 more health for each physical or chakra skill they used on him during Flak Jacket."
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
                "skilldescription": "Baki becomes invulnerable for 1 turn.",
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
        "id": "yakushi-kabuto",
        "characterId": "yakushi-kabuto",
        "name": "Yakushi Kabuto",
        "facePicture": "https://i.imgur.com/uBA8Srn.png",
        "characterdeescription": "Kabuto is the close assistant and confidant to Orochimaru; calm, logical and highly intelligent, Kabuto is a mystery to many. Kabuto knows how to disrupt an enemy's body while regenerating his own.",
        "requiredMissionId": "survival",
        "skills": [
            {
                "id": "yakushi-kabuto-chakra-scalpel",
                "name": "Chakra Scalpel",
                "skillimage": "https://i.imgur.com/nHQweGx.png",
                "skilldescription": "Yakushi Kabuto deals 15 piercing damage to one enemy. For 1 turn, that enemy's skills will cost 1 additional random chakra and they will take 5 additional damage from physical and chakra skills. The following turn, 'Chakra Scalpel' will deal 10 additional damage.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Ninjutsu",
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
                        "type": "apply_status",
                        "statusId": "kabuto_chakra_scalpel_debuff",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "randomCostIncrease": 1,
                            "damageTakenBonusBySkillClass": {
                                "physical": 5,
                                "energy": 5,
                                "ninjutsu": 5
                            },
                            "tooltipText": "This character's skills cost 1 additional random chakra and they take 5 additional damage from physical and chakra skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kabuto_chakra_scalpel_bonus",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "replaceSkillDamageBonuses": true,
                            "removeSelfOnSkillUseCount": [
                                {
                                    "skillId": "yakushi-kabuto-chakra-scalpel",
                                    "atLeast": 1
                                }
                            ],
                            "skillDamageBonuses": {
                                "yakushi-kabuto-chakra-scalpel": 10
                            },
                            "tooltipText": "Chakra Scalpel deals 10 additional damage."
                        }
                    }
                ]
            },
            {
                "id": "yakushi-kabuto-yin-healing-wound-destruction",
                "name": "Yin Healing Wound Destruction",
                "skillimage": "https://i.imgur.com/YFKXdyo.png",
                "skilldescription": "Yakushi Kabuto first removes all enemy affliction skills from himself, then heals himself for 15 health each turn for 5 turns. This skill becomes 'Critical Injury' for 5 turns after used.",
                "energy": [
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
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "sourceRelation": "enemy",
                        "metadataAny": [
                            "afflictionDamage"
                        ],
                        "harmfulOnly": true,
                        "count": 0
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kabuto_yin_healing_regen",
                        "duration": 5,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "turnEndHealFlat": 15,
                            "tooltipText": "Yakushi Kabuto heals 15 health each turn from Yin Healing Wound Destruction."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kabuto_yin_healing_replacement",
                        "duration": 5,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "yakushi-kabuto-yin-healing-wound-destruction": "yakushi-kabuto-critical-injury"
                            },
                            "tooltipText": "Yin Healing Wound Destruction is replaced by Critical Injury."
                        }
                    }
                ]
            },
            {
                "id": "yakushi-kabuto-temple-of-nirvana",
                "name": "Temple of Nirvana",
                "skillimage": "https://i.imgur.com/JyyJvB0.png",
                "skilldescription": "The following turn, any enemy that skips using a new skill will be stunned for 1 turn and take 5 additional damage from physical and chakra skills for 2 turns. This skill is invisible.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kabuto_temple_of_nirvana_watch",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "hideTooltipFromUnitOwner": true,
                            "copyTargetTotalSkillUseCountToKeys": [
                                "skillUseCountSnapshot"
                            ],
                            "onExpireEffectsIfNoNewSkillUsed": [
                                {
                                    "type": "apply_status",
                                    "statusId": "kabuto_temple_of_nirvana_stun",
                                    "duration": 1,
                                    "metadata": {
                                        "harmful": true,
                                        "cannotUseSkills": true,
                                        "tooltipText": "This character is stunned by Temple of Nirvana."
                                    }
                                },
                                {
                                    "type": "apply_status",
                                    "statusId": "kabuto_temple_of_nirvana_vulnerable",
                                    "duration": 2,
                                    "metadata": {
                                        "harmful": true,
                                        "damageTakenBonusBySkillClass": {
                                            "physical": 5,
                                            "energy": 5
                                        },
                                        "tooltipText": "This character takes 5 additional damage from physical and chakra skills."
                                    }
                                }
                            ],
                            "tooltipText": "If this character skips using a new skill, they are stunned for 1 turn and take 5 additional damage from physical and chakra skills for 2 turns.",
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            },
            {
                "id": "yakushi-kabuto-dead-soul-technique",
                "name": "Dead Soul Technique",
                "skillimage": "https://i.imgur.com/f88Jtva.png",
                "skilldescription": "Yakushi Kabuto becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "yakushi-kabuto-critical-injury",
                "name": "Critical Injury",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/YdnlhyM.png",
                "skilldescription": "Yakushi Kabuto deals 25 damage to one enemy.",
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
                        "scope": "target"
                    }
                ]
            }
        ]
    },
    {
        "id": "tsunade",
        "characterId": "tsunade",
        "name": "Tsunade",
        "facePicture": "https://i.imgur.com/N6D7kcS.png",
        "characterdeescription": "One of the three sannins, Tsunade is a gambling, sake drinking loving woman with a tough exterior but soft interior. Tsunade is an expert at medical jutsu, using it to remove all her wounds, or delivering high impact kicks.",
        "requiredMissionId": "disciples-of-the-slug",
        "skills": [
            {
                "id": "tsunade-heavenly-foot-of-pain",
                "name": "Heavenly Foot of Pain",
                "skillimage": "https://i.imgur.com/pZx6mNz.png",
                "skilldescription": "Tsunade deals 30 damage to one enemy and stuns their physical, mental, and strategic skills for 1 turn.",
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
                        "statusId": "tsunade_heavenly_foot_of_pain_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "mental",
                                "strategic"
                            ],
                            "tooltipText": "This character's physical, mental, and strategic skills are stunned.",
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            },
            {
                "id": "tsunade-creation-rebirth",
                "name": "Creation Rebirth",
                "skillimage": "https://i.imgur.com/nSlS0Nu.png",
                "skilldescription": "Tsunade removes all harmful effects on her and then sets her health to 100 (this is a healing effect).",
                "energy": [
                    "Ninjutsu",
                    "Ninjutsu"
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
                        "type": "cleanse_statuses",
                        "scope": "self",
                        "harmfulOnly": true,
                        "count": 0
                    },
                    {
                        "type": "heal",
                        "amount": 999,
                        "scope": "self"
                    }
                ]
            },
            {
                "id": "tsunade-major-summoning-katsuyu",
                "name": "Major Summoning: Katsuyu",
                "skillimage": "https://i.imgur.com/bMT9EFI.png",
                "skilldescription": "Tsunade heals herself and her allies for 45 health. For the rest of the game, Tsunade's team will be healed for 5 health each turn, and this skill will be replaced by 'Slug Division'. This skill will end if Tsunade dies.",
                "energy": [
                    "Bloodline",
                    "Ninjutsu",
                    "Genjutsu"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "heal",
                        "amount": 45,
                        "scope": "all-allies"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tsunade_katsuyu_regen",
                        "duration": 99,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "turnEndHealFlat": 5,
                            "tooltipText": "This character heals 5 health each turn from Major Summoning: Katsuyu."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tsunade_katsuyu_replacement",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "skillReplacements": {
                                "tsunade-major-summoning-katsuyu": "tsunade-slug-division"
                            },
                            "tooltipText": "Major Summoning: Katsuyu is replaced by Slug Division."
                        }
                    }
                ]
            },
            {
                "id": "tsunade-elbow-block",
                "name": "Elbow Block",
                "skillimage": "https://i.imgur.com/wS89CFy.png",
                "skilldescription": "Tsunade becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "tsunade-slug-division",
                "name": "Slug Division",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/oyxiuxw.png",
                "skilldescription": "Tsunade heals her team for 10 health and grants them 10 points of permanent destructible defense.",
                "energy": [
                    "Ninjutsu"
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
                        "type": "heal",
                        "amount": 10,
                        "scope": "all-allies"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tsunade_slug_division_dd",
                        "duration": 99,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 10,
                            "mergeNumericAddKeys": [
                                "destructibleDefensePoints"
                            ],
                            "tooltipText": "This character has 10 points of permanent destructible defense from Slug Division."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "jiraiya",
        "characterId": "jiraiya",
        "name": "Jiraiya",
        "facePicture": "https://i.imgur.com/7nC6nSS.png",
        "characterdeescription": "One of the three sannins, Jiraiya is a perverted frog hermit who travels the world in search of some sort of knowledge. Using numerous frog based summons, Jiraiya can greatly hinder his enemies all while setting them ablaze.",
        "requiredMissionId": "disciples-of-the-toad",
        "skills": [
            {
                "id": "jiraiya-great-spitting-fireball",
                "name": "Great Spitting Fireball",
                "skillimage": "https://i.imgur.com/dotn0mw.png",
                "skilldescription": "Jiraiya deals 20 affliction damage to one enemy and 10 affliction damage to all others.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "all-other-enemy",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    }
                ]
            },
            {
                "id": "jiraiya-summoning-toad-mouth-bind",
                "name": "Summoning: Toad Mouth Bind",
                "skillimage": "https://i.imgur.com/E0vmRac.png",
                "skilldescription": "For 2 turns, all enemies cannot reduce damage or become invulnerable. During this time, if Jiraiya or one of his allies is targeted by a new harmful physical skill, they become invulnerable for 1 turn.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "jiraiya_toad_mouth_bind_debuff",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "tooltipText": "This character cannot reduce damage or become invulnerable."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "jiraiya_toad_mouth_bind_ward",
                        "duration": 2,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "triggerOnEnemyHarmfulSkillClassesAny": [
                                "physical"
                            ],
                            "counterApplyStatusToRecipient": {
                                "statusId": "invulnerable",
                                "duration": 1,
                                "metadata": {
                                    "invulnerable": true,
                                    "tooltipText": "This character is invulnerable."
                                }
                            },
                            "tooltipText": "If this character is targeted by a new harmful physical skill, they become invulnerable for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "jiraiya-major-summoning-gamabunta",
                "name": "Major Summoning: Gamabunta",
                "skillimage": "https://i.imgur.com/Qti5Che.png",
                "skilldescription": "Jiraiya deals 25 affliction damage to all enemies. For the rest of the game, the enemy team will take 5 additional damage from affliction skills and this skill will be replaced by 'Toad Oil Flame Bullet'.",
                "energy": [
                    "Taijutsu",
                    "Bloodline",
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 25,
                        "scope": "all-enemy",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "jiraiya_gamabunta_vulnerable",
                        "duration": 99,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "damageTakenBonusBySkillClass": {
                                "affliction": 5
                            },
                            "tooltipText": "This character takes 5 additional damage from affliction skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "jiraiya_gamabunta_replacement",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "jiraiya-major-summoning-gamabunta": "jiraiya-toad-oil-flame-bullet"
                            },
                            "tooltipText": "Major Summoning: Gamabunta is replaced by Toad Oil Flame Bullet."
                        }
                    }
                ]
            },
            {
                "id": "jiraiya-spiked-budda",
                "name": "Spiked Budda",
                "skillimage": "https://i.imgur.com/0Lw6GVr.png",
                "skilldescription": "Jiraiya becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "jiraiya-toad-oil-flame-bullet",
                "name": "Toad Oil Flame Bullet",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/UOM0Dx3.png",
                "skilldescription": "Jiraiya deals 15 affliction damage to all enemies for 2 turns.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Affliction",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "jiraiya_toad_oil_flame_bullet_dot",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "afflictionDamage": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "This character takes 15 affliction damage each turn from Toad Oil Flame Bullet.",
                            "ongoingClass": "action"
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "orochimaru",
        "characterId": "orochimaru",
        "name": "Orochimaru",
        "facePicture": "https://i.imgur.com/xqD8hwf.png",
        "characterdeescription": "One of the three sannins, Orochimaru craves nothing more than to learn all the jutsu and abilities in the world. Orochimaru uses his snake summons and cursed seals to various effects, beating down his enemies regardless of their defenses.",
        "requiredMissionId": "disciples-of-the-snake",
        "skills": [
            {
                "id": "orochimaru-kusanagi",
                "name": "Kusanagi",
                "skillimage": "https://i.imgur.com/28mN4E1.png",
                "skilldescription": "Orochimaru destroys all of one enemy's destructible defense then deals 25 damage to them.",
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
                        "type": "destroy_destructible_defense",
                        "scope": "target"
                    },
                    {
                        "type": "damage",
                        "amount": 25,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "orochimaru-cursed-seal-technique",
                "name": "Cursed Seal Technique",
                "skillimage": "https://i.imgur.com/OPwllfS.png",
                "skilldescription": "Orochimaru targets one ally or one enemy, dealing 15 affliction damage to them. The target will gain 1 random chakra. This skill ignores invulnerability.",
                "energy": [],
                "target": "single-character",
                "damage": 0,
                "cooldown": 3,
                "ignoreInvulnerability": true,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    },
                    {
                        "type": "gain_chakra",
                        "amount": 1,
                        "chakraType": "random",
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "orochimaru-major-summoning-manda",
                "name": "Major Summoning: Manda",
                "skillimage": "https://i.imgur.com/YQEJtJR.png",
                "skilldescription": "Orochimaru deals 45 damage to one enemy. For the rest of the game, Orochimaru will gain 1 additional random chakra each turn, and this skill will be replaced by 'Constrict and Bite'. This skill will end if Orochimaru dies.",
                "energy": [
                    "Taijutsu",
                    "Bloodline",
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
                        "amount": 45,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "orochimaru_manda_chakra_gain",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "turnEndGainChakra": {
                                "chakraType": "random",
                                "amount": 1
                            },
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "Orochimaru gains 1 additional random chakra each turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "orochimaru_manda_replacement",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "skillReplacements": {
                                "orochimaru-major-summoning-manda": "orochimaru-constrict-and-bite"
                            },
                            "tooltipText": "Major Summoning: Manda is replaced by Constrict and Bite."
                        }
                    }
                ]
            },
            {
                "id": "orochimaru-earth-clone-technique",
                "name": "Earth Clone Technique",
                "skillimage": "https://i.imgur.com/yqkQKWQ.png",
                "skilldescription": "Orochimaru becomes invulnerable for 1 turn.",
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
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "orochimaru-constrict-and-bite",
                "name": "Constrict and Bite",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/ZZj6kHM.png",
                "skilldescription": "Orochimaru stuns one enemy for 1 turn. The following turn, Orochimaru will deal 30 damage to them.",
                "energy": [
                    "Random",
                    "Random"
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
                        "type": "apply_status",
                        "statusId": "orochimaru_constrict_bite_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "onExpireEffects": [
                                {
                                    "type": "damage",
                                    "amount": 30
                                }
                            ],
                            "tooltipText": "This character is stunned by Constrict and Bite and will take 30 damage when it ends.",
                            "ongoingClass": "control",
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "edo-tensei-hashirama",
        "characterId": "edo-tensei-hashirama",
        "name": "Edo Tensei Hashirama",
        "facePicture": "https://i.imgur.com/XKnOdST.png",
        "characterdeescription": "The first Hokage, and founder of the Hidden Leaf Village; Hashirama, a member of the legendary Senju clan. Hashirama has the unique ability to give life to trees, creating them, and manipulating them to assault the enemy team while protecting his own.",
        "requiredMissionId": "the-resurrection-of-the-first",
        "skills": [
            {
                "id": "edo-tensei-hashirama-tree-wave-destruction",
                "name": "Tree Wave Destruction",
                "skillimage": "https://i.imgur.com/N1okEw0.png",
                "skilldescription": "Edo Tensei Hashirama deals 10 damage to all enemies and grants his team 5 points of permanent destructible defense.",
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
                        "amount": 10,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "edo_tensei_hashirama_tree_wave_defense",
                        "duration": 99,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 5,
                            "mergeNumericAddKeys": [
                                "destructibleDefensePoints"
                            ],
                            "tooltipText": "This character has 5 points of permanent destructible defense from Tree Wave Destruction."
                        }
                    }
                ]
            },
            {
                "id": "edo-tensei-hashirama-tree-strangulation",
                "name": "Tree Strangulation",
                "skillimage": "https://i.imgur.com/A3Xmo68.png",
                "skilldescription": "Edo Tensei Hashirama deals 20 damage to one enemy and stuns their physical and energy skills for 1 turn. During 'A World of Trees', this skill will stun all skills.",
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
                        "statusId": "edo_tensei_hashirama_tree_strangulation_stun_partial",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "missingStatusId": "edo_tensei_hashirama_world_of_trees"
                        },
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "energy",
                                "ninjutsu"
                            ],
                            "tooltipText": "This character's physical and energy skills are stunned by Tree Strangulation.",
                            "turnDurationAnchor": "source_turn"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "edo_tensei_hashirama_tree_strangulation_stun_full",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "statusId": "edo_tensei_hashirama_world_of_trees"
                        },
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "tooltipText": "This character is stunned by Tree Strangulation.",
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            },
            {
                "id": "edo-tensei-hashirama-a-world-of-trees",
                "name": "A World of Trees",
                "skillimage": "https://i.imgur.com/spbtu4f.png",
                "skilldescription": "For 2 turns, all enemies' physical, energy, and strategic skills cost 1 additional random chakra and their cooldowns are increased by 1 turn. During this time, this skill can be used again to grant Edo Tensei Hashirama's team 30 points of permanent destructible defense and to stun all enemies' skills for 1 turn.",
                "energy": [
                    "Bloodline",
                    "Bloodline"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "edo_tensei_hashirama_world_of_trees_defense",
                        "duration": 99,
                        "scope": "all-allies",
                        "condition": {
                            "scope": "self",
                            "statusId": "edo_tensei_hashirama_world_of_trees"
                        },
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 30,
                            "mergeNumericAddKeys": [
                                "destructibleDefensePoints"
                            ],
                            "tooltipText": "This character has 30 points of permanent destructible defense from A World of Trees."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "edo_tensei_hashirama_world_of_trees_stun",
                        "duration": 1,
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "self",
                            "statusId": "edo_tensei_hashirama_world_of_trees"
                        },
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "tooltipText": "This character is stunned by A World of Trees.",
                            "turnDurationAnchor": "source_turn"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "edo_tensei_hashirama_world_of_trees_enemy_cost",
                        "duration": 2,
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "self",
                            "missingStatusId": "edo_tensei_hashirama_world_of_trees"
                        },
                        "metadata": {
                            "harmful": true,
                            "randomCostIncreaseForSkillClasses": {
                                "physical": 1,
                                "energy": 1,
                                "strategic": 1,
                                "ninjutsu": 1
                            },
                            "tooltipText": "This character's physical, energy, and strategic skills cost 1 additional random chakra."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "edo_tensei_hashirama_world_of_trees",
                        "duration": 2,
                        "scope": "self",
                        "condition": {
                            "scope": "self",
                            "missingStatusId": "edo_tensei_hashirama_world_of_trees"
                        },
                        "metadata": {
                            "helpful": true,
                            "usedSkillCooldownPenalty": 1,
                            "tooltipText": "All enemies who use a new skill will have that skill's cooldown increased by 1. Edo Tensei Hashirama can use 'A World of Trees' again for a bonus."
                        }
                    }
                ]
            },
            {
                "id": "edo-tensei-hashirama-deflection",
                "name": "Deflection",
                "skillimage": "https://i.imgur.com/GKhZ1S9.png",
                "skilldescription": "Edo Tensei Hashirama becomes invulnerable for 1 turn.",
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
                        "statusId": "edo_tensei_hashirama_deflection",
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
        "id": "edo-tensei-tobirama",
        "characterId": "edo-tensei-tobirama",
        "name": "Edo Tensei Tobirama",
        "facePicture": "https://i.imgur.com/D1qp4Pu.png",
        "characterdeescription": "The second Hokage of the Hidden Leaf Village; Tobirama, a member of the Senju clan, puts the well being of the village and people above all else. Tobirama is a master of many jutsu, using both ninjutsu and genjutsu to stop his enemies in different ways.",
        "requiredMissionId": "the-resurrection-of-the-second",
        "skills": [
            {
                "id": "edo-tensei-tobirama-water-assault",
                "name": "Water Assault",
                "skillimage": "https://i.imgur.com/fMuYLsW.png",
                "skilldescription": "Edo Tensei Tobirama makes one enemy ignore all helpful effects except energy cost changes for 1 turn and deals 15 damage to them.",
                "energy": [
                    "Ninjutsu",
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "edo_tensei_tobirama_water_assault_seal",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "invulnerableToHelpfulSkills": true,
                            "tooltipText": "This character ignores all helpful effects except energy cost changes.",
                            "turnDurationAnchor": "source_turn"
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "edo-tensei-tobirama-water-colliding-wave",
                "name": "Water Colliding Wave",
                "skillimage": "https://i.imgur.com/rt5NJBN.png",
                "skilldescription": "Edo Tensei Tobirama deals 15 damage to all enemies for 3 turns and stuns their affliction skills each turn. During this time, 'Water Assault' will deal 15 additional damage.",
                "energy": [
                    "Ninjutsu",
                    "Genjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Ninjutsu",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "edo_tensei_tobirama_water_colliding_wave_dot",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "ongoingClass": "action",
                            "cannotUseSkillClasses": [
                                "affliction"
                            ],
                            "tooltipText": "This character takes 15 damage each turn and their affliction skills are stunned."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "edo_tensei_tobirama_water_colliding_wave_buff",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "edo-tensei-tobirama-water-assault": 15
                            },
                            "tooltipText": "Water Assault deals 15 additional damage.",
                            "ongoingClass": "action"
                        }
                    }
                ]
            },
            {
                "id": "edo-tensei-tobirama-bringer-of-darkness",
                "name": "Bringer of Darkness",
                "skillimage": "https://i.imgur.com/Jq7lvi0.png",
                "skilldescription": "Edo Tensei Tobirama makes his team invulnerable to all physical and strategic skills for 1 turn.",
                "energy": [
                    "Genjutsu"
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
                        "statusId": "edo_tensei_tobirama_bringer_of_darkness",
                        "duration": 1,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "invulnerableToSkillClasses": [
                                "physical",
                                "strategic"
                            ],
                            "tooltipText": "This character is invulnerable to physical and strategic skills."
                        }
                    }
                ]
            },
            {
                "id": "edo-tensei-tobirama-water-encampment-wall",
                "name": "Water Encampment Wall",
                "skillimage": "https://i.imgur.com/3rOMjSA.png",
                "skilldescription": "Edo Tensei Tobirama becomes invulnerable for 1 turn.",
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
                        "statusId": "edo_tensei_tobirama_water_encampment_wall",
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
        "id": "sarutobi-hiruzen",
        "characterId": "sarutobi-hiruzen",
        "name": "Sarutobi Hiruzen",
        "facePicture": "https://i.imgur.com/OVXPrec.png",
        "characterdeescription": "The third and most recent Hokage of the Hidden Leaf Village to die; Hiruzen, known as the God of Shinobi was considered to be one of the strongest ninja alive in his prime. While powerful using just his normal jutsu, Hiruzen is able to pull out a trump card when desperation strikes.",
        "requiredMissionId": "the-god-of-the-shinobi",
        "skills": [
            {
                "id": "sarutobi-hiruzen-fire-dragon-flame-bullet",
                "name": "Fire Dragon Flame Bullet",
                "skillimage": "https://i.imgur.com/ljmijF8.png",
                "skilldescription": "Sarutobi Hiruzen deals 30 affliction damage to one enemy. The following turn, that enemy will take 10 affliction damage.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 30,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_fire_dragon_dot",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "tooltipText": "This character will take 10 affliction damage next turn from Fire Dragon Flame Bullet.",
                            "onExpireEffects": [
                                {
                                    "type": "damage",
                                    "amount": 10,
                                    "metadata": {
                                        "afflictionDamage": true
                                    }
                                }
                            ],
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-hiruzen-dead-demon-consuming-seal",
                "name": "Dead Demon Consuming Seal",
                "skillimage": "https://i.imgur.com/HjM3iLD.png",
                "skilldescription": "Permanently, one enemy takes 40 affliction damage, is stunned and cannot reduce damage or become invulnerable each turn. Sarutobi Hiruzen himself takes 20 affliction damage and is stunned each turn. This skill cannot be removed or ignored and will end when Sarutobi Hiruzen dies.",
                "energy": [
                    "Random",
                    "Random",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 40,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "self",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_dead_demon_seal_enemy",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "action",
                            "ignoreOngoingSourceStun": true,
                            "afflictionDamage": true,
                            "cannotUseSkills": true,
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "cannotBeCleansed": true,
                            "turnEndDamage": 40,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "This character takes 40 affliction damage each turn, is stunned, and cannot reduce damage or become invulnerable. This effect cannot be removed or ignored and ends if Sarutobi Hiruzen dies."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_dead_demon_seal_self",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "action",
                            "ignoreOngoingSourceStun": true,
                            "afflictionDamage": true,
                            "cannotUseSkills": true,
                            "cannotBeCleansed": true,
                            "turnEndDamage": 20,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "Sarutobi Hiruzen takes 20 affliction damage each turn and is stunned."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-hiruzen-major-summoning-enma",
                "name": "Major Summoning: Enma",
                "skillimage": "https://i.imgur.com/O3lc03n.png",
                "skilldescription": "Sarutobi Hiruzen and his team become invulnerable for 1 turn. For the rest of the game, Sarutobi Hiruzen will deal 5 damage to all enemies each turn, Sarutobi Hiruzen's team will gain 5 points of damage reduction, and this skill will be replaced by 'Adamantine Prison Wall'. This skill will end if Sarutobi Hiruzen dies.",
                "energy": [
                    "Taijutsu",
                    "Ninjutsu",
                    "Genjutsu"
                ],
                "target": "all-allies",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_enma_invuln",
                        "duration": 1,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_enma_dot",
                        "duration": 99,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "action",
                            "turnEndDamage": 5,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "This character takes 5 damage each turn from Major Summoning: Enma."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_enma_dr",
                        "duration": 99,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "damageReductionFlat": 5,
                            "tooltipText": "This character has 5 points of damage reduction from Major Summoning: Enma."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_enma_replace",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "skillReplacements": {
                                "sarutobi-hiruzen-major-summoning-enma": "sarutobi-hiruzen-adamantine-prison-wall"
                            },
                            "tooltipText": "Major Summoning: Enma is replaced by Adamantine Prison Wall."
                        }
                    }
                ]
            },
            {
                "id": "sarutobi-hiruzen-earth-style-wall",
                "name": "Earth-Style Wall",
                "skillimage": "https://i.imgur.com/w8Zg0Py.png",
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
                        "statusId": "sarutobi_hiruzen_earth_style_wall",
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
                "id": "sarutobi-hiruzen-adamantine-prison-wall",
                "name": "Adamantine Prison Wall",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/O3lc03n.png",
                "skilldescription": "For 1 turn, Sarutobi Hiruzen and his team will gain 20 points of unpierceable damage reduction and they cannot be killed.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "all-allies",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "sarutobi_hiruzen_adamantine_wall",
                        "duration": 1,
                        "scope": "all-allies",
                        "metadata": {
                            "helpful": true,
                            "unpierceableDamageReductionFlat": 20,
                            "minimumHp": 1,
                            "tooltipText": "This character has 20 points of unpierceable damage reduction and cannot be killed."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "kyuubi-naruto",
        "characterId": "kyuubi-naruto",
        "name": "Kyuubi Naruto",
        "facePicture": "https://i.imgur.com/hOCQuU9.png",
        "characterdeescription": "Naruto's anger and desperation has forced the Kyuubi's chakra to come up to the surface, changing Naruto into a single-minded beast with a nearly endless amount of chakra. With the Kyuubi chakra around Naruto, he is able to unleash powerful waves of raw chakra to endow his power further, or gather it back to guard and heal him.",
        "requiredMissionId": "the-rise-of-a-jinchuuriki",
        "skills": [
            {
                "id": "kyuubi-naruto-kyuubi-rasengan",
                "name": "Kyuubi Rasengan",
                "skillimage": "https://i.imgur.com/X6CF3vc.png",
                "skilldescription": "Kyuubi Naruto deals 35 damage to one enemy and stuns them for 1 turn. Kyuubi Naruto will take 5 affliction damage.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Ninjutsu",
                    "Instant",
                    "Affliction"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 35,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kyuubi_naruto_rasengan_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "tooltipText": "This character is stunned.",
                            "turnDurationAnchor": "source_turn"
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "self",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    }
                ]
            },
            {
                "id": "kyuubi-naruto-kyuubi-rage",
                "name": "Kyuubi Rage",
                "skillimage": "https://i.imgur.com/wAfz5KW.png",
                "skilldescription": "Kyuubi Naruto deals 15 damage to all enemies for 3 turns. During this time, 'Kyuubi Rasengan' will deal 10 additional damage. 'Kyuubi Chakra' may not be used during this time.",
                "energy": [
                    "Taijutsu",
                    "Bloodline"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 3,
                "actorCondition": {
                    "missingStatusId": "kyuubi_naruto_chakra_buff"
                },
                "classes": [
                    "Ninjutsu",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kyuubi_naruto_rage_dot",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "This character takes 15 damage each turn from Kyuubi Rage.",
                            "ongoingClass": "action"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kyuubi_naruto_rage_buff",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "kyuubi-naruto-kyuubi-rasengan": 10
                            },
                            "tooltipText": "Kyuubi Rasengan deals 10 additional damage. Kyuubi Chakra cannot be used.",
                            "ongoingClass": "action"
                        }
                    }
                ]
            },
            {
                "id": "kyuubi-naruto-kyuubi-chakra",
                "name": "Kyuubi Chakra",
                "skillimage": "https://i.imgur.com/LazNndR.png",
                "skilldescription": "Kyuubi Naruto heals himself for 15 health each turn for 5 turns. During this time, Kyuubi Naruto will gain 15 points of damage reduction and 'Kyuubi Rasengan' will deal 5 less damage. 'Kyuubi Rage' may not be used during this time.",
                "energy": [
                    "Bloodline",
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 5,
                "actorCondition": {
                    "missingStatusId": "kyuubi_naruto_rage_buff"
                },
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kyuubi_naruto_chakra_buff",
                        "duration": 5,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "turnEndHealFlat": 15,
                            "damageReductionFlat": 15,
                            "skillDamageBonuses": {
                                "kyuubi-naruto-kyuubi-rasengan": -5
                            },
                            "tooltipText": "Kyuubi Naruto heals 15 health each turn, has 15 points of damage reduction, and Kyuubi Rasengan deals 5 less damage. Kyuubi Rage cannot be used."
                        }
                    }
                ]
            },
            {
                "id": "kyuubi-naruto-kyuubi-dodge",
                "name": "Kyuubi Dodge",
                "skillimage": "https://i.imgur.com/4ZFrdfW.png",
                "skilldescription": "Kyuubi Naruto becomes invulnerable for 1 turn.",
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
                        "statusId": "kyuubi_naruto_dodge",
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
        "id": "cursed-seal-lv1-sasuke",
        "characterId": "cursed-seal-lv1-sasuke",
        "name": "Cursed Seal Lv1 Sasuke",
        "facePicture": "https://i.imgur.com/9KgJEk8.png",
        "characterdeescription": "Sasuke is pushed into his maximum during the Chuunin Exams and ends awakening his Cursed Seal to fight the Sound Genin and save Sakura. Sasuke is not in full control of the seal yet, but his anger and power were already raised a lot. ORIGINAL DESIGN: TheDarkLegend",
        "requiredMissionId": "dark-enhancing",
        "skills": [
            {
                "id": "cursed-seal-lv1-sasuke-silent-blow",
                "name": "Silent Blow",
                "skillimage": "https://i.imgur.com/CDW4x4g.png",
                "skilldescription": "Cursed Seal Lv1 Sasuke deals 25 damage to one enemy. The following turn, Cursed Seal Lv1 Sasuke's skills will deal 5 additional damage.",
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
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "cursed_seal_lv1_sasuke_silent_blow_delay",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "This character's skills will deal 5 additional damage next turn.",
                            "onExpireEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "cursed_seal_lv1_sasuke_silent_blow_buff",
                                    "duration": 1,
                                    "metadata": {
                                        "helpful": true,
                                        "damageBonusFlat": 5,
                                        "tooltipText": "This character's skills deal 5 additional damage."
                                    }
                                }
                            ]
                        }
                    }
                ]
            },
            {
                "id": "cursed-seal-lv1-sasuke-cursed-chidori",
                "name": "Cursed Chidori",
                "skillimage": "https://i.imgur.com/ApGd3KB.png",
                "skilldescription": "Cursed Seal Lv1 Sasuke deals 25 piercing damage to one enemy. The following turn, Cursed Seal Lv1 Sasuke's skills will deal 5 additional damage.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Ninjutsu",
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
                        "statusId": "cursed_seal_lv1_sasuke_cursed_chidori_delay",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "This character's skills will deal 5 additional damage next turn.",
                            "onExpireEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "cursed_seal_lv1_sasuke_cursed_chidori_buff",
                                    "duration": 1,
                                    "metadata": {
                                        "helpful": true,
                                        "damageBonusFlat": 5,
                                        "tooltipText": "This character's skills deal 5 additional damage."
                                    }
                                }
                            ]
                        }
                    }
                ]
            },
            {
                "id": "cursed-seal-lv1-sasuke-cursed-sharingan",
                "name": "Cursed Sharingan",
                "skillimage": "https://i.imgur.com/QKXCpCn.png",
                "skilldescription": "For 3 turns, Cursed Seal Lv1 Sasuke gains 10 points of damage reduction and targets all enemies. If they use a new harmful skill, they will take 10 additional physical and chakra damage for 1 turn. This skill cannot be countered and ends if Cursed Seal Lv1 Sasuke dies.",
                "energy": [
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 3,
                "cannotBeCountered": true,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "cursed_seal_lv1_sasuke_cursed_sharingan_dr",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 10,
                            "tooltipText": "This character has 10 points of damage reduction."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "cursed_seal_lv1_sasuke_cursed_sharingan_trap",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "hideTooltipFromEnemy": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterStatusId": "cursed_seal_lv1_sasuke_cursed_sharingan_vulnerability",
                            "counterStatusDuration": 1,
                            "counterStatusMetadata": {
                                "harmful": true,
                                "damageTakenBonusBySkillClass": {
                                    "physical": 10,
                                    "energy": 10
                                },
                                "tooltipText": "This character takes 10 additional physical and chakra damage."
                            },
                            "tooltipText": "If this character uses a new harmful skill, they will take 10 additional physical and chakra damage."
                        }
                    }
                ]
            },
            {
                "id": "cursed-seal-lv1-sasuke-dark-aura",
                "name": "Dark Aura",
                "skillimage": "https://i.imgur.com/WQWQgc5.png",
                "skilldescription": "Cursed Seal Lv1 Sasuke becomes invulnerable for 1 turn.",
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
                        "statusId": "cursed_seal_lv1_sasuke_dark_aura",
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
        "id": "cursed-seal-sasuke",
        "characterId": "cursed-seal-sasuke",
        "name": "Cursed Seal Sasuke",
        "facePicture": "https://i.imgur.com/h62tBoY.png",
        "characterdeescription": "Having gotten used to the Cursed Seal, Sasuke is able to draw Orochimaru's vile chakra through it, becoming a twisted hideous version of himself, but also getting stronger and faster. With the Cursed Seal, Sasuke's powers have exponentially increased, allowing him to pierce or trap enemies with his dark chakra.",
        "requiredMissionId": "descent-into-darkness",
        "skills": [
            {
                "id": "cursed-seal-sasuke-corrupt-chidori",
                "name": "Corrupt Chidori",
                "skillimage": "https://i.imgur.com/JuEWNgD.png",
                "skilldescription": "Cursed Seal Sasuke deals 45 damage to one enemy, reducing their non-affliction damage by 20 for 2 turns.",
                "energy": [
                    "Ninjutsu",
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 45,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "cursed_seal_sasuke_corrupt_chidori_debuff",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "nonAfflictionDamageDebuffFlat": 20,
                            "tooltipText": "This character deals 20 less non-affliction damage."
                        }
                    }
                ]
            },
            {
                "id": "cursed-seal-sasuke-dark-void",
                "name": "Dark Void",
                "skillimage": "https://i.imgur.com/ybMA3WL.png",
                "skilldescription": "Cursed Seal Sasuke stuns one enemy for 2 turns, makes them invulnerable to harmful skills for 1 turn and invulnerable to helpful skills for 2 turns. When this skill ends, this enemy will take 55 damage. This skill will end if Cursed Seal Sasuke dies.",
                "energy": [
                    "Ninjutsu",
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 5,
                "classes": [
                    "Strategic",
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "cursed_seal_sasuke_dark_void_stun",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "invulnerableToHelpfulSkills": true,
                            "tooltipText": "This character is stunned, invulnerable to helpful skills, and will take 55 damage when this ends.",
                            "onExpireEffects": [
                                {
                                    "type": "damage",
                                    "amount": 55
                                }
                            ]
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "cursed_seal_sasuke_dark_void_invuln_harmful",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "invulnerableToHarmfulEffects": true,
                            "tooltipText": "This character is invulnerable to harmful skills.",
                            "turnDurationAnchor": "source_turn"
                        }
                    }
                ]
            },
            {
                "id": "cursed-seal-sasuke-cursed-seal",
                "name": "Cursed Seal",
                "skillimage": "https://i.imgur.com/0Fk3SCs.png",
                "skilldescription": "Cursed Seal Sasuke becomes invulnerable for 1 turn and takes 15 affliction damage that cannot kill him. For 1 turn, 'Corrupt Chidori' will cost 1 random energy instead and 'Dark Void' will cost 2 random energies instead. For 2 turns, Cursed Seal Sasuke will ignore healing effects.",
                "energy": [
                    "Bloodline"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant",
                    "Affliction"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "cursed_seal_sasuke_cursed_seal_floor",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "minimumHp": 1,
                            "tooltipText": "This character cannot be killed."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "cursed_seal_sasuke_cursed_seal_invuln",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "self",
                        "metadata": {
                            "afflictionDamage": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "cursed_seal_sasuke_cursed_seal_cost",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillCostOverridesBySkillId": {
                                "cursed-seal-sasuke-corrupt-chidori": {
                                    "energy": [
                                        "Random"
                                    ]
                                },
                                "cursed-seal-sasuke-dark-void": {
                                    "energy": [
                                        "Random",
                                        "Random"
                                    ]
                                }
                            },
                            "tooltipText": "Corrupt Chidori costs 1 random chakra and Dark Void costs 2 random chakra."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "cursed_seal_sasuke_cursed_seal_no_heal",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "harmful": true,
                            "healReceivedMultiplier": 0,
                            "tooltipText": "This character ignores healing effects."
                        }
                    }
                ]
            },
            {
                "id": "cursed-seal-sasuke-sharingan-evasion",
                "name": "Sharingan Evasion",
                "skillimage": "https://i.imgur.com/gz8961h.png",
                "skilldescription": "Cursed Seal Sasuke becomes invulnerable for 1 turn.",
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
                        "statusId": "cursed_seal_sasuke_sharingan_evasion",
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
        "id": "butterfly-chouji",
        "characterId": "butterfly-chouji",
        "name": "Butterfly Chouji",
        "facePicture": "https://i.imgur.com/UoRyA7v.png",
        "characterdeescription": "Chouji has evolved into butterfly mode by consuming all three akimichi's coloured pills, gaining incredible speed and strenght at the cost of rapid weight loss. ORIGINAL DESIGN: AnteMito",
        "requiredMissionId": "chouji-awakens",
        "skills": [
            {
                "id": "butterfly-chouji-chakra-wings",
                "name": "Chakra Wings",
                "skillimage": "https://i.imgur.com/4J4U6wU.png",
                "skilldescription": "Butterfly Chouji gains 10 points of damage reduction and 10 points of destructible defense. He will take 5 affliction damage each turn. Butterfly Chouji can use his other skills while this is active. Butterfly Chouji's skills will deal 5 additional damage every turn with a max of 10 stacks. This skill may be used once and is permanent. This skill cannot be removed.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "actorCondition": {
                    "missingStatusId": "butterfly_chouji_chakra_wings_active"
                },
                "classes": [
                    "Strategic",
                    "Instant",
                    "Affliction"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "butterfly_chouji_chakra_wings_active",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "cannotBeCleansed": true,
                            "damageReductionFlat": 10,
                            "destructibleDefensePoints": 10,
                            "afflictionDamage": true,
                            "turnEndDamage": 5,
                            "turnEndTrigger": "source_turn",
                            "damageBonusFlat": 5,
                            "growPerTurn": [
                                {
                                    "key": "damageBonusFlat",
                                    "amount": 5,
                                    "max": 50
                                }
                            ],
                            "tooltipText": "Butterfly Chouji has 10 points of damage reduction and 10 points of destructible defense.\nButterfly Chouji takes 5 affliction damage each turn.\nButterfly Chouji's skills deal 5 additional damage, increasing by 5 each turn up to 50 additional damage."
                        }
                    }
                ]
            },
            {
                "id": "butterfly-chouji-butterfly-bullet-bombing",
                "name": "Butterfly Bullet Bombing",
                "skillimage": "https://i.imgur.com/Icq6uAf.png",
                "skilldescription": "Butterfly Chouji targets one enemy, destroying all destructible defense that target has and then dealing 20 damage to them. This skill cannot be countered and can only be used during 'Chakra Wings'.",
                "energy": [
                    "Taijutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "cannotBeCountered": true,
                "actorCondition": {
                    "statusId": "butterfly_chouji_chakra_wings_active"
                },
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
                        "amount": 20,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "butterfly-chouji-enemy-immobilization",
                "name": "Enemy Immobilization",
                "skillimage": "https://i.imgur.com/yGZ8NW9.png",
                "skilldescription": "Butterfly Chouji deals 5 damage to one enemy. For 1 turn, that enemy's skills will be stunned and Butterfly Chouji will ignore enemy stun effects. This skill may only be used during 'Chakra Wings'.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "actorCondition": {
                    "statusId": "butterfly_chouji_chakra_wings_active"
                },
                "classes": [
                    "Physical",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "butterfly_chouji_enemy_immobilization_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkills": true,
                            "tooltipText": "This character is stunned.",
                            "ongoingClass": "control",
                            "turnDurationAnchor": "source_turn"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "butterfly_chouji_enemy_immobilization_self",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "stunImmune": true,
                            "tooltipText": "This character ignores stun effects.",
                            "ongoingClass": "control"
                        }
                    }
                ]
            },
            {
                "id": "butterfly-chouji-effortless-block",
                "name": "Effortless Block",
                "skillimage": "https://i.imgur.com/csCBOSU.png",
                "skilldescription": "Butterfly Chouji becomes invulnerable for 1 turn.",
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
                        "statusId": "butterfly_chouji_effortless_block",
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
        "id": "drunken-lee",
        "characterId": "drunken-lee",
        "name": "Drunken Lee",
        "facePicture": "https://i.imgur.com/gLFtzf2.png",
        "characterdeescription": "Having accidentally drank sake, Lee's hidden Drunken Fist powers have awakened, completely changing his fighting style. While drunk, Lee attacks randomly, but is harder to stop the more he keeps fighting.",
        "requiredMissionId": "the-drunken-master",
        "skills": [
            {
                "id": "drunken-lee-unpredictable-assault",
                "name": "Unpredictable Assault",
                "skillimage": "https://i.imgur.com/IWFEmKO.png",
                "skilldescription": "Drunken Lee deals 20 damage to a random enemy. This skill cannot be countered. Each time this skill is used, it will deal 5 additional damage.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "cannotBeCountered": true,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "random-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "drunken_lee_unpredictable_assault_stacks",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "drunken-lee-unpredictable-assault": 5
                            },
                            "mergeObjectNumericAddKeys": [
                                "skillDamageBonuses"
                            ],
                            "tooltipText": "Unpredictable Assault deals 5 additional damage. This effect stacks each time Unpredictable Assault is used."
                        }
                    }
                ]
            },
            {
                "id": "drunken-lee-drunken-counter",
                "name": "Drunken Counter",
                "skillimage": "https://i.imgur.com/UTArdyQ.png",
                "skilldescription": "Drunken Lee targets himself or an ally. For 1 turn, the first harmful non-strategic skill used on the target will be countered for 20 damage. This skill is invisible.",
                "energy": [
                    "Random"
                ],
                "target": "self-or-single-ally",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "drunken_lee_drunken_counter",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "hideTooltipFromEnemy": true,
                            "triggerOnEnemyHarmfulNonStrategic": true,
                            "counterCancelsSkill": true,
                            "counterDamage": 20,
                            "tooltipText": "The first non-strategic skill used on this character will be countered and the attacker will take 20 damage."
                        }
                    }
                ]
            },
            {
                "id": "drunken-lee-drunken-fist",
                "name": "Drunken Fist",
                "skillimage": "https://i.imgur.com/sJakDhe.png",
                "skilldescription": "Drunken Lee deals 15 damage to one enemy for 3 turns. The following 3 turns, Drunken Lee will ignore all enemy stun effects, and 'Unpredictable Assault' will deal 5 additional damage.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "drunken_lee_drunken_fist_dot",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "tooltipText": "This character takes 15 damage each turn from Drunken Fist.",
                            "ongoingClass": "action"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "drunken_lee_drunken_fist_self",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "stunImmune": true,
                            "skillDamageBonuses": {
                                "drunken-lee-unpredictable-assault": 5
                            },
                            "tooltipText": "This character ignores enemy stun effects. Unpredictable Assault deals 5 additional damage.",
                            "ongoingClass": "action"
                        }
                    }
                ]
            },
            {
                "id": "drunken-lee-drunken-leap",
                "name": "Drunken Leap",
                "skillimage": "https://i.imgur.com/rXB5r9a.png",
                "skilldescription": "Drunken Lee becomes invulnerable for 1 turn.",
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
                        "statusId": "drunken_lee_drunken_leap",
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
        "id": "shukaku-gaara",
        "characterId": "shukaku-gaara",
        "name": "Shukaku Gaara",
        "facePicture": "https://i.imgur.com/tNBIXfI.png",
        "characterdeescription": "Having lived inside him the whole time, Shukaku is one of the nine tailed beasts and is very eager to escape and cause chaos to the world. While Shukaku slowly takes over Gaara, his own power increases, allowing him to demolish his foes with powerful sand attacks.",
        "requiredMissionId": "the-beast-inside",
        "skills": [
            {
                "id": "shukaku-gaara-sand-claw",
                "name": "Sand Claw",
                "skillimage": "https://i.imgur.com/SBibatM.png",
                "skilldescription": "Shukaku Gaara deals 30 damage to one enemy and gains 10 points of permanent destructible defense.",
                "energy": [
                    "Bloodline",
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
                        "statusId": "shukaku_gaara_sand_claw_defense",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 10,
                            "mergeNumericAddKeys": [
                                "destructibleDefensePoints"
                            ],
                            "tooltipText": "This character has 10 points of permanent destructible defense from Sand Claw."
                        }
                    }
                ]
            },
            {
                "id": "shukaku-gaara-constricting-sand-prison",
                "name": "Constricting Sand Prison",
                "skillimage": "https://i.imgur.com/RlM6KsX.png",
                "skilldescription": "Shukaku Gaara deals 10 damage to one enemy each turn. The first harmful skill that this enemy uses will be countered, and this skill will end.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "shukaku_gaara_constricting_sand_prison",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 10,
                            "turnEndTrigger": "source_turn",
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterCancelsSkill": true,
                            "tooltipText": "This character takes 10 damage each turn. The first skill they use will be countered, ending this effect."
                        }
                    }
                ]
            },
            {
                "id": "shukaku-gaara-sand-transformation",
                "name": "Sand Transformation",
                "skillimage": "https://i.imgur.com/yy4K7qp.png",
                "skilldescription": "Shukaku Gaara will gain 10 points of destructible defense each turn for 4 turns. When this skill ends, for 3 turns 'Sand Claw' will cost 1 less random energy and 'Constricting Sand Prison' and 'Sand Transformation' will be replaced.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 6,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "shukaku_gaara_sand_transformation",
                        "duration": 4,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 10,
                            "mergeNumericAddKeys": [
                                "destructibleDefensePoints"
                            ],
                            "growPerTurn": [
                                {
                                    "key": "destructibleDefensePoints",
                                    "amount": 10,
                                    "max": 40
                                }
                            ],
                            "tooltipText": "This character has 10 points of destructible defense from Sand Transformation. This grows by 10 each turn, up to 40.",
                            "onExpireEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "shukaku_gaara_sand_transformation_followup",
                                    "duration": 3,
                                    "metadata": {
                                        "helpful": true,
                                        "skillCostOverridesBySkillId": {
                                            "shukaku-gaara-sand-claw": {
                                                "energy": [
                                                    "Random"
                                                ]
                                            }
                                        },
                                        "skillReplacements": {
                                            "shukaku-gaara-constricting-sand-prison": "shukaku-gaara-drilling-air-bullet",
                                            "shukaku-gaara-sand-transformation": "shukaku-gaara-true-awakening"
                                        },
                                        "tooltipText": "Sand Claw costs 1 less random chakra. Constricting Sand Prison is replaced by Drilling Air Bullet and Sand Transformation is replaced by True Awakening."
                                    }
                                }
                            ]
                        }
                    }
                ]
            },
            {
                "id": "shukaku-gaara-thick-sand-coat",
                "name": "Thick Sand Coat",
                "skillimage": "https://i.imgur.com/1zFEDxZ.png",
                "skilldescription": "Shukaku Gaara becomes invulnerable for 1 turn.",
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
                        "statusId": "shukaku_gaara_thick_sand_coat",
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
                "id": "shukaku-gaara-drilling-air-bullet",
                "name": "Drilling Air Bullet",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/1zFEDxZ.png",
                "skilldescription": "Shukaku Gaara deals 60 damage to one enemy.",
                "energy": [
                    "Bloodline",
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
                        "type": "damage",
                        "amount": 60,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "shukaku-gaara-true-awakening",
                "name": "True Awakening",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/tNBIXfI.png",
                "skilldescription": "The following turn, 'Sand Claw' and 'Drilling Air Bullet' will deal double damage.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "shukaku_gaara_true_awakening_delay",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "Sand Claw will deal 30 additional damage and Drilling Air Bullet will deal 60 additional damage next turn.",
                            "onExpireEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "shukaku_gaara_true_awakening_double",
                                    "duration": 1,
                                    "metadata": {
                                        "helpful": true,
                                        "skillDamageBonuses": {
                                            "shukaku-gaara-sand-claw": 30,
                                            "shukaku-gaara-drilling-air-bullet": 60
                                        },
                                        "tooltipText": "Sand Claw deals 30 additional damage and Drilling Air Bullet deals 60 additional damage."
                                    }
                                }
                            ]
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "rehabilitated-gaara",
        "characterId": "rehabilitated-gaara",
        "name": "Rehabilitated Gaara",
        "facePicture": "https://i.imgur.com/bF8DLyH.png",
        "characterdeescription": "After his fateful encounter with Naruto, Gaara has left behind his murderous ways, and has instead rehabilitated. Gaara has honed his abilities to shape and craft his sand, allowing him to create giant waves of sand or quicksand traps.",
        "requiredMissionId": "the-redemption-of-gaara",
        "skills": [
            {
                "id": "rehabilitated-gaara-sand-mastery",
                "name": "Sand Mastery",
                "skillimage": "https://i.imgur.com/q60UfkP.png",
                "skilldescription": "Rehabilitated Gaara deals 15 damage to one enemy for 3 turns and gains 35 points of permanent destructible defense. This skill does not stack and will re-apply itself.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "single-enemy",
                "actorCondition": {
                    "missingStatusId": "rehabilitated_gaara_sand_mastery_defense"
                },
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "rehabilitated_gaara_sand_mastery_dot",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 15 damage from Sand Mastery."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rehabilitated_gaara_sand_mastery_defense",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 35,
                            "tooltipText": "Rehabilitated Gaara has 35 points of permanent destructible defense from Sand Mastery.",
                            "ongoingClass": "action"
                        }
                    }
                ]
            },
            {
                "id": "rehabilitated-gaara-prison-sand-burial",
                "name": "Prison Sand Burial",
                "skillimage": "https://i.imgur.com/WoNpe2N.png",
                "skilldescription": "For 1 turn, all enemies' non-strategic skills will have their costs increased by 1 random energy. Afterwards, this skill will be replaced by 'Desert Imperial Funeral' for 1 turn.",
                "energy": [
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "rehabilitated_gaara_prison_sand_burial",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "randomCostIncreaseForSkillClasses": {
                                "physical": 1,
                                "energy": 1,
                                "mental": 1,
                                "affliction": 1,
                                "ninjutsu": 1
                            },
                            "tooltipText": "This character's non-strategic skills cost 1 additional random chakra.",
                            "turnDurationAnchor": "source_turn"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rehabilitated_gaara_prison_sand_burial_ready",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "rehabilitated-gaara-prison-sand-burial": "rehabilitated-gaara-desert-imperial-funeral"
                            },
                            "tooltipText": "Prison Sand Burial is replaced by Desert Imperial Funeral."
                        }
                    }
                ]
            },
            {
                "id": "rehabilitated-gaara-quicksand-waterfall-flow",
                "name": "Quicksand Waterfall Flow",
                "skillimage": "https://i.imgur.com/fFk2WGR.png",
                "skilldescription": "Rehabilitated Gaara deals 15 damage to all enemies for 4 turns.",
                "energy": [
                    "Bloodline",
                    "Ninjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "rehabilitated_gaara_quicksand_dot",
                        "duration": 4,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 15 damage from Quicksand Waterfall Flow."
                        }
                    }
                ]
            },
            {
                "id": "rehabilitated-gaara-shield-of-shukaku",
                "name": "Shield of Shukaku",
                "skillimage": "https://i.imgur.com/Kr87iAU.png",
                "skilldescription": "Rehabilitated Gaara becomes invulnerable for 1 turn.",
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
                        "statusId": "rehabilitated_gaara_shield_of_shukaku",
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
                "id": "rehabilitated-gaara-desert-imperial-funeral",
                "name": "Desert Imperial Funeral",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/WoNpe2N.png",
                "skilldescription": "Rehabilitated Gaara targets all enemies affected by 'Prison Sand Burial', destroying their destructible defense then dealing 40 piercing damage to them.",
                "energy": [
                    "Bloodline",
                    "Ninjutsu"
                ],
                "target": "all-enemy",
                "targetCondition": {
                    "statusId": "rehabilitated_gaara_prison_sand_burial"
                },
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "destroy_destructible_defense",
                        "scope": "all-enemy"
                    },
                    {
                        "type": "damage",
                        "amount": 40,
                        "scope": "all-enemy",
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "hoshigaki-kisame",
        "characterId": "hoshigaki-kisame",
        "name": "Hoshigaki Kisame",
        "facePicture": "https://i.imgur.com/tij8Nxm.png",
        "characterdeescription": "Formerly one of the Seven Swordsmen of the Mist Village, Kisame is an S-Rank missing ninja that is now a member of Akatsuki, having been partnered with Uchiha Itachi. Using his powerful, and ominous sword, mixed with his powerful water based ninjutsu, Kisame can disable enemies in every manner of way.",
        "requiredMissionId": "s-rank-criminal-kisame",
        "skills": [
            {
                "id": "hoshigaki-kisame-samehada-slash",
                "name": "Samehada Slash",
                "skillimage": "https://i.imgur.com/Knwkie7.png",
                "skilldescription": "Hoshigaki Kisame deals 20 damage to one enemy and stuns their energy, mental, and strategic skills for 1 turn.",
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
                        "statusId": "hoshigaki_kisame_samehada_slash_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "cannotUseSkillClasses": [
                                "energy",
                                "mental",
                                "strategic",
                                "ninjutsu"
                            ],
                            "tooltipText": "This character's energy, mental, and strategic skills are stunned."
                        }
                    }
                ]
            },
            {
                "id": "hoshigaki-kisame-samehada-shred",
                "name": "Samehada Shred",
                "skillimage": "https://i.imgur.com/PC7su7O.png",
                "skilldescription": "Hoshigaki Kisame deals 15 damage to one enemy for 2 turns, stealing 1 random non-bloodline energy from them each turn.",
                "energy": [
                    "Taijutsu",
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "hoshigaki_kisame_samehada_shred_dot",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "turnEndDrainNonBloodlineToSource": 1,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 15 damage each turn and loses 1 random non-bloodline chakra to Hoshigaki Kisame from Samehada Shred."
                        }
                    }
                ]
            },
            {
                "id": "hoshigaki-kisame-water-shark-projectile",
                "name": "Water Shark Projectile",
                "skillimage": "https://i.imgur.com/Cvpp0VQ.png",
                "skilldescription": "Hoshigaki Kisame deals 20 damage to one enemy and stuns their physical, affliction, and strategic skills for 1 turn.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Ninjutsu",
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
                        "statusId": "hoshigaki_kisame_water_shark_projectile_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "cannotUseSkillClasses": [
                                "physical",
                                "affliction",
                                "strategic"
                            ],
                            "tooltipText": "This character's physical, affliction, and strategic skills are stunned."
                        }
                    }
                ]
            },
            {
                "id": "hoshigaki-kisame-samehada-scale-block",
                "name": "Samehada Scale Block",
                "skillimage": "https://i.imgur.com/mSXuepK.png",
                "skilldescription": "Hoshigaki Kisame becomes invulnerable for 1 turn.",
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
                        "statusId": "hoshigaki_kisame_samehada_scale_block",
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
        "id": "uchiha-itachi",
        "characterId": "uchiha-itachi",
        "name": "Uchiha Itachi",
        "facePicture": "https://i.imgur.com/KOjV2Qf.png",
        "characterdeescription": "The only other surviving Uchiha, Itachi is a master of doujutsu, an S-Rank missing nin, and a member of Akatsuki, having been partnered with Hoshigaki Kisame. Despite being powerful, Itachi is slowly going blind, making his abilities weaker, but when Itachi activates his Sharingan he becomes an unstoppable force of pure power.",
        "requiredMissionId": "s-rank-criminal-itachi",
        "skills": [
            {
                "id": "uchiha-itachi-mangekyou-sharingan",
                "name": "Mangekyou Sharingan",
                "skillimage": "https://i.imgur.com/5jjNw5f.png",
                "maxUses": 1,
                "skilldescription": "For the rest of the game, Uchiha Itachi becomes invulnerable to non-strategic skills, enhances 'Amaterasu' and 'Tsukuyomi', increases their cooldowns by 2 turns, and doubles their costs. During this time, Uchiha Itachi will take 15 affliction damage each turn and ignore healing effects and this skill cannot be used again.",
                "energy": [
                    "Bloodline"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant",
                    "Affliction"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_itachi_mangekyou_sharingan",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerableToSkillClasses": [
                                "physical",
                                "energy",
                                "mental",
                                "affliction"
                            ],
                            "skillCostOverridesBySkillId": {
                                "uchiha-itachi-amaterasu": {
                                    "energy": [
                                        "Ninjutsu",
                                        "Ninjutsu"
                                    ]
                                },
                                "uchiha-itachi-tsukuyomi": {
                                    "energy": [
                                        "Genjutsu",
                                        "Genjutsu"
                                    ]
                                }
                            },
                            "skillCooldownIncreaseBySkillId": {
                                "uchiha-itachi-amaterasu": 2,
                                "uchiha-itachi-tsukuyomi": 2
                            },
                            "skillTargetOverrides": {
                                "uchiha-itachi-amaterasu": "all-enemy"
                            },
                            "skillDurationBonuses": {
                                "uchiha-itachi-tsukuyomi": 2
                            },
                            "tooltipText": "Uchiha Itachi is invulnerable to non-strategic skills. Amaterasu and Tsukuyomi are enhanced: double cost and +2 cooldowns."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_itachi_mangekyou_sharingan_toll",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 15,
                            "afflictionDamage": true,
                            "healReceivedMultiplier": 0,
                            "tooltipText": "Uchiha Itachi takes 15 affliction damage each turn and ignores healing effects."
                        }
                    }
                ]
            },
            {
                "id": "uchiha-itachi-amaterasu",
                "name": "Amaterasu",
                "skillimage": "https://i.imgur.com/XbFWWxp.png",
                "skilldescription": "Uchiha Itachi deals 15 affliction damage to one enemy, who will take 5 affliction damage each following turn. If used during 'Mangekyou Sharingan', this skill will target all enemies and deal double damage.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Affliction",
                    "Instant"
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
                        "statusId": "uchiha_itachi_amaterasu_dot",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 5,
                            "afflictionDamage": true,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "tooltipText": "This character takes 5 affliction damage each turn from Amaterasu."
                        }
                    }
                ]
            },
            {
                "id": "uchiha-itachi-tsukuyomi",
                "name": "Tsukuyomi",
                "skillimage": "https://i.imgur.com/EmcZEZB.png",
                "skilldescription": "Uchiha Itachi deals 20 damage to one enemy and stuns them for 1 turn. If used during 'Mangekyou Sharingan', this skill will last 3 turns.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Mental",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uchiha_itachi_tsukuyomi_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "cannotUseSkills": true,
                            "tooltipText": "This character is stunned by Tsukuyomi.",
                            "ongoingClass": "control"
                        }
                    }
                ]
            },
            {
                "id": "uchiha-itachi-sharingan-insight",
                "name": "Sharingan Insight",
                "skillimage": "https://i.imgur.com/u3zgHCh.png",
                "skilldescription": "Uchiha Itachi becomes invulnerable for 1 turn.",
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
                        "statusId": "uchiha_itachi_sharingan_insight",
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
        "id": "rokushou-aoi",
        "characterId": "rokushou-aoi",
        "name": "Rokushou Aoi",
        "facePicture": "https://i.imgur.com/XtzW95D.png",
        "characterdeescription": "Aoi is a jounin from the Hidden Rain Village and a missing-nin from the Hidden Leaf Village. A former instructor in the Hidden Leaf, he tricked Idate to steal the legendary Sword of the Thunder God, which had once belonged to Senju Tobirama, the Second Hokage. ORIGINAL DESIGN: Liann",
        "requiredMissionId": "the-theft-plan",
        "skills": [
            {
                "id": "rokushou-aoi-senbon-shower",
                "name": "Senbon Shower",
                "skillimage": "https://i.imgur.com/6QupUQg.png",
                "skilldescription": "Rokushou Aoi deals 5 piercing damage to all enemies, who will take 5 affliction damage each turn for 3 turns. During this time, the main target will ignore healing effects.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Physical",
                    "Instant",
                    "Affliction"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "all-enemy",
                        "metadata": {
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rokushou_aoi_senbon_shower_dot",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnEndDamage": 5,
                            "afflictionDamage": true,
                            "turnEndTrigger": "source_turn",
                            "turnDurationAnchor": "source_turn",
                            "ongoingClass": "action",
                            "triggerOnApply": true,
                            "tooltipText": "This character takes 5 affliction damage each turn from Senbon Shower."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rokushou_aoi_senbon_shower_no_heal",
                        "duration": 3,
                        "scope": "target",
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
                "id": "rokushou-aoi-umbrella-shock-wave",
                "name": "Umbrella Shock Wave",
                "skillimage": "https://i.imgur.com/uExBxVs.png",
                "skilldescription": "Rokushou Aoi destroys all enemies' destructible defense and deals 10 damage to them. From now on, 'Senbon Shower' will last 1 additional turn. This effect stacks each time this skill is used.",
                "energy": [
                    "Random"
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
                        "type": "destroy_destructible_defense",
                        "scope": "all-enemy"
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rokushou_aoi_umbrella_shock_wave_stack",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDurationBonuses": {
                                "rokushou-aoi-senbon-shower": 1
                            },
                            "mergeObjectNumericAddKeys": [
                                "skillDurationBonuses"
                            ],
                            "tooltipText": "Senbon Shower lasts 1 additional turn. This effect stacks."
                        }
                    }
                ]
            },
            {
                "id": "rokushou-aoi-sword-of-the-thunder-god",
                "name": "Sword of the Thunder God",
                "skillimage": "https://i.imgur.com/lIkGCvd.png",
                "skilldescription": "Permanently, Rokushou Aoi will deal 10 piercing damage instantly to any enemy who uses a new skill on him and during this time, 'Senbon Shower' and 'Umbrella Shock Wave' will be replaced by 'Lightning Moon Cut' and 'Ring of Electricity' respectively. This skill cannot be used while active and ends when Rokushou Aoi uses 'Lightning Moon Cut' 3 times or 'Ring of Electricity' once.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "targetCondition": {
                    "missingStatusId": "rokushou_aoi_sword_of_the_thunder_god"
                },
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "rokushou_aoi_sword_of_the_thunder_god",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterDamage": 10,
                            "counterDamageIgnoresDestructibleDefense": true,
                            "trapReappliesSelf": true,
                            "skillReplacements": {
                                "rokushou-aoi-senbon-shower": "rokushou-aoi-lightning-moon-cut",
                                "rokushou-aoi-umbrella-shock-wave": "rokushou-aoi-ring-of-electricity"
                            },
                            "removeSelfOnSkillUseCount": [
                                {
                                    "skillId": "rokushou-aoi-lightning-moon-cut",
                                    "atLeast": 3
                                },
                                {
                                    "skillId": "rokushou-aoi-ring-of-electricity",
                                    "atLeast": 1
                                }
                            ],
                            "tooltipText": "Any enemy who uses a new skill on this character takes 10 piercing damage. Senbon Shower is replaced by Lightning Moon Cut and Umbrella Shock Wave is replaced by Ring of Electricity."
                        }
                    }
                ]
            },
            {
                "id": "rokushou-aoi-umbrella-shield",
                "name": "Umbrella Shield",
                "skillimage": "https://i.imgur.com/zxodmCK.png",
                "skilldescription": "Rokushou Aoi becomes invulnerable for 1 turn.",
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
                        "statusId": "rokushou_aoi_umbrella_shield",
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
                "id": "rokushou-aoi-lightning-moon-cut",
                "name": "Lightning Moon Cut",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/6QupUQg.png",
                "skilldescription": "Rokushou Aoi deals 25 piercing damage to one enemy. For 3 turns, if they use a new skill, the cooldown of that skill will be increased by 1 turn. This skill stacks.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 25,
                        "scope": "target",
                        "metadata": {
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rokushou_aoi_lightning_moon_cut_penalty",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "usedSkillCooldownPenalty": 1,
                            "tooltipText": "If this character uses a new skill, its cooldown is increased by 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "rokushou-aoi-ring-of-electricity",
                "name": "Ring of Electricity",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/uExBxVs.png",
                "skilldescription": "Rokushou Aoi deals 35 piercing damage to one enemy and then stuns them for 2 turns. For the rest of the game, if they use a new skill, the cooldown of that skill will be increased by 2 turns. This skill stacks.",
                "energy": [
                    "Ninjutsu",
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 35,
                        "scope": "target",
                        "metadata": {
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rokushou_aoi_ring_of_electricity_stun",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "cannotUseSkills": true,
                            "tooltipText": "This character is stunned by Ring of Electricity."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rokushou_aoi_ring_of_electricity_penalty",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "usedSkillCooldownPenalty": 2,
                            "tooltipText": "If this character uses a new skill, its cooldown is increased by 2 turns."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "kurosuki-raiga",
        "characterId": "kurosuki-raiga",
        "name": "Kurosuki Raiga",
        "facePicture": "https://i.imgur.com/ndeHzMP.png",
        "characterdeescription": "Kurosuki Raiga, renowned as the Thunder of the Hidden Mist, was a jounin from the Hidden Mist Village as well as a member of the Seven Ninja Swordsmen of the Mist. Raiga wields Kiba, twin swords imbued with lightning. Considered the sharpest swords ever made, they can cut through anything. ORIGINAL DESIGN: Liann",
        "requiredMissionId": "thunder-of-the-hidden-mist",
        "skills": [
            {
                "id": "kurosuki-raiga-lightning-ball",
                "name": "Lightning Ball",
                "skillimage": "https://i.imgur.com/Zbv3Opt.png",
                "skilldescription": "Kurosuki Raiga deals 10 piercing damage to one enemy, who will take 5 additional damage from Kurosuki Raiga's skills permanently. This skill stacks and ends if Kurosuki Raiga dies.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "target",
                        "metadata": {
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kurosuki_raiga_lightning_mark",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "action",
                            "bonusDamageFromSourceSkillsFlat": 5,
                            "bonusDamageFromSourceCharacterId": "kurosuki-raiga",
                            "mergeNumericAddKeys": [
                                "bonusDamageFromSourceSkillsFlat"
                            ],
                            "tooltipText": "This character takes 5 additional damage from Kurosuki Raiga's skills. This effect stacks."
                        }
                    }
                ]
            },
            {
                "id": "kurosuki-raiga-feast-of-lightning",
                "name": "Feast of Lightning",
                "skillimage": "https://i.imgur.com/LOoAU6E.png",
                "skilldescription": "Kurosuki Raiga makes all enemies take 5 additional damage from his skills permanently. This skill stacks and ends if Kurosuki Raiga dies.",
                "energy": [],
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
                        "statusId": "kurosuki_raiga_lightning_mark",
                        "duration": 99,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "ongoingClass": "action",
                            "bonusDamageFromSourceSkillsFlat": 5,
                            "bonusDamageFromSourceCharacterId": "kurosuki-raiga",
                            "mergeNumericAddKeys": [
                                "bonusDamageFromSourceSkillsFlat"
                            ],
                            "tooltipText": "This character takes 5 additional damage from Kurosuki Raiga's skills. This effect stacks."
                        }
                    }
                ]
            },
            {
                "id": "kurosuki-raiga-fangs-of-lightning",
                "name": "Fangs of Lightning",
                "skillimage": "https://i.imgur.com/tLaGdI3.png",
                "skilldescription": "Kurosuki Raiga deals 15 piercing damage to one enemy and increases the cost of that enemy's non-strategic skills by 1 random energy for 1 turn. This skill becomes 'Lightning Burial: Banquet of Lightning' permanently after used.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target",
                        "metadata": {
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kurosuki_raiga_fangs_of_lightning_cost",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "randomCostIncreaseForSkillClasses": {
                                "physical": 1,
                                "energy": 1,
                                "mental": 1,
                                "affliction": 1,
                                "ninjutsu": 1
                            },
                            "tooltipText": "This character's non-strategic skills cost 1 additional random chakra."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kurosuki_raiga_stage_banquet",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "kurosuki-raiga-fangs-of-lightning": "kurosuki-raiga-lightning-burial-banquet-of-lightning"
                            },
                            "tooltipText": "Fangs of Lightning is replaced by Lightning Burial: Banquet of Lightning."
                        }
                    }
                ]
            },
            {
                "id": "kurosuki-raiga-lightning-strike-armor",
                "name": "Lightning Strike Armor",
                "skillimage": "https://i.imgur.com/xJZHpqR.png",
                "skilldescription": "Kurosuki Raiga becomes invulnerable for 1 turn.",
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
                        "statusId": "kurosuki_raiga_lightning_strike_armor",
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
                "id": "kurosuki-raiga-lightning-burial-banquet-of-lightning",
                "name": "Lightning Burial: Banquet of Lightning",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/tLaGdI3.png",
                "skilldescription": "Kurosuki Raiga deals 15 piercing damage to the main target and 5 piercing damage to all other enemies. This skill becomes 'Siege of Lightning' permanently after used.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 15,
                        "scope": "target",
                        "metadata": {
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "all-other-enemy",
                        "metadata": {
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kurosuki_raiga_stage_siege",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "kurosuki-raiga-lightning-burial-banquet-of-lightning": "kurosuki-raiga-siege-of-lightning"
                            },
                            "tooltipText": "Lightning Burial: Banquet of Lightning is replaced by Siege of Lightning."
                        }
                    }
                ]
            },
            {
                "id": "kurosuki-raiga-siege-of-lightning",
                "name": "Siege of Lightning",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/ndeHzMP.png",
                "skilldescription": "Kurosuki Raiga targets all enemies. For 2 turns, every time they use a new skill, they will be dealt 15 piercing damage. This skill becomes 'Lightning Dragon Tornado' permanently after used.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kurosuki_raiga_siege_trap",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "onOwnerUseSkillTrigger": true,
                            "preserveOnOwnerUseSkillTrigger": true,
                            "onOwnerUseSkillEffects": [
                                {
                                    "type": "damage",
                                    "amount": 15,
                                    "metadata": {
                                        "ignoreDestructibleDefense": true
                                    }
                                }
                            ],
                            "tooltipText": "Every time this character uses a new skill, they take 15 piercing damage."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kurosuki_raiga_stage_dragon_tornado",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "kurosuki-raiga-siege-of-lightning": "kurosuki-raiga-lightning-dragon-tornado"
                            },
                            "tooltipText": "Siege of Lightning is replaced by Lightning Dragon Tornado."
                        }
                    }
                ]
            },
            {
                "id": "kurosuki-raiga-lightning-dragon-tornado",
                "name": "Lightning Dragon Tornado",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/ndeHzMP.png",
                "skilldescription": "Kurosuki Raiga deals 60 piercing damage to one enemy. This skill becomes 'Lightning Demon' permanently after used.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 60,
                        "scope": "target",
                        "metadata": {
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kurosuki_raiga_stage_demon",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "kurosuki-raiga-lightning-dragon-tornado": "kurosuki-raiga-lightning-demon"
                            },
                            "tooltipText": "Lightning Dragon Tornado is replaced by Lightning Demon."
                        }
                    }
                ]
            },
            {
                "id": "kurosuki-raiga-lightning-demon",
                "name": "Lightning Demon",
                "hiddenFromSelectionViewer": true,
                "skillimage": "https://i.imgur.com/ndeHzMP.png",
                "maxUses": 1,
                "skilldescription": "For the rest of the game, every time an enemy uses a new skill on Kurosuki Raiga, that enemy will be dealt 100 piercing damage. This skill can only be used once and cannot be removed.",
                "energy": [
                    "Ninjutsu",
                    "Ninjutsu"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Ninjutsu",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kurosuki_raiga_lightning_demon",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "cannotBeCleansed": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterDamage": 100,
                            "counterDamageIgnoresDestructibleDefense": true,
                            "trapReappliesSelf": true,
                            "tooltipText": "Any enemy who uses a new skill on this character takes 100 piercing damage."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "uzumaki-naruto-s",
        "characterId": "uzumaki-naruto-s",
        "name": "Uzumaki Naruto (S)",
        "facePicture": "https://i.imgur.com/K0gVNTu.png",
        "characterdeescription": "Having trained with Jiraya for almost three years, Naruto has grown, both mentally and physically. With his training behind him, Naruto is able to utilize his clones even more, granting him strong defense while augmenting his already powerful rasengan.",
        "requiredMissionId": "the-prodigal-son-returns",
        "skills": [
            {
                "id": "uzumaki-naruto-s-oodama-rasengan",
                "name": "Oodama Rasengan",
                "skillimage": "https://i.imgur.com/fYmYPhq.png",
                "skilldescription": "Uzumaki Naruto (S) deals 40 damage to one enemy. This skill ignores invulnerability.",
                "energy": [
                    "Taijutsu",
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
                        "amount": 40,
                        "scope": "target",
                        "metadata": {
                            "ignoreInvulnerability": true
                        }
                    }
                ],
                "ignoreInvulnerability": true
            },
            {
                "id": "uzumaki-naruto-s-mass-shadow-clones",
                "name": "Mass Shadow Clones",
                "skillimage": "https://i.imgur.com/XvBwj6z.png",
                "skilldescription": "The following turn, Uzumaki Naruto (S) will counter the first new harmful skill used on him and 'Oodama Rasengan' will be replaced by 'Rasenshuriken'. This skill is invisible.",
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
                        "statusId": "uzumaki_naruto_s_mass_shadow_clones_trap",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invisible": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterStatusId": "uzumaki_naruto_s_countered_by_mass_shadow_clones",
                            "counterStatusDuration": 2,
                            "counterStatusMetadata": {
                                "harmful": true,
                                "tooltipText": "Countered by Mass Shadow Clones. Takes 50 additional damage from Rasenshuriken."
                            },
                            "counterApplyStatusToSourceOwner": {
                                "statusId": "uzumaki_naruto_s_rasenshuriken_active",
                                "duration": 1,
                                "metadata": {
                                    "helpful": true,
                                    "skillReplacements": {
                                        "uzumaki-naruto-s-oodama-rasengan": "uzumaki-naruto-s-rasenshuriken"
                                    },
                                    "tooltipText": "Oodama Rasengan is replaced by Rasenshuriken."
                                }
                            },
                            "tooltipText": "Naruto will counter the first harmful skill used on him next turn."
                        }
                    }
                ]
            },
            {
                "id": "uzumaki-naruto-s-chakra-boost",
                "name": "Chakra Boost",
                "skillimage": "https://i.imgur.com/CbWBxfA.png",
                "skilldescription": "Uzumaki Naruto (S) removes all harmful skills on him then gains 2 random energies. The following turn, Uzumaki Naruto (S) will gain 10 points of damage reduction and 'Oodama Rasengan' will cost 2 random energies.",
                "energy": [
                    "Random",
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
                        "type": "remove_status",
                        "scope": "self",
                        "metadata": {
                            "harmfulOnly": true
                        }
                    },
                    {
                        "type": "gain_chakra",
                        "chakraType": "random",
                        "amount": 2,
                        "scope": "self"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "uzumaki_naruto_s_chakra_boost_buff",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 10,
                            "skillCostOverridesBySkillId": {
                                "uzumaki-naruto-s-oodama-rasengan": {
                                    "energy": [
                                        "Random",
                                        "Random"
                                    ]
                                }
                            },
                            "tooltipText": "Naruto has 10 damage reduction and Oodama Rasengan costs 2 random energy."
                        }
                    }
                ]
            },
            {
                "id": "uzumaki-naruto-s-shadow-clone-save",
                "name": "Shadow Clone Save",
                "skillimage": "https://i.imgur.com/xw8NvvK.png",
                "skilldescription": "Uzumaki Naruto (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "uzumaki_naruto_s_shadow_clone_save_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "uzumaki-naruto-s-rasenshuriken",
                "name": "Rasenshuriken",
                "skillimage": "https://i.imgur.com/KMSMh17.png",
                "skilldescription": "Uzumaki Naruto (S) deals 50 piercing damage to one enemy. This skill deals 50 additional damage to an enemy countered by 'Mass Shadow Clones'. This skill ignores invulnerability.",
                "energy": [
                    "Taijutsu",
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 50,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "ignoreInvulnerability": true
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 50,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "hasStatusId": "uzumaki_naruto_s_countered_by_mass_shadow_clones"
                        },
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "ignoreInvulnerability": true
                        }
                    }
                ],
                "ignoreInvulnerability": true
            }
        ]
    },
    {
        "id": "haruno-sakura-s",
        "characterId": "haruno-sakura-s",
        "name": "Haruno Sakura (S)",
        "facePicture": "https://i.imgur.com/dMRqjIP.png",
        "characterdeescription": "With her extensive training under Tsunade for the last two and a half years, Sakura has gained a greater understanding of healing and the human body. While Sakura's physical strength and healing prowess have both increased, her greatest ability is a powerful chakra storing seal taught to her by Tsunade.",
        "requiredMissionId": "a-girl-grown-up",
        "skills": [
            {
                "id": "haruno-sakura-s-chakra-enhanced-punch",
                "name": "Chakra Enhanced Punch",
                "skillimage": "https://i.imgur.com/R6sD2MG.png",
                "skilldescription": "Haruno Sakura (S) deals 25 damage to one enemy. While 'Chakra Gathering' is active, this skill will deal 35 damage to one enemy, and 10 damage to all other enemies.",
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
                        "condition": {
                            "scope": "self",
                            "missingStatusId": "haruno_sakura_s_chakra_gathering_seals"
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 35,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "hasStatusId": "haruno_sakura_s_chakra_gathering_seals"
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "other-enemy",
                        "condition": {
                            "scope": "self",
                            "hasStatusId": "haruno_sakura_s_chakra_gathering_seals"
                        }
                    }
                ]
            },
            {
                "id": "haruno-sakura-s-superior-healing",
                "name": "Superior Healing",
                "skillimage": "https://i.imgur.com/uJHSPqu.png",
                "skilldescription": "Haruno Sakura (S) heals half of one ally's missing health, rounded, and removes all enemy affliction skills from them. While 'Chakra Gathering' is active, this skill will cost 1 random energy and have no cooldown.",
                "energy": [
                    "Ninjutsu"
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
                        "type": "heal_missing_health_percent",
                        "percent": 50,
                        "scope": "target"
                    },
                    {
                        "type": "remove_status",
                        "scope": "target",
                        "metadata": {
                            "afflictionOnly": true,
                            "harmfulOnly": true
                        }
                    }
                ]
            },
            {
                "id": "haruno-sakura-s-chakra-gathering",
                "name": "Chakra Gathering",
                "skillimage": "https://i.imgur.com/zgbp6dp.png",
                "skilldescription": "Haruno Sakura (S) gains 3 seals. During this time, each skill that Haruno Sakura (S) uses other than her invulnerability will use up 1 Seal. While 'Chakra Gathering' is active, Haruno Sakura (S) can use this skill again for no cost to heal herself for 15 health and remove all harmful effects on her.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "haruno_sakura_s_chakra_gathering_seals",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "stacks": 3,
                            "consumeStackOnSkillUseExceptInvul": true,
                            "skillReplacements": {
                                "haruno-sakura-s-chakra-gathering": "haruno-sakura-s-chakra-heal-release"
                            },
                            "skillCostOverridesBySkillId": {
                                "haruno-sakura-s-superior-healing": {
                                    "energy": [
                                        "Random"
                                    ]
                                }
                            },
                            "skillCooldownOverridesBySkillId": {
                                "haruno-sakura-s-superior-healing": 0
                            },
                            "tooltipText": "Sakura has 3 Chakra Gathering seals active."
                        }
                    }
                ]
            },
            {
                "id": "haruno-sakura-s-insightful-dodge",
                "name": "Insightful Dodge",
                "skillimage": "https://i.imgur.com/H1t6mfB.png",
                "skilldescription": "Haruno Sakura (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "haruno_sakura_s_insightful_dodge_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "haruno-sakura-s-chakra-heal-release",
                "name": "Chakra Gathering: Heal",
                "skillimage": "https://i.imgur.com/zgbp6dp.png",
                "skilldescription": "Haruno Sakura (S) heals herself for 15 health and removes all harmful effects on her.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "heal",
                        "amount": 15,
                        "scope": "self"
                    },
                    {
                        "type": "remove_status",
                        "scope": "self",
                        "metadata": {
                            "harmfulOnly": true
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "sai",
        "characterId": "sai",
        "name": "Sai",
        "facePicture": "https://i.imgur.com/DF5JgYg.png",
        "characterdeescription": "A current member of the Elite ANBU Root, Sai is a quiet, but expressive individual with a mysterious past. Sai uses a set of brushes with a special ink to give life to his art, from tigers to lions to bears, that allow him to compete with his enemies.",
        "requiredMissionId": "a-blank-slate",
        "skills": [
            {
                "id": "sai-super-beast-imitating-drawing-lions",
                "name": "Super Beast Imitating Drawing: Lions",
                "skillimage": "https://i.imgur.com/OiwLlis.png",
                "skilldescription": "Sai deals 30 damage to one enemy. For 1 turn, Sai will gain 20 points of destructible defense.",
                "energy": [
                    "Genjutsu",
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
                        "statusId": "sai_lions_destructible_defense",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 20,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Sai has 20 points of destructible defense."
                        }
                    }
                ]
            },
            {
                "id": "sai-super-beast-imitating-drawing-snake",
                "name": "Super Beast Imitating Drawing: Snake",
                "skillimage": "https://i.imgur.com/fv2a86K.png",
                "skilldescription": "Sai stuns one enemy's physical, energy and strategic skills for 1 turn. During this time, that enemy will be unable to reduce damage or become invulnerable. This skill ignores invulnerability. During 'Adaptive Painting', this skill will be replaced.",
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
                        "statusId": "sai_snake_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "energy",
                                "strategic"
                            ],
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "ignoreInvulnerability": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's physical, energy and strategic skills are stunned and they cannot reduce damage or become invulnerable."
                        }
                    }
                ],
                "ignoreInvulnerability": true
            },
            {
                "id": "sai-adaptive-painting",
                "name": "Adaptive Painting",
                "skillimage": "https://i.imgur.com/za9vp5W.png",
                "skilldescription": "For 3 turns, any ally that is targeted by a new direct stun skill will become invulnerable for 1 turn; any ally that has energy removed/stolen will gain 1 random energy, and any ally that successfully receives new non-affliction damage by an enemy will increase Sai's damage by 10 for 1 turn.",
                "energy": [
                    "Random",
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
                        "statusId": "sai_adaptive_painting_active",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "adaptivePaintingActive": true,
                            "skillReplacements": {
                                "sai-super-beast-imitating-drawing-snake": "sai-super-beast-imitating-drawing-bird"
                            },
                            "tooltipText": "Adaptive Painting is active: allies counter stuns and energy drain, taking damage buffs Sai."
                        }
                    }
                ]
            },
            {
                "id": "sai-ink-clone",
                "name": "Ink Clone",
                "skillimage": "https://i.imgur.com/ExEgRJl.png",
                "skilldescription": "Sai becomes invulnerable for 1 turn.",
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
                        "statusId": "sai_ink_clone_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "sai-super-beast-imitating-drawing-bird",
                "name": "Super Beast Imitating Drawing: Bird",
                "skillimage": "https://i.imgur.com/ptiedOG.png",
                "skilldescription": "Sai deals 25 damage to one enemy and stuns their physical, energy and strategic skills for 1 turn.",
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
                        "type": "damage",
                        "amount": 25,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sai_bird_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "energy",
                                "strategic"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's physical, energy and strategic skills are stunned for 1 turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "inuzuka-kiba-s",
        "characterId": "inuzuka-kiba-s",
        "name": "Inuzuka Kiba (S)",
        "facePicture": "https://i.imgur.com/O9pHpzM.png",
        "characterdeescription": "Over the last several years. Kiba, and his dog, Akamaru have grown considerably, not wanting to be left last in their group. Having improved their team work, and provided they are given enough time, Kiba and Akamaru can become unstoppable rampaging beasts.",
        "requiredMissionId": "a-boy-and-his-dog",
        "skills": [
            {
                "id": "inuzuka-kiba-s-three-headed-wolf",
                "name": "Three-Headed Wolf",
                "skillimage": "https://i.imgur.com/TkewjMk.png",
                "skilldescription": "Inuzuka Kiba (S) gains 30 points of damage reduction and ignores enemy stun effects and energy drain or removal effects for 3 turns. The following 3 turns, this skill will be replaced by 'Tail Chasing Rotating Fang'.",
                "energy": [
                    "Bloodline",
                    "Bloodline"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 5,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_s_three_headed_wolf_active",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 30,
                            "immuneToStun": true,
                            "immuneToEnergyDrain": true,
                            "skillReplacements": {
                                "inuzuka-kiba-s-three-headed-wolf": "inuzuka-kiba-s-tail-chasing-rotating-fang"
                            },
                            "tooltipText": "Kiba has 30 damage reduction, ignores enemy stuns and energy drain/removal, and has transformed."
                        }
                    }
                ]
            },
            {
                "id": "inuzuka-kiba-s-rotating-fang",
                "name": "Rotating Fang",
                "skillimage": "https://i.imgur.com/WNui7wo.png",
                "skilldescription": "Inuzuka Kiba (S) deals 30 damage to one enemy and 20 damage to another random enemy. During 'Three-Headed Wolf', this skill will instead deal 20 damage to all other enemies.",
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
                        "amount": 20,
                        "scope": "random-other-enemy",
                        "condition": {
                            "scope": "self",
                            "missingStatusId": "inuzuka_kiba_s_three_headed_wolf_active"
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "other-enemy",
                        "condition": {
                            "scope": "self",
                            "hasStatusId": "inuzuka_kiba_s_three_headed_wolf_active"
                        }
                    }
                ]
            },
            {
                "id": "inuzuka-kiba-s-fang-over-fang",
                "name": "Fang Over Fang",
                "skillimage": "https://i.imgur.com/gpMpjn1.png",
                "skilldescription": "Inuzuka Kiba (S) deals 35 damage and 10 affliction damage* to one enemy and then reduces their non-affliction damage by 10 permanently. During 'Three-Headed Wolf', this skill will deal 5 additional damage.",
                "energy": [
                    "Taijutsu",
                    "Bloodline"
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
                        "amount": 35,
                        "scope": "target"
                    },
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "hasStatusId": "inuzuka_kiba_s_three_headed_wolf_active"
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_s_fang_over_fang_weaken",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "damageDealtFlatModifier": -10,
                            "tooltipText": "This character deals 10 less non-affliction damage permanently."
                        }
                    }
                ]
            },
            {
                "id": "inuzuka-kiba-s-hide-in-the-shade",
                "name": "Hide in the Shade",
                "skillimage": "https://i.imgur.com/2NGDdwF.png",
                "skilldescription": "Inuzuka Kiba (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "inuzuka_kiba_s_hide_in_the_shade_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "inuzuka-kiba-s-tail-chasing-rotating-fang",
                "name": "Tail Chasing Rotating Fang",
                "skillimage": "https://i.imgur.com/Rvw0gam.png",
                "skilldescription": "Inuzuka Kiba (S) deals 40 damage to all enemies and stuns them for 1 turn.",
                "energy": [
                    "Taijutsu",
                    "Bloodline",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 40,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "inuzuka_kiba_s_tail_chasing_stun",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "stun": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character is stunned for 1 turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "aburame-shino-s",
        "characterId": "aburame-shino-s",
        "name": "Aburame Shino (S)",
        "facePicture": "https://i.imgur.com/gpdFquj.png",
        "characterdeescription": "Still as mysterious and secretive as ever, Shino has improved greatly over the years, learning and practicing with his loyal bugs. With his new found mastery, Shino can disable enemies even harder while slowly waiting for his bugs to erupt from their bodies and destroy them.",
        "requiredMissionId": "the-konoha-man-of-mystery",
        "skills": [
            {
                "id": "aburame-shino-s-insect-swarm",
                "name": "Insect Swarm",
                "skillimage": "https://i.imgur.com/D3ezKBM.png",
                "skilldescription": "Aburame Shino (S) deals 15 affliction damage to one enemy for 3 turns. The following 3 turns, that enemy will be invulnerable to all friendly skills. During this time, this skill will be replaced by 'Insect Consumption'.",
                "energy": [
                    "Bloodline",
                    "Random"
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
                        "type": "apply_status",
                        "statusId": "aburame_shino_s_insect_swarm_dot",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "action": true,
                            "ongoingClass": "action",
                            "damagePerTurn": 15,
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true,
                            "invulnerableToFriendlySkills": true,
                            "tooltipText": "This character takes 15 affliction damage each turn and is invulnerable to friendly skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "aburame_shino_s_insect_swarm_stance",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "skillReplacements": {
                                "aburame-shino-s-insect-swarm": "aburame-shino-s-insect-consumption"
                            },
                            "tooltipText": "Insect Swarm is active: replaced by Insect Consumption."
                        }
                    }
                ]
            },
            {
                "id": "aburame-shino-s-insect-barricade",
                "name": "Insect Barricade",
                "skillimage": "https://i.imgur.com/99fUTD7.png",
                "skilldescription": "The following turn, the first new harmful skill used on one ally or Aburame Shino (S) will be countered, 'Parasitic Giant Beetle Infestation' will be placed on the countered enemy and then activated. If this skill does not counter an enemy skill, Aburame Shino (S) will gain 1 red energy. This skill is invisible.",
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
                        "statusId": "aburame_shino_s_insect_barricade_trap",
                        "duration": 1,
                        "scope": "all-ally",
                        "metadata": {
                            "invisible": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterStatusId": "aburame_shino_s_parasitic_beetle_active_trigger",
                            "counterStatusDuration": 1,
                            "counterStatusMetadata": {
                                "harmful": true,
                                "damageInstantPiercing": 25,
                                "tooltipText": "Infested with Parasitic Giant Beetles for 25 damage."
                            },
                            "onExpireIfUnusedEffects": [
                                {
                                    "type": "gain_chakra",
                                    "chakraType": "taijutsu",
                                    "amount": 1,
                                    "scope": "self"
                                }
                            ],
                            "tooltipText": "The first harmful skill targeting this ally next turn will be countered for 25 damage, or Shino gains 1 energy."
                        }
                    }
                ]
            },
            {
                "id": "aburame-shino-s-parasitic-giant-beetle-infestation",
                "name": "Parasitic Giant Beetle Infestation",
                "skillimage": "https://i.imgur.com/mX9trNE.png",
                "skilldescription": "Aburame Shino (S) targets one enemy. After 3 turns, they will take 25 affliction damage and all other copies of this skill on them will be activated. This skill is invisible.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "aburame_shino_s_parasitic_beetle_pending",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "invisible": true,
                            "turnDurationAnchor": "any_turn",
                            "onExpireEffects": [
                                {
                                    "type": "damage",
                                    "amount": 25,
                                    "scope": "target",
                                    "metadata": {
                                        "afflictionDamage": true,
                                        "ignoreDamageReduction": true,
                                        "ignoreDestructibleDefense": true
                                    }
                                }
                            ],
                            "tooltipText": "Parasitic Giant Beetles will erupt after 3 turns for 25 affliction damage."
                        }
                    }
                ]
            },
            {
                "id": "aburame-shino-s-insect-cocoon",
                "name": "Insect Cocoon",
                "skillimage": "https://i.imgur.com/s9ukg3d.png",
                "skilldescription": "Aburame Shino (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "aburame_shino_s_insect_cocoon_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "aburame-shino-s-insect-consumption",
                "name": "Insect Consumption",
                "skillimage": "https://i.imgur.com/xcAgNFB.png",
                "skilldescription": "Aburame Shino (S) steals 1 random energy from one enemy affected by 'Insect Swarm' and increases the damage that enemy receives from 'Insect Swarm' by 5 that turn.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "steal_chakra",
                        "chakraType": "random",
                        "amount": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "hasStatusId": "aburame_shino_s_insect_swarm_dot"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "aburame_shino_s_insect_consumption_amp",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "bonusDamageFromSourceSkillsFlat": 5,
                            "bonusDamageAppliesToSkillIds": [
                                "aburame-shino-s-insect-swarm"
                            ],
                            "tooltipText": "This character takes 5 additional damage from Insect Swarm this turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "hyuuga-hinata-s",
        "characterId": "hyuuga-hinata-s",
        "name": "Hyuuga Hinata (S)",
        "facePicture": "https://i.imgur.com/M5GPPe5.png",
        "characterdeescription": "With the Chuunin Exam behind her, and with Naruto's words deep in her heart, Hinata has grown and become stronger and a woman. With her mastery of the Hyuuga clan tactics, Hinata can give life to powerful chakra lions while hindering her enemies' chakra paths.",
        "requiredMissionId": "a-lovestruck-girl",
        "skills": [
            {
                "id": "hyuuga-hinata-s-pressure-point-closure",
                "name": "Pressure Point Closure",
                "skillimage": "https://i.imgur.com/djpQ5Eg.png",
                "skilldescription": "Hyuuga Hinata (S) targets one enemy, dealing 10 damage to them, increasing the cost of their skills by 1 random energy for 1 turn, and removing all stacks of 'Hinata - Eight Trigrams Field' from them (including the skill itself). During 'Hinata - Eight Trigrams Field', this skill will deal 10 additional damage.",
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
                        "amount": 10,
                        "scope": "target"
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "hasStatusId": "hyuuga_hinata_s_eight_trigrams_field_stance"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hyuuga_hinata_s_pressure_point_closure_debuff",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "energyCostIncrease": {
                                "random": 1
                            },
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Skills cost 1 additional random energy."
                        }
                    }
                ]
            },
            {
                "id": "hyuuga-hinata-s-gentle-step-twin-lion-fists",
                "name": "Gentle Step Twin Lion Fists",
                "skillimage": "https://i.imgur.com/48pvYwu.png",
                "skilldescription": "Hyuuga Hinata (S) deals 30 damage to one enemy and removes 1 random chakra. This deals 5 additional damage per Pressure Point Closure stack, then removes all stacks from that enemy.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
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
                        "scope": "target"
                    },
                    {
                        "type": "remove_chakra",
                        "chakraType": "random",
                        "amount": 1,
                        "scope": "target"
                    },
                    {
                        "type": "remove_status",
                        "statusId": "hyuuga_hinata_s_pressure_point_closure_debuff",
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "hyuuga-hinata-s-eight-trigrams-field",
                "name": "Hinata - Eight Trigrams Field",
                "skillimage": "https://i.imgur.com/uF6EIgn.png",
                "skilldescription": "For 4 turns, if an enemy uses a new harmful skill, the energy cost increase of 'Pressure Point Closure' will last 1 additional turn on them permanently.",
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
                        "statusId": "hyuuga_hinata_s_eight_trigrams_field_stance",
                        "duration": 4,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "Eight Trigrams Field is active: Pressure Point Closure deals 10 additional damage."
                        }
                    }
                ]
            },
            {
                "id": "hyuuga-hinata-s-byakugan-sight",
                "name": "Byakugan Sight",
                "skillimage": "https://i.imgur.com/hPD2pLH.png",
                "skilldescription": "Hyuuga Hinata (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "hyuuga_hinata_s_byakugan_sight_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "nara-shikamaru-s",
        "characterId": "nara-shikamaru-s",
        "name": "Nara Shikamaru (S)",
        "facePicture": "https://i.imgur.com/tXroLB1.png",
        "characterdeescription": "Once known to be one of the laziest ninja, Shikamaru has worked tireless to become not only stronger, but a leader too. More than ever before, Shikamaru excels at coming up with long winded and convoluted plans meant to defeat any enemies in his path.",
        "requiredMissionId": "where-the-shadows-lie",
        "skills": [
            {
                "id": "nara-shikamaru-s-shadow-sewing",
                "name": "Shadow Sewing",
                "skillimage": "https://i.imgur.com/OuCKCqh.png",
                "skilldescription": "Nara Shikamaru (S) deals 35 damage to one enemy and stuns their physical, energy and strategic skills for 1 turn. If this skill is used on an enemy affected by 'Long-Range Tactics', it will deal 10 additional damage.",
                "energy": [
                    "Genjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 35,
                        "scope": "target"
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "hasStatusId": "nara_shikamaru_s_long_range_tactics_stun"
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "nara_shikamaru_s_shadow_sewing_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "energy",
                                "strategic"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's physical, energy and strategic skills are stunned for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "nara-shikamaru-s-long-range-tactics",
                "name": "Long-Range Tactics",
                "skillimage": "https://i.imgur.com/xlrjNhU.png",
                "skilldescription": "Nara Shikamaru (S) targets one enemy. That enemy has their non-strategic skills stunned 2 turns and Nara Shikamaru (S) will be invulnerable during this time.",
                "energy": [
                    "Ninjutsu",
                    "Genjutsu"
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
                        "statusId": "nara_shikamaru_s_long_range_tactics_stun",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "energy",
                                "mental",
                                "ninjutsu"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's non-strategic skills are stunned for 2 turns."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "nara_shikamaru_s_long_range_tactics_invul",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "Shikamaru is invulnerable during Long-Range Tactics."
                        }
                    }
                ]
            },
            {
                "id": "nara-shikamaru-s-expert-analysis",
                "name": "Expert Analysis",
                "skillimage": "https://i.imgur.com/8bM6MSc.png",
                "skilldescription": "For 3 turns, any time that one target enemy uses a new skill, that enemy will be unable to reduce damage or become invulnerable and all helpful counters and reflect skills on them will be ignored for 1 turn. This skill is invisible.",
                "energy": [],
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
                        "statusId": "nara_shikamaru_s_expert_analysis_mark",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "invisible": true,
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "ignoreCounters": true,
                            "ignoreReflects": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character cannot reduce damage, become invulnerable, or benefit from counters/reflects."
                        }
                    }
                ]
            },
            {
                "id": "nara-shikamaru-s-panicked-dodge",
                "name": "Panicked Dodge",
                "skillimage": "https://i.imgur.com/mEXRLAE.png",
                "skilldescription": "Nara Shikamaru (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "nara_shikamaru_s_panicked_dodge_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "akimichi-chouji-s",
        "characterId": "akimichi-chouji-s",
        "name": "Akimichi Chouji (S)",
        "facePicture": "https://i.imgur.com/EU9MrUy.png",
        "characterdeescription": "After nearly three years, Chouji has developed in both strength and size, mastering the Akimichi clan techniques. No longer does Chouji need the Akimichi pills to tap into his true strength, instead, he merely needs to control his chakra and become a force to reckon with.",
        "requiredMissionId": "a-portly-but-steadfast-ninja",
        "skills": [
            {
                "id": "akimichi-chouji-s-expansion-technique",
                "name": "Expansion Technique",
                "skillimage": "https://i.imgur.com/W3vl8FY.png",
                "skilldescription": "For 4 turns, Akimichi Chouji (S) gains 25 points of destructible defense, 'Spiked Meat Tank' will do its alternate effects and have 1 less turn of cooldown, and 'Mega Palm Thrust' will be improved.",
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
                        "statusId": "akimichi_chouji_s_expansion_technique_active",
                        "duration": 4,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 25,
                            "skillReplacements": {
                                "akimichi-chouji-s-spiked-meat-tank": "akimichi-chouji-s-spiked-meat-tank-alt"
                            },
                            "tooltipText": "Expansion Technique is active with 25 destructible defense: Spiked Meat Tank and Mega Palm Thrust are empowered."
                        }
                    }
                ]
            },
            {
                "id": "akimichi-chouji-s-spiked-meat-tank",
                "name": "Spiked Meat Tank",
                "skillimage": "https://i.imgur.com/IEOExfb.png",
                "skilldescription": "Akimichi Chouji (S) targets one ally or himself and will counter all enemy non-mental skills used on the target for 1 turn. The countered enemies will take 25 damage. This skill is invisible. Alternate: Akimichi Chouji (S) deals 25 damage to one enemy and becomes invulnerable for 1 turn.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "akimichi_chouji_s_spiked_meat_tank_counter",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "invisible": true,
                            "triggerOnEnemyHarmfulNonMental": true,
                            "counterDamage": 25,
                            "tooltipText": "Counters enemy non-mental skills and deals 25 damage to the attacker."
                        }
                    }
                ]
            },
            {
                "id": "akimichi-chouji-s-spiked-meat-tank-alt",
                "name": "Spiked Meat Tank (Alternate)",
                "skillimage": "https://i.imgur.com/IEOExfb.png",
                "skilldescription": "Akimichi Chouji (S) deals 25 damage to one enemy and becomes invulnerable for 1 turn.",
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
                        "type": "damage",
                        "amount": 25,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "akimichi_chouji_s_spiked_meat_tank_alt_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "akimichi-chouji-s-mega-palm-thrust",
                "name": "Mega Palm Thrust",
                "skillimage": "https://i.imgur.com/xTH8pAA.png",
                "skilldescription": "Akimichi Chouji (S) deals 25 piercing damage to one enemy. During 'Expansion Technique', this damage is improved to 40, the targeted enemy has their non-strategic skills stunned for 1 turn, and this skill has an 1 turn cooldown.",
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
                        "amount": 25,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "missingStatusId": "akimichi_chouji_s_expansion_technique_active"
                        },
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 40,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "hasStatusId": "akimichi_chouji_s_expansion_technique_active"
                        },
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "akimichi_chouji_s_mega_palm_thrust_stun",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "hasStatusId": "akimichi_chouji_s_expansion_technique_active"
                        },
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "energy",
                                "mental",
                                "ninjutsu"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's non-strategic skills are stunned for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "akimichi-chouji-s-effortful-block",
                "name": "Effortful Block",
                "skillimage": "https://i.imgur.com/9h6FhK5.png",
                "skilldescription": "Akimichi Chouji (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "akimichi_chouji_s_effortful_block_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "yamanaka-ino-s",
        "characterId": "yamanaka-ino-s",
        "name": "Yamanaka Ino (S)",
        "facePicture": "https://i.imgur.com/0if0azl.png",
        "characterdeescription": "Not one to be left behind, Ino has trained non-stop to improve her abilities and teamwork. With her improved techniques, Ino can not only control her enemies, but her allies too all while seeing everything on the battlefield.",
        "requiredMissionId": "blondes-have-all-the-fun",
        "skills": [
            {
                "id": "yamanaka-ino-s-mind-body-switch",
                "name": "Mind Body Switch",
                "skillimage": "https://i.imgur.com/o3L4SaW.png",
                "skilldescription": "Yamanaka Ino (S) targets one enemy. After 1 turn, that enemy will take 15 damage and if that enemy uses a new harmful skill during this time, they will be countered and this skill will be replaced by the skill they used for 1 turn. This skill cannot be reflected and is invisible.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Mental",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "yamanaka_ino_s_mind_body_switch_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "invisible": true,
                            "cannotBeReflected": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterCopySkillReplacementFor": "yamanaka-ino-s-mind-body-switch",
                            "counterCopySkillReplacementDuration": 1,
                            "turnDurationAnchor": "any_turn",
                            "onExpireEffects": [
                                {
                                    "type": "damage",
                                    "amount": 15,
                                    "scope": "target"
                                }
                            ],
                            "tooltipText": "This character will take 15 damage, and their next harmful skill is countered and copied."
                        }
                    }
                ]
            },
            {
                "id": "yamanaka-ino-s-proxy-surveillance",
                "name": "Proxy Surveillance",
                "skillimage": "https://i.imgur.com/5K6bokD.png",
                "skilldescription": "Yamanaka Ino (S) targets all enemies. For 3 turns, everytime they use a new skill, they will take 5 piercing damage. During this time, all new invisible skills they use will become visible. This skill cannot be countered or reflected.",
                "energy": [
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Mental",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "yamanaka_ino_s_proxy_surveillance_debuff",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "cannotBeCountered": true,
                            "cannotBeReflected": true,
                            "damageOnSkillUsePiercing": 5,
                            "revealInvisibleSkills": true,
                            "tooltipText": "This character takes 5 piercing damage when using a skill, and their invisible skills are revealed."
                        }
                    }
                ]
            },
            {
                "id": "yamanaka-ino-s-mind-clone-switch",
                "name": "Mind Clone Switch",
                "skillimage": "https://i.imgur.com/orofy9Q.png",
                "skilldescription": "For 2 turns, both of Yamanaka Ino (S)'s allies will ignore all harmful effects other than damage and energy cost changes. This skill is invisible and will end if Yamanaka Ino (S) dies.",
                "energy": [
                    "Genjutsu",
                    "Random"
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
                        "statusId": "yamanaka_ino_s_mind_clone_switch_guard",
                        "duration": 2,
                        "scope": "all-ally",
                        "metadata": {
                            "helpful": true,
                            "invisible": true,
                            "ignoreHarmfulNonDamageEffects": true,
                            "tooltipText": "This character ignores harmful effects other than damage and energy effects."
                        }
                    }
                ]
            },
            {
                "id": "yamanaka-ino-s-hide",
                "name": "Hide",
                "skillimage": "https://i.imgur.com/TrPzpBy.png",
                "skilldescription": "Yamanaka Ino (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "yamanaka_ino_s_hide_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "rock-lee-s",
        "characterId": "rock-lee-s",
        "name": "Rock Lee (S)",
        "facePicture": "https://i.imgur.com/n9iULjL.png",
        "characterdeescription": "Now a chuunin, Lee has trained endlessly with Gai, and not only learned new abilities, but has learned what it truly means to fight. In battle, Lee now fights for his friends and allies, growing stronger as they fall around him.",
        "requiredMissionId": "a-genius-of-hard-work",
        "skills": [
            {
                "id": "rock-lee-s-leaf-rising-wind",
                "name": "Leaf Rising Wind",
                "skillimage": "https://i.imgur.com/ZmY4vF1.png",
                "skilldescription": "Rock Lee (S) targets one enemy, dealing 15 damage to them and lowering their non-affliction damage by 10 for 2 turns. This skill will deal 10 additional damage, and the damage reduction effect will last 1 additional turn for each ally that is dead.",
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
                        "amount": 15,
                        "scope": "target"
                    },
                    {
                        "type": "damage_per_dead_ally",
                        "amountPerDeadAlly": 10,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rock_lee_s_leaf_rising_wind_weaken",
                        "duration": 2,
                        "durationPerDeadAllyBonus": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "damageDealtFlatModifier": -10,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character deals 10 less non-affliction damage."
                        }
                    }
                ]
            },
            {
                "id": "rock-lee-s-leaf-great-whirlwind",
                "name": "Leaf Great Whirlwind",
                "skillimage": "https://i.imgur.com/t2sNHYG.png",
                "skilldescription": "Rock Lee (S) targets one enemy, dealing 20 damage to one enemy and gaining 10 points of damage reduction for 1 turn. The following turn, this skill will deal 10 additional damage and grant 10 additional damage reduction. This skill will deal 5 additional damage for every ally that has been killed.",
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
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "hasStatusId": "rock_lee_s_leaf_great_whirlwind_momentum"
                        }
                    },
                    {
                        "type": "damage_per_dead_ally",
                        "amountPerDeadAlly": 5,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rock_lee_s_leaf_great_whirlwind_defense",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 10,
                            "tooltipText": "Lee has 10 damage reduction."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "rock_lee_s_leaf_great_whirlwind_momentum",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "turnDurationAnchor": "source_turn",
                            "damageReductionFlat": 10,
                            "tooltipText": "Empowers Leaf Great Whirlwind for the following turn with 10 damage reduction."
                        }
                    }
                ]
            },
            {
                "id": "rock-lee-s-maximum-force-blast",
                "name": "Maximum Force Blast",
                "skillimage": "https://i.imgur.com/j35nh5A.png",
                "skilldescription": "Rock Lee (S) targets one enemy, dealing 20 damage to them. This skill will deal 15 additional damage for each ally that is dead and 15 additional damage for every 30 health that Rock Lee (S) has lost.",
                "energy": [
                    "Random",
                    "Random"
                ],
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
                        "amount": 20,
                        "scope": "target"
                    },
                    {
                        "type": "damage_per_dead_ally",
                        "amountPerDeadAlly": 15,
                        "scope": "target"
                    },
                    {
                        "type": "damage_per_lost_health_threshold",
                        "threshold": 30,
                        "amountPerThreshold": 15,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "rock-lee-s-jumping-dodge",
                "name": "Jumping Dodge",
                "skillimage": "https://i.imgur.com/y6PYTiZ.png",
                "skilldescription": "Rock Lee (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "rock_lee_s_jumping_dodge_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "tenten-s",
        "characterId": "tenten-s",
        "name": "Tenten (S)",
        "facePicture": "https://i.imgur.com/KIlLyZW.png",
        "characterdeescription": "Now a chuunin, Tenten has added a myriad of powerful and potent weapons in her arsenal, even procuring the legendary fan of the sage of the six paths. Having an arsenal of weapons at her side, Tenten can chose to fight at different levels, upgrading her weapons until she finds something suitable for her battle.",
        "requiredMissionId": "a-genius-of-ranged-combat",
        "skills": [
            {
                "id": "tenten-s-kunai-grenade",
                "name": "Kunai Grenade",
                "skillimage": "https://i.imgur.com/aJmF4ft.png",
                "skilldescription": "Tenten (S) deals 20 damage to one enemy and 10 damage to all other enemies. This skill cannot be countered or reflected.",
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
                            "cannotBeCountered": true,
                            "cannotBeReflected": true
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "other-enemy",
                        "metadata": {
                            "cannotBeCountered": true,
                            "cannotBeReflected": true
                        }
                    }
                ]
            },
            {
                "id": "tenten-s-chain-spin",
                "name": "Chain Spin",
                "skillimage": "https://i.imgur.com/HtNe7Ys.png",
                "skilldescription": "Tenten (S) makes her team invulnerable to non-strategic skills for 1 turn.",
                "energy": [
                    "Random"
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
                        "statusId": "tenten_s_chain_spin_invul",
                        "duration": 1,
                        "scope": "all-ally",
                        "metadata": {
                            "invulnerableToNonStrategicSkills": true,
                            "tooltipText": "This character is invulnerable to non-Strategic skills."
                        }
                    }
                ]
            },
            {
                "id": "tenten-s-weapon-upgrade",
                "name": "Weapon Upgrade",
                "skillimage": "https://i.imgur.com/EzGlhJv.png",
                "skilldescription": "Tenten (S) gains 5 points of destructible defense. The first time this skill is used, it will replace 'Kunai Grenade' and 'Chain Spin'. The second time it is used, they will be replaced again. The third time this skill is used, it will reset, and her skills will revert back to the original ones.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "tenten_s_weapon_upgrade_tier",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 5,
                            "destructibleDefensePermanent": true,
                            "tentenWeaponUpgradeCycle": true,
                            "tooltipText": "Tenten has upgraded her weapons with 5 destructible defense."
                        }
                    }
                ]
            },
            {
                "id": "tenten-s-leaping-dodge",
                "name": "Leaping Dodge",
                "skillimage": "https://i.imgur.com/qM4w2Qr.png",
                "skilldescription": "Tenten (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "tenten_s_leaping_dodge_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "tenten-s-heavenly-chain-disaster",
                "name": "Heavenly Chain Disaster",
                "skillimage": "https://i.imgur.com/VB5VDDo.png",
                "skilldescription": "Tenten (S) deals 25 piercing damage to all enemies.",
                "energy": [
                    "Taijutsu",
                    "Random"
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
                        "type": "damage",
                        "amount": 25,
                        "scope": "all-enemy",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    }
                ]
            },
            {
                "id": "tenten-s-iron-protection-wall",
                "name": "Iron Protection Wall",
                "skillimage": "https://i.imgur.com/jkb9GzA.png",
                "skilldescription": "Tenten (S) makes her team invulnerable to physical skills for 1 turn and grants them 20 points of permanent destructible defense. This effect stacks.",
                "energy": [
                    "Ninjutsu",
                    "Random"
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
                        "statusId": "tenten_s_iron_protection_wall_invul",
                        "duration": 1,
                        "scope": "all-ally",
                        "metadata": {
                            "invulnerableToPhysicalSkills": true,
                            "destructibleDefensePoints": 20,
                            "destructibleDefensePermanent": true,
                            "tooltipText": "This character is invulnerable to Physical skills and has 20 permanent destructible defense."
                        }
                    }
                ]
            },
            {
                "id": "tenten-s-bashousen-coil-of-wind",
                "name": "Bashousen: Coil of Wind",
                "skillimage": "https://i.imgur.com/48AoQR3.png",
                "skilldescription": "The following turn, any new non-mental skill used on Tenten (S) or her team will be reflected onto the character who used it. This skill is invisible.",
                "energy": [
                    "Ninjutsu",
                    "Random"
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
                        "statusId": "tenten_s_coil_of_wind_reflect",
                        "duration": 1,
                        "scope": "all-ally",
                        "metadata": {
                            "invisible": true,
                            "reflectOnEnemyHarmfulNonMental": true,
                            "tooltipText": "This character reflects enemy non-Mental skills next turn."
                        }
                    }
                ]
            },
            {
                "id": "tenten-s-bashousen-coil-of-fire",
                "name": "Bashousen: Coil of Fire",
                "skillimage": "https://i.imgur.com/S2wOVgc.png",
                "skilldescription": "Tenten (S) targets all enemies, dealing 10 damage and 10 affliction damage* to them. They will then receive 5 affliction damage* for the following 3 turns.",
                "energy": [
                    "Taijutsu",
                    "Ninjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Instant",
                    "Affliction*"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "all-enemy",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "tenten_s_coil_of_fire_burn",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "damagePerTurn": 5,
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true,
                            "tooltipText": "This character takes 5 affliction damage each turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "hyuuga-neji-s",
        "characterId": "hyuuga-neji-s",
        "name": "Hyuuga Neji (S)",
        "facePicture": "https://i.imgur.com/GdN4ylI.png",
        "characterdeescription": "The only of the original genins to become a Jounin, Neji has only increased his already powerful set of abilities and skills during the near three years of time. While still being able to rely on his pressure point attacks, Neji is now also able to unleash giant waves of chakra for brutish damage as well.",
        "requiredMissionId": "pride-of-the-hyuuga",
        "skills": [
            {
                "id": "hyuuga-neji-s-eight-trigrams-vacuum-palm",
                "name": "Eight Trigrams Vacuum Palm",
                "skillimage": "https://i.imgur.com/PYtn7Tm.png",
                "skilldescription": "Hyuuga Neji (S) deals 20 damage to one enemy and removes 1 random energy from them.",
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
                        "amount": 20,
                        "scope": "target"
                    },
                    {
                        "type": "remove_chakra",
                        "chakraType": "random",
                        "amount": 1,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "hyuuga-neji-s-eight-trigrams-mountain-crusher",
                "name": "Eight Trigrams Mountain Crusher",
                "skillimage": "https://i.imgur.com/bVSedPE.png",
                "skilldescription": "Hyuuga Neji (S) targets one enemy, destroying any destructible defense they have and dealing 45 damage to them.",
                "energy": [
                    "Taijutsu",
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "destroy_destructible_defense",
                        "scope": "target"
                    },
                    {
                        "type": "damage",
                        "amount": 45,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "hyuuga-neji-s-byakugan-eight-trigrams-field",
                "name": "Byakugan - Eight Trigrams Field",
                "skillimage": "https://i.imgur.com/W4sAefq.png",
                "skilldescription": "For 2 turns, all enemies will be unable to reduce damage or become invulnerable. For 1 turn, any enemy that uses a new harmful skill on Hyuuga Neji (S) will be countered and this skill will be replaced by 'Pressure Point Strike'. This skill is invisible.",
                "energy": [
                    "Bloodline"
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
                        "statusId": "hyuuga_neji_s_eight_trigrams_enemy_debuff",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "tooltipText": "This character cannot reduce damage or become invulnerable."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hyuuga_neji_s_field_counter_trap",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invisible": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterStatusId": "hyuuga_neji_s_countered_by_field",
                            "counterStatusDuration": 2,
                            "counterStatusMetadata": {
                                "harmful": true,
                                "tooltipText": "Countered by Byakugan Field."
                            },
                            "counterApplyStatusToSourceOwner": {
                                "statusId": "hyuuga_neji_s_pressure_point_strike_active",
                                "duration": 1,
                                "metadata": {
                                    "helpful": true,
                                    "skillReplacements": {
                                        "hyuuga-neji-s-byakugan-eight-trigrams-field": "hyuuga-neji-s-pressure-point-strike"
                                    },
                                    "tooltipText": "Byakugan Field is replaced by Pressure Point Strike."
                                }
                            },
                            "tooltipText": "Neji will counter the first harmful skill used on him this turn."
                        }
                    }
                ]
            },
            {
                "id": "hyuuga-neji-s-byakugan-defense",
                "name": "Byakugan Defense",
                "skillimage": "https://i.imgur.com/FXM6jYa.png",
                "skilldescription": "Hyuuga Neji (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "hyuuga_neji_s_byakugan_defense_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "hyuuga-neji-s-pressure-point-strike",
                "name": "Pressure Point Strike",
                "skillimage": "https://i.imgur.com/QTNMUo0.png",
                "skilldescription": "Hyuuga Neji (S) targets one enemy countered by 'Byakugan - Eight Trigrams Field' or this skill, dealing 5 damage and removing 1 random energy from them. The following turn this skill will deal 5 additional damage and will remain replaced. This effect stacks and is cumulative until Hyuuga Neji (S) stops using this skill.",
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
                        "amount": 5,
                        "scope": "target"
                    },
                    {
                        "type": "damage_stacking_consecutive",
                        "stackAmount": 5,
                        "scope": "target"
                    },
                    {
                        "type": "remove_chakra",
                        "chakraType": "random",
                        "amount": 1,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hyuuga_neji_s_pressure_point_strike_chain",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "hyuuga-neji-s-byakugan-eight-trigrams-field": "hyuuga-neji-s-pressure-point-strike"
                            },
                            "tooltipText": "Pressure Point Strike chain active: deals +5 additional damage next turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "hatake-kakashi-s",
        "characterId": "hatake-kakashi-s",
        "name": "Hatake Kakashi (S)",
        "facePicture": "https://i.imgur.com/QkC8m4x.png",
        "characterdeescription": "Kakashi has not let the years pass by idle, and has trained as hard as any other, improving his sharingan and his own unique jutsu. While Kakashi's raikiri is still a potent finisher, he is now also able to rely on his kamui, aiming it at his enemies or even rescuing his allies.",
        "requiredMissionId": "from-teacher-to-partner",
        "skills": [
            {
                "id": "hatake-kakashi-s-lightning-beast-fang",
                "name": "Lightning Beast Fang",
                "skillimage": "https://i.imgur.com/rcVY3zt.png",
                "skilldescription": "Hatake Kakashi (S) deals 25 piercing damage to one enemy and stuns them for 1 turn. The following turn, this skill will be replaced by 'Finishing Raikiri'.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Chakra",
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
                        "statusId": "hatake_kakashi_s_lightning_beast_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "stun": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character is stunned for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hatake_kakashi_s_lightning_beast_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Finishing Raikiri deals 10 additional piercing damage to this character."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hatake_kakashi_s_finishing_raikiri_active",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "turnDurationAnchor": "source_turn",
                            "skillReplacements": {
                                "hatake-kakashi-s-lightning-beast-fang": "hatake-kakashi-s-finishing-raikiri"
                            },
                            "tooltipText": "Lightning Beast Fang is replaced by Finishing Raikiri."
                        }
                    }
                ]
            },
            {
                "id": "hatake-kakashi-s-kakashi-kamui",
                "name": "Kakashi Kamui",
                "skillimage": "https://i.imgur.com/5VLh0hv.png",
                "skilldescription": "If used on an enemy, they will receive 40 piercing damage, and for 1 turn their cooldowns will be increased by 1 and their skills will cost 1 additional random energy. If used on an ally or himself, all harmful effects on them will be removed and they will become invulnerable for 1 turn. This skill ignores invulnerability.",
                "energy": [
                    "Bloodline",
                    "Genjutsu"
                ],
                "target": "single-target",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Mental",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 40,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "isEnemy": true
                        },
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "ignoreInvulnerability": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hatake_kakashi_s_kamui_enemy_debuff",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "isEnemy": true
                        },
                        "metadata": {
                            "harmful": true,
                            "energyCostIncrease": {
                                "random": 1
                            },
                            "cooldownIncrease": 1,
                            "ignoreInvulnerability": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Cooldowns increased by 1 and skills cost 1 additional random energy."
                        }
                    },
                    {
                        "type": "remove_status",
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "isAlly": true
                        },
                        "metadata": {
                            "harmfulOnly": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hatake_kakashi_s_kamui_ally_invul",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "isAlly": true
                        },
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ],
                "ignoreInvulnerability": true
            },
            {
                "id": "hatake-kakashi-s-team-tactics",
                "name": "Team Tactics",
                "skillimage": "https://i.imgur.com/u6PAqZ8.png",
                "skilldescription": "For 3 turns, Hatake Kakashi (S)'s allies will have the cooldown of their skills reduced by 1. The following 3 turns, the first new harmful skill used by one enemy will be copied and will replace this skill for 1 turn. This skill cannot be reflected.",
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
                        "statusId": "hatake_kakashi_s_team_tactics_buff",
                        "duration": 3,
                        "scope": "all-ally",
                        "metadata": {
                            "helpful": true,
                            "cannotBeReflected": true,
                            "cooldownReduction": 1,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterCopySkillReplacementFor": "hatake-kakashi-s-team-tactics",
                            "counterCopySkillReplacementDuration": 1,
                            "tooltipText": "This character has 1 less cooldown on their skills."
                        }
                    }
                ]
            },
            {
                "id": "hatake-kakashi-s-bunshin-stand-in",
                "name": "Bunshin Stand-in",
                "skillimage": "https://i.imgur.com/lp2Q1v2.png",
                "skilldescription": "Hatake Kakashi (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "hatake_kakashi_s_bunshin_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "hatake-kakashi-s-finishing-raikiri",
                "name": "Finishing Raikiri",
                "skillimage": "https://i.imgur.com/aQUkK2t.png",
                "skilldescription": "Hatake Kakashi (S) targets one enemy, dealing 30 piercing damage to them. This skill will deal 10 additional damage to that enemy if they are stunned or if 'Lightning Beast Fang' was used on them the previous turn.",
                "energy": [
                    "Ninjutsu",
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
                        "amount": 30,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "hasAnyStatusId": [
                                "hatake_kakashi_s_lightning_beast_stun",
                                "hatake_kakashi_s_lightning_beast_mark"
                            ]
                        },
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "yamato",
        "characterId": "yamato",
        "name": "Yamato",
        "facePicture": "https://i.imgur.com/bqEBFnr.png",
        "characterdeescription": "A member of the secretive ANBU organization and a man who was once injected with the cells of Hashirama, the 1st Hokage. Due to the cells that live inside of him, Yamato is capable of small scale wood element abilities, from trapping enemies to protecting his comrades.",
        "requiredMissionId": "a-new-team-leader",
        "skills": [
            {
                "id": "yamato-bliss-bringing-hands",
                "name": "Bliss-Bringing Hands",
                "skillimage": "https://i.imgur.com/fa2R9Pp.png",
                "skilldescription": "Yamato targets one enemy, dealing 30 damage to them and making them ignore all helpful effects except energy cost changes for 1 turn.",
                "energy": [
                    "Bloodline",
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
                        "amount": 30,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "yamato_bliss_bringing_hands_nullify",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ignoreHelpfulNonEnergyEffects": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character ignores helpful effects except energy cost changes."
                        }
                    }
                ]
            },
            {
                "id": "yamato-wood-release-wood-clone",
                "name": "Wood Release: Wood Clone",
                "skillimage": "https://i.imgur.com/V0n6c3b.png",
                "skilldescription": "Yamato targets one ally or himself for 1 turn, countering the first physical, energy or strategic skill used against them, dealing 20 damage to the enemy and granting that ally 20 points of destructible defense. This skill is invisible.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "yamato_wood_clone_counter_trap",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "invisible": true,
                            "triggerOnEnemyPhysicalOrStrategicSkill": true,
                            "counterDamage": 20,
                            "counterApplyStatusToRecipient": {
                                "statusId": "yamato_wood_clone_destructible_defense",
                                "duration": 99,
                                "metadata": {
                                    "helpful": true,
                                    "destructibleDefensePoints": 20,
                                    "destructibleDefensePermanent": true,
                                    "tooltipText": "Protected by Wood Clone (20 Destructible Defense)."
                                }
                            },
                            "tooltipText": "Counters the next physical, energy, or strategic skill, dealing 20 damage and granting 20 destructible defense."
                        }
                    }
                ]
            },
            {
                "id": "yamato-wood-release-four-pillar-prison",
                "name": "Wood Release: Four-Pillar Prison",
                "skillimage": "https://i.imgur.com/pMDbi3L.png",
                "skilldescription": "This skill can be used on one enemy or one ally. If used on an enemy, that enemy will have their physical, energy and strategic skills stunned for 2 turns. If used on an ally, that ally will gain 40 points of permanent destructible defense. This skill ignores invulnerability.",
                "energy": [
                    "Bloodline",
                    "Ninjutsu"
                ],
                "target": "single-target",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "yamato_four_pillar_prison_enemy_stun",
                        "duration": 2,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "isEnemy": true
                        },
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "energy",
                                "strategic"
                            ],
                            "ignoreInvulnerability": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character's physical, energy and strategic skills are stunned for 2 turns."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "yamato_four_pillar_prison_ally_defense",
                        "duration": 99,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "isAlly": true
                        },
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 40,
                            "destructibleDefensePermanent": true,
                            "tooltipText": "Gained 40 permanent destructible defense."
                        }
                    }
                ],
                "ignoreInvulnerability": true
            },
            {
                "id": "yamato-wood-release-wood-shelter",
                "name": "Wood Release: Wood Shelter",
                "skillimage": "https://i.imgur.com/UudEEcp.png",
                "skilldescription": "Yamato becomes invulnerable for 1 turn.",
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
                        "statusId": "yamato_wood_shelter_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "maito-gai-s",
        "characterId": "maito-gai-s",
        "name": "Maito Gai (S)",
        "facePicture": "https://i.imgur.com/cyxLCgn.png",
        "characterdeescription": "Still the leader of Team Gai, Gai is not one to let himself fall behind in terms of training and strength. Gai no longer feels the need to go straight into the highest level of gates that he can, instead taking his time, until the time requires the green beast of Konoha to go all out.",
        "requiredMissionId": "the-green-beast",
        "skills": [
            {
                "id": "maito-gai-s-nunchaku-taijutsu",
                "name": "Nunchaku Taijutsu",
                "skillimage": "https://i.imgur.com/dHHQmGI.png",
                "skilldescription": "Maito Gai (S) deals 10 damage to one enemy for 3 turns. During this time, if an enemy uses a new harmful physical skill on Maito Gai (S), he will deal 10 damage to them.*",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Physical",
                    "Action",
                    "Instant*"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "maito_gai_s_nunchaku_action_dot",
                        "duration": 3,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "action": true,
                            "ongoingClass": "action",
                            "damagePerTurn": 10,
                            "tooltipText": "This character takes 10 physical damage each turn from Nunchaku Taijutsu."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "maito_gai_s_nunchaku_retaliation_stance",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "retaliateOnIncomingHarmfulPhysicalDamage": 10,
                            "tooltipText": "This character deals 10 damage to enemies who hit them with a Physical skill."
                        }
                    }
                ]
            },
            {
                "id": "maito-gai-s-fiery-kick",
                "name": "Fiery Kick",
                "skillimage": "https://i.imgur.com/HxQ3okr.png",
                "skilldescription": "Maito Gai (S) targets one enemy, dealing 35 damage to them and reducing all non-affliction damage they deal by 20 for 1 turn.",
                "energy": [
                    "Taijutsu",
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
                        "amount": 35,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "maito_gai_s_fiery_kick_weaken",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "damageDealtFlatModifier": -20,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character deals 20 less non-affliction damage for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "maito-gai-s-single-gate-release",
                "name": "Single Gate Release",
                "skillimage": "https://i.imgur.com/DSUDqoQ.png",
                "skilldescription": "Maito Gai (S) receives 5 affliction damage*, but permanently gains 5 points of damage reduction and increases the damage of 'Nunchaku Taijutsu' and 'Fiery Kick' by 5. At 6 usages of this skill, 'Fiery Kick' will be replaced by 'Morning Peacock', and at 7 usages of this skill, it will be replaced by 'Daytime Tiger'. This skill can only be used 7 times.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "maxUsagesPerMatch": 7,
                "classes": [
                    "Strategic",
                    "Instant",
                    "Affliction*"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 5,
                        "scope": "self",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "maito_gai_s_gate_stack",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "stackable": true,
                            "maxStacks": 7,
                            "damageReductionFlat": 5,
                            "skillDamageBonuses": {
                                "maito-gai-s-nunchaku-taijutsu": 5,
                                "maito-gai-s-fiery-kick": 5
                            },
                            "gaiGateProgression": true,
                            "tooltipText": "Gai has opened an Eight Gate granting 5 damage reduction, 5 skill damage, up to 7 gates."
                        }
                    }
                ]
            },
            {
                "id": "maito-gai-s-muscle-block",
                "name": "Muscle Block",
                "skillimage": "https://i.imgur.com/KgkDleV.png",
                "skilldescription": "Maito Gai (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "maito_gai_s_muscle_block_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "maito-gai-s-morning-peacock",
                "name": "Morning Peacock",
                "skillimage": "https://i.imgur.com/rZHrDmS.png",
                "skilldescription": "Maito Gai (S) deals 60 damage to one enemy and stuns them for 1 turn.",
                "energy": [
                    "Taijutsu",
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
                        "amount": 60,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "maito_gai_s_morning_peacock_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "stun": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character is stunned for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "maito-gai-s-daytime-tiger",
                "name": "Daytime Tiger",
                "skillimage": "https://i.imgur.com/Ip9pKpB.png",
                "skilldescription": "Maito Gai (S) deals 300 damage to one enemy.",
                "energy": [
                    "Taijutsu",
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
                        "amount": 300,
                        "scope": "target"
                    }
                ]
            }
        ]
    },
    {
        "id": "kankuro-s",
        "characterId": "kankuro-s",
        "name": "Kankuro (S)",
        "facePicture": "https://i.imgur.com/Mq5ImWG.png",
        "characterdeescription": "In the last couple years Kankuro has become a Jounin and has created a new puppet. He is now able to harness three puppets at once and is a more versatile combatant. ORIGINAL DESIGN: Yaseen16",
        "requiredMissionId": "the-aspiring-puppet-master",
        "skills": [
            {
                "id": "kankuro-s-kuroari-trap",
                "name": "Kuroari Trap",
                "skillimage": "https://i.imgur.com/n0dVypN.png",
                "skilldescription": "Kankuro (S) targets one enemy, countering any harmful skill they use for 1 turn. If countered, that enemy will take 100% more damage from 'Karasu Knives' the following turn. This skill is invisible until triggered.",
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
                        "statusId": "kankuro_s_kuroari_trap_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "invisible": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterStatusId": "kankuro_s_kuroari_trap_triggered",
                            "counterStatusDuration": 1,
                            "counterStatusMetadata": {
                                "harmful": true,
                                "bonusDamageFromSourceSkillsPercent": 100,
                                "bonusDamageAppliesToSkillIds": [
                                    "kankuro-s-karasu-knives"
                                ],
                                "tooltipText": "Takes 100% more damage from Karasu Knives."
                            },
                            "tooltipText": "The next harmful skill this character uses is countered, increasing Karasu Knives damage by 100%."
                        }
                    }
                ]
            },
            {
                "id": "kankuro-s-karasu-knives",
                "name": "Karasu Knives",
                "skillimage": "https://i.imgur.com/isLgZw1.png",
                "skilldescription": "Kankuro (S) targets an enemy, dealing 20 damage to them. The following turn, that enemy will take 10 affliction damage.*",
                "energy": [
                    "Random",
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
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kankuro_s_karasu_knives_poison",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "onExpireEffects": [
                                {
                                    "type": "damage",
                                    "amount": 10,
                                    "scope": "target",
                                    "metadata": {
                                        "afflictionDamage": true,
                                        "ignoreDamageReduction": true,
                                        "ignoreDestructibleDefense": true
                                    }
                                }
                            ],
                            "tooltipText": "Will take 10 affliction damage next turn."
                        }
                    }
                ]
            },
            {
                "id": "kankuro-s-sanshouo-shield",
                "name": "Sanshouo Shield",
                "skillimage": "https://i.imgur.com/3bqzxTD.png",
                "skilldescription": "For 3 turns, Kankuro (S) and his allies will have 10 points of damage reduction and will ignore harmful non-conditional affliction damage. This skill becomes 'Defensive Puppet Control' for 3 turns after used.",
                "energy": [
                    "Random",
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
                        "statusId": "kankuro_s_sanshouo_shield_buff",
                        "duration": 3,
                        "scope": "all-ally",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 10,
                            "immuneToNonConditionalAfflictionDamage": true,
                            "tooltipText": "This character has 10 damage reduction and ignores non-conditional affliction damage."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kankuro_s_sanshouo_shield_stance",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "kankuro-s-sanshouo-shield": "kankuro-s-defensive-puppet-control"
                            },
                            "tooltipText": "Sanshouo Shield is active: replaced by Defensive Puppet Control."
                        }
                    }
                ]
            },
            {
                "id": "kankuro-s-puppet-distraction",
                "name": "Puppet Distraction",
                "skillimage": "https://i.imgur.com/CSxXuFZ.png",
                "skilldescription": "Kankuro (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "kankuro_s_puppet_distraction_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "kankuro-s-defensive-puppet-control",
                "name": "Defensive Puppet Control",
                "skillimage": "https://i.imgur.com/V0T3xOE.png",
                "skilldescription": "Kankuro (S) targets one ally or himself, granting them 20 points of damage reduction for 1 turn.",
                "energy": [],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kankuro_s_defensive_puppet_control_dr",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 20,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character has 20 damage reduction for 1 turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "temari-s",
        "characterId": "temari-s",
        "name": "Temari (S)",
        "facePicture": "https://i.imgur.com/hTu7W3f.png",
        "characterdeescription": "Temari has grown over the years. She is now a Jounin as well as the sister of Kankuro and Gaara. Temari is also the Hidden Sand Village's ambassador to the Hidden Leaf Village.",
        "requiredMissionId": "the-third-sand-sibling",
        "skills": [
            {
                "id": "temari-s-first-moon",
                "name": "First Moon",
                "skillimage": "https://i.imgur.com/7z5yOKa.png",
                "skilldescription": "'Wind Scythe' will deal 5 additional damage permanently. Temari (S) gains 15 points of damage reduction permanently and this skill becomes 'Second Moon' permanently when used.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "temari_s_first_moon_active",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 15,
                            "skillDamageBonuses": {
                                "temari-s-wind-scythe": 5
                            },
                            "skillReplacements": {
                                "temari-s-first-moon": "temari-s-second-moon"
                            },
                            "tooltipText": "First Moon active: 15 damage reduction, Wind Scythe deals +5 damage."
                        }
                    }
                ]
            },
            {
                "id": "temari-s-ally-protection",
                "name": "Ally Protection",
                "skillimage": "https://i.imgur.com/iQYMkJx.png",
                "skilldescription": "Temari (S) targets one ally. For 1 turn, that ally will gain 20 points of damage reduction and they cannot be killed.",
                "energy": [
                    "Random"
                ],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "temari_s_ally_protection_buff",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 20,
                            "cannotBeKilled": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character has 20 damage reduction and cannot be killed for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "temari-s-wind-scythe",
                "name": "Wind Scythe",
                "skillimage": "https://i.imgur.com/t5cDkdF.png",
                "skilldescription": "Temari (S) deals 25 damage to one enemy.",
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
                        "amount": 25,
                        "scope": "target"
                    }
                ]
            },
            {
                "id": "temari-s-fan-offensive-defense",
                "name": "Fan Offensive Defense",
                "skillimage": "https://i.imgur.com/zAC9lgX.png",
                "skilldescription": "Temari (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "temari_s_fan_offensive_defense_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "temari-s-second-moon",
                "name": "Second Moon",
                "skillimage": "https://i.imgur.com/yim1I1h.png",
                "skilldescription": "Temari (S) ends 'First Moon'. Temari (S) gains 5 points of damage reduction and 10 points of unpierceable damage reduction permanently and 'Wind Scythe' will deal 10 additional damage permanently. This skill becomes 'Third Moon' permanently when used.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "remove_status",
                        "statusId": "temari_s_first_moon_active",
                        "scope": "self"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "temari_s_second_moon_active",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 5,
                            "damageReductionUnpierceableFlat": 10,
                            "skillDamageBonuses": {
                                "temari-s-wind-scythe": 10
                            },
                            "skillReplacements": {
                                "temari-s-first-moon": "temari-s-third-moon",
                                "temari-s-second-moon": "temari-s-third-moon"
                            },
                            "tooltipText": "Second Moon active: 5 DR, 10 unpierceable DR, Wind Scythe deals +10 damage."
                        }
                    }
                ]
            },
            {
                "id": "temari-s-third-moon",
                "name": "Third Moon",
                "skillimage": "https://i.imgur.com/IJVBvYr.png",
                "skilldescription": "Temari (S) deals 20 damage to all enemies and makes them deal 5 less damage for 1 turn.",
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
                        "amount": 20,
                        "scope": "all-enemy"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "temari_s_third_moon_weaken",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "damageDealtFlatModifier": -5,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character deals 5 less damage."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "kazekage-gaara",
        "characterId": "kazekage-gaara",
        "name": "Kazekage Gaara",
        "facePicture": "https://i.imgur.com/iX1Omvr.png",
        "characterdeescription": "After a few short years and much soul-searching, Gaara has risen to be his village's Kazekage. Rather than destroying others he now protects those he cares about to prove his existence. ORIGINAL DESIGN: Liann",
        "requiredMissionId": "finding-his-purpose",
        "skills": [
            {
                "id": "kazekage-gaara-desert-missile",
                "name": "Desert Missile",
                "skillimage": "https://i.imgur.com/0gRwpJG.png",
                "skilldescription": "Kazekage Gaara deals 15 piercing damage to one enemy and reduces their non-affliction damage by 10 for 1 turn. This effect lasts 1 additional turn for each Desert Charge Kazekage Gaara has and then removes all Desert Charges on him.",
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
                        "amount": 15,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kazekage_gaara_desert_missile_weaken",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "damageDealtFlatModifier": -10,
                            "consumeChargeStatusId": "kazekage_gaara_desert_charge",
                            "durationPerChargeBonus": 1,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character deals 10 less non-affliction damage."
                        }
                    }
                ]
            },
            {
                "id": "kazekage-gaara-desert-prison",
                "name": "Desert Prison",
                "skillimage": "https://i.imgur.com/7lhw4ni.png",
                "skilldescription": "Kazekage Gaara deals 25 damage to one enemy and stuns them for 1 turn. This skill grants Kazekage Gaara 1 Desert Charge.",
                "energy": [
                    "Bloodline",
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
                        "amount": 25,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kazekage_gaara_desert_prison_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "stun": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character is stunned for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kazekage_gaara_desert_charge",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "stackable": true,
                            "tooltipText": "Desert Charge active."
                        }
                    }
                ]
            },
            {
                "id": "kazekage-gaara-sand-summoning",
                "name": "Sand Summoning",
                "skillimage": "https://i.imgur.com/75wCs8N.png",
                "skilldescription": "Kazekage Gaara gains 5 points of permanent damage reduction and 1 Desert Charge. His allies gain 10 points of permanent destructible defense. 'Desert Missile' and 'Desert Prison' will deal 5 additional damage permanently. This skill stacks.",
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
                        "statusId": "kazekage_gaara_sand_summoning_buff",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "stackable": true,
                            "damageReductionFlat": 5,
                            "skillDamageBonuses": {
                                "kazekage-gaara-desert-missile": 5,
                                "kazekage-gaara-desert-prison": 5
                            },
                            "tooltipText": "Gaara gains 5 damage reduction and +5 skill damage."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kazekage_gaara_desert_charge",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "stackable": true,
                            "tooltipText": "Desert Charge active."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kazekage_gaara_ally_destructible_defense",
                        "duration": 99,
                        "scope": "all-ally",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 10,
                            "destructibleDefensePermanent": true,
                            "tooltipText": "Protected by Sand Summoning (10 permanent Destructible Defense)."
                        }
                    }
                ]
            },
            {
                "id": "kazekage-gaara-sand-sphere",
                "name": "Sand Sphere",
                "skillimage": "https://i.imgur.com/ISeDMEa.png",
                "skilldescription": "Kazekage Gaara becomes invulnerable for 1 turn.",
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
                        "statusId": "kazekage_gaara_sand_sphere_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "yakushi-kabuto-s",
        "characterId": "yakushi-kabuto-s",
        "name": "Yakushi Kabuto (S)",
        "facePicture": "https://i.imgur.com/bFuiE0L.png",
        "characterdeescription": "Kabuto is the loyal servant of Orochimaru and is a very dangerous missing-nin. He is a calculating individual who is both accomplished at combat and healing.",
        "requiredMissionId": "a-double-agent",
        "skills": [
            {
                "id": "yakushi-kabuto-s-charging-mystical-palm",
                "name": "Charging Mystical Palm",
                "skillimage": "https://i.imgur.com/AdyJI48.png",
                "skilldescription": "Yakushi Kabuto (S) deals 20 damage to one enemy. For 1 turn, that enemy will ignore all helpful effects except energy cost changes.",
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
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "yakushi_kabuto_s_charging_palm_nullify",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ignoreHelpfulNonEnergyEffects": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character ignores helpful effects except energy cost changes."
                        }
                    }
                ]
            },
            {
                "id": "yakushi-kabuto-s-dead-soul-technique",
                "name": "Dead Soul Technique",
                "skillimage": "https://i.imgur.com/KeMc7ui.png",
                "skilldescription": "Yakushi Kabuto (S) targets one enemy, dealing 30 piercing damage to them. For the rest of the game, that enemy will ignore healing effects.",
                "energy": [
                    "Ninjutsu",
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
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "yakushi_kabuto_s_dead_soul_curse",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "ignoreHealing": true,
                            "tooltipText": "This character cannot be healed for the rest of the game."
                        }
                    }
                ]
            },
            {
                "id": "yakushi-kabuto-s-medical-ninjutsu",
                "name": "Medical Ninjutsu",
                "skillimage": "https://i.imgur.com/BtimDkr.png",
                "skilldescription": "Yakushi Kabuto (S) heals one ally or himself for 25 health and removes all enemy affliction skills from them.",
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
                        "amount": 25,
                        "scope": "target"
                    },
                    {
                        "type": "remove_status",
                        "scope": "target",
                        "metadata": {
                            "afflictionOnly": true,
                            "harmfulOnly": true
                        }
                    }
                ]
            },
            {
                "id": "yakushi-kabuto-s-precise-evasion",
                "name": "Precise Evasion",
                "skillimage": "https://i.imgur.com/WaHCzhg.png",
                "skilldescription": "Yakushi Kabuto (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "yakushi_kabuto_s_precise_evasion_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "orochimaru-s",
        "characterId": "orochimaru-s",
        "name": "Orochimaru (S)",
        "facePicture": "https://i.imgur.com/I8WePdy.png",
        "characterdeescription": "Orochimaru returns, strong as ever and with some new tricks up his sleeve, but his body seems to be on borrowed time.",
        "requiredMissionId": "return-of-the-snake",
        "skills": [
            {
                "id": "orochimaru-s-second-skin",
                "name": "Second Skin",
                "skillimage": "https://i.imgur.com/LW8QXSc.png",
                "skilldescription": "Orochimaru (S) sets his health to 100 (this is a healing effect). This skill will be replaced by 'Triple Rashoumon' permanently.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "set_health",
                        "amount": 100,
                        "isHealingEffect": true,
                        "scope": "self"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "orochimaru_s_triple_rashoumon_permanent_replacement",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillReplacements": {
                                "orochimaru-s-second-skin": "orochimaru-s-triple-rashoumon"
                            },
                            "tooltipText": "Second Skin replaced by Triple Rashoumon."
                        }
                    }
                ]
            },
            {
                "id": "orochimaru-s-sword-snake-horde",
                "name": "Sword Snake Horde",
                "skillimage": "https://i.imgur.com/AtllSnq.png",
                "skilldescription": "Orochimaru (S) deals 20 affliction damage to one enemy. For 1 turn, the stun effects of their skills will last 1 turn less.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "orochimaru_s_sword_snake_horde_stun_reduction",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "stunDurationReduction": 1,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Stun effects of skills last 1 turn less for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "orochimaru-s-extended-kusanagi",
                "name": "Extended Kusanagi",
                "skillimage": "https://i.imgur.com/H9vu4aA.png",
                "skilldescription": "Orochimaru (S) targets one enemy. That enemy has their non-mental skills stunned for 2 turns. During this time, this enemy takes 20 piercing damage each turn.",
                "energy": [
                    "Taijutsu",
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Physical",
                    "Control"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "orochimaru_s_extended_kusanagi_control",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "control": true,
                            "ongoingClass": "control",
                            "damagePerTurn": 20,
                            "ignoreDamageReduction": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "energy",
                                "strategic",
                                "ninjutsu"
                            ],
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character is stunned for non-mental skills and takes 20 piercing damage per turn."
                        }
                    }
                ]
            },
            {
                "id": "orochimaru-s-ground-mobility",
                "name": "Ground Mobility",
                "skillimage": "https://i.imgur.com/RWYh63j.png",
                "skilldescription": "Orochimaru (S) becomes invulnerable for 1 turn.",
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
                        "statusId": "orochimaru_s_ground_mobility_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "orochimaru-s-triple-rashoumon",
                "name": "Triple Rashoumon",
                "skillimage": "https://i.imgur.com/cNLf2Mq.png",
                "skilldescription": "Orochimaru (S) targets both teams. For 2 turns, Orochimaru (S)'s team will be invulnerable to harmful skills. For 1 turn, the enemy team will be invulnerable to harmful skills. This skill cannot be countered or reflected.",
                "energy": [
                    "Ninjutsu",
                    "Ninjutsu",
                    "Random"
                ],
                "target": "all-characters",
                "damage": 0,
                "cooldown": 5,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "orochimaru_s_triple_rashoumon_team_invul",
                        "duration": 2,
                        "scope": "all-ally",
                        "metadata": {
                            "helpful": true,
                            "cannotBeCountered": true,
                            "cannotBeReflected": true,
                            "invulnerableToHarmfulSkills": true,
                            "tooltipText": "This character is invulnerable to harmful skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "orochimaru_s_triple_rashoumon_enemy_invul",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "helpful": true,
                            "cannotBeCountered": true,
                            "cannotBeReflected": true,
                            "invulnerableToHarmfulSkills": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character is invulnerable to harmful skills."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "four-tails-kyuubi-naruto",
        "characterId": "four-tails-kyuubi-naruto",
        "name": "Four Tails Kyuubi Naruto",
        "facePicture": "https://i.imgur.com/JwO8ylH.png",
        "characterdeescription": "Naruto, after giving into his rage and manifesting a fourth tail, ceases to be himself. In this state, Naruto becomes a mindless being of rage and destruction - but the price is his own life.",
        "requiredMissionId": "what-lies-beneath",
        "skills": [
            {
                "id": "four-tails-kyuubi-naruto-transformation",
                "name": "Four Tails Transformation",
                "skillimage": "https://i.imgur.com/KqbxHIZ.png",
                "skilldescription": "Four Tails Kyuubi Naruto gains 15 points of unpierceable damage reduction and 15 points of destructible defense permanently. He takes 5 affliction damage* each turn. He ignores healing effects and enemy stun effects. Four Tails Kyuubi Naruto can use 'Shockwave Smash' and 'Compressed Chakra Blast' while this skill is active. This skill becomes 'Enrage' permanently. This skill cannot be removed.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant",
                    "Affliction*"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "four_tails_kyuubi_transformation_stance",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionUnpierceableFlat": 15,
                            "destructibleDefensePoints": 15,
                            "destructibleDefensePermanent": true,
                            "damagePerTurn": 5,
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true,
                            "ignoreHealing": true,
                            "immuneToStun": true,
                            "cannotBeRemoved": true,
                            "skillReplacements": {
                                "four-tails-kyuubi-naruto-transformation": "four-tails-kyuubi-naruto-enrage"
                            },
                            "tooltipText": "Four Tails Transformation is active: 15 unpierceable DR, takes 5 affliction damage per turn, immune to healing and stuns."
                        }
                    }
                ]
            },
            {
                "id": "four-tails-kyuubi-naruto-shockwave-smash",
                "name": "Shockwave Smash",
                "skillimage": "https://i.imgur.com/pNtv4Ur.png",
                "skilldescription": "Four Tails Kyuubi Naruto deals 20 damage to all enemies. This skill may only be used during 'Four Tails Transformation' and cannot be reflected.",
                "energy": [
                    "Random",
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
                        "amount": 20,
                        "scope": "all-enemy",
                        "condition": {
                            "scope": "self",
                            "hasStatusId": "four_tails_kyuubi_transformation_stance"
                        },
                        "metadata": {
                            "cannotBeReflected": true
                        }
                    }
                ]
            },
            {
                "id": "four-tails-kyuubi-naruto-compressed-chakra-blast",
                "name": "Compressed Chakra Blast",
                "skillimage": "https://i.imgur.com/E0fppGJ.png",
                "skilldescription": "Four Tails Kyuubi Naruto deals 50 piercing damage to one enemy. This skill may only be used during 'Four Tails Transformation' and cannot be reflected.",
                "energy": [
                    "Random",
                    "Random",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 50,
                        "scope": "target",
                        "condition": {
                            "scope": "self",
                            "hasStatusId": "four_tails_kyuubi_transformation_stance"
                        },
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "cannotBeReflected": true
                        }
                    }
                ]
            },
            {
                "id": "four-tails-kyuubi-naruto-skin-of-chakra",
                "name": "Skin of Chakra",
                "skillimage": "https://i.imgur.com/BRrJuMb.png",
                "skilldescription": "Four Tails Kyuubi Naruto becomes invulnerable for 1 turn.",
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
                        "statusId": "four_tails_kyuubi_skin_of_chakra_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "four-tails-kyuubi-naruto-enrage",
                "name": "Enrage",
                "skillimage": "https://i.imgur.com/NgRmGUF.png",
                "skilldescription": "Four Tails Kyuubi Naruto takes 10 affliction damage*. For 2 turns, 'Shockwave Smash' will deal 5 additional damage and 'Compressed Chakra Blast' will cost 1 random energy less.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Strategic",
                    "Instant",
                    "Affliction*"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "self",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "four_tails_kyuubi_enrage_buff",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "four-tails-kyuubi-naruto-shockwave-smash": 5
                            },
                            "skillCostOverridesBySkillId": {
                                "four-tails-kyuubi-naruto-compressed-chakra-blast": {
                                    "energy": [
                                        "Random",
                                        "Random"
                                    ]
                                }
                            },
                            "tooltipText": "Shockwave Smash deals +5 damage and Compressed Chakra Blast costs 1 less energy."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "kisame-body-double",
        "characterId": "kisame-body-double",
        "name": "Kisame Body Double",
        "facePicture": "https://i.imgur.com/iNA5D02.png",
        "characterdeescription": "By using one of Pain's techniques a Sand Nin spy for Akatsuki is changed to look like Kisame. The body double is controlled by Kisame but only has a third of his chakra.",
        "requiredMissionId": "return-of-a-rival",
        "skills": [
            {
                "id": "kisame-body-double-explosive-water-shock-wave",
                "name": "Explosive Water Shock Wave",
                "skillimage": "https://i.imgur.com/QKfBldd.png",
                "skilldescription": "For 4 turns, Kisame Body Double and his allies will lose 1 less energy if a energy removal or stealing skill is used on them. For 4 turns, all enemies who use a new skill will have the cooldown of that skill increased by 2 turns. During this time, 'Water Prison Technique' and 'Five Man-Eating Sharks' will be improved and this skill will be replaced by 'Sentient Water Disabling'.",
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
                        "statusId": "kisame_body_double_shock_wave_stance",
                        "duration": 4,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "energyDrainResistance": 1,
                            "enemySkillCooldownIncreaseOnUse": 2,
                            "skillReplacements": {
                                "kisame-body-double-explosive-water-shock-wave": "kisame-body-double-sentient-water-disabling"
                            },
                            "skillCostOverridesBySkillId": {
                                "kisame-body-double-water-prison-technique": {
                                    "energy": [
                                        "Random"
                                    ]
                                },
                                "kisame-body-double-five-man-eating-sharks": {
                                    "energy": [
                                        "Genjutsu"
                                    ]
                                }
                            },
                            "tooltipText": "Explosive Water Shock Wave active: enemies suffer +2 CD on skills, energy drain reduced by 1."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kisame_body_double_drain_resistance_team",
                        "duration": 4,
                        "scope": "all-ally",
                        "metadata": {
                            "helpful": true,
                            "energyDrainResistance": 1,
                            "tooltipText": "Loses 1 less energy when energy is removed or stolen."
                        }
                    }
                ]
            },
            {
                "id": "kisame-body-double-water-prison-technique",
                "name": "Water Prison Technique",
                "skillimage": "https://i.imgur.com/U1Q3tsi.png",
                "skilldescription": "Kisame Body Double deals 15 piercing damage to one enemy, stuns their non-strategic skills for 1 turn and makes them invulnerable to friendly skills also for 1 turn. During this time, Kisame Body Double gains 15 points of damage reduction. During 'Explosive Water Shock Wave', this skill costs 1 random energy instead.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Chakra",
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
                        "type": "apply_status",
                        "statusId": "kisame_body_double_water_prison_stun",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotUseSkillClasses": [
                                "physical",
                                "energy",
                                "mental",
                                "ninjutsu"
                            ],
                            "invulnerableToFriendlySkills": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Non-strategic skills are stunned and invulnerable to friendly skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "kisame_body_double_water_prison_dr",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "damageReductionFlat": 15,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Gained 15 damage reduction."
                        }
                    }
                ]
            },
            {
                "id": "kisame-body-double-five-man-eating-sharks",
                "name": "Five Man-Eating Sharks",
                "skillimage": "https://i.imgur.com/ZYiHeHQ.png",
                "skilldescription": "Kisame Body Double deals 25 damage to one enemy for 2 turns. During 'Explosive Water Shock Wave', this skill costs 1 random energy less.",
                "energy": [
                    "Ninjutsu",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Chakra",
                    "Action"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kisame_body_double_sharks_action_dot",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "action": true,
                            "ongoingClass": "action",
                            "damagePerTurn": 25,
                            "tooltipText": "This character takes 25 Energy damage each turn."
                        }
                    }
                ]
            },
            {
                "id": "kisame-body-double-samehada-block",
                "name": "Samehada Block",
                "skillimage": "https://i.imgur.com/Yu8K5hE.png",
                "skilldescription": "Kisame Body Double becomes invulnerable for 1 turn.",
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
                        "statusId": "kisame_body_double_samehada_block_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "kisame-body-double-sentient-water-disabling",
                "name": "Sentient Water Disabling",
                "skillimage": "https://i.imgur.com/IsLCn9B.png",
                "skilldescription": "Kisame Body Double targets himself or an ally. For 1 turn, the first harmful non-mental skill used on the target will be countered and the countered enemy will have 'Water Prison Technique' applied on them. This skill is invisible.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-ally",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "kisame_body_double_sentient_water_trap",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "invisible": true,
                            "triggerOnEnemyHarmfulNonMental": true,
                            "counterStatusId": "kisame_body_double_water_prison_stun",
                            "counterStatusDuration": 1,
                            "counterStatusMetadata": {
                                "harmful": true,
                                "cannotUseSkillClasses": [
                                    "physical",
                                    "energy",
                                    "mental",
                                    "ninjutsu"
                                ],
                                "invulnerableToFriendlySkills": true,
                                "tooltipText": "Non-strategic skills stunned and invulnerable to friendly skills."
                            },
                            "tooltipText": "Counters the next harmful non-mental skill."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "itachi-body-double",
        "characterId": "itachi-body-double",
        "name": "Itachi Body Double",
        "facePicture": "https://i.imgur.com/E7mAnm3.png",
        "characterdeescription": "By using one of Pain's techniques a Sand Nin spy for Akatsuki is changed to look like Itachi. The body double is controlled by Itachi but only has a third of his chakra.",
        "requiredMissionId": "the-real-itachi",
        "skills": [
            {
                "id": "itachi-body-double-finger-genjutsu",
                "name": "Finger Genjutsu",
                "skillimage": "https://i.imgur.com/YZXkMwP.png",
                "skilldescription": "Itachi Body Double targets one enemy. If the affected enemy uses a new harmful skill, that skill will be countered, that enemy will take 10 damage, and Itachi Body Double will gain 1 genjutsu energy. The target of this skill is invisible.",
                "energy": [
                    "Genjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Mental",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "itachi_body_double_finger_genjutsu_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "invisible": true,
                            "triggerOnEnemyHarmfulSkill": true,
                            "counterDamage": 10,
                            "counterApplyStatusToSourceOwner": {
                                "statusId": "itachi_body_double_finger_gain_chakra",
                                "duration": 1,
                                "metadata": {
                                    "onApplyGainChakra": {
                                        "chakraType": "genjutsu",
                                        "amount": 1
                                    }
                                }
                            },
                            "tooltipText": "The next harmful skill this character uses is countered for 10 damage and 1 Genjutsu chakra."
                        }
                    }
                ]
            },
            {
                "id": "itachi-body-double-genjutsu-reversal",
                "name": "Genjutsu Reversal",
                "skillimage": "https://i.imgur.com/ZVPp494.png",
                "skilldescription": "For 2 turns, if any enemy uses a non-mental skill on Itachi Body Double, he will reflect that skill onto the enemy who used it. This skill is invisible.",
                "energy": [
                    "Bloodline",
                    "Genjutsu"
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
                        "statusId": "itachi_body_double_genjutsu_reversal_reflect",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "invisible": true,
                            "reflectOnEnemyHarmfulNonMental": true,
                            "tooltipText": "This character reflects non-Mental skills back to the attacker."
                        }
                    }
                ]
            },
            {
                "id": "itachi-body-double-fire-release-fireball",
                "name": "Fire Release: Fireball",
                "skillimage": "https://i.imgur.com/rIju3Zc.png",
                "skilldescription": "Itachi Body Double deals 20 damage to one enemy. The following turn, all enemies take an additional 10 affliction damage.*",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Chakra",
                    "Instant",
                    "Affliction*"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target"
                    },
                    {
                        "type": "apply_status",
                        "statusId": "itachi_body_double_fireball_burn",
                        "duration": 1,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "onExpireEffects": [
                                {
                                    "type": "damage",
                                    "amount": 10,
                                    "scope": "target",
                                    "metadata": {
                                        "afflictionDamage": true,
                                        "ignoreDamageReduction": true,
                                        "ignoreDestructibleDefense": true
                                    }
                                }
                            ],
                            "tooltipText": "All enemies will take 10 affliction damage next turn."
                        }
                    }
                ]
            },
            {
                "id": "itachi-body-double-illusionary-raven-bunshin",
                "name": "Illusionary Raven Bunshin",
                "skillimage": "https://i.imgur.com/RuNxccO.png",
                "skilldescription": "Itachi Body Double becomes invulnerable for 1 turn.",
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
                        "statusId": "itachi_body_double_raven_bunshin_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "deidara",
        "characterId": "deidara",
        "name": "Deidara",
        "facePicture": "https://i.imgur.com/Wgw4vZ4.png",
        "characterdeescription": "A former ninja of the Earth Village and now a junior Akatsuki member, Deidara is able to fuse clay and chakra to create devastating explosives. ORIGINAL DESIGN: Liann",
        "requiredMissionId": "a-true-artist",
        "skills": [
            {
                "id": "deidara-c1-birds",
                "name": "C1: Birds",
                "skillimage": "https://i.imgur.com/N4ocNTw.png",
                "skilldescription": "Deidara deals 10 piercing damage to one enemy for 2 turns. During this skill Deidara will be invulnerable to mental skills and this enemy's energy skills will deal 10 less damage*. 'Art is a Bang!' will deal 5 additional damage permanently*. This effect stacks.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Chakra",
                    "Action",
                    "Instant*"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "deidara_c1_birds_action_dot",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "action": true,
                            "ongoingClass": "action",
                            "damagePerTurn": 10,
                            "ignoreDamageReduction": true,
                            "skillClassDamageDealtModifiers": {
                                "energy": -10
                            },
                            "tooltipText": "This character takes 10 piercing damage each turn, and their Energy skills deal 10 less damage."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "deidara_c1_birds_mental_invul",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "invulnerableToMentalSkills": true,
                            "tooltipText": "This character is invulnerable to Mental skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "deidara_art_is_a_bang_boost",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "stackable": true,
                            "skillDamageBonuses": {
                                "deidara-art-is-a-bang": 5
                            },
                            "tooltipText": "Art is a Bang! deals +5 additional damage permanently."
                        }
                    }
                ]
            },
            {
                "id": "deidara-c1-centipede",
                "name": "C1: Centipede",
                "skillimage": "https://i.imgur.com/zAYKfoK.png",
                "skilldescription": "Deidara deals 25 piercing damage to one enemy. For 1 turn Deidara will be invulnerable to energy skills and this enemy's physical skills will deal 10 less damage. 'Art is a Bang!' will deal 5 additional damage permanently. This effect stacks.",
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
                        "amount": 25,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "deidara_c1_centipede_energy_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerableToEnergySkills": true,
                            "tooltipText": "This character is invulnerable to Energy skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "deidara_c1_centipede_physical_weaken",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "skillClassDamageDealtModifiers": {
                                "physical": -10
                            },
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Physical skills deal 10 less damage for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "deidara_art_is_a_bang_boost",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "stackable": true,
                            "skillDamageBonuses": {
                                "deidara-art-is-a-bang": 5
                            },
                            "tooltipText": "Art is a Bang! deals +5 additional damage permanently."
                        }
                    }
                ]
            },
            {
                "id": "deidara-art-is-a-bang",
                "name": "Art is a Bang!",
                "skillimage": "https://i.imgur.com/ldD9EAu.png",
                "skilldescription": "Deidara deals 25 piercing damage to all enemies. Deidara will instantly die after this skill is used. This skill cannot be countered or reflected and its self-death effect cannot be ignored.",
                "energy": [
                    "Bloodline",
                    "Ninjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 25,
                        "scope": "all-enemy",
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "cannotBeCountered": true,
                            "cannotBeReflected": true
                        }
                    },
                    {
                        "type": "instant_kill",
                        "scope": "self",
                        "metadata": {
                            "cannotBeIgnored": true
                        }
                    }
                ]
            },
            {
                "id": "deidara-clay-mold",
                "name": "Clay Mold",
                "skillimage": "https://i.imgur.com/5z4UE9Q.png",
                "skilldescription": "Deidara gains 5 points of permanent destructible defense. This effect stacks. The first time this skill is used, it replaces 'C1: Birds' and 'C1: Centipede' with their alternative versions. The second time this skill is used Deidara's skills will revert back to their original versions.",
                "energy": [],
                "target": "self",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "deidara_clay_mold_stance",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 5,
                            "destructibleDefensePermanent": true,
                            "deidaraClayMoldToggle": true,
                            "tooltipText": "Deidara has molded clay granting 5 destructible defense: alternate skills toggled."
                        }
                    }
                ]
            },
            {
                "id": "deidara-c3-statue",
                "name": "C3: Statue",
                "skillimage": "https://i.imgur.com/JmF9ILU.png",
                "skilldescription": "Deidara deals 35 piercing damage to one enemy. For 1 turn Deidara will be invulnerable to physical skills and this enemy's mental skills will deal 10 less damage. 'Art is a Bang!' will deal 5 additional damage permanently. This effect stacks.",
                "energy": [
                    "Ninjutsu",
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
                        "amount": 35,
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "deidara_c3_statue_physical_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerableToPhysicalSkills": true,
                            "tooltipText": "This character is invulnerable to Physical skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "deidara_c3_statue_mental_weaken",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "skillClassDamageDealtModifiers": {
                                "mental": -10
                            },
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Mental skills deal 10 less damage for 1 turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "deidara_art_is_a_bang_boost",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "stackable": true,
                            "skillDamageBonuses": {
                                "deidara-art-is-a-bang": 5
                            },
                            "tooltipText": "Art is a Bang! deals +5 additional damage permanently."
                        }
                    }
                ]
            },
            {
                "id": "deidara-c2-dragon",
                "name": "C2: Dragon",
                "skillimage": "https://i.imgur.com/vXzUE7g.png",
                "skilldescription": "For 2 turns, all enemies will take 10 piercing damage if they use a new skill. During this time they will take 5 additional damage from energy skills and 'Clay Mold' will grant 10 additional destructible defense.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Chakra",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "deidara_c2_dragon_field",
                        "duration": 2,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "damageOnSkillUsePiercing": 10,
                            "damageTakenFromSkillClassModifiers": {
                                "energy": 5
                            },
                            "tooltipText": "This character takes 10 piercing damage when using a skill and 5 additional damage from Energy skills."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "deidara_c2_dragon_clay_mold_amp",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "clayMoldExtraDefense": 10,
                            "tooltipText": "Clay Mold grants 10 additional destructible defense."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "hiruko-sasori",
        "characterId": "hiruko-sasori",
        "name": "Hiruko Sasori",
        "facePicture": "https://i.imgur.com/TA5UaWE.png",
        "characterdeescription": "Hiruko is a puppet used by the Akatsuki shinobi, Sasori. Serving as a \"puppet armor\", it allowed Sasori to hide inside of it. Hiruko is a human puppet made from the corpse of a renowned shinobi - this puppet is also Sasori's favorite. ORIGINAL DESIGN: Liann",
        "requiredMissionId": "covering-puppet",
        "skills": [
            {
                "id": "hiruko-sasori-poisonous-tail-stab",
                "name": "Poisonous Tail Stab",
                "skillimage": "https://i.imgur.com/mkBepem.png",
                "skilldescription": "Hiruko Sasori deals 10 affliction damage to one enemy, who will take 5 affliction damage each following turn permanently. This skill stacks.",
                "energy": [
                    "Taijutsu"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 10,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hiruko_sasori_poisonous_tail_poison",
                        "duration": 99,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "stackable": true,
                            "damagePerTurn": 5,
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true,
                            "tooltipText": "This character takes 5 affliction damage each turn."
                        }
                    }
                ]
            },
            {
                "id": "hiruko-sasori-sand-clone-trap",
                "name": "Sand Clone Trap",
                "skillimage": "https://i.imgur.com/aaIW9Km.png",
                "skilldescription": "For 1 turn, Hiruko Sasori will ignore all enemy damage dealt. Every enemy that use a new non-strategic skill on him during this time will take 10 affliction damage instantly and then take 10 affliction damage permanently. This skill stacks and ends when Hiruko Sasori dies. This skill is invisible.",
                "energy": [
                    "Ninjutsu"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 2,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "hiruko_sasori_sand_clone_trap_active",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invisible": true,
                            "invulnerableToEnemyDamage": true,
                            "triggerOnEnemyHarmfulNonStrategic": true,
                            "counterDamage": 10,
                            "counterDamageIgnoresReduction": true,
                            "counterDamageIgnoresDestructibleDefense": true,
                            "counterStatusId": "hiruko_sasori_sand_clone_poison_perm",
                            "counterStatusDuration": 99,
                            "counterStatusMetadata": {
                                "harmful": true,
                                "stackable": true,
                                "damagePerTurn": 10,
                                "afflictionDamage": true,
                                "ignoreDamageReduction": true,
                                "ignoreDestructibleDefense": true,
                                "tooltipText": "Taking 10 permanent affliction damage per turn."
                            },
                            "tooltipText": "This character ignores enemy damage and poisons attackers for 10 instant damage and 10 permanent damage."
                        }
                    }
                ]
            },
            {
                "id": "hiruko-sasori-puppet-reveal",
                "name": "Puppet Reveal",
                "skillimage": "https://i.imgur.com/YOqOLrm.png",
                "skilldescription": "Hiruko Sasori removes all enemy affliction skills on him then becomes invulnerable to energy and affliction skills for 3 turns. During this time, 'Poisonous Tail Stab' will be replaced by 'Eight Waves of Needles' and 'Sand Clone Trap' will be replaced by 'Prosthetic Arm Senbon'.",
                "energy": [
                    "Random"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 5,
                "classes": [
                    "Strategic",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "remove_status",
                        "scope": "self",
                        "metadata": {
                            "afflictionOnly": true,
                            "harmfulOnly": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hiruko_sasori_puppet_reveal_active",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "invulnerableToEnergySkills": true,
                            "invulnerableToAfflictionSkills": true,
                            "skillReplacements": {
                                "hiruko-sasori-poisonous-tail-stab": "hiruko-sasori-eight-waves-of-needles",
                                "hiruko-sasori-sand-clone-trap": "hiruko-sasori-prosthetic-arm-senbon"
                            },
                            "tooltipText": "Puppet Reveal active: Invulnerable to energy and affliction skills."
                        }
                    }
                ]
            },
            {
                "id": "hiruko-sasori-tail-deflection",
                "name": "Tail Deflection",
                "skillimage": "https://i.imgur.com/KdJD3ve.png",
                "skilldescription": "Hiruko Sasori becomes invulnerable for 1 turn.",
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
                        "statusId": "hiruko_sasori_tail_deflection_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "hiruko-sasori-eight-waves-of-needles",
                "name": "Eight Waves of Needles",
                "skillimage": "https://i.imgur.com/Ossz08T.png",
                "skilldescription": "Hiruko Sasori removes all enemy affliction skills on his team and then deals 5 affliction damage to all enemies each turn permanently. This skill stacks.",
                "energy": [
                    "Taijutsu",
                    "Ninjutsu"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "remove_status",
                        "scope": "all-ally",
                        "metadata": {
                            "afflictionOnly": true,
                            "harmfulOnly": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hiruko_sasori_eight_waves_dot",
                        "duration": 99,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "stackable": true,
                            "damagePerTurn": 5,
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true,
                            "tooltipText": "This character takes 5 affliction damage each turn."
                        }
                    }
                ]
            },
            {
                "id": "hiruko-sasori-prosthetic-arm-senbon",
                "name": "Prosthetic Arm Senbon",
                "skillimage": "https://i.imgur.com/GpzHQEE.png",
                "skilldescription": "Hiruko Sasori removes all enemy affliction skills on his team and then deals 5 piercing damage and 5 affliction damage* to all enemies for 3 turns. When this skill ends, Hiruko Sasori will become invulnerable for 1 turn. This skill ends if Hiruko Sasori dies.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 3,
                "classes": [
                    "Physical",
                    "Instant",
                    "Affliction*"
                ],
                "effects": [
                    {
                        "type": "remove_status",
                        "scope": "all-ally",
                        "metadata": {
                            "afflictionOnly": true,
                            "harmfulOnly": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "hiruko_sasori_prosthetic_arm_dot",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "damagePerTurn": 5,
                            "ignoreDamageReduction": true,
                            "afflictionDamagePerTurn": 5,
                            "onExpireEffects": [
                                {
                                    "type": "apply_status",
                                    "statusId": "hiruko_sasori_prosthetic_arm_end_invul",
                                    "duration": 1,
                                    "scope": "source",
                                    "metadata": {
                                        "helpful": true,
                                        "invulnerable": true,
                                        "tooltipText": "Invulnerable for 1 turn."
                                    }
                                }
                            ],
                            "tooltipText": "This character takes 5 piercing damage and 5 affliction damage each turn."
                        }
                    }
                ]
            }
        ]
    },
    {
        "id": "sasori-of-the-red-sand",
        "characterId": "sasori-of-the-red-sand",
        "name": "Sasori of the Red Sand",
        "facePicture": "https://i.imgur.com/EJRSPPq.png",
        "characterdeescription": "Sasori is a senior Akatsuki member and a legendary puppet master. He is even rumored to have defeated an entire nation with puppets alone. ORIGINAL DESIGN: Pavera",
        "requiredMissionId": "master-of-puppets",
        "skills": [
            {
                "id": "sasori-of-the-red-sand-thousand-hands",
                "name": "Thousand Hands",
                "skillimage": "https://i.imgur.com/0YTQQqA.png",
                "skilldescription": "Sasori of the Red Sand deals 10 damage to one enemy for 2 turns and gains 5 points of permanent destructible defense each turn. If 'Poison Gas' is used on the target in the following turn, it will last 1 additional turn on them*. The target of this skill will take 5 additional damage from 'Poison Gas' for 1 turn*.",
                "energy": [
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 1,
                "classes": [
                    "Physical",
                    "Action",
                    "Instant*"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "sasori_red_sand_thousand_hands_dot",
                        "duration": 2,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "action": true,
                            "ongoingClass": "action",
                            "damagePerTurn": 10,
                            "bonusDamageFromSourceSkillsFlat": 5,
                            "bonusDamageAppliesToSkillIds": [
                                "sasori-of-the-red-sand-poison-gas"
                            ],
                            "tooltipText": "This character takes 10 physical damage each turn and 5 additional damage from Poison Gas."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sasori_red_sand_thousand_hands_dd",
                        "duration": 2,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "ongoingClass": "action",
                            "destructibleDefensePointsPerTurn": 5,
                            "destructibleDefensePermanent": true,
                            "tooltipText": "Gaining 5 permanent destructible defense per turn."
                        }
                    }
                ]
            },
            {
                "id": "sasori-of-the-red-sand-poison-gas",
                "name": "Poison Gas",
                "skillimage": "https://i.imgur.com/ct8Y9cl.png",
                "skilldescription": "Sasori of the Red Sand deals 10 affliction damage to one enemy for 4 turns and gains 10 points of permanent destructible defense. During this time, if that enemy uses a new skill, they will be dealt 5 affliction damage. This skill lasts 1 additional turn if the enemy is affected by 'Thousand Hands'. This skill stacks.",
                "energy": [
                    "Random",
                    "Random"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "sasori_red_sand_poison_gas_dot",
                        "duration": 4,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "missingStatusId": "sasori_red_sand_thousand_hands_dot"
                        },
                        "metadata": {
                            "harmful": true,
                            "stackable": true,
                            "damagePerTurn": 10,
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true,
                            "damageOnSkillUseAffliction": 5,
                            "tooltipText": "This character takes 10 affliction damage each turn and 5 affliction damage when using a skill."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sasori_red_sand_poison_gas_dot",
                        "duration": 5,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "hasStatusId": "sasori_red_sand_thousand_hands_dot"
                        },
                        "metadata": {
                            "harmful": true,
                            "stackable": true,
                            "damagePerTurn": 10,
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true,
                            "damageOnSkillUseAffliction": 5,
                            "tooltipText": "This character takes 10 affliction damage each turn and 5 affliction damage when using a skill."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sasori_red_sand_poison_gas_dd",
                        "duration": 99,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 10,
                            "destructibleDefensePermanent": true,
                            "tooltipText": "Gained 10 permanent destructible defense."
                        }
                    }
                ]
            },
            {
                "id": "sasori-of-the-red-sand-iron-sand",
                "name": "Iron Sand",
                "skillimage": "https://i.imgur.com/Dnv7UG4.png",
                "skilldescription": "Sasori of the Red Sand will gain 5 points of permanent destructible defense each turn for 3 turns. During this time, every enemy who uses a new skill on Sasori of the Red Sand will be dealt 5 piercing damage. For 3 turns, this skill will be replaced by 'Iron Sand World Method' and 'Thousand Hands' will be replaced by 'Iron Sand Gathering Assault'.",
                "energy": [
                    "Bloodline"
                ],
                "target": "self",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "sasori_red_sand_iron_sand_stance",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePointsPerTurn": 5,
                            "destructibleDefensePermanent": true,
                            "damageToTargetingEnemiesPiercing": 5,
                            "skillReplacements": {
                                "sasori-of-the-red-sand-iron-sand": "sasori-of-the-red-sand-iron-sand-world-method",
                                "sasori-of-the-red-sand-thousand-hands": "sasori-of-the-red-sand-iron-sand-gathering-assault"
                            },
                            "tooltipText": "Iron Sand active: gaining permanent defense, retaliates with 5 piercing damage, skills replaced."
                        }
                    }
                ]
            },
            {
                "id": "sasori-of-the-red-sand-puppet-protection",
                "name": "Puppet Protection",
                "skillimage": "https://i.imgur.com/067sl2R.png",
                "skilldescription": "Sasori of the Red Sand becomes invulnerable for 1 turn.",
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
                        "statusId": "sasori_red_sand_puppet_protection_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "sasori-of-the-red-sand-iron-sand-gathering-assault",
                "name": "Iron Sand Gathering Assault",
                "skillimage": "https://i.imgur.com/Ul782SR.png",
                "skilldescription": "Sasori of the Red Sand deals 30 piercing damage to one enemy and makes that enemy unable to reduce damage or become invulnerable for 1 turn. Sasori of the Red Sand also gains 15 points of destructible defense for 1 turn.",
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
                        "scope": "target",
                        "metadata": {
                            "ignoreDamageReduction": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sasori_red_sand_gathering_assault_debuff",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "cannotReduceDamage": true,
                            "cannotBecomeInvulnerable": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character cannot reduce damage or become invulnerable."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "sasori_red_sand_gathering_assault_dd",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 15,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character has 15 destructible defense."
                        }
                    }
                ]
            },
            {
                "id": "sasori-of-the-red-sand-iron-sand-world-method",
                "name": "Iron Sand World Method",
                "skillimage": "https://i.imgur.com/V8SqtNC.png",
                "skilldescription": "Sasori of the Red Sand deals 25 piercing damage to all enemies. Any enemy whose health drops to 10 or below will be instantly killed. This skill cannot be countered or reflected.",
                "energy": [
                    "Bloodline",
                    "Ninjutsu",
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 25,
                        "scope": "all-enemy",
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "cannotBeCountered": true,
                            "cannotBeReflected": true
                        }
                    },
                    {
                        "type": "execute_threshold",
                        "thresholdHp": 10,
                        "scope": "all-enemy"
                    }
                ]
            }
        ]
    },
    {
        "id": "puppet-sasori",
        "characterId": "puppet-sasori",
        "name": "Puppet Sasori",
        "facePicture": "https://i.imgur.com/huF0Rd7.png",
        "characterdeescription": "Sasori's true form is a puppet body with a living core attached to it. In this form, he can use weapons like a flamethrower and water jets, while still controling a hundred puppets. ORIGINAL DESIGN: AnteMito",
        "requiredMissionId": "a-perfect-body",
        "skills": [
            {
                "id": "puppet-sasori-flamethrower",
                "name": "Flamethrower",
                "skillimage": "https://i.imgur.com/NScpPLl.png",
                "skilldescription": "Puppet Sasori deals 20 affliction damage to one enemy. If 'Water Stream Shooters' was used on this enemy the previous turn, they will have their non-affliction damage reduced by 10 for 1 turn.",
                "energy": [
                    "Bloodline"
                ],
                "target": "single-enemy",
                "damage": 0,
                "cooldown": 0,
                "classes": [
                    "Affliction",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "damage",
                        "amount": 20,
                        "scope": "target",
                        "metadata": {
                            "afflictionDamage": true,
                            "ignoreDamageReduction": true,
                            "ignoreDestructibleDefense": true
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "puppet_sasori_flamethrower_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Water Stream Shooters stuns this character for 1 turn if used next turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "puppet_sasori_flamethrower_weaken",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "hasStatusId": "puppet_sasori_water_stream_mark"
                        },
                        "metadata": {
                            "harmful": true,
                            "damageDealtFlatModifier": -10,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character deals 10 less non-affliction damage for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "puppet-sasori-water-stream-shooters",
                "name": "Water Stream Shooters",
                "skillimage": "https://i.imgur.com/fnKcko9.png",
                "skilldescription": "Puppet Sasori deals 20 piercing damage to one enemy. If 'Flamethrower' was used on this enemy the previous turn, they will be stunned for 1 turn.",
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
                        "statusId": "puppet_sasori_water_stream_mark",
                        "duration": 1,
                        "scope": "target",
                        "metadata": {
                            "harmful": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "Flamethrower reduces this character's non-affliction damage by 10 for 1 turn if used next turn."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "puppet_sasori_water_stream_stun",
                        "duration": 1,
                        "scope": "target",
                        "condition": {
                            "scope": "target",
                            "hasStatusId": "puppet_sasori_flamethrower_mark"
                        },
                        "metadata": {
                            "harmful": true,
                            "stun": true,
                            "turnDurationAnchor": "source_turn",
                            "tooltipText": "This character is stunned for 1 turn."
                        }
                    }
                ]
            },
            {
                "id": "puppet-sasori-performance-of-a-hundred-puppets",
                "name": "Performance of a Hundred Puppets",
                "skillimage": "https://i.imgur.com/8Cf3egf.png",
                "skilldescription": "For 3 turns, 'Flamethrower' and 'Water Stream Shooters' will deal 10 additional damage. During this time, Puppet Sasori targets all enemies and everytime they use a new harmful skill, they will take 5 piercing damage. The following 3 turns, this skill will be replaced by 'Puppet Attack'.",
                "energy": [
                    "Random"
                ],
                "target": "all-enemy",
                "damage": 0,
                "cooldown": 4,
                "classes": [
                    "Physical",
                    "Instant"
                ],
                "effects": [
                    {
                        "type": "apply_status",
                        "statusId": "puppet_sasori_hundred_puppets_self_buff",
                        "duration": 3,
                        "scope": "self",
                        "metadata": {
                            "helpful": true,
                            "skillDamageBonuses": {
                                "puppet-sasori-flamethrower": 10,
                                "puppet-sasori-water-stream-shooters": 10
                            },
                            "skillReplacements": {
                                "puppet-sasori-performance-of-a-hundred-puppets": "puppet-sasori-puppet-attack"
                            },
                            "tooltipText": "Flamethrower and Water Stream Shooters deal 10 additional damage."
                        }
                    },
                    {
                        "type": "apply_status",
                        "statusId": "puppet_sasori_hundred_puppets_retaliation_mark",
                        "duration": 3,
                        "scope": "all-enemy",
                        "metadata": {
                            "harmful": true,
                            "damageOnHarmfulSkillUsePiercing": 5,
                            "tooltipText": "This character takes 5 piercing damage when using a harmful skill."
                        }
                    }
                ]
            },
            {
                "id": "puppet-sasori-living-core",
                "name": "Living Core",
                "skillimage": "https://i.imgur.com/r9oI8D1.png",
                "skilldescription": "Puppet Sasori becomes invulnerable for 1 turn.",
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
                        "statusId": "puppet_sasori_living_core_invul",
                        "duration": 1,
                        "scope": "self",
                        "metadata": {
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        }
                    }
                ]
            },
            {
                "id": "puppet-sasori-puppet-attack",
                "name": "Puppet Attack",
                "skillimage": "https://i.imgur.com/Q1HF3wS.png",
                "skilldescription": "Puppet Sasori deals 25 damage to all enemies.",
                "energy": [
                    "Random",
                    "Random"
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
                        "type": "damage",
                        "amount": 25,
                        "scope": "all-enemy"
                    }
                ]
            }
        ]
    }
];

if (typeof module !== 'undefined') {
    module.exports = characters;
}
