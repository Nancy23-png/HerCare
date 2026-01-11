-- Phase 6: Women Safety & Emergency

-- Emergency contacts (separate from health profile emergency contact)
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(255),
  relationship VARCHAR(50),
  is_primary BOOLEAN DEFAULT false,
  can_receive_sos BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SOS logs (extends from Phase 1 but with more details)
CREATE TABLE IF NOT EXISTS sos_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  location_lat DECIMAL(10, 8),
  location_lng DECIMAL(11, 8),
  location_address TEXT,
  alert_type VARCHAR(50) DEFAULT 'sos', -- 'sos', 'silent_alert', 'check_in'
  contacts_notified TEXT[], -- Array of contact IDs notified
  sms_sent BOOLEAN DEFAULT false,
  push_notification_sent BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP,
  resolution_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Location sharing sessions
CREATE TABLE IF NOT EXISTS location_sharing_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES emergency_contacts(id) ON DELETE CASCADE,
  share_token VARCHAR(255) UNIQUE NOT NULL, -- Token for sharing location link
  expires_at TIMESTAMP NOT NULL,
  is_active BOOLEAN DEFAULT true,
  last_location_lat DECIMAL(10, 8),
  last_location_lng DECIMAL(11, 8),
  last_location_updated_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Safety check-ins (periodic check-ins for safety)
CREATE TABLE IF NOT EXISTS safety_checkins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheduled_time TIMESTAMP NOT NULL,
  check_in_time TIMESTAMP,
  missed BOOLEAN DEFAULT false,
  location_lat DECIMAL(10, 8),
  location_lng DECIMAL(11, 8),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Safety settings
CREATE TABLE IF NOT EXISTS safety_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  sos_enabled BOOLEAN DEFAULT true,
  location_sharing_enabled BOOLEAN DEFAULT false,
  auto_share_location BOOLEAN DEFAULT false,
  silent_alert_enabled BOOLEAN DEFAULT true,
  check_in_reminders_enabled BOOLEAN DEFAULT false,
  check_in_interval_hours INTEGER DEFAULT 4, -- Hours between check-ins
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_user_id ON emergency_contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_sos_logs_user_id ON sos_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_sos_logs_triggered_at ON sos_logs(triggered_at);
CREATE INDEX IF NOT EXISTS idx_location_sharing_sessions_user_id ON location_sharing_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_location_sharing_sessions_share_token ON location_sharing_sessions(share_token);
CREATE INDEX IF NOT EXISTS idx_safety_checkins_user_id ON safety_checkins(user_id);
CREATE INDEX IF NOT EXISTS idx_safety_checkins_scheduled_time ON safety_checkins(scheduled_time);
CREATE INDEX IF NOT EXISTS idx_safety_settings_user_id ON safety_settings(user_id);

-- Triggers for updated_at
CREATE TRIGGER update_emergency_contacts_updated_at BEFORE UPDATE ON emergency_contacts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_safety_settings_updated_at BEFORE UPDATE ON safety_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
