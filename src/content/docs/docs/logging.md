---
title: Logging a session
description: Sets, reps in reserve, warm-ups, rest, techniques, swaps and notes during a session.
---

Every tap is saved at once. Leave the app, lock the phone or restart it, and the session is where
you left it.

## Start

Tap **Start session** on Today. With more than one gym, pick the one you're at. The app suggests
your usual gym for that day. If the gym lacks something the day needs, the sheet lists a swap for
this session only.

## The widget

Add **Next session** from your launcher's widgets to see the next day on your home screen. It shows
the day, its date and the program week, or **Today** when the day is planned for today. Tap it to
open Today on that day. While a session runs, the widget shows the session, and a tap takes you back
to it.

## The set table

One exercise shows at a time. Each set is a row with **kg** or lb, **reps**, **RIR** and a check.

<div class="shots">

![The set table with one set logged, the rest timer at the top and the number pad below](../../../assets/shots/shot-logging-dark.png)

</div>

- **Weight** comes filled in with the app's [suggestion](/docs/progression/). You can change it.
- **Reps** start empty. The cell shows the target, such as `6–8`.
- **RIR**, reps in reserve, is how many more reps you could have done. `0` is to failure and `2` means
  two left. It starts at the target. You can clear it, but a set without it doesn't move your suggestions.
- **The check** logs the set and starts your rest. A set done as planned is one tap once its reps
  are in.

Type on the number pad. If a weight looks like a typo, such as ten times the last set or one your
equipment can't make, the app asks first. Pick a suggested weight, or tap the check again to keep
yours.

To fix a logged set, tap it, change it and tap the check. Tap an unlogged set's number to remove it
or change its target. **Add set** adds one.

## Partial reps

Press **P** on the pad to split the reps cell, with full reps on the left and partials on the right.
The app records partials, but they don't count towards your estimates.

## Warm-ups

The app writes warm-up sets from your first work set's weight, rounded to what your equipment can
load. They are marked **W**, are optional and never count as training volume. For barbells and
plate-loaded machines, the pad also shows the plates for each side.

## Rest

Rest starts when you log a set and runs at the top of the screen. Tap it to add or take off 15
seconds, or to end it. When rest is over the phone vibrates, also with the screen off, and a
notification shows the next set. Allow notifications to see it on the lock screen.

When the next set already has its weight, the notification offers **Done**, which says what it logs,
such as **Done · 100 kg × 8 @ 2**: the weight, the top of the rep range and the target RIR. Tap it
on the lock screen, without unlocking, and the set is logged as if you had tapped ✓ in the app, and
the next rest starts. To log anything else, such as fewer reps, open the app. A set logged by mistake
is taken back with its check in the app. The notification stays until you log the next set.

Android may hold the buzz back while the phone sleeps. To stop that, open the app's **Settings**,
tap **Alarms & reminders** and allow exact alarms. The row shows only while they are off.

There's no rest between the two exercises of a superset, before a drop, or after an exercise's last
set.

## Moving between exercises

Swipe sideways, or tap the handle at the right edge, to open the exercise rail. It lists the
session's exercises with a dot for each set.

- **Tap** an exercise to do it now. The one you skipped comes back afterwards.
- **Hold and drag** to change the order for this session.

<div class="shots">

![The exercise rail open at the right edge, with a dot for each set](../../../assets/shots/shot-exercises-dark.png)
![An exercise's details: the mannequin doing a barbell bench press, the muscles it works, a note on technique and the setup cues](../../../assets/shots/shot-exercise-dark.png)

</div>

Tap an exercise's name for its details, in two tabs. **How to** shows how the movement looks, the
muscles it works, the machine and gym, the program's note, the technique note with its cues
(**Setup**, **The rep** and **Common mistakes**) and **Search technique videos** (or your own video,
once you add its link in the exercise library). **History** has your goal or trend and the sessions
you've done it in. The **⋮** beside the name has **Swap** and **Remove** while nothing is logged on
it.

An exercise on an adjustable bench has a **Bench** row above its sets. Tap it, then lay the phone on
the backrest to read the angle, or type it.

The first time you do a machine exercise at a gym, the app asks
[**Which machine?**](/docs/gyms/#which-machine) and remembers your answer.

## Intensity techniques

A set can carry one technique. It comes from the program, or you pick it by tapping the set's
number.

| Technique | What you log |
| --- | --- |
| Drop set | Weight and reps for each drop. The app works out the drop weights |
| Myo-reps | The activation set, then reps for each mini-set, until one misses its target |
| Lengthened partials | Full reps, then as many partials as you can |
| Iso hold | Seconds held, with a timer, in the stretch or the contraction |
| To failure | The set, at 0 RIR |

## Changing today's plan

Add, remove, reorder or swap exercises and sets, for this session only. Add an exercise from the
**⋮** menu at the top.

In a program's session, **Save changes** in the **⋮** of an exercise's details keeps some changes
for the rest of the block, once you accept what it shows. It keeps a swap, the number of sets, an
RIR change shared by every set, and an exercise you added and logged. Rep targets, techniques and
the order stay in the session.

**Remove** asks whether to remove the exercise for this session or the rest of the block.

## Notes

Write a note on an exercise or on the whole session, such as "elbow twinged on the last set".

- **On an exercise**, tap the note symbol at the end of its name. The note shows under the name,
  three lines at most; tap it for the whole note.
  The next time you do that exercise, it shows there as **Last time: …** and in the **Last time**
  sheet, until you write a new one.
- **On the session**, tap **Session note** in the **⋮** at the top, beside **Finish session** once
  every set is logged, or on the summary after you finish.

Closing a note keeps what you typed. Clear it to take the note off. To change a note later, open the
session in **Progress → Sessions**.

Your notes go with your training when you [coach with Claude](/docs/coaching/): to Anthropic when
you check in with your key, and to your Overload Vector account while Claude is connected. Claude
reads them as your own words, so a note about pain is a reason to swap the exercise, and it's told
up to 300 characters of each. [**Export backup**](/docs/backups/) keeps them.

## Finish

When every planned set is logged, tap **Finish session**. To finish early, use **⋮**. The summary
lists any [records](/docs/progression/#goals-and-records). A session with nothing logged is dropped.

## Without a program

**Start session** also works with no program, or beside one as **Ad-hoc session**. Add exercises
from the library. Each starts with one set.

## Afterwards

The **Progress** tab shows your sets per muscle each week, each exercise's trend, your lift goals
and your bodyweight. Estimates appear after a few logged sessions. Its second view, **Sessions**,
lists your finished sessions. Open one to correct a mistyped set, and your suggestions follow.
