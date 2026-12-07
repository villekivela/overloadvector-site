---
title: Coaching with Claude
description: Check-ins with your own Claude API key, or Claude through the Overload Vector connector.
---

A sore wrist, a short evening, a hotel gym. When you can't train as planned, Claude reads your
program and your recent training, then proposes one of:

- **A Change** to your program, for a few days or for good.
- **A workout** for today, outside the program.
- **A new program.**
- A plain answer, when the plan can stay as it is.

**Nothing changes until you accept it.** You see the difference first, and you can revert an accepted
Change later.

There are two ways to use Claude. Both are optional, and logging, programs and progression work
without either.

| | Your own API key | The connector |
| --- | --- | --- |
| Where you talk to Claude | In Overload Vector's **Coach** tab | In the Claude app or on claude.ai |
| You need | An Anthropic API key | A Claude account |
| Who you pay | Anthropic, for what you use | Your Claude plan |
| Your training goes | From the phone to Anthropic, when you check in | To your Overload Vector account, which Claude reads |

The [privacy policy](/privacy/) lists what is sent.

## Check-ins with your own key

1. Create an API key in the [Claude Console](https://console.anthropic.com/), and set a monthly
   spend limit there.
2. In Overload Vector, open **Settings → Claude key**, paste the key and save. The app checks the
   key, then stores it encrypted on your phone. It is never in a backup.
3. Open **Coach** and pick what's going on: **Something hurts**, **Short on time**, **Different gym
   or none**, **Tired or slept badly**, **Change my program**, **Build me a workout**, **New
   program** or **Something else**.

Claude asks a few short questions, one on each screen. Tap an answer or type your own. Then review
what it proposes, and accept it, ask for changes or drop it.

<div class="shots">

![The Coach tab asking what's going on](../../../assets/shots/shot-check-in-dark.png)
![An example Change for review: the new sets beside the old, with Accept and Ask for changes](../../../assets/shots/shot-change-dark.png)

</div>

For a **New program** you can attach a spreadsheet (`.xlsx` or `.csv`), a PDF or a photo of a program
you have, and Claude turns it into one you can run.

Settings shows what the month's check-ins have cost, as an estimate. **Remove** forgets the key.

## The connector

You talk to Claude in the Claude app, and its proposals appear in Overload Vector.

1. In Overload Vector, open **Settings → Connect Claude**. Read what will be copied, type your email
   address under it, tap **Agree** and sign in. If you installed the app from Google Play, this
   makes your Overload Vector account, with no invite. Otherwise, use the address you were
   invited with. On the sign-in page your address is filled in: enter the code mailed to it. With a
   Gmail address you can sign in with Google instead and reach the same account, if you typed it
   the way Google writes it, dots and all. With any other address, always use the code: Google
   can't sign you in to it.
2. Tap **Add to Claude**. It opens Claude's dialog for adding a custom connector, with the server
   address `https://mcp.overloadvector.com/mcp` filled in. Keep the other settings as they are and
   add it.
3. When Claude asks you to sign in, a page headed **Sign in to Overload Vector** opens. Choose
   **Continue with Google** or **Sign in with an emailed code**, the way you signed in to the app.
   For a code, type your address on the next page, all in lowercase. Connect Claude in the app first:
   it's what makes your account.
4. Ask Claude about your training. Once you're connected, Settings lists these to start from, and a
   tap copies one:
   - "Use Overload Vector to check in on my week and tell me whether anything should change."
   - "Use Overload Vector to propose a workout for today based on my recent sessions."
   - "Use Overload Vector to chart my bench press progress over the last 6 months."
   - "Use Overload Vector to propose a new program. Ask me what you need first."

   Starting with "Use Overload Vector to" tells Claude to look at your training. What Claude
   proposes changes nothing until you accept it in the app.

<div class="shots part">

![Connect Claude asking you to agree before anything is copied](../../../assets/shots/shot-connect-dark.png)

</div>

A proposal shows on **Today** as a card the next time you open the app. Tap **Review**, then accept
or decline. A proposal you leave alone expires after 30 days.

Your phone copies new training to the account after each session and when you open the app. Claude
can read the copy and propose. It can't change anything in your app.

- **Disconnect** stops the copying. The copy stays.
- **Delete my account data**, in Settings, deletes the copy, any waiting proposals and your Overload
  Vector account. The training on your phone stays. Also remove Overload Vector from Claude's
  connectors. Without the app, [ask by email](/privacy/#delete-your-account).

The app asks you to sign in again after a year, and Claude after 90 days.

If signing in with Google fails, the Google account you chose has no Overload Vector account yet.
Connect Claude in the app with that address first, or sign in with the code mailed to the address
you typed there. Still stuck? [Write to support](/contact/).

## The coach line

When your log shows a pattern, such as a lift that hasn't moved in three sessions or a day you keep
missing, Today shows one line about it with **Check in**. It needs no key to show, and it changes
nothing by itself.

## Your training style

**Settings → Training style** holds how you like to train: your goal, weekly sets per muscle,
effort, rep ranges, the principles you follow and, if you like, your age band and any aches. New
programs and every check-in follow it.

Claude can be wrong, and nothing it says is medical advice. For pain that doesn't pass, see a doctor
or physio.
