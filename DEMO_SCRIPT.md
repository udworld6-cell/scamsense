# ScamSense demo video script

**Target length:** 2:30–2:50 minutes. **Voiceover:** English. **Format:** vertical or square phone recording + screen capture, or a single phone screen recording with a voiceover added later.

**First line (say it exactly):** "Hi, I am Udipta Patgiri, High School student."

**Before you record**

- Run the app on a phone: open the live app at `https://udworld6-cell.github.io/scamsense/`, or open `http://<your-computer-ip>:8000` after `python -m http.server 8000`. Add it to the home screen once so the icon shows.
- Set the app language to **English** and clear the history, so the screen starts clean.
- Have a second phone or a notes app open with the scam SMS to paste.
- Increase phone text size a little. Record in good light. Keep the phone steady.

---

## Scene 1 — Opening (0:00–0:10)

**On screen:** A clean title card: "ScamSense — Check a message before you act" with the shield icon. Then cut to you on camera or to the phone home screen with the ScamSense icon.

**Voiceover:**
"Hi, I am Udipta Patgiri, High School student. Every day, someone in India loses money to a fake SMS. I built ScamSense to help families check a message in seconds."

---

## Scene 2 — The problem (0:10–0:32)

**On screen:** Quick cuts of three real-style fake messages on a phone (blur or change the sender names): a UPI refund SMS, a "your account will be blocked, update KYC" SMS, and a "work from home, earn 3000 per day" message. Add simple captions: "Send Re 1 for refund?" / "KYC link?" / "Job with a fee?"

**Voiceover:**
"Look at these. A refund that asks you to pay first. A KYC link that says your account will be blocked tonight. A job that asks for a registration fee. My parents, my grandparents and my classmates get messages like these every week. Most of us cannot tell which ones are fake. One wrong tap can empty a bank account or share an OTP with a stranger."

---

## Scene 3 — Meet ScamSense (0:32–0:48)

**On screen:** Open the ScamSense app on the phone. Show the home screen with the text box and the example list.

**Voiceover:**
"This is ScamSense. A free web app that runs on any phone. Paste a message, press check, and it tells you in simple words how risky it is. It speaks English and Hinglish. It needs no login, no install and no internet after the first load. And your message never leaves your phone."

---

## Scene 4 — Live demo: a real scam SMS (0:48–1:38)

**On screen:** Paste a Hinglish scam message into the box, for example:

> "Dear customer, your SBI account will be blocked today. Update your KYC immediately by clicking http://sbi-kyc-update.xyz/login"

Press **Check message**. Scroll slowly through the result: the red **100/100** ring, the **High Risk** badge, the bar, the breakdown line "AI model: 62/100 · Scam signs: +42", the reasons list, and the "What to do now" box. Hold on the reasons long enough to read them.

**Voiceover:**
"Let me paste a scam SMS. It says my SBI account will be blocked today and asks me to click a KYC link. I press check. ScamSense gives it 100 out of 100. High Risk. The AI model says these words look like a scam. The rules found three more things: the link is a fake look-alike website, it talks about blocking my account, and it creates urgency. And here is the best part. It does not just say 'danger'. It tells me exactly what to do: do not click the link, close the message, and open the official app instead."

**On screen:** Tap the **Hinglish** toggle. The whole screen changes to Hinglish. Tap the **OTP call** example. Show the Hinglish reasons and advice.

**Voiceover:**
"One tap on Hinglish, and the same check is explained in the language my family speaks at home. Let me try a scam call message. It asks for my OTP. ScamSense gives it 79 out of 100 and says: never share your OTP, PIN or CVV. Real bank staff never ask for it."

---

## Scene 5 — A normal message stays safe (1:38–1:56)

**On screen:** Press **Clear**. Tap the **Bank balance alert** example. Result: green **Safe**, 2/100, reason "The AI model found this text looks like normal messages", advice to never share OTP or PIN. Then quickly tap **Delivery update** and **A friend's message**, showing Safe each time. Switch back to English.

**Voiceover:**
"But a good checker must not scare people for no reason. Here is my real bank balance SMS. Safe, two out of one hundred. The app knows that a debit alert that says 'not you, call the helpline' is normal, because it saw thousands of examples like this in training. The delivery update and my friend's message also come out safe."

---

## Scene 6 — History and examples (1:56–2:08)

**On screen:** Scroll down to **Recent checks**. Show the three saved checks. Tap **Clear history** and show the list disappear. Scroll back up to **Try an example**.

**Voiceover:**
"Every check is saved only in this browser, so I can look at it again later. I can clear it with one tap. And for anyone who wants to test it fast, there are eight ready examples: five scams and three normal messages. Tap, and it checks."

---

## Scene 7 — How the model works (2:08–2:32)

**On screen:** Open the **How it works** tab. Show the five steps and the stat cards (384 training messages, 98.7% accuracy, 96.9% five-fold cross-check, 62 KB model, 2700 AI features). Then switch the phone to airplane mode, reopen the app from the home screen, and check one example offline.

**Voiceover:**
"Here is how it works, in one line. A text classifier trained in Python with scikit-learn reads the words and letter patterns of the message, and gives a scam probability. Simple rules add points for clear tricks like an OTP ask or a fake link. The final score is 65 percent model plus rule points. The trained weights are only 62 kilobytes. I exported them to a JSON file, and the browser does the same maths in plain JavaScript. That is why it still works in airplane mode. On 384 Indian messages, the model got 98.7 percent right on messages it had never seen. And the tests check that JavaScript and Python give the same answer."

---

## Scene 8 — Why it matters for India (2:32–2:44)

**On screen:** Cut to a simple full-screen graphic with three lines: "No install. No login. No data used. Works offline." Then the ScamSense shield and name.

**Voiceover:**
"India has more than a billion phone users, and scams reach all of us. ScamSense is free, works on a cheap phone, needs no data, and explains itself in Hinglish. I want my grandmother to be able to use it."

---

## Scene 9 — What's next and close (2:44–2:52)

**On screen:** Back to you on camera or the app home screen. End card: "ScamSense — try it at udworld6-cell.github.io/scamsense" with the QR code of the app URL if you have one.

**Voiceover:**
"Next, I want to train on real reported SMS in more Indian languages, add a home screen widget, and let people report new scams. Thank you for watching. ScamSense: check a message before you act."

---

## Quick timing sheet

| Scene | Time | Content |
| --- | --- | --- |
| 1 | 0:00–0:10 | Opening, exact first line |
| 2 | 0:10–0:32 | Problem: three fake messages |
| 3 | 0:32–0:48 | Meet ScamSense |
| 4 | 0:48–1:38 | Live scam demo + Hinglish + OTP scam |
| 5 | 1:38–1:56 | Normal messages stay Safe |
| 6 | 1:56–2:08 | History and example gallery |
| 7 | 2:08–2:32 | How the model works + offline check |
| 8 | 2:32–2:44 | Why it matters for India |
| 9 | 2:44–2:52 | What's next + close |

**Recording tips**

- Record the phone screen first, then record the voiceover in a quiet room and align it to the on-screen actions.
- Use the actual app in every demo shot. Do not fake a result.
- Keep the result on screen long enough to read the badge, the score and one reason.
- If the video runs long, shorten Scene 6 and Scene 8 first. Do not cut the first line or the live demo.
