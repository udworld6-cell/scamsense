/*
 * ScamSense - one-tap example messages for the gallery.
 * 5 clear scam examples (Indian SMS / WhatsApp / UPI style, English and Hinglish)
 * and 3 harmless messages (bank alert, delivery update, friend's message).
 *
 * Browser global: window.ScamSenseExamples. Node: module.exports.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ScamSenseExamples = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    examples: [
      {
        id: 'upi_refund',
        tag: { en: 'UPI refund', hi: 'UPI refund' },
        expect: 'high',
        text: 'Dear customer, your UPI payment of Rs 4,999 failed. To get a refund, send Rs 1 to upi id refund.care@okaxis and share screenshot.'
      },
      {
        id: 'kyc_block',
        tag: { en: 'Account block / KYC', hi: 'Account block / KYC' },
        expect: 'high',
        text: 'Dear customer, your SBI account will be blocked today. Update your KYC immediately by clicking http://sbi-kyc-update.xyz/login'
      },
      {
        id: 'fake_job',
        tag: { en: 'Work from home job', hi: 'Work from home job' },
        expect: 'high',
        text: 'Work from home and earn Rs 3000 per day. Simple mobile typing job. Pay Rs 999 registration fee on UPI jobs@ybl. WhatsApp 9123456780.'
      },
      {
        id: 'otp_call_hinglish',
        tag: { en: 'OTP call (Hinglish)', hi: 'OTP call (Hinglish)' },
        expect: 'high',
        text: 'Hello, main bank se bol raha hoon. Aapke account se paise kat rahe hain. Turant OTP batayein taaki transaction rok sakein.'
      },
      {
        id: 'bijli_bill',
        tag: { en: 'Electricity bill', hi: 'Bijli bill' },
        expect: 'high',
        text: 'Urgent: Your electricity bill of Rs 3,450 is unpaid. Power will be cut tonight. Pay at http://bijli-bill-pay.xyz immediately.'
      },
      {
        id: 'bank_alert',
        tag: { en: 'Bank balance alert', hi: 'Bank balance alert' },
        expect: 'safe',
        text: 'Rs 1,250.00 debited from A/c XX4521 on 12-12-26 to VPA swiggy@ybl. Balance Rs 8,430.20. Not you? Call 18001234.'
      },
      {
        id: 'delivery_update',
        tag: { en: 'Delivery update', hi: 'Delivery update' },
        expect: 'safe',
        text: 'Your Amazon order #402-5566778 has been shipped. It will be delivered by tomorrow 9 pm. Track your package in the Amazon app.'
      },
      {
        id: 'friend_message',
        tag: { en: "Friend's message", hi: 'Dost ka message' },
        expect: 'safe',
        text: 'Bro did you finish the chemistry notes? I missed the last two classes.'
      }
    ]
  };
});
