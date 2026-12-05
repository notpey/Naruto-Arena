module.exports = {
    "id": "pakkun",
    "characterId": "pakkun",
    "name": "Pakkun",
    "facePicture": "https://i.imgur.com/yYtQ5zw.png",
    "characterdeescription": "Pakkun is one of Kakashi's ninken, a small but highly skilled ninja hound with an exceptional sense of smell. Though lacking in combat prowess, Pakkun specializes in tracking enemies, coordinating attacks, and protecting his allies.",
    "skills": [
        {
            "id": "pakkun-pakkun-bite",
            "name": "Pakkun Bite",
            "skillimage": "https://i.imgur.com/eTs8D80.png",
            "skilldescription": "Pakkun bites an enemy, dealing 10 physical damage. If another ally uses a damaging skill on that enemy during this turn, their strategic skills are stunned for 1 turn. During Guardian Dog, this skill costs 1 less random chakra. If this skill is countered, Pakkun and his linked ally each heal 10 health.",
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
            "skillimage": "https://i.imgur.com/YObPgwj.png",
            "skilldescription": "Pakkun remains alert, ignoring all enemy non-damage effects for 2 turns. During Guardian Dog, his linked ally ignores all enemy stun effects for 2 turns instead. In either case, Pakkun deals 5 additional damage and heals 5 additional health for 2 turns.",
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
            "skillimage": "https://i.imgur.com/Drq0XXS.png",
            "skilldescription": "Pakkun heals himself for 10 health and gains 1 random chakra. During Guardian Dog, this skill instead heals his linked ally for 20 health without granting chakra.",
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
            "skillimage": "https://i.imgur.com/l544lLB.png",
            "skilldescription": "Pakkun links himself to an ally for 4 turns, becoming invulnerable and enhancing his other skills with additional effects involving that ally. This effect ends early if the linked ally dies.",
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
            "skillimage": "https://i.imgur.com/YObPgwj.png",
            "skilldescription": "Pakkun keeps watch over his linked ally, who ignores all enemy stun effects for 2 turns. During this time, Pakkun deals 5 additional damage and heals 5 additional health.",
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
            "skillimage": "https://i.imgur.com/Drq0XXS.png",
            "skilldescription": "Pakkun tends to his linked ally, healing them for 20 health.",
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
        "icon": "https://i.imgur.com/fKOKfwm.png",
        "description": "Pakkun tracks any enemy who uses a skill on him or his linked ally, marking them for 1 turn. Any partial stun applied to a marked enemy becomes a full stun instead.",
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
    },
    "maxHealth": 80,
    "arc": "konoha-crush",
    "requiredMissionId": "konohas-finest-tracker"
};
