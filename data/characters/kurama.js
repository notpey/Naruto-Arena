module.exports = {
    "id": "kurama",
    "characterId": "kurama",
    "name": "Kurama",
    "facePicture": "https://i.imgur.com/tyBl7dv.png",
    "characterdeescription": "Known as the Nine-Tailed Fox, Kurama is a powerful tailed beast feared for his immense chakra and destructive capabilities. On the night of Naruto's birth, Kurama was forcibly extracted from Kushina Uzumaki and manipulated into attacking the Hidden Leaf Village. With his devastating physical strength, overwhelming chakra, and destructive Tailed Beast Bomb, Kurama laid waste to Konoha before ultimately being sealed away by the Fourth Hokage.",
    "skills": [
        {
            "id": "kurama-savage-claw",
            "name": "Savage Claw",
            "skillimage": "https://i.imgur.com/8T47bFk.png",
            "skilldescription": "Kurama tears into an enemy with his claws, dealing 25 physical damage, or 35 physical damage if the target has 50 health or less. Kurama gains 1 Calamity of the Nine-Tails stack.",
            "energy": [
                "Bloodline"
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
                    "amount": 25,
                    "scope": "target",
                    "metadata": {
                        "damageType": "physical"
                    },
                    "condition": {
                        "scope": "target",
                        "sourceCurrentHpAtLeast": 51
                    }
                },
                {
                    "type": "damage",
                    "amount": 35,
                    "scope": "target",
                    "metadata": {
                        "damageType": "physical"
                    },
                    "condition": {
                        "scope": "target",
                        "sourceCurrentHpAtMost": 50
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kurama_calamity_stacks",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "cannotBeCleansed": true,
                        "stackMetadataKey": "calamityOfTheNineTails",
                        "stackDelta": 1,
                        "stackMax": 99,
                        "statusIcon": "https://i.imgur.com/EDutQr5.png",
                        "tooltipTextTemplate": "Calamity of the Nine-Tails: {calamityOfTheNineTails}. Bijuu Dama deals 10 additional damage for each stack and ignores invulnerability at 2 or more stacks."
                    }
                }
            ]
        },
        {
            "id": "kurama-tail-sweep",
            "name": "Tail Sweep",
            "skillimage": "https://i.imgur.com/iKXHjJh.png",
            "skilldescription": "Kurama sweeps the battlefield with his tails, dealing 15 physical damage to all enemies. Enemies with 50 health or less also have their non-strategic skills stunned for 1 turn. Kurama gains 1 Calamity of the Nine-Tails stack.",
            "energy": [
                "Bloodline",
                "Random"
            ],
            "target": "all-enemy",
            "cooldown": 1,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 15,
                    "scope": "all-enemy",
                    "metadata": {
                        "damageType": "physical"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kurama_tail_sweep_stun",
                    "duration": 1,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotUseNonStrategicSkills": true,
                        "tooltipText": "This character's non-Strategic skills are stunned."
                    },
                    "condition": {
                        "scope": "target",
                        "sourceCurrentHpAtMost": 50
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "kurama_calamity_stacks",
                    "duration": 99,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "cannotBeCleansed": true,
                        "stackMetadataKey": "calamityOfTheNineTails",
                        "stackDelta": 1,
                        "stackMax": 99,
                        "statusIcon": "https://i.imgur.com/EDutQr5.png",
                        "tooltipTextTemplate": "Calamity of the Nine-Tails: {calamityOfTheNineTails}. Bijuu Dama deals 10 additional damage for each stack and ignores invulnerability at 2 or more stacks."
                    }
                }
            ]
        },
        {
            "id": "kurama-bijuu-dama",
            "name": "Bijuu Dama",
            "skillimage": "https://i.imgur.com/wuGCMu6.png",
            "skilldescription": "Kurama fires a Tailed Beast Bomb, dealing 25 chakra damage to all enemies, increased by 10 for each Calamity of the Nine-Tails stack. With 2 or more stacks, this skill ignores invulnerability. Kurama then loses all stacks. Requires at least 1 Calamity of the Nine-Tails stack.",
            "energy": [
                "Bloodline",
                "Ninjutsu"
            ],
            "target": "all-enemy",
            "cooldown": 1,
            "classes": [
                "Chakra",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 25,
                    "scope": "all-enemy",
                    "metadata": {
                        "bonusPerStatusMetadata": {
                            "statusId": "kurama_calamity_stacks",
                            "metadataKey": "calamityOfTheNineTails",
                            "multiplier": 10,
                            "scope": "self"
                        }
                    }
                },
                {
                    "type": "remove_status",
                    "statusId": "kurama_calamity_stacks",
                    "scope": "self",
                    "metadata": {
                        "deferUntilAfterDamage": true,
                        "stackMetadataKey": "calamityOfTheNineTails"
                    }
                }
            ],
            "actorCondition": {
                "statusId": "kurama_calamity_stacks"
            },
            "ignoreInvulnerabilityAtStacks": {
                "statusId": "kurama_calamity_stacks",
                "metadataKey": "calamityOfTheNineTails",
                "value": 2
            }
        },
        {
            "id": "kurama-demonic-hide",
            "name": "Demonic Hide",
            "skillimage": "https://i.imgur.com/G7QyojZ.png",
            "skilldescription": "Kurama becomes invulnerable for 1 turn.",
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
                    "statusId": "kurama_demonic_hide_invulnerable",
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
        "name": "Calamity of the Nine-Tails",
        "icon": "https://i.imgur.com/EDutQr5.png",
        "description": "Kurama's rampage feeds his destructive chakra. Whenever he uses Savage Claw or Tail Sweep, he gains 1 Calamity of the Nine-Tails stack. Bijuu Dama deals 10 additional damage for each stack and ignores invulnerability at 2 or more stacks, then consumes all stacks."
    },
    "arc": "prologue",
    "maxHealth": 120
};
