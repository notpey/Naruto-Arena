module.exports = {
    "id": "gato",
    "characterId": "gato",
    "name": "Gatō",
    "requiredMissionId": "the-shipping-magnate",
    "facePicture": "https://i.imgur.com/fvqSAJH.png",
    "characterdeescription": "A ruthless shipping magnate who controls the Land of Waves through his vast fortune and an army of hired mercenaries. Gatō uses intimidation, betrayal, and his powerful influence to eliminate anyone who threatens his empire.",
    "passive": {
        "name": "Powerful Influence",
        "icon": "https://i.imgur.com/BF3LeEB.png",
        "description": "Gatō rewards the elimination of his targets. Whenever an enemy affected by Bounty Contract is killed, Gatō's team gains 2 random chakra. This effect can only occur once per contract."
    },
    "skills": [
        {
            "id": "gato-hired-help",
            "name": "Hired Help",
            "skillimage": "https://i.imgur.com/80BU3Cl.png",
            "skilldescription": "Gatō orders his mercenaries to attack, dealing 20 physical damage to an enemy. If the target is affected by Bounty Contract, this skill instead deals 25 physical damage and stuns their strategic skills for 1 turn.",
            "energy": [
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
                    "scope": "target",
                    "condition": {
                        "scope": "target",
                        "statusId": "gato_bounty_contract",
                        "conditionalAmount": 25
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "gato_hired_help_strategic_stun",
                    "duration": 1,
                    "scope": "target",
                    "condition": {
                        "scope": "target",
                        "statusId": "gato_bounty_contract"
                    },
                    "metadata": {
                        "harmful": true,
                        "cannotUseSkillClasses": [
                            "strategic"
                        ],
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character's Strategic skills are stunned by Hired Help."
                    }
                }
            ]
        },
        {
            "id": "gato-bounty-contract",
            "name": "Bounty Contract",
            "skillimage": "https://i.imgur.com/NIqkLdq.png",
            "skilldescription": "Gatō places a bounty on an enemy for 3 turns. During this time, harmful skills used by Gatō's allies deal 5 additional non-affliction damage to that enemy. Only one Bounty Contract can be active at a time.",
            "energy": [
                "Random"
            ],
            "target": "single-enemy",
            "damage": 0,
            "cooldown": 3,
            "classes": [
                "Strategic",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "gato_bounty_contract",
                    "duration": 3,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "uniqueEnemyMarkFromSource": true,
                        "bonusDamageFromSourceAlliesNonAfflictionFlat": 5,
                        "onMarkedTargetDeathGainChakra": {
                            "amount": 2
                        },
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "Gatō's allies deal 5 additional non-affliction damage to this character. If this character dies, Gatō's team gains 2 random chakra."
                    }
                }
            ]
        },
        {
            "id": "gato-no-loose-ends",
            "name": "No Loose Ends",
            "skillimage": "https://i.imgur.com/tT4rN7s.png",
            "skilldescription": "Gatō orders his mercenaries to eliminate the opposition, dealing 15 physical damage to all enemies. An enemy affected by Bounty Contract also takes 15 piercing damage, ending Bounty Contract.",
            "energy": [
                "Taijutsu",
                "Random"
            ],
            "target": "all-enemy",
            "damage": 0,
            "cooldown": 2,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 15,
                    "scope": "all-enemy"
                },
                {
                    "type": "damage",
                    "amount": 15,
                    "scope": "all-enemy",
                    "condition": {
                        "scope": "target",
                        "statusId": "gato_bounty_contract",
                        "statusFromActor": true
                    },
                    "metadata": {
                        "ignoreDamageReduction": true
                    }
                },
                {
                    "type": "remove_status",
                    "statusId": "gato_bounty_contract",
                    "scope": "all-enemy",
                    "condition": {
                        "scope": "target",
                        "statusId": "gato_bounty_contract",
                        "statusFromActor": true
                    },
                    "metadata": {
                        "deferUntilAfterDamage": true
                    }
                }
            ]
        },
        {
            "id": "gato-hide-behind-the-help",
            "name": "Hide Behind the Help",
            "skillimage": "https://i.imgur.com/252Vt6W.png",
            "skilldescription": "Gatō becomes invulnerable for 1 turn.",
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
                    "statusId": "invulnerable",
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
    ]
};
