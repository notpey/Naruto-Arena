module.exports = {
    "id": "cursed-seal-sasuke-lvl-2-v2",
    "characterId": "cursed-seal-sasuke-lvl-2-v2",
    "name": "Cursed Seal Sasuke Lv. 2",
    "facePicture": "https://i.imgur.com/iVyP2BZ.png",
    "characterdeescription": "Having unleashed the full power of Orochimaru's Cursed Seal of Heaven, Sasuke's body and chakra become a twisted reflection of his ambition. During his confrontation with Naruto at the Valley of the End, Sasuke uses his newfound strength and monstrous wings to overwhelm his former teammate. Determined to sever the bonds of his past, Sasuke willingly embraces this corrupting power in pursuit of his revenge.",
    "skills": [
        {
            "id": "cursed-seal-sasuke-lvl-2-v2-corrupted-sharingan",
            "name": "Corrupted 3-Tomoe Sharingan",
            "skillimage": "https://i.imgur.com/dtJ7jYT.png",
            "skilldescription": "Sasuke can use this skill 3 times, and with each use he will gain 5 permanent damage reduction. On its first use, Sasuke's skills will cost 1 less random chakra. On its second use, Corrupted Chidori will deal 10 more damage and make its target ignore healing effects for 1 turn. On its third use, Sasuke will gain 1 bloodline and 1 ninjutsu chakra.",
            "energy": [
                "Bloodline"
            ],
            "target": "self",
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_3_tomoe_sharingan_reduction",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 5 damage reduction.",
                        "damageReductionFlat": 5,
                        "mergeNumericAddKeys": [
                            "damageReductionFlat"
                        ],
                        "tooltipTextTemplate": "This character has {damageReductionFlat} damage reduction."
                    }
                },
                {
                    "type": "gain_chakra",
                    "amount": 1,
                    "chakraType": "bloodline",
                    "condition": {
                        "scope": "self",
                        "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_3_tomoe_sharingan_skillboost"
                    }
                },
                {
                    "type": "gain_chakra",
                    "amount": 1,
                    "chakraType": "ninjutsu",
                    "condition": {
                        "scope": "self",
                        "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_3_tomoe_sharingan_skillboost"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_3_tomoe_sharingan_skillboost",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillDamageBonuses": {
                            "cursed-seal-sasuke-lvl-2-v2-corrupted-chidori": 10
                        },
                        "tooltipText": "Corrupted Chidori deals 10 additional damage."
                    },
                    "condition": {
                        "scope": "self",
                        "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_3_tomoe_sharingan_costless"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_3_tomoe_sharingan_costless",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "randomCostReduction": 1,
                        "tooltipText": "This character's skills cost 1 less random chakra."
                    }
                }
            ],
            "maxUses": 3
        },
        {
            "id": "cursed-seal-sasuke-lvl-2-v2-corrupted-chidori",
            "name": "Corrupted Chidori",
            "skillimage": "https://i.imgur.com/yMBrs6H.png",
            "skilldescription": "Sasuke deals 55 piercing chakra damage to one enemy. This skill cannot be countered or reflected and ignores invulnerability.",
            "energy": [
                "Ninjutsu",
                "Ninjutsu",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Chakra",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 55,
                    "scope": "target",
                    "metadata": {
                        "ignoreDamageReduction": true,
                        "damageType": "chakra"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_chidori_cantbehealed",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "healReceivedMultiplier": 0,
                        "tooltipText": "This character cannot be healed."
                    },
                    "condition": {
                        "scope": "self",
                        "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_3_tomoe_sharingan_skillboost"
                    }
                }
            ],
            "cannotBeCountered": true,
            "ignoreInvulnerability": true
        },
        {
            "id": "cursed-seal-sasuke-lvl-2-v2-dark-void",
            "name": "Dark Void",
            "skillimage": "https://i.imgur.com/AGwobb4.png",
            "skilldescription": "Sasuke isolates himself and an enemy in corrupted chakra, making them invulnerable to all other skills (including those that ignore invulnerability) for 2 turns, except for Corrupted Chidori. During this time, the enemy is stunned and Sasuke gains 1 chakra each turn. On the second turn, the target takes 45 piercing chakra damage.",
            "energy": [
                "Bloodline",
                "Bloodline",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 6,
            "classes": [
                "Chakra",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_dark_void_stun",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotUseSkills": true,
                        "tooltipText": "This character is stunned and sealed in Dark Void: only Corrupted Chidori can reach them. If Corrupted Chidori hits them, Sasuke gains 1 random chakra each turn for the rest of the match.",
                        "invulnerableToAllButSkillIds": [
                            "cursed-seal-sasuke-lvl-2-v2-corrupted-chidori"
                        ],
                        "rules": [
                            {
                                "when": {
                                    "event": "enemySkillOnOwner",
                                    "skillIds": [
                                        "cursed-seal-sasuke-lvl-2-v2-corrupted-chidori"
                                    ]
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "cursed_seal_sasuke_lvl_2_v2_cursed_seal_awakening_gainchakraeachturn",
                                        "duration": 99,
                                        "metadata": {
                                            "helpful": true,
                                            "turnEndGainChakra": {
                                                "chakraType": "random",
                                                "amount": 1
                                            },
                                            "triggerOnApply": true,
                                            "tooltipText": "This character's team gains 1 random chakra each turn."
                                        },
                                        "on": "attacker"
                                    }
                                ],
                                "once": true
                            }
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_dark_void_invulnerable",
                    "duration": 2,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "This character is invulnerable and sealed in Dark Void: only Corrupted Chidori can reach them.",
                        "invulnerableToAllButSkillIds": [
                            "cursed-seal-sasuke-lvl-2-v2-corrupted-chidori"
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_dark_void_later",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "In 2 turns: 2 deals 45 piercing chakra damage to the target.",
                        "onExpireEffects": [
                            {
                                "type": "damage",
                                "amount": 45,
                                "metadata": {
                                    "ignoreDamageReduction": true,
                                    "damageType": "chakra",
                                    "sourceDamageBonuses": true
                                }
                            }
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_dark_void_gainchakraeachturn",
                    "duration": 2,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "turnEndGainChakra": {
                            "chakraType": "random",
                            "amount": 1
                        },
                        "triggerOnApply": true,
                        "tooltipText": "This character's team gains 1 random chakra each turn.",
                        "removeOnSourceDeath": true
                    }
                }
            ]
        },
        {
            "id": "cursed-seal-sasuke-lvl-2-v2-death-wings",
            "name": "Death Wings",
            "skillimage": "https://i.imgur.com/v7WxrYR.png",
            "skilldescription": "Sasuke becomes invulnerable for 1 turn.",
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
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_death_wings_invulnerable",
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
        "name": "Cursed Seal Awakening",
        "icon": "https://i.imgur.com/1o2n7GW.png",
        "description": "Quest: Use Corrupted Chidori on an enemy affected by Dark Void.\nReward: Sasuke gains 1 extra chakra each turn, permanently."
    },
    "requiredMissionId": "descent-into-darkness"
};
