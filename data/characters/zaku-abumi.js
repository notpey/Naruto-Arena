module.exports = {
    "id": "zaku-abumi",
    "characterId": "zaku-abumi",
    "name": "Abumi Zaku",
    "facePicture": "https://i.imgur.com/1hP3uis.png",
    "characterdeescription": "Abumi Zaku is one of the three sound genin sent to the chuunin exams. He was surgically altered with hollow tubes in his arms, allowing him to create waves of compressed air.",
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
            "id": "zaku-abumi-air-cutter",
            "name": "Air Cutter",
            "skillimage": "https://i.imgur.com/mUBqjVI.png",
            "skilldescription": "Zaku blasts an enemy with compressed air, dealing 20 physical damage. Extreme Air Cutter can be used for 1 turn.",
            "energy": [
                "Bloodline"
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
                    "statusId": "zaku_abumi_air_cutter_follow_up",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "Extreme Air Cutter may be used."
                    }
                }
            ]
        },
        {
            "id": "zaku-abumi-sound-wall",
            "name": "Sound Wall",
            "skillimage": "https://i.imgur.com/fjsUpgG.png",
            "skilldescription": "Zaku uses compressed air to protect his team, countering the first physical skill used on his team for 1 turn. If a skill is countered, Zaku gains 1 bloodline chakra. This skill is invisible and ends if Zaku dies.",
            "energy": [
                "Bloodline"
            ],
            "target": "all-allies",
            "damage": 0,
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "zaku_abumi_sound_wall",
                    "duration": 1,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "invisible": true,
                        "hideTooltipFromEnemy": true,
                        "turnDurationAnchor": "source_turn",
                        "removeOnSourceDeath": true,
                        "triggerOnEnemyHarmfulSkillClassesAny": [
                            "Physical"
                        ],
                        "counterCancelsSkill": true,
                        "statusGroupId": "zaku_abumi_sound_wall",
                        "removeStatusGroupIdOnTrigger": "zaku_abumi_sound_wall",
                        "counterEffectsToSourceOwner": [
                            {
                                "type": "gain_chakra",
                                "chakraType": "bloodline",
                                "amount": 1
                            }
                        ],
                        "tooltipText": "The first physical skill used on Zaku's team will be countered and Zaku will gain 1 Bloodline chakra."
                    }
                }
            ]
        },
        {
            "id": "zaku-abumi-extreme-air-cutter",
            "name": "Extreme Air Cutter",
            "skillimage": "https://i.imgur.com/Be54D9f.png",
            "skilldescription": "Zaku unleashes a powerful blast of compressed air, dealing 45 physical damage to all enemies. Requires Air Cutter.",
            "energy": [
                "Bloodline",
                "Random",
                "Random"
            ],
            "target": "all-enemy",
            "damage": 0,
            "cooldown": 0,
            "actorCondition": {
                "statusId": "zaku_abumi_air_cutter_follow_up"
            },
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 45,
                    "scope": "all-enemy"
                }
            ]
        },
        {
            "id": "zaku-abumi-sound-deflection",
            "name": "Sound Deflection",
            "skillimage": "https://i.imgur.com/cTyqfr0.png",
            "skilldescription": "Zaku becomes invulnerable for 1 turn.",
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
                    "statusId": "zaku_abumi_sound_deflection",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "Zaku is invulnerable."
                    }
                }
            ]
        }
    ]
};
