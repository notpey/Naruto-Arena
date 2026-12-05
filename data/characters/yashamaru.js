module.exports = {
    "id": "yashamaru",
    "characterId": "yashamaru",
    "name": "Yashamaru",
    "facePicture": "https://i.imgur.com/BowMeBg.png",
    "characterdeescription": "Yashamaru is an ANBU member from the Hidden Sand Village and also Gaara's uncle. After his sister's death, Yashamaru was appointed as Gaara's caretaker by the Fourth Kazekage, but later received the mission to kill the jinchuuriki instead.",
    "skills": [
        {
            "id": "yashamaru-friendly-deception",
            "name": "Friendly Deception",
            "skillimage": "https://i.imgur.com/P9AMCq6.png",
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
            "skillimage": "https://i.imgur.com/AvM5D0x.png",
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
            "skillimage": "https://i.imgur.com/kmgGXHC.png",
            "skilldescription": "Yashamaru permanently increases the damage of Flying Kunais by 5 each turn, until an enemy physical skill is used on him. The enemy who ends this skill will permanently take 10 extra damage from Explosive Purpose.",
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
                        "tooltipText": "Yashamaru gains 1 Attack Blade at the start of each of his turns. Ends when an enemy uses a Physical skill on him, and marks that enemy.",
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
                                            "tooltipTextTemplate": "Attack Blades: {attackBlades} (Flying Kunais deals 5 more damage for each)."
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
                                            "tooltipText": "This character takes 10 more affliction damage when Yashamaru dies."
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
            "skillimage": "https://i.imgur.com/NfU1T01.png",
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
        "description": "Yashamaru can be targeted by allies' damaging skills. When he dies, all enemies take 25 affliction damage.",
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
                            "sourceSkillName": "Explosive Purpose",
                            "passiveAwakening": "shown",
                            "tooltipText": "Friendly Deception is unlocked: an ally has damaged Yashamaru."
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
                "tooltipText": "Allies can target Yashamaru with damaging skills.",
                "sourceSkillName": "Explosive Purpose",
                "passiveAwakening": "merged",
                "permanent": true,
                "cannotBeCleansed": true
            }
        }
    ]
};
