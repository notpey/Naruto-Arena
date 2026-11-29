module.exports = {
    "id": "tayuya",
    "characterId": "tayuya",
    "name": "Tayuya",
    "facePicture": "https://i.imgur.com/JeafdyC.png",
    "characterdeescription": "A member of the Sound Five, Tayuya is the only female member of the team, and the most foul-mouthed one too. Tayuya uses her flute to both trap her enemies in genjutsu while controlling the beasts she summons.",
    "skills": [
        {
            "id": "tayuya-summoning-doki",
            "name": "Summoning: Doki",
            "skillimage": "https://i.imgur.com/w7dGlbZ.png",
            "skilldescription": "For 2 turns, Tayuya will gain 10 damage reduction and Revolt of the Demon World may be used. During this time, an enemy will take 15 physical damage each turn, while other enemies take 10 physical damage each turn.",
            "energy": [
                "Genjutsu",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 1,
            "classes": [
                "Physical",
                "Action"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "tayuya_summoning_doki_damageovertime",
                    "duration": 2,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 15 physical damage each turn.",
                        "turnEndDamage": 15,
                        "turnEndSkillClasses": [
                            "Physical"
                        ],
                        "triggerOnApply": true,
                        "ongoingClass": "action"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "tayuya_summoning_doki_damageovertime_2",
                    "duration": 2,
                    "scope": "all-other-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 10 physical damage each turn.",
                        "turnEndDamage": 10,
                        "turnEndSkillClasses": [
                            "Physical"
                        ],
                        "triggerOnApply": true,
                        "ongoingClass": "action"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "tayuya_summoning_doki_reduction",
                    "duration": 2,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "damageReductionFlat": 10,
                        "tooltipText": "This character has 10 damage reduction.",
                        "ongoingClass": "action"
                    }
                }
            ]
        },
        {
            "id": "tayuya-revolt-of-the-demon-world",
            "name": "Revolt of the Demon World",
            "skillimage": "https://i.imgur.com/xth8x1Z.png",
            "skilldescription": "Requires Summoning: Doki. Tayuya deals 10 affliction damage to one enemy and removes 1 chakra from them.",
            "energy": [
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
                    "amount": 10,
                    "scope": "target",
                    "metadata": {
                        "afflictionDamage": true
                    }
                },
                {
                    "type": "remove_random_chakra",
                    "amount": 1,
                    "scope": "target"
                }
            ],
            "actorCondition": {
                "statusId": "tayuya_summoning_doki_reduction"
            }
        },
        {
            "id": "tayuya-demonic-flute-genjutsu",
            "name": "Demonic Flute Genjutsu",
            "skillimage": "https://i.imgur.com/VYYuH2L.png",
            "skilldescription": "Tayuya stuns all enemies for 1 turn.",
            "energy": [
                "Genjutsu",
                "Genjutsu"
            ],
            "target": "all-enemy",
            "cooldown": 3,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "tayuya_demonic_flute_genjutsu_stun",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotUseSkills": true,
                        "tooltipText": "This character is stunned."
                    }
                }
            ]
        },
        {
            "id": "tayuya-insight",
            "name": "Tayuya Hide",
            "skillimage": "https://i.imgur.com/WZyQz0z.png",
            "skilldescription": "Tayuya becomes invulnerable for 1 turn.",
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
                    "statusId": "tayuya_insight_invulnerable",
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
            "id": "tayuya-demonic-flute-phantom-sound-chains",
            "name": "Demonic Flute: Phantom Sound Chains",
            "skillimage": "https://i.imgur.com/sqfKOIH.png",
            "skilldescription": "Tayuya stuns all enemies for 1 turn. One enemy target loses 1 chakra.",
            "energy": [
                "Genjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 3,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "remove_random_chakra",
                    "amount": 1,
                    "scope": "target"
                },
                {
                    "type": "apply_status",
                    "statusId": "tayuya_demonic_flute_phantom_sound_chains_stun",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotUseSkills": true,
                        "tooltipText": "This character is stunned."
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "tayuya_demonic_flute_phantom_sound_chains_stun_2",
                    "duration": 1,
                    "scope": "all-other-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotUseSkills": true,
                        "tooltipText": "This character is stunned."
                    }
                }
            ],
            "hiddenFromSelectionViewer": true,
            "useBaseSkillCooldown": true
        }
    ],
    "passive": {
        "name": "Cursed Seal: Tayuya",
        "icon": "https://i.imgur.com/4KCXp8q.png",
        "description": "Quest: Your team has stunned enemies 5 times.\nReward: Tayuya will deal 5 additional damage, and Demonic Flute Genjutsu will be replaced by Demonic Flute: Phantom Sound Chains.",
        "awakening": {
            "statusId": "tayuya_cursed_seal_tayuya_awakened",
            "afterTeamStuns": 5,
            "progressTooltipTextTemplate": "Quest: Tayuya's team stuns enemies 5 times. Progress: {awakeningTeamStuns}/5.\n\nReward: Tayuya deals 5 more damage, Demonic Flute Genjutsu becomes Demonic Flute: Phantom Sound Chains and changes appearance.",
            "completedTooltipText": "Cursed Seal: Tayuya is complete. Tayuya deals 5 more damage, Demonic Flute Genjutsu becomes Demonic Flute: Phantom Sound Chains and changes appearance.",
            "metadata": {
                "helpful": true,
                "permanent": true,
                "cannotBeCleansed": true,
                "damageBonusFlat": 5,
                "skillReplacements": {
                    "tayuya-demonic-flute-genjutsu": "tayuya-demonic-flute-phantom-sound-chains"
                },
                "facePictureOverride": "https://i.imgur.com/SgFP1rm.png"
            }
        }
    }
};
