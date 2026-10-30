import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Survey } from '../../database/entities/survey.entity';
import { EvidenceBundle } from '../../database/entities/evidence-bundle.entity';
import { AudioObject } from '../../database/entities/audio-object.entity';
import { FraudSignal } from '../../database/entities/fraud-signal.entity';
import { FraudScore } from '../../database/entities/fraud-score.entity';

export function haversineDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000.0; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180.0;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const deltaPhi = toRad(lat2 - lat1);
  const deltaLambda = toRad(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2.0) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * (Math.sin(deltaLambda / 2.0) ** 2);
  const c = 2.0 * Math.atan2(Math.sqrt(a), Math.sqrt(1.0 - a));
  return R * c;
}

export interface FraudSignalItem {
  type: string;
  value: number;
  weight: number;
  reason: string;
}

export interface FraudEvaluationResult {
  level: string;
  composite_score: number;
  signals: FraudSignalItem[];
  reasons: string[];
}

@Injectable()
export class FraudService {
  constructor(
    @InjectRepository(Survey)
    private readonly surveyRepository: Repository<Survey>,
    @InjectRepository(EvidenceBundle)
    private readonly evidenceRepository: Repository<EvidenceBundle>,
    @InjectRepository(AudioObject)
    private readonly audioRepository: Repository<AudioObject>,
    @InjectRepository(FraudSignal)
    private readonly signalRepository: Repository<FraudSignal>,
    @InjectRepository(FraudScore)
    private readonly scoreRepository: Repository<FraudScore>,
  ) {}

  async evaluateSurvey(tenantId: string, surveyId: string): Promise<FraudEvaluationResult> {
    const survey = await this.surveyRepository.findOne({
      where: { survey_id: surveyId, tenant_id: tenantId },
    });
    if (!survey) {
      throw new NotFoundException(`Survey ${surveyId} not found in tenant ${tenantId}`);
    }

    const bundle = await this.evidenceRepository.findOne({
      where: { survey_id: surveyId, tenant_id: tenantId },
    });

    const audio = await this.audioRepository.findOne({
      where: { survey_id: surveyId, tenant_id: tenantId },
    });

    const signals: FraudSignalItem[] = [];
    const reasons: string[] = [];

    // Signal 1: Mock GPS Location Detection
    let mockDetected = false;
    let maxAccuracy = 0.0;
    let currentLat: number | null = null;
    let currentLng: number | null = null;

    if (bundle && bundle.gps_samples && Array.isArray(bundle.gps_samples)) {
      for (const s of bundle.gps_samples) {
        if (s.is_mock) {
          mockDetected = true;
        }
        const acc = Number(s.accuracy_m || 0.0);
        if (acc > maxAccuracy) {
          maxAccuracy = acc;
        }
        if (currentLat === null && s.lat !== undefined && s.lng !== undefined) {
          currentLat = Number(s.lat);
          currentLng = Number(s.lng);
        }
      }
    }

    if (mockDetected) {
      signals.push({
        type: 'mock_location',
        value: 1.0,
        weight: 1.0,
        reason: 'MOCK_GPS_DETECTED',
      });
      reasons.push('MOCK_GPS_DETECTED');
    }

    // Signal 2: GPS Accuracy Radius
    if (maxAccuracy > 100.0) {
      const val = Math.min(1.0, maxAccuracy / 250.0);
      signals.push({
        type: 'gps_accuracy',
        value: val,
        weight: 0.6,
        reason: `POOR_GPS_ACCURACY (${Math.floor(maxAccuracy)}m radius)`,
      });
      reasons.push('POOR_GPS_ACCURACY');
    }

    // Signal 3: Duplicate Audio Hash Collisions
    if (audio) {
      const duplicate = await this.audioRepository
        .createQueryBuilder('a')
        .where('a.tenant_id = :tenantId', { tenantId })
        .andWhere('a.sha256_hash = :hash', { hash: audio.sha256_hash })
        .andWhere('a.survey_id != :surveyId', { surveyId })
        .getOne();

      if (duplicate) {
        signals.push({
          type: 'duplicate_audio',
          value: 1.0,
          weight: 1.0,
          reason: 'DUPLICATE_AUDIO_HASH',
        });
        reasons.push('DUPLICATE_AUDIO_HASH');
      }
    }

    // Signal 4: Suspiciously Short Duration
    const durationS = audio?.duration_seconds ? Number(audio.duration_seconds) : 0.0;
    if (durationS > 0 && durationS < 20.0) {
      signals.push({
        type: 'short_duration',
        value: 1.0,
        weight: 0.7,
        reason: `SUSPICIOUSLY_SHORT_INTERVIEW (${Math.floor(durationS)}s)`,
      });
      reasons.push('SHORT_DURATION');
    }

    // Signals 5 & 6: Implausible Travel Speed / Static Coordinates against surveyor's prior surveys
    if (survey.surveyor_id && currentLat !== null && currentLng !== null) {
      const priorSurvey = await this.surveyRepository
        .createQueryBuilder('s')
        .where('s.tenant_id = :tenantId', { tenantId })
        .andWhere('s.surveyor_id = :surveyorId', { surveyorId: survey.surveyor_id })
        .andWhere('s.survey_id != :surveyId', { surveyId })
        .andWhere('s.created_at < :createdAt', { createdAt: survey.created_at })
        .orderBy('s.created_at', 'DESC')
        .getOne();

      if (priorSurvey) {
        const priorBundle = await this.evidenceRepository.findOne({
          where: { survey_id: priorSurvey.survey_id, tenant_id: tenantId },
        });

        if (priorBundle && priorBundle.gps_samples && priorBundle.gps_samples.length > 0) {
          const pLat = Number(priorBundle.gps_samples[0].lat);
          const pLng = Number(priorBundle.gps_samples[0].lng);
          const distMeters = haversineDistanceMeters(currentLat, currentLng, pLat, pLng);
          const timeDeltaSeconds = Math.abs(
            (new Date(survey.created_at).getTime() - new Date(priorSurvey.created_at).getTime()) / 1000.0,
          );

          if (distMeters < 5.0 && timeDeltaSeconds < 600.0) {
            signals.push({
              type: 'static_coordinates',
              value: 0.85,
              weight: 0.8,
              reason: 'STATIC_COORDINATES_DUPLICATION',
            });
            reasons.push('STATIC_COORDINATES_DUPLICATION');
          }

          if (timeDeltaSeconds > 0) {
            const speedKmh = (distMeters / 1000.0) / (timeDeltaSeconds / 3600.0);
            if (speedKmh > 100.0) {
              signals.push({
                type: 'impossible_speed',
                value: 1.0,
                weight: 0.9,
                reason: `IMPLAUSIBLE_TRAVEL_SPEED (${Math.floor(speedKmh)} km/h)`,
              });
              reasons.push('IMPLAUSIBLE_TRAVEL_SPEED');
            }
          }
        }
      }
    }

    // Composite scoring calculation
    let level: string;
    let compositeScore: number;

    if (signals.length === 0) {
      level = 'low';
      compositeScore = 0.05;
    } else {
      const totalWeighted = signals.reduce((acc, s) => acc + s.value * s.weight, 0);
      const totalWeight = signals.reduce((acc, s) => acc + s.weight, 0);
      compositeScore = Math.min(1.0, Math.round((totalWeighted / totalWeight) * 100) / 100);

      if (reasons.includes('MOCK_GPS_DETECTED') || reasons.includes('DUPLICATE_AUDIO_HASH') || compositeScore >= 0.7) {
        level = 'high';
      } else if (compositeScore >= 0.35 || reasons.length >= 2) {
        level = 'medium';
      } else {
        level = 'low';
      }
    }

    // Clear prior signals and persist new
    await this.signalRepository.delete({ tenant_id: tenantId, survey_id: surveyId });
    for (const s of signals) {
      const sigEntity = this.signalRepository.create({
        signal_id: `sig_${surveyId.slice(0, 8)}_${s.type}`,
        tenant_id: tenantId,
        survey_id: surveyId,
        signal_type: s.type,
        value: s.value,
        weight: s.weight,
        reason: s.reason,
      });
      await this.signalRepository.save(sigEntity);
    }

    // Upsert FraudScore
    let score = await this.scoreRepository.findOne({
      where: { survey_id: surveyId, tenant_id: tenantId },
    });
    if (score) {
      score.level = level;
      score.reasons = reasons;
      score.computed_at = new Date();
    } else {
      score = this.scoreRepository.create({
        score_id: `score_${surveyId.slice(0, 8)}`,
        tenant_id: tenantId,
        survey_id: surveyId,
        level,
        reasons,
        calibration_version: 'v1.0',
        computed_at: new Date(),
      });
    }
    await this.scoreRepository.save(score);

    return {
      level,
      composite_score: compositeScore,
      signals,
      reasons,
    };
  }

  async getFraudScore(tenantId: string, surveyId: string): Promise<FraudScore> {
    const score = await this.scoreRepository.findOne({
      where: { survey_id: surveyId, tenant_id: tenantId },
    });
    if (!score) {
      throw new NotFoundException(`No fraud evaluation found for survey ${surveyId}`);
    }
    return score;
  }

  async getAnomalyClusters(tenantId: string, campaignId?: string): Promise<any[]> {
    return [];
  }
}

