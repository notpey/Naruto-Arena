module.exports = {
    "id": "shodai-hokage",
    "characterId": "shodai-hokage",
    "name": "Shodai Hokage",
    "facePicture": "https://i.imgur.com/XKnOdST.png",
    "characterdeescription": "The first Hokage, and founder of the Hidden Leaf Village; Hashirama, a member of the legendary Senju clan. Hashirama has the unique ability to give life to trees, creating them, and manipulating them to assault the enemy team while protecting his own.",
    "skills": [
        {
            "id": "shodai-hokage-a-world-of-trees",
            "name": "A World of Trees",
            "skillimage": "https://i.imgur.com/spbtu4f.png",
            "skilldescription": "For 3 turns, all enemies will have their cooldowns increased by 1, and their physical skills cost 1 extra chakra. Each turn, all team members will gain 10 destructible defense. During this time, his other skills will be enhanced.",
            "energy": [
                "Bloodline",
                "Bloodline"
            ],
            "target": "all-characters",
            "cooldown": 6,
            "classes": [
                "Physical",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_a_world_of_trees_cooldownpenalty",
                    "duration": 3,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "usedSkillCooldownIncrease": 1,
                        "tooltipText": "Any skill this character uses has its cooldown increased by 1."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_a_world_of_trees_costmore",
                    "duration": 3,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character's Physical skills cost 1 additional random chakra.",
                        "randomCostIncreaseForSkillClasses": {
                            "Physical": 1
                        }
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_a_world_of_trees_transform",
                    "duration": 3,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "shodai-hokage-tree-wave-destruction": "shodai-hokage-tree-strangulation-transformed"
                        },
                        "tooltipText": "Tree Wave Destruction hits all enemies and gives all allies destructible defense."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_a_world_of_trees_skillcost",
                    "duration": 3,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "randomCostReductionForSkillIds": {
                            "shodai-hokage-tree-strangulation": 1
                        },
                        "tooltipText": "Tree Strangulation costs 1 less random chakra."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_a_world_of_trees_defense",
                    "duration": 99,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 10 destructible defense.",
                        "destructibleDefensePoints": 10,
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_a_world_of_trees_later",
                    "duration": 1,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "The following turn: Hokage and allies gain 10 points of destructible defense for the rest of the match.",
                        "onExpireEffects": [
                            {
                                "type": "apply_status",
                                "statusId": "shodai_hokage_a_world_of_trees_defense_2",
                                "duration": 99,
                                "metadata": {
                                    "helpful": true,
                                    "tooltipText": "This character has 10 destructible defense.",
                                    "destructibleDefensePoints": 10,
                                    "removeOnSourceDeath": true
                                }
                            }
                        ],
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_a_world_of_trees_later_2",
                    "duration": 2,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "In 2 turns: Hokage and allies gain 10 points of destructible defense for the rest of the match.",
                        "onExpireEffects": [
                            {
                                "type": "apply_status",
                                "statusId": "shodai_hokage_a_world_of_trees_defense_3",
                                "duration": 99,
                                "metadata": {
                                    "helpful": true,
                                    "tooltipText": "This character has 10 destructible defense.",
                                    "destructibleDefensePoints": 10,
                                    "removeOnSourceDeath": true
                                }
                            }
                        ],
                        "removeOnSourceDeath": true
                    }
                }
            ]
        },
        {
            "id": "shodai-hokage-tree-strangulation",
            "name": "Tree Strangulation",
            "skillimage": "https://i.imgur.com/A3Xmo68.png",
            "skilldescription": "One enemy will take 20 physical damage each turn for 2 turns. On the first turn, their non-affliction damage will be reduced by 20. On the second turn, their physical and chakra skills will be stunned for 1 turn. During A World of Trees this skill costs 1 less chakra.",
            "energy": [
                "Bloodline",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 2,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_tree_strangulation_damageovertime",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 20 physical damage each turn.",
                        "turnEndDamage": 20,
                        "turnEndSkillClasses": [
                            "Physical"
                        ],
                        "triggerOnApply": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_tree_strangulation_weaken",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character deals 20 less non-affliction damage.",
                        "nonAfflictionDamageDebuffFlat": 20
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_tree_strangulation_later",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The following turn: The target's Physical and Chakra skills are stunned for 1 turn.",
                        "onExpireEffects": [
                            {
                                "type": "apply_status",
                                "statusId": "shodai_hokage_tree_strangulation_stun",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "tooltipText": "This character's Physical and Chakra skills are stunned.",
                                    "cannotUseSkillClasses": [
                                        "physical",
                                        "chakra"
                                    ]
                                }
                            }
                        ]
                    }
                }
            ]
        },
        {
            "id": "shodai-hokage-tree-wave-destruction",
            "name": "Tree Wave Destruction",
            "skillimage": "https://i.imgur.com/N1okEw0.png",
            "skilldescription": "Shodai Hokage gains 10 destructible defense and deals 5 physical damage to an enemy. The following turn, they will take 10 physical damage. During A World of Trees, this skill targets all enemies and team members.",
            "energy": [
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 2,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_tree_wave_destruction_defense",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 10 destructible defense.",
                        "destructibleDefensePoints": 10
                    }
                },
                {
                    "type": "damage",
                    "amount": 5,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_tree_wave_destruction_later",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The following turn: Hokage deals 10 damage to the target.",
                        "onExpireEffects": [
                            {
                                "type": "damage",
                                "amount": 10,
                                "metadata": {
                                    "sourceDamageBonuses": true
                                }
                            }
                        ]
                    }
                }
            ]
        },
        {
            "id": "shodai-hokage-deflect",
            "name": "Deflect",
            "skillimage": "https://i.imgur.com/GKhZ1S9.png",
            "skilldescription": "Shodai Hokage becomes invulnerable for 1 turn.",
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
                    "statusId": "shodai_hokage_deflect_invulnerable",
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
            "id": "shodai-hokage-tree-strangulation-transformed",
            "name": "Tree Wave Destruction",
            "skillimage": "https://i.imgur.com/N1okEw0.png",
            "skilldescription": "Shodai Hokage and his allies gain 10 destructible defense, and Shodai deals 5 physical damage to all enemies. The following turn, they will take 10 physical damage.",
            "energy": [
                "Random"
            ],
            "target": "all-characters",
            "cooldown": 2,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_tree_wave_destruction_defense_2",
                    "duration": 99,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 10 destructible defense.",
                        "destructibleDefensePoints": 10
                    }
                },
                {
                    "type": "damage",
                    "amount": 5,
                    "scope": "all-enemy",
                    "metadata": {
                        "damageType": "physical"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shodai_hokage_tree_wave_destruction_later_2",
                    "duration": 1,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The following turn: Hokage deals 10 physical damage to all enemies.",
                        "onExpireEffects": [
                            {
                                "type": "damage",
                                "amount": 10,
                                "metadata": {
                                    "damageType": "physical",
                                    "sourceDamageBonuses": true
                                }
                            }
                        ]
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "useBaseSkillCooldown": true
        }
    ],
    "passive": {
        "name": "Jutsu of Life",
        "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-071-an-unrivaled-match-hokage-battle-royale_/cap_10-49_087d.jpg",
        "description": "Each turn, allies who have any destructible defense heal 5 hp.",
        "rules": [
            {
                "when": {
                    "event": "matchStart"
                },
                "do": [
                    {
                        "type": "apply_status",
                        "statusId": "shodai_hokage_jutsu_of_life_heal",
                        "duration": 99,
                        "on": "allies",
                        "metadata": {
                            "helpful": true,
                            "turnEndHealFlat": 5,
                            "activeOnlyWhileOwnerHasDestructibleDefense": true,
                            "removeOnSourceDeath": true,
                            "tooltipText": "While this character has destructible defense, they heal 5 health each turn."
                        }
                    }
                ]
            }
        ]
    },
    "requiredMissionId": "the-resurrection-of-the-first"
};
