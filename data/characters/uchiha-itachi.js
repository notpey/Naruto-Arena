module.exports = {
    "id": "uchiha-itachi",
    "characterId": "uchiha-itachi",
    "name": "Uchiha Itachi",
    "facePicture": "https://i.imgur.com/KOjV2Qf.png",
    "characterdeescription": "The only other surviving Uchiha, Itachi is a master of doujutsu, an S-Rank missing nin, and a member of Akatsuki, having been partnered with Hoshigaki Kisame. Despite being powerful, Itachi is slowly going blind, making his abilities weaker, but when Itachi activates his Sharingan he becomes an unstoppable force of pure power.",
    "skills": [
        {
            "id": "uchiha-itachi-mangekyo-sharingan",
            "name": "Mangekyo Sharingan",
            "skillimage": "https://i.imgur.com/5jjNw5f.png",
            "skilldescription": "Itachi activates Counter-Genjutsu. The specific chakra for it will be what he paid as this skill's cost.",
            "energy": [
                "Random"
            ],
            "target": "self",
            "cooldown": 4,
            "classes": [
                "Strategic",
                "Instant",
                "Unique"
            ],
            "effects": []
        },
        {
            "id": "uchiha-itachi-amaterasu",
            "name": "Amaterasu",
            "skillimage": "https://i.imgur.com/XbFWWxp.png",
            "skilldescription": "Itachi deals 15 affliction damage to an enemy permanently. Itachi also takes 5 affliction damage when he uses this skill. This skill will end if used on a new enemy or if Itachi dies.",
            "energy": [
                "Ninjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 0,
            "classes": [
                "Affliction",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "uchiha_itachi_amaterasu_damageovertime",
                    "duration": 99,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "turnEndTrigger": "source_turn",
                        "tooltipText": "This character takes 15 affliction damage each turn.",
                        "turnEndDamage": 15,
                        "afflictionDamage": true,
                        "triggerOnApply": true,
                        "removeOnSourceDeath": true,
                        "uniqueEnemyMarkFromSource": true
                    }
                },
                {
                    "type": "damage",
                    "amount": 5,
                    "scope": "self",
                    "metadata": {
                        "afflictionDamage": true,
                        "exactSelfDamage": true
                    }
                }
            ],
            "targetCondition": {
                "notAffectedByThisSkill": true
            }
        },
        {
            "id": "uchiha-itachi-tsukuyomi",
            "name": "Tsukuyomi",
            "skillimage": "https://i.imgur.com/EmcZEZB.png",
            "skilldescription": "Itachi stuns an enemy for 3 turns. Itachi also takes 5 affliction* damage when he uses this skill",
            "energy": [
                "Genjutsu",
                "Genjutsu"
            ],
            "target": "single-enemy",
            "cooldown": 5,
            "classes": [
                "Chakra",
                "Affliction*",
                "Instant",
                "Unique"
            ],
            "effects": [
                {
                    "type": "apply_status",
                    "statusId": "uchiha_itachi_tsukuyomi_stun",
                    "duration": 3,
                    "scope": "target",
                    "metadata": {
                        "harmful": true,
                        "turnDurationAnchor": "source_turn",
                        "cannotUseSkills": true,
                        "tooltipText": "This character is stunned."
                    }
                },
                {
                    "type": "damage",
                    "amount": 5,
                    "scope": "self",
                    "metadata": {
                        "afflictionDamage": true,
                        "exactSelfDamage": true
                    }
                }
            ]
        },
        {
            "id": "uchiha-itachi-sharingan-insight",
            "name": "Sharingan Insight",
            "skillimage": "https://i.imgur.com/u3zgHCh.png",
            "skilldescription": "Itachi becomes invulnerable for 1 turn.",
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
                    "statusId": "uchiha_itachi_sharingan_insight_invulnerable",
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
        "name": "Counter-Genjutsu",
        "icon": "https://www.animehistory.org/uploads/screencaps/naruto-episode-081-return-of-the-morning-mist/cap_18-48_b75f.jpg",
        "description": "When active, the first enemy skill that costs a specific Chakra used on Itachi will be reflected back to its caster. This passive is invisible to the enemy and is permanent, until it renews. If a skill is reflected this skill ends and Itachi takes 5 affliction damage."
    },
    "requiredMissionId": "s-rank-criminal-itachi"
};
