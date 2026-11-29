module.exports = {
    "id": "tsuchi-kin",
    "characterId": "tsuchi-kin",
    "name": "Tsuchi Kin",
    "facePicture": "https://i.imgur.com/aSPsypU.png",
    "characterdeescription": "One of the three sound genin; Kin is a confident ninja that likes to toy with her enemies before finishing them off. Using a set of needles and bells, Kin has a number of different effects she can create to attack her enemies.",
    "requiredMissionId": "chuunin-exam-the-forest-of-death",
    "passive": {
        "name": "Sound Trio",
        "icon": "https://i.imgur.com/wklDX5P.png",
        "description": "Whenever an enemy uses a skill with an increased chakra cost, this character deals 5 additional physical damage for 1 turn.",
        "onEnemyIncreasedCostSkillApplyStatusToSelf": {
            "statusId": "sound_trio_physical_bonus",
            "duration": 1,
            "metadata": {
                "helpful": true,
                "damageBonusBySkillClass": {
                    "physical": 5
                },
                "tooltipText": "This character deals 5 additional physical damage."
            }
        }
    },
    "skills": [
        {
            "id": "tsuchi-kin-illusion-bell-needles",
            "name": "Illusion Bell Needles",
            "skillimage": "https://i.imgur.com/r7SrvC3.png",
            "skilldescription": "Kin uses the sound of her bells to prepare an illusion, countering the next skill used on her. This skill cannot be used while its counter is active.",
            "energy": [
                "Genjutsu"
            ],
            "target": "self",
            "damage": 0,
            "cooldown": 2,
            "actorCondition": {
                "missingStatusId": "tsuchi_kin_illusion_bell_needles"
            },
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "tsuchi_kin_illusion_bell_needles",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "triggerOnEnemyHarmfulSkill": true,
                        "counterCancelsSkill": true,
                        "tooltipText": "The next enemy skill used on Kin will be countered.",
                        "visibleCounter": true
                    }
                }
            ]
        },
        {
            "id": "tsuchi-kin-needle-and-bell-trap",
            "name": "Needle and Bell Trap",
            "skillimage": "https://i.imgur.com/giDdgX6.png",
            "skilldescription": "Kin strikes an enemy with her bell needles, dealing 15 piercing physical damage. If the target is affected by Unnerving Bells, this skill deals 5 additional damage and stuns their strategic skills for 1 turn.",
            "energy": [
                "Random"
            ],
            "target": "single-enemy",
            "damage": 0,
            "cooldown": 0,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 15,
                    "scope": "target",
                    "condition": {
                        "scope": "target",
                        "statusId": "tsuchi_kin_unnerving_bells",
                        "conditionalAmount": 20
                    },
                    "metadata": {
                        "ignoreDamageReduction": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "tsuchi_kin_needle_and_bell_trap_stun",
                    "duration": 1,
                    "scope": "target",
                    "condition": {
                        "scope": "target",
                        "statusId": "tsuchi_kin_unnerving_bells"
                    },
                    "metadata": {
                        "harmful": true,
                        "cannotUseSkillClasses": [
                            "strategic"
                        ],
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character's strategic skills are stunned."
                    }
                }
            ]
        },
        {
            "id": "tsuchi-kin-unnerving-bells",
            "name": "Unnerving Bells",
            "skillimage": "https://i.imgur.com/G5mXyIU.png",
            "skilldescription": "Kin disorients an enemy with the sound of her bells, dealing 10 affliction damage each turn and increasing the cost of their skills by 1 genjutsu chakra. This effect lasts at least 2 turns, then ends when the target uses a skill. This skill cannot target an enemy already affected by it.",
            "energy": [
                "Genjutsu"
            ],
            "target": "single-enemy",
            "damage": 0,
            "cooldown": 1,
            "targetCondition": {
                "missingStatusId": "tsuchi_kin_unnerving_bells"
            },
            "classes": [
                "Affliction",
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "remove_status",
                    "statusId": "tsuchi_kin_unnerving_bells_break",
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "tsuchi_kin_unnerving_bells",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "afflictionDamage": true,
                        "turnEndDamage": 10,
                        "turnEndTrigger": "source_turn",
                        "genjutsuCostIncrease": 1,
                        "tooltipText": "This character takes 10 affliction damage each turn and their skills cost 1 additional genjutsu chakra. After 2 turns, this effect ends when they use a skill."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "tsuchi_kin_unnerving_bells_grace",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "hideTooltip": true,
                        "onExpireApplyStatusToSelf": {
                            "statusId": "tsuchi_kin_unnerving_bells_break",
                            "duration": 99,
                            "metadata": {
                                "harmful": true,
                                "hideTooltip": true,
                                "onOwnerUseSkillTrigger": true,
                                "removeStatusIdsOnOwnerUseSkill": [
                                    "tsuchi_kin_unnerving_bells"
                                ]
                            }
                        }
                    }
                }
            ]
        },
        {
            "id": "tsuchi-kin-sharp-analysis",
            "name": "Sharp Analysis",
            "skillimage": "https://i.imgur.com/JOJymkR.png",
            "skilldescription": "Kin becomes invulnerable for 1 turn.",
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
                    "statusId": "tsuchi_kin_sharp_analysis",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "Kin is invulnerable."
                    }
                }
            ]
        }
    ]
};
