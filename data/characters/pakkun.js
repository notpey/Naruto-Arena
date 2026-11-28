module.exports = {
    "id": "pakkun",
    "characterId": "pakkun",
    "name": "Pakkun",
    "facePicture": "https://www.animehistory.org/uploads/screencaps/naruto-episode-072-a-mistake-from-the-past-a-face-revealed_/cap_02-06_0794.jpg",
    "characterdeescription": "Pakkun is one of Kakashi's ninken, a small but highly skilled ninja hound with an exceptional sense of smell. Though lacking in combat prowess, Pakkun specializes in tracking enemies, coordinating attacks, and protecting his allies.",
    "skills": [
        {
            "id": "pakkun-pakkun-bite",
            "name": "Pakkun Bite",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-069-village-in-distress-a-new-a-ranked-mission_/cap_05-09_6ed2.jpg",
            "skilldescription": "Pakkun deals 10 physical damage to one enemy. If another ally uses a damaging skill on that enemy this turn, their strategic skills will be stunned for 1 turn. During 'Guardian Dog', this skill costs 1 less random chakra. If this skill is countered, Pakkun and his linked ally will each heal 10 health.",
            "energy": [
                "Random"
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
                    "amount": 10,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "pakkun_bite_scent",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "hideTooltipFromUnitOwner": true,
                        "sourceSkillName": "Pakkun Bite",
                        "tooltipText": "Pakkun's scent: the next ally to damage this enemy this turn stuns their Strategic skills for 1 turn.",
                        "rules": [
                            {
                                "when": {
                                    "event": "enemySkillOnOwner",
                                    "damagingOnly": true
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "pakkun_bite_stun",
                                        "duration": 1,
                                        "on": "owner",
                                        "metadata": {
                                            "harmful": true,
                                            "cannotUseSkillClasses": [
                                                "Strategic"
                                            ],
                                            "sourceSkillName": "Pakkun Bite",
                                            "tooltipText": "This character cannot use Strategic skills."
                                        }
                                    },
                                    {
                                        "type": "remove_status",
                                        "statusId": "pakkun_bite_scent",
                                        "on": "owner"
                                    }
                                ]
                            }
                        ]
                    }
                }
            ]
        },
        {
            "id": "pakkun-aggressive-genjutsu-dispel",
            "name": "Aggressive Genjutsu Dispel",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-069-village-in-distress-a-new-a-ranked-mission_/cap_04-54_f5f9.jpg",
            "skilldescription": "For 2 turns, Pakkun will ignore all enemy non-damage effects. During 'Guardian Dog', his linked ally will ignore all enemy stun effects for 2 turns instead. In either case, Pakkun will deal 5 additional damage and heal 5 additional health for 2 turns.",
            "energy": [
                "Bloodline"
            ],
            "target": "self",
            "cooldown": 1,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "pakkun_dispel",
                    "duration": 2,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "damageBonusFlat": 5,
                        "skillHealingBonuses": {
                            "pakkun-supersoft-paw": 5,
                            "pakkun-supersoft-paw-guardian": 5
                        },
                        "sourceSkillName": "Aggressive Genjutsu Dispel",
                        "ignoreHarmfulNonDamageEffects": true,
                        "tooltipText": "Pakkun ignores enemies' non-damage effects, deals 5 more damage and heals 5 more."
                    }
                }
            ]
        },
        {
            "id": "pakkun-supersoft-paw",
            "name": "Supersoft Paw",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-069-village-in-distress-a-new-a-ranked-mission_/cap_06-22_5f79.jpg",
            "skilldescription": "Pakkun heals himself for 10 health and gains 1 random chakra. During 'Guardian Dog', Pakkun will heal his linked ally for 20 health instead of healing himself.",
            "energy": [
                "Random"
            ],
            "target": "self",
            "cooldown": 0,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "heal",
                    "amount": 10,
                    "scope": "target"
                },
                {
                    "type": "gain_chakra",
                    "amount": 1,
                    "chakraType": "random"
                }
            ]
        },
        {
            "id": "pakkun-guardian-dog",
            "name": "Guardian Dog",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-069-village-in-distress-a-new-a-ranked-mission_/cap_06-36_1b4c.jpg",
            "skilldescription": "Pakkun links himself to one ally for 4 turns. During this time, Pakkun will be invulnerable and his other skills will gain additional effects involving his linked ally. This skill will end prematurely if the linked ally dies.",
            "energy": [
                "Random"
            ],
            "target": "single-ally",
            "cooldown": 4,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "pakkun_linked",
                    "duration": 4,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "removeOnSourceDeath": true,
                        "sourceSkillName": "Guardian Dog",
                        "tooltipText": "Linked to Pakkun. Enemies who use a skill on this character are tracked. If Pakkun Bite is countered, this character heals 10 health.",
                        "rules": [
                            {
                                "when": {
                                    "event": "unitDies",
                                    "who": "owner"
                                },
                                "do": [
                                    {
                                        "type": "remove_status",
                                        "statusId": "pakkun_guardian_dog",
                                        "on": "caster"
                                    }
                                ]
                            },
                            {
                                "when": {
                                    "event": "enemySkillOnOwner"
                                },
                                "do": [
                                    {
                                        "type": "apply_status",
                                        "statusId": "pakkun_tracked",
                                        "duration": 1,
                                        "on": "attacker",
                                        "metadata": {
                                            "harmful": true,
                                            "partialStunsBecomeFull": true,
                                            "turnDurationAnchor": "source_turn",
                                            "sourceSkillName": "Tracking Dog",
                                            "statusIcon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-070-a-shirker_s-call-to-action-a-layabout-no-more_/cap_06-03_85dc.jpg",
                                            "tooltipText": "Tracked by Pakkun: partial stuns on this character become full stuns."
                                        }
                                    }
                                ]
                            },
                            {
                                "when": {
                                    "event": "skillCountered",
                                    "whose": "caster",
                                    "skillIds": [
                                        "pakkun-pakkun-bite"
                                    ]
                                },
                                "do": [
                                    {
                                        "type": "heal",
                                        "amount": 10,
                                        "on": "owner"
                                    }
                                ]
                            }
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "pakkun_guardian_dog",
                    "duration": 4,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "sourceSkillName": "Guardian Dog",
                        "skillCostOverridesBySkillId": {
                            "pakkun-pakkun-bite": {
                                "energy": []
                            }
                        },
                        "skillReplacements": {
                            "pakkun-aggressive-genjutsu-dispel": "pakkun-aggressive-genjutsu-dispel-guardian",
                            "pakkun-supersoft-paw": "pakkun-supersoft-paw-guardian"
                        },
                        "tooltipText": "Pakkun is invulnerable and guards his linked ally. Pakkun Bite costs 1 less random chakra."
                    }
                }
            ]
        },
        {
            "id": "pakkun-aggressive-genjutsu-dispel-guardian",
            "name": "Aggressive Genjutsu Dispel",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-069-village-in-distress-a-new-a-ranked-mission_/cap_04-54_f5f9.jpg",
            "skilldescription": "Guardian Dog: Pakkun's linked ally will ignore all enemy stun effects for 2 turns, and Pakkun will deal 5 additional damage and heal 5 additional health for 2 turns.",
            "energy": [
                "Bloodline"
            ],
            "target": "single-ally",
            "cooldown": 1,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "pakkun_dispel_guard",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "cannotBeStunned": true,
                        "sourceSkillName": "Aggressive Genjutsu Dispel",
                        "tooltipText": "This character ignores enemy stuns."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "pakkun_dispel",
                    "duration": 2,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "damageBonusFlat": 5,
                        "skillHealingBonuses": {
                            "pakkun-supersoft-paw": 5,
                            "pakkun-supersoft-paw-guardian": 5
                        },
                        "sourceSkillName": "Aggressive Genjutsu Dispel",
                        "tooltipText": "Pakkun deals 5 more damage and heals 5 more."
                    }
                }
            ],
            "targetCondition": {
                "statusId": "pakkun_linked",
                "statusFromActor": true
            },
            "hiddenFromSelectionViewer": true,
            "baseSkillId": "pakkun-aggressive-genjutsu-dispel",
            "useBaseSkillCooldown": true
        },
        {
            "id": "pakkun-supersoft-paw-guardian",
            "name": "Supersoft Paw",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-069-village-in-distress-a-new-a-ranked-mission_/cap_06-22_5f79.jpg",
            "skilldescription": "Guardian Dog: Pakkun heals his linked ally for 20 health and gains 1 random chakra.",
            "energy": [
                "Random"
            ],
            "target": "single-ally",
            "cooldown": 0,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "heal",
                    "amount": 20,
                    "scope": "target"
                },
                {
                    "type": "gain_chakra",
                    "amount": 1,
                    "chakraType": "random"
                }
            ],
            "targetCondition": {
                "statusId": "pakkun_linked",
                "statusFromActor": true
            },
            "hiddenFromSelectionViewer": true,
            "baseSkillId": "pakkun-supersoft-paw",
            "useBaseSkillCooldown": true
        }
    ],
    "passive": {
        "name": "Tracking Dog",
        "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-070-a-shirker_s-call-to-action-a-layabout-no-more_/cap_06-03_85dc.jpg",
        "description": "Whenever an enemy uses a skill on Pakkun or his linked ally, that enemy will be marked for 1 turn. Any partial stun applied to a marked enemy will become a full stun instead.",
        "rules": [
            {
                "when": {
                    "event": "enemySkillOnOwner"
                },
                "do": [
                    {
                        "type": "apply_status",
                        "statusId": "pakkun_tracked",
                        "duration": 1,
                        "on": "attacker",
                        "metadata": {
                            "harmful": true,
                            "partialStunsBecomeFull": true,
                            "turnDurationAnchor": "source_turn",
                            "sourceSkillName": "Tracking Dog",
                            "statusIcon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-070-a-shirker_s-call-to-action-a-layabout-no-more_/cap_06-03_85dc.jpg",
                            "tooltipText": "Tracked by Pakkun: partial stuns on this character become full stuns."
                        }
                    }
                ]
            },
            {
                "when": {
                    "event": "skillCountered",
                    "whose": "owner",
                    "skillIds": [
                        "pakkun-pakkun-bite"
                    ]
                },
                "do": [
                    {
                        "type": "heal",
                        "amount": 10,
                        "on": "owner"
                    }
                ]
            }
        ]
    }
};
