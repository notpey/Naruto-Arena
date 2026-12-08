module.exports = {
    "id": "kid-gaara",
    "characterId": "kid-gaara",
    "name": "Kid Gaara",
    "facePicture": "https://i.imgur.com/JWVug7M.png",
    "characterdeescription": "As a child, Gaara was a lonely and misunderstood boy, feared by the villagers of Sunagakure for the beast sealed within him. Despite his gentle nature and desire to be loved, the betrayal of his beloved caretaker, Yashamaru, would forever change his perception of love and his reason for living.",
    "skills": [
        {
            "id": "kid-gaara-controlled-sand-binding",
            "name": "Controlled Sand Binding",
            "skillimage": "https://i.imgur.com/o9on207.png",
            "skilldescription": "Next turn, an enemy's physical and strategic skills will be stunned for 1 turn. This skill's casting is invisible.",
            "energy": [
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 1,
            "classes": [
                "Physical",
                "Control"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "kid_gaara_controlled_sand_binding_later",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The following turn: The target's Physical skills are stunned for 1 turn.",
                        "onExpireEffects": [
                            {
                                "type": "apply_status",
                                "statusId": "kid_gaara_controlled_sand_binding_stun",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "tooltipText": "This character's Physical skills are stunned.",
                                    "cannotUseSkillClasses": [
                                        "physical"
                                    ]
                                }
                            }
                        ],
                        "invisible": true,
                        "hideTooltipFromUnitOwner": true,
                        "ongoingClass": "control"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kid_gaara_controlled_sand_binding_later_2",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The following turn: The target's Strategic skills are stunned for 1 turn.",
                        "onExpireEffects": [
                            {
                                "type": "apply_status",
                                "statusId": "kid_gaara_controlled_sand_binding_stun_2",
                                "duration": 1,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "tooltipText": "This character's Strategic skills are stunned.",
                                    "cannotUseSkillClasses": [
                                        "strategic"
                                    ]
                                }
                            }
                        ],
                        "invisible": true,
                        "hideTooltipFromUnitOwner": true,
                        "ongoingClass": "control"
                    }
                }
            ]
        },
        {
            "id": "kid-gaara-dune-funeral",
            "name": "Dune Funeral",
            "skillimage": "https://i.imgur.com/TSCOZiD.png",
            "skilldescription": "Kid Gaara deals 20 affliction damage to an enemy. If the enemy is affected by Sand Binding, the target will also take 10 additional affliction damage the following turn. This skill ignores invulnerability.",
            "energy": [
                "Bloodline"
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
                    "amount": 20,
                    "scope": "target",
                    "metadata": {
                        "afflictionDamage": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kid_gaara_dune_funeral_later_2",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The following turn: Gaara deals 10 affliction damage to the target.",
                        "onExpireEffects": [
                            {
                                "type": "damage",
                                "amount": 10,
                                "metadata": {
                                    "afflictionDamage": true,
                                    "sourceDamageBonuses": true
                                }
                            }
                        ]
                    },
                    "condition": {
                        "scope": "target",
                        "statusId": "kid_gaara_controlled_sand_binding_later"
                    }
                }
            ],
            "ignoreInvulnerability": true
        },
        {
            "id": "kid-gaara-sand-dome",
            "name": "Sand Dome",
            "skillimage": "https://i.imgur.com/wNWnak7.png",
            "skilldescription": "Kid Gaara gives all allies 15 destructible defense and 10 affliction mitigation for 1 turn. This skill is invisible.",
            "energy": [
                "Bloodline"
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
                    "statusId": "kid_gaara_sand_dome_defense",
                    "duration": 1,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 15 destructible defense.",
                        "destructibleDefensePoints": 15,
                        "invisible": true,
                        "hideTooltipFromEnemy": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kid_gaara_sand_dome_afflictiondefense",
                    "duration": 1,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipTextTemplate": "This character has {afflictionDefensePoints} affliction defense: it absorbs affliction damage.",
                        "tooltipText": "This character has 10 affliction defense: it absorbs affliction damage.",
                        "afflictionDefensePoints": 10,
                        "invisible": true,
                        "hideTooltipFromEnemy": true
                    }
                }
            ]
        },
        {
            "id": "kid-gaara-shukaku-s-protection",
            "name": "Shukaku's Protection",
            "skillimage": "https://i.imgur.com/4lPeHOv.png",
            "skilldescription": "Kid Gaara becomes invulnerable for 1 turn.",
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
                    "statusId": "kid_gaara_shukaku_s_protection_invulnerable",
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
        "name": "Love",
        "icon": "https://i.imgur.com/OLLx5cq.png",
        "description": "If Kid Gaara kills an enemy, he will gain 10 damage reduction that cannot be pierced.",
        "rules": [
            {
                "when": {
                    "event": "ownerKills",
                    "relation": "enemy"
                },
                "do": [
                    {
                        "type": "apply_status",
                        "statusId": "kid_gaara_love_reduction",
                        "duration": 99,
                        "metadata": {
                            "helpful": true,
                            "tooltipText": "This character has 10 damage reduction that piercing damage cannot ignore.",
                            "unpierceableDamageReductionFlat": 10
                        },
                        "on": "owner"
                    }
                ],
                "once": true
            }
        ]
    },
    "maxHealth": 90,
    "requiredMissionId": "gaaras-past"
};
