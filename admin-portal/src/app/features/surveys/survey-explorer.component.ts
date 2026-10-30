import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClientService } from '../../core/api/api-client.service';
import { SurveyListItem, SurveyDetail, TranscriptTurn } from '../../core/api/api.models';
import { StatusChipComponent } from '../../shared/components/status-chip/status-chip.component';
import { RiskChipComponent } from '../../shared/components/risk-chip/risk-chip.component';
import { AudioPlayerComponent } from '../../shared/components/audio-player/audio-player.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-survey-explorer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    StatusChipComponent,
    RiskChipComponent,
    AudioPlayerComponent,
    PaginationComponent,
    IconComponent,
    KpiCardComponent
  ],
  template: `
    <div class="survey-explorer-page">
      <!-- Clean Page Header (No Subtitles) -->
      <header class="page-header">
        <div>
          <h1 class="page-title">Surveys Explorer</h1>
        </div>
        <div class="action-group">
          <span class="last-updated" *ngIf="lastUpdated()">
            Updated: {{ lastUpdated() }}
          </span>
          <button class="btn-refresh" (click)="loadSurveys()" [disabled]="isLoading()">
            <span *ngIf="isLoading()" class="spinner-sm" aria-hidden="true"></span>
            <app-icon *ngIf="!isLoading()" name="refresh" [size]="14"></app-icon>
            <span>{{ isLoading() ? 'Refreshing...' : 'Refresh Records' }}</span>
          </button>
        </div>
      </header>

      <!-- Clean KPI Cards Ribbon (Labels Only, NA Values, No Subtitles) -->
      <div class="kpi-grid">
        <app-kpi-card
          label="Total Surveys"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Verified Interviews"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Pending Review"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Flagged For Quality"
          value="NA"
        ></app-kpi-card>
      </div>

      <!-- Filter Controls Bar -->
      <section class="filter-card" aria-label="Survey Filters">
        <div class="filter-grid">
          <div class="filter-field">
            <label for="filterBooth">Polling Booth</label>
            <select id="filterBooth" [(ngModel)]="filterBooth" (change)="applyFilters()">
              <option value="">All Booths</option>
            </select>
          </div>

          <div class="filter-field">
            <label for="filterRisk">Risk Level</label>
            <select id="filterRisk" [(ngModel)]="filterRisk" (change)="applyFilters()">
              <option value="">All Risk Levels</option>
              <option value="low">Low Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="high">High Risk</option>
            </select>
          </div>

          <div class="filter-field">
            <label for="filterStatus">Verification Status</label>
            <select id="filterStatus" [(ngModel)]="filterStatus" (change)="applyFilters()">
              <option value="">All Verification Statuses</option>
              <option value="verified">Verified</option>
              <option value="needs_review">Needs Review</option>
              <option value="disputed">Disputed</option>
            </select>
          </div>

          <div class="filter-field">
            <label for="filterLang">Interview Language</label>
            <select id="filterLang" [(ngModel)]="filterLang" (change)="applyFilters()">
              <option value="">All Languages</option>
              <option value="mr">Marathi</option>
              <option value="hi">Hindi</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
      </section>

      <!-- Main Layout: Table View + Side Detail Drawer -->
      <div class="explorer-layout" [class.drawer-open]="selectedSurvey() !== null">
        <!-- Surveys Data Table -->
        <main class="table-container" role="region" aria-label="Survey Submissions">
          <div *ngIf="isLoading()" class="loading-state">
            <div class="spinner" aria-hidden="true"></div>
            <span>Loading survey records...</span>
          </div>

          <table *ngIf="!isLoading()" class="data-table" aria-label="Surveys List">
            <thead>
              <tr>
                <th scope="col">Interview ID</th>
                <th scope="col">Field Agent</th>
                <th scope="col">Polling Booth</th>
                <th scope="col">Topics Discussed</th>
                <th scope="col">Voter Sentiment</th>
                <th scope="col">Length</th>
                <th scope="col">Consent Given</th>
                <th scope="col">Risk Level</th>
                <th scope="col">Verification Status</th>
                <th scope="col" class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr
                *ngFor="let s of surveys()"
                [class.selected-row]="selectedSurvey()?.survey_id === s.survey_id"
                (click)="openDetail(s.survey_id)"
                tabindex="0"
                (keydown.enter)="openDetail(s.survey_id)"
                (keydown.space)="openDetail(s.survey_id); $event.preventDefault()"
              >
                <td class="font-mono text-bold">{{ s.survey_id }}</td>
                <td>{{ s.surveyor_name }}</td>
                <td>{{ s.booth_id }}</td>
                <td>
                  <div class="topic-tags">
                    <span *ngFor="let t of s.topics" class="tag-topic">{{ t }}</span>
                    <span *ngIf="!s.topics || s.topics.length === 0" class="text-muted-tag">None</span>
                  </div>
                </td>
                <td>
                  <span class="sentiment-indicator" [attr.data-sentiment]="s.sentiment">
                    {{ s.sentiment | titlecase }}
                  </span>
                </td>
                <td>{{ formatDuration(s.duration_seconds) }}</td>
                <td>
                  <span *ngIf="s.has_consent" class="badge-consent valid" title="Verified voter consent">
                    <app-icon name="check" [size]="12"></app-icon>
                    <span>Verified</span>
                  </span>
                  <span *ngIf="!s.has_consent" class="badge-consent missing" title="Missing consent record">
                    <app-icon name="close" [size]="12"></app-icon>
                    <span>Missing</span>
                  </span>
                </td>
                <td>
                  <app-risk-chip [risk]="s.fraud_risk"></app-risk-chip>
                </td>
                <td>
                  <app-status-chip [status]="s.review_status"></app-status-chip>
                </td>
                <td class="text-right">
                  <button
                    class="btn-inspect"
                    (click)="openDetail(s.survey_id); $event.stopPropagation()"
                    [attr.aria-label]="'View details for ' + s.survey_id"
                  >
                    <app-icon name="search" [size]="12"></app-icon>
                    <span>View Details</span>
                  </button>
                </td>
              </tr>
              <tr *ngIf="!isLoading() && surveys().length === 0">
                <td colspan="10" class="text-center empty-cell">
                  <div class="empty-state-box">
                    <app-icon name="search" [size]="24"></app-icon>
                    <span>No surveys found. Completed field interviews will appear here automatically.</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Pagination Bar -->
          <app-pagination
            [currentPage]="currentPage()"
            [pageSize]="pageSize"
            [totalItems]="totalRecords()"
            (pageChange)="changePage($event)"
          ></app-pagination>
        </main>

        <!-- Slide-out Detail & Evidence Drawer -->
        <aside
          *ngIf="selectedSurvey() as detail"
          class="evidence-drawer"
          role="complementary"
          [attr.aria-label]="'Details for ' + detail.survey_id"
        >
          <header class="drawer-header">
            <div class="drawer-title-group">
              <span class="drawer-pretitle">Interview Details</span>
              <h2 class="drawer-title">{{ detail.survey_id }}</h2>
              <span class="drawer-timestamp">Captured: {{ detail.created_at | date:'medium':'IST' }}</span>
            </div>
            <button class="btn-close-drawer" (click)="closeDetail()" aria-label="Close details drawer">
              <app-icon name="close" [size]="16"></app-icon>
            </button>
          </header>

          <div class="drawer-content">
            <!-- Audio Record Player -->
            <section class="drawer-section">
              <h3 class="section-title">Recorded Audio</h3>
              <app-audio-player
                [audioSrc]="detail.audio.stream_url"
                [durationSeconds]="detail.audio.duration_seconds"
                [startHighlightMs]="activeTurn()?.start_ms"
                [endHighlightMs]="activeTurn()?.end_ms"
              ></app-audio-player>

              <div class="hash-box">
                <span class="hash-label">Security Checksum:</span>
                <code class="hash-code">{{ detail.audio.sha256_hash }}</code>
                <button class="btn-copy-hash" (click)="copyHash(detail.audio.sha256_hash)" aria-label="Copy checksum">
                  <app-icon name="copy" [size]="12"></app-icon>
                  <span>Copy Checksum</span>
                </button>
              </div>
            </section>

            <!-- Conversation Transcript -->
            <section class="drawer-section">
              <div class="section-header-row">
                <h3 class="section-title">Conversation Transcript</h3>
                <span class="badge-lang">Language: {{ detail.language | uppercase }}</span>
              </div>

              <div class="turns-container">
                <div
                  *ngFor="let turn of detail.transcript_turns"
                  class="transcript-bubble"
                  [class.surveyor]="turn.speaker === 'surveyor'"
                  [class.respondent]="turn.speaker === 'respondent'"
                  [class.active-turn]="activeTurn()?.turn_id === turn.turn_id"
                  (click)="jumpToTurn(turn)"
                  tabindex="0"
                  (keydown.enter)="jumpToTurn(turn)"
                >
                  <div class="turn-meta">
                    <span class="speaker-tag">
                      {{ turn.speaker === 'surveyor' ? 'Field Agent' : 'Voter' }}
                    </span>
                    <span class="time-range">{{ (turn.start_ms / 1000).toFixed(1) }}s – {{ (turn.end_ms / 1000).toFixed(1) }}s</span>
                  </div>
                  <p class="original-text" [attr.lang]="detail.language">{{ turn.original_text }}</p>
                  <p *ngIf="turn.translation" class="translated-text">
                    <span class="trans-label">English:</span> {{ turn.translation }}
                  </p>
                </div>
                <div *ngIf="!detail.transcript_turns || detail.transcript_turns.length === 0" class="empty-turns">
                  No transcript turns available for this interview.
                </div>
              </div>
            </section>

            <!-- Location & Device Verification -->
            <section class="drawer-section">
              <h3 class="section-title">Location &amp; Device Verification</h3>
              <div class="telemetry-grid">
                <div class="tele-item">
                  <span class="tele-label">Coordinates</span>
                  <span class="tele-val">{{ detail.telemetry.latitude }}, {{ detail.telemetry.longitude }}</span>
                </div>
                <div class="tele-item">
                  <span class="tele-label">GPS Accuracy</span>
                  <span class="tele-val">±{{ detail.telemetry.accuracy_radius_meters }}m</span>
                </div>
                <div class="tele-item">
                  <span class="tele-label">Device & App</span>
                  <span class="tele-val">{{ detail.telemetry.device_model }} (v{{ detail.telemetry.app_version }})</span>
                </div>
                <div class="tele-item">
                  <span class="tele-label">Location Authenticity</span>
                  <span
                    class="tele-val"
                    [class.text-danger]="detail.telemetry.is_mock_location"
                    [class.text-success]="!detail.telemetry.is_mock_location"
                  >
                    <app-icon [name]="detail.telemetry.is_mock_location ? 'alert-triangle' : 'check'" [size]="14"></app-icon>
                    <span>{{ detail.telemetry.is_mock_location ? 'Mock Location Detected' : 'Verified Hardware GPS' }}</span>
                  </span>
                </div>
              </div>

              <!-- Map Representation View -->
              <div class="gps-map-preview" aria-label="Geographic capture point">
                <div class="map-grid-overlay">
                  <div class="pin-marker" [style.top.%]="48" [style.left.%]="52">
                    <div class="pulse-ring"></div>
                    <span class="pin-icon"><app-icon name="pin" [size]="18"></app-icon></span>
                  </div>
                  <span class="map-coords-badge">
                    Lat: {{ detail.telemetry.latitude }} | Lng: {{ detail.telemetry.longitude }} (Accuracy: {{ detail.telemetry.accuracy_radius_meters }}m)
                  </span>
                </div>
              </div>
            </section>

            <!-- Voter Consent Record -->
            <section class="drawer-section">
              <h3 class="section-title">Voter Consent Record</h3>
              <div class="consent-summary-box">
                <div class="consent-row">
                  <span class="c-key">Consent Token:</span>
                  <code class="c-val">{{ detail.consent.consent_id }}</code>
                </div>
                <div class="consent-row">
                  <span class="c-key">Notice Version:</span>
                  <span class="c-val">{{ detail.consent.notice_version }}</span>
                </div>
                <div class="consent-row">
                  <span class="c-key">Re-Contact Permitted:</span>
                  <span class="c-val" [class.text-success]="detail.consent.has_recontact_consent">
                    <app-icon [name]="detail.consent.has_recontact_consent ? 'check' : 'close'" [size]="12"></app-icon>
                    <span>{{ detail.consent.has_recontact_consent ? 'Yes (Opted In)' : 'No (Interview Only)' }}</span>
                  </span>
                </div>
                <div class="consent-row">
                  <span class="c-key">Status:</span>
                  <span class="badge-status-active">{{ detail.consent.status | uppercase }}</span>
                </div>
              </div>
            </section>

            <!-- Quality & Integrity Checks -->
            <section class="drawer-section">
              <h3 class="section-title">Quality &amp; Integrity Checks</h3>
              <div *ngIf="detail.fraud_reasons.length === 0" class="clean-box">
                <app-icon name="check" [size]="14"></app-icon>
                <span>No issues detected. Interview passed all quality and integrity checks.</span>
              </div>
              <ul *ngIf="detail.fraud_reasons.length > 0" class="fraud-reasons-list">
                <li *ngFor="let r of detail.fraud_reasons">
                  <app-icon name="alert-triangle" [size]="14" class="warn-icon"></app-icon>
                  <span>{{ r }}</span>
                </li>
              </ul>
            </section>

            <!-- Supervisor Review Log -->
            <section class="drawer-section">
              <h3 class="section-title">Supervisor Review Log</h3>
              <div class="review-history-trail">
                <div *ngFor="let rh of detail.review_history" class="history-entry">
                  <div class="history-top">
                    <span class="reviewer">{{ rh.reviewer_name }}</span>
                    <span class="action-tag">{{ rh.action }}</span>
                    <span class="h-date">{{ rh.timestamp | date:'short':'IST' }}</span>
                  </div>
                  <p class="history-reason">Reason: "{{ rh.reason }}"</p>
                </div>
                <div *ngIf="!detail.review_history || detail.review_history.length === 0" class="empty-turns">
                  No supervisor reviews recorded yet.
                </div>
              </div>
            </section>
          </div>
        </aside>
      </div>
    </div>
  `,
  styles: [`
    .survey-explorer-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      padding: var(--space-6);
      box-sizing: border-box;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-3);
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: var(--space-4);
    }

    .page-title {
      font-size: var(--font-2xl);
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
      letter-spacing: -0.02em;
    }

    .action-group {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .last-updated {
      font-size: var(--font-xs);
      color: var(--text-muted);
      font-family: monospace;
    }

    .btn-refresh {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-2) var(--space-4);
      background: var(--brand-primary);
      color: var(--text-inverse);
      border: none;
      border-radius: var(--radius-pill);
      font-size: var(--font-sm);
      font-weight: 600;
      cursor: pointer;
      transition: all var(--motion-fast);
      box-shadow: 0 2px 4px rgba(13, 148, 136, 0.2);
    }

    .btn-refresh:hover:not(:disabled) {
      background: var(--brand-primary-hover);
      transform: translateY(-1px);
      box-shadow: 0 4px 6px rgba(13, 148, 136, 0.3);
    }

    .btn-refresh:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .spinner-sm {
      width: 14px;
      height: 14px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: var(--space-4);
    }
    @media (max-width: 1200px) {
      .kpi-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    @media (max-width: 640px) {
      .kpi-grid {
        grid-template-columns: 1fr;
      }
    }

    .filter-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
    }

    .filter-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: var(--space-4);
    }

    .filter-field label {
      display: block;
      font-size: var(--font-xs);
      font-weight: 700;
      color: var(--text-secondary);
      margin-bottom: var(--space-2);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .filter-field select {
      width: 100%;
      background: var(--surface-subtle);
      color: var(--text-primary);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-control);
      padding: 8px 12px;
      font-size: var(--font-sm);
      outline: none;
      transition: border-color var(--motion-fast);
    }

    .filter-field select:focus {
      border-color: var(--brand-primary);
    }

    .explorer-layout {
      display: grid;
      grid-template-columns: 1fr;
      gap: var(--space-4);
      transition: grid-template-columns var(--motion-base);
    }

    .explorer-layout.drawer-open {
      grid-template-columns: 1fr 480px;
    }

    .table-container {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      overflow: hidden;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--font-sm);
      text-align: left;
    }

    .data-table th {
      background: var(--surface-subtle);
      color: var(--text-secondary);
      font-weight: 700;
      padding: var(--space-3) var(--space-4);
      border-bottom: 2px solid var(--surface-border);
    }

    .data-table td {
      padding: var(--space-3) var(--space-4);
      border-bottom: 1px solid var(--surface-border);
      color: var(--text-primary);
    }

    .data-table tbody tr {
      cursor: pointer;
      transition: background var(--motion-fast), transform 0.12s ease;
    }

    .data-table tbody tr:hover {
      background: rgba(94, 234, 212, 0.08);
    }

    .data-table tbody tr:active {
      transform: scale(0.998);
    }

    .data-table tbody tr.selected-row {
      background: rgba(94, 234, 212, 0.15);
      border-left: 4px solid var(--brand-primary);
    }

    .font-mono { font-family: monospace; }
    .text-bold { font-weight: 600; }
    .text-right { text-align: right; }

    .topic-tags {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-1);
    }

    .tag-topic {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      font-size: var(--font-xs);
      padding: 2px 8px;
      border-radius: var(--radius-xs);
      color: var(--text-secondary);
    }

    .text-muted-tag {
      color: var(--text-muted);
      font-size: var(--font-xs);
    }

    .sentiment-indicator {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-weight: 600;
      font-size: var(--font-xs);
    }

    .sentiment-indicator[data-sentiment="positive"] { color: var(--success); }
    .sentiment-indicator[data-sentiment="negative"] { color: var(--danger); }
    .sentiment-indicator[data-sentiment="neutral"] { color: var(--text-muted); }

    .badge-consent {
      font-size: var(--font-xs);
      padding: 3px 8px;
      border-radius: var(--radius-control);
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .badge-consent.valid { background: var(--success-bg); color: var(--success); border: 1px solid var(--success); }
    .badge-consent.missing { background: var(--danger-bg); color: var(--danger); border: 1px solid var(--danger); }

    .btn-inspect {
      background: var(--surface-subtle);
      color: var(--brand-primary);
      border: 1px solid var(--brand-primary);
      padding: 6px 12px;
      border-radius: var(--radius-control);
      font-size: var(--font-xs);
      cursor: pointer;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all var(--motion-fast);
    }

    .btn-inspect:hover {
      background: var(--brand-primary);
      color: var(--text-inverse);
      transform: translateY(-1px);
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.25);
    }

    .btn-inspect:active {
      transform: translateY(1px) scale(0.97);
    }

    .empty-cell {
      padding: var(--space-8);
      text-align: center;
      color: var(--text-muted);
    }

    .empty-state-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    /* Evidence Drawer */
    .evidence-drawer {
      background: var(--surface-raised);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      display: flex;
      flex-direction: column;
      max-height: 85vh;
      overflow-y: auto;
      box-shadow: -4px 0 16px rgba(0,0,0,0.06);
    }

    .drawer-header {
      padding: var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      position: sticky;
      top: 0;
      background: var(--surface-raised);
      z-index: 2;
    }

    .drawer-pretitle {
      font-size: var(--font-xs);
      color: var(--brand-primary);
      font-weight: 700;
      letter-spacing: 0.05em;
    }

    .drawer-title {
      margin: 2px 0;
      font-size: var(--font-xl);
      color: var(--text-primary);
      font-family: monospace;
    }

    .drawer-timestamp {
      font-size: var(--font-xs);
      color: var(--text-muted);
    }

    .btn-close-drawer {
      background: transparent;
      border: none;
      font-size: var(--font-md);
      color: var(--text-secondary);
      cursor: pointer;
      padding: var(--space-1);
    }

    .drawer-content {
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .drawer-section {
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: var(--space-3);
      background: var(--surface);
    }

    .section-title {
      font-size: var(--font-sm);
      font-weight: 700;
      color: var(--text-primary);
      margin: 0 0 var(--space-2) 0;
    }

    .section-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .badge-lang {
      font-size: var(--font-xs);
      background: var(--surface-raised);
      border: 1px solid var(--border-subtle);
      padding: 2px 6px;
      border-radius: var(--radius-sm);
      font-weight: 600;
    }

    .hash-box {
      margin-top: var(--space-2);
      display: flex;
      align-items: center;
      gap: var(--space-2);
      background: var(--surface-raised);
      padding: var(--space-2);
      border-radius: var(--radius-sm);
      font-size: var(--font-xs);
    }

    .hash-code {
      font-family: monospace;
      color: var(--text-secondary);
      word-break: break-all;
      flex: 1;
    }

    .btn-copy-hash {
      background: var(--surface);
      border: 1px solid var(--border-subtle);
      color: var(--text-primary);
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      white-space: nowrap;
    }

    .turns-container {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      max-height: 280px;
      overflow-y: auto;
    }

    .empty-turns {
      padding: 12px;
      text-align: center;
      color: var(--text-muted);
      font-size: var(--font-sm);
    }

    .transcript-bubble {
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      cursor: pointer;
      transition: all 200ms cubic-bezier(0.34, 1.25, 0.64, 1);
      background: var(--surface-raised);
    }

    .transcript-bubble:hover {
      border-color: var(--brand-primary);
      transform: translateX(3px);
    }

    .transcript-bubble.active-turn {
      border-color: var(--brand-primary);
      background: rgba(94, 234, 212, 0.12);
      transform: translateX(4px);
      box-shadow: inset 3px 0 0 0 var(--brand-primary);
    }

    .transcript-bubble.surveyor {
      border-left: 3px solid var(--brand-secondary);
    }

    .transcript-bubble.respondent {
      border-left: 3px solid var(--brand-primary);
    }

    .turn-meta {
      display: flex;
      justify-content: space-between;
      font-size: var(--font-xs);
      color: var(--text-secondary);
      margin-bottom: 2px;
    }

    .original-text {
      font-size: var(--font-sm);
      color: var(--text-primary);
      margin: 0;
      font-style: italic;
    }

    .translated-text {
      font-size: var(--font-xs);
      color: var(--text-secondary);
      margin: 2px 0 0 0;
    }

    .telemetry-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-2);
      font-size: var(--font-xs);
      margin-bottom: var(--space-3);
    }

    .tele-item {
      display: flex;
      flex-direction: column;
    }
    .tele-label { color: var(--text-muted); }
    .tele-val { color: var(--text-primary); font-weight: 600; }
    .text-danger { color: var(--danger); }
    .text-success { color: var(--success); }

    .gps-map-preview {
      height: 120px;
      background: #1e293b;
      border-radius: var(--radius-md);
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .map-grid-overlay {
      width: 100%;
      height: 100%;
      background-image: linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px);
      background-size: 20px 20px;
      position: relative;
    }

    .pin-marker {
      position: absolute;
      transform: translate(-50%, -50%);
    }

    .pulse-ring {
      position: absolute;
      width: 32px;
      height: 32px;
      border: 2px solid #5eead4;
      border-radius: 50%;
      animation: pulse 2s infinite ease-out;
      top: -6px;
      left: -6px;
    }

    @keyframes pulse {
      0% { transform: scale(0.6); opacity: 0.9; }
      100% { transform: scale(1.8); opacity: 0; }
    }

    .map-coords-badge {
      position: absolute;
      bottom: 6px;
      right: 6px;
      background: rgba(0,0,0,0.7);
      color: #94a3b8;
      font-size: 10px;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: monospace;
    }

    .consent-summary-box {
      font-size: var(--font-xs);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .consent-row { display: flex; justify-content: space-between; }
    .c-key { color: var(--text-muted); }
    .c-val { font-weight: 600; color: var(--text-primary); }
    .badge-status-active {
      background: var(--success-bg);
      color: var(--success);
      padding: 1px 6px;
      border-radius: 4px;
      font-weight: 700;
    }

    .clean-box {
      font-size: var(--font-xs);
      color: var(--success);
      background: var(--success-bg);
      padding: var(--space-2);
      border-radius: var(--radius-sm);
    }

    .fraud-reasons-list {
      margin: 0;
      padding-left: var(--space-4);
      font-size: var(--font-xs);
      color: var(--danger);
    }

    .review-history-trail {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      font-size: var(--font-xs);
    }

    .history-entry {
      background: var(--surface-raised);
      padding: var(--space-2);
      border-radius: var(--radius-sm);
      border-left: 2px solid var(--brand-primary);
    }

    .history-top {
      display: flex;
      justify-content: space-between;
      color: var(--text-secondary);
      margin-bottom: 2px;
    }
    .history-top .reviewer { font-weight: 600; color: var(--text-primary); }
    .history-reason { margin: 0; color: var(--text-secondary); font-style: italic; }

    .loading-state {
      padding: var(--space-8);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
      color: var(--text-muted);
    }

    .spinner {
      width: 32px;
      height: 32px;
      border: 3px solid var(--border-subtle);
      border-top-color: var(--brand-primary);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class SurveyExplorerComponent implements OnInit {
  private api = inject(ApiClientService);
  private toast = inject(ToastService);

  surveys = signal<SurveyListItem[]>([]);
  totalRecords = signal<number>(0);
  currentPage = signal<number>(1);
  pageSize = 25;
  isLoading = signal<boolean>(false);
  lastUpdated = signal<string>('');

  selectedSurvey = signal<SurveyDetail | null>(null);
  activeTurn = signal<TranscriptTurn | null>(null);

  filterBooth = '';
  filterRisk = '';
  filterStatus = '';
  filterLang = '';

  ngOnInit(): void {
    this.loadSurveys();
  }

  loadSurveys(): void {
    this.isLoading.set(true);
    const filter = {
      booth: this.filterBooth || undefined,
      risk: this.filterRisk || undefined,
      status: this.filterStatus || undefined,
      language: this.filterLang || undefined
    };

    this.api.getSurveys('camp-alpha-1', this.currentPage(), this.pageSize, filter).subscribe({
      next: res => {
        this.surveys.set(res?.items || []);
        this.totalRecords.set(res?.total || 0);
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      },
      error: err => {
        this.toast.error('Failed to load surveys: ' + (err?.message || 'Error'));
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      }
    });
  }

  applyFilters(): void {
    this.currentPage.set(1);
    this.loadSurveys();
  }

  changePage(newPage: number): void {
    this.currentPage.set(newPage);
    this.loadSurveys();
  }

  formatDuration(seconds: number): string {
    if (!seconds || seconds <= 0) return '0s';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s}s`;
  }

  openDetail(surveyId: string): void {
    this.api.getSurveyDetail(surveyId).subscribe({
      next: detail => {
        this.selectedSurvey.set(detail);
        this.activeTurn.set(detail.transcript_turns?.[0] || null);
      },
      error: err => {
        this.toast.error('Failed to fetch survey evidence: ' + (err?.message || 'Error'));
      }
    });
  }

  closeDetail(): void {
    this.selectedSurvey.set(null);
    this.activeTurn.set(null);
  }

  jumpToTurn(turn: TranscriptTurn): void {
    this.activeTurn.set(turn);
  }

  copyHash(hash: string): void {
    navigator.clipboard.writeText(hash).then(
      () => this.toast.success('Security checksum copied to clipboard!'),
      () => this.toast.error('Failed to copy to clipboard')
    );
  }
}
