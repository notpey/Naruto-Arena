module.exports = {
    "id": "cursed-seal-sasuke",
    "characterId": "cursed-seal-sasuke",
    "name": "Cursed Seal Sasuke",
    "facePicture": "https://i.imgur.com/qBrFz3y.png",
    "characterdeescription": "Abandoning Konohagakure in pursuit of the power necessary to defeat his brother, Sasuke willingly embraces Orochimaru's Cursed Seal of Heaven. During his confrontation with Naruto at the Valley of the End, Sasuke awakens the full potential of his Sharingan and undergoes a monstrous transformation. Determined to sever the bonds of his past, Sasuke is willing to sacrifice everything for the strength to fulfill his ambitions.",
    "skills": [
        {
            "id": "cursed-seal-sasuke-concussive-blow",
            "name": "Concussive Blow",
            "skillimage": "https://i.imgur.com/DE7kETq.png",
            "skilldescription": "Sasuke strikes one enemy, dealing 20 damage and reducing the active cooldown of 'Void Sharingan' by 1 turn. This skill deals an additional 5 damage each time it is used; this effect stacks.",
            "energy": [
                "Taijutsu"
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
                    "amount": 20,
                    "scope": "target",
                    "metadata": {
                        "bonusPerStatusMetadata": {
                            "statusId": "cursed_seal_sasuke_concussive_blow_stacks",
                            "metadataKey": "concussiveBlow",
                            "multiplier": 5,
                            "scope": "self"
                        }
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_concussive_blow_stacks",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "cannotBeCleansed": true,
                        "stackMetadataKey": "concussiveBlow",
                        "stackDelta": 1,
                        "stackMax": 99,
                        "tooltipTextTemplate": "Concussive Blow has been used {concussiveBlow} times: it deals 5 additional damage for each."
                    }
                },
                {
                    "type": "modify_cooldowns",
                    "amount": -1,
                    "operation": "add",
                    "skillIds": [
                        "cursed-seal-sasuke-void-sharingan"
                    ],
                    "scope": "self"
                },
                {
                    "type": "modify_cooldowns",
                    "amount": -1,
                    "operation": "add",
                    "skillIds": [
                        "cursed-seal-sasuke-madness-descent"
                    ],
                    "scope": "self",
                    "condition": {
                        "scope": "self",
                        "sourceCurrentHpAtMost": 50
                    }
                },
                {
                    "type": "modify_cooldowns",
                    "amount": -1,
                    "operation": "add",
                    "skillIds": [
                        "cursed-seal-sasuke-madness-descent"
                    ],
                    "scope": "self",
                    "condition": {
                        "all": [
                            {
                                "scope": "self",
                                "sourceCurrentHpAtLeast": 51
                            },
                            {
                                "scope": "self",
                                "statusId": "cursed_seal_sasuke_madness_descent"
                            }
                        ]
                    }
                }
            ]
        },
        {
            "id": "cursed-seal-sasuke-void-sharingan",
            "name": "Void Sharingan",
            "skillimage": "https://i.imgur.com/av2HKah.png",
            "skilldescription": "Sasuke anticipates the movements of one enemy for 1 turn. The first harmful non-Strategic skill used by that enemy on Sasuke will be countered. If a skill is countered, 'Revenge Chidori' will cost 1 less random chakra during Sasuke's next turn.",
            "energy": [
                "Bloodline"
            ],
            "target": "single-enemy",
            "cooldown": 3,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_void_sharingan",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "hideTooltipFromUnitOwner": true,
                        "turnDurationAnchor": "source_turn",
                        "triggerOnEnemyHarmfulSkill": true,
                        "triggerOnlyOnOwnerSkillUse": true,
                        "triggerOnlyOnSkillTargetingSource": true,
                        "triggerOnEnemyHarmfulNonStrategic": true,
                        "counterCancelsSkill": true,
                        "counterApplyStatusToSourceOwner": {
                            "statusId": "cursed_seal_sasuke_chidori_discount",
                            "duration": 1,
                            "metadata": {
                                "helpful": true,
                                "randomCostReductionForSkillIds": {
                                    "cursed-seal-sasuke-revenge-chidori": 1
                                },
                                "tooltipText": "Revenge Chidori costs 1 less random chakra."
                            }
                        },
                        "tooltipText": "The first harmful non-Strategic skill this character uses on Sasuke is countered, and Revenge Chidori costs Sasuke 1 less random chakra for 1 turn."
                    }
                }
            ]
        },
        {
            "id": "cursed-seal-sasuke-revenge-chidori",
            "name": "Revenge Chidori",
            "skillimage": "https://i.imgur.com/AdSEwK2.png",
            "skilldescription": "Channeling his chakra into his hand, Sasuke strikes one enemy, dealing 40 damage. This skill deals an additional 5 damage each time it is used; this effect stacks.",
            "energy": [
                "Ninjutsu",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 2,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 40,
                    "scope": "target",
                    "condition": {
                        "all": [
                            {
                                "scope": "self",
                                "sourceCurrentHpAtLeast": 51
                            },
                            {
                                "scope": "self",
                                "missingStatusId": "cursed_seal_sasuke_madness_descent"
                            }
                        ]
                    },
                    "metadata": {
                        "bonusPerStatusMetadata": {
                            "statusId": "cursed_seal_sasuke_revenge_chidori_stacks",
                            "metadataKey": "revengeChidori",
                            "multiplier": 5,
                            "scope": "self"
                        }
                    }
                },
                {
                    "type": "damage",
                    "amount": 40,
                    "scope": "target",
                    "condition": {
                        "scope": "self",
                        "sourceCurrentHpAtMost": 50
                    },
                    "metadata": {
                        "ignoreDamageReduction": true,
                        "bonusPerStatusMetadata": {
                            "statusId": "cursed_seal_sasuke_revenge_chidori_stacks",
                            "metadataKey": "revengeChidori",
                            "multiplier": 5,
                            "scope": "self"
                        }
                    }
                },
                {
                    "type": "damage",
                    "amount": 40,
                    "scope": "target",
                    "condition": {
                        "all": [
                            {
                                "scope": "self",
                                "sourceCurrentHpAtLeast": 51
                            },
                            {
                                "scope": "self",
                                "statusId": "cursed_seal_sasuke_madness_descent"
                            }
                        ]
                    },
                    "metadata": {
                        "ignoreDamageReduction": true,
                        "bonusPerStatusMetadata": {
                            "statusId": "cursed_seal_sasuke_revenge_chidori_stacks",
                            "metadataKey": "revengeChidori",
                            "multiplier": 5,
                            "scope": "self"
                        }
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_revenge_chidori_stacks",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "cannotBeCleansed": true,
                        "stackMetadataKey": "revengeChidori",
                        "stackDelta": 1,
                        "stackMax": 99,
                        "tooltipTextTemplate": "Revenge Chidori has been used {revengeChidori} times: it deals 5 additional damage for each."
                    }
                }
            ]
        },
        {
            "id": "cursed-seal-sasuke-madness-descent",
            "name": "Madness Descent",
            "skillimage": "https://i.imgur.com/GemU6ju.png",
            "skilldescription": "Sasuke unleashes the power of his Cursed Seal, becoming invulnerable for 1 turn. During his next 2 turns, 'Cursed Seal Awakening' will be active regardless of his current health.",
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
                    "statusId": "cursed_seal_sasuke_madness_descent_invulnerable",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "This character is invulnerable."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "cursed_seal_sasuke_madness_descent",
                    "duration": 2,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "Cursed Seal Awakening is active: Revenge Chidori deals piercing damage, and Concussive Blow reduces the cooldown of Madness Descent."
                    }
                }
            ]
        }
    ],
    "passive": {
        "name": "Cursed Seal Awakening",
        "icon": "https://i.imgur.com/aRk2lgu.png",
        "description": "While Sasuke has 50 health or less, 'Revenge Chidori' will deal piercing damage instead of normal damage, and 'Concussive Blow' will additionally reduce the active cooldown of 'Madness Descent' by 1 turn."
    },
    "requiredMissionId": "newfound-power"
};
