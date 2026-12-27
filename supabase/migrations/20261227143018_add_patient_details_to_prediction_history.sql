/*
# Add patient details to prediction_history

1. Modified Tables
- `prediction_history`
  - `patient_name` (text, nullable) - name entered by the user before analysis
  - `patient_age` (integer, nullable) - age entered by the user
  - `patient_gender` (text, nullable) - gender selected by the user
  - `patient_notes` (text, nullable) - optional free-form notes

2. Security
- No policy changes: existing RLS policies and grants (anon + authenticated SELECT/INSERT/DELETE) already cover the new columns, which are all nullable with no defaults.

3. Notes
- Columns are intentionally nullable so previously saved records remain valid.
- Patient details are entered by the user for their own record-keeping in this academic demo; images are still never stored.
*/

ALTER TABLE prediction_history
  ADD COLUMN IF NOT EXISTS patient_name text,
  ADD COLUMN IF NOT EXISTS patient_age integer,
  ADD COLUMN IF NOT EXISTS patient_gender text,
  ADD COLUMN IF NOT EXISTS patient_notes text;
