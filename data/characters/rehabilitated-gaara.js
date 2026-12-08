module.exports = {
    "id": "rehabilitated-gaara",
    "characterId": "rehabilitated-gaara",
    "name": "Rehabilitated Gaara",
    "facePicture": "https://i.imgur.com/bF8DLyH.png",
    "characterdeescription": "After his fateful encounter with Naruto, Gaara has left behind his murderous ways, and has instead rehabilitated. Gaara has honed his abilities to shape and craft his sand, allowing him to create giant waves of sand or quicksand traps.",
    "skills": [
        {
            "id": "rehabilitated-gaara-quicksand-waterfall",
            "name": "Quicksand Waterfall Flow",
            "skillimage": "https://www.animehistory.org/uploads/screencaps/naruto-episode-126-showdown-gaara-vs-kimimaro_/cap_11-15_fed5.jpg",
            "skilldescription": "Gaara floods the battlefield with sand, marking all enemies for 1 turn. During this time, their skills cost 1 additional random chakra and they take 10 additional damage from Gaara's skills.",
            "energy": [
                "Ninjutsu"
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
                    "statusId": "rehabilitated_gaara_quicksand_waterfall_costmore",
                    "duration": 1,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "randomCostIncrease": 1,
                        "tooltipText": "This character's skills cost 1 additional random chakra, and this character takes 10 more damage from Rehabilitated Gaara's skills.",
                        "bonusDamageFromSourceSkillsFlat": 10,
                        "bonusDamageFromSourceCharacterId": "rehabilitated-gaara"
                    }
                }
            ],
            "actorCondition": {
                "missingStatusId": "rehabilitated_gaara_sand_mastery_reduction"
            }
        },
        {
            "id": "rehabilitated-gaara-desert-imperial-funeral",
            "name": "Desert Imperial Funeral",
            "skillimage": "https://i.imgur.com/hQJ3C1u.png",
            "skilldescription": "Gaara compresses the sand surrounding all enemies affected by Quicksand Waterfall Flow, destroying their destructible defense and dealing 35 piercing physical damage to them. This skill cannot be countered or reflected, and ignores invulnerability.",
            "energy": [
                "Bloodline",
                "Ninjutsu"
            ],
            "target": "all-enemy",
            "cooldown": 0,
            "classes": [
                "Physical",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "destroy_destructible_defense",
                    "scope": "target"
                },
                {
                    "type": "damage",
                    "amount": 35,
                    "scope": "target",
                    "metadata": {
                        "ignoreDamageReduction": true
                    }
                }
            ],
            "targetCondition": {
                "statusIdsAny": [
                    "rehabilitated_gaara_quicksand_waterfall_costmore"
                ]
            },
            "actorCondition": {
                "missingStatusId": "rehabilitated_gaara_sand_mastery_reduction"
            },
            "cannotBeCountered": true,
            "ignoreInvulnerability": true
        },
        {
            "id": "rehabilitated-gaara-sand-mastery",
            "name": "Sand Mastery",
            "skillimage": "https://i.imgur.com/HnlTxDp.png",
            "skilldescription": "Gaara assails an enemy with sand, dealing 15 physical damage each turn for 3 turns. During this time, Gaara gains 15 damage reduction that piercing damage cannot ignore and cannot use other skills. This effect ends if Gaara dies.",
            "energy": [
                "Bloodline",
                "Random"
            ],
            "target": "single-enemy",
            "cooldown": 4,
            "classes": [
                "Physical",
                "Action"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "rehabilitated_gaara_sand_mastery_damageovertime",
                    "duration": 3,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "triggerOnApply": true,
                        "tooltipText": "This character takes 15 physical damage each turn.",
                        "turnEndDamage": 15,
                        "turnEndSkillClasses": [
                            "Physical"
                        ],
                        "removeOnSourceDeath": true,
                        "ongoingClass": "action"
                    }
                },
                {
                    "type": "apply_status",
                    "statusId": "rehabilitated_gaara_sand_mastery_reduction",
                    "duration": 3,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "tooltipText": "This character has 15 damage reduction that piercing damage cannot ignore.",
                        "unpierceableDamageReductionFlat": 15,
                        "ongoingClass": "action"
                    }
                }
            ]
        },
        {
            "id": "rehabilitated-gaara-enriched-sand-defense",
            "name": "Enriched Sand Defense",
            "skillimage": "https://i.imgur.com/UX27vmF.png",
            "skilldescription": "Rehabilitated Gaara becomes invulnerable for 1 turn.",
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
                    "statusId": "rehabilitated_gaara_enriched_sand_defense_invulnerable",
                    "duration": 1,
                    "scope": "self",
                    "metadata": {
                        "helpful": true,
                        "invulnerable": true,
                        "tooltipText": "This character is invulnerable."
                    }
                }
            ],
            "actorCondition": {
                "missingStatusId": "rehabilitated_gaara_sand_mastery_reduction"
            }
        }
    ],
    "passive": {
        "name": "Sand Cleanse",
        "icon": "https://i.imgur.com/dM5DEis.png",
        "description": "Gaara can use skills affected by stuns, but those skills cost 1 additional random chakra. This cost increase does not stack and does not bypass stuns that cannot be ignored."
    },
    "startStatuses": [
        {
            "statusId": "rehabilitated_gaara_sand_cleanse_stuns",
            "duration": 99,
            "metadata": {
                "helpful": true,
                "permanent": true,
                "cannotBeCleansed": true,
                "fromPassive": true,
                "hideTooltip": true,
                "stunsBecomeRandomCost": 1
            }
        }
    ],
    "requiredMissionId": "the-redemption-of-gaara"
};
