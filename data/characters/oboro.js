module.exports = {
    "id": "oboro",
    "characterId": "oboro",
    "name": "Oboro",
    "facePicture": "https://i.imgur.com/5Sw5ij0.png",
    "characterdeescription": "A cunning genin of the Hidden Rain Village, Oboro specializes in using illusory clones and underground ambushes to deceive his opponents. Relying on misdirection and surprise attacks, he strikes when his enemies least expect it.",
    "requiredMissionId": "double-lucky",
    "passive": {
        "name": "False Opening",
        "icon": "https://i.imgur.com/2Ne6VxL.png",
        "description": "Oboro uses deception to evade attacks, taking 10 less non-affliction damage from the first damaging enemy skill used on him each turn.",
        "firstEnemyDamagingSkillReductionFlat": 10
    },
    "skills": [
        {
            "id": "oboro-underground-ambush",
            "name": "Underground Ambush",
            "skillimage": "https://i.imgur.com/vKrmQQx.png",
            "skilldescription": "Oboro hides underground, setting an invisible ambush against all enemies for 1 turn. The first enemy to use a skill during this time takes 20 physical damage and has their physical skills stunned for 1 turn. During Haze Clones, this effect triggers against every enemy who uses a skill. This effect ends if Oboro dies.",
            "energy": [
                "Genjutsu"
            ],
            "target": "all-enemy",
            "damage": 0,
            "cooldown": 1,
            "classes": [
                "Physical",
                "Instant"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "oboro_underground_ambush",
                    "duration": 1,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "invisible": true,
                        "hideTooltipFromUnitOwner": true,
                        "turnDurationAnchor": "source_turn",
                        "removeOnSourceDeath": true,
                        "onOwnerUseSkillTrigger": true,
                        "ownerUseTriggerRequiresLivingSource": true,
                        "sharedFirstTriggerUnlessSourceStatusId": "oboro_haze_clones",
                        "onOwnerUseSkillEffects": [
                            {
                                "type": "damage",
                                "amount": 20,
                                "metadata": {
                                    "skillClasses": [
                                        "Physical"
                                    ]
                                }
                            },
                            {
                                "type": "apply_status",
                                "statusId": "oboro_underground_ambush_stun",
                                "duration": 1,
                                "fresh": true,
                                "metadata": {
                                    "harmful": true,
                                    "cannotUseSkillClasses": [
                                        "physical"
                                    ],
                                    "turnDurationAnchor": "source_turn",
                                    "tooltipText": "This character cannot use Physical skills for 1 turn."
                                }
                            }
                        ],
                        "tooltipText": "The next skill this character uses triggers a 20 physical damage ambush and a 1-turn Physical skill stun."
                    }
                }
            ]
        },
        {
            "id": "oboro-exploding-kunais",
            "name": "Exploding Kunais",
            "skillimage": "https://i.imgur.com/gnjpskq.png",
            "skilldescription": "Oboro throws explosive kunai, dealing 10 physical damage to an enemy and 10 affliction damage on the following turn. During Haze Clones, this skill targets all enemies.",
            "energy": [
                "Random"
            ],
            "target": "single-enemy",
            "damage": 0,
            "cooldown": 1,
            "classes": [
                "Physical",
                "Affliction",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "target",
                    "metadata": {
                        "skillClasses": [
                            "Physical"
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "oboro_exploding_kunais_affliction",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "afflictionDamage": true,
                        "turnEndDamage": 10,
                        "turnEndTrigger": "source_turn",
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character takes 10 affliction damage on Oboro's following turn."
                    }
                }
            ]
        },
        {
            "id": "oboro-haze-clones",
            "name": "Haze Clones",
            "skillimage": "https://i.imgur.com/o0DKaNj.png",
            "skilldescription": "Oboro creates illusory clones to conceal his movements, gaining 30 destructible defense for 4 turns. During this time, Underground Ambush and Exploding Kunais are enhanced.",
            "energy": [
                "Genjutsu"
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
                    "statusId": "oboro_haze_clones",
                    "duration": 4,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "destructibleDefensePoints": 30,
                        "skillReplacements": {
                            "oboro-exploding-kunais": "oboro-exploding-kunais-haze"
                        },
                        "tooltipText": "Oboro has 30 destructible defense. Underground Ambush triggers for every enemy, and Exploding Kunais targets all enemies."
                    }
                }
            ]
        },
        {
            "id": "oboro-fleet-of-foot",
            "name": "Fleet of Foot",
            "skillimage": "https://i.imgur.com/kUC4WTS.png",
            "skilldescription": "Oboro becomes invulnerable for 1 turn.",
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
                    "statusId": "oboro_fleet_of_foot",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "Oboro is invulnerable."
                    }
                }
            ]
        },
        {
            "id": "oboro-exploding-kunais-haze",
            "name": "Exploding Kunais",
            "hiddenFromSelectionViewer": true,
            "skillimage": "https://i.imgur.com/gnjpskq.png",
            "skilldescription": "Oboro uses his haze clones as decoys while throwing explosive kunai, dealing 10 physical damage to all enemies and 10 affliction damage to each on the following turn.",
            "energy": [
                "Random"
            ],
            "target": "all-enemy",
            "damage": 0,
            "cooldown": 1,
            "classes": [
                "Physical",
                "Affliction",
                "Instant"
            ],
            "effects": [
                {
                    "type": "damage",
                    "amount": 10,
                    "scope": "all-enemy",
                    "metadata": {
                        "skillClasses": [
                            "Physical"
                        ]
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "oboro_exploding_kunais_affliction",
                    "duration": 1,
                    "scope": "all-enemy",
                    "metadata": {
                        "harmful": true,
                        "afflictionDamage": true,
                        "turnEndDamage": 10,
                        "turnEndTrigger": "source_turn",
                        "turnDurationAnchor": "source_turn",
                        "tooltipText": "This character takes 10 affliction damage on Oboro's following turn."
                    }
                }
            ]
        }
    ]
};
