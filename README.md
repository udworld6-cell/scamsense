# ScamSense

**Check a suspicious SMS, WhatsApp or UPI message before you act.**

ScamSense is a free, private, mobile-first web app for students, parents and grandparents in India. Paste a message. Get a risk score from 0 to 100, a badge (Safe / Suspicious / High Risk), simple reasons and one safe next step. It works in English, Hinglish and Hindi (Devanagari). It runs fully in the browser, works offline after the first load, and sends nothing to any server.

Built for **ForgeHacks December 2026** (Devpost hackathon id 32319), track **AI + Cybersecurity**, by **Udipta Patgiri** (solo, high school student, Kolkata, India).

**Live app:** <https://udworld6-cell.github.io/scamsense/>  
**Source code:** <https://github.com/udworld6-cell/scamsense>  
**Demo video:** <https://youtu.be/ZRkzh97K4J4>

![ScamSense home screen](docs/screenshots/home.webp)

## The problem

In India, students and families get fake messages every day:

- Fake UPI "refund" requests that ask you to send Re 1 first.
- "Your account will be blocked" and fake KYC update links.
- Fake work-from-home and typing jobs that ask for a registration fee.
- Lottery and prize messages that ask for a "processing fee" or "GST".
- Callers who say they are from the bank and ask for the OTP or PIN.
- Fake electricity bill and parcel messages with a payment link.

Most people cannot tell which messages are fake. ScamSense gives a second opinion in seconds, in simple words, without installing an app, creating an account or sending the message anywhere.

## What it does

1. **Check a message.** Paste or type a message and press **Check message**. The app shows a risk score (0–100), a badge (Safe / Suspicious / High Risk), plain-language reasons and a safe next step.
2. **Reasons for the score.** Examples: "Asks you to pay or send money on UPI", "Link goes to a fake or look-alike website", "Asks for OTP, PIN, CVV or other private details", "Creates urgency or a threat", plus the AI model's own view.
3. **One-tap examples.** 8 sample messages: 5 real-looking Indian scams (UPI refund, KYC block link, fake job, Hinglish OTP call, electricity bill) and 3 harmless messages (bank balance alert, delivery update, a friend's message).
4. **English / Hinglish toggle.** All interface text, reasons and advice switch between English and Hinglish.
5. **Recent checks.** The last 8 checks are saved in the browser only (`localStorage`), with a clear button.
6. **How it works page.** Explains the model, the rules, the numbers and why it runs fully in the browser.
7. **Offline.** A service worker and a web app manifest cache the app and the model after the first load. You can add it to your phone's home screen and use it without internet.

## Screenshots

| Scam message result | Hinglish | How it works | Browser tests |
| --- | --- | --- | --- |
| ![Scam result](docs/screenshots/scam-result.webp) | ![Hinglish result](docs/screenshots/hinglish.webp) | ![How it works](docs/screenshots/how-it-works.webp) | ![Browser tests](docs/screenshots/tests.webp) |

## How it works

ScamSense combines a real text classifier with clear scam rules.

```
message text
   │
   ├──► AI model (exported from scikit-learn, runs in plain JS)
   │      word 1–2 grams  → TF-IDF ─┐
   │      char 3–5 grams  → TF-IDF ─┴► Logistic Regression → scam probability (0–1)
   │      model_points = round(0.65 × 100 × probability)          → 0 to 65
   │
   └──► Rule signals (regular expressions)
          OTP/PIN/CVV ask +24 · UPI payment ask +20 · fee ask +16 · fake link +16
          prize/lottery +16 · job offer +14 · KYC/account block +14 · urgency +12
          click a link +8 · phone number +6 · (rule points capped at 55)
   │
   ▼
risk score = clamp(model_points + rule_points, 0, 100)
badge = Safe (0–24) | Suspicious (25–59) | High Risk (60–100)
```

- **The model** was trained in Python with scikit-learn: `FeatureUnion` of word TF-IDF (1–2 grams) and `char_wb` TF-IDF (3–5 grams), then `LogisticRegression`. The training script writes the vocabulary, idf values, coefficients and intercept to `js/model.json` (about 62 KB).
- **The inference** in `js/inference.js` repeats the same lowercasing, tokenizing, n-gram building, TF-IDF and logistic score in plain JavaScript. It needs no library and no server.
- **Rule checks** catch clear scam signs and also protect normal messages: phrases like "Do not share this OTP with anyone" are removed before the OTP rule runs, and links to known official domains (`sbi.co.in`, `hdfcbank.com`, `amazon.in`, `paytm.com`, …) add no link risk.
- **Small differences** between Python and JavaScript (number precision, rare Unicode case/whitespace rules) are explained in `docs/MODEL_REPORT.md`. A parity test compares the JavaScript probability with Python on 12 messages in English, Hinglish and Devanagari; the largest difference is about 0.000001.

Read `docs/MODEL_REPORT.md` for the dataset, metrics, confusion matrix, cross-validation and real app outputs.

## Run it locally

No build step and no dependencies are needed to run the app.

```bash
# from the project folder
python -m http.server 8000
```

Open <http://localhost:8000> in a browser (or open `http://<your-computer-ip>:8000` on your phone on the same Wi-Fi).

> Open the app through a web server, not by double-clicking `index.html`. Browsers block `fetch` and service workers on `file://`.

Useful pages:

- `index.html` – the app
- `tests/tests.html` – the same checks as the Node tests, run in the browser

## Retrain the model

Python is used only for training. The app itself has no Python dependency.

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r tools/requirements.txt
python tools/train_model.py
```

The script:

1. loads `data/messages.csv` (header `id,label,text`, labels `spam` / `ham`),
2. splits 80/20 with stratification,
3. trains the TF-IDF + Logistic Regression pipeline,
4. prints accuracy, precision, recall, F1, confusion matrix and 5-fold cross-validation accuracy,
5. writes `js/model.json`, `tests/parity_fixture.json` and `docs/MODEL_REPORT.md` (with real outputs from the JavaScript engine),
6. runs `node tools/demo_outputs.js` to collect those real outputs (if Node.js is installed).

Optional flags: `--test-size 0.2`, `--C 4.0`, `--seed 42`.

After retraining, run the tests again:

```bash
node --test tests/*.test.js
```

If you change any cached file, bump `CACHE` in `sw.js` (for example `scamsense-v2` → `scamsense-v3`) so phones pick up the new version.

## Tests

```bash
node --test tests/*.test.js
```

The Node tests load the real `js/model.json` and the real app code (`js/inference.js`, `js/rules.js`, `js/engine.js`, `js/examples.js`). They check:

- a clear scam gives High Risk, a normal message gives Safe,
- a message with a UPI ask adds the `upi_payment` reason, and the same for OTP asks, fake links, urgency, prizes and phone numbers,
- real bank OTP alerts and delivery OTP messages stay Safe and do not get an OTP-ask reason,
- Hinglish and Devanagari scams give High Risk,
- empty, whitespace-only and null input are handled,
- the score stays an integer between 0 and 100 for many inputs,
- badge thresholds are correct,
- the JavaScript probability matches Python on `tests/parity_fixture.json`,
- the model file is under 300 KB and its arrays match its metadata.

`tests/tests.html` runs the same checks in the browser. On the live site open <https://udworld6-cell.github.io/scamsense/tests/tests.html>, or serve the folder with `python -m http.server` and open `http://localhost:8000/tests/tests.html`.

## Project structure

```
.
├── index.html                 App page: check view + how it works view
├── css/styles.css             Mobile-first styles, high contrast, reduced motion support
├── js/
│   ├── app.js                 UI logic: model loading, i18n, history, tabs, service worker
│   ├── engine.js              Combines the AI score and rule signals into 0–100
│   ├── examples.js            8 one-tap example messages
│   ├── inference.js           Pure-JS TF-IDF + logistic regression
│   ├── model.json             Trained model exported from Python (about 62 KB)
│   └── rules.js               Scam rule signals and plain-language reasons (EN + Hinglish)
├── sw.js                      Service worker: offline cache for the app and model
├── manifest.webmanifest       Web app manifest (installable, standalone)
├── icons/                     icon.svg, icon-192.png, icon-512.png
├── data/messages.csv          384 labeled messages (192 spam, 192 ham)
├── tools/
│   ├── train_model.py         Training, evaluation, model export, report
│   ├── demo_outputs.js        Runs the JS engine and prints real outputs for the report
│   ├── make_icons.py          Draws the PNG icons with no image library
│   └── requirements.txt       scikit-learn (training only)
├── tests/
│   ├── cases.js               Shared checks (Node + browser)
│   ├── scamsense.test.js      Node test runner
│   ├── tests.html             Browser test runner
│   └── parity_fixture.json    Python probabilities for the JS parity test
├── docs/
│   ├── MODEL_REPORT.md        Dataset, metrics, confusion matrix, real outputs
│   └── screenshots/           App screenshots
├── README.md
├── SUBMISSION.md              Devpost write-up sections
├── DEMO_SCRIPT.md             2:30–2:50 minute demo video script
├── LICENSE                    MIT
└── .gitignore
```

## Tech

- **App:** plain HTML, CSS and JavaScript (ES5-style, no framework, no build step, no dependencies).
- **AI training:** Python, scikit-learn (TF-IDF + Logistic Regression), standard library only otherwise.
- **Offline:** service worker cache-first strategy, web app manifest, icons.
- **Storage:** `localStorage` for history and language choice. Nothing else is stored.

## Privacy

- Your message is **never** sent to a server. The check runs in the browser tab.
- No account, no login, no ads, no analytics, no tracking, no cookies.
- No network calls at runtime. After the first load, the app and the model are served from the device cache.
- History is kept in this browser only and can be cleared with one tap.
- The app uses no external fonts, scripts, CDNs or APIs.

The only time the app talks to the network is the first visit, to download its own files (HTML, CSS, JS, model, icons). Your messages are never part of that.

## Limitations

- The training data is small (384 messages) and written for this project. It is not a sample of real reported spam.
- English and Hinglish are covered best. Hindi (Devanagari) is covered too, but it has fewer training messages (52 of 384).
- A scam with completely new words can get a lower model score. The rule layer catches many known tricks, but not all.
- One normal Devanagari water-bill message in the training file lands at "Suspicious" (score 29) because its wording is close to fake bill scams.
- A "Safe" result is a helper, not a guarantee. Never share an OTP, PIN or CVV with anyone. When in doubt, call the bank or company on its official number.
- Real bank OTP SMS messages sometimes say "share this OTP with the delivery agent". The rules skip the OTP-ask reason when a message is only about a delivery, but always check the sender ID.

## Credits

- Built by **Udipta Patgiri** for ForgeHacks December 2026.
- Model training with [scikit-learn](https://scikit-learn.org/).
- All messages in `data/messages.csv` were written by hand for this project in Indian SMS style. They do not copy any real person's messages.
- Built with help from an AI coding agent, as the event rules allow when disclosed.
- Licensed under the MIT License. See `LICENSE`.
