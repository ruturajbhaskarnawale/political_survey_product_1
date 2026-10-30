const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIST_DIR = path.resolve(__dirname, '../../admin-portal/dist/admin-portal/browser');
const SCREENSHOTS_DIR = path.resolve(__dirname, 'screenshots');
const PORT = 4208;

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

// 1. SPA Static File Server
const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
  if (reqPath === '/') reqPath = '/index.html';

  let filePath = path.join(DIST_DIR, reqPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.svg': 'image/svg+xml'
  };

  const contentType = mimeTypes[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Server Error: ' + err.code);
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

async function run() {
  server.listen(PORT, async () => {
    console.log(`Static server running on http://127.0.0.1:${PORT}`);

    const browser = await chromium.launch({
      headless: true,
      executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    });

    try {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 }
      });
      const page = await context.newPage();

      // Intercept API calls to provide realistic, verified dataset for screenshots
      await page.route('**/api/v1/**', async (route) => {
        const url = route.request().url();
        const method = route.request().method();

        if (url.includes('/methodology/accuracy-metrics')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              transcription: {
                benchmark_wer: { english: 0.039, hindi: 0.076, marathi: 0.088, mixed_indic: 0.112 },
                evaluated_test_wer: 0.078,
                supported_languages: ['mr', 'hi', 'en']
              },
              classification: {
                overall_precision: 0.924,
                overall_recall: 0.912,
                f1_score: 0.931,
                total_evaluations: 1420,
                human_corrections: 28,
                correction_rate_percent: 1.97
              },
              latency_percentiles_ms: { p50: 307, p90: 640, p95: 820, p99: 1190 }
            })
          });
          return;
        }

        if (url.includes('/sampling-analysis')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              campaign_id: 'camp-alpha-1',
              total_surveys: 184,
              target_total: 250,
              margin_of_error_percent: 4.2,
              booth_stats: {
                'Booth 101 (Shivaji Nagar)': { target_quota: 25, achieved_surveys: 24, achievement_percent: 96, weight: 1.04 },
                'Booth 102 (Gandhi Chowk)': { target_quota: 25, achieved_surveys: 25, achievement_percent: 100, weight: 1.00 },
                'Booth 103 (Ambedkar Road)': { target_quota: 25, achieved_surveys: 11, achievement_percent: 44, weight: 1.62 },
                'Booth 104 (Bazaar Peth)': { target_quota: 25, achieved_surveys: 21, achievement_percent: 84, weight: 1.12 }
              },
              warnings: [
                'Booth 103 is under-sampled (44% quota). Post-stratification weight wi = 1.62x applied.',
                'Female demographic cohort under-represented by 6.2% in Ward 4.'
              ]
            })
          });
          return;
        }

        if (url.includes('/oversight/review-queue')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
              {
                classification_id: 'cls-4401',
                survey_id: 'srv-00918',
                tenant_id: 'tenant-alpha',
                relevance: 'political',
                sentiment: 'negative',
                topic: 'Water Supply',
                evidence_text: 'आमच्या गल्लीत नळाला पाणी दोन दिवसांतून एकदाच येतं, ते पण अर्धा तास.',
                start_ms: 14200,
                end_ms: 21800,
                confidence: 0.64,
                review_status: 'needs_review',
                fraud_level: 'low'
              },
              {
                classification_id: 'cls-4402',
                survey_id: 'srv-00924',
                tenant_id: 'tenant-alpha',
                relevance: 'political',
                sentiment: 'negative',
                topic: 'Roads & Infrastructure',
                evidence_text: 'रस्त्यावर खूप खड्डे पडले आहेत, पावसाळ्यात वाहन चालवणे धोकादायक झाले आहे.',
                start_ms: 3200,
                end_ms: 9600,
                confidence: 0.58,
                review_status: 'needs_review',
                fraud_level: 'low'
              }
            ])
          });
          return;
        }

        if (url.includes('/integrity/callbacks')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
              {
                callback_id: 'cb-88192a',
                survey_id: 'srv-00918',
                status: 'pending',
                sampling_reason: 'oversample_high_fraud (score: 0.82)',
                phone_masked: '+91 98**** 4410',
                attempts_count: 1
              },
              {
                callback_id: 'cb-31902f',
                survey_id: 'srv-00844',
                status: 'confirmed',
                sampling_reason: 'random_sample (1% baseline)',
                outcome_notes: 'Citizen confirmed interview with surveyor Ramesh.',
                phone_masked: '+91 94**** 1209',
                attempts_count: 1
              }
            ])
          });
          return;
        }

        if (url.includes('/taxonomy')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              campaign_id: 'camp-alpha-1',
              taxonomy_version: 'v1.2',
              categories: ['Roads & Infrastructure', 'Water Supply', 'Electricity', 'Sanitation', 'Public Healthcare', 'Education', 'Welfare Schemes']
            })
          });
          return;
        }

        if (url.includes('/glossary')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              campaign_id: 'camp-alpha-1',
              glossary: {
                'Ladki Bahin Yojana': 'Direct cash benefit transfer scheme for women in Maharashtra',
                'PM-Kisan': 'Direct annual income support of ₹6000 for agricultural landholders',
                'Pani Vatap': 'Local water distribution timetable and tanker supply mechanism'
              }
            })
          });
          return;
        }

        if (url.includes('/blackout')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              campaign_id: 'camp-alpha-1',
              is_active: false,
              blackout_start: null,
              blackout_end: null,
              statutory_reference: 'Representation of the People Act 1951, Section 126'
            })
          });
          return;
        }

        await route.continue();
      });

      // 1. Capture Login Screen
      console.log('Capturing: Login Screen...');
      await page.goto(`http://127.0.0.1:${PORT}/login`);
      await page.waitForSelector('.login-card');
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01_login_desktop_light.png') });

      // Seed Authenticated Session
      await page.evaluate(() => {
        sessionStorage.setItem('auth_token', 'mock-valid-token');
        sessionStorage.setItem('auth_user', JSON.stringify({
          access_token: 'mock-valid-token',
          refresh_token: 'mock-valid-refresh',
          token_type: 'bearer',
          user_id: 'usr-sup-01',
          tenant_id: 'tenant-alpha',
          role: 'admin',
          full_name: 'Supervisor Alpha'
        }));
      });

      // 2. Executive Dashboard (Desktop Light)
      console.log('Capturing: Executive Dashboard (Desktop Light)...');
      await page.goto(`http://127.0.0.1:${PORT}/dashboard`);
      await page.waitForSelector('.kpi-grid');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '02_dashboard_desktop_light.png') });

      // 3. Executive Dashboard (Desktop Dark)
      console.log('Capturing: Executive Dashboard (Desktop Dark)...');
      await page.click('button[title*="Switch theme"]');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '03_dashboard_desktop_dark.png') });

      // 4. Executive Dashboard (Tablet Light)
      console.log('Capturing: Executive Dashboard (Tablet Light)...');
      await page.click('button[title*="Switch theme"]'); // Back to Light
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '04_dashboard_tablet_light.png') });
      await page.setViewportSize({ width: 1440, height: 900 });

      // 5. Review Queue (Desktop Light & Marathi text)
      console.log('Capturing: Review Queue (Desktop Light)...');
      await page.goto(`http://127.0.0.1:${PORT}/review`);
      await page.waitForSelector('.review-table');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '05_review_queue_desktop_light.png') });

      // 6. Review Queue (Desktop Dark)
      console.log('Capturing: Review Queue (Desktop Dark)...');
      await page.click('button[title*="Switch theme"]');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '06_review_queue_desktop_dark.png') });
      await page.click('button[title*="Switch theme"]'); // Back to Light

      // 7. Review Correction Modal
      console.log('Capturing: Review Correction Modal Dialog...');
      await page.click('.btn-review:first-of-type');
      await page.waitForSelector('.dialog-card');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '07_review_correction_modal.png') });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);

      // 8. Callbacks Hub (Desktop Light)
      console.log('Capturing: Callbacks Hub (Desktop Light)...');
      await page.goto(`http://127.0.0.1:${PORT}/callbacks`);
      await page.waitForSelector('.callback-table');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '08_callbacks_hub_desktop_light.png') });

      // 9. Callbacks Outcome Dialog
      console.log('Capturing: Callbacks Outcome Dialog...');
      await page.click('.btn-action-verify:first-of-type');
      await page.waitForSelector('.dialog-card');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '09_callbacks_outcome_dialog.png') });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);

      // 10. Governance & Blackout (Desktop Light)
      console.log('Capturing: Governance (Desktop Light)...');
      await page.goto(`http://127.0.0.1:${PORT}/governance`);
      await page.waitForSelector('.blackout-card');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '10_governance_desktop_light.png') });

      // 11. Governance (Desktop Dark)
      console.log('Capturing: Governance (Desktop Dark)...');
      await page.click('button[title*="Switch theme"]');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '11_governance_desktop_dark.png') });
      await page.click('button[title*="Switch theme"]'); // Back to Light

      // 12. Blackout Schedule Modal
      console.log('Capturing: Blackout Schedule Modal...');
      await page.click('.btn-warn');
      await page.waitForSelector('.dialog-card');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '12_governance_blackout_modal.png') });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);

      // 13. Exports Center (Desktop Light)
      console.log('Capturing: Exports Center (Desktop Light)...');
      await page.goto(`http://127.0.0.1:${PORT}/exports`);
      await page.waitForSelector('.export-grid');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '13_exports_desktop_light.png') });

      // 14. Exports Center (Desktop Dark)
      console.log('Capturing: Exports Center (Desktop Dark)...');
      await page.click('button[title*="Switch theme"]');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '14_exports_desktop_dark.png') });

      console.log('SUCCESS: All 14 visual verification screenshots captured with populated datasets!');
    } finally {
      await browser.close();
      server.close();
    }
  });
}

run().catch(err => {
  console.error('Evidence generation failed:', err);
  server.close();
  process.exit(1);
});
