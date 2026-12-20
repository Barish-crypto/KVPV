/* GENERATED from config/module-scenarios.json — do not edit by hand. */
'use strict';
const SCENARIOS={
  "version": 1,
  "defaults": {
    "commonSceneBypass": true,
    "settledReasons": [
      "cooldown",
      "backoff",
      "done",
      "finished",
      "completed",
      "three_.*dead",
      "waiting[_-]?(cycle|entry|round|cooldown|retry)",
      "infinite_cycle",
      "đã xong",
      "đã hạ",
      "đã nhận",
      "chờ \\d+",
      "hết hạn"
    ],
    "deadlineKeys": [
      "sceneHoldUntil",
      "cooldownUntil",
      "nextEntryAt",
      "nextAttempt",
      "nextRetryAt",
      "retryAt",
      "pausedUntil",
      "until",
      "nextAt"
    ],
    "deadlineMsKeys": [
      "sceneHoldInMs",
      "cooldownMs",
      "nextRetryInMs",
      "retryInMs"
    ]
  },
  "alwaysAllowed": [
    "exit",
    "same_map",
    "common_scene"
  ],
  "modules": [
    {
      "file": "23-beast-island.js",
      "global": "KVPV_BEAST_ISLAND",
      "kind": "dungeon",
      "autoHold": false,
      "states": [
        "idle",
        "active_3_bosses",
        "done_waiting_exit",
        "cooldown",
        "ready"
      ],
      "settledReasons": [
        "infinite_cycle_cooldown"
      ],
      "deadlinePaths": [
        "infiniteCycle.nextEntryAt"
      ],
      "holdOwner": "infinite_cycle_cooldown",
      "entryMaps": [
        48
      ],
      "note": "3 bosses then 3h; module itself gates re-entry"
    },
    {
      "file": "51-demon-king-recovery.js",
      "global": "KVPV_DEMON_KING_RECOVERY",
      "kind": "boss",
      "autoHold": false,
      "states": [
        "common_scene",
        "other_scene_preserved",
        "existing_owner_preserved",
        "confirming_completed_orphan",
        "waiting_exit_ack_no_retry"
      ],
      "note": "Yêu Vương orphan recovery; never holds a common map"
    },
    {
      "file": "03-daily-core.js",
      "global": "KVPV_DAILY",
      "kind": "scheduler",
      "autoHold": false,
      "states": [
        "idle",
        "job_running",
        "done",
        "waiting_schedule",
        "ready"
      ],
      "note": "Only settled job states with a future deadline hold the map"
    },
    {
      "file": "20-daily-trial.js",
      "global": "KVPV_DAILY_TRIAL",
      "kind": "stage",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "finished",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "14-eight-floor.js",
      "global": "KVPV_EIGHT_FLOOR",
      "kind": "stage",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "64-eight-chest.js",
      "global": "KVPV_EIGHT_CHEST",
      "kind": "reward",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "05-event-manager.js",
      "global": "KVPV_EVENTS9",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "05-event-manager.js",
      "global": "KVPV_EVENTS13",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "05-event-manager.js",
      "global": "KVPV_EVENTS24",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "05-event-manager.js",
      "global": "KVPV_EVENTS25",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "62-event-priority.js",
      "global": "KVPV_EVENT_PRIORITY",
      "kind": "arbitrator",
      "autoHold": false,
      "states": [
        "idle",
        "holding",
        "yielded",
        "resumed"
      ],
      "note": "Manual event holds veto stage writers, not finished cooldowns"
    },
    {
      "file": "68-festival-free.js",
      "global": "KVPV_FESTIVAL_FREE",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "70-four-worship.js",
      "global": "KVPV_FOUR_WORSHIP",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "57-free-daily-bag.js",
      "global": "KVPV_FREE_DAILY_BAG",
      "kind": "reward",
      "autoHold": false,
      "states": [
        "idle",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "89-free-daily-sign.js",
      "global": "KVPV_FREE_DAILY_SIGN",
      "kind": "reward",
      "autoHold": false,
      "states": [
        "idle",
        "signed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "48-guild-boss.js",
      "global": "KVPV_GUILD_BOSS",
      "kind": "boss",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "58-idle-daily.js",
      "global": "KVPV_IDLE_DAILY",
      "kind": "scheduler",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "88-lilian-team-rewards.js",
      "global": "KVPV_LILIAN_TEAM_REWARDS",
      "kind": "reward",
      "autoHold": false,
      "states": [
        "idle",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "67-login-streak.js",
      "global": "KVPV_LOGIN_STREAK",
      "kind": "reward",
      "autoHold": false,
      "states": [
        "idle",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "65-marry-arena.js",
      "global": "KVPV_MARRY_ARENA",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "69-marry-rewards.js",
      "global": "KVPV_MARRY_REWARDS",
      "kind": "reward",
      "autoHold": false,
      "states": [
        "idle",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "79-mathan-rage.mjs",
      "global": "KVPV_MATHAN_RAGE",
      "kind": "boss",
      "autoHold": false,
      "states": [
        "idle",
        "summoning",
        "summoned",
        "done",
        "ready"
      ]
    },
    {
      "file": "09-tq-ma-than.mjs",
      "global": "KVPV_MATHAN_SUMMON",
      "kind": "boss",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "ready"
      ]
    },
    {
      "file": "61-peak-chest.js",
      "global": "KVPV_PEAK_CHEST",
      "kind": "reward",
      "autoHold": false,
      "states": [
        "idle",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "63-peak-completion.mjs",
      "global": "KVPV_PEAK_COMPLETION",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "60-quiz-auto.mjs",
      "global": "KVPV_QUIZ_AUTO",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "25-rune-boss.mjs",
      "global": "KVPV_RUNE_BOSS",
      "kind": "boss",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "entry_backoff",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "41-season-rewards.mjs",
      "global": "KVPV_SEASON_REWARDS",
      "kind": "reward",
      "autoHold": false,
      "states": [
        "idle",
        "claimed",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "24-summon-boss.mjs",
      "global": "KVPV_SUMMON_BOSS",
      "kind": "boss",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "86-tien-duyen-dai-chien.mjs",
      "global": "KVPV_TIEN_DUYEN_DAI_CHIEN",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ],
      "deadlinePaths": [
        "entry.nextRetryInMs"
      ]
    },
    {
      "file": "86-xianfu-tasks.mjs",
      "global": "KVPV_XIANFU_TASKS",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ]
    },
    {
      "file": "87-crossserver-achievements.mjs",
      "global": "KVPV_CROSSSERVER_ACHIEVEMENTS",
      "kind": "event",
      "autoHold": false,
      "states": [
        "idle",
        "active",
        "done",
        "cooldown",
        "ready"
      ]
    }
  ],
  "scenarios": [
    {
      "name": "beast_cooldown_holds_inside_dungeon",
      "scene": "dungeon",
      "global": "KVPV_BEAST_ISLAND",
      "state": {
        "reason": "infinite_cycle_cooldown",
        "infiniteCycle": {
          "nextEntryAt": "+60000"
        }
      },
      "holdOwner": "source:KVPV_BEAST_ISLAND",
      "expectDenied": true
    },
    {
      "name": "beast_cooldown_allows_yeu_vuong_from_common",
      "scene": "common",
      "global": "KVPV_BEAST_ISLAND",
      "state": {
        "reason": "infinite_cycle_cooldown",
        "infiniteCycle": {
          "nextEntryAt": "+60000"
        }
      },
      "holdOwner": "source:KVPV_BEAST_ISLAND",
      "expectDenied": false
    },
    {
      "name": "yeu_vuong_recovery_common_scene_never_holds",
      "scene": "common",
      "global": "KVPV_DEMON_KING_RECOVERY",
      "state": {
        "reason": "common_scene"
      },
      "expectDenied": false
    },
    {
      "name": "event_backoff_holds_inside_dungeon",
      "scene": "dungeon",
      "global": "KVPV_RUNE_BOSS",
      "state": {
        "reason": "entry_backoff",
        "nextRetryAt": "+60000"
      },
      "expectDenied": true
    }
  ]
};
function deepFreeze(value){
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    for(const key of Object.keys(value))deepFreeze(value[key]);
    Object.freeze(value);
  }
  return value;
}
export function initialize(){
  const W=window;
  // Hot-reload must replace the contract: a stale scenarios object from the
  // old bundle would pin old expectations until a manual F5.
  W.KVPV_MODULE_SCENARIOS=deepFreeze(SCENARIOS);
}
export const api=Object.freeze({get KVPV_MODULE_SCENARIOS(){return globalThis.KVPV_MODULE_SCENARIOS;}});
