module.exports = {
    "id": "orochimaru",
    "characterId": "orochimaru",
    "name": "Orochimaru",
    "facePicture": "https://i.imgur.com/DKdsbLF.png",
    "characterdeescription": "One of the three sannins, Orochimaru craves nothing more than to learn all the jutsu and abilities in the world. Orochimaru uses his snake summons and cursed seals to various effects, beating down his enemies regardless of their defenses.",
    "skills": [
        {
            "id": "orochimaru-kusanagi",
            "name": "Kusanagi",
            "skillimage": "https://i.imgur.com/28mN4E1.png",
            "skilldescription": "Orochimaru deals 25 physical damage to one enemy. For 1 turn, they will ignore healing effects.",
            "energy": [
                "Taijutsu",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [],
            "effects": [
                {
                    "type": "damage",
                    "amount": 25,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "orochimaru_kusanagi_cantbehealed",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "healReceivedMultiplier": 0,
                        "tooltipText": "This character cannot be healed."
                    }
                }
            ]
        },
        {
            "id": "orochimaru-cursed-seal-technique",
            "name": "Cursed Seal Technique",
            "skillimage": "https://i.imgur.com/OPwllfS.png",
            "skilldescription": "Orochimaru deals 15 affliction damage to an ally or enemy. The target gains 1 chakra.",
            "energy": [],
            "target": "single-character",
            "cooldown": 3,
            "classes": [
                "Affliction",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 15,
                    "scope": "target",
                    "metadata": {
                        "afflictionDamage": true
                    }
                },
                {
                    "type": "gain_chakra",
                    "amount": 1,
                    "chakraType": "random"
                }
            ]
        },
        {
            "id": "orochimaru-major-summoning-manda",
            "name": "Major Summoning: Manda",
            "skillimage": "https://i.imgur.com/rQ3R0HN.png",
            "skilldescription": "Orochimaru deals 45 physical damage to one enemy. For the rest of the game, Orochimaru will gain 1 additional chakra each turn and Kusanagi will deal 10 extra damage. This skill can only be used once and will end if Orochimaru dies.",
            "energy": [
                "Taijutsu",
                "Bloodline",
                "Ninjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 45,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "orochimaru_manda_chakra_gain",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "turnEndGainChakra": {
                            "chakraType": "random",
                            "amount": 1
                        },
                        "triggerOnApply": true,
                        "tooltipText": "This character's team gains 1 random chakra each turn.",
                        "removeOnSourceDeath": true
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "orochimaru_major_summoning_manda_boost",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "Kusanagi deals 10 additional damage.",
                        "skillDamageBonuses": {
                            "orochimaru-kusanagi": 10
                        }
                    }
                }
            ],
            "maxUses": 1
        },
        {
            "id": "orochimaru-earth-clone-technique",
            "name": "Earth Clone Technique",
            "skillimage": "https://i.imgur.com/yqkQKWQ.png",
            "skilldescription": "Orochimaru becomes invulnerable for 1 turn.",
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
                    "statusId": "orochimaru_earth_clone_technique_invulnerable",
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
        "name": "Legendary Sannin",
        "icon": "https://i.imgur.com/omzl1xF.png",
        "description": "When an allied Major Summoning skill is used, this character becomes invulnerable for 1 turn.",
        "rules": [
            {
                "when": {
                    "event": "teamUsesSkill",
                    "nameIncludes": "Major Summoning"
                },
                "do": [
                    {
                        "type": "apply_status",
                        "statusId": "orochimaru_legendary_sannin_invulnerable",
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
    "requiredMissionId": "disciples-of-the-snake"
};
