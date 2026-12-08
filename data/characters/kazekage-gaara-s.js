module.exports = {
    "id": "kazekage-gaara-s",
    "characterId": "kazekage-gaara-s",
    "name": "Kazekage Gaara (S)",
    "facePicture": "https://i.imgur.com/UwILSix.png",
    "characterdeescription": "After a few short years and much soul-searching, Gaara has risen to be his village's Kazekage. Rather than destroying others he now protects those he cares about to prove his existence.",
    "skills": [
        {
            "id": "kazekage-gaara-s-desert-missile",
            "name": "Desert Missile",
            "skillimage": "https://i.imgur.com/0gRwpJG.png",
            "skilldescription": "Gaara deals 5 piercing physical damage to an enemy, who will deal 10 less non-affliction damage for 1 turn. This skill deals 10 more damage for each time Sand Summoning has been used. With 2 uses of Sand Summoning, this skill's non-damage effects last an extra turn.",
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
                    "amount": 5,
                    "scope": "target",
                    "metadata": {
                        "ignoreDamageReduction": true,
                        "damageType": "physical"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_desert_missile_weaken_2",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "nonAfflictionDamageDebuffFlat": 10,
                        "tooltipText": "This character deals 10 less non-affliction damage."
                    },
                    "condition": {
                        "scope": "self",
                        "missingStatusId": "kazekage_gaara_s_sand_summoning_skillboost_3"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_desert_missile_weaken",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "nonAfflictionDamageDebuffFlat": 10,
                        "tooltipText": "This character deals 10 less non-affliction damage."
                    },
                    "condition": {
                        "scope": "self",
                        "statusId": "kazekage_gaara_s_sand_summoning_skillboost_3"
                    }
                }
            ]
        },
        {
            "id": "kazekage-gaara-s-desert-prison",
            "name": "Desert Prison",
            "skillimage": "https://i.imgur.com/sRzWDEk.png",
            "skilldescription": "Gaara deals 10 physical damage to an enemy and stuns their physical and chakra skills for 1 turn. This skill deals 20 more damage for each time Sand Summoning has been used. With 2 uses of Sand Summoning, this skill becomes a full stun.",
            "energy": [
                "Bloodline",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 1,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "target",
                    "metadata": {
                        "damageType": "physical"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_desert_prison_stun",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character's Physical and Chakra skills are stunned.",
                        "cannotUseSkillClasses": [
                            "physical",
                            "chakra"
                        ]
                    },
                    "condition": {
                        "scope": "self",
                        "missingStatusId": "kazekage_gaara_s_sand_summoning_skillboost_4"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_desert_prison_stun_2",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character is stunned.",
                        "cannotUseSkills": true
                    },
                    "condition": {
                        "scope": "self",
                        "statusId": "kazekage_gaara_s_sand_summoning_skillboost_4"
                    }
                }
            ]
        },
        {
            "id": "kazekage-gaara-s-sand-summoning",
            "name": "Sand Summoning",
            "skillimage": "https://i.imgur.com/75wCs8N.png",
            "skilldescription": "Gaara may only use this skill 2 times. Each time used he gains 10 permanent damage reduction and his allies gain 15 permanent destructible defense. This skill becomes Sand Aegis after 2 uses.",
            "energy": [
                "Random",
                "Random"
            ],
            "target": "all-allies",
            "cooldown": 3,
            "classes": [
                "Strategic",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_sand_summoning_reduction",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "damageReductionFlat": 10,
                        "tooltipText": "This character has 10 damage reduction.",
                        "mergeNumericAddKeys": [
                            "damageReductionFlat"
                        ],
                        "tooltipTextTemplate": "This character has {damageReductionFlat} damage reduction."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_sand_summoning_defense",
                    "duration": 99,
                    "scope": "all-other-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 15 destructible defense.",
                        "destructibleDefensePoints": 15,
                        "mergeNumericAddKeys": [
                            "destructibleDefensePoints"
                        ],
                        "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_sand_summoning_skillboost_3",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillDamageBonuses": {
                            "kazekage-gaara-s-desert-missile": 10
                        },
                        "tooltipText": "Desert Missile deals 10 additional damage."
                    },
                    "condition": {
                        "scope": "self",
                        "statusId": "kazekage_gaara_s_sand_summoning_skillboost"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_sand_summoning_skillboost_4",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "Desert Prison deals 20 additional damage.",
                        "skillDamageBonuses": {
                            "kazekage-gaara-s-desert-prison": 20
                        }
                    },
                    "condition": {
                        "scope": "self",
                        "statusId": "kazekage_gaara_s_sand_summoning_skillboost_2"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_sand_summoning_skillboost",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillDamageBonuses": {
                            "kazekage-gaara-s-desert-missile": 10
                        },
                        "tooltipText": "Desert Missile deals 10 additional damage."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_sand_summoning_skillboost_2",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "Desert Prison deals 20 additional damage.",
                        "skillDamageBonuses": {
                            "kazekage-gaara-s-desert-prison": 20
                        }
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_sand_summoning_transform",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "kazekage-gaara-s-sand-summoning": "kazekage-gaara-s-skill-5"
                        },
                        "tooltipText": "Sand Summoning becomes Sand Aegis."
                    },
                    "condition": {
                        "scope": "self",
                        "statusId": "kazekage_gaara_s_sand_summoning_skillboost_3"
                    }
                }
            ],
            "maxUses": 2
        },
        {
            "id": "kazekage-gaara-s-perfected-sand-sphere",
            "name": "Perfected Sand Sphere",
            "skillimage": "https://i.imgur.com/CmrY9ne.png",
            "skilldescription": "Gaara becomes invulnerable for 1 turn.",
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
                    "statusId": "kazekage_gaara_s_perfected_sand_sphere_invulnerable",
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
            "id": "kazekage-gaara-s-skill-5",
            "name": "Sand Aegis",
            "skillimage": "https://i.imgur.com/vcwPoTZ.png",
            "skilldescription": "Gaara gives all allies 40 destructible defense for 1 turn, invisible to the enemy. If it's active on them next turn, their skills will cost 1 less random chakra. This skill ends if Gaara dies.",
            "energy": [
                "Random",
                "Random",
                "Random"
            ],
            "target": "all-allies",
            "cooldown": 4,
            "classes": [
                "Strategic",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_sand_aegis_defense",
                    "duration": 1,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 40 destructible defense.",
                        "destructibleDefensePoints": 40,
                        "invisible": true,
                        "hideTooltipFromEnemy": true,
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kazekage_gaara_s_sand_aegis_costless",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "randomCostReduction": 1,
                        "tooltipText": "This character's skills cost 1 less random chakra.",
                        "invisible": true,
                        "hideTooltipFromEnemy": true
                    },
                    "condition": {
                        "scope": "target",
                        "statusId": "kazekage_gaara_s_sand_aegis_defense"
                    }
                }
            ],
            "hiddenFromSelectionViewer": true
        }
    ],
    "passive": {
        "name": "Perfected Sand Espionage",
        "icon": "https://i.imgur.com/sgXUMtj.png",
        "description": "When Gaara uses a skill, he will see enemy invisible skills for 1 turn. If Gaara has used Sand Summoning twice, this effects becomes permanent."
    }
};
