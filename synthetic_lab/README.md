# ModelLab Synthetic Growth Lab

Offline / local-only QA for the real website and SMS Worker. No actual subscribers, production analytics, purchases, SMS, or model API calls. All numbers are reserved fictional US 555-0100–0199 across ten area codes. Never upload generated fixtures to Klaviyo, PostHog or Meta.

## Run
From repository root:
```sh
python3 synthetic_lab/simulate.py
node synthetic_lab/backend.mjs
npm install --no-save --package-lock=false playwright@1.51.1
npx playwright install chromium
node synthetic_lab/browser.mjs
```
Set SYNTHETIC_USERS=10 for a browser smoke run. Node 22 recommended. GitHub Actions also runs the suite on the test branch. Outputs are local JSON or workflow artifacts; never publish them as live metrics. CI compute/dependency downloads may be subject to provider quotas.

## Planned coverage (not observed until a successful run)
- 1,000 synthetic users, five persona labels, 12,050 fixture events.
- Actual Worker handler: 5,000 turns, 1,000 STOP keyword skip checks; isolated in-memory KV; mocked Anthropic and Klaviyo; unknown outbound requests fail closed. Promo plan deliberately enabled to avoid shared caps. This does not validate carrier unsubscribe, real LLM quality, concurrency or production capacity.
- Actual local website: 1,000 fresh browser contexts split desktop/mobile, scripted navigation and scroll attempts, onboarding quick path, missing-consent rejection, and a subset of mocked signups. External browser requests blocked except mocked Klaviyo client calls. Counts are scripted coverage, not conversion estimates. No real analytics events are submitted.
- Not yet covered: quiz completion, paid plan/Stripe tests, provider opt-out persistence, scheduler, outages, race conditions, model quality, actual traffic or customer retention.

## Portfolio and resume
Use after verification and distinguish synthetic tests from real growth. Describe your own role accurately (AI-assisted implementation, experiment design, reviewing outputs and deciding fixes).
- Designed a 1,000-profile synthetic consumer testing framework for an AI-powered investing education product, spanning web navigation, consent-based onboarding and SMS journeys.
- Developed an isolated testing architecture using Playwright, Cloudflare Worker handler integration, mock API responses and in-memory storage to avoid contacting live users.
- Instrumented synthetic journey events and structured JSON reports to evaluate flow completion, errors, consent enforcement and conversational state.
- Established reproducible test workflows and separation of synthetic data from production marketing analytics.
- After a successful run, report observed counts and actual fixes, not projected results.

Skills: product analytics, customer journey mapping, lifecycle marketing, segmentation, marketing operations, consent management, QA, browser automation, API mocking, test data design, JavaScript, Python, Cloudflare Workers, KV state, JSON reporting, Git/GitHub Actions, AI evaluation design, technical documentation. This does not establish proficiency in every tool without hands-on review.

Case study: problem → synthetic personas → test architecture → measured pass/fail results → identified defects → fixes and rerun → limitations → genuine beta-user validation. Show a labeled synthetic funnel and anonymized examples. No real-user, revenue, conversion-lift or retention claims based on scripted scenarios.
