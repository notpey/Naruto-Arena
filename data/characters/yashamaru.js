module.exports = {
    "id": "yashamaru",
    "characterId": "yashamaru",
    "name": "Yashamaru",
    "facePicture": "https://i.imgur.com/0DHwO6g.png",
    "characterdeescription": "Yashamaru is an ANBU member from the Hidden Sand Village and also Gaara's uncle. After his sister's death, Yashamaru was appointed as Gaara's caretaker by the Fourth Kazekage, but later received the mission to kill the jinchuuriki instead.",
    "skills": [
        {
            "id": "yashamaru-friendly-deception",
            "name": "Friendly Deception",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-076-assassin-of-the-moonlit-night/cap_10-47_d6a0.jpg",
            "skilldescription": "This skill can only be used if Yashamaru has been damaged by an ally. He deals physical damage equal to his missing health to an enemy. This skill cannot deal more than 25 damage.",
            "energy": [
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
                    "amount": 0,
                    "scope": "target",
                    "metadata": {
                        "amountFromSourceMissingHp": true,
                        "maxAmount": 25
                    }
                }
            ],
            "actorCondition": {
                "statusId": "yashamaru_damaged_by_an_ally"
            }
        },
        {
            "id": "yashamaru-flying-kunais",
            "name": "Flying Kunais",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-076-assassin-of-the-moonlit-night/cap_18-16_6721.jpg",
            "skilldescription": "Yashamaru takes 10 affliction* damage and deals 15 physical damage to an enemy. All other enemies take 10 physical damage.",
            "energy": [
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Affliction",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "self",
                    "metadata": {
                        "afflictionDamage": true,
                        "exactSelfDamage": true
                    }
                },
                {
                    "type": "damage",
                    "amount": 15,
                    "scope": "target",
                    "metadata": {
                        "skillClasses": [
                            "Physical"
                        ],
                        "bonusPerStatusMetadata": {
                            "statusId": "yashamaru_attack_blades",
                            "metadataKey": "attackBlades",
                            "multiplier": 5,
                            "scope": "self"
                        }
                    }
                },
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "all-other-enemy",
                    "metadata": {
                        "skillClasses": [
                            "Physical"
                        ],
                        "bonusPerStatusMetadata": {
                            "statusId": "yashamaru_attack_blades",
                            "metadataKey": "attackBlades",
                            "multiplier": 5,
                            "scope": "self"
                        }
                    }
                }
            ]
        },
        {
            "id": "yashamaru-manipulating-attack-blades",
            "name": "Manipulating Attack Blades",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-076-assassin-of-the-moonlit-night/cap_18-30_d14d.jpg",
            "skilldescription": "Yashamaru permanently increases the damage of Flying Kunais by 5 each turn, until an enemy physical skill is used on him. The enemy who ends this skill will permanently take 10 extra damage from Explosive Finale.",
            "energy": [
                "Random"
            ],
            "target": "self",
            "cooldown": 1,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "yashamaru_manipulating_attack_blades",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "At the start of each of Yashamaru's turns, he gains 1 Attack Blades: Flying Kunais deals 5 more damage for each, permanently. This ends when an enemy uses a Physical skill on him.",
                        "rules": [
                            {
                                "when": {
                                    "event": "turnEnds",
                                    "whose": "enemy"
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "on": "owner",
                                        "statusId": "yashamaru_attack_blades",
                                        "duration": 99,
                                        "metadata": {
                                            "helpful": true,
                                            "cannotBeCleansed": true,
                                            "stackMetadataKey": "attackBlades",
                                            "stackDelta": 1,
                                            "stackMax": 99,
                                            "tooltipTextTemplate": "Attack Blades: {attackBlades}. Flying Kunais deals 5 more damage for each."
                                        }
                                    }
                                ]
                            },
                            {
                                "when": {
                                    "event": "enemySkillOnOwner",
                                    "classesAny": [
                                        "Physical"
                                    ]
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "on": "attacker",
                                        "statusId": "yashamaru_explosive_finale_mark",
                                        "duration": 99,
                                        "metadata": {
                                            "harmful": true,
                                            "cannotBeCleansed": true,
                                            "tooltipText": "This character takes 10 more damage from Yashamaru's Explosive Finale."
                                        }
                                    }
                                ]
                            },
                            {
                                "when": {
                                    "event": "enemySkillOnOwner",
                                    "classesAny": [
                                        "Physical"
                                    ]
                                },
                                "do": [
                                    {
                                        "type": "remove_status",
                                        "on": "owner",
                                        "statusId": "yashamaru_manipulating_attack_blades"
                                    }
                                ]
                            }
                        ]
                    }
                }
            ]
        },
        {
            "id": "yashamaru-play-along",
            "name": "Play-Along",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-076-assassin-of-the-moonlit-night/cap_12-43_001a.jpg",
            "skilldescription": "Yashamaru becomes invulnerable for 1 turn.",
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
                    "statusId": "yashamaru_play_along_invulnerable",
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
        "name": "Explosive Purpose",
        "icon": "https://i.imgur.com/mTr2Taa.png",
        "description": "Yashamaru can be targetted by allies' damaging skills. \nWhen Yashamaru dies, all enemies take 25 affliction damage.",
        "rules": [
            {
                "when": {
                    "event": "unitDies",
                    "who": "owner"
                },
                "do": [
                    {
                        "type": "damage",
                        "on": "enemies",
                        "amount": 25,
                        "metadata": {
                            "afflictionDamage": true,
                            "bonusIfTargetStatus": {
                                "statusId": "yashamaru_explosive_finale_mark",
                                "amount": 10
                            }
                        }
                    }
                ]
            },
            {
                "when": {
                    "event": "damaged",
                    "fromAllyOnly": true
                },
                "do": [
                    {
                        "type": "apply_status",
                        "on": "owner",
                        "statusId": "yashamaru_damaged_by_an_ally",
                        "duration": 99,
                        "metadata": {
                            "helpful": true,
                            "cannotBeCleansed": true,
                            "tooltipText": "Yashamaru has been damaged by an ally: Friendly Deception can be used."
                        }
                    }
                ]
            }
        ]
    },
    "startStatuses": [
        {
            "statusId": "yashamaru_explosive_purpose_allies_can_target",
            "duration": 99,
            "metadata": {
                "helpful": true,
                "targetableByAllyDamagingSkills": true,
                "tooltipText": "This character's allies can target them with damaging skills.",
                "permanent": true,
                "cannotBeCleansed": true
            }
        }
    ]
};
