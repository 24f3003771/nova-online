import type { SectionKey } from './document'

/**
 * A first version of the documentation and the timeline of the nine events, for the event heads to correct.
 * Agreed by the team: the formats, the points, the tie rule, the Big Bull days, app and zone teams, the 24 hour AI hackathon and the three
 * games. Everything else (times, team sizes, marks, limits) is a proposal. TBD marks what nobody has decided yet.
 */

type Judged = { by: 'judges'; need: number; marks: [string, number][] }
type Counted = { by: 'score'; rows: [string, string][]; decider: string }
type Plan = {
  title: string
  category: 'Business' | 'Creative and Speaking' | 'Games' | 'Technology'
  /** No size means people take part alone. */
  team?: [number, number]
  /** Every team comes from one zone, and this many of them play for it. */
  zoneTeams?: number
  /** Members share a zone, but the number of teams of a zone is not decided. */
  sameZone?: boolean
  /** Where the event heads talk to the teams. */
  channel?: string
  /** The last day to register in December, when it is not the usual one. */
  closes?: number
  date: string; endDate?: string; start: string; end: string
  venue: string
  /** No points: nothing goes to the leaderboard. */
  points?: [number, number, number]
  /** The tie rule, when it is not the usual one. */
  tie?: string
  /** Sections written by hand, in place of the generated ones. */
  own?: Partial<Record<SectionKey, string>>
  /** What students read on the website once the event is shown. */
  about: string
  tagline: string; objective: string; skills: string
  when: string[]
  entry: string[]
  limit: string
  rounds: { name: string; lines: string[] }[]
  /** What is the same in every round. */
  format?: { name: string; lines: string[] }[]
  winner: string
  rules: string[]
  out: string[]
  scoring: Judged | Counted
  needs: string[]
  trouble: string
  resources: [string, string, string][]
  open: string[]
  notes: string[]
}

const LAST_DAY = 23

export const PROPOSALS: Plan[] = [
  {
    title: 'British Parliamentary Debate', category: 'Creative and Speaking', team: [2, 2], zoneTeams: 1, date: '2026-12-26', start: '10:00', end: '14:00', venue: 'MS Teams', points: [150, 100, 50],
    about: 'One team of two from each zone. Four teams debate one motion, two for it and two against it. You get the motion 15 minutes before the debate. Four teams go to the final. Outside judges decide who argued best.',
    tagline: 'Eight speakers, one motion. Disagree politely.',
    objective: 'Give students a fair, structured place to build an argument quickly and answer the other side.',
    skills: 'Critical thinking, public speaking, listening, quick answers and teamwork',
    when: ['10:00 AM: Briefing, positions and a sound check', '10:30 AM to 12:00 PM: Round 1, both preliminary debates at the same time', '12:00 PM to 12:30 PM: Break, and the four finalists are announced', '12:30 PM to 2:00 PM: Final'],
    entry: ['One member makes the team on the website and the partner joins it', 'Both members must be from the same zone', 'The first complete team of each zone plays. Later teams are on the waiting list and move up if a team leaves', 'A student can be in one debate team only'],
    limit: '8 teams (16 speakers): one from each of the eight zones',
    rounds: [
      { name: 'Round 1: two preliminary debates', lines: ['Four zones are in each debate', 'The motion is shown 15 minutes before the first speech', 'One debate takes about 75 to 90 minutes', 'The judges place the teams 1st to 4th. The top two of each debate go to the final'] },
      { name: 'Round 2: final', lines: ['The four finalists debate a new motion, with 15 minutes to prepare', 'The judges place the teams 1st to 4th'] },
    ],
    format: [
      { name: 'Format of every debate', lines: ['Each of the eight speakers gets 7 minutes', 'Positions are given before the debate by a fixed allocation', 'Speaking order: Prime Minister, Leader of Opposition, Deputy Prime Minister, Deputy Leader of Opposition, Member of Government, Member of Opposition, Government Whip, Opposition Whip', 'Opening Government explains the motion and makes the first case for it', 'Opening Opposition answers that case and makes the case against the motion', 'Closing Government and Closing Opposition each support their side with something new', 'The two whips sum up the debate and bring no new arguments'] },
      { name: 'Points of information', lines: ['Allowed between the 1st and the 6th minute of a speech. The first and the last minute are protected', 'At most 15 seconds each, and only from the other side', 'The speaker may accept or decline', 'The whips may not offer them'] },
    ],
    winner: 'The final alone decides the winner, the runner-up and the second runner-up. A zone can win only one position, because it has one team.',
    rules: ['Join the meeting 10 minutes before the debate', 'Only the two partners may talk to each other during preparation. Help from anyone else is not allowed', 'Printed or handwritten notes are fine. AI tools and live internet search are not allowed after the motion is shown', 'Stay within your speaking time', 'Argue against the idea, never against the person', 'English is the language of the debate', 'Use a name on MS Teams that shows who you are and your zone', 'Keep your microphone off when you are not speaking', 'Make sure your internet and sound work before the debate'],
    out: ['Abusive, discriminatory or personal remarks', 'Breaking the rules on purpose', 'Outside help after the motion is shown', 'Someone else speaking in place of a registered member', 'Not coming without telling the event heads', 'Any other serious violation'],
    scoring: { by: 'judges', need: 4, marks: [['Matter: quality, relevance and strength of the arguments', 40], ['Manner: communication, confidence and delivery', 30], ['Method: structure, strategy and team coordination', 30]] },
    needs: ['Laptop or desktop with a working camera and microphone', 'MS Teams', 'Stable internet', 'A quiet place'],
    trouble: 'A speaker who drops out gets 3 minutes to come back and continues from where the speech stopped. If that is not possible, the partner may finish the speech.',
    resources: [['External judges', 'Two for each preliminary debate and all four for the final', 'TBD'], ['Motions', 'One for each debate and one spare, kept secret until the preparation starts', 'TBD'], ['Timekeepers', 'One for each debate', 'TBD'], ['Coordinators', 'One for each debate, to run the meeting', 'TBD'], ['MS Teams links', 'One main meeting and two debate rooms', 'TBD'], ['Registration sheet', 'Teams and members of each zone', 'From the website'], ['Position sheet', 'Shows the position of every team', 'TBD'], ['Result sheet', 'Places and marks of every debate', 'TBD']],
    open: ['The date, between 26 and 29 December: 26 December is a proposal', 'Both preliminary debates at the same time or one after the other: the same time is a proposal. One after the other adds about 90 minutes', 'Names of the external judges: TBD', 'Who writes the motions and who checks that they are suitable: TBD'],
    notes: ['If a zone has no team, the event heads decide how the two preliminary debates are filled.'],
  },
  {
    title: 'Big Bull', category: 'Business', team: [2, 3], zoneTeams: 2, closes: 25, date: '2026-12-28', endDate: '2026-12-29', start: '09:15', end: '15:30', venue: 'FrontPage: Paper Trading App', points: [100, 60, 40],
    about: 'Make a team of 2 or 3 from your zone and trade with pretend money on real market prices for two days. The better portfolio of each zone counts, and the best three of those win. No real money is used.',
    tagline: 'Pretend money, real market, sweaty palms.',
    objective: 'Let students practise investing decisions on real market prices without any risk.',
    skills: 'Market sense, risk control, teamwork and decision making',
    when: ['25 December, 11:59 PM: Registration closes', '27 December, evening: Short briefing on the app', '28 December, 9:15 AM: Trading starts', '28 December, 3:30 PM: Market closes for the day', '29 December, 9:15 AM to 3:30 PM: Second trading day', '29 December, 3:30 PM to 5:30 PM: Each team fills the Microsoft Form once', '29 December, after 5:30 PM: Portfolios are checked'],
    entry: ['One member makes the team on the website and the others join it', 'Everyone in the team must be from the same zone', 'The first two complete teams of each zone play. Later teams are on the waiting list and move up if a team leaves', 'Choose one phone for the team and install the app on it before the briefing'],
    limit: '16 teams: two from each of the eight zones',
    rounds: [
      { name: 'Trading', lines: ['Each team trades from one phone and one account', 'Every team uses the free version and starts with ₹10,00,000 of virtual money', 'Only shares listed on the NSE. No futures, options, MCX or intraday leverage', 'Make at least 5 trades over the two days', 'No more than ₹3,00,000 (30% of the starting amount) in one share at the time of buying'] },
      { name: 'Submission', lines: ['Fill the Microsoft Form once, on 29 December between 3:30 PM and 5:30 PM', 'Write the final portfolio value and the virtual cash that is left', 'Add screenshots of the full portfolio and of every purchase. The date and time of every purchase must be visible'] },
      { name: 'Checking', lines: ['Two people match the form and the screenshots with the rules', 'The better portfolio of the two teams of a zone counts for that zone', 'The eight zone portfolios are ranked'] },
    ],
    winner: 'The total value is shares held plus virtual cash at 3:30 PM on 29 December. Open holdings count at the closing price. The better team of each zone counts, and the three highest of these eight win, so a zone can win only one position.',
    rules: ['This is practice with virtual money. Nobody may be asked to pay, deposit or invest real money', 'Only the free version of the app. Pro is not allowed, because it adds virtual money and a higher trading limit', 'One team, one phone, one account', 'Trades placed before 9:15 AM on 28 December or after 3:30 PM on 29 December do not count', 'Do not uninstall, update or reset the app during the event. The free version has no backup', 'A purchase without a visible date and time does not count', 'You may read any public news. Do not give others paid tips or buy or sell recommendations'],
    out: ['Using the Pro version', 'More than one account', 'Resetting the portfolio after trading starts', 'Edited screenshots', 'Breaking the limits on shares or trades after one warning'],
    scoring: { by: 'score', rows: [['Total portfolio value at the close on 29 December', 'Decides the rank'], ['Better team of each zone', 'Only this one is ranked'], ['At least 5 trades', 'Must be met to be ranked'], ['30% limit in one share', 'Must be met to be ranked'], ['Screenshots with purchase date and time', 'Must be sent to be ranked']], decider: 'portfolio value' },
    needs: ['One phone for the team with FrontPage: Paper Trading App, from the [Play Store](https://play.google.com/store/apps/details?id=in.crowdware.one)', 'Internet during market hours'],
    trouble: 'If the app stops working for everyone for more than 30 minutes, the organisers decide one common step for all. A problem on one team’s phone does not change the result.',
    resources: [['FrontPage: Paper Trading App', 'Trade with virtual money', '[Play Store](https://play.google.com/store/apps/details?id=in.crowdware.one)'], ['Microsoft Form', 'Collect the final value and the screenshots of each team', 'Link: TBD'], ['Two people for checking', 'Match the screenshots with the rules', 'TBD']],
    open: ['Check in the app that the free version starts with ₹10,00,000: TBD', 'Check that the app shows the date and time of each purchase: TBD', 'Check that the app works the same on iPhone: TBD', 'Microsoft Form link: TBD', 'Confirm on the NSE holiday list that both days are trading days: TBD'],
    notes: ['Prices in the free version may be about 15 minutes late, which is the same for every team.', '26 and 27 December are a Saturday and a Sunday, when the market is closed.', 'The market closes at 3:30 PM, so trading ends before the Batch 2 classes on both days.'],
  },
  {
    title: 'IPL Auction', category: 'Games', team: [2, 4], zoneTeams: 1, closes: 25, date: '2026-12-27', start: '18:30', end: '22:30', venue: 'MS Teams, Microsoft Forms and a shared Excel sheet', points: [100, 60, 40],
    about: 'A live, online mock auction. Each zone runs one franchise with a virtual purse of ₹100 crore and bids against the other seven zones for real cricketers. Then pick your Playing XI and a captain. The Playing XI with the highest total rating wins. No real money is used.',
    tagline: 'Build the dream team before the money runs out.',
    objective: 'Test how well students plan under a fixed budget, read the room, react to rivals and build a balanced side when every rupee counts.',
    skills: 'Budgeting, strategic thinking, quick decisions under pressure, negotiation, cricket knowledge and teamwork',
    when: ['15 minutes before the start: Roll call and a test bid', 'Round 1: Cricket quiz, 15 minutes', 'Strategy break, 10 minutes', 'Round 2: Live auction, 2.5 to 3 hours', 'Round 3: Playing XI on a Microsoft Form, within 20 minutes of the last sale'],
    entry: ['One member creates the team on the Nova website and the others join it', 'Enter the team name, the Lead Bidder and the Backup Bidder at registration', 'The first complete team of each zone plays. Later teams go on the waiting list, so a zone should agree on its team before registering', 'Franchise names are drawn by lot and shared at the briefing'],
    limit: '8 teams, one from each zone (up to 32 participants)',
    rounds: [
      { name: 'Round 1: Cricket quiz (purse booster)', lines: ['One Microsoft Form for each team, 15 questions, one point each', 'The link is shared in the meeting and closes after 10 minutes. Only the first submission counts', 'Purse bonus: 1st +₹3 crore, 2nd +₹2 crore, 3rd +₹1 crore', 'Equal scores are broken by the earlier submission'] },
      { name: 'Round 2: Live auction', lines: ['About 150 players in sets: Marquee, Batters, Wicketkeepers, All-rounders, Fast Bowlers, Spinners and Uncapped', 'The list with role, country and base price is shared 24 hours before. Ratings are not shared', 'Only the Lead Bidder bids, in the meeting chat, as ZONE – AMOUNT (for example, North – 4.5 Cr)', 'A 15 second timer restarts after every valid bid. When it ends, the player is sold to the highest bidder', 'An unsold player may come back in the Accelerated Round at the end', 'The trackers update the purse sheet after every sale. The purse tracker is the official record'] },
      { name: 'Round 3: Playing XI', lines: ['Send the Playing XI, the Captain and the Vice-Captain on a Microsoft Form within 20 minutes of the last sale', 'The XI must follow the Playing XI rules below'] },
    ],
    format: [
      { name: 'Base prices and bids', lines: ['Base price: ₹2 crore for marquee and top capped players, ₹1 crore for established capped players, ₹50 lakh for other capped players, ₹20 lakh for uncapped players', 'Raise by ₹10 lakh up to ₹1 crore, ₹20 lakh from ₹1 to 2 crore, ₹25 lakh from ₹2 to 5 crore, and ₹50 lakh above ₹5 crore', 'Order of sets: Marquee, capped batters, capped all-rounders, capped wicketkeepers, capped fast bowlers, capped spinners, uncapped players, then the Accelerated Round', 'Accelerated Round: each team may name up to 5 unsold players. They are auctioned again at base price with a 10 second timer'] },
      { name: 'Squad and Playing XI rules', lines: ['Squad of 12 to 15 players, with at most 6 overseas players', 'Playing XI: exactly 11 players from your own squad, at most 4 overseas', 'At least 1 wicketkeeper, 3 batters, 3 specialist bowlers and 1 all-rounder, and at least 5 bowling options in all', 'The Captain and the Vice-Captain must be in the XI and must be different players'] },
    ],
    winner: 'The event heads score each Playing XI with the locked rating sheet. Two checkers recalculate every score. The three highest scores take the winner, runner-up and second runner-up positions.',
    rules: ['Virtual money only. Nobody may be asked to pay, deposit or bid real money', 'Each team starts with ₹100 crore plus any Round 1 bonus, and cannot bid more than its remaining purse', 'Keep enough money to reach 12 players: the highest bid is the purse left minus ₹20 lakh for every squad place still needed', 'Only the Lead Bidder bids. The Backup Bidder bids only if the Lead Bidder has dropped out and the team has told the event heads in the chat', 'A bid is final once typed. It cannot be withdrawn, edited or deleted', 'A bid in the wrong format or amount is ignored. If two bids of the same amount arrive, the first one in the chat counts', 'A team cannot raise its own highest bid', 'No trades, swaps or releases during or after the auction', 'Keep microphones muted unless the auctioneer calls on you. Talk within your team on a separate call or chat', 'No spamming, trolling or messages meant to confuse other bidders'],
    out: ['More than one bidder at a time, or bidding from another team’s account', 'Editing or deleting bids to mislead', 'Harassing other teams or the organisers', 'Breaking the rules again after one warning'],
    scoring: { by: 'score', rows: [['Sum of the ratings of the Playing XI', 'Base score'], ['Captain', 'Rating counted 2×'], ['Vice-Captain', 'Rating counted 1.5×'], ['Each composition rule broken in the XI', '−25 points per rule'], ['Squad below 12 players at the end', '−50 points'], ['Playing XI form sent late', 'No Captain or Vice-Captain bonus, and −25 points'], ['Playing XI form not sent', 'The event heads pick the 11 lowest rated players of the squad']], decider: 'purse left' },
    tie: 'The team with more purse left wins. If still tied, the higher Round 1 quiz score wins. If still tied, the position is shared.',
    needs: ['A laptop or desktop with stable internet for the Lead and Backup Bidders', 'MS Teams with a display name of the form Zone – Name', 'The player list, shared 24 hours before, open during the auction', 'A separate call or chat for the team’s own discussion'],
    trouble: 'If the Lead Bidder drops, the Backup Bidder takes over after telling the event heads in the chat. The auction does not pause for one team, and players sold while a team is away stay sold. If the auctioneer or the host drops, the auction pauses: the last confirmed sale stands, and the current player is auctioned again from the base price. If MS Teams fails for everyone for more than 15 minutes, the event heads decide one common step for all teams.',
    resources: [['MS Teams meeting link', 'The quiz and the auction', 'Required'], ['Player pool sheet (about 150 players)', 'Role, country and base price of every player', 'Required'], ['Locked rating sheet', 'Scoring the Playing XIs', 'Required'], ['Live purse tracker', 'Purse, squad and overseas count', 'Required'], ['Quiz questions and Microsoft Form', 'Round 1', 'Required'], ['Playing XI Microsoft Form', 'Round 3', 'Required'], ['Auctioneer, two trackers, a timekeeper and two checkers', 'Run the auction and check the scores', 'Required']],
    open: ['The date and time: between 26 and 29 December. 27 December, 6:30 PM is a proposal', 'Communication channel: TBD'],
    notes: ['Ratings run from 1 to 100, from recent IPL and T20 form, role value and consistency. They are locked before the auction and published after the results', 'The franchise names and the order of players within each set are fixed before the event', 'Event heads and the auctioneer may not share ratings, hints or strategy with any team'],
  },
  {
    title: 'Ad War', category: 'Creative and Speaking', team: [3, 4], sameZone: true, date: '2026-12-26', endDate: '2026-12-27', start: '10:00', end: '10:00', venue: 'MS Teams', points: [100, 60, 40],
    about: 'Your team gets an absurd, useless or plain ridiculous product and 24 hours. Make a short video that sells it as the next big thing. The wilder, funnier and more inventive, the better.',
    tagline: 'Sell the Unsellable',
    objective: 'Test how quickly a team can turn a silly product into a persuasive, funny and memorable pitch. Bold ideas, good storytelling and confident delivery count more than normal advertising.',
    skills: 'Creativity, persuasion, storytelling, improvisation, teamwork, humour and basic video making',
    when: ['Before the start: Confirmed teams are added to the MS Teams channel of the event', '26 December, 10:00 AM: Products are given and the 24 hours start', '27 December, 10:00 AM: Videos are due', 'After that: The judges score the videos'],
    entry: ['One member makes the team on the website and the others join it', 'Everyone in the team must be from the same zone', 'Zonal OCs only collect the data. They do not contact participants'],
    limit: '24 shortlisted teams: 8 zones with 3 batches each. The number of teams for each zone and batch: TBD',
    rounds: [
      { name: 'Round 1: The pitch', lines: ['Every team gets one absurd product', 'Plan, record and send the video within 24 hours', 'Make one video of 60 to 90 seconds that treats the product as a serious must-have', 'Say the team name and the product at the start of the video', 'Every member must appear in the video or help to make it', 'Send the video before the deadline in the way the event heads tell you'] },
    ],
    winner: 'There is no live round. The judges score every video, and the highest scores in each zone take the top three positions of that zone.',
    rules: ['Pitch only the product that was given to your team', 'The pitch must be original and made within the 24 hours', 'Keep the video within 60 to 90 seconds', 'No offensive, discriminatory or inappropriate content. The absurdity should be funny, not harmful', 'Do not use copyrighted music, clips or brand material without permission, and do not pretend to be a real person', 'Watch the MS Teams channel during the 24 hours', 'The sound and the picture must be clear enough to judge'],
    out: ['Copied content, or content made before the event', 'Offensive material', 'A late video without a valid technical reason', 'Pitching a product that was not given to the team', 'Breaking the event rules or the NOVA code of conduct'],
    scoring: { by: 'judges', need: 2, marks: [['Absurdity and originality of the pitch', 30], ['Creativity of the concept and storytelling', 25], ['Persuasion and brand logic', 20], ['Execution: script, delivery and video quality', 15], ['Entertainment value and memorability', 10]] },
    channel: 'The event channel on MS Teams, run by the event heads',
    needs: ['Stable internet and a working MS Teams account', 'A phone or laptop that can record and upload video'],
    trouble: 'Tell the event heads in the channel before the deadline. They may give reasonable extra time. If the upload to MS Teams fails, send the video through another link.',
    resources: [['MS Teams channel', 'Announcements, products and submissions', 'TBD'], ['List of absurd products', 'One for each team', 'TBD'], ['External judges', 'Score the videos', 'TBD'], ['Score sheet', 'Each judge locks their own marks', 'On the website'], ['Zonal OCs', 'Collect registration and submission data', 'Available']],
    open: ['The date and time: 26 December, 10:00 AM to 27 December, 10:00 AM is a proposal', 'Number of teams for each zone and batch: TBD', 'Products given on the platform, or picked first come, first served: TBD', 'How the zone winners are combined, if there is one overall ranking: TBD', 'The list of products: TBD', 'Names of the external judges: TBD'],
    notes: ['Until the number of teams for each zone is decided, the website does not check that a team is from one zone. The event heads check it.'],
  },
  {
    title: 'Reverse Feud', category: 'Games', date: '2026-12-26', start: '11:00', end: '11:30', venue: 'MS Teams, in the opening event',
    about: 'An icebreaker game at the opening of NOVA ’26. You see an absurd solution and guess the problem that led to it. No registration, no teams and no points. Just join the opening meeting and play.',
    tagline: 'Here is the odd solution. What was the problem?',
    objective: 'Create a fun start to the opening day of NOVA ’26, break the ice and get people talking before the main events begin.',
    skills: 'Creativity, quick thinking, humour, communication and interaction',
    when: ['During the opening event on 26 December, before the main events'],
    entry: ['No registration is needed. Join the opening meeting and play'],
    limit: 'No limit. Anyone at the opening meeting may join',
    rounds: [
      { name: 'The game', lines: ['The host shows an absurd, unusual or exaggerated solution', 'Guess the problems that could have led to it, in the meeting chat or out loud when the host invites you', 'The host reveals a set of expected answers, where there are any', 'The most creative, funny or relatable answers may be highlighted', 'About 2 to 3 minutes for each question', 'Example: “Everyone in the city must wear swimming goggles while travelling.” Maybe the city has dust storms, or nobody wants to make eye contact with strangers'] },
    ],
    winner: 'There is no winner, runner-up or second runner-up. It is a friendly icebreaker.',
    rules: ['Taking part is voluntary. You may play or just watch', 'Send as many answers as you like', 'Keep answers appropriate and respectful', 'Creative, funny and unusual answers are welcome', 'Answer in the meeting chat or out loud', 'Respect other people’s answers', 'The host may move to the next question to keep to time'],
    out: ['Nobody is disqualified. Rude or disruptive behaviour is not welcome'],
    scoring: { by: 'score', rows: [['Answers', 'Not scored']], decider: '' },
    needs: ['Access to the MS Teams meeting of the opening event', 'Stable internet', 'The meeting chat, to send answers', 'A microphone, if you want to answer out loud'],
    channel: 'The MS Teams meeting of the opening event',
    trouble: 'If your sound or connection fails, send answers in the chat. Nobody loses anything for technical problems or for not playing.',
    resources: [['MS Teams meeting', 'Hosting the game', 'Required'], ['Bank of absurd solutions', 'The questions of the game', 'Required'], ['Host', 'Runs the game', 'Required'], ['Slides', 'Showing the solutions', 'Optional'], ['Meeting chat', 'Collecting answers', 'Available']],
    open: ['How many questions', 'The bank of absurd solutions', 'Who hosts the game', 'Whether slides are used', 'The time of the opening event: 11:00 AM is a proposal'],
    notes: ['No zone teams, no ranking and no NOVA ’26 points', 'The number of questions may change with the time and the interest in the meeting'],
    own: {
      schedule: '- **Date:** 26 December 2026 (opening day)\n- **Time:** During the opening event\n- **Duration:** About 15 to 30 minutes\n- **Mode:** Online\n- **Platform:** MS Teams',
      participation: '**Eligibility:** Everyone at the NOVA ’26 opening event\n\n**Team composition:** No fixed teams. Play alone or in informal groups, as the host decides\n\n**Maximum participants:** No limit\n\n**Registration:** Not needed. Join the opening meeting and play',
      judging: '**Evaluation criteria:** None. Answers are not judged or scored. The host may point out creative, funny or original answers, just for fun.\n\n**Judging method:** No judges. The host runs the game.\n\n**Tie-breaking criteria:** Not needed.',
      points: '**Winner selection:** There is no official winner.\n\n**Points:** None. Reverse Feud gives no NOVA ’26 points to anyone.',
    },
  },
  {
    title: 'Case Competition', category: 'Business', team: [2, 4], sameZone: true, date: '2026-12-25', endDate: '2026-12-29', start: '17:30', end: '20:30', venue: 'DBE OS for the quiz, MS Teams for the final', points: [150, 100, 50],
    about: 'Casomania: a business quiz, then a case to solve in a five slide deck, and a final where the top 8 teams present to a panel of judges. All members of a team are from the same zone.',
    tagline: 'Think Strategically. Solve Boldly.',
    objective: 'Test business sense, analysis and problem solving, and encourage strategic thinking, creativity, sound decisions and the ability to turn insights into practical solutions.',
    skills: 'Analytical thinking, strategic problem solving, business sense, creativity, decision making, research, practical feasibility, communication and presentation',
    when: ['25 December: Round 1, the business quiz', '26 December: Round 2, the case deck is due', '29 December: Round 3, the final presentations'],
    entry: ['One member makes the team on the website and the others join it', 'Members may be from different batches, but all from the same zone', 'The team leader takes the quiz for the team and handles submissions and communication'],
    limit: 'No fixed limit. The top 8 teams after Round 2 reach the final',
    rounds: [
      { name: 'Round 1: The business quiz', lines: ['An online quiz on business basics, finance, economics, management, markets, entrepreneurship and current business news', 'The team leader takes it for the team, within the time given', 'The teams that qualify go to Round 2'] },
      { name: 'Round 2: The case deck', lines: ['Qualified teams get a business case or problem statement', 'Send a PowerPoint deck of 5 main slides, not counting the cover and the appendix', 'Show the reasoning, the analysis, clear recommendations, how to carry them out and the expected impact', 'The top 8 teams reach the final'] },
      { name: 'Round 3: The grand final', lines: ['8 minutes to present and 5 minutes of questions from the judges', 'Present with the deck you submitted', 'Every member of a finalist team should be present'] },
    ],
    winner: 'The judges’ marks in the grand final decide the winner, the runner-up and the second runner-up.',
    rules: ['2 to 4 members, from any batch but the same zone', 'One registered team leader takes the quiz for the team', 'The deck has 5 main slides, not counting the cover and the appendix', 'All work must be original and made by the team. No plagiarism or false data', 'Keep to every deadline and instruction', 'Only the top 8 teams of Round 2 reach the final', 'The decision of the judges and the organising committee is final'],
    out: ['Breaking the eligibility or team rules', 'Copied or misrepresented work', 'Missing a deadline', 'False information at registration or later', 'Misconduct or unfair practice'],
    scoring: { by: 'judges', need: 3, marks: [['Understanding of the problem and the key issues', 15], ['Analytical depth and supporting evidence', 20], ['Strategic thinking and quality of recommendations', 20], ['Feasibility and implementation', 15], ['Innovation and creativity', 10], ['Presentation and communication', 20]] },
    tie: 'The higher mark in “Strategic thinking and quality of recommendations” wins, then the higher mark in “Analytical depth and supporting evidence”. The judges and the organising committee decide after that.',
    channel: 'The NOVA ’26 WhatsApp group and the MS Teams meeting',
    needs: ['Stable internet', 'A laptop, desktop or phone', 'A working camera and microphone', 'Access to the MS Teams meeting'],
    trouble: 'If the connection drops, join again at once. Report a lasting problem to the organisers in the MS Teams chat or on WhatsApp. Check your device and internet before the event.',
    resources: [['MS Teams meeting', 'Briefing and the final', 'Available'], ['Registration form', 'Participant details and decks', 'Available'], ['Timekeeper', 'Presentation time', 'Available'], ['WhatsApp group', 'Talking to participants', 'Ready'], ['Volunteer (1)', 'Help with the quiz and submissions', 'Required'], ['Rules document', 'The guidelines', 'Available'], ['Quiz platform (DBE OS)', 'Round 1', 'Required']],
    open: ['The time of each round', 'The volunteer', 'The final is called in-person in one place and online in another', 'The registration deadline: 23 December is a proposal'],
    notes: ['The team leader is the main contact for all official communication'],
    own: {
      schedule: '- **Round 1, the quiz:** 25 December 2026\n- **Round 2, the deck:** due 26 December 2026\n- **Round 3, the final:** 29 December 2026\n- **Time:** To be announced\n- **Duration of the final:** 3 to 4 hours\n- **Mode:** Online\n- **Platform:** DBE OS for the quiz, MS Teams for the final',
    },
  },
  {
    title: 'Esports', category: 'Games', team: [1, 4], closes: 27, date: '2026-12-28', endDate: '2026-12-29', start: '10:00', end: '14:00', venue: 'Chess.com and BGMI custom rooms, with MS Teams', points: [100, 60, 40],
    about: 'Two games on two separate days: Chess and BGMI. Chess is played alone on Chess.com. BGMI is played in squads of four on Erangel.',
    tagline: 'BGMI or Chess. Pick your battle.',
    objective: 'Test strategy, quick decisions and sportsmanship in Chess, and squad play, aim and positioning in BGMI.',
    skills: 'Strategic thinking, analysis, decision making, time management, reflexes, squad communication and map strategy',
    when: ['Chess: 29 December is preferred, 26 December is the other choice. About 1.5 to 2 hours', 'BGMI: date to be announced', 'Chess and BGMI are on two separate days'],
    entry: ['Chess: make a team of one on the website', 'Chess: join the [IIMB BBA DBE Chess Club](https://www.chess.com/club/iimb-bba-dbe-chess-club/join) on Chess.com before 11:59 PM the day before the event, and use the same Chess.com ID everywhere', 'BGMI: one member makes the squad and the other three join it. Share your in-game IDs'],
    limit: 'Chess: no fixed cap (150 to 200 only if the call needs it). BGMI: 8 squads of 4',
    rounds: [
      { name: 'Chess', lines: ['Swiss system, 6 rounds, 5 minutes and 2 seconds added for each move (5+2 Blitz)', 'Chess.com makes the pairings', 'The link is shared on WhatsApp and in the MS Teams chat 30 to 60 minutes before the start', 'After a game, stay on the tournament page. Do not click “New Game”', 'The standings after 6 rounds decide the ranks, after a fair play check'] },
      { name: 'BGMI', lines: ['Erangel, in a custom room for 8 squads', 'The Room ID and password are shared 15 minutes before the match', 'The last squad standing (Chicken Dinner) wins'] },
    ],
    winner: 'Each game has its own winner, runner-up and second runner-up.',
    rules: ['Chess is individual. No engines, books, second devices or outside help', 'Use the same Chess.com ID for registration, the club and the tournament', 'Join the MS Teams call and the Chess.com lobby on time. Late entry may not be allowed after Round 1 starts', 'Keep the camera on for the opening briefing and the closing photo', 'BGMI: play only with your registered in-game ID', 'BGMI: join the custom room in the time given', 'No emulators, hacks, plugins or modded apps', 'No teaming up with other squads and no feeding', 'Respect your opponents. The organisers’ decision is final'],
    out: ['A Chess.com fair play flag or account closure, or use of an engine', 'Cheating of any kind', 'Playing on an unregistered account or ID', 'Teaming up with another squad', 'Abuse in chat or voice', 'BGMI: not in the custom room before the match starts'],
    scoring: { by: 'score', rows: [['Chess', 'Points after 6 Swiss rounds on Chess.com'], ['BGMI', 'Last squad standing']], decider: '' },
    tie: 'Chess: Chess.com’s own tie-breaks. BGMI: survival time in the last match, then total finish points (kills).',
    channel: 'The NOVA ’26 WhatsApp group and the MS Teams meeting (Discord may be used for BGMI)',
    needs: ['Stable internet', 'Chess: an active Chess.com account in the club, and any laptop, desktop or phone', 'BGMI: a phone that runs the game well, with the latest version and the Erangel map downloaded', 'A camera and microphone for the Chess briefing and the group photo'],
    trouble: 'Chess: if the connection drops, join again at once and report lasting problems in the MS Teams chat or on WhatsApp. BGMI: a player who disconnects is handled by the game, with no restart for one player. A crash of the whole room may lead to a restart, as the event heads decide.',
    resources: [['Chess.com club', 'Hosting the Chess tournament', 'Available'], ['Chess.com tournament setup', '6 round Swiss', 'Set up on the day'], ['MS Teams meeting', 'Briefing and help', 'Required'], ['Registration form', 'Chess.com IDs and BGMI rosters', 'Required'], ['BGMI custom room cards', 'Matches for 8 squads', 'TBD'], ['Volunteer (1)', 'Lobby and chat help', 'Required'], ['WhatsApp group or Discord', 'Links, room IDs and updates', 'Ready']],
    open: ['Chess event heads: Shivam Pokar, and a second head TBD. BGMI event heads: TBD', 'The Chess date (29 December preferred) and the BGMI date', 'Does each game give its own points, or is there one ranking? TBD'],
    notes: ['The Chess club is student led. All pairings and standings are made by Chess.com', 'Event heads and the support volunteer do not play'],
    own: {
      schedule: '- **Chess:** 29 December 2026 is preferred (26 December is the other choice), about 1.5 to 2 hours\n- **BGMI:** To be announced\n- **Chess and BGMI are on two separate days**\n- **Mode:** Online\n- **Platform:** Chess.com and BGMI custom rooms, with MS Teams',
    },
  },
  {
    title: 'Venture Vault', category: 'Business', team: [2, 4], zoneTeams: 1, date: '2026-12-29', start: '10:00', end: '12:00', venue: 'MS Teams', points: [150, 100, 50],
    about: 'A startup pitch competition with one team from each zone. Build a business idea that solves a real problem, send your presentation a day before, then pitch it live to the judges. A fresh idea and a running startup are both welcome.',
    tagline: 'Pitch Big. Build Bold.',
    objective: 'Encourage students to become entrepreneurs by turning their ideas into realistic and workable business plans.',
    skills: 'Entrepreneurship, founder thinking, creativity, problem solving and communication',
    when: ['One day before the pitch: The PPT and the PDF are due', 'Pitch day: Live pitches, about 2 hours'],
    entry: ['Teams register through their ZR. The operations team collects the registration data', 'Everyone in the team must be from the same zone', 'The first complete team of each zone plays. Later teams are on the waiting list and move up if it leaves, so a zone should agree on its team before registering', 'Say if it is an idea or a running startup'],
    limit: '8 teams: one from each zone',
    rounds: [
      { name: 'Round 1: Idea submission', lines: ['Send one PPT and one PDF of the idea, one day before the pitch', 'No team is dropped in this round'] },
      { name: 'Round 2: Live pitch', lines: ['Every team pitches live on MS Teams and answers the judges’ questions', 'The pitch deck has at most 9 pages', '7 minutes to pitch and 8 minutes for questions from the judges'] },
    ],
    winner: 'The teams are ranked by the marks of all the judges after the live pitches. The highest total wins.',
    rules: ['Only one team from each zone takes part', 'Register the names of all members. If a registered member does not attend, the team cannot take part', 'Send the PPT and the PDF on time, one day before the pitch', 'Pitch live in the MS Teams meeting at the given time', 'Ideas and running startups get the same marking', 'Do not share anything you need to keep secret'],
    out: ['Sending the Round 1 files late', 'A registered member does not attend', 'More than one team playing for the same zone', 'Pitching someone else’s business as your own'],
    scoring: { by: 'judges', need: 3, marks: [['Creativity and originality of the idea', 30], ['Realistic and workable business plan', 25], ['Solves a genuine problem', 20], ['Communication and delivery of the pitch', 15], ['Answers to the judges', 10]] },
    channel: 'Through the ZRs',
    needs: ['Stable internet for every member who presents', 'Working sound and camera for the presenters', 'The PPT and the PDF saved and ready to share on screen'],
    trouble: 'Tell the operations team through your ZR at once. A team that drops out during its pitch may come back and continue from where it stopped, if the judges agree.',
    resources: [['MS Teams meeting', 'The live pitches', 'TBD'], ['Submission folder or form', 'Collect the PPT and PDF files', 'TBD'], ['External judges', 'At least three: founders, investors or mentors', 'TBD'], ['Score sheet', 'The marks of each judge', 'On the website']],
    open: ['The date and time: 29 December, 10:00 AM to 12:00 PM is a proposal', 'The marks of each criterion: the criteria are from the team document, the numbers are a proposal', '7 minutes to pitch and 8 for questions: a proposal', 'MS Teams link: TBD', 'Names of the external judges: TBD'],
    notes: ['One event head also leads Judgement. Someone else should handle the score sheet of this event, so that nobody can question it.', 'Nobody may promise investment on behalf of the fest.'],
  },
  {
    title: 'Hackathon', category: 'Technology', team: [2, 4], zoneTeams: 1, closes: 25, date: '2026-12-26', endDate: '2026-12-28', start: '18:00', end: '12:30', venue: 'MS Teams', points: [150, 100, 50],
    about: 'One team from each zone, five problem statements and 24 hours. Choose one problem, build something useful with AI, then show it live to the judges. Beginners are welcome, and no-code tools are allowed.',
    tagline: '24 hours, one AI idea and a lot of chai.',
    objective: 'Let students build a working AI solution to a real problem in one day.',
    skills: 'Problem solving, building with AI, teamwork and clear thinking',
    when: ['25 December, 11:59 PM: Registration closes', '26 December, 6:00 PM: Opening. All five problem statements are released together', '26 December, 9:00 PM: Each team says which problem it has chosen', '27 December, 11:00 AM: Help desk', '27 December, 6:00 PM: Submissions close', '27 December, night: Links are checked and sent to the judges', '28 December, 11:00 AM to 12:30 PM: Live final'],
    entry: ['One member makes the team on the website and the others join it', 'Everyone in the team must be from the same zone', 'The first complete team of each zone plays. Later teams are on the waiting list and move up if it leaves, so a zone should agree on its team before registering'],
    limit: '8 teams: one from each zone',
    rounds: [
      { name: 'Build', lines: ['Choose one of the five problem statements by 9:00 PM on 26 December. The choice cannot be changed after that', 'More than one zone may choose the same problem', 'Build a working project in 24 hours', 'Any language, AI model or no-code tool is fine', 'Use free tools. Nobody needs to pay for anything'] },
      { name: 'Submit', lines: ['One submission from each zone, by 6:00 PM on 27 December', 'Send the project link, the code or the no-code project, and a demo video of at most 3 minutes', 'Add a short note: the problem chosen, how AI is used, and which tools were used'] },
      { name: 'Live final', lines: ['The order is drawn by lot', 'Each team gets 5 minutes to show the project and 3 minutes for questions from the judges', 'Show the version that was submitted. If the live demo fails, the submitted video is played'] },
    ],
    winner: 'The highest average score from the judges in the live final wins.',
    rules: ['Building starts only after the problem statements are released', 'AI must do a real job in the project', 'AI coding tools are allowed. Say which ones were used', 'Open source code and templates are allowed if they are named', 'Do not use anyone’s private data', 'Never put passwords or API keys in the code', 'No changes after 6:00 PM on 27 December'],
    out: ['A project built before the event', 'Copied work shown as your own', 'A demo video that shows something the project cannot do'],
    scoring: { by: 'judges', need: 3, marks: [['Does it work, and how well is it built?', 30], ['Use of AI', 25], ['Usefulness for the chosen problem', 20], ['New idea', 15], ['Demo and answers to the judges', 10]] },
    needs: ['A laptop', 'Stable internet', 'A GitHub account or a no-code tool account', 'A working microphone and screen sharing for the live final'],
    trouble: 'Upload early. If the submission form fails for everyone, the deadline moves for everyone.',
    resources: [['External judges', 'Three with a technical background, free on 28 December from 11:00 AM to 12:30 PM', 'TBD'], ['Five problem statements', 'About equally hard, and kept secret until the start', 'TBD'], ['Help desk', 'People who can answer questions over the 24 hours', 'TBD'], ['Submission form', 'Collect links and videos', 'TBD'], ['Timekeeper', 'Keep each team to 5 and 3 minutes in the final', 'TBD']],
    open: ['The five problem statements: TBD', 'Names of the external judges: TBD', 'Who sits at the help desk at night: TBD', 'Check that the final does not clash with the classes of Batch 1 and Batch 3: TBD'],
    notes: ['Nobody has to stay awake for 24 hours. Teams should plan their sleep.', 'Building overlaps with Reverse Feud and Ad War on 27 December, and the final with Esports and Big Bull trading on 28 December.'],
  },
]

const bullets = (lines: string[]) => lines.map((line) => `- ${line}`).join('\n')
const table = (rows: (string | number)[][]) => [rows[0], rows[0].map(() => '---'), ...rows.slice(1)].map((row) => `| ${row.join(' | ')} |`).join('\n')
const clock = (time: string) => { const [h, m] = time.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
const day = (date: string) => `${Number(date.slice(8))} December 2026`
const size = (team?: [number, number]) => (!team ? 'Individual' : team[0] === team[1] ? `Teams of ${team[0]}` : `Teams of ${team[0]} to ${team[1]}`)

const HOURS: Record<string, string> = { 'Ad War': '24 hours to make the video. Judging starts after that', 'Big Bull': 'Two market days, 6 hours 15 minutes each', Hackathon: '24 hours to build, then a live final of 90 minutes' }
const duration = (p: Plan) => {
  const mins = [p.start, p.end].map((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)))
  const total = mins[1] - mins[0]
  return HOURS[p.title] ?? `${Math.floor(total / 60)} hours${total % 60 ? ` ${total % 60} minutes` : ''}`
}

export function proposedSections(p: Plan): Record<SectionKey, string> {
  const judged = p.scoring.by === 'judges'
  const made: Record<SectionKey, string> = {
    overview: `**Tagline:** ${p.tagline}\n\n**Description:** ${p.about}\n\n**Objective:** ${p.objective}\n\n**Event type:** ${size(p.team)}\n\n**Skills tested:** ${p.skills}`,
    schedule: `- **Date:** ${day(p.date)}${p.endDate ? ` to ${day(p.endDate)}` : ''}\n- **Time:** ${clock(p.start)} to ${clock(p.end)} IST\n- **Duration:** ${duration(p)}\n- **Mode:** Online\n- **Platform:** ${p.venue}\n\n### Plan\n\n${bullets(p.when)}`,
    participation: `**Eligibility:** BBA DBE students of IIM Bangalore who are registered on the Nova website with their IIMB email\n\n**Team composition:** ${size(p.team)}. ${p.zoneTeams || p.sameZone ? 'Everyone in a team is from the same zone. Any batch.' : p.team ? 'Members can be from any batch and any zone.' : 'Any batch and any zone.'}\n\n**Maximum participants:** ${p.limit}\n\n**Registration closes:** ${p.closes ?? LAST_DAY} December 2026, 11:59 PM\n\n**Registration process:**\n\n${bullets(p.entry)}`,
    structure: `**Number of rounds:** ${p.rounds.length}\n\n${[...p.rounds, ...(p.format ?? [])].map((r) => `### ${r.name}\n\n${bullets(r.lines)}`).join('\n\n')}\n\n### Winner selection\n\n${p.winner}`,
    rules: `${p.rules.map((rule, i) => `${i + 1}. ${rule}`).join('\n')}\n\n**Disqualification criteria:**\n\n${bullets(p.out)}\n\n**Additional instructions:** Be respectful. Report a problem to the event heads on the same day. The decision of the ${judged ? 'judges' : 'organisers'} is final.`,
    judging: p.scoring.by === 'judges'
      ? `${table([['Evaluation criteria', 'Marks'], ...p.scoring.marks, ['Total', p.scoring.marks.reduce((sum, [, marks]) => sum + marks, 0)]])}\n\n**Judging method:** Only external judges give marks. No student scores another student. Judges see the name of the team and an entry number (E01, E02 and so on). A judge who knows a team says so, and does not mark it. Every judge fills a separate sheet, and the average is the final score. Sheets are locked before the results are added up.\n\n**Tie-breaking criteria:** ${p.tie ?? `The higher mark in “${p.scoring.marks[0][0]}”, the heaviest criterion, wins. If that is also equal, the win is shared and both get the position.`}`
      : `${table([['What counts', 'How'], ...p.scoring.rows])}\n\n**Judging method:** The score decides. There are no judges’ marks. Two people check the final score sheet before it is locked.\n\n**Tie-breaking criteria:** ${p.tie ?? `The higher ${p.scoring.decider} wins. If that is also equal, the win is shared and both get the position.`}`,
    points: p.points ? `**Winner selection:** ${p.winner}\n\n${table([['Position', 'Points'], ['Winner', p.points[0]], ['Runner-up', p.points[1]], ['Second runner-up', p.points[2]]])}\n\nResults are announced only after the final approval.` : `**Winner selection:** ${p.winner}\n\n**Points:** None.`,
    online: `**Platform:** ${p.venue}\n\n**Technical requirements:**\n\n${bullets(p.needs)}\n\n**Communication channel:** ${p.channel ?? 'TBD (an event group or a Teams channel)'}\n\n**Technical difficulties:** ${p.trouble}`,
    resources: table([['Resource or requirement', 'Purpose', 'Availability'], ...p.resources]),
    additional: `**Pending decisions:**\n\n${bullets(p.open)}\n\n**To confirm:** The times, team size, limits${judged ? ', marks' : ''} and rules on these pages are a proposal. The event heads should check and correct them.\n\n**Other information:**\n\n${bullets(p.notes)}`,
  }
  return { ...made, ...p.own }
}

/** The same plan as columns of the events table. The category is looked up by its name. */
export const proposedEvent = (p: Plan) => ({
  description: p.about, participation_type: p.team ? 'team' : 'individual', team_size_min: p.team?.[0] ?? null, team_size_max: p.team?.[1] ?? null, teams_per_zone: p.zoneTeams ?? null,
  event_date: p.date, end_date: p.endDate ?? null, start_time: p.start, end_time: p.end, deadline: `2026-12-${p.closes ?? LAST_DAY}T23:59:00+05:30`, venue: p.venue, rank_points: p.points ? [...p.points] : null, judges_needed: p.scoring.by === 'judges' ? p.scoring.need : 0,
})
