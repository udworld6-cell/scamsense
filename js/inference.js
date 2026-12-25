/*
 * ScamSense - pure JavaScript inference for the exported TF-IDF + Logistic Regression model.
 *
 * This file mirrors the scikit-learn pipeline in tools/train_model.py:
 *   - word n-grams 1-2 (token pattern \b\w\w+\b, Unicode aware)
 *   - character n-grams 3-5 with analyzer="char_wb" (padded inside word boundaries)
 *   - TF-IDF with smooth idf and L2 norm per block
 *   - LogisticRegression decision function + sigmoid
 *
 * It works in the browser (window.ScamSenseInference) and in Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ScamSenseInference = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Same as Python str.lower() for the text we handle. */
  function normalizeText(text) {
    return String(text == null ? '' : text).toLowerCase();
  }

  /**
   * Word tokens: equivalent of Python re.findall(r"\b\w\w+\b", text).
   * \w in Python (str) matches Unicode letters, digits and underscore.
   */
  function tokenizeWords(text) {
    var lower = normalizeText(text);
    var matches = lower.match(/[\p{L}\p{N}_]{2,}/gu);
    return matches ? matches : [];
  }

  /** Word unigrams + bigrams, in the same order as sklearn's _word_ngrams. */
  function wordFeatures(text, minN, maxN) {
    minN = minN || 1;
    maxN = maxN || 2;
    var tokens = tokenizeWords(text);
    var out = [];
    var n, i;
    for (n = minN; n <= maxN; n++) {
      if (n > tokens.length) break;
      for (i = 0; i + n <= tokens.length; i++) {
        out.push(tokens.slice(i, i + n).join(' '));
      }
    }
    return out;
  }

  /**
   * Character n-grams inside word boundaries, same as sklearn's _char_wb_ngrams.
   * Each whitespace token is padded with one space on both sides.
   */
  function charWbNgrams(text, minN, maxN) {
    minN = minN || 3;
    maxN = maxN || 5;
    var lower = normalizeText(text).replace(/\s\s+/g, ' ');
    var words = lower.split(/\s+/);
    var out = [];
    for (var wi = 0; wi < words.length; wi++) {
      if (!words[wi]) continue;
      var w = ' ' + words[wi] + ' ';
      var wLen = w.length;
      for (var n = minN; n <= maxN; n++) {
        var offset = 0;
        out.push(w.slice(offset, offset + n));
        while (offset + n < wLen) {
          offset += 1;
          out.push(w.slice(offset, offset + n));
        }
        if (offset === 0) break; // short word: count once
      }
    }
    return out;
  }

  var indexCache = typeof WeakMap === 'function' ? new WeakMap() : null;

  function buildIndex(model) {
    var index = { word: Object.create(null), char: Object.create(null) };
    var i;
    for (i = 0; i < model.word.terms.length; i++) index.word[model.word.terms[i]] = i;
    for (i = 0; i < model.char.terms.length; i++) index.char[model.char.terms[i]] = i;
    return index;
  }

  function getIndex(model) {
    if (!indexCache) return buildIndex(model);
    var cached = indexCache.get(model);
    if (!cached) {
      cached = buildIndex(model);
      indexCache.set(model, cached);
    }
    return cached;
  }

  /**
   * TF-IDF (smooth idf, L2 norm) dot product with the logistic coefficients for one block.
   */
  function blockScore(features, block, index) {
    var counts = new Map();
    for (var i = 0; i < features.length; i++) {
      var idx = index[features[i]];
      if (idx !== undefined) counts.set(idx, (counts.get(idx) || 0) + 1);
    }
    if (counts.size === 0) return 0;

    var normSq = 0;
    var pairs = [];
    counts.forEach(function (tf, idx) {
      var v = tf * block.idfs[idx];
      pairs.push([idx, v]);
      normSq += v * v;
    });
    var norm = Math.sqrt(normSq);
    if (norm === 0) return 0;

    var z = 0;
    for (var j = 0; j < pairs.length; j++) {
      z += block.coefs[pairs[j][0]] * (pairs[j][1] / norm);
    }
    return z;
  }

  /** Raw logistic decision value (log-odds) for one message. */
  function modelDecision(text, model) {
    var index = getIndex(model);
    var settings = model.tfidf || {};
    var wordRange = (settings.word && settings.word.ngram_range) || [1, 2];
    var charRange = (settings.char && settings.char.ngram_range) || [3, 5];
    var zWord = blockScore(wordFeatures(text, wordRange[0], wordRange[1]), model.word, index.word);
    var zChar = blockScore(charWbNgrams(text, charRange[0], charRange[1]), model.char, index.char);
    return zWord + zChar + model.intercept;
  }

  function sigmoid(z) {
    if (z > 30) return 1;
    if (z < -30) return 0;
    return 1 / (1 + Math.exp(-z));
  }

  /** Probability (0 to 1) that the message is spam, from the exported model. */
  function modelProbability(text, model) {
    return sigmoid(modelDecision(text, model));
  }

  return {
    normalizeText: normalizeText,
    tokenizeWords: tokenizeWords,
    wordFeatures: wordFeatures,
    charWbNgrams: charWbNgrams,
    modelDecision: modelDecision,
    modelProbability: modelProbability,
    sigmoid: sigmoid
  };
});
