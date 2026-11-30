-- Exam countdown e-mails (server/lib/lifecycle.js): the member sets an exam and its date in the Test Lab
-- (synced browser key tl_plan) and ticks "E-mail me a countdown". The one-click stop link in those e-mails
-- writes this moment; the countdown stays off until the member sets the exam again in the Test Lab.
ALTER TABLE users ADD COLUMN exam_mail_off_at TEXT;
