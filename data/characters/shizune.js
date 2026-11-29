module.exports = {
    "id": "shizune",
    "characterId": "shizune",
    "name": "Shizune",
    "facePicture": "https://i.imgur.com/V7UX5TB.png",
    "characterdeescription": "The apprentice to Tsunade, and the niece of Dan, Shizune is a calm, practical but loyal ninja of Konoha's medical squad. Shizune is agile and quick, able to attack continually when not using her powerful medical jutsu to heal her allies.",
    "skills": [
        {
            "id": "shizune-prepared-needle-shot",
            "name": "Prepared Needle Shot",
            "skillimage": "https://i.imgur.com/eOiK0aq.png",
            "skilldescription": "Shizune deals 15 physical damage to an enemy.",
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
                    "amount": 15,
                    "scope": "target"
                }
            ]
        },
        {
            "id": "shizune-poison-mist",
            "name": "Poison Mist",
            "skillimage": "https://i.imgur.com/B8hT2h4.png",
            "skilldescription": "Shizune deals 10 affliction damage to an enemy each turn, for 3 turns. This skill cannot be used on an enemy already affected by it.",
            "energy": [
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 1,
            "classes": [
                "Affliction",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "shizune_poison_mist_damageovertime",
                    "duration": 3,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndDamage": 10,
                        "afflictionDamage": true,
                        "turnEndTrigger": "source_turn",
                        "triggerOnApply": true,
                        "tooltipText": "This character takes 10 affliction damage each turn."
                    }
                }
            ],
            "targetCondition": {
                "notAffectedByThisSkill": true
            }
        },
        {
            "id": "shizune-healing-resuscitation-regeneration",
            "name": "Healing Resuscitation Regeneration",
            "skillimage": "https://i.imgur.com/cN6bTIJ.png",
            "skilldescription": "Shizune removes afflictions from an ally and heals them for 35 hp.",
            "energy": [
                "Random",
                "Random"
            ],
            "target": "single-ally",
            "cooldown": 1,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "cleanse_statuses",
                    "scope": "target",
                    "sourceRelation": "enemy",
                    "metadataAny": [
                        "afflictionDamage"
                    ]
                },
                {
                    "type": "heal",
                    "amount": 35,
                    "scope": "target"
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
            "cooldown": 4,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "shizune_shizune_dodge_invulnerable",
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
        "name": "Tonton Assist!",
        "icon": "https://i.imgur.com/fvWfMDN.png",
        "description": "Each turn, Tonton will target a random enemy. Any ally that uses a skill on them will be healed 5 hp. This skill has a 10% chance of targetting no enemy each turn.",
        "rules": [
            {
                "when": {
                    "event": "matchStart"
                },
                "chance": 90,
                "do": [
                    {
                        "type": "apply_status",
                        "statusId": "shizune_tonton_assist_target",
                        "duration": 99,
                        "metadata": {
                            "harmful": true,
                            "fromPassive": true,
                            "removeOnSourceDeath": true,
                            "statusIcon": "https://i.imgur.com/fvWfMDN.png",
                            "sourceSkillName": "Tonton Assist!",
                            "tooltipText": "Tonton is targeting this character. Each enemy that uses a skill on this character heals 5 health.",
                            "rules": [
                                {
                                    "when": {
                                        "event": "enemySkillOnOwner"
                                    },
                                    "do": [
                                        {
                                            "type": "heal",
                                            "amount": 5,
                                            "on": "attacker"
                                        }
                                    ]
                                }
                            ]
                        },
                        "on": "randomEnemy"
                    }
                ]
            },
            {
                "when": {
                    "event": "turnEnds",
                    "whose": "owner"
                },
                "do": [
                    {
                        "type": "remove_status",
                        "statusId": "shizune_tonton_assist_target",
                        "on": "enemies"
                    }
                ]
            },
            {
                "when": {
                    "event": "turnEnds",
                    "whose": "enemy"
                },
                "do": [
                    {
                        "type": "remove_status",
                        "statusId": "shizune_tonton_assist_target",
                        "on": "enemies"
                    }
                ]
            },
            {
                "when": {
                    "event": "turnEnds",
                    "whose": "enemy"
                },
                "chance": 90,
                "do": [
                    {
                        "type": "apply_status",
                        "statusId": "shizune_tonton_assist_target",
                        "duration": 99,
                        "metadata": {
                            "harmful": true,
                            "fromPassive": true,
                            "removeOnSourceDeath": true,
                            "statusIcon": "https://i.imgur.com/fvWfMDN.png",
                            "sourceSkillName": "Tonton Assist!",
                            "tooltipText": "Tonton is targeting this character. Each enemy that uses a skill on this character heals 5 health.",
                            "rules": [
                                {
                                    "when": {
                                        "event": "enemySkillOnOwner"
                                    },
                                    "do": [
                                        {
                                            "type": "heal",
                                            "amount": 5,
                                            "on": "attacker"
                                        }
                                    ]
                                }
                            ]
                        },
                        "on": "randomEnemy"
                    }
                ]
            }
        ]
    }
};
