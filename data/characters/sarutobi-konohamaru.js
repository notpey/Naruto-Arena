module.exports = {
    "id": "sarutobi-konohamaru",
    "characterId": "sarutobi-konohamaru",
    "name": "Sarutobi Konohamaru",
    "requiredMissionId": "a-new-generation",
    "facePicture": "https://i.imgur.com/Uy5hExi.png",
    "characterdeescription": "The spirited grandson of the Third Hokage, Konohamaru strives to escape his family's shadow through sheer grit, pranks, and an unbreakable rivalry with Naruto. In battle, he sows chaotic disruption using rudimentary traps, clumsy camouflage, and outrageous distractions to trip up opponents and protect his allies.",
    "passive": {
        "name": "Stubborn Rivalry",
        "icon": "https://i.imgur.com/j7YvGKz.png",
        "description": "Konohamaru refuses to give up. Whenever he takes 30 or more damage in a single turn, he gains 10 destructible defense for 2 turns and his next attack deals 10 additional damage.",
        "damageTakenInTurn": {
            "threshold": 30,
            "defensePoints": 10,
            "defenseDuration": 2,
            "defenseStatusId": "konohamaru_rivalry_defense",
            "attackStatusId": "konohamaru_rivalry_attack",
            "nextAttackDamage": 10
        }
    },
    "skills": [
        {
            "id": "sarutobi-konohamaru-cloak-of-invisibility-technique",
            "name": "Cloak of Invisibility Technique",
            "skillimage": "https://i.imgur.com/toeLHBx.png",
            "skilldescription": "Konohamaru conceals himself or an ally beneath a camouflage sheet, making the target ignore all damage for 1 turn. If an enemy targets them during this time, Konohamaru jumps out, dealing 15 damage to the attacker and stunning their physical skills for 1 turn.",
            "energy": [
                "Random"
            ],
            "target": "self-or-single-ally",
            "damage": 0,
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "konohamaru_invisibility_cloak",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "ignoreAllDamage": true,
                        "onEnemySkillTargetedUseStatusSource": true,
                        "onEnemySkillTargetedDamageToSourceAmount": 15,
                        "onEnemySkillTargetedApplyStatusToSource": {
                            "statusId": "konohamaru_cloak_physical_stun",
                            "duration": 1,
                            "fresh": true,
                            "metadata": {
                                "harmful": true,
                                "cannotUseSkillClasses": [
                                    "physical"
                                ],
                                "tooltipText": "Physical skills are stunned by Konohamaru."
                            }
                        },
                        "tooltipText": "This character ignores all damage. When targeted, Konohamaru deals 15 damage to the attacker and stuns their Physical skills."
                    }
                }
            ]
        },
        {
            "id": "sarutobi-konohamaru-sexy-jutsu-konohamaru-style",
            "name": "Sexy Jutsu: Konohamaru Style",
            "skillimage": "https://i.imgur.com/0wmC8dh.png",
            "skilldescription": "Konohamaru distracts his enemies with a transformation, reducing all enemies' damage by 20 for 1 turn. Each new strategic skill an enemy uses during this time permanently reduces their non-affliction damage by 5. This effect stacks. These effects end if Konohamaru dies.",
            "energy": [
                "Random",
                "Random"
            ],
            "target": "all-enemy",
            "damage": 0,
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "konohamaru_sexy_jutsu_debuff",
                    "duration": 1,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "damageDebuffFlat": 20,
                        "removeOnSourceDeath": true,
                        "onOwnerUseSkillTrigger": true,
                        "onOwnerUseSkillClassesAny": [
                            "strategic"
                        ],
                        "persistOnOwnerUseSkillTrigger": true,
                        "onOwnerUseSkillApplyStatusToOwner": {
                            "statusId": "konohamaru_sexy_jutsu_permanent_debuff",
                            "duration": 99,
                            "metadata": {
                                "harmful": true,
                                "permanent": true,
                                "removeOnSourceDeath": true,
                                "stackMetadataKey": "nonAfflictionDamageDebuffFlat",
                                "stackDelta": 5,
                                "stackMax": 9999,
                                "tooltipTextTemplate": "This character deals {nonAfflictionDamageDebuffFlat} less non-affliction damage."
                            }
                        },
                        "tooltipText": "For 1 turn, this character deals 20 less damage. Each new Strategic skill permanently reduces their non-affliction damage by 5."
                    }
                }
            ]
        },
        {
            "id": "sarutobi-konohamaru-shuriken-and-trap-ambush",
            "name": "Shuriken & Trap Ambush",
            "skillimage": "https://i.imgur.com/GLl8fn7.png",
            "skilldescription": "Konohamaru throws shuriken and sets an ambush, dealing 20 physical damage to an enemy and 10 piercing physical damage to all other enemies. If an enemy targets Konohamaru on the following turn, the attacker takes 10 counter damage.",
            "energy": [
                "Taijutsu",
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
                    "type": "damage",
                    "amount": 10,
                    "scope": "other-enemies",
                    "metadata": {
                        "ignoreDamageReduction": true,
                        "ignoreDestructibleDefense": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "konohamaru_ambush_trap",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "onEnemySkillTargetedDamageToSourceAmount": 10,
                        "tooltipText": "If Konohamaru is targeted next turn, the attacker takes 10 counter damage."
                    }
                }
            ]
        },
        {
            "id": "sarutobi-konohamaru-replacement-technique",
            "name": "Replacement Technique",
            "skillimage": "https://i.imgur.com/D8MmgBn.png",
            "skilldescription": "Konohamaru becomes invulnerable for 1 turn.",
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
                    "statusId": "konohamaru_replacement",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "Konohamaru is invulnerable."
                    }
                }
            ]
        }
    ]
};
