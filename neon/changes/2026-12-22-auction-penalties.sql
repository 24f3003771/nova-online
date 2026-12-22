-- IPL Auction: a team that breaks a rule loses 25 points of its final rating each time.
-- The desk counts the breaks; the site takes 25 off for each.
alter table public.auction_teams add column if not exists penalties integer not null default 0 check (penalties between 0 and 20);
