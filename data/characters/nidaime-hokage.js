module.exports = {
    "id": "nidaime-hokage",
    "characterId": "nidaime-hokage",
    "name": "Nidaime Hokage",
    "facePicture": "https://i.imgur.com/D1qp4Pu.png",
    "characterdeescription": "The second Hokage of the Hidden Leaf Village; Tobirama, a member of the Senju clan, puts the well-being of the village and its people above all else. Tobirama is a master of many jutsu, using both ninjutsu and genjutsu to stop his enemies in different ways.",
    "skills": [
        {
            "id": "nidaime-hokage-water-colliding-wave",
            "name": "Water Colliding Wave",
            "skillimage": "https://i.imgur.com/rt5NJBN.png",
            "skilldescription": "Nidaime deals 15 chakra damage to all enemies each turn for 2 turns. During this time, his team has 10 damage reduction and this skill is replaced by Water Assault.",
            "energy": [
                "Ninjutsu",
                "Genjutsu"
            ],
            "target": "all-characters",
            "cooldown": 2,
            "classes": [
                "Chakra",
                "Action"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "nidaime_hokage_water_colliding_wave_damageovertime",
                    "duration": 2,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 15 chakra damage each turn.",
                        "ongoingClass": "action",
                        "turnEndDamage": 15,
                        "turnEndSkillClasses": [
                            "Chakra"
                        ],
                        "triggerOnApply": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "nidaime_hokage_water_colliding_wave_reduction",
                    "duration": 2,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "damageReductionFlat": 10,
                        "tooltipText": "This character has 10 damage reduction.",
                        "ongoingClass": "action",
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "nidaime_hokage_water_colliding_wave_transform",
                    "duration": 2,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "nidaime-hokage-water-colliding-wave": "nidaime-hokage-water-assault"
                        },
                        "tooltipText": "Water Colliding Wave becomes Water Assault.",
                        "ongoingClass": "action"
                    }
                }
            ]
        },
        {
            "id": "nidaime-hokage-water-formation-wall",
            "name": "Water Formation Wall",
            "skillimage": "https://i.imgur.com/kcH4Ddw.png",
            "skilldescription": "For 1 turn, Nidaime makes all team members invulnerable to chakra and affliction skills. During this time, stuns don't stop them: a skill that would be stunned costs 1 extra random chakra instead.",
            "energy": [
                "Ninjutsu"
            ],
            "target": "all-allies",
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "nidaime_hokage_water_formation_wall_invulnerable",
                    "duration": 1,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character is invulnerable to Chakra skills.",
                        "invulnerableToSkillClasses": [
                            "Chakra"
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "nidaime_hokage_water_formation_wall_invulnerable_2",
                    "duration": 1,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character is invulnerable to Affliction skills.",
                        "invulnerableToSkillClasses": [
                            "Affliction"
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "nidaime_hokage_water_formation_wall_stunscostmore",
                    "duration": 1,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "stunsBecomeRandomCost": 1,
                        "tooltipText": "Stuns don't stop this character: a skill that would be stunned costs 1 extra random chakra instead."
                    }
                }
            ]
        },
        {
            "id": "nidaime-hokage-bringer-of-darkness",
            "name": "Bringer of Darkness",
            "skillimage": "https://i.imgur.com/Jq7lvi0.png",
            "skilldescription": "For 1 turn, each member of Nidaime's team counters the first harmful non-strategic skill an enemy uses on them. This skill is invisible. Each countered enemy's skills cost 1 extra random chakra for 2 turns.",
            "energy": [
                "Genjutsu"
            ],
            "target": "all-allies",
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "nidaime_hokage_bringer_of_darkness_counter",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "hideTooltipFromEnemy": true,
                        "triggerOnEnemyHarmfulSkill": true,
                        "counterCancelsSkill": true,
                        "triggerOnEnemyHarmfulNonStrategic": true,
                        "tooltipText": "The first harmful non-strategic skill an enemy uses on this character is countered. That enemy's skills cost 1 extra random chakra for 2 turns.",
                        "invisible": true,
                        "removeOnSourceDeath": true,
                        "counterEffectsToAttacker": [
                            {
                                "type": "apply_status",
                                "statusId": "nidaime_hokage_bringer_of_darkness_costmore",
                                "duration": 2,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "randomCostIncrease": 1,
                                    "tooltipText": "This character's skills cost 1 additional random chakra."
                                }
                            }
                        ]
                    }
                }
            ]
        },
        {
            "id": "nidaime-hokage-water-encampment-wall",
            "name": "Water Encampment Wall",
            "skillimage": "https://i.imgur.com/3rOMjSA.png",
            "skilldescription": "Nidaime Hokage becomes invulnerable for 1 turn.",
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
                    "statusId": "nidaime_hokage_water_encampment_wall_invulnerable",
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
            "id": "nidaime-hokage-water-assault",
            "name": "Water Assault",
            "skillimage": "https://i.imgur.com/fMuYLsW.png",
            "skilldescription": "Nidaime deals 20 chakra damage to all enemies. For 2 turns, their skills cost 1 extra random chakra.",
            "energy": [
                "Ninjutsu",
                "Genjutsu",
                "Random"
            ],
            "target": "all-enemy",
            "cooldown": 2,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 20,
                    "scope": "all-enemy",
                    "metadata": {
                        "damageType": "chakra"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "nidaime_hokage_water_assault_costmore",
                    "duration": 2,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "randomCostIncrease": 1,
                        "tooltipText": "This character's skills cost 1 additional random chakra."
                    }
                }
            ],
            "hiddenFromSelectionViewer": true
        }
    ],
    "passive": {
        "name": "Water Control",
        "icon": "https://i.imgur.com/zbQreaw.png",
        "description": "When an enemy uses a cost-increased skill, Nidaime's team heals 5 hp.",
        "rules": [
            {
                "when": {
                    "event": "enemyPaysMore"
                },
                "do": [
                    {
                        "type": "heal",
                        "amount": 5,
                        "on": "allies"
                    }
                ]
            }
        ]
    },
    "requiredMissionId": "the-resurrection-of-the-second",
    "arc": "konoha-crush"
};
