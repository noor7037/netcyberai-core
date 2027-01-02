# Moving to the real database: your page

For Noor. It starts when a school says yes, and is finished at least a week before the first child is added. Everything
not on this page is done by the build lead. The full plan is `docs/56_PRODUCTION_MOVE_PLAN.md`.

**Never paste a password, key or token into the chat.** You type each one yourself, where this page says.

## Part 1. Getting ready (any day; the live site keeps working)

| | You do | Why it has to be you |
|---|---|---|
| 1 | Read the exact price in the chat and say yes or no | It is your money |
| 2 | On supabase.com: **New organisation**, plan **Pro**, your card | Payment |
| 3 | A browser page opens by itself: press **Approve** | It is your account |
| | *The build lead now makes the project and builds the database, and tells you when to go on* | |
| 4 | New project, **Authentication → Emails → SMTP**: type the Resend key | A secret |
| 5 | New project, **SQL editor**: one line, given to you that day, with a password you make up. Save it in your password manager | A secret |

Then the build lead copies the content, checks everything, and tells you when it is ready.

## Part 2. The switch (a quiet evening; sign-in is off for about 10 minutes, the websites stay up)

1. Say **go**.
2. On vercel.com, **netcyberai-core → Settings → Environment Variables**. For the first three, open the entry, untick
   **Production**, save, then add a new one for **Production** only. Never delete an entry.

   | Entry | New value, from the new Supabase project |
   |---|---|
   | `DATABASE_URL` | The transaction pooler address (port 6543), with your password from step 5 |
   | `NEXT_PUBLIC_SUPABASE_URL` | The project's address |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | The service key. This one is for Production only already: change it |

   **Change nothing else there**, and change no password in the old project.
3. Say **done**. The build lead checks the values' shape, then restarts the site.

## Part 3. Try it together

The build lead has a list that turns from WAITING to ok as you do each thing:

1. New project, **Authentication → Users → Add user**: your email and a new password. Say so in the chat.
2. Sign in at www.netcyberai.com/login and set up the authenticator app again.
3. In Control, open **TopperRoot → Who can join** and invite a second email of yours.
4. With that email, sign up as a parent in the Family app and add a child.
5. As that child: ask the tutor one question, send it one photo, and make one live call.
6. In Control, open **WhatsApp account** and press **Test the connection**.

Your AI keys and the WhatsApp tokens move by themselves, still locked. You do not type them again.

## If something goes wrong

The build lead says so, and you put the four entries back: tick **Production** again on the old three, delete the new
three, and put the old service key back. The site is as it was within minutes. This is possible until the first real
family signs up. If the build lead asks, also switch WhatsApp on again: Control, **WhatsApp account**.

## Before the day, one answer

Which of the six website enquiries are from real people? Only those go across.
