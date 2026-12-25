/*
 * ScamSense - UI logic.
 * Loads js/model.json, runs the check in the browser, keeps a small history in
 * localStorage and switches the interface between English and Hinglish.
 */
(function () {
  'use strict';

  var Engine = window.ScamSenseEngine;
  var Examples = window.ScamSenseExamples.examples;

  var HISTORY_KEY = 'scamsense_history_v1';
  var LANG_KEY = 'scamsense_lang_v1';
  var MAX_HISTORY = 8;

  var STR = {
    en: {
      tagline: 'Check a message before you act.',
      skip_link: 'Skip to the checker',
      tab_check: 'Check a message',
      tab_how: 'How it works',
      input_label: 'Paste the SMS or WhatsApp message',
      input_placeholder: 'Paste or type the message here…',
      input_help: 'English, Hinglish or Hindi. Your message is not sent anywhere.',
      check_btn: 'Check message',
      loading_btn: 'Loading model…',
      clear_btn: 'Clear',
      err_empty: 'Please paste or type a message first.',
      err_loading: 'The model is still loading. Please try again in a second.',
      err_load_failed: 'The model could not load. Open the app with a local server, for example: python -m http.server',
      score_aria: 'Risk score',
      badge_safe: 'Safe',
      badge_suspicious: 'Suspicious',
      badge_high: 'High Risk',
      verdict_safe: 'This message looks normal.',
      verdict_suspicious: 'This message has some scam signs. Be careful.',
      verdict_high: 'This message looks like a scam. Do not act on it.',
      breakdown: 'AI model: {m}/100 · Scam signs: {r}',
      why_title: 'Why?',
      advice_title: 'What to do now',
      model_detail_scam: 'Model scam chance: {p}%',
      model_detail_normal: 'Model scam chance: {p}%',
      domain_detail: 'Link:',
      examples_title: 'Try an example',
      examples_note: 'Tap one to check it right away.',
      example_go: 'Check',
      history_title: 'Recent checks',
      history_clear: 'Clear history',
      history_empty: 'No checks yet on this phone.',
      history_note: 'History is saved in this browser only. It is never uploaded.',
      footer_note: 'Works offline. Nothing leaves your phone.',
      advice_creds: 'Never share your OTP, PIN or CVV. Real bank staff never ask for them. If someone asked, hang up and call your bank on the number printed on your card.',
      advice_money: 'Do not pay or send money. Call your bank on the number printed on your card. Real refunds never ask you to pay first.',
      advice_link: 'Do not click the link. Close the message. Open the official app or type the website address yourself.',
      advice_prize: 'Do not pay any fee to claim a prize. Real lotteries never ask for money first. Delete the message.',
      advice_job: 'Do not pay a registration or training fee for a job. Real employers never ask for money. Check the company on its official website.',
      advice_phone: 'Do not call the number in the message. Find the company official number yourself and call that number.',
      advice_check: 'Do not act in a hurry. Talk to a family member. Call the bank or company on its official number.',
      advice_safe: 'No scam signs found. Still, never share your OTP or PIN with anyone. When in doubt, check again.',
      how_title: 'How ScamSense works',
      how_intro: 'ScamSense checks one message in two ways: an AI text model and a set of clear scam rules. Both run inside your browser.',
      how_s1_title: '1. You paste the message',
      how_s1_text: 'Type or paste an SMS, WhatsApp or UPI message. The text never leaves your phone. There is no server and no network call.',
      how_s2_title: '2. The AI model reads the words',
      how_s2_text: 'The model was trained in Python with scikit-learn on Indian scam and normal messages. It uses word 1–2 grams and letter 3–5 grams with TF-IDF, then Logistic Regression. The trained weights are in js/model.json.',
      how_s3_title: '3. Rules check known tricks',
      how_s3_text: 'Separate rules look for a UPI payment ask, an OTP / PIN / CVV ask, fake or shortened links, urgency, prizes, job offers and phone numbers.',
      how_s4_title: '4. You get one score',
      how_s4_text: 'Final score = 65% AI model score + rule points (up to 55), kept between 0 and 100. 0–24 is Safe, 25–59 is Suspicious, 60–100 is High Risk.',
      how_s5_title: '5. You get reasons and a next step',
      how_s5_text: 'Every point comes with a simple reason in English or Hinglish, plus one safe action to take now.',
      how_stat_rows: 'training messages',
      how_stat_acc: 'accuracy on unseen test messages',
      how_stat_cv: '5-fold cross-check accuracy',
      how_stat_size: 'model file size',
      how_stat_feat: 'AI features (word patterns + letter patterns)',
      how_why_title: 'Why it runs fully in your browser',
      how_why_1: 'Privacy: your message never leaves your phone. No account, no ads, no tracking.',
      how_why_2: 'Works offline: after the first load, the app and the model are saved on your device.',
      how_why_3: 'Free and fast: no server, no paid API, and the answer comes in milliseconds on a cheap phone.',
      how_sync_title: 'Python and JavaScript give the same answer',
      how_sync_text: 'The training script saves the vocabulary, idf values, coefficients and intercept to js/model.json. The file js/inference.js repeats the same tokenizing, n-grams and TF-IDF maths in plain JavaScript. Our tests compare the JavaScript probability with Python on messages in English, Hinglish and Devanagari. The largest difference is about 0.000001.',
      how_limit_title: 'What it cannot do',
      how_limit_1: 'The training data is small and written for this project. It is not a sample of real traffic.',
      how_limit_2: 'English and Hinglish are covered best. Hindi (Devanagari) is covered too, but it has fewer training messages.',
      how_limit_3: 'A scam with completely new words can score lower. Always follow the safe next step when you are not sure.',
      how_docs: 'Want the numbers? The model report is in docs/MODEL_REPORT.md and the training code is in tools/train_model.py.'
    },
    hi: {
      tagline: 'Koi kadam uthane se pehle message check karein.',
      skip_link: 'Seedha checker par jayein',
      tab_check: 'Message check',
      tab_how: 'Kaise chalta hai',
      input_label: 'SMS ya WhatsApp message yahan paste karein',
      input_placeholder: 'Message yahan paste karein ya type karein…',
      input_help: 'English, Hinglish ya Hindi. Aapka message kahin nahi bheja jata.',
      check_btn: 'Check karein',
      loading_btn: 'Load ho raha hai…',
      clear_btn: 'Saaf karein',
      err_empty: 'Pehle koi message paste karein ya type karein.',
      err_loading: 'Model abhi load ho raha hai. Ek second baad phir try karein.',
      err_load_failed: 'Model load nahi hua. App ko local server se kholein, jaise: python -m http.server',
      score_aria: 'Risk score',
      badge_safe: 'Safe',
      badge_suspicious: 'Shak wala',
      badge_high: 'Bahut risky',
      verdict_safe: 'Yeh message normal lag raha hai.',
      verdict_suspicious: 'Isme kuch scam jaise sanket hain. Dhyan rahein.',
      verdict_high: 'Yeh message scam lag raha hai. Is par koi kadam na uthayein.',
      breakdown: 'AI model: {m}/100 · Scam ke sanket: {r}',
      why_title: 'Kyun?',
      advice_title: 'Ab kya karein',
      model_detail_scam: 'Model ke hisaab se scam chance: {p}%',
      model_detail_normal: 'Model ke hisaab se scam chance: {p}%',
      domain_detail: 'Link:',
      examples_title: 'Example try karein',
      examples_note: 'Kisi ek par tap karein, turant check ho jayega.',
      example_go: 'Check',
      history_title: 'Pichle checks',
      history_clear: 'History saaf karein',
      history_empty: 'Abhi tak koi check nahi kiya.',
      history_note: 'History sirf isi browser me save hoti hai. Kahin upload nahi hoti.',
      footer_note: 'Offline chalta hai. Kuch bhi phone se bahar nahi jata.',
      advice_creds: 'Apna OTP, PIN ya CVV kabhi kisi ko na dein. Bank ke log yeh kabhi nahi maangte. Agar kisi ne maanga ho to phone kaat kar apne card par likhe bank ke number par call karein.',
      advice_money: 'Paisa mat bhejein. Apne card par likhe bank ke number par call karein. Asli refund ke liye pehle paisa nahi maangte.',
      advice_link: 'Link par click mat karein. Message band kar dein. Official app kholein ya website ka pata khud type karein.',
      advice_prize: 'Inaam lene ke liye koi fee mat bhejein. Asli lottery kabhi pehle paisa nahi maangti. Message delete kar dein.',
      advice_job: 'Naukri ke liye registration ya training fee mat bhejein. Asli employer kabhi paisa nahi maangte. Company ki official website par check karein.',
      advice_phone: 'Message wale number par call mat karein. Company ka official number khud dhundh kar usi par call karein.',
      advice_check: 'Jaldi me koi kadam na uthayein. Ghar me kisi se baat karein. Bank ya company ke official number par call karein.',
      advice_safe: 'Koi scam ka sanket nahi mila. Phir bhi apna OTP ya PIN kisi ko na dein. Shak ho to dobara check karein.',
      how_title: 'ScamSense kaise kaam karta hai',
      how_intro: 'ScamSense ek message ko do tarah se check karta hai: ek AI text model aur kuch saaf scam rules. Dono aapke browser me chalte hain.',
      how_s1_title: '1. Aap message paste karte hain',
      how_s1_text: 'SMS, WhatsApp ya UPI message type ya paste karein. Text aapke phone se bahar nahi jata. Koi server nahi, koi network call nahi.',
      how_s2_title: '2. AI model shabd padhta hai',
      how_s2_text: 'Model Python me scikit-learn se Indian scam aur normal messages par train hua hai. Yeh word 1–2 grams aur letter 3–5 grams ke saath TF-IDF, phir Logistic Regression use karta hai. Trained weights js/model.json me hain.',
      how_s3_title: '3. Rules purani tricks check karte hain',
      how_s3_text: 'Alag rules UPI payment maangna, OTP / PIN / CVV maangna, fake ya chhote link, jaldi ka dabav, inaam, naukri ka offer aur phone number dhundhte hain.',
      how_s4_title: '4. Aapko ek score milta hai',
      how_s4_text: 'Final score = 65% AI model score + rule points (zyada se zyada 55), 0 se 100 ke beech. 0–24 Safe, 25–59 Shak wala, 60–100 Bahut risky.',
      how_s5_title: '5. Aapko reasons aur agla safe kadam milta hai',
      how_s5_text: 'Har point ke saath English ya Hinglish me simple reason milta hai, aur abhi kya karna hai woh bhi.',
      how_stat_rows: 'training messages',
      how_stat_acc: 'naye test messages par accuracy',
      how_stat_cv: '5-fold cross-check accuracy',
      how_stat_size: 'model file ka size',
      how_stat_feat: 'AI features (shabd + akshar ke pattern)',
      how_why_title: 'Yeh pura browser me kyun chalta hai',
      how_why_1: 'Privacy: aapka message phone se bahar nahi jata. Na account, na ads, na tracking.',
      how_why_2: 'Offline chalta hai: pehli baar load hone ke baad app aur model aapke phone me save ho jate hain.',
      how_why_3: 'Free aur fast: koi server nahi, koi paid API nahi, aur saste phone par bhi jawab milliseconds me aata hai.',
      how_sync_title: 'Python aur JavaScript ek jaisa jawab dete hain',
      how_sync_text: 'Training script vocabulary, idf values, coefficients aur intercept ko js/model.json me save karta hai. File js/inference.js wahi tokenizing, n-grams aur TF-IDF maths plain JavaScript me dohrati hai. Hamare tests English, Hinglish aur Devanagari ke messages par JavaScript aur Python ki probability compare karte hain. Sabse zyada farak lagbhag 0.000001 hai.',
      how_limit_title: 'Yeh kya nahi kar sakta',
      how_limit_1: 'Training data chhota hai aur isi project ke liye likha gaya hai. Yeh real traffic ka sample nahi hai.',
      how_limit_2: 'English aur Hinglish sabse achhe se cover hote hain. Hindi (Devanagari) bhi cover hoti hai, par uske training messages kam hain.',
      how_limit_3: 'Bilkul naye shabdon wala scam kam score kar sakta hai. Shak ho to hamesha safe next step follow karein.',
      how_docs: 'Numbers dekhne hain? Model report docs/MODEL_REPORT.md me hai aur training code tools/train_model.py me hai.'
    }
  };

  var state = {
    lang: 'en',
    model: null,
    modelBytes: 0,
    ready: false,
    lastText: '',
    lastResult: null,
    history: []
  };

  var el = {};

  function $(id) {
    return document.getElementById(id);
  }

  function t(key, vars) {
    var table = STR[state.lang] || STR.en;
    var text = table[key];
    if (text === undefined) text = STR.en[key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (name) {
        text = text.replace('{' + name + '}', vars[name]);
      });
    }
    return text;
  }

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function showError(message) {
    el.error.textContent = message;
    el.error.hidden = false;
    el.message.setAttribute('aria-invalid', 'true');
  }

  function hideError() {
    el.error.hidden = true;
    el.error.textContent = '';
    el.message.removeAttribute('aria-invalid');
  }

  /* ---------- Language ---------- */

  function applyLanguage() {
    document.documentElement.lang = state.lang === 'hi' ? 'hi-Latn' : 'en';
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute('data-i18n'));
    }
    var placeholders = document.querySelectorAll('[data-i18n-placeholder]');
    for (var j = 0; j < placeholders.length; j++) {
      placeholders[j].setAttribute('placeholder', t(placeholders[j].getAttribute('data-i18n-placeholder')));
    }
    var langButtons = document.querySelectorAll('.lang-btn');
    for (var k = 0; k < langButtons.length; k++) {
      langButtons[k].setAttribute('aria-pressed', langButtons[k].getAttribute('data-lang') === state.lang ? 'true' : 'false');
    }
    el.checkBtnLabel.textContent = state.ready ? t('check_btn') : t('loading_btn');
    var clearHistory = $('clear-history');
    if (clearHistory) clearHistory.hidden = state.history.length === 0;
  }

  function setLanguage(lang) {
    state.lang = lang === 'hi' ? 'hi' : 'en';
    try {
      localStorage.setItem(LANG_KEY, state.lang);
    } catch (err) {
      /* storage may be blocked; the toggle still works for this session */
    }
    applyLanguage();
    renderExamples();
    renderHistory();
    if (state.lastResult) renderResult(state.lastResult);
  }

  /* ---------- Examples ---------- */

  function renderExamples() {
    var list = el.exampleList;
    list.textContent = '';
    Examples.forEach(function (example) {
      var li = document.createElement('li');
      var btn = make('button', 'example-btn');
      btn.type = 'button';
      btn.setAttribute('data-example', example.id);
      btn.appendChild(make('span', 'example-tag', example.tag[state.lang] || example.tag.en));
      btn.appendChild(make('span', 'example-text', example.text));
      btn.appendChild(make('span', 'example-go', t('example_go') + ' →'));
      btn.addEventListener('click', function () {
        el.message.value = example.text;
        runCheck(example.text);
      });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  /* ---------- Result ---------- */

  function renderResult(result) {
    var box = el.result;
    box.textContent = '';
    box.hidden = false;
    box.setAttribute('data-badge', result.badge);

    var top = make('div', 'result-top');
    var ring = make('div', 'score-ring');
    ring.style.setProperty('--score', String(result.score));
    ring.setAttribute('role', 'img');
    ring.setAttribute('aria-label', t('score_aria') + ': ' + result.score + '/100');
    var ringInner = make('span', 'score-ring-inner');
    ringInner.appendChild(make('span', 'score-num', String(result.score)));
    ringInner.appendChild(make('span', 'score-of', '/100'));
    ring.appendChild(ringInner);

    var summary = make('div', 'result-summary');
    summary.appendChild(make('p', 'badge badge-' + result.badge, t('badge_' + result.badge)));
    summary.appendChild(make('p', 'verdict', t('verdict_' + result.badge)));

    top.appendChild(ring);
    top.appendChild(summary);
    box.appendChild(top);

    var meter = make('div', 'meter');
    meter.setAttribute('aria-hidden', 'true');
    var bar = make('div', 'meter-bar');
    var marker = make('span', 'meter-marker');
    marker.style.left = Math.max(0, Math.min(100, result.score)) + '%';
    bar.appendChild(marker);
    meter.appendChild(bar);
    var labels = make('div', 'meter-labels');
    labels.appendChild(make('span', '', t('badge_safe')));
    labels.appendChild(make('span', '', t('badge_suspicious')));
    labels.appendChild(make('span', '', t('badge_high')));
    meter.appendChild(labels);
    box.appendChild(meter);

    var ruleText = (result.rulePoints > 0 ? '+' : '') + result.rulePoints;
    box.appendChild(make('p', 'breakdown', t('breakdown', { m: result.modelPoints, r: ruleText })));

    var why = make('div', 'why');
    why.appendChild(make('h3', '', t('why_title')));
    var list = make('ul', 'reasons');
    result.reasons.forEach(function (reason) {
      var li = make('li', 'reason' + (reason.kind === 'model' ? ' reason--model' : ''));
      li.appendChild(make('span', 'reason-dot'));
      var body = make('div', 'reason-body');
      body.appendChild(make('p', 'reason-title', (reason.title && (reason.title[state.lang] || reason.title.en)) || ''));
      var detail = '';
      if (reason.id === 'ai_model') {
        var pct = Math.round(result.probability * 100);
        detail = t(result.probability >= 0.5 ? 'model_detail_scam' : 'model_detail_normal', { p: pct });
      } else if (reason.detail) {
        detail = t('domain_detail') + ' ' + reason.detail;
      }
      if (detail) body.appendChild(make('p', 'reason-detail', detail));
      li.appendChild(body);
      list.appendChild(li);
    });
    why.appendChild(list);
    box.appendChild(why);

    var advice = make('div', 'advice advice--' + result.adviceKey);
    advice.appendChild(make('h3', '', t('advice_title')));
    advice.appendChild(make('p', '', t('advice_' + result.adviceKey)));
    box.appendChild(advice);
  }

  /* ---------- Check ---------- */

  function runCheck(rawText) {
    hideError();
    if (!state.ready) {
      showError(t('err_loading'));
      return;
    }
    var text = String(rawText == null ? '' : rawText).trim();
    if (!text) {
      el.result.hidden = true;
      state.lastResult = null;
      state.lastText = '';
      showError(t('err_empty'));
      el.message.focus();
      return;
    }
    var result = Engine.checkMessage(text, state.model);
    state.lastText = text;
    state.lastResult = result;
    renderResult(result);
    addHistory(text, result);
    if (el.result.scrollIntoView) {
      el.result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  /* ---------- History (localStorage only) ---------- */

  function loadHistory() {
    try {
      var raw = localStorage.getItem(HISTORY_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) parsed = [];
      state.history = parsed.filter(function (item) {
        return item && typeof item.text === 'string' && typeof item.score === 'number' && typeof item.badge === 'string';
      }).slice(0, MAX_HISTORY);
    } catch (err) {
      state.history = [];
    }
  }

  function persistHistory() {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
    } catch (err) {
      /* storage may be full or blocked; keep history for this session only */
    }
  }

  function addHistory(text, result) {
    var shortText = text.length > 220 ? text.slice(0, 217) + '…' : text;
    state.history = state.history.filter(function (item) {
      return item.text !== shortText;
    });
    state.history.unshift({ text: shortText, score: result.score, badge: result.badge, at: Date.now() });
    state.history = state.history.slice(0, MAX_HISTORY);
    persistHistory();
    renderHistory();
  }

  function formatTime(ms) {
    try {
      return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(ms));
    } catch (err) {
      return '';
    }
  }

  function renderHistory() {
    var list = el.historyList;
    list.textContent = '';
    var empty = state.history.length === 0;
    el.historyEmpty.hidden = !empty;
    var clearBtn = $('clear-history');
    if (clearBtn) clearBtn.hidden = empty;

    state.history.forEach(function (item, index) {
      var li = document.createElement('li');
      var btn = make('button', 'history-btn');
      btn.type = 'button';
      btn.appendChild(make('span', 'badge badge-' + item.badge, t('badge_' + item.badge)));
      btn.appendChild(make('span', 'history-text', item.text));
      var meta = make('span', 'history-meta');
      meta.appendChild(make('span', '', formatTime(item.at)));
      meta.appendChild(make('span', '', item.score + '/100'));
      btn.appendChild(meta);
      btn.addEventListener('click', function () {
        el.message.value = state.history[index].text;
        runCheck(state.history[index].text);
      });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function clearHistory() {
    state.history = [];
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch (err) {
      /* ignore */
    }
    renderHistory();
  }

  /* ---------- Tabs ---------- */

  function selectView(name) {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var active = tabs[i].getAttribute('data-view') === name;
      tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
      tabs[i].setAttribute('tabindex', active ? '0' : '-1');
    }
    $('view-check').hidden = name !== 'check';
    $('view-how').hidden = name !== 'how';
  }

  /* ---------- Model ---------- */

  function updateStats() {
    var meta = (state.model && state.model.meta) || {};
    $('stat-rows').textContent = String(meta.dataset_rows || '–');
    $('stat-acc').textContent = typeof meta.test_accuracy === 'number' ? (meta.test_accuracy * 100).toFixed(1) + '%' : '–';
    $('stat-cv').textContent = typeof meta.cv5_accuracy_mean === 'number' ? (meta.cv5_accuracy_mean * 100).toFixed(1) + '%' : '–';
    $('stat-size').textContent = state.modelBytes ? Math.round(state.modelBytes / 1024) + ' KB' : '–';
    var features = (meta.word_features || 0) + (meta.char_features || 0);
    $('stat-feat').textContent = features ? String(features) : '–';
  }

  function initModel() {
    el.checkBtn.disabled = true;
    el.checkBtnLabel.textContent = t('loading_btn');
    fetch('js/model.json')
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.text();
      })
      .then(function (raw) {
        state.model = JSON.parse(raw);
        state.modelBytes = typeof Blob === 'function' ? new Blob([raw]).size : raw.length;
        state.ready = true;
        el.checkBtn.disabled = false;
        el.checkBtnLabel.textContent = t('check_btn');
        updateStats();
      })
      .catch(function () {
        el.checkBtnLabel.textContent = t('check_btn');
        showError(t('err_load_failed'));
      });
  }

  /* ---------- Service worker ---------- */

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {
        /* offline support is optional; the app still works while online */
      });
    });
  }

  /* ---------- Start ---------- */

  function init() {
    el.form = $('check-form');
    el.message = $('message');
    el.error = $('error-msg');
    el.checkBtn = $('check-btn');
    el.checkBtnLabel = $('check-btn-label');
    el.clearBtn = $('clear-btn');
    el.result = $('result');
    el.exampleList = $('example-list');
    el.historyList = $('history-list');
    el.historyEmpty = $('history-empty');

    try {
      var savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === 'hi' || savedLang === 'en') state.lang = savedLang;
    } catch (err) {
      /* default English */
    }
    loadHistory();
    applyLanguage();
    renderExamples();
    renderHistory();

    el.form.addEventListener('submit', function (event) {
      event.preventDefault();
      runCheck(el.message.value);
    });

    el.clearBtn.addEventListener('click', function () {
      el.message.value = '';
      hideError();
      el.result.hidden = true;
      state.lastResult = null;
      state.lastText = '';
      el.message.focus();
    });

    el.message.addEventListener('input', function () {
      if (!el.error.hidden) hideError();
    });

    var langButtons = document.querySelectorAll('.lang-btn');
    for (var i = 0; i < langButtons.length; i++) {
      langButtons[i].addEventListener('click', function (event) {
        setLanguage(event.currentTarget.getAttribute('data-lang'));
      });
    }

    var clearBtn = $('clear-history');
    if (clearBtn) clearBtn.addEventListener('click', clearHistory);

    var tabs = document.querySelectorAll('.tab');
    for (var j = 0; j < tabs.length; j++) {
      tabs[j].addEventListener('click', function (event) {
        var name = event.currentTarget.getAttribute('data-view');
        selectView(name);
        var panel = $(name === 'how' ? 'view-how' : 'view-check');
        if (panel && panel.focus) panel.focus({ preventScroll: false });
      });
      tabs[j].addEventListener('keydown', function (event) {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        var next = event.currentTarget.getAttribute('data-view') === 'check' ? 'how' : 'check';
        selectView(next);
        var nextTab = $(next === 'how' ? 'tab-how' : 'tab-check');
        if (nextTab) nextTab.focus();
      });
    }

    initModel();
    registerServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
