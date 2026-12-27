/*
# Create prediction_history table (single-tenant, no auth)

1. New Tables
- `prediction_history`
  - `id` (uuid, primary key, defaults to a generated uuid)
  - `predicted_class` (text, not null) - the highest-scoring skin-lesion class returned by the model
  - `confidence_score` (numeric, not null) - the model's score for the predicted class
  - `model_scores` (jsonb, not null) - the full nine-class score map returned by the model
  - `model_status` (text, not null) - prediction status reported by the AI service
  - `created_at` (timestamptz, defaults to now)

2. Security
- Enable RLS on `prediction_history`.
- Grant SELECT, INSERT, DELETE to `anon` + `authenticated` (the app has no sign-in; history saving is optional and user-controlled in the browser).
- Policies allow anon + authenticated read/insert/delete because this is a single-tenant academic demo platform with intentionally shared history.

3. Notes
- No medical images are stored. Only model scores are saved, and only when the user chooses to save.
*/

CREATE TABLE IF NOT EXISTS prediction_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  predicted_class text NOT NULL,
  confidence_score numeric NOT NULL,
  model_scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  model_status text NOT NULL DEFAULT 'success',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE prediction_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON prediction_history TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view prediction history" ON prediction_history;
CREATE POLICY "Anyone can view prediction history"
ON prediction_history FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can save prediction history" ON prediction_history;
CREATE POLICY "Anyone can save prediction history"
ON prediction_history FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can delete prediction history" ON prediction_history;
CREATE POLICY "Anyone can delete prediction history"
ON prediction_history FOR DELETE
TO anon, authenticated
USING (true);
