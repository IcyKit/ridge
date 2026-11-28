# RIDGE product requirements

RIDGE is a Russian-language training journal for an athlete combining climbing and general physical preparation. It supports isolated user accounts. Account creation is administrative by default.

## Workflows

| Area | MVP behavior |
| --- | --- |
| Dashboard | Today's local date, weekly activity, summary, recent sessions, active workout continuation, quick start, recovery shortcut |
| History | Calendar and list, date and type filters, detail, editing, duplication to a fresh draft, confirmed deletion |
| Strength | Start, save draft, finish, edit completed sessions. Search and create exercises, reorder them, add exercise and set notes, duplicate or remove sets, and see previous measurements. Render metrics from exercise configuration. |
| Climbing | Gym or outdoor location, route name or color, grading system and grade, discipline, attempt number, outcome and style. Session observations, coach feedback, optional fear and finger/forearm fatigue. Historical sessions can omit attempts. |
| Cardio and outdoor | Treadmill walking, running, cycling, hiking, swimming, kayaking, and other. Optional duration, speed, distance, pace, incline with unit, elevation, heart rate, notes, and backpack weight for hiking. Support cardio segments in strength workouts. |
| Recovery | One quick check-in per local day, including optional sleep, fatigue, soreness, fingers, mood and notes. Show trends without medical conclusions. |
| Body metrics | Dated weight and optional waist and notes, with creation, editing, deletion and trends. |
| Analytics | Completed training counts and duration, frequency, streak and distribution. Exercise-specific history, working sets, applicable records, and meaningful external-load volume. Climbing success and progression partitioned by discipline and grading system. Cardio, recovery and body history. Show gaps and empty states. |
| Settings | Profile, IANA timezone, light/dark theme, JSON and related CSV exports, logout. |

## Product rules

Unknown duration or load is null. Equal performances on both sides can use one row, and different performances can use paired rows under one logical set number. Count paired rows once. Explicitly label external load and incline unit. Calculate a pace only when duration and positive distance are known. Show recorded training duration separately from segment duration. Historical notes and uncommon metrics must remain editable.

The installed app should cache its shell and the last exercise catalog to continue a workout offline, restore its draft after reload, and explicitly sync a stable client ID when connected. Failed or conflicting saves preserve the local draft. A clock or aggregate revision must not silently overwrite a newer server record.

## Visual review

Stage 0 compares Alpine Editorial, Performance Lab, Expedition Journal, Session First, and Training Ledger using the same screens and sample records. The review evaluates recording speed, legibility at a glance, recovery entry, and finding a past workout. Product owner approval is required before production. The brand line is “TRAIN. CLIMB. RECOVER.”

## Exclusions

AI services, native and watch apps, Apple Health, social features, leaderboards, payments, GPS, GPX, coach marketplace, PDF, and readiness algorithms are outside the MVP.
