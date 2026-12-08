module.exports = {
    "id": "tsunade",
    "characterId": "tsunade",
    "name": "Tsunade",
    "facePicture": "https://i.imgur.com/vZm0n9D.png",
    "characterdeescription": "One of the three sannins, Tsunade is a gambling, sake drinking loving woman with a tough exterior but soft interior. Tsunade is an expert at medical jutsu, using it to remove all her wounds, or delivering high impact kicks.",
    "skills": [
        {
            "id": "tsunade-heavenly-foot-of-pain",
            "name": "Heavenly Foot of Pain",
            "skillimage": "https://i.imgur.com/WsQqTzq.png",
            "skilldescription": "Tsunade delivers a chakra-enhanced kick, dealing 30 physical damage to an enemy and stunning their physical and strategic skills for 1 turn.",
            "energy": [
                "Taijutsu",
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
                    "amount": 30,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "tsunade_heavenly_foot_of_pain_stun",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character's Physical skills are stunned.",
                        "cannotUseSkillClasses": [
                            "physical"
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "tsunade_heavenly_foot_of_pain_stun_3",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character's Strategic skills are stunned.",
                        "cannotUseSkillClasses": [
                            "strategic"
                        ]
                    }
                }
            ]
        },
        {
            "id": "tsunade-creation-rebirth",
            "name": "Creation Rebirth",
            "skillimage": "https://i.imgur.com/3YgTzPb.png",
            "skilldescription": "Tsunade releases her stored chakra to regenerate her wounds, cleansing herself of harmful effects and healing 100 health.",
            "energy": [
                "Ninjutsu",
                "Ninjutsu"
            ],
            "target": "self",
            "cooldown": 4,
            "classes": [
                "Strategic",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "cleanse_statuses",
                    "scope": "self",
                    "harmfulOnly": true
                },
                {
                    "type": "heal",
                    "amount": 999,
                    "scope": "self"
                }
            ]
        },
        {
            "id": "tsunade-major-summoning-katsuyu",
            "name": "Major Summoning: Katsuyu",
            "skillimage": "https://i.imgur.com/8TyBKuJ.png",
            "skilldescription": "Tsunade summons Katsuyu to heal all allies for 45 health. All allies then heal 5 health each turn permanently, and this skill is replaced by Slug Division. This effect ends if Tsunade dies.",
            "energy": [
                "Bloodline",
                "Ninjutsu",
                "Genjutsu"
            ],
            "target": "all-allies",
            "cooldown": 0,
            "classes": [
                "Strategic",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "heal",
                    "amount": 45,
                    "scope": "all-allies"
                },
                {
                    "type": "apply_status",
                    "statusId": "tsunade_major_summoning_katsuyu_healovertime",
                    "duration": 99,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "turnEndHealFlat": 5,
                        "tooltipText": "This character heals 5 health each turn.",
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "tsunade_major_summoning_katsuyu_transform",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "skillReplacements": {
                            "tsunade-major-summoning-katsuyu": "tsunade-slug-division"
                        },
                        "tooltipText": "Major Summoning: Katsuyu becomes Slug Division.",
                        "removeOnSourceDeath": true
                    }
                }
            ]
        },
        {
            "id": "tsunade-elbow-block",
            "name": "Elbow Block",
            "skillimage": "https://i.imgur.com/wS89CFy.png",
            "skilldescription": "Tsunade becomes invulnerable for 1 turn.",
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
                    "statusId": "tsunade_elbow_block_invulnerable",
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
            "id": "tsunade-slug-division",
            "name": "Slug Division",
            "skillimage": "https://i.imgur.com/Xu8eRCT.png",
            "skilldescription": "Katsuyu divides into smaller slugs, healing all allies for 10 health and granting them 20 permanent affliction defense, which absorbs affliction damage.",
            "energy": [
                "Ninjutsu"
            ],
            "target": "all-allies",
            "cooldown": 2,
            "classes": [
                "Strategic",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "heal",
                    "amount": 10,
                    "scope": "all-allies"
                },
                {
                    "type": "apply_status",
                    "statusId": "tsunade_slug_division_afflictiondefense",
                    "duration": 99,
                    "scope": "all-allies",
                    "metadata": {
                        "helpful": true,
                        "afflictionDefensePoints": 20,
                        "tooltipTextTemplate": "This character has {afflictionDefensePoints} affliction defense: it absorbs affliction damage.",
                        "tooltipText": "This character has 20 affliction defense: it absorbs affliction damage."
                    }
                }
            ],
            "hiddenFromSelectionViewer": true
        }
    ],
    "passive": {
        "name": "Legendary Sannin",
        "icon": "https://i.imgur.com/omzl1xF.png",
        "description": "Whenever Tsunade or an ally uses a Major Summoning skill, Tsunade becomes invulnerable for 1 turn.",
        "rules": [
            {
                "when": {
                    "event": "teamUsesSkill",
                    "nameIncludes": "Major Summoning"
                },
                "do": [
                    {
                        "type": "apply_status",
                        "statusId": "tsunade_legendary_sannin_invulnerable",
                        "duration": 1,
                        "metadata": {
                            "helpful": true,
                            "invulnerable": true,
                            "tooltipText": "This character is invulnerable."
                        },
                        "on": "owner"
                    }
                ]
            }
        ]
    },
    "requiredMissionId": "disciples-of-the-slug"
};
