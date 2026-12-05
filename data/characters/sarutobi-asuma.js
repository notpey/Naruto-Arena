module.exports = {
    "id": "sarutobi-asuma",
    "characterId": "sarutobi-asuma",
    "name": "Sarutobi Asuma",
    "facePicture": "https://i.imgur.com/N4ZFINr.png",
    "characterdeescription": "Sarutobi Asuma is the leader of Team 10. He uses trench knives extended by his chakra to fight and protect his teammates.",
    "skills": [
        {
            "id": "sarutobi-asuma-flying-swallow",
            "name": "Flying Swallow",
            "skillimage": "https://i.imgur.com/Dnwx46P.png",
            "skilldescription": "Asuma deals 10 physical damage to an enemy each turn, permanently, increasing by 5 each turn. This skill cannot be used while active, and all of its damage buffs are lost when it ends. Asuma has 10 damage reduction while this skill is active.",
            "energy": [
                "Taijutsu"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Control"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "sarutobi_asuma_flying_swallow_damageovertime",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 10 physical damage each turn.",
                        "ongoingClass": "control",
                        "uniqueEnemyMarkFromSource": true,
                        "removeOnSourceDeath": true,
                        "turnEndDamage": 10,
                        "turnEndSkillClasses": [
                            "Physical"
                        ],
                        "triggerOnApply": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sarutobi_asuma_flying_swallow_reduction",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "damageReductionFlat": 10,
                        "tooltipText": "This character has 10 damage reduction.",
                        "ongoingClass": "control",
                        "rules": [
                            {
                                "when": {
                                    "event": "turnEnds"
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "sarutobi_asuma_flying_swallow_skillboost",
                                        "duration": 99,
                                        "metadata": {
                                            "helpful": true,
                                            "tooltipText": "Flying Swallow deals 5 additional damage.",
                                            "skillDamageBonuses": {
                                                "sarutobi-asuma-flying-swallow": 5
                                            }
                                        },
                                        "on": "owner"
                                    }
                                ]
                            }
                        ],
                        "mergeNumericAddKeys": [
                            "damageReductionFlat"
                        ],
                        "tooltipTextTemplate": "This character has {damageReductionFlat} damage reduction."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sarutobi_asuma_flying_swallow_lockskills",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "cannotBeCleansed": true,
                        "tooltipText": "This character cannot use Flying Swallow.",
                        "ongoingClass": "control",
                        "cannotUseSkillIndices": [
                            0
                        ]
                    }
                }
            ],
            "targetCondition": {
                "notAffectedByThisSkill": true
            }
        },
        {
            "id": "sarutobi-asuma-counter-tactic",
            "name": "Counter-Tactic",
            "skillimage": "https://i.imgur.com/gjMSfaG.png",
            "skilldescription": "Asuma counters the first healing or invulnerability skill used on an enemy for 2 turns, invisible to them. The countered enemy takes 10 physical damage. This skill ends if Asuma dies.",
            "energy": [
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 3,
            "classes": [
                "Strategic",
                "Physical*",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "sarutobi_asuma_counter_tactic_counter",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "hideTooltipFromEnemy": true,
                        "triggerOnEnemyHarmfulSkill": true,
                        "counterCancelsSkill": true,
                        "triggerOnEnemyHarmfulSkillClassesAny": [
                            "Strategic"
                        ],
                        "counterDamage": 10,
                        "tooltipText": "The first enemy to use a harmful Strategic skill on this character is countered: their skill is cancelled, and they take 10 damage.",
                        "hideTooltipFromUnitOwner": true,
                        "invisible": true,
                        "removeOnSourceDeath": true
                    }
                }
            ]
        },
        {
            "id": "sarutobi-asuma-wind-chakra-blades",
            "name": "Wind Chakra Blades",
            "skillimage": "https://i.imgur.com/vndck21.png",
            "skilldescription": "For 3 turns, Asuma will ignore stun effects and his damage will be piercing.",
            "energy": [
                "Ninjutsu"
            ],
            "target": "self",
            "cooldown": 3,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "sarutobi_asuma_wind_chakra_blades_skillspierce",
                    "duration": 3,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "Flying Swallow and Counter-Tactic ignore damage reduction.",
                        "ignoreDamageReductionForSkillIds": [
                            "sarutobi-asuma-flying-swallow",
                            "sarutobi-asuma-counter-tactic"
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sarutobi_asuma_wind_chakra_blades_stunscostmore",
                    "duration": 3,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "stunsBecomeRandomCost": 1,
                        "tooltipText": "Stuns don't stop this character: while stunned, the skills they lock cost 1 more random chakra."
                    }
                }
            ]
        },
        {
            "id": "sarutobi-asuma-asuma-expertise",
            "name": "Asuma Expertise",
            "skillimage": "https://i.imgur.com/iHE7E8U.png",
            "skilldescription": "Asuma becomes invulnerable for 1 turn.",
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
                    "statusId": "sarutobi_asuma_asuma_expertise_invulnerable",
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
        "name": "Pressence",
        "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-070-a-shirker_s-call-to-action-a-layabout-no-more_/cap_19-33_1344.jpg",
        "description": "Asuma has +10 max hp for each Konoha ninja in your team."
    },
    "requiredMissionId": "team-10-vs-the-sound"
};
