# ScamSense — Devpost submission write-up

**Event:** ForgeHacks December 2026 (Devpost hackathon id 32319)
**Track:** AI + Cybersecurity
**Team:** Solo — Udipta Patgiri, High School student, Kolkata, India
**Tagline:** Check a suspicious SMS, WhatsApp or UPI message before you act. Free, private, offline, in English and Hinglish.
**Live app:** https://udworld6-cell.github.io/scamsense/
**Source code:** https://github.com/udworld6-cell/scamsense
**Demo video:** https://youtu.be/ZRkzh97K4J4

---

## Inspiration

Every week, someone in my family or my school gets a message like this: "Dear customer, your SBI account will be blocked today, update KYC here", or "Your UPI payment failed, send Re 1 to get a refund". My grandparents are not sure if a link is real. My classmates get fake work-from-home job offers. Most of these messages look almost real, and one wrong tap can share an OTP or send money to a fraudster.

I wanted to build something a normal person can use in five seconds. Not a tool for security experts. Something for a student, a parent or a grandparent, on a cheap phone, in the language they read every day, with no install, no login and no risk of leaking the very message they are worried about. That idea became ScamSense.

## What it does

ScamSense is a free, mobile-first web app that checks one suspicious message and explains the risk in plain words.

- Paste or type any SMS, WhatsApp or UPI message (English, Hinglish or Hindi/Devanagari) and press **Check message**.
- Get a **risk score from 0 to 100** and a badge: **Safe** (0–24), **Suspicious** (25–59) or **High Risk** (60–100).
- See **simple reasons** for the score, such as "Asks you to pay or send money on UPI", "Link goes to a fake or look-alike website", "Asks for OTP, PIN, CVV or other private details", "Creates urgency or a threat", "Promises a prize, lottery or cashback", "Offers a job with easy money".
- Get **one safe next step**, for example: "Do not pay or send money. Call your bank on the number printed on your card." or "Never share your OTP, PIN or CVV. Real bank staff never ask for them."
- Try **8 one-tap examples**: five realistic Indian scams (UPI refund, KYC block link, work-from-home job, Hinglish OTP call, electricity bill) and three harmless messages (bank balance alert, delivery update, a friend's message).
- Switch the whole interface and all reasons to **Hinglish** with one tap.
- See your **last 8 checks** in the browser only, with a clear button.
- Read a **How it works** page that explains the model and why it runs fully in the browser.
- Use it **offline** after the first load (service worker + web app manifest), with no server, no paid API and no network calls.

## How we built it

**App (plain HTML, CSS and JavaScript)**

- No framework, no build step, no runtime dependencies. It loads as static files and runs on any modern phone browser.
- `js/inference.js` is a pure-JavaScript version of the trained model: it lowercases the text, builds word 1–2 grams and character 3–5 grams inside word boundaries (`char_wb`), computes TF-IDF with smooth idf and L2 normalisation, takes the dot product with the logistic coefficients, adds the intercept and applies the sigmoid.
- `js/rules.js` holds clear rule signals with weights: OTP/PIN/CVV ask (24), UPI payment ask (20), fee ask (16), fake link (16), prize/lottery (16), job offer (14), KYC/account block threat (14), urgency (12), click a link (8), phone number (6). It also has safe-message guards, so "Do not share this OTP with anyone" does not count as an OTP ask, and links to official domains such as `sbi.co.in` or `amazon.in` add no link risk.
- `js/engine.js` combines both: `score = clamp(round(0.65 × 100 × model_probability) + min(55, rule_points), 0, 100)`. Every result carries its reasons and an advice key, in English and Hinglish.
- `js/app.js` handles the UI, the English/Hinglish switch, the example gallery, the local history (`localStorage`) and the service worker.
- `sw.js` caches the app shell and the 62 KB model on the first visit, so the app works offline and can be added to the home screen.

**The scikit-learn model (Python, training only)**

- `data/messages.csv` has **384 hand-written Indian messages**, balanced: 192 spam and 192 ham. Spam covers UPI refund tricks, KYC and account-block threats, work-from-home and typing jobs, lottery and prizes, loans, parcel and bill scams, OTP/PIN/CVV phishing and fake links. Ham covers real-style bank balance and OTP alerts, delivery updates, school notices, chats with friends and family, work messages and normal Hinglish/Devanagari messages.
- Features: `FeatureUnion` of word TF-IDF (1–2 grams, max 900 features) and `char_wb` TF-IDF (3–5 grams, max 1,800 features). The character n-grams help with Hinglish spellings and Devanagari.
- Classifier: Logistic Regression (`C=4.0`), trained on an 80/20 stratified split.
- `tools/train_model.py` prints accuracy, precision, recall, F1, the confusion matrix and 5-fold cross-validation, then exports the vocabulary, idf values, coefficients and intercept to `js/model.json` (about 62 KB) and writes the report to `docs/MODEL_REPORT.md`.
- The export is compressed to plain JSON numbers: no pickle, no runtime, no server. The browser computes the same maths and gets the same probability as Python (largest difference about 0.000001 on the parity messages, checked by a test).

**Results on the held-out test split (77 messages the model never saw)**

| Metric | Score |
| --- | --- |
| Accuracy | 98.70% |
| Precision (spam) | 100.00% |
| Recall (spam) | 97.37% |
| F1 (spam) | 98.67% |
| Confusion matrix | 39 true ham, 0 false alarms, 1 missed scam, 37 caught scams |
| 5-fold cross-validation accuracy | 96.87% (± 1.35) |

The one missed test message was a Devanagari KYC scam; the rule layer still marks it High Risk in the app. All 8 gallery examples get the expected badge, and the Node tests cover clear scams, normal messages, UPI and OTP reasons, empty input, score range 0–100 and Python/JavaScript parity.

**Tools used:** HTML, CSS, JavaScript, Python, scikit-learn, Node.js built-in test runner, service worker, web app manifest.

## Challenges we ran into

- **Making Python and JavaScript agree.** scikit-learn's `char_wb` analyzer pads each word with spaces and handles short words in a special way. Rebuilding it character for character in JavaScript, then comparing probabilities on 12 messages including Hinglish and Devanagari, took careful work. The final difference is about one part in a million, and a test now guards it.
- **Not scaring people with normal messages.** Real bank OTP alerts say "OTP" and real delivery SMS can say "share OTP with the agent". The first rule set flagged "payment" as "pay" and treated "Do not share this OTP" as an OTP request. We added safe-message guards and exact word patterns, and now real bank OTP alerts stay Safe with no OTP-ask reason.
- **Devanagari text with little data.** With only a few Devanagari rows, normal Hindi messages scored too high at first. We added balanced Devanagari scams and normal messages (OTP alert, balance credit, parcel, school, bill) and the model separated them much better.
- **Keeping the model small.** Two TF-IDF blocks can explode in size. Capping features (900 word + 1,800 character), storing only terms, idf and coefficients, and rounding to 4–5 decimals kept `js/model.json` at 62 KB, small enough to cache on a phone.
- **Offline that actually works.** A service worker can serve stale files. We used a versioned cache, a cache-first strategy with a navigation fallback to `index.html`, and tested a real reload in airplane mode before recording the demo.

## Accomplishments we are proud of

- A **real machine learning model** that runs fully in the browser: trained with scikit-learn, exported to 62 KB of JSON, with pure-JavaScript inference that matches Python to about 0.000001.
- **98.70% test accuracy** with zero false alarms on the test split, and 96.87% five-fold cross-validation accuracy.
- **Two languages of explanation, not just labels**: every reason and every next step is written in simple English and Hinglish, so a grandparent can act on it.
- **Privacy by design**: no server, no login, no analytics, no network calls at runtime. The message never leaves the phone.
- **Works offline** and installs to the home screen, with no app store and no build step.
- **34 shared checks** run both in Node (`node --test tests/*.test.js`, 37 tests including model file checks) and in the browser (`tests/tests.html`).
- A full **model report** with dataset details, metrics, confusion matrix, rule weights and real outputs from the app.

## What we learned

- How to take a scikit-learn pipeline apart and re-implement TF-IDF and logistic regression exactly in another language.
- That precision matters as much as accuracy for a consumer safety tool: a false "High Risk" on a real bank SMS would make people stop trusting the app.
- How balanced data and character n-grams help with Hinglish and Devanagari, and how much difference a few well-chosen examples make.
- How service workers and web app manifests make a simple website feel like an installed app, and how to test offline behaviour for real.
- How to explain a model to non-technical people: score, badge, reasons, one next step.

## What's next

- **More data, more languages:** collect reported SMS with consent and add Bengali, Marathi, Tamil and Telugu messages.
- **Screenshot and share support:** check a message from a screenshot shared from WhatsApp, and a "Check with ScamSense" share target.
- **Community reporting:** let users flag new scam wording so the dataset grows and the model is retrained.
- **Sender and link checks:** optional on-device checks for look-alike domains and sender IDs, still with no message leaving the phone.
- **Home screen widget and installable PWA polish**, plus a small offline update flow for new model versions.
- **Calibration study** with real users (students, parents, grandparents) to measure whether the reasons actually help them make safer choices.

## Built with

`html` `css` `javascript` `python` `scikit-learn` `machine-learning` `tf-idf` `logistic-regression` `nlp` `cybersecurity` `privacy` `offline-first` `pwa` `service-worker` `web-app-manifest` `localstorage` `nodejs` `mobile-first` `hinglish` `india`

## Team

**Udipta Patgiri** — solo builder. High School student, Kolkata, India. Idea, dataset, model training, JavaScript inference, UI, tests and documentation.

## AI disclosure

Built with help from an AI coding agent, as the event rules allow when disclosed. The project idea, the scam examples and the final decisions are my own; the AI coding agent helped write and check code, tests and documentation. The model was trained locally with scikit-learn on the dataset in `data/messages.csv`, and all tests were run on the final files.

## Try it

- Live app (works on any phone, installs to the home screen, works offline after the first load): https://udworld6-cell.github.io/scamsense/
- Source code: https://github.com/udworld6-cell/scamsense
- Run locally: `python -m http.server 8000`, then open `http://localhost:8000`.
- Browser tests (live): https://udworld6-cell.github.io/scamsense/tests/tests.html (or locally at `http://localhost:8000/tests/tests.html`).
- Node tests: `node --test tests/*.test.js`.
- Model report: `docs/MODEL_REPORT.md`.
