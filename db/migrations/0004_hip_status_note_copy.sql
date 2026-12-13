-- WAY-190: replace internal "Seed entry ..." placeholder notes with user-facing copy.
UPDATE vendor_incentives
SET status_note = 'Schedules change seasonally. Confirm days and hours with the market before you go.'
WHERE status_note LIKE 'Seed entry%';
