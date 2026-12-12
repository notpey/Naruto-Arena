module.exports = {
    "id": "sandaime-hokage",
    "characterId": "sandaime-hokage",
    "name": "Sandaime Hokage",
    "facePicture": "https://i.imgur.com/OVXPrec.png",
    "characterdeescription": "Sandaime Hokage, known as the God of Shinobi, was the strongest Kage to ever live. He is able to concentrate on one opponent while his summon, Enma, confronts others. When all else fails he can summon the death god.",
    "skills": [
        {
            "id": "sandaime-hokage-fire-dragon-flame-missile",
            "name": "Fire Dragon Flame Missile",
            "skillimage": "https://i.imgur.com/ljmijF8.png",
            "skilldescription": "Sandaime deals 30 chakra damage to an enemy. That enemy will take 15 affliction damage next turn. This skill cannot be used on an enemy already affected by it.",
            "energy": [
                "Ninjutsu",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Chakra",
                "Affliction",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 30,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_fire_dragon_flame_missile_later",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "The following turn, this character takes 15 affliction damage.",
                        "onExpireEffects": [
                            {
                                "type": "damage",
                                "amount": 15,
                                "metadata": {
                                    "afflictionDamage": true,
                                    "sourceDamageBonuses": true
                                }
                            }
                        ]
                    }
                }
            ],
            "targetCondition": {
                "notAffectedByThisSkill": true
            }
        },
        {
            "id": "sandaime-hokage-dead-demon-consuming-seal",
            "name": "Dead Demon Consuming Seal",
            "skillimage": "https://i.imgur.com/HjM3iLD.png",
            "skilldescription": "Sandaime seals an enemy until he dies. Each turn, that enemy takes 40 affliction damage, is fully stunned and can't reduce damage or become invulnerable. Each turn, Sandaime takes 20 affliction damage and is stunned. This skill can't be removed or ignored, and it continues even if the target dies.",
            "energy": [
                "Random",
                "Random",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Affliction",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_dead_demon_consuming_seal_damageovertime",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 40 affliction damage each turn until Sandaime dies.",
                        "turnEndDamage": 40,
                        "afflictionDamage": true,
                        "triggerOnApply": true,
                        "removeOnSourceDeath": true,
                        "cannotBeRemoved": true,
                        "cannotBeIgnored": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_dead_demon_consuming_seal_stun",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotUseSkills": true,
                        "tooltipText": "This character is stunned until Sandaime dies.",
                        "removeOnSourceDeath": true,
                        "cannotBeRemoved": true,
                        "cannotBeIgnored": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_dead_demon_consuming_seal_cantprotect",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotReduceDamage": true,
                        "cannotBecomeInvulnerable": true,
                        "tooltipText": "This character can't reduce damage or become invulnerable until Sandaime dies.",
                        "removeOnSourceDeath": true,
                        "cannotBeRemoved": true,
                        "cannotBeIgnored": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_dead_demon_consuming_seal_stun_2",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotUseSkills": true,
                        "tooltipText": "This character is stunned for the rest of the game.",
                        "cannotBeRemoved": true,
                        "cannotBeIgnored": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_dead_demon_consuming_seal_damageovertime_2",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 20 affliction damage each turn for the rest of the game.",
                        "turnEndDamage": 20,
                        "afflictionDamage": true,
                        "triggerOnApply": true,
                        "cannotBeRemoved": true,
                        "cannotBeIgnored": true
                    }
                }
            ]
        },
        {
            "id": "sandaime-hokage-summoning-enma",
            "name": "Summoning: Enma",
            "skillimage": "https://i.imgur.com/O3lc03n.png",
            "skilldescription": "For the rest of the game, Sandaime and his allies gain 5 damage reduction that can't be pierced, and enemies who use a skill on them take 5 piercing physical damage. These effects continue after Sandaime dies. This skill is then replaced by Adamantine Prison Wall.",
            "energy": [
                "Ninjutsu",
                "Genjutsu"
            ],
            "target": "all-allies",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_summoning_enma_reduction",
                    "duration": 99,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 5 damage reduction that piercing damage cannot ignore.",
                        "unpierceableDamageReductionFlat": 5
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_summoning_enma_transform",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "sandaime-hokage-summoning-enma": "sandaime-hokage-adamantine-prison-wall"
                        },
                        "tooltipText": "Summoning: Enma becomes Adamantine Prison Wall."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_summoning_enma_retaliation",
                    "duration": 99,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "onEnemySkillTargetedDamageToSourceAmount": 5,
                        "onEnemySkillTargetedDamageToSourceIgnoreDamageReduction": true,
                        "onEnemySkillTargetedDamageToSourceSkillClasses": [
                            "Physical"
                        ],
                        "tooltipText": "Enemies who use a skill on this character take 5 piercing physical damage."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_enma_assist",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "cannotBeCleansed": true,
                        "cannotBeRemoved": true,
                        "minimumHp": 1,
                        "tooltipText": "The first time this character would die, they survive and heal back to 20 health.",
                        "rules": [
                            {
                                "when": {
                                    "event": "healthBelow",
                                    "who": "owner",
                                    "below": 2
                                },
                                "do": [
                                    {
                                        "type": "heal",
                                        "amount": 19,
                                        "on": "owner"
                                    },
                                    {
                                        "type": "remove_status",
                                        "statusId": "sandaime_hokage_enma_assist",
                                        "on": "owner"
                                    },
                                    {
                                        "type": "apply_status",
                                        "statusId": "sandaime_hokage_enma_assist_triggered",
                                        "duration": 1,
                                        "metadata": {
                                            "helpful": true,
                                            "cannotBeCleansed": true,
                                            "cannotBeRemoved": true,
                                            "statusIcon": "https://i.imgur.com/ETOptUZ.png",
                                            "tooltipText": "Enma Assist: Enma saved Sandaime from a killing blow and healed him back to 20 health. This can only happen once."
                                        },
                                        "on": "owner"
                                    }
                                ],
                                "once": true
                            }
                        ]
                    }
                }
            ]
        },
        {
            "id": "sandaime-hokage-earth-style-wall",
            "name": "Earth Style Wall",
            "skillimage": "https://i.imgur.com/w8Zg0Py.png",
            "skilldescription": "Sandaime Hokage becomes invulnerable for 1 turn.",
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
                    "statusId": "sandaime_hokage_earth_style_wall_invulnerable",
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
            "id": "sandaime-hokage-adamantine-prison-wall",
            "name": "Adamantine Prison Wall",
            "skillimage": "https://i.imgur.com/UWNp0Yd.png",
            "skilldescription": "Sandaime or an ally becomes invulnerable and can't die for 1 turn.",
            "energy": [
                "Taijutsu"
            ],
            "target": "self-or-single-ally",
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_adamantine_prison_wall_invulnerable",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "This character is invulnerable."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "sandaime_hokage_adamantine_prison_wall_cannotdie",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "cannotDie": true,
                        "tooltipText": "This character can't die: their health can't drop below 1."
                    }
                }
            ],
            "hiddenFromSelectionViewer": true
        }
    ],
    "passive": {
        "name": "Enma Assist",
        "icon": "https://i.imgur.com/ETOptUZ.png",
        "description": "Once Summoning: Enma has been used, the first time Sandaime would die, he survives and heals back to 20 health instead."
    },
    "requiredMissionId": "god-of-the-shinobi"
};
