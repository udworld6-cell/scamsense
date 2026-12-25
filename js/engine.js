/*
 * ScamSense - scoring engine.
 *
 * Combines the AI model probability (65% of the 0-100 risk score) with the rule
 * signals (up to 55 points). A message with clear scam signs and a high model
 * probability reaches High Risk. A normal message with no scam signs stays Safe.
 *
 * Badges: 0-24 Safe, 25-59 Suspicious, 60-100 High Risk.
 *
 * Browser global: window.ScamSenseEngine. Node: module.exports.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./inference.js'), require('./rules.js'));
  } else {
    root.ScamSenseEngine = factory(root.ScamSenseInference, root.ScamSenseRules);
  }
})(typeof self !== 'undefined' ? self : this, function (inference, rules) {
  'use strict';

  var MODEL_WEIGHT = 0.65;
  var RULE_CAP = 55;
  var SAFE_MAX = 24;
  var SUSPICIOUS_MAX = 59;

  var TEXT = {
    model_scam: {
      en: 'The AI model found word patterns common in scam messages',
      hi: 'AI model ko isme scam wale pattern mile'
    },
    model_ham: {
      en: 'The AI model found this text looks like normal messages',
      hi: 'AI model ke hisaab se yeh text normal message jaisa hai'
    }
  };

  function badgeFor(score) {
    if (score >= SUSPICIOUS_MAX + 1) return 'high';
    if (score >= SAFE_MAX + 1) return 'suspicious';
    return 'safe';
  }

  /**
   * Check one message.
   * @param {string} rawText
   * @param {object} model  the parsed js/model.json
   * @returns {object} result
   */
  function checkMessage(rawText, model) {
    var text = String(rawText == null ? '' : rawText).replace(/\s+/g, ' ').trim();
    if (!text) {
      return {
        empty: true,
        score: 0,
        badge: 'safe',
        probability: 0,
        modelPoints: 0,
        rulePoints: 0,
        reasons: [],
        adviceKey: 'empty'
      };
    }

    var probability = inference.modelProbability(text, model);
    var ruleResult = rules.evaluateRules(text);

    var modelPoints = Math.round(MODEL_WEIGHT * 100 * probability);
    var rulePoints = Math.min(RULE_CAP, ruleResult.score);
    var score = Math.max(0, Math.min(100, Math.round(modelPoints + rulePoints)));
    var badge = badgeFor(score);

    var reasons = [];
    var modelLooksScam = probability >= 0.5;
    reasons.push({
      id: 'ai_model',
      kind: 'model',
      weight: modelPoints,
      title: modelLooksScam ? TEXT.model_scam : TEXT.model_ham,
      detail: 'p=' + probability.toFixed(2)
    });

    var sorted = ruleResult.signals.slice().sort(function (a, b) { return b.weight - a.weight; });
    for (var i = 0; i < sorted.length; i++) {
      reasons.push({
        id: sorted[i].id,
        kind: 'rule',
        weight: sorted[i].weight,
        title: sorted[i].title,
        detail: sorted[i].detail || ''
      });
    }

    var adviceKey = ruleResult.adviceKey;
    if (!adviceKey) adviceKey = badge === 'safe' ? 'safe' : 'check';

    return {
      empty: false,
      score: score,
      badge: badge,
      probability: probability,
      modelPoints: modelPoints,
      rulePoints: rulePoints,
      reasons: reasons,
      adviceKey: adviceKey
    };
  }

  return {
    checkMessage: checkMessage,
    badgeFor: badgeFor,
    MODEL_WEIGHT: MODEL_WEIGHT,
    RULE_CAP: RULE_CAP,
    SAFE_MAX: SAFE_MAX,
    SUSPICIOUS_MAX: SUSPICIOUS_MAX
  };
});
