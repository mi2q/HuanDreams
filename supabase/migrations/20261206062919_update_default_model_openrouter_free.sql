/*
# Update default model to openrouter/free

1. Plain-English explanation
   Changes the default model name for new user settings rows from
   'gryphe/mythomax-l2-13b' to 'openrouter/free'.

2. Modified Tables
   - `user_settings`: model_name column default changed to 'openrouter/free'.

3. Security
   - No policy or grant changes; existing RLS untouched.

4. Important Notes
   - ALTER COLUMN SET DEFAULT is non-destructive and does not touch existing rows.
*/

ALTER TABLE user_settings
  ALTER COLUMN model_name SET DEFAULT 'openrouter/free';