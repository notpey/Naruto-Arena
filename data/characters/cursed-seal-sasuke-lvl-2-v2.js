module.exports = {
    "id": "cursed-seal-sasuke-lvl-2-v2",
    "characterId": "cursed-seal-sasuke-lvl-2-v2",
    "name": "Cursed Seal Sasuke Lv. 2",
    "facePicture": "https://i.imgur.com/iVyP2BZ.png",
    "characterdeescription": "Having unleashed the full power of Orochimaru's Cursed Seal of Heaven, Sasuke's body and chakra become a twisted reflection of his ambition. During his confrontation with Naruto at the Valley of the End, Sasuke uses his newfound strength and monstrous wings to overwhelm his former teammate. Determined to sever the bonds of his past, Sasuke willingly embraces this corrupting power in pursuit of his revenge.",
    "skills": [
        {
            "id": "cursed-seal-sasuke-lvl-2-v2-corrupted-sharingan",
            "name": "Corrupted Sharingan",
            "skillimage": "https://i.imgur.com/dtJ7jYT.png",
            "skilldescription": "Sasuke can use this skill 3 times. First use: his skills cost 1 less random chakra. Second use: Sasuke gains a chakra. Third use: Corrupted Chidori deals 10 more damage and fully stuns the target.",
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
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_sharingan_skillcost",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "Corrupted Chidori, Dark Void and Death Wings cost 1 less random chakra.",
                        "randomCostReductionForSkillIds": {
                            "cursed-seal-sasuke-lvl-2-v2-corrupted-chidori": 1,
                            "cursed-seal-sasuke-lvl-2-v2-dark-void": 1,
                            "cursed-seal-sasuke-lvl-2-v2-death-wings": 1
                        }
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_sharingan_transform",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "cursed-seal-sasuke-lvl-2-v2-corrupted-sharingan": "cursed-seal-sasuke-lvl-2-v2-corrupted-chidori-transformed"
                        },
                        "tooltipText": "Corrupted Sharingan becomes Corrupted Chidori (Transformed)."
                    }
                }
            ]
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
                "Instant"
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
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_chidori_stun",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotUseSkills": true,
                        "tooltipText": "This character is stunned."
                    },
                    "condition": {
                        "scope": "self",
                        "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_sharingan_third_use_skillboost"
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
            "skilldescription": "Sasuke isolates himself and an enemy in corrupted chakra, making them invulnerable to all other skills (including those that ignore invulnerability) for 2 turns, except for Corrupted Chidori. During this time, the enemy is stunned and Sasuke gains 1 chakra each turn. When this skill ends, the target takes 45 piercing chakra damage.",
            "energy": [
                "Bloodline",
                "Bloodline",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 6,
            "classes": [
                "Chakra",
                "Instant"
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
                    "duration": 2,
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
        },
        {
            "id": "cursed-seal-sasuke-lvl-2-v2-corrupted-chidori-transformed",
            "name": "Corrupted Sharingan",
            "skillimage": "https://i.imgur.com/dtJ7jYT.png",
            "skilldescription": "Sasuke can use this skill 3 times. First use: his skills cost 1 less random chakra. Second use: Sasuke gains a chakra. Third use: Corrupted Chidori deals 10 more damage and fully stuns the target.",
            "energy": [
                "Ninjutsu",
                "Ninjutsu",
                "Random"
            ],
            "target": "self",
            "cooldown": 2,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "gain_chakra",
                    "amount": 1,
                    "chakraType": "random"
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_sharingan_second_use_transform",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "cursed-seal-sasuke-lvl-2-v2-corrupted-chidori-transformed": "cursed-seal-sasuke-lvl-2-v2-corrupted-sharingan-second-use-transformed"
                        },
                        "tooltipText": "Corrupted Sharingan: Second Use becomes Corrupted Sharingan: Second Use (Transformed)."
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "useBaseSkillCooldown": true
        },
        {
            "id": "cursed-seal-sasuke-lvl-2-v2-corrupted-sharingan-second-use-transformed",
            "name": "Corrupted Sharingan",
            "skillimage": "https://i.imgur.com/dtJ7jYT.png",
            "skilldescription": "Sasuke can use this skill 3 times. First use: his skills cost 1 less random chakra. Second use: Sasuke gains a chakra. Third use: Corrupted Chidori deals 10 more damage and fully stuns the target.",
            "energy": [
                "Ninjutsu",
                "Ninjutsu",
                "Random"
            ],
            "target": "self",
            "cooldown": 2,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_lvl_2_v2_corrupted_sharingan_third_use_skillboost",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "Corrupted Chidori deals 10 additional damage.",
                        "skillDamageBonuses": {
                            "cursed-seal-sasuke-lvl-2-v2-corrupted-chidori": 10
                        }
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "useBaseSkillCooldown": true,
            "maxUses": 1
        }
    ],
    "passive": {
        "name": "Cursed Seal Awakening",
        "icon": "https://i.imgur.com/1o2n7GW.png",
        "description": "Quest: Use Corrupted Chidori on an enemy affected by Dark Void.\nReward: Sasuke gains 1 extra chakra each turn, permanently."
    }
};
