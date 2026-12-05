module.exports = {
    "id": "kyuubi-naruto",
    "characterId": "kyuubi-naruto",
    "name": "Kyuubi Naruto",
    "facePicture": "https://i.imgur.com/fvAxBRx.png",
    "characterdeescription": "Overwhelmed by the Kyuubi's chakra during his battle against Sasuke, Naruto undergoes a monstrous transformation. Surrounded by a cloak of corrosive chakra, Naruto possesses heightened strength, incredible regenerative abilities, and an increasingly destructive fighting style.",
    "skills": [
        {
            "id": "kyuubi-naruto-wild-tails",
            "name": "Wild Tails",
            "skillimage": "https://i.imgur.com/MXc1Y1s.png",
            "skilldescription": "Naruto lashes out with his chakra cloak, dealing 20 damage to one enemy. Each use of this skill increases its damage by 10 until 'Regeneration' is used.",
            "energy": [
                "Taijutsu"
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
                    "amount": 20,
                    "scope": "target",
                    "metadata": {
                        "bonusPerStatusMetadata": {
                            "scope": "self",
                            "statusId": "kyuubi_naruto_wild_tails_fury",
                            "metadataKey": "bonusDamage",
                            "multiplier": 1
                        }
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kyuubi_naruto_wild_tails_fury",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "permanent": true,
                        "cannotBeCleansed": true,
                        "stackMetadataKey": "bonusDamage",
                        "stackDelta": 10,
                        "stackMax": 990,
                        "tooltipTextTemplate": "'Wild Tails' deals {bonusDamage} additional damage until 'Regeneration' is used."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kyuubi_naruto_cloak_wild_tails",
                    "duration": 99,
                    "scope": "self",
                    "condition": {
                        "scope": "self",
                        "missingStatusId": "kyuubi_naruto_regeneration"
                    },
                    "metadata": {
                        "helpful": true,
                        "permanent": true,
                        "cannotBeCleansed": true,
                        "randomCostIncreaseForSkillIds": {
                            "kyuubi-naruto-wild-tails": 1
                        },
                        "mergeObjectNumericAddKeys": [
                            "randomCostIncreaseForSkillIds"
                        ],
                        "stackMetadataKey": "extraCost",
                        "stackDelta": 1,
                        "stackMax": 99,
                        "tooltipTextTemplate": "'Wild Tails' costs {extraCost} additional random chakra until 'Regeneration' is used."
                    }
                }
            ]
        },
        {
            "id": "kyuubi-naruto-regeneration",
            "name": "Regeneration",
            "skillimage": "https://i.imgur.com/O5KTK0O.png",
            "skilldescription": "Drawing upon the Kyuubi's chakra, Naruto gains 10 points of damage reduction and heals 15 health each turn for 2 turns. This skill resets the damage bonuses of 'Wild Tails' and 'Kyuubi Rasengan'. During this time, 'Chakra Cloak' is disabled.",
            "energy": [
                "Random",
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
                    "type": "remove_status",
                    "statusId": "kyuubi_naruto_wild_tails_fury",
                    "scope": "self"
                },
                {
                    "type": "remove_status",
                    "statusId": "kyuubi_naruto_rasengan_fury",
                    "scope": "self"
                },
                {
                    "type": "remove_status",
                    "statusId": "kyuubi_naruto_cloak_wild_tails",
                    "scope": "self"
                },
                {
                    "type": "remove_status",
                    "statusId": "kyuubi_naruto_cloak_rasengan",
                    "scope": "self"
                },
                {
                    "type": "apply_status",
                    "statusId": "kyuubi_naruto_regeneration",
                    "duration": 2,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "damageReductionFlat": 10,
                        "turnEndHealFlat": 15,
                        "tooltipText": "This character has 10 points of damage reduction and heals 15 health each turn. 'Chakra Cloak' is disabled."
                    }
                }
            ]
        },
        {
            "id": "kyuubi-naruto-kyuubi-rasengan",
            "name": "Kyuubi Rasengan",
            "skillimage": "https://i.imgur.com/dNvmQ8A.png",
            "skilldescription": "Naruto forms a Rasengan infused with the Kyuubi's chakra, dealing 35 piercing damage to one enemy and stunning their non-strategic skills for 1 turn. Each use of this skill increases its damage by 10 until 'Regeneration' is used.",
            "energy": [
                "Ninjutsu",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 1,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 35,
                    "scope": "target",
                    "metadata": {
                        "ignoreDamageReduction": true,
                        "bonusPerStatusMetadata": {
                            "scope": "self",
                            "statusId": "kyuubi_naruto_rasengan_fury",
                            "metadataKey": "bonusDamage",
                            "multiplier": 1
                        }
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kyuubi_naruto_rasengan_stun",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "cannotUseNonStrategicSkills": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character's non-strategic skills are stunned."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kyuubi_naruto_rasengan_fury",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "permanent": true,
                        "cannotBeCleansed": true,
                        "stackMetadataKey": "bonusDamage",
                        "stackDelta": 10,
                        "stackMax": 990,
                        "tooltipTextTemplate": "'Kyuubi Rasengan' deals {bonusDamage} additional damage until 'Regeneration' is used."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kyuubi_naruto_cloak_rasengan",
                    "duration": 99,
                    "scope": "self",
                    "condition": {
                        "scope": "self",
                        "missingStatusId": "kyuubi_naruto_regeneration"
                    },
                    "metadata": {
                        "helpful": true,
                        "permanent": true,
                        "cannotBeCleansed": true,
                        "randomCostIncreaseForSkillIds": {
                            "kyuubi-naruto-kyuubi-rasengan": 1
                        },
                        "mergeObjectNumericAddKeys": [
                            "randomCostIncreaseForSkillIds"
                        ],
                        "stackMetadataKey": "extraCost",
                        "stackDelta": 1,
                        "stackMax": 99,
                        "tooltipTextTemplate": "'Kyuubi Rasengan' costs {extraCost} additional random chakra until 'Regeneration' is used."
                    }
                }
            ]
        },
        {
            "id": "kyuubi-naruto-quick-reflexes",
            "name": "Quick Reflexes",
            "skillimage": "https://i.imgur.com/lJ01q4I.png",
            "skilldescription": "This skill makes Naruto invulnerable for 1 turn.",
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
                    "statusId": "kyuubi_naruto_quick_reflexes",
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
        "name": "Chakra Cloak",
        "icon": "https://i.imgur.com/DiGdbIJ.png",
        "description": "Naruto permanently has 5 unpiercable damage reduction. Whenever Naruto uses 'Wild Tails' or 'Kyuubi Rasengan,' that skill costs 1 additional random chakra. This effect stacks. Using 'Regeneration' resets these effects."
    },
    "startStatuses": [
        {
            "statusId": "kyuubi_naruto_chakra_cloak_reduction",
            "duration": 99,
            "metadata": {
                "helpful": true,
                "tooltipText": "This character has 5 damage reduction that piercing damage cannot ignore.",
                "unpierceableDamageReductionFlat": 5,
                "permanent": true,
                "cannotBeCleansed": true
            }
        }
    ]
};
