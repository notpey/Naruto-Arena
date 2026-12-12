module.exports = {
    "id": "dosu-kinuta",
    "characterId": "dosu-kinuta",
    "name": "Kinuta Dosu",
    "facePicture": "https://i.imgur.com/d5yZAyK.png",
    "characterdeescription": "Perhaps the strongest of the three sound genin, Kinuta Dosu uses his implanted Melody Arm to amplify sound waves and increase the power of his taijutsu.",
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
            "id": "dosu-kinuta-vibrating-sound-drill",
            "name": "Vibrating Sound Drill",
            "skillimage": "https://i.imgur.com/RHsi6uX.png",
            "skilldescription": "Dosu strikes an enemy with vibrations from his sound amplifier, dealing 20 physical damage and permanently marking them for Sound Manipulation. For 1 turn, their skills cost 1 additional random chakra. When enhanced by Melody Arm Tuning, the cost increase lasts 1 additional turn.",
            "energy": [
                "Taijutsu"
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
                    "amount": 20,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "dosu_kinuta_vibrating_sound_drill",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "permanent": true,
                        "tooltipText": "Sound Manipulation may be used on this character.",
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "dosu_kinuta_sound_cost_increase",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "randomCostIncrease": 1,
                        "tooltipText": "This character's skills cost 1 additional random chakra."
                    }
                }
            ]
        },
        {
            "id": "dosu-kinuta-sound-manipulation",
            "name": "Sound Manipulation",
            "skillimage": "https://i.imgur.com/hz3JOSD.png",
            "skilldescription": "Dosu manipulates sound vibrations, dealing 10 affliction damage to all enemies marked by Vibrating Sound Drill and increasing the cost of their skills by 1 random chakra for 1 turn. When enhanced by Melody Arm Tuning, both effects last 1 additional turn. This skill ignores invulnerability in either state.",
            "energy": [
                "Genjutsu"
            ],
            "target": "all-enemy",
            "damage": 0,
            "cooldown": 2,
            "targetCondition": {
                "statusId": "dosu_kinuta_vibrating_sound_drill"
            },
            "ignoreInvulnerability": true,
            "classes": [
                "Affliction",
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "all-enemy"
                },
                {
                    "type": "apply_status",
                    "statusId": "dosu_kinuta_sound_cost_increase",
                    "duration": 1,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "randomCostIncrease": 1,
                        "tooltipText": "This character's skills cost 1 additional random chakra."
                    }
                }
            ]
        },
        {
            "id": "dosu-kinuta-melody-arm-tuning",
            "name": "Melody Arm Tuning",
            "skillimage": "https://i.imgur.com/mcaE8De.png",
            "skilldescription": "Dosu adjusts his sound amplifier, enhancing the next use of Vibrating Sound Drill or Sound Manipulation. Vibrating Sound Drill increases skill costs for 1 additional turn. Sound Manipulation deals affliction damage and increases skill costs for 1 additional turn. This effect ends when Dosu uses either skill and cannot be reapplied while active.",
            "energy": [],
            "target": "self",
            "damage": 0,
            "cooldown": 0,
            "actorCondition": {
                "missingStatusId": "dosu_kinuta_melody_arm_tuning"
            },
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "dosu_kinuta_melody_arm_tuning",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "onOwnerUseSkillTrigger": true,
                        "onOwnerUseSkillIdsAny": [
                            "dosu-kinuta-vibrating-sound-drill-enhanced",
                            "dosu-kinuta-sound-manipulation-enhanced"
                        ],
                        "skillReplacements": {
                            "dosu-kinuta-vibrating-sound-drill": "dosu-kinuta-vibrating-sound-drill-enhanced",
                            "dosu-kinuta-sound-manipulation": "dosu-kinuta-sound-manipulation-enhanced"
                        },
                        "tooltipText": "The next Vibrating Sound Drill or Sound Manipulation will be enhanced."
                    }
                }
            ]
        },
        {
            "id": "dosu-kinuta-dosu-dodge",
            "name": "Dosu Dodge",
            "skillimage": "https://i.imgur.com/xCBubIe.png",
            "skilldescription": "Dosu becomes invulnerable for 1 turn.",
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
                    "statusId": "dosu_kinuta_dosu_dodge",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "Dosu is invulnerable."
                    }
                }
            ]
        },
        {
            "id": "dosu-kinuta-vibrating-sound-drill-enhanced",
            "name": "Vibrating Sound Drill",
            "hiddenFromSelectionViewer": true,
            "useBaseSkillCooldown": true,
            "skillimage": "https://i.imgur.com/RHsi6uX.png",
            "skilldescription": "Dosu strikes an enemy with vibrations from his tuned sound amplifier, dealing 20 physical damage and permanently marking them for Sound Manipulation. For 2 turns, their skills cost 1 additional random chakra.",
            "energy": [
                "Taijutsu"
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
                    "amount": 20,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "dosu_kinuta_vibrating_sound_drill",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "permanent": true,
                        "tooltipText": "Sound Manipulation may be used on this character."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "dosu_kinuta_sound_cost_increase",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "randomCostIncrease": 1,
                        "tooltipText": "This character's skills cost 1 additional random chakra."
                    }
                }
            ]
        },
        {
            "id": "dosu-kinuta-sound-manipulation-enhanced",
            "name": "Sound Manipulation",
            "hiddenFromSelectionViewer": true,
            "useBaseSkillCooldown": true,
            "skillimage": "https://i.imgur.com/hz3JOSD.png",
            "skilldescription": "Dosu manipulates sound vibrations, dealing 10 affliction damage to all enemies marked by Vibrating Sound Drill each turn for 2 turns. During this time, their skills cost 1 additional random chakra. This skill ignores invulnerability.",
            "energy": [
                "Genjutsu"
            ],
            "target": "all-enemy",
            "damage": 0,
            "cooldown": 2,
            "targetCondition": {
                "statusId": "dosu_kinuta_vibrating_sound_drill"
            },
            "ignoreInvulnerability": true,
            "classes": [
                "Affliction",
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "all-enemy"
                },
                {
                    "type": "apply_status",
                    "statusId": "dosu_kinuta_sound_cost_increase",
                    "duration": 2,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "randomCostIncrease": 1,
                        "tooltipText": "This character's skills cost 1 additional random chakra."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "dosu_kinuta_sound_manipulation_affliction",
                    "duration": 1,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "afflictionDamage": true,
                        "turnEndDamage": 10,
                        "turnEndTrigger": "source_turn",
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character takes 10 affliction damage on Dosu's following turn."
                    }
                }
            ]
        }
    ]
};
