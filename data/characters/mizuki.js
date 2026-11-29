module.exports = {
    "id": "mizuki",
    "characterId": "mizuki",
    "name": "Mizuki",
    "facePicture": "https://i.imgur.com/4MCaK7l.png",
    "requiredMissionId": "a-dishonored-shinobi",
    "characterdeescription": "An instructor at the Hidden Leaf's Ninja Academy, Mizuki conceals his hunger for power beneath a sympathetic demeanor. Hoping to steal the forbidden Scroll of Seals, he manipulates Naruto's desire to become a ninja, only to have his betrayal exposed by Iruka.",
    "passive": {
        "name": "Windmill",
        "icon": "https://i.imgur.com/jETOs8w.png",
        "description": "Mizuki can use Execution Shuriken twice. Whenever this skill kills an enemy, Mizuki becomes invulnerable for 1 turn and gains 1 additional use of the skill.",
        "onOwnerKillSourceSkillIdsAny": [
            "mizuki-execution-shuriken"
        ],
        "onOwnerKillTargetRelation": "enemy",
        "onOwnerKillGrantSkillUse": {
            "skillId": "mizuki-execution-shuriken",
            "amount": 1
        },
        "onOwnerKillApplyStatusToSelf": {
            "statusId": "mizuki_windmill_invulnerable",
            "duration": 1,
            "fresh": true,
            "metadata": {
                "helpful": true,
                "invulnerable": true,
                "tooltipText": "Mizuki is invulnerable for 1 turn after an Execution Shuriken kill."
            }
        }
    },
    "skills": [
        {
            "id": "mizuki-kunai-ambush",
            "name": "Kunai Ambush",
            "skillimage": "https://i.imgur.com/oTFkPZG.png",
            "skilldescription": "Mizuki ambushes an enemy with his kunai, dealing 20 physical damage. For 1 turn, their next helpful skill is countered.",
            "energy": [
                "Random"
            ],
            "target": "single-enemy",
            "damage": 0,
            "cooldown": 1,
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
                    "statusId": "mizuki_kunai_ambush_trap",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "triggerOnOwnerHelpfulSkill": true,
                        "counterCancelsSkill": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The next helpful skill this character uses is countered.",
                        "visibleCounter": true
                    }
                }
            ]
        },
        {
            "id": "mizuki-execution-shuriken",
            "name": "Execution Shuriken",
            "skillimage": "https://i.imgur.com/O3Y4Q29.png",
            "skilldescription": "Mizuki hurls a shuriken at an enemy, dealing 30 physical damage. If the target falls to 10 health or less, they are executed. This skill has 2 uses and gains 1 use each time it kills an enemy.",
            "energy": [
                "Taijutsu",
                "Random"
            ],
            "target": "single-enemy",
            "damage": 0,
            "cooldown": 1,
            "maxUses": 2,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 30,
                    "scope": "target",
                    "metadata": {
                        "executeBelowHpThreshold": 10
                    }
                }
            ]
        },
        {
            "id": "mizuki-meld-in-the-shadows",
            "name": "Meld in the Shadows",
            "skillimage": "https://i.imgur.com/JDdDwn0.png",
            "skilldescription": "Mizuki conceals himself in the shadows, invisibly countering the first physical skill used against him for 1 turn. If a skill is countered, the enemy who used it is affected by Kunai Ambush.",
            "energy": [
                "Genjutsu"
            ],
            "target": "self",
            "damage": 0,
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "mizuki_meld_in_the_shadows",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invisible": true,
                        "hideTooltipFromEnemy": true,
                        "triggerOnEnemyHarmfulSkillClassesAny": [
                            "physical"
                        ],
                        "counterCancelsSkill": true,
                        "counterEffectsToAttacker": [
                            {
                                "type": "damage",
                                "amount": 20
                            },
                            {
                                "type": "apply_status",
                                "statusId": "mizuki_kunai_ambush_trap",
                                "duration": 2,
                                "metadata": {
                                    "harmful": true,
                                    "triggerOnOwnerHelpfulSkill": true,
                                    "counterCancelsSkill": true,
                                    "turnDurationAnchor": "source_turn",
                                    "tooltipText": "The next helpful skill this character uses is countered."
                                }
                            }
                        ],
                        "tooltipText": "For 1 turn, Mizuki counters the first Physical skill used against him, then hits the attacker with Kunai Ambush for 20 damage."
                    }
                }
            ]
        },
        {
            "id": "mizuki-effortless-side-step",
            "name": "Effortless Side-step",
            "skillimage": "https://i.imgur.com/jP0RmHY.png",
            "skilldescription": "Mizuki becomes invulnerable for 1 turn.",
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
                    "statusId": "mizuki_effortless_side_step",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "Mizuki is invulnerable."
                    }
                }
            ]
        }
    ]
};
