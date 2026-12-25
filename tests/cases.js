/*
 * ScamSense - shared test cases.
 * Used by tests/scamsense.test.js (Node) and tests/tests.html (browser).
 *
 * runCases(deps) takes the app functions and data, and returns
 * [{ name, pass, detail }] so both runners report the same checks.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ScamSenseCases = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function runCases(deps) {
    var checkMessage = deps.checkMessage;
    var badgeFor = deps.badgeFor;
    var model = deps.model;
    var examples = deps.examples || [];
    var fixture = deps.fixture || [];
    var modelProbability = deps.modelProbability;
    var modelDecision = deps.modelDecision;
    var results = [];

    function add(name, pass, detail) {
      results.push({ name: name, pass: !!pass, detail: detail || '' });
    }

    function ids(result) {
      return result.reasons.map(function (r) { return r.id; });
    }

    function brief(result) {
      return 'score ' + result.score + ', badge ' + result.badge + ', reasons [' + ids(result).join(', ') + ']';
    }

    function byId(id) {
      for (var i = 0; i < examples.length; i++) if (examples[i].id === id) return examples[i];
      return null;
    }

    /* 1. Clear scam -> High Risk */
    var scamKyc = byId('kyc_block');
    var r = checkMessage(scamKyc.text, model);
    add('Clear scam (KYC + fake link) gives High Risk', r.badge === 'high' && r.score >= 60,
      brief(r));

    var scamJob = byId('fake_job');
    r = checkMessage(scamJob.text, model);
    add('Clear scam (job + fee + phone) gives High Risk', r.badge === 'high' && r.score >= 60,
      brief(r));

    var scamUpi = byId('upi_refund');
    r = checkMessage(scamUpi.text, model);
    add('Clear scam (UPI refund trick) gives High Risk', r.badge === 'high' && r.score >= 60,
      brief(r));

    /* 2. Normal messages -> Safe */
    var normalIds = ['bank_alert', 'delivery_update', 'friend_message'];
    for (var n = 0; n < normalIds.length; n++) {
      var ex = byId(normalIds[n]);
      var rn = checkMessage(ex.text, model);
      add('Normal message "' + ex.tag.en + '" gives Safe', rn.badge === 'safe' && rn.score <= 24,
        brief(rn));
    }

    r = checkMessage('Dear parents, the school will remain closed on Friday for a local holiday. Classes will resume on Monday as usual.', model);
    add('Normal school notice gives Safe', r.badge === 'safe', brief(r));

    r = checkMessage('482913 is your OTP for login to HDFC Bank NetBanking. Do not share it with anyone. - HDFC Bank', model);
    add('Real bank OTP alert gives Safe and no OTP-ask reason',
      r.badge === 'safe' && ids(r).indexOf('asks_credentials') === -1, brief(r));

    r = checkMessage('Your package is out for delivery today. Share this OTP 4821 with the delivery agent to receive it.', model);
    add('Delivery OTP message gives Safe and no OTP-ask reason',
      r.badge === 'safe' && ids(r).indexOf('asks_credentials') === -1, brief(r));

    /* 3. Rule reasons appear when expected */
    r = checkMessage('Sir, please send Rs 500 to help@ybl on UPI to receive your refund.', model);
    add('UPI ask adds the upi_payment reason', ids(r).indexOf('upi_payment') !== -1, brief(r));

    r = checkMessage('Dear customer, please share the OTP you just received to cancel a transaction of Rs 8,999.', model);
    add('OTP ask adds the asks_credentials reason', ids(r).indexOf('asks_credentials') !== -1, brief(r));

    r = checkMessage('Your account will be blocked. Update KYC at http://sbi-kyc-update.xyz/login', model);
    add('Strange KYC link adds the link_fake reason', ids(r).indexOf('link_fake') !== -1, brief(r));

    r = checkMessage('Track your Amazon order at https://www.amazon.in/orders', model);
    add('Official Amazon link adds no link risk',
      ids(r).indexOf('link_fake') === -1 && ids(r).indexOf('link_short') === -1 && ids(r).indexOf('link_unknown') === -1,
      brief(r));

    r = checkMessage('Urgent! Last chance. Your electricity bill is unpaid and power will be cut tonight.', model);
    add('Urgency phrases add the urgency reason', ids(r).indexOf('urgency') !== -1, brief(r));

    r = checkMessage('Congratulations! You have won Rs 25,00,000 in the KBC lottery. Call 9876543211 and pay Rs 5,000 processing fee.', model);
    add('Lottery message adds prize, fee and phone reasons',
      ids(r).indexOf('prize') !== -1 && ids(r).indexOf('asks_fee') !== -1 && ids(r).indexOf('phone_number') !== -1 && r.badge === 'high',
      brief(r));

    /* 4. Hinglish and Devanagari */
    r = checkMessage(byId('otp_call_hinglish').text, model);
    add('Hinglish OTP scam gives High Risk', r.badge === 'high', brief(r));

    r = checkMessage('आपके खाते से 25 हजार रुपये कटने वाले हैं। इसे रोकने के लिए बैंक अधिकारी को तुरंत ओटीपी बताएं।', model);
    add('Devanagari OTP scam gives High Risk', r.badge === 'high', brief(r));

    r = checkMessage('आपका ओटीपी 483920 है। इसे किसी के साथ साझा न करें। बैंक कर्मचारी कभी ओटीपी नहीं मांगते।', model);
    add('Devanagari OTP alert does not add an OTP-ask reason', ids(r).indexOf('asks_credentials') === -1, brief(r));

    /* 5. Gallery examples */
    for (var g = 0; g < examples.length; g++) {
      var e = examples[g];
      var rg = checkMessage(e.text, model);
      add('Gallery example "' + e.tag.en + '" matches expected badge (' + e.expect + ')',
        rg.badge === e.expect, brief(rg));
    }

    /* 6. Empty input */
    var empty = checkMessage('', model);
    add('Empty input is handled', empty.empty === true && empty.score === 0 && empty.reasons.length === 0, brief(empty));

    var spaces = checkMessage('   \n\t  ', model);
    add('Whitespace-only input is handled', spaces.empty === true && spaces.score === 0 && spaces.reasons.length === 0, brief(spaces));

    var nothing = checkMessage(null, model);
    add('Null input is handled', nothing.empty === true && nothing.score === 0, brief(nothing));

    /* 7. Score stays in 0-100 for many inputs */
    var inputs = [
      scamKyc.text, scamJob.text, scamUpi.text,
      byId('bank_alert').text, byId('delivery_update').text, byId('friend_message').text,
      'hello', '1234567890', 'Rs', 'http://', 'a'.repeat(2000),
      'WIN WIN WIN MONEY MONEY MONEY '.repeat(60),
      '😀😀😀', 'आपका खाता', 'KYC KYC KYC KYC', '₹₹₹ ₹1,00,000 free',
      'Your OTP is 123456. Do not share it with anyone.'
    ];
    var inRange = true;
    var bad = '';
    for (var q = 0; q < inputs.length; q++) {
      var rq = checkMessage(inputs[q], model);
      var ok = typeof rq.score === 'number' && isFinite(rq.score) && rq.score >= 0 && rq.score <= 100 &&
        Math.floor(rq.score) === rq.score && ['safe', 'suspicious', 'high'].indexOf(rq.badge) !== -1;
      if (!ok) { inRange = false; bad += 'input ' + q + ': ' + brief(rq) + '; '; }
    }
    add('Risk score stays an integer between 0 and 100 for all test inputs', inRange, bad || 'all ' + inputs.length + ' inputs in range');

    /* 8. Badge thresholds */
    var thresholds = badgeFor(0) === 'safe' && badgeFor(24) === 'safe' && badgeFor(25) === 'suspicious' &&
      badgeFor(59) === 'suspicious' && badgeFor(60) === 'high' && badgeFor(100) === 'high';
    add('Badge thresholds are Safe 0-24, Suspicious 25-59, High Risk 60-100', thresholds,
      [0, 24, 25, 59, 60, 100].map(function (s) { return s + ':' + badgeFor(s); }).join(' '));

    /* 9. Advice key is a safe next step */
    var adv1 = checkMessage(scamUpi.text, model).adviceKey;
    var adv2 = checkMessage(byId('otp_call_hinglish').text, model).adviceKey;
    var adv3 = checkMessage(byId('bank_alert').text, model).adviceKey;
    var adv4 = checkMessage(scamKyc.text, model).adviceKey;
    add('Advice key matches the main risk (money / creds / safe / link)',
      adv1 === 'money' && adv2 === 'creds' && adv3 === 'safe' && adv4 === 'link',
      'upi=' + adv1 + ', otp=' + adv2 + ', bank alert=' + adv3 + ', kyc link=' + adv4);

    /* 10. Python and JavaScript model parity */
    var maxPDiff = 0;
    var maxZDiff = 0;
    for (var f = 0; f < fixture.length; f++) {
      var item = fixture[f];
      var pJs = modelProbability(item.text, model);
      var zJs = modelDecision(item.text, model);
      maxPDiff = Math.max(maxPDiff, Math.abs(pJs - item.p));
      maxZDiff = Math.max(maxZDiff, Math.abs(zJs - item.z));
    }
    add('JavaScript probability matches Python on ' + fixture.length + ' messages (within 0.005)',
      fixture.length > 0 && maxPDiff < 0.005,
      'max |p diff| = ' + maxPDiff.toExponential(3) + ', max |z diff| = ' + maxZDiff.toExponential(3));

    /* 11. Model metadata sanity */
    var meta = model.meta || {};
    var vocabOk = model.word.terms.length === model.word.idfs.length &&
      model.word.terms.length === model.word.coefs.length &&
      model.char.terms.length === model.char.idfs.length &&
      model.char.terms.length === model.char.coefs.length &&
      model.word.terms.length === meta.word_features &&
      model.char.terms.length === meta.char_features;
    add('Model arrays and metadata agree', vocabOk,
      'word ' + model.word.terms.length + ', char ' + model.char.terms.length);

    return results;
  }

  return { runCases: runCases };
});
