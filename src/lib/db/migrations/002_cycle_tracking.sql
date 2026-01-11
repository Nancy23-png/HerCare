-- Phase 2: Cycle & Hormonal Health Tracking

-- Cycle logs table
CREATE TABLE IF NOT EXISTS cycle_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE,
  cycle_length INTEGER, -- Calculated cycle length in days
  phase VARCHAR(20) CHECK (phase IN ('menstrual', 'follicular', 'ovulation', 'luteal')),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Symptom logs table
CREATE TABLE IF NOT EXISTS symptom_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cycle_log_id UUID REFERENCES cycle_logs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  mood INTEGER CHECK (mood >= 1 AND mood <= 10), -- 1-10 scale
  energy INTEGER CHECK (energy >= 1 AND energy <= 10), -- 1-10 scale
  pain INTEGER CHECK (pain >= 1 AND pain <= 10), -- 1-10 scale
  acne BOOLEAN,
  cravings TEXT[], -- Array of craving types
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cycle predictions table (for storing predicted cycles)
CREATE TABLE IF NOT EXISTS cycle_predictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  predicted_period_start DATE NOT NULL,
  predicted_period_end DATE,
  predicted_ovulation_date DATE,
  confidence_score DECIMAL(3, 2) CHECK (confidence_score >= 0 AND confidence_score <= 1),
  cycle_length INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cycle insights table (for storing pattern insights)
CREATE TABLE IF NOT EXISTS cycle_insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  insight_type VARCHAR(50) NOT NULL, -- 'irregular_cycle', 'pattern_detected', 'phase_guidance', etc.
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  severity VARCHAR(20) CHECK (severity IN ('info', 'warning', 'alert')),
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_cycle_logs_user_id ON cycle_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_cycle_logs_period_start ON cycle_logs(period_start);
CREATE INDEX IF NOT EXISTS idx_symptom_logs_user_id ON symptom_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_symptom_logs_date ON symptom_logs(date);
CREATE INDEX IF NOT EXISTS idx_symptom_logs_cycle_log_id ON symptom_logs(cycle_log_id);
CREATE INDEX IF NOT EXISTS idx_cycle_predictions_user_id ON cycle_predictions(user_id);
CREATE INDEX IF NOT EXISTS idx_cycle_predictions_period_start ON cycle_predictions(predicted_period_start);
CREATE INDEX IF NOT EXISTS idx_cycle_insights_user_id ON cycle_insights(user_id);
CREATE INDEX IF NOT EXISTS idx_cycle_insights_is_read ON cycle_insights(is_read);

-- Trigger for cycle_logs updated_at
CREATE TRIGGER update_cycle_logs_updated_at BEFORE UPDATE ON cycle_logs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger for symptom_logs updated_at
CREATE TRIGGER update_symptom_logs_updated_at BEFORE UPDATE ON symptom_logs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
