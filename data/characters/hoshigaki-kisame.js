module.exports = {
    "id": "hoshigaki-kisame",
    "characterId": "hoshigaki-kisame",
    "name": "Hoshigaki Kisame",
    "facePicture": "https://i.imgur.com/M8xGMby.png",
    "characterdeescription": "Formerly one of the Seven Swordsmen of the Mist Village, Kisame is an S-Rank missing nin. He is Itachi's partner and a member of a mysterious organization.",
    "skills": [
        {
            "id": "hoshigaki-kisame-samehada-slash",
            "name": "Samehada Slash",
            "skillimage": "https://i.imgur.com/kyyyNkG.png",
            "skilldescription": "Kisame hits an enemy with Samehada, dealing 10 physical damage to them.",
            "energy": [
                "Taijutsu"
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
                    "type": "remove_random_chakra",
                    "amount": 1,
                    "scope": "target",
                    "condition": {
                        "scope": "target",
                        "statusId": "hoshigaki_kisame_samehada_slash_damageovertime"
                    }
                },
                {
                    "type": "remove_random_chakra",
                    "amount": 1,
                    "scope": "target",
                    "condition": {
                        "scope": "target",
                        "statusId": "hoshigaki_kisame_samehada_shred_damageovertime_2"
                    }
                },
                {
                    "type": "remove_random_chakra",
                    "amount": 1,
                    "scope": "target",
                    "condition": {
                        "scope": "target",
                        "statusId": "hoshigaki_kisame_samehada_guard_bleed"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "hoshigaki_kisame_samehada_slash_damageovertime",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 5 affliction damage each turn.",
                        "turnEndDamage": 5,
                        "afflictionDamage": true,
                        "triggerOnApply": true,
                        "endsWhenHealed": true
                    }
                }
            ]
        },
        {
            "id": "hoshigaki-kisame-samehada-shred",
            "name": "Samehada Shred",
            "skillimage": "https://i.imgur.com/7ZVF8bP.png",
            "skilldescription": "Kisame hits an enemy with Samehada twice, dealing 10 physical damage each time.",
            "energy": [
                "Taijutsu",
                "Ninjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 2,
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
                    "type": "remove_random_chakra",
                    "amount": 1,
                    "scope": "target",
                    "condition": {
                        "scope": "target",
                        "statusId": "hoshigaki_kisame_samehada_slash_damageovertime"
                    }
                },
                {
                    "type": "remove_random_chakra",
                    "amount": 1,
                    "scope": "target",
                    "condition": {
                        "scope": "target",
                        "statusId": "hoshigaki_kisame_samehada_guard_bleed"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "hoshigaki_kisame_samehada_shred_damageovertime",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 5 affliction damage each turn.",
                        "ongoingClass": "action",
                        "turnEndDamage": 5,
                        "afflictionDamage": true,
                        "triggerOnApply": true,
                        "endsWhenHealed": true
                    }
                },
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "target"
                },
                {
                    "type": "remove_random_chakra",
                    "amount": 1,
                    "scope": "target",
                    "condition": {
                        "scope": "target",
                        "statusId": "hoshigaki_kisame_samehada_shred_damageovertime"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "hoshigaki_kisame_samehada_shred_damageovertime_2",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 5 affliction damage each turn.",
                        "ongoingClass": "action",
                        "turnEndDamage": 5,
                        "afflictionDamage": true,
                        "triggerOnApply": true,
                        "endsWhenHealed": true
                    }
                }
            ]
        },
        {
            "id": "hoshigaki-kisame-samehada-guard",
            "name": "Samehada Guard",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-084-roar_-chidori_-brother-vs-brother_/cap_19-54_b3bd.jpg",
            "skilldescription": "Kisame gains 20 damage reduction for 1 turn, invisible to the enemy. Enemies who use a physical skill on him this turn will be hit by Samehada Slash.",
            "energy": [
                "Random"
            ],
            "target": "self",
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "hoshigaki_kisame_samehada_guard_reduction",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 20 damage reduction.",
                        "damageReductionFlat": 20,
                        "invisible": true,
                        "hideTooltipFromEnemy": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "hoshigaki_kisame_samehada_guard_counter",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "hideTooltipFromEnemy": true,
                        "invisible": true,
                        "triggerOnEnemyHarmfulSkill": true,
                        "triggerOnEnemyHarmfulSkillClassesAny": [
                            "Physical"
                        ],
                        "counterCancelsSkill": false,
                        "trapReappliesSelf": true,
                        "counterDamage": 10,
                        "counterDamageSkillClasses": [
                            "Physical"
                        ],
                        "counterEffectsToAttacker": [
                            {
                                "type": "apply_status",
                                "statusId": "hoshigaki_kisame_samehada_guard_bleed",
                                "duration": 2,
                                "metadata": {
                                    "harmful": true,
                                    "turnDurationAnchor": "source_turn",
                                    "turnEndTrigger": "source_turn",
                                    "turnEndDamage": 5,
                                    "afflictionDamage": true,
                                    "triggerOnApply": true,
                                    "endsWhenHealed": true,
                                    "tooltipText": "This character takes 5 affliction damage each turn."
                                }
                            }
                        ],
                        "tooltipText": "Enemies who use a Physical skill on this character are hit by Samehada Slash: their skill still works, and they take 10 physical damage and bleed for 5 affliction damage each turn for 2 turns."
                    }
                }
            ]
        },
        {
            "id": "hoshigaki-kisame-water-shark-projectile",
            "name": "Water Shark Projectile",
            "skillimage": "https://i.imgur.com/5Y5yd7c.png",
            "skilldescription": "Kisame becomes invulnerable for 1 turn.",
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
                    "statusId": "hoshigaki_kisame_water_shark_projectile_invulnerable",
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
        "name": "Samehada's True Form",
        "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-081-return-of-the-morning-mist/cap_17-55_a5fb.jpg",
        "description": "Hitting an enemy with Samehada causes them to take 5 bleed damage each turn for 2 turns. Consecutive Samehada hits while the enemy is affected by this bleed effect will remove 1 chakra from that enemy."
    },
    "requiredMissionId": "s-rank-criminal-kisame"
};
