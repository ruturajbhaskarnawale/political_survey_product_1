import { Tenant } from './tenant.entity';
import { User } from './user.entity';
import { Campaign } from './campaign.entity';
import { Survey } from './survey.entity';
import { Consent } from './consent.entity';
import { AudioObject } from './audio-object.entity';
import { EvidenceBundle } from './evidence-bundle.entity';
import { Transcript } from './transcript.entity';
import { Classification } from './classification.entity';
import { FraudSignal } from './fraud-signal.entity';
import { FraudScore } from './fraud-score.entity';
import { ReviewEvent } from './review-event.entity';
import { AccessLog } from './access-log.entity';
import { RetentionPolicy } from './retention-policy.entity';
import { VerificationCallback } from './verification-callback.entity';

export {
  Tenant,
  User,
  Campaign,
  Survey,
  Consent,
  AudioObject,
  EvidenceBundle,
  Transcript,
  Classification,
  FraudSignal,
  FraudScore,
  ReviewEvent,
  AccessLog,
  RetentionPolicy,
  VerificationCallback,
};

export const ALL_ENTITIES = [
  Tenant,
  User,
  Campaign,
  Survey,
  Consent,
  AudioObject,
  EvidenceBundle,
  Transcript,
  Classification,
  FraudSignal,
  FraudScore,
  ReviewEvent,
  AccessLog,
  RetentionPolicy,
  VerificationCallback,
];

