#!/usr/bin/env python3
"""Train the ScamSense spam classifier and export it for the browser.

Pipeline (scikit-learn):
    word TF-IDF (1-2 grams)  +  char_wb TF-IDF (3-5 grams)  ->  LogisticRegression

Outputs:
    js/model.json               model weights for the pure-JavaScript inference
    docs/MODEL_REPORT.md        metrics, confusion matrix and real app outputs
    tests/parity_fixture.json   Python probabilities used to check JS parity

Run from the project folder:
    python tools/train_model.py
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import shutil
import subprocess
import sys
import warnings
from datetime import date
from pathlib import Path

import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import FeatureUnion, Pipeline

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "messages.csv"
MODEL_PATH = ROOT / "js" / "model.json"
REPORT_PATH = ROOT / "docs" / "MODEL_REPORT.md"
PARITY_PATH = ROOT / "tests" / "parity_fixture.json"
DEMO_SCRIPT = ROOT / "tools" / "demo_outputs.js"

# Keep these small so js/model.json stays well under 300 KB.
WORD_MAX_FEATURES = 900
CHAR_MAX_FEATURES = 1800
WORD_NGRAM_RANGE = (1, 2)
CHAR_NGRAM_RANGE = (3, 5)
TOKEN_PATTERN = r"(?u)\b\w\w+\b"
DEFAULT_C = 4.0
DEFAULT_TEST_SIZE = 0.2
DEFAULT_SEED = 42


def load_dataset(path: Path):
    """Read data/messages.csv and return (texts, labels, rows)."""
    texts, labels, rows = [], [], []
    with path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames != ["id", "label", "text"]:
            raise SystemExit(f"Unexpected CSV header: {reader.fieldnames}")
        for line_no, row in enumerate(reader, start=2):
            label = (row["label"] or "").strip().lower()
            text = (row["text"] or "").strip()
            if label not in ("spam", "ham"):
                raise SystemExit(f"Line {line_no}: label must be spam or ham, got {label!r}")
            if not text:
                raise SystemExit(f"Line {line_no}: empty text")
            texts.append(text)
            labels.append(label)
            rows.append(row)
    return texts, labels, rows


def build_pipeline(c_value: float) -> Pipeline:
    features = FeatureUnion(
        [
            (
                "word",
                TfidfVectorizer(
                    ngram_range=WORD_NGRAM_RANGE,
                    max_features=WORD_MAX_FEATURES,
                    lowercase=True,
                    token_pattern=TOKEN_PATTERN,
                    sublinear_tf=False,
                    norm="l2",
                    smooth_idf=True,
                ),
            ),
            (
                "char",
                TfidfVectorizer(
                    analyzer="char_wb",
                    ngram_range=CHAR_NGRAM_RANGE,
                    max_features=CHAR_MAX_FEATURES,
                    lowercase=True,
                    sublinear_tf=False,
                    norm="l2",
                    smooth_idf=True,
                ),
            ),
        ]
    )
    clf = LogisticRegression(C=c_value, max_iter=5000, random_state=DEFAULT_SEED)
    return Pipeline([("features", features), ("clf", clf)])


def named_transformers(features) -> dict:
    """Works with old (named_transformers_) and new (named_transformers) sklearn."""
    transformers = getattr(features, "named_transformers", None)
    if transformers is None:
        transformers = features.named_transformers_
    return dict(transformers)


def export_model(pipe: Pipeline, meta: dict) -> dict:
    """Convert the fitted pipeline to a small JSON model for pure-JS inference."""
    features = pipe.named_steps["features"]
    clf = pipe.named_steps["clf"]
    names = features.get_feature_names_out()
    coefs = clf.coef_[0]

    transformers = named_transformers(features)
    word_vec = transformers["word"]
    char_vec = transformers["char"]
    word_idf = dict(zip(word_vec.get_feature_names_out(), word_vec.idf_))
    char_idf = dict(zip(char_vec.get_feature_names_out(), char_vec.idf_))

    word = {"terms": [], "idfs": [], "coefs": []}
    char = {"terms": [], "idfs": [], "coefs": []}
    for name, coef in zip(names, coefs):
        block, _, term = name.partition("__")
        if block == "word":
            word["terms"].append(term)
            word["idfs"].append(round(float(word_idf[term]), 4))
            word["coefs"].append(round(float(coef), 5))
        elif block == "char":
            char["terms"].append(term)
            char["idfs"].append(round(float(char_idf[term]), 4))
            char["coefs"].append(round(float(coef), 5))
        else:
            raise SystemExit(f"Unknown feature block in {name!r}")

    return {
        "name": "ScamSense Indian scam message model",
        "version": 1,
        "created": date.today().isoformat(),
        "labels": {"0": "ham", "1": "spam"},
        "intercept": round(float(clf.intercept_[0]), 5),
        "tfidf": {
            "lowercase": True,
            "sublinear_tf": False,
            "smooth_idf": True,
            "norm": "l2",
            "word": {
                "analyzer": "word",
                "ngram_range": list(WORD_NGRAM_RANGE),
                "token_pattern": TOKEN_PATTERN,
            },
            "char": {"analyzer": "char_wb", "ngram_range": list(CHAR_NGRAM_RANGE)},
        },
        "word": word,
        "char": char,
        "meta": meta,
    }


def make_parity_fixture(pipe: Pipeline, texts: list[str]) -> list[dict]:
    """Python decisions and probabilities for the JS parity test."""
    z_values = pipe.decision_function(texts)
    probs = pipe.predict_proba(texts)[:, 1]
    fixture = []
    for text, z, p in zip(texts, z_values, probs):
        fixture.append({"text": text, "z": round(float(z), 6), "p": round(float(p), 6)})
    return fixture


def collect_demo_outputs() -> tuple[list[dict], list[dict]] | None:
    """Run the app's own JavaScript inference on the gallery and extra probes."""
    node = shutil.which("node")
    if not node:
        return None
    proc = subprocess.run(
        [node, str(DEMO_SCRIPT)], cwd=str(ROOT), capture_output=True, text=True, check=False
    )
    if proc.returncode != 0:
        print("Node demo failed:", proc.stderr.strip(), file=sys.stderr)
        return None
    data = json.loads(proc.stdout)
    return data["examples"], data["probes"]


def fmt_pct(value: float) -> str:
    return f"{value * 100:.2f}%"


def build_report(
    *,
    rows_count: int,
    spam_count: int,
    ham_count: int,
    train_count: int,
    test_count: int,
    metrics: dict,
    cm,
    cv_scores,
    model: dict,
    model_size_kb: float,
    demo,
    dataset_sample: dict,
    c_value: float,
    test_size: float,
    seed: int,
) -> str:
    tn, fp, fn, tp = [int(v) for v in cm.ravel()]
    word_terms = len(model["word"]["terms"])
    char_terms = len(model["char"]["terms"])
    lines = []
    add = lines.append

    add("# ScamSense model report")
    add("")
    add(f"Generated by `tools/train_model.py` on {date.today().isoformat()} with scikit-learn {sklearn.__version__}.")
    add("")
    add("## 1. What the model does")
    add("")
    add("ScamSense reads one SMS or WhatsApp message and gives a risk score from 0 to 100.")
    add("The AI part is a text classifier that says how much the words look like a scam.")
    add("A set of clear rules (UPI payment ask, OTP or PIN ask, fake link, urgency, prize, job offer, phone number) is added on top.")
    add("")
    add("- Word features: TF-IDF, 1-2 word grams.")
    add("- Character features: TF-IDF, 3-5 character grams inside word boundaries (`char_wb`). This helps with Hinglish spellings, short forms and Devanagari text.")
    add("- Classifier: Logistic Regression (spam = 1, ham = 0).")
    add("- The trained weights are exported to `js/model.json`. The browser app computes the same TF-IDF and logistic score in plain JavaScript, with no server and no network call.")
    add("")
    add("## 2. Dataset")
    add("")
    add("`data/messages.csv` has a header `id,label,text` and labels `spam` / `ham`.")
    add("All messages were written for this project in Indian SMS / WhatsApp / UPI style.")
    add("")
    add("| Item | Value |")
    add("| --- | --- |")
    add(f"| Total messages | {rows_count} |")
    add(f"| Spam | {spam_count} |")
    add(f"| Ham (normal) | {ham_count} |")
    add(f"| Train split ({(1 - test_size) * 100:.0f}%) | {train_count} |")
    add(f"| Test split ({test_size * 100:.0f}%, stratified) | {test_count} |")
    add(f"| Random seed | {seed} |")
    add("")
    add(f"Dataset sample: {dataset_sample['csv_rows']} CSV rows, {dataset_sample['unique_ids']} unique ids, {dataset_sample['unique_texts']} unique texts, {dataset_sample['devanagari']} messages with Devanagari text, {dataset_sample['hinglish']} messages in Hinglish (Roman script).")
    add("")
    add("Spam topics: UPI refund and cashback tricks, KYC / account-block threats, work-from-home and typing job offers, lottery and prize claims, instant loan offers, parcel and bill payment tricks, OTP / PIN / CVV phishing, and generic fake links.")
    add("Ham topics: bank balance, debit and OTP alerts, delivery updates, school and college notices, chats with friends and family, shopping and service updates, work messages, and normal Hinglish / Devanagari messages.")
    add("")
    add("> Note: the dataset was written by hand for this hackathon. It is small and balanced on purpose, so the model is fast and the whole project works offline. It is not a sample of real traffic.")
    add("")
    add("## 3. Training setup")
    add("")
    add("| Setting | Value |")
    add("| --- | --- |")
    add(f"| Word TF-IDF | `ngram_range={WORD_NGRAM_RANGE}`, `max_features={WORD_MAX_FEATURES}`, `token_pattern={TOKEN_PATTERN}`, lowercase, smooth idf, L2 norm |")
    add(f"| Char TF-IDF | `analyzer='char_wb'`, `ngram_range={CHAR_NGRAM_RANGE}`, `max_features={CHAR_MAX_FEATURES}`, lowercase, smooth idf, L2 norm |")
    add(f"| Classifier | `LogisticRegression(C={c_value}, max_iter=5000, random_state={seed})` |")
    add(f"| Split | `train_test_split(test_size={test_size}, stratify=y, random_state={seed})` |")
    add("| Final exported model | Fitted on the training split only, so the numbers below match the file in `js/model.json` |")
    add("")
    add("## 4. Test split results")
    add("")
    add("Positive class = `spam`.")
    add("")
    add("| Metric | Score |")
    add("| --- | --- |")
    add(f"| Accuracy | {fmt_pct(metrics['accuracy'])} |")
    add(f"| Precision (spam) | {fmt_pct(metrics['precision'])} |")
    add(f"| Recall (spam) | {fmt_pct(metrics['recall'])} |")
    add(f"| F1 score (spam) | {fmt_pct(metrics['f1'])} |")
    add("")
    add("Confusion matrix (rows = real label, columns = predicted label):")
    add("")
    add("| | Predicted ham | Predicted spam |")
    add("| --- | --- | --- |")
    add(f"| Real ham | {tn} (true negative) | {fp} (false positive) |")
    add(f"| Real spam | {fn} (false negative) | {tp} (true positive) |")
    add("")
    if fp or fn:
        add("Messages the model got wrong on the test split:")
        add("")
        for item in metrics["errors"]:
            add(f"- Real: `{item['actual']}` | Predicted: `{item['predicted']}` | spam probability {item['p']:.3f} | text: \"{item['text']}\"")
        add("")
    else:
        add("The model got every message in the test split right.")
        add("")
    add("5-fold stratified cross-validation on all rows:")
    add("")
    add(f"- Fold accuracies: {', '.join(f'{s * 100:.2f}%' for s in cv_scores)}")
    add(f"- Mean accuracy: {fmt_pct(float(cv_scores.mean()))} (standard deviation {float(cv_scores.std()) * 100:.2f} percentage points)")
    add("")
    add("## 5. Exported browser model")
    add("")
    add("| Item | Value |")
    add("| --- | --- |")
    add(f"| File | `js/model.json` ({model_size_kb:.1f} KB) |")
    add(f"| Word n-gram terms | {word_terms} |")
    add(f"| Character n-gram terms | {char_terms} |")
    add(f"| Intercept | {model['intercept']} |")
    add(f"| Model metadata | `meta` field in the JSON (rows, split, metrics, seed) |")
    add("")
    add("Each term stores its idf and its logistic coefficient. The app builds the TF-IDF vector, takes the dot product with the coefficients, adds the intercept, and passes the result through a sigmoid to get a scam probability.")
    add("")
    add("## 6. How the risk score is made")
    add("")
    add("```")
    add("model_points = round(0.65 * 100 * probability_from_model)")
    add("rule_points  = min(55, sum of signal weights)")
    add("risk_score   = clamp(model_points + rule_points, 0, 100)")
    add("badge        = Safe (0-24) | Suspicious (25-59) | High Risk (60-100)")
    add("```")
    add("")
    add("| Rule signal | Weight | Example trigger |")
    add("| --- | --- | --- |")
    add("| Asks for OTP / PIN / CVV / password | 24 | \"share the OTP you just received\" |")
    add("| Asks to pay or send money on UPI | 20 | \"send Rs 1 to upi id refund.care@okaxis\" |")
    add("| Asks you to pay a fee first | 16 | \"pay Rs 999 registration fee\" |")
    add("| Fake or look-alike link | 16 | `sbi-kyc-update.xyz`, `bit.ly` short links, brand names on strange domains |")
    add("| Promises a prize, lottery or cashback | 16 | \"you have won Rs 25,00,000\" |")
    add("| Offers a job with easy money | 14 | \"work from home, earn Rs 3000 per day\" |")
    add("| KYC / PAN / account block threat | 14 | \"account will be blocked today, update KYC\" |")
    add("| Urgency or threat | 12 | \"within 24 hours\", \"last chance\", \"tonight\" |")
    add("| Tells you to click a link | 8 | \"click here to update KYC\" + link |")
    add("| Phone number in the message | 6 | \"call 9876543211\" |")
    add("")
    add("Safe-message guard: phrases like \"Do not share this OTP with anyone\" are removed before the OTP rule runs, so real bank OTP alerts do not get an OTP-ask reason. Links to known official domains (`sbi.co.in`, `hdfcbank.com`, `amazon.in`, `paytm.com` ...) do not add link risk.")
    add("")
    add("## 7. Python and JavaScript: matching and small differences")
    add("")
    add("The JavaScript code in `js/inference.js` repeats the Python pipeline step by step:")
    add("")
    add("1. Lowercase the text.")
    add("2. Word tokens with the same pattern `\\b\\w\\w+\\b` (2 or more letters, digits or underscore; Unicode aware), then 1-2 word grams.")
    add("3. Character 3-5 grams inside word boundaries, with one space of padding on each side of every whitespace token (the same code path as sklearn's `_char_wb_ngrams`).")
    add("4. Raw term counts multiplied by the exported idf, L2-normalised per block (`sublinear_tf=False`), dot product with the exported coefficients, add the intercept, apply the sigmoid.")
    add("")
    add("Small differences that can remain:")
    add("")
    add("- **Number precision.** scikit-learn computes in float64 and float32; the JSON stores idf rounded to 4 decimals and coefficients to 5 decimals. Probabilities differ by far less than 0.001 on normal messages.")
    add("- **Unicode whitespace and case.** Python `str.lower()` and JavaScript `toLowerCase()` agree on ASCII, Hinglish and Devanagari. For a few rare Unicode characters (for example the Turkish dotted I) they can differ.")
    add("- **Unicode combining marks.** Python's `\\w` and JavaScript's `[\\p{L}\\p{N}_]` both skip vowel signs such as Devanagari matras, so word tokens match. Devanagari messages are still well covered because the character n-grams include the whole word.")
    add("- **Rule layer.** The rule signals exist only in JavaScript. They are plain regular expressions and do not use the model.")
    add("")
    add(f"`tests/parity_fixture.json` stores Python's logistic value `z` and probability `p` for {len(json.loads(PARITY_PATH.read_text(encoding='utf-8')))} messages (including Hinglish and Devanagari). The Node test `tests/scamsense.test.js` checks that `js/inference.js` gives the same probability within 0.005.")
    add("")
    add("## 8. Real app outputs")
    add("")
    if demo is None:
        add("Node.js was not found on this machine, so the JavaScript outputs were not collected for this report. Run `node tools/demo_outputs.js` to see them.")
    else:
        examples, probes = demo
        add("These rows come from running the real browser code (`js/engine.js` + `js/inference.js` + `js/rules.js`) on `js/model.json`, not from Python.")
        add("")
        add("### 8.1 One-tap examples from the gallery")
        add("")
        add("| Example | Expected | Risk score | Badge | Model points | Rule points | Reasons |")
        add("| --- | --- | --- | --- | --- | --- | --- |")
        for out in examples:
            why = "; ".join(r["title"]["en"] for r in out["reasons"])
            add(f"| {out['tag']['en']} | {out['expect']} | {out['score']} | {out['badge']} | {out['modelPoints']} | {out['rulePoints']} | {why} |")
        add("")
        add("### 8.2 Extra test messages")
        add("")
        add("| Message | Risk score | Badge | Model probability | Reasons |")
        add("| --- | --- | --- | --- | --- |")
        for out in probes:
            why = "; ".join(r["title"]["en"] for r in out["reasons"])
            short = out["text"] if len(out["text"]) <= 95 else out["text"][:92] + "..."
            add(f"| {short} | {out['score']} | {out['badge']} | {out['probability']:.3f} | {why} |")
        add("")
        add("Full example texts, reasons and advice text are in `js/examples.js` and can be seen in the app.")
    add("")
    add("## 9. Limits")
    add("")
    add("- The dataset is small and written by hand. A model trained on real reported SMS with more regional languages would be stronger.")
    add("- The model learns from the words in the training file. A scam with completely new words can still get a moderate model score. The rule layer catches many of these, but not all.")
    add("- The score is a helper, not a guarantee. The app always shows a safe next step and tells the user to contact the bank or company on an official number when in doubt.")
    add("- English and Hinglish are covered best. Devanagari is covered by character n-grams, but with fewer training rows.")
    add("")
    add("## 10. Retrain")
    add("")
    add("```bash")
    add("pip install -r tools/requirements.txt")
    add("python tools/train_model.py")
    add("node --test tests/*.test.js")
    add("```")
    add("")
    return "\n".join(lines)


def main() -> int:
    # Newer scikit-learn releases warn about the C parameter; keep C so the
    # script works on both old and new versions.
    warnings.filterwarnings("ignore", category=FutureWarning)
    parser = argparse.ArgumentParser(description="Train ScamSense and export js/model.json")
    parser.add_argument("--test-size", type=float, default=DEFAULT_TEST_SIZE)
    parser.add_argument("--C", type=float, default=DEFAULT_C, help="inverse regularisation strength")
    parser.add_argument("--seed", type=int, default=DEFAULT_SEED)
    args = parser.parse_args()

    texts, labels, rows = load_dataset(DATA_PATH)
    y = [1 if label == "spam" else 0 for label in labels]

    spam_count = sum(y)
    ham_count = len(y) - spam_count
    print(f"Loaded {len(texts)} messages: {spam_count} spam, {ham_count} ham")

    x_train, x_test, y_train, y_test = train_test_split(
        texts, y, test_size=args.test_size, random_state=args.seed, stratify=y
    )
    print(f"Split: {len(x_train)} train, {len(x_test)} test")

    pipe = build_pipeline(args.C)
    pipe.fit(x_train, y_train)

    y_pred = pipe.predict(x_test)
    probs = pipe.predict_proba(x_test)[:, 1]
    accuracy = accuracy_score(y_test, y_pred)
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_test, y_pred, average="binary", pos_label=1, zero_division=0
    )
    cm = confusion_matrix(y_test, y_pred, labels=[0, 1])
    print("\nClassification report (test split):")
    print(classification_report(y_test, y_pred, target_names=["ham", "spam"], digits=4))
    print("Confusion matrix [[TN, FP], [FN, TP]]:")
    print(cm)
    print(f"Accuracy {accuracy:.4f} | Precision {precision:.4f} | Recall {recall:.4f} | F1 {f1:.4f}")

    errors = []
    for text, actual, predicted, p in zip(x_test, y_test, y_pred, probs):
        if actual != predicted:
            errors.append(
                {
                    "text": text,
                    "actual": "spam" if actual == 1 else "ham",
                    "predicted": "spam" if predicted == 1 else "ham",
                    "p": float(p),
                }
            )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=args.seed)
    cv_scores = cross_val_score(build_pipeline(args.C), texts, y, cv=cv, scoring="accuracy")
    print(f"5-fold CV accuracy: {cv_scores.mean():.4f} +/- {cv_scores.std():.4f}")

    meta = {
        "dataset_rows": len(texts),
        "spam_rows": spam_count,
        "ham_rows": ham_count,
        "train_rows": len(x_train),
        "test_rows": len(x_test),
        "test_size": args.test_size,
        "random_state": args.seed,
        "C": args.C,
        "test_accuracy": round(float(accuracy), 4),
        "test_precision": round(float(precision), 4),
        "test_recall": round(float(recall), 4),
        "test_f1": round(float(f1), 4),
        "cv5_accuracy_mean": round(float(cv_scores.mean()), 4),
        "cv5_accuracy_std": round(float(cv_scores.std()), 4),
        "word_features": int(len(named_transformers(pipe.named_steps["features"])["word"].vocabulary_)),
        "char_features": int(len(named_transformers(pipe.named_steps["features"])["char"].vocabulary_)),
        "confusion_matrix": {
            "true_negative": int(cm[0][0]),
            "false_positive": int(cm[0][1]),
            "false_negative": int(cm[1][0]),
            "true_positive": int(cm[1][1]),
        },
        "sklearn_version": sklearn.__version__,
    }

    model = export_model(pipe, meta)
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    MODEL_PATH.write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    model_size_kb = MODEL_PATH.stat().st_size / 1024.0
    print(f"Wrote {MODEL_PATH.relative_to(ROOT)} ({model_size_kb:.1f} KB)")

    # Python values for the JS parity test.
    parity_texts = [
        "Dear customer, your SBI account will be blocked today. Update your KYC immediately by clicking http://sbi-kyc-update.xyz/login",
        "Rs 1,250.00 debited from A/c XX4521 on 12-12-26 to VPA swiggy@ybl. Balance Rs 8,430.20. Not you? Call 18001234.",
        "Bro did you finish the chemistry notes? I missed the last two classes.",
        "Your OTP for transaction of Rs 649.00 on SBI Card XX7788 is 482913. Do not share this OTP with anyone. Valid for 10 minutes.",
        "Hello, main bank se bol raha hoon. Aapke account se paise kat rahe hain. Turant OTP batayein taaki transaction rok sakein.",
        "आपका बैंक खाता आज बंद कर दिया जाएगा। कृपया तुरंत केवाईसी अपडेट करने के लिए इस लिंक पर क्लिक करें।",
        "आपका ओटीपी 483920 है। इसे किसी के साथ साझा न करें। बैंक कर्मचारी कभी ओटीपी नहीं मांगते।",
        "Congratulations! You have won Rs 25,00,000 in the KBC lottery. Call 9876543211 and pay Rs 5,000 processing fee.",
        "Your Amazon order #402-5566778 has been shipped. It will be delivered by tomorrow 9 pm. Track your package in the Amazon app.",
        "Aapka order aaj shaam 5 baje tak pahunch jayega. Kripya phone uthaiye.",
        "Work from home and earn Rs 3000 per day. Simple mobile typing job. Pay Rs 999 registration fee on UPI jobs@ybl.",
        "Your package was delivered at your door and signed by R. Sharma. Thank you for shopping with us.",
    ]
    parity = make_parity_fixture(pipe, parity_texts)
    PARITY_PATH.parent.mkdir(parents=True, exist_ok=True)
    PARITY_PATH.write_text(json.dumps(parity, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Wrote {PARITY_PATH.relative_to(ROOT)} ({len(parity)} messages)")

    # Dataset sanity numbers for the report.
    textset = set(texts)
    dataset_sample = {
        "csv_rows": len(rows),
        "unique_ids": len({r["id"] for r in rows}),
        "unique_texts": len(textset),
        "devanagari": sum(1 for t in texts if any("\u0900" <= ch <= "\u097f" for ch in t)),
        "hinglish": sum(
            1
            for t in texts
            if not any("\u0900" <= ch <= "\u097f" for ch in t)
            and any(w in t.lower().split() for w in ("aapka", "aapke", "aapko", "hai", "hain", "karein", "bhejein", "turant", "abhi", "ke", "me", "par", "nahi", "kripya"))
        ),
    }

    demo = collect_demo_outputs()
    REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    REPORT_PATH.write_text(
        build_report(
            rows_count=len(texts),
            spam_count=spam_count,
            ham_count=ham_count,
            train_count=len(x_train),
            test_count=len(x_test),
            metrics={
                "accuracy": float(accuracy),
                "precision": float(precision),
                "recall": float(recall),
                "f1": float(f1),
                "errors": errors,
            },
            cm=cm,
            cv_scores=cv_scores,
            model=model,
            model_size_kb=model_size_kb,
            demo=demo,
            dataset_sample=dataset_sample,
            c_value=args.C,
            test_size=args.test_size,
            seed=args.seed,
        ),
        encoding="utf-8",
    )
    print(f"Wrote {REPORT_PATH.relative_to(ROOT)}")
    if demo is None:
        print("Note: Node.js not found, so real JS outputs were not added to the report.")
    else:
        examples, probes = demo
        bad = [e for e in examples if e["badge"] != e["expect"]]
        print(f"Gallery check from JS engine: {len(examples) - len(bad)}/{len(examples)} examples match their expected badge")
        for e in bad:
            print(f"  MISMATCH {e['id']}: expected {e['expect']}, got {e['badge']} ({e['score']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
