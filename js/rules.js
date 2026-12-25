/*
 * ScamSense - rule signals.
 *
 * These rules look for clear scam signs (payment asks, OTP/PIN asks, fake links,
 * urgency, prizes, job offers and phone numbers). Each rule returns a plain-language
 * reason in English and Hinglish plus a weight that adds to the risk score.
 *
 * Browser global: window.ScamSenseRules. Node: module.exports.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ScamSenseRules = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SAFE_DOMAINS = [
    'sbi.co.in', 'onlinesbi.sbi', 'onlinesbi.com', 'hdfcbank.com', 'icicibank.com',
    'axisbank.com', 'kotak.com', 'pnb.bank.in', 'bankofbaroda.in', 'canarabank.com',
    'yesbank.in', 'idbibank.in', 'indusind.com', 'rbi.org.in', 'npci.org.in',
    'bhimupi.org.in', 'paytm.com', 'phonepe.com', 'google.com', 'amazon.in',
    'amazon.com', 'amzn.in', 'amzn.to', 'flipkart.com', 'fkrt.it', 'myntra.com',
    'swiggy.com', 'zomato.com', 'blinkit.com', 'jiomart.com', 'airtel.in', 'jio.com',
    'myjio.com', 'vodafoneidea.com', 'indiapost.gov.in', 'irctc.co.in',
    'incometax.gov.in', 'parivahan.gov.in', 'uidai.gov.in', 'licindia.in',
    'apollopharmacy.in', 'pharmeasy.in', '1mg.com', 'netflix.com', 'microsoft.com',
    'apple.com', 'whatsapp.com', 'wa.me', 'instagram.com', 'facebook.com',
    'linkedin.com', 'youtube.com', 'x.com', 'twitter.com', 't.me', 'telegram.me',
    'incometax.gov.in', 'epfindia.gov.in', 'scholarships.gov.in', 'digilocker.gov.in'
  ];

  var SHORTENERS = [
    'bit.ly', 'tinyurl.com', 't.co', 'rb.gy', 'cutt.ly', 'shorturl.at', 'is.gd',
    'tiny.cc', 'rebrand.ly', 'ow.ly', 'buff.ly', 'clck.ru', 'lc.chat', 's.id',
    'surl.li', 'v.gd', 'tiny.one', 'lnkd.in', 'dlvr.it', 'shrtco.de', 'adf.ly',
    'bit.do', 'goo.gl', 'mcaf.ee', 'bl.ink', 'shorturl.icu', 'rb.link'
  ];

  var RISKY_TLDS = [
    'xyz', 'top', 'site', 'online', 'click', 'link', 'live', 'icu', 'buzz', 'tk',
    'ml', 'ga', 'cf', 'gq', 'work', 'club', 'shop', 'store', 'sbs', 'cfd', 'rest',
    'fit', 'cam', 'bid', 'vip', 'fun', 'pw', 'loan', 'win', 'date', 'review', 'trade',
    'stream', 'download', 'racing', 'party', 'science', 'country', 'cricket', 'faith',
    'webcam', 'ink', 'bond', 'lol', 'mom', 'uno', 'quest', 'monster', 'cyou', 'bar',
    'zip', 'mov', 'info'
  ];

  var PHISH_WORDS = [
    'kyc', 'pan', 'bank', 'sbi', 'hdfc', 'icici', 'axis', 'kotak', 'pnb', 'yono',
    'netbanking', 'secure', 'verify', 'login', 'update', 'upi', 'refund', 'paytm',
    'amazon', 'flipkart', 'whatsapp', 'google', 'gmail', 'facebook', 'insta',
    'netflix', 'post', 'fedex', 'courier', 'parcel', 'delivery', 'bijli', 'bill',
    'loan', 'job', 'prize', 'lottery', 'claim', 'reward', 'gift', 'card', 'aadhaar',
    'sim', 'emi', 'lic', 'itr', 'fastag', 'recharge', 'broadband', 'account',
    'sarkari', 'yojana', 'result', 'clearance', 'redelivery', 'payout', 'policy',
    'insure', 'support', 'help', 'care'
  ];

  var BANK_BRANDS = [
    'sbi', 'state bank', 'hdfc', 'icici', 'axis bank', 'kotak', 'pnb',
    'punjab national', 'bank of baroda', 'canara bank', 'union bank', 'yes bank',
    'indusind', 'idfc'
  ];

  // TLD list for finding links written without http:// or www.
  var TLD_LIST = [
    'com', 'in', 'net', 'org', 'co', 'info', 'xyz', 'top', 'site', 'online', 'click',
    'link', 'live', 'icu', 'buzz', 'tk', 'ml', 'ga', 'cf', 'gq', 'work', 'club',
    'shop', 'store', 'app', 'me', 'io', 'cc', 'sbs', 'cfd', 'rest', 'fit', 'cam',
    'bid', 'vip', 'pro', 'fun', 'pw', 'asia', 'us', 'uk', 'ru', 'cn', 'to', 'ly',
    'gl', 'gd', 'st', 'ws', 'biz', 'name', 'mobi', 'tech', 'space', 'website',
    'press', 'host', 'support', 'help', 'win', 'loan', 'date', 'review', 'trade',
    'stream', 'download', 'racing', 'party', 'science', 'country', 'cricket',
    'faith', 'webcam', 'ink', 'bond', 'lol', 'monster', 'quest', 'cyou', 'bar',
    'money', 'finance', 'capital', 'expert', 'life', 'world', 'today', 'email',
    'group', 'news', 'blog', 'digital', 'agency', 'solutions', 'services', 'network',
    'systems', 'studio', 'design', 'dev', 'ai', 'cloud', 'video', 'media', 'chat',
    'social', 'team', 'zone', 'city', 'plus', 'one', 'best', 'gold', 'fyi', 'page',
    'run', 'show', 'talk', 'wiki', 'zip', 'move'
  ];

  var URL_RE = new RegExp(
    '(?:https?:\\/\\/|www\\.)[^\\s<>"\']+' +
    '|\\b[a-z0-9][a-z0-9-]{0,62}(?:\\.[a-z0-9-]{1,63})+\\.(?:' + TLD_LIST.join('|') + ')\\b(?![a-z0-9-])',
    'g'
  );

  var SEND_VERB = '(send\\w*|sent|pay\\w*|paid|transfer\\w*|deposit\\w*|bhej\\w*|scan\\w*|approve\\w*|accept\\w*|bhar\\w*|jama kar\\w*)';

  function stripTld(host) {
    var parts = host.split('.');
    return parts[parts.length - 1];
  }

  function hostMatches(host, domains) {
    for (var i = 0; i < domains.length; i++) {
      if (host === domains[i] || host.slice(-(domains[i].length + 1)) === '.' + domains[i]) return true;
    }
    return false;
  }

  /** Find links in the lowercased text and return their host names. */
  function extractHosts(text) {
    var found = [];
    var seen = Object.create(null);
    var match;
    URL_RE.lastIndex = 0;
    while ((match = URL_RE.exec(text)) !== null) {
      var raw = match[0].replace(/[).,;:!?'"]+$/g, '');
      var host = raw.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].split('?')[0].split('#')[0];
      if (!host || host.indexOf('.') < 0) continue;
      if (seen[host]) continue;
      seen[host] = true;
      found.push(host);
    }
    return found;
  }

  /**
   * Classify one host: safe | short | fake | unknown.
   * brandMentioned = true when the message names a bank but links elsewhere.
   */
  function classifyHost(host, brandMentioned) {
    if (hostMatches(host, SAFE_DOMAINS)) return 'safe';
    if (hostMatches(host, SHORTENERS)) return 'short';
    if (host.indexOf('xn--') >= 0) return 'fake';
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return 'fake';
    if (RISKY_TLDS.indexOf(stripTld(host)) >= 0) return 'fake';
    for (var i = 0; i < PHISH_WORDS.length; i++) {
      if (host.indexOf(PHISH_WORDS[i]) >= 0) return 'fake';
    }
    if (brandMentioned) return 'fake';
    return 'unknown';
  }

  function has(text, re) {
    re.lastIndex = 0;
    return re.test(text);
  }

  /** Remove "do not share OTP" style phrases before checking for OTP/PIN asks. */
  function stripSafeCredentialMentions(text) {
    return text
      .replace(/\b(do not|don't|dont|never|kindly do not|please do not)\s+shar\w*\b[^.!?]*?\b(otp|pin|cvv|password|passcode|code)\b/g, ' ')
      .replace(/\b(do not|don't|dont|never)\s+(tell|give|send|forward|reveal|read)\b[^.!?]*?\b(otp|pin|cvv|password|passcode|code)\b/g, ' ')
      .replace(/\bshar\w*\b[^.!?]{0,30}\b(na|mat)\b[^.!?]{0,15}\b(kar\w*|karein|karna|kijiye|dein|dena)\b/g, ' ')
      .replace(/\b(otp|pin|cvv|password)\b[^.!?]{0,35}\b(na|mat)\b[^.!?]{0,12}\b(kar\w*|karein|karna|bhej\w*|bat\w*|share)\b/g, ' ')
      .replace(/(साझा|शेयर)\s*(न|मत)\s*(करें|करे|करना|कीजिए)/g, ' ')
      .replace(/(ओटीवी|ओटीपी|पिन|सीवीवी|पासवर्ड)[^।.]{0,45}(नहीं|न|मत)\s*(बताएं|भेजें|दें|करें|करे|साझा)/g, ' ');
  }

  /**
   * Evaluate all rule signals for a message.
   * Returns { signals: [...], score: number (capped), adviceKey: string|null }.
   */
  function evaluateRules(rawText) {
    var text = String(rawText == null ? '' : rawText).toLowerCase().replace(/\s+/g, ' ').trim();
    var signals = [];
    if (!text) return { signals: signals, score: 0, adviceKey: null };

    function add(id, weight, en, hi, detail) {
      signals.push({ id: id, weight: weight, title: { en: en, hi: hi }, detail: detail || '' });
    }

    /* ---------- Links ---------- */
    var hosts = extractHosts(text);
    var brandMentioned = false;
    for (var b = 0; b < BANK_BRANDS.length; b++) {
      if (text.indexOf(BANK_BRANDS[b]) >= 0) { brandMentioned = true; break; }
    }
    var fakeHosts = [], shortHosts = [], unknownHosts = [];
    for (var h = 0; h < hosts.length; h++) {
      var kind = classifyHost(hosts[h], brandMentioned);
      if (kind === 'fake') fakeHosts.push(hosts[h]);
      else if (kind === 'short') shortHosts.push(hosts[h]);
      else if (kind === 'unknown') unknownHosts.push(hosts[h]);
    }
    if (fakeHosts.length) {
      add('link_fake', 16,
        'Link goes to a fake or look-alike website',
        'Link ek fake website par le ja raha hai', fakeHosts[0]);
    } else if (shortHosts.length) {
      add('link_short', 10,
        'Link is shortened, so it hides the real website',
        'Chhota link asli website chhupa raha hai', shortHosts[0]);
    } else if (unknownHosts.length) {
      add('link_unknown', 6,
        'Link goes to an unknown website',
        'Link ek anjaan website par le ja raha hai', unknownHosts[0]);
    }
    if (hosts.length && has(text, /\b(click|tap|open)\b[^.!?]{0,25}\b(link|here|url|website)\b|(link|is link)\s+(par|ko)?\s*(click|khol\w*)/)) {
      add('click_link', 8,
        'Tells you to click a link',
        'Aapko link par click karne ko kehta hai');
    }

    /* ---------- OTP / PIN / CVV ask ---------- */
    var credText = stripSafeCredentialMentions(text);
    var credWords = '(otp|o\\.t\\.p|pin|cvv|password|passcode|pass code|upi pin|atm pin|card number|debit card number|aadhaar number|aadhar number|internet banking password|net banking password)';
    var askVerbs = '(shar\\w*|send\\w*|sent|tell\\w*|told|giv\\w*|given|forward\\w*|enter\\w*|provid\\w*|confirm\\w*|read\\w*|batao|bataen|batayein|batana|bataiye|bataao|bhej\\w*|daal\\w*|dal\\w*|whatsapp\\w*|message\\w*|reply|type\\w*|submit\\w*)';
    var credA = new RegExp('\\b' + askVerbs + '\\b[^.!?]{0,45}\\b' + credWords + '\\b');
    var credB = new RegExp('\\b' + credWords + '\\b[^.!?]{0,30}\\b(shar\\w*|send\\w*|bhej\\w*|batao|bataen|batayein|batana|bataiye|daal\\w*|dal\\w*|enter\\w*|dena|de dein|dein|forward\\w*|provid\\w*)\\b');
    var credC = /\b(with|using)\s+(your\s+)?(upi pin|atm pin|otp|pin|cvv|password|card details)\b/;
    var credHi = /(ओटीपी|पिन|सीवीवी|पासवर्ड|आधार नंबर|पैन नंबर)[^।.]{0,45}(भेजें|भेजे|बताएं|बताइए|साझा करें|साझा करे|डालें|दें|शेयर करें)/;
    var deliveryOtp = /\b(delivery|delivery agent|courier|parcel|package|order)\b/.test(text) &&
      !/\b(pin|cvv|password|card|upi|refund|rs\.?|₹|pay|account|kyc|bank)\b/.test(text) &&
      !/(ओटीपी|पिन|पैसे|खाता|रुपये)/.test(text);
    if (!deliveryOtp && (has(credText, credA) || has(credText, credB) || has(credText, credC) || has(credText, credHi))) {
      add('asks_credentials', 24,
        'Asks for OTP, PIN, CVV or other private details',
        'OTP, PIN, CVV ya koi private detail maang raha hai');
    }

    /* ---------- UPI payment / money transfer ask ---------- */
    var upi1 = /\b(send|sent|pay|paying|paid|paye|transfer|transferring|deposit|depositing|bhejein|bhejo|bhejdo|bhej|bhejna|bhejiye|bheje|scan|approve|accept|bharo|bharein|bhar)\b[^.!?]{0,35}\b(rs\.?|₹|re\.?|inr)?\s*\d[\d,]*\b[^.!?]{0,45}\b(upi|gpay|google pay|phonepe|paytm|bhim|qr|collect request|payment request|@[a-z][a-z0-9.]{1,})\b/;
    var upi2 = /\b(send|sent|pay|paying|paid|transfer|transferring|deposit|depositing|bhej\w*|scan\w*|approve\w*|accept\w*)\b[^.!?]{0,30}\b(upi|gpay|google pay|phonepe|paytm|bhim|qr|collect request|payment request)\b/;
    var upi3 = /\b(payment request|collect request|money transfer request|refund request|transfer request)\b/;
    var upi4 = /\b(upi|gpay|google pay|phonepe|paytm|bhim)\b[^.!?]{0,30}\b(bhej\w*|send\w*|pay|paying|paid|transfer\w*|deposit\w*|scan\w*|approve\w*|accept\w*)\b/;
    var upi5 = /@(okaxis|oksbi|okicici|okhdfcbank|ybl|paytm|axl|ibl|apl|upi)\b[^.!?]{0,45}\b(bhej\w*|send\w*|pay|paying|paid|transfer\w*|deposit\w*|scan\w*|approve\w*|accept\w*)\b/;
    if (has(text, upi1) || has(text, upi2) || has(text, upi3) || has(text, upi4) || has(text, upi5)) {
      add('upi_payment', 20,
        'Asks you to pay or send money on UPI',
        'Aapko UPI par paisa bhejne ya pay karne ko kehta hai');
    }

    /* ---------- Advance fee ask ---------- */
    var fee1 = /\b(registration|processing|joining|delivery|verification|activation|security|booking|clearance|customs|redelivery|maintenance|release|training|file|insurance|service|advance|reattempt|interview|card|visa|police verification|re-?verification)\s+(fee|fees|charge|charges|deposit|amount|cost)\b/;
    var fee2 = /\b(pay|pays|paying|paid|paye)\b[^.!?]{0,30}\b(rs\.?|₹|inr)\s*\d[\d,]*/;
    var fee3 = /\b(rs\.?|₹|inr)\s*\d[\d,]*\b[^.!?]{0,30}\b(fee|fees|charge|charges|deposit|shulk|शुल्क|फीस)\b/;
    var fee4 = /\b(fee|fees|charge|charges|deposit|shulk)\b[^.!?]{0,25}\b(bhej\w*|pay|paying|paid|send\w*|transfer\w*|deposit\w*|bhar\w*|jama\w*|karein|karo)\b/;
    var fee5 = /(शुल्क|फीस)[^।.]{0,45}(भरें|भेजें|जमा करें|दें|भरो|जमा करें)/;
    var fee6 = /\d[\d,]*\s*(rupees?|rupaye|rupay)\b[^.!?]{0,25}\b(fee|fees|charge|shulk|शुल्क|फीस|deposit)\b/;
    if (has(text, fee1) || has(text, fee2) || has(text, fee3) || has(text, fee4) || has(text, fee5) || has(text, fee6)) {
      add('asks_fee', 16,
        'Asks you to pay a fee or charge first',
        'Pehle fee ya charge bhejne ko kehta hai');
    }

    /* ---------- KYC / account block threat ---------- */
    var kycSafe = /successfully|no further action|no action (is )?(needed|required)|already (linked|updated|verified)|सफलतापूर्वक|अपडेट हो गया|कोई कार्रवाई/.test(text);
    var kyc1 = /\b(kyc|re-?kyc|pan card|pan number|aadhaar|aadhar|sim)\b[^.!?]{0,50}\b(expir\w*|incomplete|pending|not linked|not updated|not verified|failed|missing|blocked|rejected|clear|non compliance|non updated)\b/;
    var kyc2 = /\b(update|complete|verify|re-?verify|link|upload|submit|confirm)\b[^.!?]{0,40}\b(kyc|re-?kyc|pan card|pan number|pan\b|aadhaar|aadhar)\b/;
    var kyc3 = /\bkyc\b[^.!?]{0,30}\b(update|verify|complete|link|upload|submit|kar\w*|karna|karein|kijiye|ke liye|nahi|na)\b/;
    var kyc4 = /\b(account|khata|खाता|sim|card|connection|policy|fastag|emi)\b[^.!?]{0,30}\b(will be|is|has been|gets?|ho jayega|ho gaya|हो जाएगा|कर दिया जाएगा|कर दिया गया|block ho)\b[^.!?]{0,25}\b(block\w*|suspend\w*|freez\w*|deactivat\w*|closed|disconnect\w*|band|बंद|ब्लॉक)\b/;
    var kyc5 = /\b(account|khata|खाता|sim|card|policy|connection|fastag)\b[^.!?]{0,30}\b(block\w*|band\b|बंद|ब्लॉक)\b/;
    var kyc6 = !kycSafe && /(केवाईसी|खाता|बैंक खाता|सिम)[^।.]{0,45}(बंद|ब्लॉक)/.test(text);
    var kyc7 = !kycSafe && (/\b(kyc|re-?kyc|pan|aadhaar|aadhar)\b[^.!?]{0,40}\b(link\w*|updat\w*|verif\w*|kar\w*|karein|karna|kijiye|ke liye)\b/.test(text) || has(text, /(केवाईसी|आधार|पैन)[^।.]{0,30}(अपडेट|लिंक|सत्यापन|करें)/));
    if (has(text, kyc1) || has(text, kyc2) || has(text, kyc3) || has(text, kyc4) || has(text, kyc5) || kyc6 || kyc7) {
      add('kyc_block', 14,
        'Talks about KYC, PAN or blocking your account',
        'KYC, PAN ya account band hone ki baat karta hai');
    }

    /* ---------- Urgency / threat ---------- */
    var urgency = /\b(urgent\w*|immediately|last chance|last warning|final (notice|warning|reminder)|within \d+ (hour|hours|minute|minutes|day|days|ghante|din)|in \d+ (hour|hours|minute|minutes|second|seconds|ghante|din)|tonight|aaj raat tak|aaj hi|turant|foran|abhi link|jaldi karein|jaldi karo|seats? limited|limited seats|only \d+ seats? left|hurry|expires? (today|tonight)|before midnight|only today|only for today|act now|time is running out|will be (blocked|disconnected|deactivated|suspended|frozen|closed|cut|blacklisted|deleted|returned|terminated)|will stop working|will be charged|or you will be arrested|legal action)\b|(तुरंत|आज रात|बंद कर दिया जाएगा|काट दी जाएगी)/;
    if (has(text, urgency)) {
      add('urgency', 12,
        'Creates urgency or a threat',
        'Jaldi karne ka dabav ya dhamki deta hai');
    }

    /* ---------- Prize / lottery / cashback ---------- */
    var prize = /\b(lottery|jackpot|bumper (draw|prize|offer)|lucky (draw|winner|winners|number)|you (have )?won|you won|winner|cash prize|prize|inaam|inam|cashback|free gift|gift card|gift voucher|free iphone|scratch card|reward of|jeeta hai|jeete|free holiday|free netflix|free data|free followers)\b|(बधाई हो|विजेता|इनाम|लकी ड्रॉ|पुरस्कार|जीता है|मुफ्त आईफोन)/;
    if (has(text, prize)) {
      add('prize', 16,
        'Promises a prize, lottery or cashback',
        'Inaam, lottery ya cashback ka lalach deta hai');
    }

    /* ---------- Job offer ---------- */
    var job = /\b(work from home|part[- ]time job|job offer|data entry|typing job|online job|copy paste job|form filling job|earn (rs\.?|₹)?\s*[\d,]+\s*(per|daily|every|a day|roz|rozana)|(rs\.?|₹)\s*[\d,]+\s*(per day|daily|a day|roz|rozana)|earn from home|earn money online|daily income|no experience|no interview|hiring now|urgent requirement|naukri alert|ghar baithe|ghar se kaam|rozana|kamayein|kamaye|कमाएं|नौकरी|घर बैठे|टाइपिंग|joining fee|activation fee)\b/;
    if (has(text, job)) {
      add('job_offer', 14,
        'Offers a job with easy money',
        'Aasan paise wali naukri ka offer deta hai');
    }

    /* ---------- Phone number ---------- */
    var phone = /(?:\+?91[\s-]?)?\b[6-9]\d{9}\b|\b[6-9]\d{4}[\s-]\d{5}\b/;
    if (has(text, phone)) {
      add('phone_number', 6,
        'Asks you to call or message a phone number',
        'Aapko phone number par call ya message karne ko kehta hai');
    }

    /* ---------- Total ---------- */
    var total = 0;
    for (var s = 0; s < signals.length; s++) total += signals[s].weight;
    var score = Math.min(55, total);

    /* ---------- Best next step ---------- */
    function hasId(id) {
      for (var i = 0; i < signals.length; i++) if (signals[i].id === id) return true;
      return false;
    }
    var adviceKey = null;
    if (hasId('asks_credentials')) adviceKey = 'creds';
    else if (hasId('upi_payment') || hasId('asks_fee')) adviceKey = 'money';
    else if (hasId('link_fake') || hasId('link_short') || hasId('link_unknown')) adviceKey = 'link';
    else if (hasId('prize')) adviceKey = 'prize';
    else if (hasId('job_offer')) adviceKey = 'job';
    else if (hasId('phone_number')) adviceKey = 'phone';
    else if (hasId('kyc_block') || hasId('urgency')) adviceKey = 'check';

    return { signals: signals, score: score, adviceKey: adviceKey };
  }

  return {
    evaluateRules: evaluateRules,
    extractHosts: extractHosts,
    classifyHost: classifyHost,
    stripSafeCredentialMentions: stripSafeCredentialMentions,
    SAFE_DOMAINS: SAFE_DOMAINS,
    SHORTENERS: SHORTENERS
  };
});
