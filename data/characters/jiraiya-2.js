module.exports = {
    "id": "jiraiya-2",
    "characterId": "jiraiya-2",
    "name": "Jiraiya",
    "facePicture": "https://i.imgur.com/Kl1EkgE.png",
    "characterdeescription": "One of the three sannins, Jiraiya is a perverted frog hermit who travels the world in search of some sort of knowledge. Using numerous frog based summons, Jiraiya can greatly hinder his enemies all while setting them ablaze.",
    "skills": [
        {
            "id": "jiraiya-2-great-spitting-fireball",
            "name": "Great Spitting Fireball",
            "skillimage": "https://i.imgur.com/dotn0mw.png",
            "skilldescription": "Jiraiya deals 20 affliction damage to one enemy and 5 affliction damage to all other enemies.",
            "energy": [
                "Ninjutsu"
            ],
            "target": "single-enemy",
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
                    "amount": 5,
                    "scope": "all-other-enemy",
                    "metadata": {
                        "afflictionDamage": true
                    }
                }
            ]
        },
        {
            "id": "jiraiya-2-summoning-toad-mouth-bind",
            "name": "Summoning: Toad Mouth Bind",
            "skillimage": "https://i.imgur.com/E0vmRac.png",
            "skilldescription": "Jiraiya makes all enemies unable to reduce damage or become invulnerable for 2 turns. During this time, any ally damaged by a physical skill will become invulnerable for 1 turn. This skill ends if Jiraiya dies.",
            "energy": [
                "Genjutsu"
            ],
            "target": "all-characters",
            "cooldown": 3,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "jiraiya_2_summoning_toad_mouth_bind_cantprotect",
                    "duration": 2,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotReduceDamage": true,
                        "cannotBecomeInvulnerable": true,
                        "tooltipText": "This character cannot reduce damage or become invulnerable.",
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "jiraiya_2_summoning_toad_mouth_bind_guard",
                    "duration": 2,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "removeOnSourceDeath": true,
                        "tooltipText": "If this character is damaged by a Physical skill, they become invulnerable for 1 turn.",
                        "rules": [
                            {
                                "when": {
                                    "event": "damaged",
                                    "classesAny": [
                                        "Physical"
                                    ],
                                    "fromEnemyOnly": true
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "jiraiya_2_toad_mouth_bind_invulnerable",
                                        "duration": 1,
                                        "on": "owner",
                                        "metadata": {
                                            "helpful": true,
                                            "invulnerable": true,
                                            "tooltipText": "This character is invulnerable."
                                        }
                                    }
                                ]
                            }
                        ]
                    }
                }
            ]
        },
        {
            "id": "jiraiya-2-major-summoning-gamabunta",
            "name": "Major Summoning: Gamabunta",
            "skillimage": "https://i.imgur.com/2EDcDjN.png",
            "skilldescription": "Jiraiya deals 25 affliction damage to all enemies. For the rest of the game, they will take 5 extra damage from affliction skills, and this skill will be replaced by Toad Oil.",
            "energy": [
                "Taijutsu",
                "Bloodline",
                "Genjutsu"
            ],
            "target": "all-enemy",
            "cooldown": 0,
            "classes": [
                "Affliction",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 25,
                    "scope": "target",
                    "metadata": {
                        "afflictionDamage": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "jiraiya_2_major_summoning_gamabunta_transform",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "jiraiya-2-major-summoning-gamabunta": "jiraiya-2-toad-oil"
                        },
                        "tooltipText": "Major Summoning: Gamabunta becomes Toad Oil."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "jiraiya_2_major_summoning_gamabunta_takemore",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "damageTakenBonusBySkillClass": {
                            "Affliction": 5
                        },
                        "tooltipText": "This character takes 5 additional damage from Affliction skills."
                    }
                }
            ],
            "maxUses": 1
        },
        {
            "id": "jiraiya-2-spiked-buddha",
            "name": "Spiked Buddha",
            "skillimage": "https://i.imgur.com/cvBkF1p.png",
            "skilldescription": "Jiraiya becomes invulnerable for 1 turn.",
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
                    "statusId": "jiraiya_2_spiked_buddha_invulnerable",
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
            "id": "jiraiya-2-toad-oil",
            "name": "Toad Oil",
            "skillimage": "https://i.imgur.com/UOM0Dx3.png",
            "skilldescription": "Jiraiya deals 10 chakra damage to all enemies. The targets will take 15 extra damage from Great Spitting Fireball for 1 turn.",
            "energy": [
                "Random"
            ],
            "target": "all-enemy",
            "cooldown": 2,
            "classes": [
                "Chakra",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "jiraiya_2_toad_oil_mark",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "bonusDamageFromSourceSkillsFlat": 15,
                        "bonusDamageFromSourceCharacterId": "jiraiya-2",
                        "tooltipText": "This character takes 15 more damage from Great Spitting Fireball.",
                        "bonusDamageAppliesToSkillIds": [
                            "jiraiya-2-great-spitting-fireball"
                        ]
                    }
                }
            ],
            "hiddenFromSelectionViewer": true
        }
    ],
    "passive": {
        "name": "Legendary Sannin",
        "icon": "https://i.imgur.com/omzl1xF.png",
        "description": "When an allied Major Summoning skill is used, this character becomes invulnerable for 1 turn.",
        "rules": [
            {
                "when": {
                    "event": "teamUsesSkill",
                    "nameIncludes": "Major Summoning"
                },
                "do": [
                    {
                        "type": "apply_status",
                        "statusId": "jiraiya_2_legendary_sannin_invulnerable",
                        "duration": 1,
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        },
                        "on": "owner"
                    }
                ]
            }
        ]
    },
    "requiredMissionId": "disciples-of-the-toad"
};
