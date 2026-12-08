module.exports = {
    "id": "shukaku-gaara",
    "characterId": "shukaku-gaara",
    "name": "Shukaku Gaara",
    "facePicture": "https://i.imgur.com/tNBIXfI.png",
    "characterdeescription": "Having lived inside him the whole time, Shukaku is one of the nine tailed beasts and is very eager to escape and cause chaos to the world. While Shukaku slowly takes over Gaara, his own power increases, allowing him to demolish his foes with powerful sand attacks.",
    "skills": [
        {
            "id": "shukaku-gaara-sand-claw",
            "name": "Sand Claw",
            "skillimage": "https://i.imgur.com/SBibatM.png",
            "skilldescription": "Gaara deals 15 piercing physical damage to an enemy or gives an ally 20 destructible defense for 1 turn. Gaara also gains 10 destructible defense this turn. For the rest of the game, when Gaara uses this skill again, enemies affected by it will take 10 piercing physical damage and allies affected by it will gain 10 destructible defense for 1 turn. These effects stacks and end if Gaara dies.",
            "energy": [
                "Bloodline"
            ],
            "target": "single-character",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "shukaku_gaara_sand_claw_defense_2",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 10 destructible defense.",
                        "destructibleDefensePoints": 10
                    }
                },
                {
                    "type": "damage",
                    "amount": 15,
                    "scope": "target",
                    "metadata": {
                        "ignoreDamageReduction": true,
                        "damageType": "physical"
                    },
                    "condition": {
                        "targetRelation": "enemy"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shukaku_gaara_sand_claw_defense",
                    "duration": 1,
                    "scope": "target",
                    "condition": {
                        "targetRelation": "ally"
                    },
                    "metadata": {
                        "helpful": true,
                        "destructibleDefensePoints": 20,
                        "tooltipText": "This character has 20 destructible defense."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shukaku_gaara_sand_claw_mark",
                    "duration": 99,
                    "scope": "target",
                    "condition": {
                        "targetRelation": "enemy"
                    },
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "removeOnSourceDeath": true,
                        "stackMetadataKey": "sandClaw",
                        "stackDelta": 1,
                        "stackMax": 99,
                        "tooltipTextTemplate": "Sand Claw stacks: {sandClaw}. Each time Gaara uses Sand Claw, this character takes 10 piercing physical damage per stack. Supreme Sand Claw deals 10 more damage per stack and uses them up."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shukaku_gaara_sand_claw_ally_mark",
                    "duration": 99,
                    "scope": "target",
                    "condition": {
                        "targetRelation": "ally"
                    },
                    "metadata": {
                        "helpful": true,
                        "removeOnSourceDeath": true,
                        "stackMetadataKey": "sandClaw",
                        "stackDelta": 1,
                        "stackMax": 99,
                        "tooltipTextTemplate": "Sand Claw stacks: {sandClaw}. Each time Gaara uses Sand Claw, this character gains 10 destructible defense per stack for 1 turn. Supreme Sand Claw gives 10 more destructible defense per stack and uses them up."
                    }
                }
            ]
        },
        {
            "id": "shukaku-gaara-constricting-sand-prison",
            "name": "Constricting Sand Prison",
            "skillimage": "https://i.imgur.com/RlM6KsX.png",
            "skilldescription": "Gaara increases an enemy's cost by 1 taijutsu chakra and reduces their physical damage by 20, permanently. This skill ends if the target uses a skill or if Gaara dies, and cannot be used while in effect.",
            "energy": [
                "Bloodline"
            ],
            "target": "single-enemy",
            "cooldown": 2,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "shukaku_gaara_constricting_sand_prison",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "taijutsuCostIncrease": 1,
                        "damageDebuffBySkillClass": {
                            "Physical": 20
                        },
                        "removeOnSourceDeath": true,
                        "uniqueEnemyMarkFromSource": true,
                        "endsAfterOwnerUsesSkill": true,
                        "tooltipText": "This character's skills cost 1 additional Taijutsu chakra and their Physical skills deal 20 less damage. Ends once they use a skill."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shukaku_gaara_constricting_sand_prison_lockskills",
                    "duration": 99,
                    "scope": "self",
                    "condition": {
                        "scope": "target",
                        "statusId": "shukaku_gaara_constricting_sand_prison"
                    },
                    "metadata": {
                        "helpful": true,
                        "cannotBeCleansed": true,
                        "endsWithPlacedStatusId": "shukaku_gaara_constricting_sand_prison",
                        "tooltipText": "Constricting Sand Prison is in effect on an enemy: Gaara cannot use it again until it ends."
                    }
                }
            ],
            "targetCondition": {
                "notAffectedByThisSkill": true
            },
            "actorCondition": {
                "missingStatusId": "shukaku_gaara_constricting_sand_prison_lockskills"
            }
        },
        {
            "id": "shukaku-gaara-sand-reconstruction",
            "name": "Sand Reconstruction",
            "skillimage": "https://i.imgur.com/yy4K7qp.png",
            "skilldescription": "Each turn for 3 turns, Gaara will gain 15 destructible defense that lasts 1 turn. By the end of each turn, Gaara will be healed for whatever amount is left of that defense.",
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
                    "statusId": "shukaku_gaara_sand_reconstruction_defense",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "destructibleDefensePoints": 15,
                        "healRemainingDefenseOnExpire": true,
                        "tooltipText": "This character has 15 destructible defense. When it ends, Gaara heals by the defense left."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shukaku_gaara_sand_reconstruction_later_2",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "The following turn: Gaara gains 15 points of destructible defense for 1 turn.",
                        "onExpireEffects": [
                            {
                                "type": "apply_status",
                                "statusId": "shukaku_gaara_sand_reconstruction_defense_2",
                                "duration": 1,
                                "metadata": {
                                    "helpful": true,
                                    "destructibleDefensePoints": 15,
                                    "healRemainingDefenseOnExpire": true,
                                    "tooltipText": "This character has 15 destructible defense. When it ends, Gaara heals by the defense left."
                                }
                            }
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shukaku_gaara_sand_reconstruction_later",
                    "duration": 2,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "In 2 turns: Gaara gains 15 points of destructible defense for 1 turn.",
                        "onExpireEffects": [
                            {
                                "type": "apply_status",
                                "statusId": "shukaku_gaara_sand_reconstruction_defense_3",
                                "duration": 1,
                                "metadata": {
                                    "helpful": true,
                                    "destructibleDefensePoints": 15,
                                    "healRemainingDefenseOnExpire": true,
                                    "tooltipText": "This character has 15 destructible defense. When it ends, Gaara heals by the defense left."
                                }
                            }
                        ]
                    }
                }
            ]
        },
        {
            "id": "shukaku-gaara-thick-sand-coat",
            "name": "Thick Sand Coat",
            "skillimage": "https://i.imgur.com/1zFEDxZ.png",
            "skilldescription": "Shukaku Gaara becomes invulnerable for 1 turn.",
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
                    "statusId": "shukaku_gaara_thick_sand_coat_invulnerable",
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
            "id": "shukaku-gaara-supreme-sand-claw",
            "name": "Supreme Sand Claw",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-078-naruto_s-ninja-handbook/cap_14-32_4457.jpg",
            "skilldescription": "Shukaku Gaara deals 25 physical damage to all enemies and gives all allies 25 destructible defense for 1 turn. Each stack of Sand Claw on them increases this skill's damage or destructible defense by 10, consuming the stacks. This skill ignores invulnerability.",
            "energy": [
                "Bloodline",
                "Random"
            ],
            "target": "all-characters",
            "cooldown": 2,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 25,
                    "scope": "all-enemy",
                    "metadata": {
                        "damageType": "physical",
                        "bonusPerStatusMetadata": {
                            "statusId": "shukaku_gaara_sand_claw_mark",
                            "metadataKey": "sandClaw",
                            "multiplier": 10,
                            "scope": "target"
                        }
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "shukaku_gaara_supreme_sand_claw_defense",
                    "duration": 1,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "destructibleDefensePoints": 25,
                        "scaleFromHolderStatusMetadata": {
                            "statusId": "shukaku_gaara_sand_claw_ally_mark",
                            "metadataKey": "sandClaw",
                            "multiplier": 10,
                            "targetKeys": [
                                "destructibleDefensePoints"
                            ]
                        },
                        "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense."
                    }
                },
                {
                    "type": "remove_status",
                    "statusId": "shukaku_gaara_sand_claw_mark",
                    "scope": "all-enemy",
                    "metadata": {
                        "deferUntilAfterDamage": true,
                        "stackMetadataKey": "sandClaw"
                    }
                },
                {
                    "type": "remove_status",
                    "statusId": "shukaku_gaara_sand_claw_ally_mark",
                    "scope": "all-allies",
                    "metadata": {
                        "deferUntilAfterDamage": true,
                        "stackMetadataKey": "sandClaw"
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "ignoreInvulnerability": true
        },
        {
            "id": "shukaku-gaara-drilling-air-bullet",
            "name": "Drilling Air Bullet",
            "skillimage": "https://i.imgur.com/JtXeYJ0.png",
            "skilldescription": "Shukaku Gaara deals 60 chakra damage to an enemy. This skill ignores invulnerability.",
            "energy": [
                "Bloodline",
                "Bloodline"
            ],
            "target": "single-enemy",
            "cooldown": 1,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 60,
                    "scope": "target",
                    "metadata": {
                        "damageType": "chakra"
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "ignoreInvulnerability": true
        },
        {
            "id": "shukaku-gaara-shukaku-awakening",
            "name": "Shukaku Awakening",
            "skillimage": "https://i.imgur.com/8hmwsZ3.png",
            "skilldescription": "Shukaku gains 1 bloodline chakra. Supreme Sand Claw and Drilling Air Bullet will ignore enemy counter and reflect skills for 1 turn.",
            "energy": [
                "Random"
            ],
            "target": "self",
            "cooldown": 1,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "gain_chakra",
                    "amount": 1,
                    "chakraType": "bloodline"
                },
                {
                    "type": "apply_status",
                    "statusId": "shukaku_gaara_shukaku_awakening",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "uncounterableSkillIds": [
                            "shukaku-gaara-supreme-sand-claw",
                            "shukaku-gaara-drilling-air-bullet"
                        ],
                        "unreflectableSkillIds": [
                            "shukaku-gaara-supreme-sand-claw",
                            "shukaku-gaara-drilling-air-bullet"
                        ],
                        "tooltipText": "Supreme Sand Claw and Drilling Air Bullet can't be countered or reflected."
                    }
                }
            ],
            "hiddenFromSelectionViewer": true
        }
    ],
    "passive": {
        "name": "Shukaku Take-Over",
        "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-078-naruto_s-ninja-handbook/cap_15-58_9869.jpg",
        "description": "Quest: End 20 turns. When Gaara uses a skill or when he takes damage, this quest also advances +1.\nReward: Shukaku will take over, replacing Gaara's abilities. When this happens, Gaara will gain destructible defense equal to his current health. This destructible defense cannot be instantly destroyed by enemy effects.",
        "awakening": {
            "statusId": "shukaku_gaara_shukaku_take_over_awakened",
            "progressTooltipTextTemplate": "Quest: reach 20 progress (progress comes each time Gaara's team ends a turn, each time Gaara uses a skill or each time Gaara takes damage). Progress: {awakeningProgress}/20.\n\nReward: Gaara Sand Claw becomes Supreme Sand Claw, Constricting Sand Prison becomes Drilling Air Bullet and Sand Reconstruction becomes Shukaku Awakening.",
            "completedTooltipText": "Shukaku Take-Over is complete. Gaara Sand Claw becomes Supreme Sand Claw, Constricting Sand Prison becomes Drilling Air Bullet and Sand Reconstruction becomes Shukaku Awakening.",
            "metadata": {
                "helpful": true,
                "permanent": true,
                "cannotBeCleansed": true,
                "skillReplacements": {
                    "shukaku-gaara-sand-claw": "shukaku-gaara-supreme-sand-claw",
                    "shukaku-gaara-constricting-sand-prison": "shukaku-gaara-drilling-air-bullet",
                    "shukaku-gaara-sand-reconstruction": "shukaku-gaara-shukaku-awakening"
                }
            },
            "progressGoal": 20,
            "progressEvents": [
                {
                    "when": {
                        "event": "turnEnds"
                    },
                    "amount": 1
                },
                {
                    "when": {
                        "event": "ownerUsesSkill"
                    },
                    "amount": 1
                },
                {
                    "when": {
                        "event": "damaged"
                    },
                    "amount": 1
                }
            ]
        },
        "rules": [
            {
                "when": {
                    "event": "ownerUsesSkill",
                    "skillIds": [
                        "shukaku-gaara-sand-claw"
                    ]
                },
                "do": [
                    {
                        "type": "damage",
                        "amount": 0,
                        "on": "enemies",
                        "metadata": {
                            "ignoreDamageReduction": true,
                            "damageType": "physical",
                            "bonusPerStatusMetadata": {
                                "statusId": "shukaku_gaara_sand_claw_mark",
                                "metadataKey": "sandClaw",
                                "multiplier": 10,
                                "scope": "target"
                            }
                        }
                    }
                ]
            },
            {
                "when": {
                    "event": "ownerUsesSkill",
                    "skillIds": [
                        "shukaku-gaara-sand-claw"
                    ]
                },
                "do": [
                    {
                        "type": "apply_status",
                        "statusId": "shukaku_gaara_sand_claw_stack_defense",
                        "duration": 1,
                        "fresh": true,
                        "on": "allies",
                        "metadata": {
                            "helpful": true,
                            "destructibleDefensePoints": 0,
                            "removeOnSourceDeath": true,
                            "scaleFromHolderStatusMetadata": {
                                "statusId": "shukaku_gaara_sand_claw_ally_mark",
                                "metadataKey": "sandClaw",
                                "multiplier": 10,
                                "targetKeys": [
                                    "destructibleDefensePoints"
                                ]
                            },
                            "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense."
                        }
                    }
                ]
            },
            {
                "when": {
                    "event": "questCompleted"
                },
                "do": [
                    {
                        "type": "apply_status",
                        "statusId": "shukaku_gaara_shukaku_take_over_defense",
                        "duration": 99,
                        "on": "owner",
                        "metadata": {
                            "helpful": true,
                            "permanent": true,
                            "cannotBeCleansed": true,
                            "destructibleDefenseFromHolderHealth": true,
                            "defenseCannotBeDestroyedByEnemies": true,
                            "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense. Enemy effects can't destroy it."
                        }
                    }
                ]
            }
        ]
    }
};
