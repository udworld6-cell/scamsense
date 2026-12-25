#!/usr/bin/env node
/*
 * Print real ScamSense app outputs (JS engine + js/model.json) as JSON.
 * tools/train_model.py runs this to embed real outputs in docs/MODEL_REPORT.md.
 *
 * Usage: node tools/demo_outputs.js
 */
'use strict';

const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const model = JSON.parse(fs.readFileSync(path.join(root, 'js', 'model.json'), 'utf8'));
const { checkMessage } = require(path.join(root, 'js', 'engine.js'));
const { examples } = require(path.join(root, 'js', 'examples.js'));

function run(entry) {
  const result = checkMessage(entry.text, model);
  return {
    id: entry.id || '',
    tag: entry.tag || { en: '', hi: '' },
    expect: entry.expect || '',
    text: entry.text,
    score: result.score,
    badge: result.badge,
    modelPoints: result.modelPoints,
    rulePoints: result.rulePoints,
    probability: Math.round(result.probability * 10000) / 10000,
    reasons: result.reasons.map((r) => ({ id: r.id, title: r.title, weight: r.weight })),
    adviceKey: result.adviceKey
  };
}

const probes = [
  {
    id: 'probe_upi_ask',
    text: 'Sir, please send Rs 500 to help@ybl on UPI to receive your refund.'
  },
  {
    id: 'probe_otp_alert',
    text: '482913 is your OTP for login to HDFC Bank NetBanking. Do not share it with anyone. - HDFC Bank'
  },
  {
    id: 'probe_lottery',
    text: 'Congratulations! Your mobile number has won Rs 25,00,000 in the KBC lottery. Call 9876543211 and pay Rs 5,000 processing fee.'
  },
  {
    id: 'probe_kyc_hinglish',
    text: 'Aapka SBI account aaj raat band ho jayega. Turant KYC update karne ke liye is link par click karein http://sbi-kyc-update.xyz'
  },
  {
    id: 'probe_school_notice',
    text: 'Dear parents, the school will remain closed on Friday for a local holiday. Classes will resume on Monday as usual.'
  },
  {
    id: 'probe_devanagari_scam',
    text: 'आपके खाते से 25 हजार रुपये कटने वाले हैं। इसे रोकने के लिए बैंक अधिकारी को तुरंत ओटीपी बताएं।'
  },
  {
    id: 'probe_delivery_otp',
    text: 'Your package is out for delivery today. Share this OTP 4821 with the delivery agent to receive it.'
  }
];

const output = {
  examples: examples.map(run),
  probes: probes.map(run)
};

process.stdout.write(JSON.stringify(output));
