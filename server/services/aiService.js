import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { quoteExistsInSource, normalizeText, runRuleBasedAnalysis } from './ruleBasedAnalyzer.js';

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function extractJsonBlock(text = '') {
  const cleaned = String(text)
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('AI response did not contain valid JSON.');
  }
}

function safeString(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback;
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function sanitizeAiPayload(raw, originalRequest, modelName = env.geminiModel) {
  const confirmed = [];
  const unclear = [];

  for (const item of safeArray(raw.confirmed)) {
    const title = safeString(item?.title);
    const quote = safeString(item?.sourceQuote);
    if (!title) continue;

    const verified = quoteExistsInSource(quote, originalRequest);
    if (verified) {
      confirmed.push({
        id: makeId('cnf'),
        title,
        description: safeString(item?.description),
        category: safeString(item?.category, 'Functional'),
        sourceQuote: quote,
        sourceType: 'original_request',
        evidenceVerified: true,
        status: 'Confirmed',
        edited: false,
      });
    } else {
      // Strictly enforce core principle: unverified quotes CANNOT remain "Confirmed"
      unclear.push({
        id: makeId('unc'),
        title,
        originalPhrase: quote || 'No verbatim quotation verified in original request',
        whyUnclear:
          'AI flagged this item, but no exact supporting quote was verified in the original client request. Please verify before confirming.',
        informationNeeded: safeString(
          item?.description,
          'Confirm with the client whether this requirement is explicitly in scope.'
        ),
        category: safeString(item?.category, 'Unverified AI Item'),
        evidenceVerified: false,
        status: 'Unclear',
        edited: false,
      });
    }
  }

  for (const item of safeArray(raw.unclear)) {
    const title = safeString(item?.title);
    if (!title) continue;
    const phrase = safeString(item?.originalPhrase);
    unclear.push({
      id: makeId('unc'),
      title,
      originalPhrase: phrase,
      whyUnclear: safeString(item?.whyUnclear, 'Needs further clarification from the client.'),
      informationNeeded: safeString(
        item?.informationNeeded,
        'Please ask the client for specific, measurable details.'
      ),
      category: safeString(item?.category, 'Scope'),
      evidenceVerified: quoteExistsInSource(phrase, originalRequest),
      status: 'Unclear',
      edited: false,
    });
  }

  const missing = safeArray(raw.missing)
    .map((item) => {
      const field = safeString(item?.field);
      if (!field) return null;
      return {
        id: makeId('mis'),
        field,
        whyItMatters: safeString(item?.whyItMatters, 'Important for accurate scoping and delivery.'),
        category: safeString(item?.category, 'Project Governance'),
        status: 'Missing',
        edited: false,
      };
    })
    .filter(Boolean);

  const vagueWords = safeArray(raw.vagueWords)
    .map((item) => {
      const phrase = safeString(item?.phrase);
      if (!phrase) return null;
      return {
        id: makeId('vag'),
        phrase,
        contextSnippet: safeString(item?.contextSnippet),
        explanation: safeString(item?.explanation),
        suggestedQuestion: safeString(item?.suggestedQuestion),
      };
    })
    .filter(Boolean);

  const rawDeliv = raw.extractedDeliverables || raw.deliverables || {};
  const extractedDeliverables = {
    confirmed: safeArray(rawDeliv.confirmed)
      .filter((d) => safeString(d?.title) && quoteExistsInSource(safeString(d?.sourceEvidence), originalRequest))
      .map((d) => ({
        title: safeString(d.title),
        description: safeString(d.description),
        sourceEvidence: safeString(d.sourceEvidence),
        classification: 'Confirmed',
      })),
    unclear: safeArray(rawDeliv.unclear)
      .filter((d) => safeString(d?.title))
      .map((d) => ({
        title: safeString(d.title),
        description: safeString(d.description),
        sourceEvidence: safeString(d.sourceEvidence),
        classification: 'To Be Confirmed',
      })),
    suggested: safeArray(rawDeliv.suggested)
      .filter((d) => safeString(d?.title))
      .map((d) => ({
        title: safeString(d.title),
        description: safeString(d.description, 'Suggested recommendation — not confirmed by client.'),
        sourceEvidence: '',
        classification: 'Suggested',
      })),
  };

  const rawResp = raw.responsibilities || {};
  const clientResponsibilities = safeArray(rawResp.client)
    .filter((r) => safeString(r?.item))
    .map((r) => ({
      item: safeString(r.item),
      sourceQuote: safeString(r.sourceQuote),
      status: safeString(r.status, 'To Be Confirmed'),
    }));
  const developerResponsibilities = safeArray(rawResp.developer)
    .filter((r) => safeString(r?.item))
    .map((r) => ({
      item: safeString(r.item),
      sourceQuote: safeString(r.sourceQuote),
      status: safeString(r.status, 'To Be Confirmed'),
    }));

  if (clientResponsibilities.length === 0) {
    clientResponsibilities.push({
      item: 'To Be Confirmed — not specified in the original request.',
      sourceQuote: '',
      status: 'To Be Confirmed',
    });
  }
  if (developerResponsibilities.length === 0) {
    developerResponsibilities.push({
      item: 'To Be Confirmed — not specified in the original request.',
      sourceQuote: '',
      status: 'To Be Confirmed',
    });
  }

  const rawConstraints = raw.constraints || {};
  const cleanConstraintArr = (arr) =>
    safeArray(arr)
      .filter((c) => safeString(c?.value))
      .map((c) => ({
        value: safeString(c.value),
        sourceQuote: safeString(c.sourceQuote),
      }));

  const constraints = {
    deadlines: cleanConstraintArr(rawConstraints.deadlines),
    budget: cleanConstraintArr(rawConstraints.budget),
    platforms: cleanConstraintArr(rawConstraints.platforms),
    technologies: cleanConstraintArr(rawConstraints.technologies),
    languages: cleanConstraintArr(rawConstraints.languages),
    integrations: cleanConstraintArr(rawConstraints.integrations),
    other: cleanConstraintArr(rawConstraints.other),
  };

  const rawQuestions = safeArray(raw.questions);
  const questions = [];
  const seenQ = new Set();

  for (const q of rawQuestions) {
    const questionText = safeString(q?.questionText);
    if (!questionText) continue;
    const key = normalizeText(questionText);
    if (seenQ.has(key)) continue;
    seenQ.add(key);

    const relTitle = safeString(q?.relatedRequirement);
    const matchingUnclear = unclear.find((u) => normalizeText(u.title) === normalizeText(relTitle));
    const matchingMissing = missing.find((m) => normalizeText(m.field) === normalizeText(relTitle));

    const priorityRaw = safeString(q?.priority, 'Medium');
    const priority = ['High', 'Medium', 'Low'].includes(priorityRaw) ? priorityRaw : 'Medium';

    questions.push({
      id: makeId('q'),
      questionText,
      relatedRequirement: relTitle,
      relatedRequirementId: matchingUnclear?.id || matchingMissing?.id || '',
      relatedStatus: matchingUnclear ? 'Unclear' : matchingMissing ? 'Missing' : safeString(q?.relatedStatus, 'Missing'),
      reasonForAsking: safeString(q?.reasonForAsking),
      priority,
      answerStatus: 'Pending',
      isCustom: false,
    });
  }

  // Ensure every missing item has a question if AI skipped some
  for (const m of missing) {
    const hasQ = questions.some(
      (q) => q.relatedRequirementId === m.id || normalizeText(q.relatedRequirement) === normalizeText(m.field)
    );
    if (!hasQ) {
      questions.push({
        id: makeId('q'),
        questionText: `Could you clarify your requirements regarding: ${m.field}?`,
        relatedRequirement: m.field,
        relatedRequirementId: m.id,
        relatedStatus: 'Missing',
        reasonForAsking: m.whyItMatters,
        priority: 'Medium',
        answerStatus: 'Pending',
        isCustom: false,
      });
    }
  }

  return {
    analysis: {
      mode: 'gemini',
      model: modelName,
      notice: `Analyzed with Google Gemini AI (${modelName}) using strict evidence verification against the original client request.`,
      analyzedAt: new Date(),
      confirmed,
      unclear,
      missing,
      vagueWords,
      extractedDeliverables,
      responsibilities: {
        client: clientResponsibilities,
        developer: developerResponsibilities,
      },
      constraints,
    },
    questions,
  };
}

function buildGeminiPrompt({ projectName, category, originalRequest }) {
  return `You are Briefify AI, a strict, evidence-based software requirements analyst.

CORE RULE:
NEVER invent, assume, or hallucinate client requirements. The original client request below is the PRIMARY SOURCE OF TRUTH.
Every Confirmed requirement and Confirmed deliverable MUST include an EXACT verbatim substring quotation from the original client request in "sourceQuote" / "sourceEvidence".
Do NOT convert suggestions into confirmed requirements.
Do NOT mark a requirement as Missing if the client already explicitly stated it.

Project Name: ${projectName}
Category: ${category}
Original Client Request:
"""
${originalRequest}
"""

Analyze the request carefully and return ONLY valid JSON matching this exact schema (no markdown fences, no commentary):
{
  "confirmed": [
    {
      "title": "Short requirement title",
      "description": "What is explicitly stated",
      "category": "Platform | Functional | Non-Functional | Content | Access & Security | Payments & Commerce | Business Context | Constraints",
      "sourceQuote": "EXACT verbatim substring from the original request"
    }
  ],
  "unclear": [
    {
      "title": "Unclear item title",
      "originalPhrase": "Exact phrase from original request",
      "whyUnclear": "Why it lacks enough detail",
      "informationNeeded": "Exact clarification question or detail needed",
      "category": "Scope | Design / Quality | Functional | Timeline / Performance"
    }
  ],
  "missing": [
    {
      "field": "Missing decision (consider: user roles, number of pages, functional scope, authentication, payment requirements, content responsibility, design preferences, integrations, budget, timeline, delivery expectations, testing, maintenance)",
      "whyItMatters": "Why this decision matters for project success",
      "category": "Access & Security | Scope | Functional Scope | Payments & Commerce | Responsibilities | Design & UX | Integrations | Constraints | Delivery | Quality Assurance | Support"
    }
  ],
  "vagueWords": [
    {
      "phrase": "Exact vague word or phrase (e.g., modern, simple, user-friendly, fast, ASAP, quickly, professional, attractive, secure, advanced)",
      "contextSnippet": "Exact sentence where it appears",
      "explanation": "Why clarification is required in this context",
      "suggestedQuestion": "Question to resolve the ambiguity"
    }
  ],
  "extractedDeliverables": {
    "confirmed": [
      { "title": "Explicit deliverable", "description": "Short description", "sourceEvidence": "Exact verbatim quote" }
    ],
    "unclear": [
      { "title": "Ambiguous deliverable", "description": "Why unclear", "sourceEvidence": "Exact verbatim quote" }
    ],
    "suggested": [
      { "title": "Recommended extra deliverable", "description": "Why suggested (NOT confirmed)" }
    ]
  },
  "responsibilities": {
    "client": [
      { "item": "Responsibility or 'To Be Confirmed'", "sourceQuote": "Exact quote if stated else empty string", "status": "Confirmed | To Be Confirmed" }
    ],
    "developer": [
      { "item": "Responsibility or 'To Be Confirmed'", "sourceQuote": "Exact quote if stated else empty string", "status": "Confirmed | To Be Confirmed" }
    ]
  },
  "constraints": {
    "deadlines": [{ "value": "Stated deadline", "sourceQuote": "Exact quote" }],
    "budget": [{ "value": "Stated budget", "sourceQuote": "Exact quote" }],
    "platforms": [{ "value": "Stated platform", "sourceQuote": "Exact quote" }],
    "technologies": [{ "value": "Stated tech", "sourceQuote": "Exact quote" }],
    "languages": [{ "value": "Stated language", "sourceQuote": "Exact quote" }],
    "integrations": [{ "value": "Stated integration", "sourceQuote": "Exact quote" }],
    "other": [{ "value": "Other stated constraint", "sourceQuote": "Exact quote" }]
  },
  "questions": [
    {
      "questionText": "Prioritized question for the client (do NOT ask about already confirmed items)",
      "relatedRequirement": "Matching unclear title or missing field",
      "relatedStatus": "Unclear | Missing",
      "reasonForAsking": "Why asking this removes risk",
      "priority": "High | Medium | Low"
    }
  ]
}`;
}

function formatSafeGeminiError(err) {
  const raw = String(err?.message || 'Unknown error');
  // Never leak any API key fragment in error messages
  const sanitized = raw.replace(/AIza[0-9A-Za-z\-_]+/g, '[REDACTED]');
  const status = err?.status || '';

  if (status === 401 || status === 403 || /API_KEY_INVALID|invalid api key|permission denied/i.test(sanitized)) {
    return 'Invalid or unauthorized GEMINI_API_KEY. Please check the key in server/.env and restart the backend.';
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(sanitized)) {
    return 'Gemini API quota or rate limit exceeded. Please wait briefly or check your billing/quota settings.';
  }
  if (status === 404 || /no longer available|not found|is not supported/i.test(sanitized)) {
    return `Configured Gemini model "${env.geminiModel}" is unavailable (${sanitized}). Update GEMINI_MODEL in server/.env to a supported model.`;
  }
  if (/JSON/i.test(sanitized)) {
    return 'Gemini returned a response that could not be parsed as valid structured JSON.';
  }
  return sanitized;
}

export async function analyzeProjectRequest({ originalRequest, projectName, category }) {
  if (!env.isGeminiConfigured()) {
    return runRuleBasedAnalysis(originalRequest, projectName, category);
  }

  const candidateModels = Array.from(
    new Set([env.geminiModel, 'gemini-3.8-flash', 'gemini-flash-latest'].filter(Boolean))
  );

  let lastError = null;
  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  const prompt = buildGeminiPrompt({ projectName, category, originalRequest });

  for (const modelName of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      });

      const text = response?.text || '';
      if (!text.trim()) {
        throw new Error('Gemini returned an empty response.');
      }

      const parsed = extractJsonBlock(text);
      return sanitizeAiPayload(parsed, originalRequest, modelName);
    } catch (err) {
      lastError = err;
      const msg = String(err?.message || '');
      // Do not retry other models on invalid API key or quota exhaustion
      if (
        err?.status === 401 ||
        err?.status === 403 ||
        /API_KEY_INVALID|invalid api key|permission denied/i.test(msg)
      ) {
        break;
      }
      console.error(`[AI SERVICE] Gemini model "${modelName}" failed:`, msg.replace(/AIza[0-9A-Za-z\-_]+/g, '[REDACTED]'));
    }
  }

  const safeReason = formatSafeGeminiError(lastError);
  const fallback = runRuleBasedAnalysis(originalRequest, projectName, category);
  fallback.analysis.notice = `Rule-Based Fallback Mode — Gemini API unavailable: ${safeReason} Results below were extracted conservatively using deterministic rules so no requirements are invented or lost.`;
  return fallback;
}
