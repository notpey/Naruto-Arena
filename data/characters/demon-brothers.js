module.exports = {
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
};
