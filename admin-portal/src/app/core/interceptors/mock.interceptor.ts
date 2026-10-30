import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export const mockInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.mockEnabled || environment.production) {
    return next(req);
  }

  const url = req.url;
  const method = req.method;
  console.log('[MOCK_INTERCEPTOR]', method, url);

  // 0. Auth: Login & Refresh Mock Handlers
  if (method === 'POST' && url.includes('/auth/login')) {
    const body = req.body as any;
    const email = (body?.email || '').toLowerCase();
    const role = email.includes('admin') ? 'admin' : (email.includes('analyst') ? 'analyst' : 'supervisor');
    return of(new HttpResponse({
      status: 200,
      body: {
        access_token: 'mock-jwt-access-token-' + Date.now(),
        refresh_token: 'mock-jwt-refresh-token-' + Date.now(),
        token_type: 'bearer',
        user_id: 'usr-001',
        tenant_id: body?.tenant_id || 'tenant-alpha',
        role,
        full_name: role === 'admin' ? 'Admin Master' : (role === 'analyst' ? 'Analyst User' : 'Supervisor Alpha')
      }
    })).pipe(delay(80));
  }

  if (method === 'POST' && url.includes('/auth/refresh')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        access_token: 'mock-jwt-refreshed-' + Date.now(),
        refresh_token: 'mock-jwt-refresh-token-' + Date.now(),
        token_type: 'bearer',
        user_id: 'usr-001',
        tenant_id: 'tenant-alpha',
        role: 'supervisor',
        full_name: 'Supervisor Alpha'
      }
    })).pipe(delay(50));
  }

  // Baseline Tab 1: Accuracy Metrics
  if (method === 'GET' && url.includes('/methodology/accuracy-metrics')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        transcription: {
          benchmark_wer: { english: 0.082, hindi: 0.104, marathi: 0.121, mixed_indic: 0.168 },
          evaluated_test_wer: 0.118,
          supported_languages: ['en', 'hi', 'mr']
        },
        classification: {
          overall_precision: 0.912,
          overall_recall: 0.887,
          f1_score: 0.899,
          total_evaluations: 1240,
          human_corrections: 54,
          correction_rate_percent: 4.35
        },
        latency_percentiles_ms: {
          p50: 210,
          p90: 480,
          p95: 720,
          p99: 1150
        }
      }
    })).pipe(delay(70));
  }

  // Baseline Tab 2: Review Queue & Corrections
  if (method === 'GET' && url.includes('/oversight/review-queue')) {
    return of(new HttpResponse({
      status: 200,
      body: [
        {
          classification_id: 'cls-4401',
          survey_id: 'srv-00918',
          tenant_id: 'tenant-alpha',
          relevance: 'political',
          sentiment: 'negative',
          topic: 'Drinking Water & Sanitation',
          evidence_text: 'आमच्या गल्लीत नळाला पाणी दोन दिवसांतून एकदाच येतं, ते पण फक्त अर्धा तास. पालिकेत तक्रार केली तरी काही होत नाही.',
          start_ms: 3600,
          end_ms: 9800,
          confidence: 0.62,
          review_status: 'needs_review'
        },
        {
          classification_id: 'cls-4402',
          survey_id: 'srv-00924',
          tenant_id: 'tenant-alpha',
          relevance: 'political',
          sentiment: 'negative',
          topic: 'Roads & Infrastructure',
          evidence_text: 'रस्त्यावर मोठे खड्डे पडले आहेत. मागच्या आठवड्यात एक मुलगा दुचाकीवरून घसरून पडला.',
          start_ms: 13800,
          end_ms: 19500,
          confidence: 0.58,
          review_status: 'needs_review'
        }
      ]
    })).pipe(delay(70));
  }

  if (method === 'POST' && url.includes('/oversight/review') && url.includes('/correct')) {
    return of(new HttpResponse({
      status: 200,
      body: { status: 'corrected', classification_id: 'cls-4401' }
    })).pipe(delay(80));
  }

  // Baseline Tab 3: Verification Callbacks
  if (method === 'GET' && url.includes('/integrity/callbacks')) {
    return of(new HttpResponse({
      status: 200,
      body: [
        {
          callback_id: 'cb-001',
          survey_id: 'srv-00918',
          status: 'pending',
          sampling_reason: 'Stratified random audit sample (Ward 12)',
          outcome_notes: '',
          phone_masked: '+91 98**** 4410',
          attempts_count: 1
        }
      ]
    })).pipe(delay(70));
  }

  if (method === 'POST' && url.includes('/integrity/callbacks/sample')) {
    return of(new HttpResponse({
      status: 200,
      body: { status: 'sample_generated', count: 5 }
    })).pipe(delay(80));
  }

  if (method === 'POST' && url.includes('/integrity/callbacks/') && url.endsWith('/outcome')) {
    return of(new HttpResponse({
      status: 200,
      body: { status: 'outcome_recorded' }
    })).pipe(delay(80));
  }

  // Baseline Tab 4: Governance (Taxonomy, Glossary, Blackout)
  if (method === 'GET' && url.includes('/methodology/campaigns/') && url.endsWith('/taxonomy')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        campaign_id: 'camp-alpha-1',
        taxonomy_version: 'v2.1',
        categories: ['Drinking Water', 'Roads & Infrastructure', 'Electricity', 'Public Healthcare', 'Welfare Schemes']
      }
    })).pipe(delay(60));
  }

  if (method === 'POST' && url.includes('/methodology/campaigns/') && url.endsWith('/taxonomy')) {
    const body = req.body as any;
    return of(new HttpResponse({
      status: 200,
      body: {
        campaign_id: 'camp-alpha-1',
        taxonomy_version: 'v2.2',
        categories: body?.categories || []
      }
    })).pipe(delay(80));
  }

  if (method === 'GET' && url.includes('/methodology/campaigns/') && url.endsWith('/glossary')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        campaign_id: 'camp-alpha-1',
        glossary: {
          'खड्डे': 'Potholes / road surface damage',
          'पाणीपुरवठा': 'Municipal drinking water supply',
          'आरोग्य केंद्र': 'Primary health centre (PHC)'
        }
      }
    })).pipe(delay(60));
  }

  if (method === 'POST' && url.includes('/methodology/campaigns/') && url.endsWith('/glossary')) {
    const body = req.body as any;
    return of(new HttpResponse({
      status: 200,
      body: {
        campaign_id: 'camp-alpha-1',
        glossary: body?.terms || {}
      }
    })).pipe(delay(80));
  }

  if (method === 'GET' && url.includes('/methodology/campaigns/') && url.endsWith('/blackout')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        campaign_id: 'camp-alpha-1',
        is_active: false,
        blackout_start: null,
        blackout_end: null,
        statutory_reference: 'Section 126, Representation of the People Act, 1951'
      }
    })).pipe(delay(60));
  }

  if (method === 'POST' && url.includes('/methodology/campaigns/') && url.endsWith('/blackout')) {
    const body = req.body as any;
    const isActive = !!(body?.blackout_start && body?.blackout_end);
    return of(new HttpResponse({
      status: 200,
      body: {
        campaign_id: 'camp-alpha-1',
        is_active: isActive,
        blackout_start: body?.blackout_start || null,
        blackout_end: body?.blackout_end || null,
        statutory_reference: 'Section 126, Representation of the People Act, 1951'
      }
    })).pipe(delay(80));
  }

  // Baseline Tab 5: Exports
  if (method === 'GET' && url.includes('/methodology/campaigns/') && url.includes('/export')) {
    return of(new HttpResponse({
      status: 200,
      headers: req.headers.set('X-Export-SHA256', '7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069'),
      body: 'survey_id,booth_id,topic,sentiment,weight,sha256\nsrv-00918,Booth 101,Drinking Water,negative,1.042,7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069'
    })).pipe(delay(120));
  }

  // 1. Survey Explorer: List Surveys (Paged + Filtered)
  if (method === 'GET' && url.endsWith('/api/v1/surveys')) {
    const page = parseInt(req.params.get('page') || '1', 10);
    const pageSize = parseInt(req.params.get('page_size') || '25', 10);
    return of(new HttpResponse({
      status: 200,
      body: {
        items: [
          {
            survey_id: 'srv-00918',
            campaign_id: 'camp-alpha-1',
            surveyor_id: 'usr-012',
            surveyor_name: 'Ramesh Patil',
            booth_id: 'Booth 101',
            created_at: new Date(Date.now() - 1800000).toISOString(),
            duration_seconds: 142,
            language: 'mr',
            topics: ['Water Supply', 'Sanitation'],
            sentiment: 'negative',
            relevance: 'political',
            confidence: 0.88,
            fraud_risk: 'low',
            review_status: 'verified',
            has_consent: true
          },
          {
            survey_id: 'srv-00924',
            campaign_id: 'camp-alpha-1',
            surveyor_id: 'usr-015',
            surveyor_name: 'Pooja Shinde',
            booth_id: 'Booth 103',
            created_at: new Date(Date.now() - 3600000).toISOString(),
            duration_seconds: 198,
            language: 'mr',
            topics: ['Roads & Infrastructure'],
            sentiment: 'negative',
            relevance: 'political',
            confidence: 0.58,
            fraud_risk: 'medium',
            review_status: 'needs_review',
            has_consent: true
          },
          {
            survey_id: 'srv-00844',
            campaign_id: 'camp-alpha-1',
            surveyor_id: 'usr-008',
            surveyor_name: 'Sunil Jadhav',
            booth_id: 'Booth 102',
            created_at: new Date(Date.now() - 7200000).toISOString(),
            duration_seconds: 165,
            language: 'hi',
            topics: ['Public Healthcare', 'Welfare Schemes'],
            sentiment: 'positive',
            relevance: 'political',
            confidence: 0.94,
            fraud_risk: 'low',
            review_status: 'verified',
            has_consent: true
          },
          {
            survey_id: 'srv-00712',
            campaign_id: 'camp-alpha-1',
            surveyor_id: 'usr-019',
            surveyor_name: 'Amit Verma',
            booth_id: 'Booth 104',
            created_at: new Date(Date.now() - 14400000).toISOString(),
            duration_seconds: 88,
            language: 'en',
            topics: ['Electricity'],
            sentiment: 'neutral',
            relevance: 'political',
            confidence: 0.76,
            fraud_risk: 'high',
            review_status: 'needs_review',
            has_consent: true
          }
        ],
        total: 50000,
        page,
        page_size: pageSize,
        total_pages: 2000
      }
    })).pipe(delay(80));
  }

  // 1b. Methodology & Sampling Analysis (200 Polling Booths Stress Test)
  if (method === 'GET' && url.includes('/sampling-analysis')) {
    const booth_stats: Record<string, any> = {};
    for (let i = 1; i <= 200; i++) {
      const target = 100;
      const achieved = Math.floor(50 + (i * 37) % 70);
      booth_stats[`Booth ${i}`] = {
        target_quota: target,
        achieved_surveys: achieved,
        achievement_percent: (achieved / target) * 100,
        weight: Number((1.0 + ((i % 5) - 2) * 0.05).toFixed(4))
      };
    }
    return of(new HttpResponse({
      status: 200,
      body: {
        campaign_id: 'camp-alpha-1',
        total_surveys: 16400,
        target_total: 20000,
        margin_of_error_percent: 1.84,
        booth_stats,
        warnings: [
          'Booth 14 and Booth 89 are under-sampled (< 60% of quota). Post-stratification weights wi > 1.25 applied.'
        ]
      }
    })).pipe(delay(80));
  }

  // Survey Detail with Diarized Turns & Evidence
  if (method === 'GET' && url.includes('/surveys/') && url.endsWith('/detail')) {
    const surveyId = url.split('/surveys/')[1].split('/detail')[0];
    return of(new HttpResponse({
      status: 200,
      body: {
        survey_id: surveyId,
        campaign_id: 'camp-alpha-1',
        surveyor_id: 'usr-012',
        surveyor_name: 'Ramesh Patil',
        booth_id: 'Booth 101 (Shivaji Nagar)',
        created_at: new Date(Date.now() - 1800000).toISOString(),
        duration_seconds: 142,
        language: 'mr',
        topics: ['Water Supply', 'Sanitation'],
        sentiment: 'negative',
        relevance: 'political',
        confidence: 0.88,
        fraud_risk: 'low',
        review_status: 'verified',
        has_consent: true,
        audio: {
          stream_url: `/api/v1/surveys/${surveyId}/audio`,
          sha256_hash: '7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069',
          duration_seconds: 142.4,
          format: 'audio/wav'
        },
        telemetry: {
          latitude: 19.0760,
          longitude: 72.8777,
          accuracy_radius_meters: 4.8,
          is_mock_location: false,
          device_model: 'Samsung SM-M146B',
          app_version: '1.2.0'
        },
        consent: {
          consent_id: 'cns-99120',
          given_at: new Date(Date.now() - 1860000).toISOString(),
          language: 'mr',
          notice_version: 'v1.4',
          has_recontact_consent: true,
          status: 'active'
        },
        transcript_turns: [
          {
            turn_id: 'trn-1',
            speaker: 'surveyor',
            start_ms: 0,
            end_ms: 3200,
            original_text: 'नमस्कार काका, मी जनमत चाचणीसाठी आलो आहे. तुमच्या वॉर्डात मुख्य समस्या काय आहे?',
            translation: 'Hello uncle, I have come for a public opinion survey. What is the main issue in your ward?'
          },
          {
            turn_id: 'trn-2',
            speaker: 'respondent',
            start_ms: 3600,
            end_ms: 9800,
            original_text: 'आमच्या गल्लीत नळाला पाणी दोन दिवसांतून एकदाच येतं, ते पण फक्त अर्धा तास. पालिकेत तक्रार केली तरी काही होत नाही.',
            translation: 'In our lane, tap water comes only once in two days, that too for just half an hour. Complaining to the corporation does nothing.'
          },
          {
            turn_id: 'trn-3',
            speaker: 'surveyor',
            start_ms: 10200,
            end_ms: 13400,
            original_text: 'आणि रस्त्यांची परिस्थिती कशी आहे?',
            translation: 'And how is the road condition?'
          },
          {
            turn_id: 'trn-4',
            speaker: 'respondent',
            start_ms: 13800,
            end_ms: 19500,
            original_text: 'रस्त्यावर मोठे खड्डे पडले आहेत. मागच्या आठवड्यात एक मुलगा दुचाकीवरून घसरून पडला.',
            translation: 'There are huge potholes on the road. Last week a boy skidded and fell from a two-wheeler.'
          }
        ],
        fraud_reasons: ['No GPS drift detected', 'Voice biometric distinct', 'Consent record affirmative'],
        review_history: [
          {
            reviewer_name: 'Supervisor Alpha',
            action: 'VERIFIED_OK',
            reason: 'Audio evidence clearly matches spoken transcript.',
            timestamp: new Date(Date.now() - 900000).toISOString()
          }
        ]
      }
    })).pipe(delay(80));
  }

  // 2. Fraud & Integrity Center: Anomaly Clusters
  if (method === 'GET' && url.includes('/integrity/fraud-clusters')) {
    return of(new HttpResponse({
      status: 200,
      body: [
        {
          cluster_id: 'cl-aud-991',
          reason: 'Identical acoustic fingerprint across different respondents (Potential Replay Attack)',
          surveys: [
            { survey_id: 'srv-00412', surveyor_name: 'Amit Verma', created_at: '2026-10-29T10:14:00Z', audio_fingerprint_match: 0.98, audio_src: '' },
            { survey_id: 'srv-00418', surveyor_name: 'Amit Verma', created_at: '2026-10-29T10:28:00Z', audio_fingerprint_match: 0.98, audio_src: '' }
          ]
        },
        {
          cluster_id: 'cl-gps-102',
          reason: 'Rapid speed anomaly: 4.2 km traveled in 90 seconds between interviews',
          surveys: [
            { survey_id: 'srv-00502', surveyor_name: 'Kunal Joshi', created_at: '2026-10-29T11:00:00Z', audio_fingerprint_match: 0.05, audio_src: '' },
            { survey_id: 'srv-00503', surveyor_name: 'Kunal Joshi', created_at: '2026-10-29T11:01:30Z', audio_fingerprint_match: 0.04, audio_src: '' }
          ]
        }
      ]
    })).pipe(delay(90));
  }

  // 3. Quality & Model Evaluation: Confusion Matrix
  if (method === 'GET' && url.includes('/methodology/confusion-matrix')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        labels: ['Water', 'Roads', 'Electricity', 'Health'],
        matrix: [
          [142, 4, 1, 3],
          [2, 188, 5, 2],
          [0, 3, 94, 1],
          [2, 1, 0, 78]
        ]
      }
    })).pipe(delay(80));
  }

  // 5. Consent & Privacy Center: Stats & Withdrawals
  if (method === 'GET' && url.includes('/consent/stats')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        total_approached: 210,
        consented_count: 184,
        refused_count: 26,
        recontact_consented_count: 142,
        consent_rate_percent: 87.6,
        active_withdrawals_count: 1,
        purged_count: 3
      }
    })).pipe(delay(70));
  }

  if (method === 'GET' && url.includes('/consent/withdrawals')) {
    return of(new HttpResponse({
      status: 200,
      body: [
        {
          withdrawal_id: 'wth-001',
          survey_id: 'srv-00812',
          requested_at: new Date(Date.now() - 86400000).toISOString(),
          status: 'pending_purge'
        },
        {
          withdrawal_id: 'wth-000',
          survey_id: 'srv-00642',
          requested_at: new Date(Date.now() - 172800000).toISOString(),
          status: 'purged',
          purge_hash: 'sha256-e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
          completed_at: new Date(Date.now() - 150000000).toISOString()
        }
      ]
    })).pipe(delay(70));
  }

  if (method === 'POST' && url.includes('/consent/withdrawals/') && url.endsWith('/purge')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        status: 'purged',
        purge_hash: 'sha256-' + Math.random().toString(36).substring(2, 15) + Date.now().toString(16)
      }
    })).pipe(delay(120));
  }

  // 6. Immutable Audit Log
  if (method === 'GET' && url.includes('/oversight/audit-logs')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        items: [
          {
            log_id: 'aud-99120',
            actor_id: 'usr-sup-01',
            actor_name: 'Supervisor Alpha',
            action: 'SUPERVISOR_CORRECTION',
            target_entity: 'classification',
            target_id: 'cls-4401',
            details: { field: 'topic', old: 'Water', new: 'Roads & Infrastructure', reason: 'Verified respondent audio statement' },
            ip_address: '192.168.1.45',
            created_at: new Date(Date.now() - 1800000).toISOString()
          },
          {
            log_id: 'aud-99119',
            actor_id: 'usr-sup-01',
            actor_name: 'Supervisor Alpha',
            action: 'VERIFICATION_CALLBACK_LOGGED',
            target_entity: 'callback',
            target_id: 'cb-31902f',
            details: { disposition: 'confirmed', notes: 'Citizen confirmed interview with surveyor Ramesh.' },
            ip_address: '192.168.1.45',
            created_at: new Date(Date.now() - 3600000).toISOString()
          },
          {
            log_id: 'aud-99118',
            actor_id: 'usr-admin-01',
            actor_name: 'Admin Apex',
            action: 'EXPORT_GENERATED',
            target_entity: 'export',
            target_id: 'exp-camp-alpha-1-csv',
            details: { format: 'csv', purpose: 'Statistical sampling validation', sha256: '7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069' },
            ip_address: '192.168.1.10',
            created_at: new Date(Date.now() - 7200000).toISOString()
          }
        ],
        total: 3,
        page: 1,
        page_size: 25,
        total_pages: 1
      }
    })).pipe(delay(80));
  }

  // 7. Campaigns & Areas
  if (method === 'GET' && url.endsWith('/api/v1/campaigns')) {
    return of(new HttpResponse({
      status: 200,
      body: [
        {
          campaign_id: 'camp-alpha-1',
          name: 'camp-alpha-1 (Maharashtra State Pilot)',
          tenant_id: 'tenant-alpha',
          is_active: true,
          total_surveys: 184,
          target_quota: 250,
          created_at: '2026-10-01T00:00:00Z'
        },
        {
          campaign_id: 'camp-beta-2',
          name: 'camp-beta-2 (Ward 14 Urban Saturation)',
          tenant_id: 'tenant-alpha',
          is_active: false,
          total_surveys: 0,
          target_quota: 500,
          created_at: '2026-10-20T00:00:00Z'
        }
      ]
    })).pipe(delay(70));
  }

  if (method === 'POST' && url.endsWith('/api/v1/campaigns')) {
    const b = req.body as any;
    return of(new HttpResponse({
      status: 201,
      body: {
        campaign_id: 'camp-gen-' + Math.random().toString(36).substring(2, 7),
        name: b?.name || 'New Campaign',
        tenant_id: 'tenant-alpha',
        is_active: true,
        total_surveys: 0,
        target_quota: b?.target_quota || 250,
        created_at: new Date().toISOString()
      }
    })).pipe(delay(100));
  }

  // 8. Surveyor Team Management
  if (method === 'GET' && url.includes('/api/v1/surveyors')) {
    return of(new HttpResponse({
      status: 200,
      body: [
        {
          surveyor_id: 'usr-012',
          full_name: 'Ramesh Patil',
          email: 'ramesh@field.com',
          status: 'active',
          assigned_booths: ['Booth 101', 'Booth 102'],
          total_surveys: 48,
          anomaly_flags: 0,
          last_active: new Date(Date.now() - 900000).toISOString(),
          device_info: 'Samsung SM-M146B (Android 14)'
        },
        {
          surveyor_id: 'usr-015',
          full_name: 'Pooja Shinde',
          email: 'pooja@field.com',
          status: 'active',
          assigned_booths: ['Booth 103'],
          total_surveys: 35,
          anomaly_flags: 1,
          last_active: new Date(Date.now() - 1800000).toISOString(),
          device_info: 'Redmi Note 12 (Android 13)'
        },
        {
          surveyor_id: 'usr-019',
          full_name: 'Amit Verma',
          email: 'amit@field.com',
          status: 'flagged',
          assigned_booths: ['Booth 104'],
          total_surveys: 22,
          anomaly_flags: 3,
          last_active: new Date(Date.now() - 7200000).toISOString(),
          device_info: 'Motorola G54 (Android 14)'
        }
      ]
    })).pipe(delay(80));
  }

  // 9. System Health & AI Pipeline Observability
  if (method === 'GET' && url.includes('/health/pipeline')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        queue_depth: 2,
        stages: {
          audio_upload: { active: 1, failed_last_hour: 0 },
          transcription: { active: 1, avg_duration_sec: 4.1 },
          classification: { active: 0, avg_duration_sec: 1.2 },
          fraud_eval: { active: 0, avg_duration_sec: 0.3 }
        },
        cost_tracking_usd: {
          transcription_whisper: 4.20,
          classification_llm: 1.85,
          total_month: 34.50
        },
        provider_errors_24h: [
          { provider: 'OpenAI Whisper API', count: 0, error_type: 'None' },
          { provider: 'LLM Classification Inference', count: 0, error_type: 'None' }
        ]
      }
    })).pipe(delay(70));
  }

  // 10. User Settings & Sessions
  if (method === 'GET' && url.includes('/auth/sessions')) {
    return of(new HttpResponse({
      status: 200,
      body: [
        {
          session_id: 'sess-curr',
          device_info: 'Chrome 156 (Windows 11)',
          ip_address: '192.168.1.45',
          created_at: new Date(Date.now() - 3600000).toISOString(),
          is_current: true
        },
        {
          session_id: 'sess-tab-2',
          device_info: 'Firefox 130 (macOS Sonoma)',
          ip_address: '192.168.1.52',
          created_at: new Date(Date.now() - 86400000).toISOString(),
          is_current: false
        }
      ]
    })).pipe(delay(60));
  }

  if (method === 'POST' && url.includes('/auth/sessions/') && url.endsWith('/terminate')) {
    return of(new HttpResponse({
      status: 200,
      body: { status: 'terminated' }
    })).pipe(delay(80));
  }

  return next(req);
};
