-- Phase 4: Cycle-Based Fitness & Nutrition

-- Fitness logs table
CREATE TABLE IF NOT EXISTS fitness_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  activity_type VARCHAR(100) NOT NULL, -- 'cardio', 'strength', 'yoga', 'pilates', 'walking', etc.
  duration INTEGER NOT NULL, -- in minutes
  intensity VARCHAR(20) CHECK (intensity IN ('low', 'medium', 'high')),
  cycle_phase VARCHAR(20) CHECK (cycle_phase IN ('menstrual', 'follicular', 'ovulation', 'luteal')),
  calories_burned INTEGER,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Nutrition logs table
CREATE TABLE IF NOT EXISTS nutrition_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  meal_type VARCHAR(20) CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  food_items TEXT[], -- Array of food items
  calories INTEGER,
  protein DECIMAL(5, 2), -- in grams
  carbs DECIMAL(5, 2), -- in grams
  fats DECIMAL(5, 2), -- in grams
  cycle_phase VARCHAR(20) CHECK (cycle_phase IN ('menstrual', 'follicular', 'ovulation', 'luteal')),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Workout recommendations table (phase-based)
CREATE TABLE IF NOT EXISTS workout_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cycle_phase VARCHAR(20) NOT NULL,
  recommended_activities TEXT[], -- Array of activity types
  recommended_intensity VARCHAR(20),
  recommended_duration INTEGER, -- in minutes
  energy_level INTEGER, -- 1-10 scale
  recovery_needed BOOLEAN DEFAULT false,
  guidance_text TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Nutrition recommendations table (phase-based)
CREATE TABLE IF NOT EXISTS nutrition_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cycle_phase VARCHAR(20) NOT NULL,
  recommended_foods TEXT[], -- Array of food recommendations
  avoid_foods TEXT[], -- Array of foods to avoid
  macronutrient_focus VARCHAR(50), -- 'protein', 'carbs', 'balanced', etc.
  hydration_goal INTEGER, -- in ml
  guidance_text TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_fitness_logs_user_id ON fitness_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_fitness_logs_date ON fitness_logs(date);
CREATE INDEX IF NOT EXISTS idx_fitness_logs_cycle_phase ON fitness_logs(cycle_phase);
CREATE INDEX IF NOT EXISTS idx_nutrition_logs_user_id ON nutrition_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_nutrition_logs_date ON nutrition_logs(date);
CREATE INDEX IF NOT EXISTS idx_nutrition_logs_cycle_phase ON nutrition_logs(cycle_phase);
CREATE INDEX IF NOT EXISTS idx_workout_recommendations_user_id ON workout_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_nutrition_recommendations_user_id ON nutrition_recommendations(user_id);

-- Triggers for updated_at
CREATE TRIGGER update_fitness_logs_updated_at BEFORE UPDATE ON fitness_logs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_nutrition_logs_updated_at BEFORE UPDATE ON nutrition_logs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
