-- Phase 3: PCOS & Chronic Conditions Tracking

-- PCOS logs table
CREATE TABLE IF NOT EXISTS pcos_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  symptom_intensity INTEGER CHECK (symptom_intensity >= 1 AND symptom_intensity <= 10),
  flare_up BOOLEAN DEFAULT false,
  weight DECIMAL(5, 2), -- in kg
  bmi DECIMAL(4, 2),
  medication_taken BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Medications table
CREATE TABLE IF NOT EXISTS medications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  dosage VARCHAR(100),
  frequency VARCHAR(50), -- 'daily', 'twice_daily', 'weekly', etc.
  time_of_day TIME[], -- Array of times (e.g., ['08:00', '20:00'])
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Medication reminders/records
CREATE TABLE IF NOT EXISTS medication_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  medication_id UUID NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheduled_time TIMESTAMP NOT NULL,
  taken_at TIMESTAMP,
  skipped BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Doctor visits table
CREATE TABLE IF NOT EXISTS doctor_visits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_name VARCHAR(255),
  specialty VARCHAR(100), -- 'gynecologist', 'endocrinologist', etc.
  visit_date DATE NOT NULL,
  visit_type VARCHAR(50), -- 'routine', 'follow_up', 'emergency', etc.
  notes TEXT,
  diagnosis TEXT,
  treatment_plan TEXT,
  next_visit_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Lab tests table
CREATE TABLE IF NOT EXISTS lab_tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_visit_id UUID REFERENCES doctor_visits(id) ON DELETE SET NULL,
  test_name VARCHAR(255) NOT NULL,
  test_date DATE NOT NULL,
  test_type VARCHAR(100), -- 'blood', 'ultrasound', 'hormone_panel', etc.
  results TEXT, -- JSON or text description
  file_url TEXT, -- URL to uploaded file (if any)
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Health alerts table (for high-risk patterns, missed periods, etc.)
CREATE TABLE IF NOT EXISTS health_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alert_type VARCHAR(50) NOT NULL, -- 'missed_period', 'high_risk_pattern', 'medication_due', etc.
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  severity VARCHAR(20) CHECK (severity IN ('info', 'warning', 'alert', 'critical')),
  is_read BOOLEAN DEFAULT false,
  action_required BOOLEAN DEFAULT false,
  related_entity_type VARCHAR(50), -- 'cycle', 'medication', 'pcos_log', etc.
  related_entity_id UUID,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_pcos_logs_user_id ON pcos_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_pcos_logs_date ON pcos_logs(date);
CREATE INDEX IF NOT EXISTS idx_medications_user_id ON medications(user_id);
CREATE INDEX IF NOT EXISTS idx_medications_is_active ON medications(is_active);
CREATE INDEX IF NOT EXISTS idx_medication_records_user_id ON medication_records(user_id);
CREATE INDEX IF NOT EXISTS idx_medication_records_scheduled_time ON medication_records(scheduled_time);
CREATE INDEX IF NOT EXISTS idx_doctor_visits_user_id ON doctor_visits(user_id);
CREATE INDEX IF NOT EXISTS idx_doctor_visits_visit_date ON doctor_visits(visit_date);
CREATE INDEX IF NOT EXISTS idx_lab_tests_user_id ON lab_tests(user_id);
CREATE INDEX IF NOT EXISTS idx_lab_tests_test_date ON lab_tests(test_date);
CREATE INDEX IF NOT EXISTS idx_health_alerts_user_id ON health_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_health_alerts_is_read ON health_alerts(is_read);
CREATE INDEX IF NOT EXISTS idx_health_alerts_severity ON health_alerts(severity);

-- Triggers for updated_at
CREATE TRIGGER update_pcos_logs_updated_at BEFORE UPDATE ON pcos_logs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_medications_updated_at BEFORE UPDATE ON medications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_doctor_visits_updated_at BEFORE UPDATE ON doctor_visits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lab_tests_updated_at BEFORE UPDATE ON lab_tests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
