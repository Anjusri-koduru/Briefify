import crypto from 'crypto';

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

export function normalizeText(text = '') {
  return String(text).replace(/\s+/g, ' ').trim().toLowerCase();
}

export function quoteExistsInSource(quote, source) {
  if (!quote || !source) return false;
  const nQuote = normalizeText(quote).replace(/^["'“”‘’]+|["'“”‘’]+$/g, '');
  if (nQuote.length < 3) return false;
  return normalizeText(source).includes(nQuote);
}

function splitSentences(text = '') {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

const VAGUE_TERMS = [
  {
    term: 'modern',
    explanation: 'Design aesthetics are subjective and mean different things to different clients.',
    question: 'Can you share 2–3 reference websites or describe what "modern" means visually for your brand?',
  },
  {
    term: 'simple',
    explanation: '"Simple" could mean minimal features, fewer pages, or a clean visual layout.',
    question: 'When you say "simple", do you mean minimal visual styling, a limited feature set, or both?',
  },
  {
    term: 'user-friendly',
    explanation: 'Usability expectations vary by audience technical skill and device usage.',
    question: 'Who is your primary target audience, and are there specific usability or accessibility standards needed?',
  },
  {
    term: 'user friendly',
    explanation: 'Usability expectations vary by audience technical skill and device usage.',
    question: 'Who is your primary target audience, and are there specific usability or accessibility standards needed?',
  },
  {
    term: 'fast',
    explanation: 'Performance lacks a measurable target (page load time, delivery speed, or API latency).',
    question: 'Does "fast" refer to website loading performance targets, or a quick project delivery schedule?',
  },
  {
    term: 'asap',
    explanation: 'No concrete calendar deadline or launch milestone is defined.',
    question: 'What is your exact target launch date or milestone schedule?',
  },
  {
    term: 'quickly',
    explanation: 'Urgency is expressed without specifying a calendar date or duration.',
    question: 'What is your expected delivery date, and are you open to a phased MVP launch?',
  },
  {
    term: 'professional',
    explanation: 'Brand tone, typography, color palette, and imagery standards are not defined.',
    question: 'Do you already have brand guidelines (logo, colors, fonts), or should they be designed?',
  },
  {
    term: 'attractive',
    explanation: 'Visual appeal is subjective and needs examples to avoid redesign iterations.',
    question: 'What visual style, color palette, or competitor examples do you consider attractive?',
  },
  {
    term: 'secure',
    explanation: 'Security scope varies widely (SSL, authentication, encryption, GDPR/PCI compliance, audits).',
    question: 'Which specific security requirements apply (e.g., HTTPS, role-based access, 2FA, compliance standards)?',
  },
  {
    term: 'advanced',
    explanation: 'Advanced features are unspecified and could significantly alter scope and cost.',
    question: 'Which specific "advanced" features or workflows do you expect in the first release?',
  },
  {
    term: 'soon',
    explanation: 'Delivery timeframe is not anchored to a concrete date.',
    question: 'Could you provide a target completion date or preferred launch window?',
  },
  {
    term: 'urgent',
    explanation: 'Priority level is noted without specifying deadline or acceptable scope trade-offs.',
    question: 'What is the hard deadline, and which features are must-haves for the initial release?',
  },
];

const MISSING_TOPIC_CHECKS = [
  {
    key: 'roles',
    field: 'User roles and permissions',
    category: 'Access & Security',
    priority: 'High',
    pattern: /\b(admin|administrator|staff|manager|moderator|vendor|seller|teacher|student|patient|doctor|roles?|permissions?|customer\s+and\s+admin)\b/i,
    whyItMatters: 'Determines whether separate dashboards, permissions, or admin management screens must be built.',
    question: 'Which user roles should the system support (e.g., guest, customer, staff, administrator) and what can each role do?',
  },
  {
    key: 'pages',
    field: 'Number of pages / screens',
    category: 'Scope',
    priority: 'High',
    pattern: /\b(\d+\s*(pages?|screens?|views?)|home\s+page|about\s+page|contact\s+page|landing\s+page|sitemap)\b/i,
    whyItMatters: 'Directly affects design effort, navigation structure, development hours, and project estimate.',
    question: 'How many pages or screens should the application include, and what are their names?',
  },
  {
    key: 'functional_scope',
    field: 'Detailed functional scope & edge cases',
    category: 'Functional Scope',
    priority: 'High',
    pattern: /\b(user stories|acceptance criteria|specifications?|functional requirements|workflow details)\b/i,
    whyItMatters: 'Prevents scope creep by clearly bounding what features are in version 1 vs. out of scope.',
    question: 'Are there specific core workflows, limits, or out-of-scope features we should document for version 1?',
  },
  {
    key: 'auth',
    field: 'Authentication & account management',
    category: 'Access & Security',
    priority: 'High',
    pattern: /\b(login|log\s*in|sign\s*up|signup|register|registration|authentication|password|oauth|sso|google\s*login|2fa|mfa|account)\b/i,
    whyItMatters: 'Defines whether users need accounts, password reset flows, social login, or session security.',
    question: 'Do users need to create accounts and log in? If so, do you need email/password, social login, or 2FA?',
  },
  {
    key: 'payments',
    field: 'Payment requirements & checkout flow',
    category: 'Payments & Commerce',
    priority: 'High',
    pattern: /\b(payment|pay|stripe|razorpay|paypal|checkout|billing|invoice|subscription|currency|credit\s*card|upi|cod|cash\s*on\s*delivery)\b/i,
    whyItMatters: 'Payment gateway selection, taxes, refunds, and compliance strongly impact backend architecture.',
    question: 'Will the project process payments? If yes, which payment methods/gateways and currencies should be supported?',
  },
  {
    key: 'content',
    field: 'Content & media responsibility',
    category: 'Responsibilities',
    priority: 'Medium',
    pattern: /\b(copywriting|client will provide|we will provide|provide (the )?(content|images|photos|text|videos)|stock photos|assets ready)\b/i,
    whyItMatters: 'Missing copy, product images, or brand assets are the #1 cause of launch delays.',
    question: 'Who will provide the text content, product data, images, and logo assets—and when will they be ready?',
  },
  {
    key: 'design',
    field: 'Design preferences & brand guidelines',
    category: 'Design & UX',
    priority: 'Medium',
    pattern: /\b(figma|wireframe|brand guidelines|color palette|colour palette|style guide|dark mode|typography|mockup|logo provided)\b/i,
    whyItMatters: 'Aligning on visual style upfront reduces redesign revisions during development.',
    question: 'Do you have existing brand guidelines, Figma designs, or reference sites to follow?',
  },
  {
    key: 'integrations',
    field: 'Third-party integrations',
    category: 'Integrations',
    priority: 'Medium',
    pattern: /\b(integrat\w*|crm|erp|salesforce|hubspot|mailchimp|sendgrid|twilio|whatsapp|slack|analytics|google\s*maps|api\s*sync|webhook|zapier)\b/i,
    whyItMatters: 'External APIs require credentials, testing, rate-limit handling, and potential subscription costs.',
    question: 'Does the project need to integrate with any external tools (email/SMS, analytics, CRM, maps, shipping)?',
  },
  {
    key: 'budget',
    field: 'Budget range',
    category: 'Constraints',
    priority: 'Medium',
    pattern: /(\$|€|£|₹|usd|inr|eur|gbp)\s*\d+|\b\d+\s*(k|thousand|lakh|lakhs|dollars?|rupees?)\b|\bbudget\b/i,
    whyItMatters: 'Helps recommend pragmatic architecture, hosting tiers, and phased scope that fit reality.',
    question: 'What is your target budget range for design, development, and third-party services?',
  },
  {
    key: 'timeline',
    field: 'Exact timeline & deadline',
    category: 'Constraints',
    priority: 'High',
    pattern: /\b(by\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}[/-]\d{1,2})|within\s+\d+\s*(days?|weeks?|months?)|in\s+\d+\s*(days?|weeks?|months?)|deadline\s+is|launch\s+date|due\s+date)\b/i,
    whyItMatters: 'Without a concrete target date, sprint planning and MVP prioritization cannot be finalized.',
    question: 'What is your target delivery date or preferred launch window?',
  },
  {
    key: 'delivery',
    field: 'Delivery & hosting expectations',
    category: 'Delivery',
    priority: 'Low',
    pattern: /\b(deploy|deployment|hosting|aws|vercel|render|netlify|heroku|azure|gcp|app\s*store|play\s*store|source\s*code|handoff|handover|domain)\b/i,
    whyItMatters: 'Clarifies whether deployment, domain setup, SSL, or app store submission are included.',
    question: 'Where should the application be hosted/deployed, and who owns the domain and cloud accounts?',
  },
  {
    key: 'testing',
    field: 'Testing & acceptance criteria',
    category: 'Quality Assurance',
    priority: 'Low',
    pattern: /\b(test|testing|qa|unit\s*tests?|e2e|uat|browser\s*support|accessibility|wcag|performance\s*audit)\b/i,
    whyItMatters: 'Establishes clear sign-off criteria so both parties agree when the project is complete.',
    question: 'What testing, browser/device support, or acceptance criteria are required before final sign-off?',
  },
  {
    key: 'maintenance',
    field: 'Post-launch maintenance & support',
    category: 'Support',
    priority: 'Low',
    pattern: /\b(maintenance|ongoing support|post[- ]launch|sla|bug\s*fix\s*warranty|retainer|updates after launch)\b/i,
    whyItMatters: 'Avoids misunderstandings around ongoing updates, bug fixes, backups, and security patches.',
    question: 'Do you need ongoing maintenance, monitoring, or support after the initial launch?',
  },
];

const FEATURE_PATTERNS = [
  { regex: /e-?commerce\s+(website|store|platform|app)/i, title: 'E-commerce website', category: 'Platform' },
  { regex: /clothing\s+store/i, title: 'Clothing store domain', category: 'Business Context' },
  { regex: /browse\s+products?/i, title: 'Product browsing', category: 'Functional' },
  { regex: /add\s+(them\s+|items?\s+|products?\s+)?to\s+(a\s+|the\s+)?cart/i, title: 'Shopping cart functionality', category: 'Functional' },
  { regex: /shopping\s+cart/i, title: 'Shopping cart functionality', category: 'Functional' },
  { regex: /search(\s+and\s+filter|\s+bar|\s+products?|\s+items?)?/i, title: 'Search capability', category: 'Functional' },
  { regex: /filter(s|ing)?(\s+by\s+[\w\s]+)?/i, title: 'Filtering capability', category: 'Functional' },
  { regex: /dashboard/i, title: 'Dashboard interface', category: 'Functional' },
  { regex: /admin\s+panel/i, title: 'Admin panel', category: 'Functional' },
  { regex: /booking|appointment|reservation/i, title: 'Booking / appointment flow', category: 'Functional' },
  { regex: /chat|messaging/i, title: 'Messaging / chat feature', category: 'Functional' },
  { regex: /notification(s)?|email\s+alerts?/i, title: 'Notifications', category: 'Functional' },
  { regex: /blog|articles?/i, title: 'Blog / content section', category: 'Content' },
  { regex: /portfolio/i, title: 'Portfolio showcase', category: 'Platform' },
  { regex: /mobile\s+app|ios|android/i, title: 'Mobile application', category: 'Platform' },
  { regex: /responsive|mobile[- ]friendly/i, title: 'Mobile responsiveness', category: 'Non-Functional' },
  { regex: /multi[- ]?language|multilingual|spanish|french|hindi/i, title: 'Multi-language support', category: 'Localization' },
  { regex: /report(s|ing)?|analytics|export/i, title: 'Reporting & analytics', category: 'Functional' },
  { regex: /inventory/i, title: 'Inventory management', category: 'Functional' },
  { regex: /wishlist/i, title: 'Wishlist feature', category: 'Functional' },
  { regex: /reviews?|ratings?/i, title: 'Reviews and ratings', category: 'Functional' },
  { regex: /login|register|sign\s*up|authentication/i, title: 'User authentication', category: 'Access & Security' },
  { regex: /checkout|payment|stripe|razorpay|paypal/i, title: 'Payment / checkout flow', category: 'Payments & Commerce' },
  { regex: /contact\s+form/i, title: 'Contact form', category: 'Functional' },
  { regex: /website|web\s+app|web\s+application|portal|platform/i, title: 'Web application', category: 'Platform' },
];

export function runRuleBasedAnalysis(originalRequest = '', projectName = '', category = '') {
  const source = String(originalRequest || '');
  const sentences = splitSentences(source);

  const confirmed = [];
  const unclear = [];
  const missing = [];
  const vagueWords = [];
  const confirmedDeliverables = [];
  const unclearDeliverables = [];
  const suggestedDeliverables = [];
  const clientResponsibilities = [];
  const developerResponsibilities = [];
  const constraints = {
    deadlines: [],
    budget: [],
    platforms: [],
    technologies: [],
    languages: [],
    integrations: [],
    other: [],
  };

  const seenConfirmedTitles = new Set();

  // 1. Extract explicit requirements from sentences matching known patterns
  for (const sentence of sentences) {
    let matchedAnyPattern = false;
    for (const pattern of FEATURE_PATTERNS) {
      if (pattern.regex.test(sentence) && !seenConfirmedTitles.has(pattern.title)) {
        // Avoid adding generic "Web application" if "E-commerce website" already matched in same sentence
        if (pattern.title === 'Web application' && seenConfirmedTitles.has('E-commerce website')) {
          continue;
        }
        seenConfirmedTitles.add(pattern.title);
        matchedAnyPattern = true;
        confirmed.push({
          id: makeId('cnf'),
          title: pattern.title,
          description: `Explicitly mentioned in the client request: "${sentence}"`,
          category: pattern.category,
          sourceQuote: sentence,
          sourceType: 'original_request',
          evidenceVerified: quoteExistsInSource(sentence, source),
          status: 'Confirmed',
          edited: false,
        });

        if (pattern.category === 'Platform' || pattern.category === 'Functional' || pattern.category === 'Content') {
          confirmedDeliverables.push({
            title: pattern.title,
            description: `Derived directly from the original request.`,
            sourceEvidence: sentence,
            classification: 'Confirmed',
          });
        }
      }
    }

    // Extract explicit requirement statements not caught by regex
    if (
      !matchedAnyPattern &&
      /\b(should|must|need(s)? to|require(s)?|want(s)? to|allow .+ to|able to|build|create|develop)\b/i.test(sentence)
    ) {
      const shortTitle = sentence.length > 58 ? `${sentence.slice(0, 55).trim()}...` : sentence;
      if (!seenConfirmedTitles.has(shortTitle)) {
        seenConfirmedTitles.add(shortTitle);
        confirmed.push({
          id: makeId('cnf'),
          title: shortTitle,
          description: `Stated explicitly in the client's original request.`,
          category: category || 'General',
          sourceQuote: sentence,
          sourceType: 'original_request',
          evidenceVerified: quoteExistsInSource(sentence, source),
          status: 'Confirmed',
          edited: false,
        });
      }
    }

    // Extract responsibilities only if explicitly stated
    if (/\b(client will|we will provide|i will provide|i already have|we have the)\b/i.test(sentence)) {
      clientResponsibilities.push({
        item: sentence,
        sourceQuote: sentence,
        status: 'Confirmed',
      });
    }
    if (/\b(developer will|you will|agency will|team will)\b/i.test(sentence)) {
      developerResponsibilities.push({
        item: sentence,
        sourceQuote: sentence,
        status: 'Confirmed',
      });
    }

    // Extract explicit constraints
    if (/\b(within\s+\d+\s*(days?|weeks?|months?)|by\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}[/-]\d{1,2})|deadline|launch\s+by)\b/i.test(sentence)) {
      constraints.deadlines.push({ value: sentence, sourceQuote: sentence });
    }
    if (/(\$|€|£|₹|usd|inr|eur|gbp)\s*\d+|\bbudget\b/i.test(sentence)) {
      constraints.budget.push({ value: sentence, sourceQuote: sentence });
    }
    if (/\b(react|vue|angular|next\.?js|node\.?js|express|mongodb|postgres|mysql|firebase|shopify|wordpress|flutter|react native|python|django)\b/i.test(sentence)) {
      constraints.technologies.push({ value: sentence, sourceQuote: sentence });
    }
    if (/\b(web|website|ios|android|mobile app|desktop)\b/i.test(sentence)) {
      constraints.platforms.push({ value: sentence, sourceQuote: sentence });
    }
    if (/\b(english|spanish|french|german|hindi|telugu|tamil|arabic|chinese)\b/i.test(sentence)) {
      constraints.languages.push({ value: sentence, sourceQuote: sentence });
    }
    if (/\b(stripe|razorpay|paypal|twilio|sendgrid|google maps|mailchimp|hubspot|salesforce|whatsapp|analytics)\b/i.test(sentence)) {
      constraints.integrations.push({ value: sentence, sourceQuote: sentence });
    }
  }

  if (clientResponsibilities.length === 0) {
    clientResponsibilities.push({
      item: 'To Be Confirmed — no explicit client responsibilities were specified in the request.',
      sourceQuote: '',
      status: 'To Be Confirmed',
    });
  }
  if (developerResponsibilities.length === 0) {
    developerResponsibilities.push({
      item: 'To Be Confirmed — no explicit developer responsibilities were specified beyond building the requested scope.',
      sourceQuote: '',
      status: 'To Be Confirmed',
    });
  }

  // 2. Detect vague terms in context
  const detectedTerms = new Set();
  for (const entry of VAGUE_TERMS) {
    const regex = new RegExp(`\\b${entry.term.replace(/\s+/g, '\\s+')}\\b`, 'i');
    const matchingSentence = sentences.find((s) => regex.test(s));
    if (matchingSentence && !detectedTerms.has(entry.term.replace('-', ' '))) {
      detectedTerms.add(entry.term.replace('-', ' '));
      vagueWords.push({
        id: makeId('vag'),
        phrase: entry.term,
        contextSnippet: matchingSentence,
        explanation: entry.explanation,
        suggestedQuestion: entry.question,
      });

      unclear.push({
        id: makeId('unc'),
        title: `Clarify "${entry.term}" expectation`,
        originalPhrase: matchingSentence,
        whyUnclear: entry.explanation,
        informationNeeded: entry.question,
        category: /quick|fast|asap|soon|urgent/i.test(entry.term) ? 'Timeline / Performance' : 'Design / Quality',
        evidenceVerified: quoteExistsInSource(matchingSentence, source),
        status: 'Unclear',
        edited: false,
      });

      unclearDeliverables.push({
        title: `Criteria for "${entry.term}"`,
        description: entry.explanation,
        sourceEvidence: matchingSentence,
        classification: 'To Be Confirmed',
      });
    }
  }

  // Check for partially specified features needing detail
  if (/browse\s+products?/i.test(source) && !/categor|size|color|colour|filter|search/i.test(source)) {
    const quote = sentences.find((s) => /browse\s+products?/i.test(s)) || source;
    unclear.push({
      id: makeId('unc'),
      title: 'Product catalog browsing details',
      originalPhrase: quote,
      whyUnclear: 'Product browsing is requested, but catalog structure, variants (size/color), search, and filters are not detailed.',
      informationNeeded: 'How many products/categories will be listed, and do customers need search, sorting, or filtering?',
      category: 'Functional',
      evidenceVerified: quoteExistsInSource(quote, source),
      status: 'Unclear',
      edited: false,
    });
  }

  if (/cart/i.test(source) && !/checkout|payment|order\s+confirmation|shipping/i.test(source)) {
    const quote = sentences.find((s) => /cart/i.test(s)) || source;
    unclear.push({
      id: makeId('unc'),
      title: 'Cart-to-checkout behavior',
      originalPhrase: quote,
      whyUnclear: 'Adding items to a cart is mentioned, but it is unclear whether users should complete checkout, pay online, or save carts across sessions.',
      informationNeeded: 'Should the cart lead to an online checkout/payment flow, guest checkout, or order inquiry?',
      category: 'Functional',
      evidenceVerified: quoteExistsInSource(quote, source),
      status: 'Unclear',
      edited: false,
    });
  }

  // 3. Identify Missing requirements ONLY when not already explicitly mentioned
  const generatedQuestions = [];
  for (const check of MISSING_TOPIC_CHECKS) {
    if (!check.pattern.test(source)) {
      const missingId = makeId('mis');
      missing.push({
        id: missingId,
        field: check.field,
        whyItMatters: check.whyItMatters,
        category: check.category,
        status: 'Missing',
        edited: false,
      });

      generatedQuestions.push({
        id: makeId('q'),
        questionText: check.question,
        relatedRequirement: check.field,
        relatedRequirementId: missingId,
        relatedStatus: 'Missing',
        reasonForAsking: check.whyItMatters,
        priority: check.priority,
        answerStatus: 'Pending',
        isCustom: false,
      });
    }
  }

  // Also add clarification questions for unclear items
  for (const item of unclear) {
    generatedQuestions.push({
      id: makeId('q'),
      questionText: item.informationNeeded,
      relatedRequirement: item.title,
      relatedRequirementId: item.id,
      relatedStatus: 'Unclear',
      reasonForAsking: item.whyUnclear,
      priority: /timeline|checkout|payment/i.test(item.title) ? 'High' : 'Medium',
      answerStatus: 'Pending',
      isCustom: false,
    });
  }

  // 4. Separate AI/system Suggestions (never placed in Confirmed)
  if (/e-?commerce|store|cart/i.test(source)) {
    suggestedDeliverables.push(
      {
        title: 'Product search & filtering',
        description: 'Suggested enhancement — not confirmed by the client yet.',
        sourceEvidence: '',
        classification: 'Suggested',
      },
      {
        title: 'Order confirmation notifications',
        description: 'Suggested enhancement — not confirmed by the client yet.',
        sourceEvidence: '',
        classification: 'Suggested',
      }
    );
  }
  suggestedDeliverables.push({
    title: 'Responsive QA & cross-browser checklist',
    description: 'Suggested best-practice deliverable — confirm before adding to scope.',
    sourceEvidence: '',
    classification: 'Suggested',
  });

  // Deduplicate questions by text
  const uniqueQuestions = [];
  const seenQ = new Set();
  for (const q of generatedQuestions) {
    const key = normalizeText(q.questionText);
    if (!seenQ.has(key)) {
      seenQ.add(key);
      uniqueQuestions.push(q);
    }
  }

  const notice =
    'Basic Rule-Based Analysis Mode: GEMINI_API_KEY is not configured in server/.env. Results below were extracted conservatively using deterministic pattern matching without guessing. Add a Google Gemini API key to enable advanced AI analysis.';

  return {
    analysis: {
      mode: 'rule-based',
      model: 'rule-based-conservative-v1',
      notice,
      analyzedAt: new Date(),
      confirmed,
      unclear,
      missing,
      vagueWords,
      extractedDeliverables: {
        confirmed: confirmedDeliverables,
        unclear: unclearDeliverables,
        suggested: suggestedDeliverables,
      },
      responsibilities: {
        client: clientResponsibilities,
        developer: developerResponsibilities,
      },
      constraints,
    },
    questions: uniqueQuestions,
    meta: {
      mode: 'rule-based',
      projectName,
    },
  };
}
