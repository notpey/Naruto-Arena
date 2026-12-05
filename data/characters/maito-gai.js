module.exports = {
    "id": "maito-gai",
    "characterId": "maito-gai",
    "name": "Maito Gai",
    "facePicture": "https://i.imgur.com/Kimqis6.png",
    "characterdeescription": "The squad leader of Team Gai, and father-like figure to Lee, Gai is a passionate man that's always there for those who need him. In combat, Gai's taijutsu has no equal, being able to open the Eight Gates and pound away at all threats.",
    "skills": [
        {
            "id": "maito-gai-leaf-whirlwind",
            "name": "Leaf Whirlwind",
            "skillimage": "https://i.imgur.com/5bcxm2m.png",
            "skilldescription": "Gai deals 30 physical damage to one enemy. For 1 turn, the first enemy to use a physical skill on Gai will take 20 physical damage, and refresh this effect. This skill cannot stack.",
            "energy": [
                "Taijutsu",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 1,
            "classes": [
                "Physical",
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
                    "statusId": "maito_gai_leaf_whirlwind_retaliate",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "Enemies who use a Physical skill on this character take 20 damage.",
                        "onEnemySkillTargetedDamageToSourceAmount": 20,
                        "onEnemySkillTargetedSkillClassesAny": [
                            "Physical"
                        ]
                    }
                }
            ]
        },
        {
            "id": "maito-gai-summon-ningame",
            "name": "Summon: Ningame",
            "skillimage": "https://i.imgur.com/yryJnLl.png",
            "skilldescription": "For 2 turns, an ally's skills will cost 1 less taijutsu chakra. Gai also gains 20 permanent destructible defense.",
            "energy": [
                "Ninjutsu"
            ],
            "target": "single-ally",
            "cooldown": 3,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "maito_gai_summon_ningame_costless",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character's skills cost 1 less Taijutsu chakra.",
                        "taijutsuCostReduction": 1
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "maito_gai_summon_ningame_defense",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "destructibleDefensePoints": 20,
                        "tooltipText": "This character has 20 destructible defense.",
                        "mergeNumericAddKeys": [
                            "destructibleDefensePoints"
                        ],
                        "tooltipTextTemplate": "This character has {destructibleDefensePoints} destructible defense."
                    }
                }
            ]
        },
        {
            "id": "maito-gai-counter-punch",
            "name": "Counter Punch",
            "skillimage": "https://i.imgur.com/r4yUZlh.png",
            "skilldescription": "Gai targets all enemies for 1 turn. Any enemy who uses a physical skill this turn will take 20 physical damage, and refresh this effect on them. This skill cannot stack.",
            "energy": [
                "Taijutsu"
            ],
            "target": "all-enemy",
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Physical*",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "maito_gai_counter_punch_trap",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "hideTooltipFromUnitOwner": true,
                        "turnDurationAnchor": "source_turn",
                        "triggerOnEnemyHarmfulSkill": true,
                        "triggerOnlyOnOwnerSkillUse": true,
                        "counterDamageAttributedToStatusSource": true,
                        "counterCancelsSkill": false,
                        "triggerOnEnemyHarmfulSkillClassesAny": [
                            "Physical"
                        ],
                        "counterDamage": 20,
                        "tooltipText": "If this character uses a harmful Physical skill, it still works and they take 20 damage."
                    }
                }
            ]
        },
        {
            "id": "maito-gai-gai-dodge",
            "name": "Gai Dodge",
            "skillimage": "https://i.imgur.com/GtBoCxV.png",
            "skilldescription": "Gai becomes invulnerable for 1 turn.",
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
                    "statusId": "maito_gai_gai_dodge_invulnerable",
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
        "name": "Meaningful Validation",
        "icon": "https://i.imgur.com/q0tWlyx.png",
        "description": "Gai's allies deal 5 extra physical damage."
    },
    "requiredMissionId": "team-9-the-best-taijutsu-team"
};
