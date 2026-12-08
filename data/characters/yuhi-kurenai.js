module.exports = {
    "id": "yuhi-kurenai",
    "characterId": "yuhi-kurenai",
    "name": "Yuhi Kurenai",
    "facePicture": "https://i.imgur.com/0KdXrps.png",
    "characterdeescription": "The squad leader of Team 8, Kurenai is a caring woman and a close companion to Asuma. Kurenai is a genjutsu master, being able to use a variety of illusions to disrupt and trap her enemies in nigh impossible to escape illusions.",
    "skills": [
        {
            "id": "yuhi-kurenai-entrap-illusion",
            "name": "Entrap Illusion",
            "skillimage": "https://i.imgur.com/7TlVCo0.png",
            "skilldescription": "Entrap an enemy this turn. If activated, they will take 10 chakra damage each turn for 2 turns. During this time, their skills will cost an additional chakra and they will be unable to reduce damage or become invulnerable.",
            "energy": [
                "Genjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 1,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "yuhi_kurenai_entrap_illusion_trap",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "hideTooltipFromUnitOwner": true,
                        "turnDurationAnchor": "source_turn",
                        "triggerOnEnemyHarmfulSkill": true,
                        "triggerOnlyOnOwnerSkillUse": true,
                        "triggerOnOwnerHelpfulSkill": true,
                        "counterCancelsSkill": false,
                        "tooltipText": "If this character uses any skill, it still works. Whoever sets it off: they take 10 chakra damage each turn for 2 turns; they are unable to reduce damage or become invulnerable for 2 turns; their skills cost 1 more random chakra for 2 turns.",
                        "counterEffectsToAttacker": [
                            {
                                "type": "apply_status",
                                "statusId": "yuhi_kurenai_entrap_illusion_damageovertime",
                                "duration": 2,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "turnEndTrigger": "source_turn",
                                    "tooltipText": "This character takes 10 chakra damage each turn.",
                                    "turnEndDamage": 10,
                                    "turnEndSkillClasses": [
                                        "Chakra"
                                    ],
                                    "triggerOnApply": true
                                }
                            },
                            {
                                "type": "apply_status",
                                "statusId": "yuhi_kurenai_entrap_illusion_cantprotect",
                                "duration": 2,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "cannotReduceDamage": true,
                                    "cannotBecomeInvulnerable": true,
                                    "tooltipText": "This character cannot reduce damage or become invulnerable."
                                }
                            },
                            {
                                "type": "apply_status",
                                "statusId": "yuhi_kurenai_entrap_illusion_costmore",
                                "duration": 2,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "randomCostIncrease": 1,
                                    "tooltipText": "This character's skills cost 1 additional random chakra."
                                }
                            }
                        ],
                        "invisible": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "yuhi_kurenai_entrap_illusion_transform",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "yuhi-kurenai-entrap-illusion": "yuhi-kurenai-entrapment-ambush"
                        },
                        "tooltipText": "Entrap Illusion becomes Entrapment Ambush.",
                        "invisible": true,
                        "hideTooltipFromEnemy": true
                    }
                }
            ]
        },
        {
            "id": "yuhi-kurenai-tree-binding-death",
            "name": "Tree Binding Death",
            "skillimage": "https://i.imgur.com/OxtOFCb.png",
            "skilldescription": "Entrap an enemy this turn. If activated, the target will be fully stunned for 1 turn.",
            "energy": [
                "Genjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 2,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "yuhi_kurenai_tree_binding_death_trap",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "hideTooltipFromUnitOwner": true,
                        "turnDurationAnchor": "source_turn",
                        "triggerOnEnemyHarmfulSkill": true,
                        "triggerOnlyOnOwnerSkillUse": true,
                        "triggerOnOwnerHelpfulSkill": true,
                        "counterCancelsSkill": false,
                        "tooltipText": "If this character uses any skill, it still works. Whoever sets it off: they are stunned for 1 turn.",
                        "counterEffectsToAttacker": [
                            {
                                "type": "apply_status",
                                "statusId": "yuhi_kurenai_tree_binding_death_stun",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "cannotUseSkills": true,
                                    "tooltipText": "This character is stunned."
                                }
                            }
                        ],
                        "invisible": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "yuhi_kurenai_tree_binding_death_transform",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "yuhi-kurenai-tree-binding-death": "yuhi-kurenai-entrapment-ambush"
                        },
                        "tooltipText": "Tree Binding Death becomes Entrapment Ambush.",
                        "invisible": true,
                        "hideTooltipFromEnemy": true
                    }
                }
            ]
        },
        {
            "id": "yuhi-kurenai-cherry-blossom-suffocation",
            "name": "Cherry Blossom Suffocation",
            "skillimage": "https://i.imgur.com/IKQQZHC.png",
            "skilldescription": "Entrap all enemies this turn. If activated, the targets lose 1 chakra and become invulnerable to friendly skills for 1 turn. Kurenai will also heal 10 hp for each enemy entrapped by this skill.",
            "energy": [
                "Genjutsu",
                "Genjutsu"
            ],
            "target": "all-enemy",
            "cooldown": 3,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "yuhi_kurenai_cherry_blossom_suffocation_trap",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "hideTooltipFromUnitOwner": true,
                        "turnDurationAnchor": "source_turn",
                        "triggerOnEnemyHarmfulSkill": true,
                        "triggerOnlyOnOwnerSkillUse": true,
                        "triggerOnOwnerHelpfulSkill": true,
                        "counterCancelsSkill": false,
                        "tooltipText": "If this character uses any skill, it still works. Whoever sets it off: for 1 turn, their team loses 1 random chakra each turn, starting this turn; they are unable to reduce damage or become invulnerable for 1 turn.",
                        "counterEffectsToAttacker": [
                            {
                                "type": "apply_status",
                                "statusId": "yuhi_kurenai_cherry_blossom_suffocation_removechakraeachturn",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "turnEndTrigger": "source_turn",
                                    "tooltipText": "This character's team loses 1 random chakra each turn.",
                                    "turnEndRemoveRandomChakra": 1,
                                    "triggerOnApply": true
                                }
                            },
                            {
                                "type": "apply_status",
                                "statusId": "yuhi_kurenai_cherry_blossom_suffocation_cantprotect",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "cannotReduceDamage": true,
                                    "cannotBecomeInvulnerable": true,
                                    "tooltipText": "This character cannot reduce damage or become invulnerable."
                                }
                            }
                        ],
                        "invisible": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "yuhi_kurenai_cherry_blossom_suffocation_transform",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "yuhi-kurenai-cherry-blossom-suffocation": "yuhi-kurenai-entrapment-ambush"
                        },
                        "tooltipText": "Cherry Blossom Suffocation becomes Entrapment Ambush.",
                        "invisible": true,
                        "hideTooltipFromEnemy": true
                    }
                }
            ]
        },
        {
            "id": "yuhi-kurenai-tree-meld",
            "name": "Tree Meld",
            "skillimage": "https://i.imgur.com/eW1yYm5.png",
            "skilldescription": "Kurenai becomes invulnerable for 1 turn.",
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
                    "statusId": "yuhi_kurenai_tree_meld_invulnerable",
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
            "id": "yuhi-kurenai-entrapment-ambush",
            "name": "Entrapment Ambush",
            "skillimage": "https://i.imgur.com/D9fJNxi.png",
            "skilldescription": "Kurenai deals 25 physical damage to all enemies affected by Entrapments.",
            "energy": [
                "Random"
            ],
            "target": "all-enemy",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 25,
                    "scope": "target",
                    "metadata": {
                        "damageType": "physical"
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "targetCondition": {
                "statusIdsAny": [
                    "yuhi_kurenai_entrap_illusion_damageovertime",
                    "yuhi_kurenai_cherry_blossom_suffocation_cantprotect",
                    "yuhi_kurenai_tree_binding_death_stun"
                ]
            }
        }
    ],
    "passive": {
        "name": "Vanish Illusion",
        "icon": "https://i.imgur.com/W2xhlma.png",
        "description": "Kurenai's Entrapments are invisible and trigger if the target uses a skill this turn. When used, they are replaced by Entrapment Ambush for 1 turn. If they fail to trigger, she will become untargettable by enemy skills for 1 turn."
    },
    "requiredMissionId": "team-8-scouting-at-its-best"
};
