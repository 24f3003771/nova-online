-- The final schedule, 26 to 29 December. Big Bull keeps its two market days: only its intro is in the programme (src/lib/schedule.ts).
update public.events e set event_date = s.day::date, end_date = null, start_time = s.starts::time, end_time = s.ends::time
from (values
  ('Reverse Feud', '2026-12-26', '14:00', '15:00'),
  ('Venture Vault', '2026-12-26', '18:00', '20:00'),
  ('British Parliamentary Debate', '2026-12-27', '13:00', '17:00'),
  ('IPL Auction', '2026-12-27', '17:15', '21:00'),
  ('Case Competition', '2026-12-28', '15:30', '17:45'),
  ('AI Hackathon', '2026-12-28', '18:00', '20:30'),
  ('Ad War', '2026-12-29', '16:00', '18:00'),
  ('Video Editing Competition', '2026-12-29', '18:15', '20:15')
) as s(title, day, starts, ends)
where e.title = s.title;

-- Reverse Feud now has its own hour after the opening ceremony.
update public.events set venue = 'MS Teams',
  description = 'An icebreaker game on the opening day of NOVA ’26, right after the opening ceremony. You see an absurd solution and guess the problem that led to it. No registration, no teams and no points. Just join the meeting and play.'
where title = 'Reverse Feud';
