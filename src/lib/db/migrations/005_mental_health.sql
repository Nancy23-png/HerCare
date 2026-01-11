-- Phase 5: Postpartum & Mental Health

-- Mood logs table (extends from cycle tracking but with mental health focus)
CREATE TABLE IF NOT EXISTS mood_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  mood INTEGER CHECK (mood >= 1 AND mood <= 10), -- 1-10 scale
  anxiety INTEGER CHECK (anxiety >= 1 AND anxiety <= 10), -- 1-10 scale
  stress INTEGER CHECK (stress >= 1 AND stress <= 10), -- 1-10 scale
  energy INTEGER CHECK (energy >= 1 AND energy <= 10), -- 1-10 scale
  sleep_quality INTEGER CHECK (sleep_quality >= 1 AND sleep_quality <= 10), -- 1-10 scale
  tags TEXT[], -- Array of tags like 'sad', 'anxious', 'overwhelmed', 'happy', etc.
  notes TEXT,
  is_postpartum BOOLEAN DEFAULT false,
  days_postpartum INTEGER, -- Days since birth
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- PPD (Postpartum Depression) risk assessments
CREATE TABLE IF NOT EXISTS ppd_assessments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assessment_date DATE NOT NULL,
  edinburgh_score INTEGER CHECK (edinburgh_score >= 0 AND edinburgh_score <= 30), -- Edinburgh Postnatal Depression Scale
  risk_level VARCHAR(20) CHECK (risk_level IN ('low', 'moderate', 'high', 'severe')),
  symptoms TEXT[], -- Array of symptoms
  notes TEXT,
  recommended_action TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Therapist/Support contacts
CREATE TABLE IF NOT EXISTS therapist_contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50), -- 'therapist', 'counselor', 'support_group', 'helpline', etc.
  phone VARCHAR(20),
  email VARCHAR(255),
  specializations TEXT[], -- Array of specializations
  notes TEXT,
  is_verified BOOLEAN DEFAULT false, -- Verified by platform
  is_favorite BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Therapy sessions/appointments
CREATE TABLE IF NOT EXISTS therapy_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  therapist_id UUID REFERENCES therapist_contacts(id) ON DELETE SET NULL,
  session_date DATE NOT NULL,
  session_time TIME,
  session_type VARCHAR(50), -- 'in_person', 'video', 'phone', 'group'
  notes TEXT,
  mood_before INTEGER CHECK (mood_before >= 1 AND mood_before <= 10),
  mood_after INTEGER CHECK (mood_after >= 1 AND mood_after <= 10),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crisis intervention logs
CREATE TABLE IF NOT EXISTS crisis_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  crisis_type VARCHAR(50), -- 'suicidal_thoughts', 'severe_anxiety', 'panic_attack', etc.
  severity VARCHAR(20) CHECK (severity IN ('moderate', 'high', 'critical')),
  action_taken TEXT,
  resources_provided TEXT[], -- Array of resources/contacts provided
  follow_up_required BOOLEAN DEFAULT true,
  follow_up_date DATE,
  resolved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Postpartum recovery tracking
CREATE TABLE IF NOT EXISTS postpartum_recovery (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  birth_date DATE NOT NULL,
  delivery_type VARCHAR(50), -- 'vaginal', 'cesarean', etc.
  recovery_notes TEXT,
  pelvic_floor_exercises BOOLEAN DEFAULT false,
  bleeding_status VARCHAR(50), -- 'heavy', 'moderate', 'light', 'stopped'
  pain_level INTEGER CHECK (pain_level >= 1 AND pain_level <= 10),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_mood_logs_user_id ON mood_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_mood_logs_date ON mood_logs(date);
CREATE INDEX IF NOT EXISTS idx_mood_logs_is_postpartum ON mood_logs(is_postpartum);
CREATE INDEX IF NOT EXISTS idx_ppd_assessments_user_id ON ppd_assessments(user_id);
CREATE INDEX IF NOT EXISTS idx_ppd_assessments_assessment_date ON ppd_assessments(assessment_date);
CREATE INDEX IF NOT EXISTS idx_therapist_contacts_user_id ON therapist_contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_user_id ON therapy_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_session_date ON therapy_sessions(session_date);
CREATE INDEX IF NOT EXISTS idx_crisis_logs_user_id ON crisis_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_crisis_logs_triggered_at ON crisis_logs(triggered_at);
CREATE INDEX IF NOT EXISTS idx_postpartum_recovery_user_id ON postpartum_recovery(user_id);

-- Triggers for updated_at
CREATE TRIGGER update_mood_logs_updated_at BEFORE UPDATE ON mood_logs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_therapist_contacts_updated_at BEFORE UPDATE ON therapist_contacts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_therapy_sessions_updated_at BEFORE UPDATE ON therapy_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_postpartum_recovery_updated_at BEFORE UPDATE ON postpartum_recovery
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
