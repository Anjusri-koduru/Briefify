import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../server.js';
import { runRuleBasedAnalysis, quoteExistsInSource } from '../services/ruleBasedAnalyzer.js';
import { buildBriefFromProject, buildDeliverablesFromAnalysis } from '../services/briefBuilder.js';
import { runRuleBasedValidation, computeCompletenessScore } from '../services/validationService.js';
import { analyzeScopeChange } from '../services/scopeChangeService.js';
import { computeChangeSummary, buildProjectSnapshot } from '../utils/diffHelper.js';

const SAMPLE_REQUEST =
  'Build a modern e-commerce website for a clothing store. Customers should be able to browse products and add them to a cart. I need it quickly.';

const CONFLICT_REQUEST =
  'The portal must be available only to administrators. It should also allow public access without login for everyone. We need a mobile-only app with a desktop-only interface using React and Angular.';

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

    const detailedReq =
      'Build a portal with email login and Stripe payment integration within 6 weeks for a $5000 budget.';
    const detailedResult = runRuleBasedAnalysis(detailedReq, 'Portal', 'Web App');
    const detailedMissing = detailedResult.analysis.missing.map((m) => m.field.toLowerCase());
    assert.ok(!detailedMissing.some((f) => f.includes('payment')));
    assert.ok(!detailedMissing.some((f) => f.includes('authentication')));
    assert.ok(!detailedMissing.some((f) => f.includes('budget')));
    assert.ok(!detailedMissing.some((f) => f.includes('timeline')));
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

describe('Round 3 — Feature 2: Advanced Requirement Validation', () => {
  it('detects admin-only vs public, mobile-only vs desktop-only, and React vs Angular conflicts', () => {
    const analyzed = runRuleBasedAnalysis(CONFLICT_REQUEST, 'Conflict Demo', 'Web Application');
    const project = {
      projectName: 'Conflict Demo',
      category: 'Web Application',
      originalRequest: CONFLICT_REQUEST,
      analysis: analyzed.analysis,
      deliverables: buildDeliverablesFromAnalysis(analyzed.analysis),
      answers: [],
      brief: {},
    };
    const val = runRuleBasedValidation(project);
    assert.equal(val.mode, 'rule-based');
    assert.ok(val.conflicts.length >= 3, `Expected >=3 conflicts, got ${val.conflicts.length}`);
    const titles = val.conflicts.map((c) => c.title.toLowerCase()).join(' | ');
    assert.ok(titles.includes('admin-only'), 'Should flag admin-only vs public conflict');
    assert.ok(titles.includes('mobile-only'), 'Should flag mobile-only vs desktop-only conflict');
    assert.ok(titles.includes('react vs. angular'), 'Should flag React vs Angular conflict');
    for (const c of val.conflicts) {
      assert.equal(c.resolutionStatus, 'Unresolved');
      assert.ok(c.sourceQuotes.length > 0);
    }
  });

  it('identifies supported dependencies without inventing unrelated ones', () => {
    const reqText = 'Build an e-commerce site with customer login, admin dashboard, product catalog, shopping cart, Stripe payment checkout, and PDF reports.';
    const analyzed = runRuleBasedAnalysis(reqText, 'Shop', 'E-commerce');
    const project = {
      projectName: 'Shop',
      category: 'E-commerce',
      originalRequest: reqText,
      analysis: analyzed.analysis,
      deliverables: buildDeliverablesFromAnalysis(analyzed.analysis),
      answers: [],
      brief: {},
    };
    const val = runRuleBasedValidation(project);
    assert.ok(val.dependencies.length >= 3);
    assert.ok(val.dependencies.every((d) => d.isSuggestion === true));
  });

  it('calculates transparent 0-100 Completeness Score and deducts for missing budget/timeline', () => {
    const analyzed = runRuleBasedAnalysis(SAMPLE_REQUEST, 'Clothing Store', 'E-commerce');
    const project = {
      projectName: 'Clothing Store',
      category: 'E-commerce',
      originalRequest: SAMPLE_REQUEST,
      analysis: analyzed.analysis,
      deliverables: buildDeliverablesFromAnalysis(analyzed.analysis),
      answers: [],
      brief: buildBriefFromProject({
        projectName: 'Clothing Store',
        category: 'E-commerce',
        originalRequest: SAMPLE_REQUEST,
        analysis: analyzed.analysis,
        questions: analyzed.questions,
      }),
    };
    const score = computeCompletenessScore(project);
    assert.equal(score.categories.length, 10);
    assert.ok(score.overall >= 0 && score.overall <= 100);
    const budgetCat = score.categories.find((c) => c.key === 'budget');
    const timelineCat = score.categories.find((c) => c.key === 'timeline');
    assert.equal(budgetCat.score, 0, 'Unspecified budget must NOT receive points');
    assert.equal(timelineCat.score, 0, 'Unspecified timeline must NOT receive points');
    assert.match(budgetCat.reason, /NOT specified/i);
  });
});

describe('Round 3 — Feature 3: Intelligent Scope Change Analysis', () => {
  it('computes added, removed, modified, unchanged, constraints, timeline & responsibility diffs', () => {
    const prev = buildProjectSnapshot({
      projectName: 'Store',
      category: 'E-commerce',
      status: 'Draft',
      analysis: {
        confirmed: [{ id: '1', title: 'Login', description: 'Basic login' }],
        unclear: [{ id: '2', title: 'Fast load', whyUnclear: 'No metric' }],
        missing: [],
        constraints: { deadlines: [] },
        responsibilities: { client: ['Provide logo'], developer: ['Build app'] },
      },
      deliverables: [{ id: 'd1', title: 'Homepage', classification: 'Confirmed', completionStatus: 'Pending' }],
      brief: { timelineAndConstraints: 'To Be Confirmed' },
    });
    const curr = buildProjectSnapshot({
      projectName: 'Store',
      category: 'E-commerce',
      status: 'Awaiting Clarification',
      analysis: {
        confirmed: [
          { id: '1', title: 'Login', description: 'Email and password login' },
          { id: '3', title: 'Cart', description: 'Add to cart' },
        ],
        unclear: [],
        missing: [],
        constraints: { deadlines: [{ value: 'Launch in 6 weeks', sourceQuote: 'Launch in 6 weeks' }] },
        responsibilities: { client: ['Provide logo', 'Provide product photos'], developer: ['Build app'] },
      },
      deliverables: [{ id: 'd1', title: 'Homepage', classification: 'Confirmed', completionStatus: 'Pending' }],
      brief: { timelineAndConstraints: 'Deadlines: Launch in 6 weeks' },
    });

    const diff = computeChangeSummary(prev, curr);
    assert.equal(diff.added.length, 1);
    assert.equal(diff.removed.length, 1);
    assert.ok(diff.modified.length >= 2);
    assert.equal(diff.unchanged.length, 1, 'Homepage deliverable should be unchanged');
    assert.equal(diff.constraintChanges.added.length, 1);
    assert.equal(diff.responsibilityChanges.added.length, 1);
    assert.equal(diff.timelineChanges.length, 1);
  });

  it('generates an honest Scope Change Report with 7 impact categories', async () => {
    const prevRev = {
      versionNumber: 1,
      currentData: buildProjectSnapshot({
        projectName: 'Demo',
        category: 'Web',
        status: 'Draft',
        analysis: { confirmed: [{ id: '1', title: 'Landing page', description: 'Public page' }] },
      }),
    };
    const currRev = {
      versionNumber: 2,
      currentData: buildProjectSnapshot({
        projectName: 'Demo',
        category: 'Web',
        status: 'Analyzed',
        analysis: {
          confirmed: [
            { id: '1', title: 'Landing page', description: 'Public page' },
            { id: '2', title: 'Stripe payments', description: 'Online checkout' },
          ],
        },
      }),
    };
    const report = await analyzeScopeChange({
      project: { projectName: 'Demo' },
      fromRevision: prevRev,
      toRevision: currRev,
    });
    assert.equal(report.impacts.length, 7);
    assert.equal(report.fromVersion, 1);
    assert.equal(report.toVersion, 2);
    assert.ok(report.impacts.every((i) => i.isEstimate === true));
    assert.match(report.impacts.find((i) => i.category === 'Timeline Impact').explanation, /Insufficient information to estimate/i);
    assert.equal(report.sharedWithClient, false);
  });
});

describe('Express API Health & Honest Security Error Handling', () => {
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
    if (res.status === 503) {
      assert.equal(res.body.success, false);
      assert.equal(res.body.code, 'DATABASE_NOT_CONNECTED');
    } else {
      assert.equal(res.status, 401);
    }
  });

  it('protects client portal route against invalid short tokens', async () => {
    const res = await request(app).get('/api/client-portal/short');
    assert.ok([400, 503].includes(res.status), `Expected 400 or 503, got ${res.status}`);
    assert.equal(res.body.success, false);
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const res = await request(app).get('/api/nonexistent-endpoint');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});
