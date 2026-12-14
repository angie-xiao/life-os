# iPhone → Life OS: nightly health sync

Every night at 11 PM your iPhone runs a Shortcut. It reads last night's sleep (from Sleep Cycle, via Apple Health), today's exercise minutes and your latest cardio fitness from Apple Health. It then saves them as one small file in your private `life-os-data` repo:

```
data/phone/2026-12-13-2300.json
{"date":"2026-12-13","sleep":"7.2","bed":"23:41","wake":"07:05","active":"52","vo2":"37.1"}
```

When the app opens, it reads the last 2 weeks of these files and fills in any empty health fields. Anything you type in the app always wins.

---

## 1. Create a GitHub token (once)

github.com → Settings → Developer settings → **Fine-grained tokens** → Generate new token

- **Name:** Life OS
- **Expiration:** 1 year (put a reminder in your calendar to renew it)
- **Repository access:** Only select repositories → `life-os-data`
- **Permissions → Repository → Contents:** Read and write

Copy the token (it starts with `github_pat_`). Use it in the Shortcut below, and paste it into the app once on each device.

## 2. Turn on Sleep Cycle → Apple Health

Sleep Cycle → Settings → Apple Health → turn it on, so your sleep is saved to Health.

## 3. Build the Shortcut "Life OS sync"

Shortcuts app → **+** → add these actions in order. Menu labels can differ slightly between iOS versions.

**Date**
1. **Date** (Current Date) → **Format Date**: Custom, `yyyy-MM-dd`. Rename the result to **Day**.
2. **Format Date** on Current Date again: Custom, `HHmm`. Rename it to **Stamp**.

**Sleep** (the night that ended this morning)

3. **Find Health Samples** where
   - Type is *Sleep Analysis*
   - End Date *is today*
   - Value *is not* In Bed
   - Value *is not* Awake

   Sort by *Start Date*, *Oldest First*.
4. **Get Item from List** → *First Item* → **Get Details of Health Sample** → *Start Date* → **Format Date** custom `HH:mm` → rename to **Bed**.
5. **Get Item from List** (from the step 3 samples) → *Last Item* → **Get Details** → *End Date* → **Format Date** `HH:mm` → rename to **Wake**.
6. **Repeat with Each** (step 3 samples):
   - **Get Details of Health Sample** → *Start Date*
   - **Get Details of Health Sample** → *End Date* (of the same *Repeat Item*)
   - **Get Time Between Dates**: from Start Date to End Date, in *Minutes*
   - **Add to Variable**: `Mins`
7. After the repeat: **Calculate Statistics** → *Sum* of `Mins` → **Calculate** `÷ 60` → **Round Number** → *Tenths*. Rename it to **Sleep**.

**Exercise minutes**

8. **Find Health Samples**: Type *Exercise Minutes*, Start Date *is today* → **Calculate Statistics** → *Sum*. Rename it to **Active**.

**Cardio fitness** (optional)

9. **Find Health Samples**: Type *Cardio Fitness*, sort *Start Date* *Latest First*, Limit *1* → **Get Details** → *Value*. Rename it to **Cardio**.

**Send to GitHub**

10. **Text** – type this and tap in the variables where the names are:
    ```
    {"date":"Day","sleep":"Sleep","bed":"Bed","wake":"Wake","active":"Active","vo2":"Cardio"}
    ```
11. **Base64 Encode** the Text. Set Line Breaks to *None*.
12. **Text**:
    ```
    {"message":"Phone sync Day","content":"Base64 Encoded"}
    ```
13. **Get Contents of URL**
    - URL: `https://api.github.com/repos/angie-xiao/life-os-data/contents/data/phone/Day-Stamp.json`
    - Method: **PUT**
    - Headers:
      - `Authorization` → `Bearer github_pat_…` (your token)
      - `Accept` → `application/vnd.github+json`
      - `Content-Type` → `application/json`
    - Request Body: **File** → choose the step 12 Text

Tap ▶ to test it. A new file should appear in `life-os-data/data/phone/`. If you get a 404, check the token can see `life-os-data`. If you get a 401, the token is wrong or has expired.

## 4. Make it automatic

Shortcuts → **Automation** → **+** → **Time of Day**
- 11:00 PM, Daily
- **Run Immediately**, and turn **Notify When Run** off
- Action: *Run Shortcut* → Life OS sync

11 PM means the day's exercise minutes are in, and last night's sleep is logged on the day you woke up, which is how the app shows it.

## Notes

- If a night is missing (phone off, Sleep Cycle not run), nothing breaks. Type that day into the app's *Log a day* panel.
- Fields that are 0 or blank are ignored, so the phone never blanks out something you typed.
- To add weight from a smart scale later: add a step that finds the latest *Weight* sample, then add `"weight":"…"` to the step 10 text. The app already reads it.
