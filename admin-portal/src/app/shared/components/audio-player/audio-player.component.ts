import { Component, Input, ViewChild, ElementRef, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-audio-player',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="player-card" role="region" aria-label="Audio Evidence Player">
      <!-- Hidden Audio Element -->
      <audio
        #audioRef
        [src]="audioSrc"
        (timeupdate)="onTimeUpdate()"
        (loadedmetadata)="onLoadedMetadata()"
        (ended)="onEnded()"
        preload="metadata"
      ></audio>

      <!-- Waveform Visualizer Bar -->
      <div class="waveform-box" (click)="seekFromWaveform($event)">
        <div class="waveform-bars">
          <span
            *ngFor="let h of waveformData; let i = index"
            class="bar"
            [style.height.%]="h"
            [class.played]="isBarPlayed(i)"
          ></span>
        </div>
        <div class="playhead" [style.left.%]="progressPercent()"></div>
      </div>

      <!-- Controls Row -->
      <div class="controls-row">
        <button
          class="btn-play"
          (click)="togglePlay()"
          [attr.aria-label]="isPlaying() ? 'Pause audio' : 'Play audio clip'"
        >
          <app-icon [name]="isPlaying() ? 'pause' : 'play'" [size]="14"></app-icon>
        </button>

        <div class="time-display">
          <span class="curr-time">{{ formatTime(currentTime()) }}</span>
          <span class="sep">/</span>
          <span class="total-time">{{ formatTime(duration()) }}</span>
          <span *ngIf="startMs !== undefined && endMs !== undefined" class="clip-range-pill">
            Segment: {{(startMs / 1000).toFixed(1)}}s – {{(endMs / 1000).toFixed(1)}}s
          </span>
        </div>

        <div class="speed-selector">
          <button
            *ngFor="let speed of [0.75, 1.0, 1.25, 1.5]"
            class="btn-speed"
            [class.active]="playbackRate() === speed"
            (click)="setSpeed(speed)"
          >
            {{ speed }}x
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .player-card {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-control);
      padding: 10px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .waveform-box {
      height: 36px;
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: 4px;
      position: relative;
      cursor: pointer;
      overflow: hidden;
      display: flex;
      align-items: center;
    }
    .waveform-bars {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      height: 100%;
      padding: 0 4px;
      gap: 2px;
    }
    .bar {
      flex: 1;
      background: var(--surface-border);
      min-width: 2px;
      border-radius: 1px;
      transition: background 0.1s;
    }
    .bar.played {
      background: var(--brand-primary);
    }
    .playhead {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 2px;
      background: var(--brand-secondary);
      pointer-events: none;
    }
    .controls-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .btn-play {
      background: var(--brand-primary);
      color: white;
      border: none;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 13px;
      transition: background 0.15s;
    }
    .btn-play:hover { background: var(--brand-primary-hover); }
    .time-display {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      font-family: monospace;
      color: var(--text-secondary);
    }
    .clip-range-pill {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 11px;
      color: var(--brand-primary);
      margin-left: 8px;
    }
    .speed-selector { display: flex; gap: 4px; }
    .btn-speed {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      color: var(--text-muted);
      font-size: 11px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: 4px;
      cursor: pointer;
    }
    .btn-speed.active {
      background: var(--brand-secondary);
      color: white;
      border-color: var(--brand-secondary);
    }
  `]
})
export class AudioPlayerComponent implements OnInit, OnDestroy {
  @ViewChild('audioRef') audioRef!: ElementRef<HTMLAudioElement>;

  @Input() audioSrc: string = '';
  @Input() startMs?: number;
  @Input() endMs?: number;
  @Input() durationSeconds?: number;
  @Input() set startHighlightMs(val: number | undefined) {
    this.startMs = val;
    if (val !== undefined && this.audioRef?.nativeElement) {
      this.audioRef.nativeElement.currentTime = val / 1000;
      this.currentTime.set(val / 1000);
    }
  }
  @Input() set endHighlightMs(val: number | undefined) {
    this.endMs = val;
  }

  isPlaying = signal(false);
  currentTime = signal(0);
  duration = signal(0);
  playbackRate = signal(1.0);
  progressPercent = signal(0);

  // Deterministic 40-point waveform envelope
  waveformData: number[] = [
    25, 40, 65, 80, 50, 30, 45, 90, 75, 60, 40, 85, 95, 70, 35, 20, 55, 75, 80, 65,
    45, 30, 60, 85, 90, 50, 40, 70, 85, 60, 45, 30, 55, 75, 65, 40, 30, 50, 60, 35
  ];

  ngOnInit(): void {
    if (this.startMs !== undefined) {
      this.currentTime.set(this.startMs / 1000);
    }
    if (this.durationSeconds !== undefined && this.durationSeconds > 0) {
      this.duration.set(this.durationSeconds);
    } else if (this.endMs !== undefined && this.startMs !== undefined) {
      this.duration.set((this.endMs - this.startMs) / 1000);
    }
  }

  ngOnDestroy(): void {
    this.stopAudio();
  }

  togglePlay(): void {
    const el = this.audioRef?.nativeElement;
    if (!el) return;

    if (this.isPlaying()) {
      el.pause();
      this.isPlaying.set(false);
    } else {
      if (this.startMs !== undefined && el.currentTime < this.startMs / 1000) {
        el.currentTime = this.startMs / 1000;
      }
      el.play().then(() => this.isPlaying.set(true)).catch(() => {
        // Fallback simulation when no live audio file URL is mounted on dev host
        this.simulatePlayback();
      });
    }
  }

  setSpeed(speed: number): void {
    this.playbackRate.set(speed);
    if (this.audioRef?.nativeElement) {
      this.audioRef.nativeElement.playbackRate = speed;
    }
  }

  onTimeUpdate(): void {
    const el = this.audioRef?.nativeElement;
    if (!el) return;

    this.currentTime.set(el.currentTime);
    const dur = this.duration() || el.duration || 1;
    this.progressPercent.set((el.currentTime / dur) * 100);

    // Loop bounding when segment endMs is specified
    if (this.endMs !== undefined && el.currentTime >= this.endMs / 1000) {
      el.pause();
      this.isPlaying.set(false);
      el.currentTime = (this.startMs || 0) / 1000;
    }
  }

  onLoadedMetadata(): void {
    const el = this.audioRef?.nativeElement;
    if (!el) return;
    this.duration.set(el.duration);
  }

  onEnded(): void {
    this.isPlaying.set(false);
    this.progressPercent.set(100);
  }

  seekFromWaveform(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));

    const totalDur = this.duration() || 10;
    const seekTime = ratio * totalDur;

    if (this.audioRef?.nativeElement) {
      this.audioRef.nativeElement.currentTime = seekTime;
    }
    this.currentTime.set(seekTime);
    this.progressPercent.set(ratio * 100);
  }

  isBarPlayed(index: number): boolean {
    const barPercent = (index / this.waveformData.length) * 100;
    return barPercent <= this.progressPercent();
  }

  formatTime(sec: number): string {
    const mins = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${mins}:${s < 10 ? '0' : ''}${s}`;
  }

  private stopAudio(): void {
    if (this.audioRef?.nativeElement) {
      this.audioRef.nativeElement.pause();
    }
    this.isPlaying.set(false);
  }

  private simulatePlayback(): void {
    // Graceful timer simulation if real audio URL fails to stream on dev server
    this.isPlaying.set(true);
    const step = 0.1;
    const interval = setInterval(() => {
      if (!this.isPlaying()) {
        clearInterval(interval);
        return;
      }
      this.currentTime.update(t => t + step);
      const cur = this.currentTime();
      const endSec = this.endMs ? this.endMs / 1000 : 15;
      if (cur >= endSec) {
        this.isPlaying.set(false);
        this.currentTime.set((this.startMs || 0) / 1000);
        clearInterval(interval);
      }
      this.progressPercent.set(((cur - (this.startMs || 0)/1000) / (endSec - (this.startMs || 0)/1000)) * 100);
    }, 100);
  }
}

