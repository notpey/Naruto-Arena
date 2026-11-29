(function (root, factory) {
    const presets = factory();
    ['yamanaka-ino', 'rock-lee', 'tenten', 'neji-hyuuga'].forEach((id) => {
        if (presets[id]) presets[id].tags = ['konoha-genin'];
    });
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = presets;
    } else {
        root.STARTER_CHARACTER_PRESETS = Object.assign(root.STARTER_CHARACTER_PRESETS || {}, presets);
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    return {
        "yamanaka-ino": {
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
                    "skilldescription": "Ino feints with her mind transfer technique, dealing 20 chakra damage to an enemy. After Ino stuns an enemy, the next use of this skill deals 5 additional chakra damage.",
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
        "rock-lee": {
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
                    "skilldescription": "Lee strikes an enemy at high speed, dealing 15 physical damage and becoming invulnerable to physical skills for 1 turn. On the following turn, this skill can be used again for 1 random chakra. At 3 or more Gate Openings, the first use costs 1 less random chakra.",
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
                    "skilldescription": "Lee binds an enemy with his bandages and drives them into the ground, dealing 35 physical damage to an enemy. At 3 or more Gate Openings, this skill costs 1 taijutsu chakra and 1 random chakra.",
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
                    "skilldescription": "Lee attacks with the speed and strength of his opened gates, executing an enemy. If successful, Lee becomes immortal for 1 turn.",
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
        "tenten": {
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
                    "skilldescription": "Tenten summons a barrage of weapons from her scrolls, dealing 20 physical damage to an enemy and 10 physical damage to all other enemies. All enemies are permanently marked, causing Twin Rising Dragons Trap to deal 5 additional damage and reduce their physical and chakra damage by 5 additional points. These marks end if Tenten dies.",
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
        "neji-hyuuga": {
                "id": "neji-hyuuga",
                "characterId": "neji-hyuuga",
                "name": "Hyuuga Neji",
                "facePicture": "https://i.imgur.com/onlFSWv.png",
                "characterdeescription": "A gifted genin of the Hyuuga clan's branch family, Neji possesses exceptional mastery of the Byakugan and Gentle Fist fighting style. Cold and calculating, he believes that one's destiny is determined at birth and that no amount of effort can change it.",
                "passive": {
                        "name": "Neji's Byakugan",
                        "icon": "https://i.imgur.com/ymCAsBc.png",
                        "description": "Neji uses his Byakugan to anticipate his enemies. His skills cannot be countered."
                },
                "skills": [
                        {
                                "id": "neji-hyuuga-neji-gentle-fist",
                                "name": "Neji Gentle Fist",
                                "skillimage": "https://i.imgur.com/g2Ognpk.png",
                                "skilldescription": "Neji strikes an enemy's chakra points, dealing 20 physical damage each turn for 2 turns. During this time, Eight Trigram Sixty-Four Palm costs 1 taijutsu chakra and 1 random chakra.",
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
                                "skillimage": "https://i.imgur.com/ia1mLNZ.png",
                                "skilldescription": "Neji rotates while releasing chakra, dealing 15 physical damage to all enemies and becoming invulnerable for 1 turn. During this time, Eight Trigram Sixty-Four Palm costs 1 bloodline chakra and 1 random chakra.",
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
                                "skillimage": "https://i.imgur.com/DvRAukA.png",
                                "skilldescription": "Neji unleashes a series of Gentle Fist strikes, dealing 35 physical damage to an enemy and removing 1 random chakra.",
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
                ]
        },
        "gaara-of-the-desert": {
            "id": "gaara-of-the-desert",
            "characterId": "gaara-of-the-desert",
            "name": "Gaara of the Desert",
            "facePicture": "https://i.imgur.com/IiEAyw6.png",
            "characterdeescription": "A ruthless genin from the Hidden Sand Village, Gaara commands a seemingly endless supply of sand that protects him from harm and crushes his enemies. Feared for his merciless nature and mysterious abilities, he seeks to prove his existence through the lives of those who challenge him.",
            "passive": {
                "name": "Sand Flow",
                "icon": "https://i.imgur.com/qOFhrZc.png",
                "description": "Gaara is protected by his sand, gaining 5 damage reduction that piercing damage cannot ignore. Gaara gains 1 Sand Flow stack whenever he takes damage and 2 stacks after a turn without taking damage, up to 8 stacks.",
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
                    "skilldescription": "Gaara crushes an enemy with his sand, dealing 20 piercing physical damage, increased by 5 for each Sand Flow stack. All Sand Flow stacks are consumed. If the target falls to 10 health or less, they are executed.",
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
                    "skilldescription": "Gaara surrounds himself with sand, gaining 25 destructible defense for 3 turns, increased by 5 for each Sand Flow stack. All Sand Flow stacks are consumed. Enemies who use a skill on Gaara during this time take 15 physical damage. This effect ends when Gaara uses another skill.",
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
        "kankuro": {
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
                    "skilldescription": "Kankuro releases a cloud of poison, dealing 10 affliction damage to all enemies and making them ignore healing effects for 1 turn. While Puppet Preparation's destructible defense is active, this skill lasts 1 additional turn. This skill has a starting cooldown of 1.",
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
        "temari": {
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
                    "skillimage": "https://i.imgur.com/RIdvC9Y.png",
                    "skilldescription": "Temari unleashes a razor-sharp gust of wind, dealing 15 piercing physical damage to an enemy and 5 piercing physical damage to all other enemies. Temari also becomes invulnerable to non-strategic skills for 1 turn.",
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
                    "skilldescription": "Temari summons Kamatari, the wind weasel, dealing 30 physical damage to all enemies. If used on the turn after Cutting Whirlwind, this skill costs 1 less random chakra. Each use permanently increases the number of times Phantom Gale triggers by 1.",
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
                    "skillimage": "https://i.imgur.com/LBzws3r.png",
                    "skilldescription": "Temari kicks up a cloud of dust, making herself and all allies invulnerable for 1 turn. If enemies can be targeted, their non-affliction damage is also reduced by 20 for 1 turn. If used on the turn after Cutting Whirlwind, this reduction lasts 2 turns instead.",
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
        }
};
});
