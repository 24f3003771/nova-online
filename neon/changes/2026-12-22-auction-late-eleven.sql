-- IPL Auction: a playing 11 sent late loses 25 points and the captain and vice captain bonus (Official Event Brochure)
alter table public.auction_teams add column if not exists late_eleven boolean not null default false;
