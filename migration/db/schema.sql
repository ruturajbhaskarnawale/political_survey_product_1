-- Custom PostgreSQL ENUM Types
CREATE TYPE user_role AS ENUM ('SURVEYOR', 'SUPERVISOR', 'ANALYST', 'ADMIN');
CREATE TYPE survey_state AS ENUM ('DRAFT', 'RECORDED', 'QUEUED', 'UPLOADING', 'UPLOADED', 'PROCESSING', 'PROCESSED', 'FAILED_RETRYABLE', 'FAILED_NEEDS_ATTENTION', 'WITHDRAWN', 'PURGED');

-- Table: tenants
CREATE TABLE tenants (
	tenant_id VARCHAR(64) NOT NULL, 
	name VARCHAR(255) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	PRIMARY KEY (tenant_id)
);

-- Table: campaigns
CREATE TABLE campaigns (
	campaign_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	name VARCHAR(255) NOT NULL, 
	target_area VARCHAR(255), 
	survey_template JSONB, 
	taxonomy_version VARCHAR(32) NOT NULL, 
	custom_taxonomy JSONB, 
	glossary JSONB, 
	quotas JSONB, 
	blackout_start TIMESTAMP WITH TIME ZONE, 
	blackout_end TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	PRIMARY KEY (campaign_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id)
);

CREATE INDEX ix_campaigns_tenant_id ON campaigns (tenant_id);

-- Table: retention_policies
CREATE TABLE retention_policies (
	policy_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	campaign_id VARCHAR(64), 
	audio_days INTEGER NOT NULL, 
	transcript_days INTEGER NOT NULL, 
	auto_delete_enabled BOOLEAN NOT NULL, 
	last_run_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (policy_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id)
);

CREATE UNIQUE INDEX ix_retention_policies_tenant_id ON retention_policies (tenant_id);

-- Table: users
CREATE TABLE users (
	user_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	email VARCHAR(255) NOT NULL, 
	hashed_password VARCHAR(255) NOT NULL, 
	full_name VARCHAR(255) NOT NULL, 
	role user_role NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	PRIMARY KEY (user_id), 
	CONSTRAINT uq_tenant_email UNIQUE (tenant_id, email), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id)
);

CREATE INDEX ix_users_tenant_id ON users (tenant_id);

-- Table: access_logs
CREATE TABLE access_logs (
	log_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	user_id VARCHAR(64) NOT NULL, 
	resource_type VARCHAR(64) NOT NULL, 
	resource_id VARCHAR(64) NOT NULL, 
	action VARCHAR(64) NOT NULL, 
	reason VARCHAR(255), 
	ip_address VARCHAR(64), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (log_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX ix_access_logs_tenant_id ON access_logs (tenant_id);

CREATE INDEX ix_access_logs_user_id ON access_logs (user_id);

-- Table: surveys
CREATE TABLE surveys (
	survey_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	campaign_id VARCHAR(64) NOT NULL, 
	surveyor_id VARCHAR(64) NOT NULL, 
	state survey_state NOT NULL, 
	booth_id VARCHAR(64), 
	ward_id VARCHAR(64), 
	demographics JSONB, 
	device_id VARCHAR(128), 
	app_version VARCHAR(32), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	uploaded_at TIMESTAMP WITH TIME ZONE, 
	processed_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (survey_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(campaign_id) REFERENCES campaigns (campaign_id), 
	FOREIGN KEY(surveyor_id) REFERENCES users (user_id)
);

CREATE INDEX ix_surveys_tenant_id ON surveys (tenant_id);

CREATE INDEX ix_surveys_campaign_id ON surveys (campaign_id);

CREATE INDEX ix_surveys_surveyor_id ON surveys (surveyor_id);

CREATE INDEX ix_surveys_state ON surveys (state);

CREATE INDEX ix_surveys_booth_id ON surveys (booth_id);

-- Table: audio_objects
CREATE TABLE audio_objects (
	audio_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	survey_id VARCHAR(64) NOT NULL, 
	storage_path VARCHAR(512) NOT NULL, 
	sha256_hash VARCHAR(64) NOT NULL, 
	file_size_bytes INTEGER NOT NULL, 
	duration_seconds FLOAT, 
	mime_type VARCHAR(64) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (audio_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(survey_id) REFERENCES surveys (survey_id)
);

CREATE UNIQUE INDEX ix_audio_objects_survey_id ON audio_objects (survey_id);

CREATE INDEX ix_audio_objects_tenant_id ON audio_objects (tenant_id);

-- Table: classifications
CREATE TABLE classifications (
	classification_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	survey_id VARCHAR(64) NOT NULL, 
	relevance VARCHAR(32) NOT NULL, 
	sentiment VARCHAR(32) NOT NULL, 
	topic VARCHAR(128) NOT NULL, 
	evidence_text TEXT NOT NULL, 
	start_ms INTEGER NOT NULL, 
	end_ms INTEGER NOT NULL, 
	confidence FLOAT NOT NULL, 
	model_version VARCHAR(64) NOT NULL, 
	prompt_version VARCHAR(32) NOT NULL, 
	review_status VARCHAR(32) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (classification_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(survey_id) REFERENCES surveys (survey_id)
);

CREATE INDEX ix_classifications_tenant_id ON classifications (tenant_id);

CREATE INDEX ix_classifications_survey_id ON classifications (survey_id);

-- Table: consents
CREATE TABLE consents (
	consent_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	survey_id VARCHAR(64) NOT NULL, 
	notice_version VARCHAR(32) NOT NULL, 
	language VARCHAR(16) NOT NULL, 
	method VARCHAR(32) NOT NULL, 
	granted_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	withdrawn_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (consent_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(survey_id) REFERENCES surveys (survey_id)
);

CREATE INDEX ix_consents_tenant_id ON consents (tenant_id);

CREATE UNIQUE INDEX ix_consents_survey_id ON consents (survey_id);

-- Table: evidence_bundles
CREATE TABLE evidence_bundles (
	bundle_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	survey_id VARCHAR(64) NOT NULL, 
	audio_sha256 VARCHAR(64) NOT NULL, 
	gps_samples JSONB NOT NULL, 
	device_telemetry JSONB, 
	session_events JSONB, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (bundle_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(survey_id) REFERENCES surveys (survey_id)
);

CREATE INDEX ix_evidence_bundles_tenant_id ON evidence_bundles (tenant_id);

CREATE UNIQUE INDEX ix_evidence_bundles_survey_id ON evidence_bundles (survey_id);

-- Table: fraud_scores
CREATE TABLE fraud_scores (
	score_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	survey_id VARCHAR(64) NOT NULL, 
	level VARCHAR(16) NOT NULL, 
	reasons JSONB NOT NULL, 
	calibration_version VARCHAR(32) NOT NULL, 
	computed_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (score_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(survey_id) REFERENCES surveys (survey_id)
);

CREATE UNIQUE INDEX ix_fraud_scores_survey_id ON fraud_scores (survey_id);

CREATE INDEX ix_fraud_scores_tenant_id ON fraud_scores (tenant_id);

-- Table: fraud_signals
CREATE TABLE fraud_signals (
	signal_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	survey_id VARCHAR(64) NOT NULL, 
	signal_type VARCHAR(64) NOT NULL, 
	value FLOAT NOT NULL, 
	weight FLOAT NOT NULL, 
	reason TEXT, 
	computed_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (signal_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(survey_id) REFERENCES surveys (survey_id)
);

CREATE INDEX ix_fraud_signals_survey_id ON fraud_signals (survey_id);

CREATE INDEX ix_fraud_signals_tenant_id ON fraud_signals (tenant_id);

-- Table: review_events
CREATE TABLE review_events (
	event_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	survey_id VARCHAR(64) NOT NULL, 
	reviewer_id VARCHAR(64) NOT NULL, 
	field_changed VARCHAR(128) NOT NULL, 
	old_value TEXT, 
	new_value TEXT NOT NULL, 
	reason TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (event_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(survey_id) REFERENCES surveys (survey_id), 
	FOREIGN KEY(reviewer_id) REFERENCES users (user_id)
);

CREATE INDEX ix_review_events_survey_id ON review_events (survey_id);

CREATE INDEX ix_review_events_tenant_id ON review_events (tenant_id);

CREATE INDEX ix_review_events_reviewer_id ON review_events (reviewer_id);

-- Table: transcripts
CREATE TABLE transcripts (
	transcript_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	survey_id VARCHAR(64) NOT NULL, 
	language VARCHAR(16) NOT NULL, 
	original_text TEXT NOT NULL, 
	translated_text TEXT, 
	redacted_text TEXT, 
	segments JSONB NOT NULL, 
	model_name VARCHAR(64) NOT NULL, 
	model_version VARCHAR(32) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (transcript_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(survey_id) REFERENCES surveys (survey_id)
);

CREATE UNIQUE INDEX ix_transcripts_survey_id ON transcripts (survey_id);

CREATE INDEX ix_transcripts_tenant_id ON transcripts (tenant_id);

-- Table: verification_callbacks
CREATE TABLE verification_callbacks (
	callback_id VARCHAR(64) NOT NULL, 
	tenant_id VARCHAR(64) NOT NULL, 
	survey_id VARCHAR(64) NOT NULL, 
	assigned_supervisor_id VARCHAR(64), 
	contact_phone VARCHAR(32), 
	status VARCHAR(32) NOT NULL, 
	outcome_notes TEXT, 
	sampling_reason VARCHAR(64) NOT NULL, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (callback_id), 
	FOREIGN KEY(tenant_id) REFERENCES tenants (tenant_id), 
	FOREIGN KEY(survey_id) REFERENCES surveys (survey_id), 
	FOREIGN KEY(assigned_supervisor_id) REFERENCES users (user_id)
);

CREATE INDEX ix_verification_callbacks_survey_id ON verification_callbacks (survey_id);

CREATE INDEX ix_verification_callbacks_tenant_id ON verification_callbacks (tenant_id);

CREATE INDEX ix_verification_callbacks_assigned_supervisor_id ON verification_callbacks (assigned_supervisor_id);
