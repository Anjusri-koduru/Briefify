import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../server.js';
import { runRuleBasedAnalysis, quoteExistsInSource } from '../services/ruleBasedAnalyzer.js';
import { buildBriefFromProject, buildDeliverablesFromAnalysis } from '../services/briefBuilder.js';
import { computeChangeSummary } from '../utils/diffHelper.js';

const SAMPLE_REQUEST =
  'Build a modern e-commerce website for a clothing store. Customers should be able to browse products and add them to a cart. I need it quickly.';

describe('Briefify AI Rule-Based Analyzer (Fallback Mode)', () => {
  it('preserves exact source quotes for confirmed requirements', () => {
    const result = runRuleBasedAnalysis(SAMPLE_REQUEST, 'Clothing Store', 'E-commerce');
    assert.equal(result.analysis.mode, 'rule-based');
    assert.ok(result.analysis.confirmed.length > 0, 'Should extract at least one confirmed requirement');

    for (const item of result.analysis.confirmed) {
      assert.equal(item.status, 'Confirmed');
      assert.equal(
        quoteExistsInSource(item.sourceQuote, SAMPLE_REQUEST),
        true,
        `Quote must exist verbatim in original request: ${item.sourceQuote}`
      );
      assert.equal(item.evidenceVerified, true);
    }
  });

  it('detects vague words like "modern" and "quickly" in context', () => {
    const result = runRuleBasedAnalysis(SAMPLE_REQUEST, 'Clothing Store', 'E-commerce');
    const phrases = result.analysis.vagueWords.map((v) => v.phrase.toLowerCase());
    assert.ok(phrases.includes('modern'), 'Should detect "modern"');
    assert.ok(phrases.includes('quickly'), 'Should detect "quickly"');
  });

  it('identifies missing decisions without inventing values or duplicating confirmed topics', () => {
    const result = runRuleBasedAnalysis(SAMPLE_REQUEST, 'Clothing Store', 'E-commerce');
    const missingFields = result.analysis.missing.map((m) => m.field.toLowerCase());
    assert.ok(missingFields.some((f) => f.includes('payment')), 'Should flag missing payment requirements');
    assert.ok(missingFields.some((f) => f.includes('budget')), 'Should flag missing budget');
    assert.ok(missingFields.some((f) => f.includes('authentication')), 'Should flag missing authentication');

    // Now test a request that explicitly specifies payment & authentication
    const detailedReq =
      'Build a portal with email login and Stripe payment integration within 6 weeks for a $5000 budget.';
    const detailedResult = runRuleBasedAnalysis(detailedReq, 'Portal', 'Web App');
    const detailedMissing = detailedResult.analysis.missing.map((m) => m.field.toLowerCase());
    assert.ok(!detailedMissing.some((f) => f.includes('payment')), 'Should NOT mark payment missing if specified');
    assert.ok(!detailedMissing.some((f) => f.includes('authentication')), 'Should NOT mark auth missing if specified');
    assert.ok(!detailedMissing.some((f) => f.includes('budget')), 'Should NOT mark budget missing if specified');
    assert.ok(!detailedMissing.some((f) => f.includes('timeline')), 'Should NOT mark timeline missing if specified');
  });

  it('never places suggested deliverables inside Confirmed deliverables', () => {
    const result = runRuleBasedAnalysis(SAMPLE_REQUEST, 'Clothing Store', 'E-commerce');
    const deliverables = buildDeliverablesFromAnalysis(result.analysis);
    const confirmedDel = deliverables.filter((d) => d.classification === 'Confirmed');
    const suggestedDel = deliverables.filter((d) => d.classification === 'Suggested');

    assert.ok(confirmedDel.length > 0);
    assert.ok(suggestedDel.length > 0);
    for (const item of confirmedDel) {
      assert.equal(quoteExistsInSource(item.sourceEvidence, SAMPLE_REQUEST), true);
    }
    for (const item of suggestedDel) {
      assert.equal(item.classification, 'Suggested');
    }
  });

  it('builds a structured brief separating confirmed facts, To Be Confirmed, and Suggestions', () => {
    const result = runRuleBasedAnalysis(SAMPLE_REQUEST, 'Clothing Store', 'E-commerce');
    const brief = buildBriefFromProject({
      projectName: 'Clothing Store',
      category: 'E-commerce',
      originalRequest: SAMPLE_REQUEST,
      analysis: result.analysis,
      questions: result.questions,
    });
    assert.ok(brief.title.includes('Clothing Store'));
    assert.ok(brief.functionalRequirements.length > 0);
    assert.ok(brief.pendingClarifications.length > 0);
    assert.ok(brief.suggestions.some((s) => s.includes('Suggestion')));
    assert.equal(brief.approvalStatus, 'Pending Review');
  });
});

describe('Revision Diff Helper', () => {
  it('computes added, removed, and modified counts accurately', () => {
    const prev = {
      status: 'Draft',
      confirmed: [{ id: '1', title: 'Login', description: 'Basic login' }],
      unclear: [{ id: '2', title: 'Fast load', whyUnclear: 'No metric' }],
      missing: [],
      deliverables: [],
    };
    const curr = {
      status: 'Awaiting Clarification',
      confirmed: [
        { id: '1', title: 'Login', description: 'Email and password login' },
        { id: '3', title: 'Cart', description: 'Add to cart' },
      ],
      unclear: [],
      missing: [],
      deliverables: [],
    };
    const diff = computeChangeSummary(prev, curr);
    assert.equal(diff.added.length, 1);
    assert.equal(diff.removed.length, 1);
    assert.ok(diff.modified.length >= 2);
  });
});

describe('Express API Health & Honest Error Handling', () => {
  it('GET /api/health returns honest database and AI configuration state', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.service, 'Briefify AI Backend');
    assert.equal(typeof res.body.data.database.connected, 'boolean');
    assert.equal(typeof res.body.data.ai.geminiConfigured, 'boolean');
  });

  it('returns 503 DATABASE_NOT_CONNECTED honestly on DB routes when MongoDB URI is empty', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'test@example.com',
      password: 'Password123',
    });
    // When DB is disconnected in local setup, server MUST honestly return 503
    if (res.status === 503) {
      assert.equal(res.body.success, false);
      assert.equal(res.body.code, 'DATABASE_NOT_CONNECTED');
    } else {
      assert.equal(res.status, 401);
    }
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const res = await request(app).get('/api/nonexistent-endpoint');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});
