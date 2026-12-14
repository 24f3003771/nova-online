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
  /** The last day to register in December, when it is not the usual one. */
  closes?: number
  date: string; endDate?: string; start: string; end: string
  venue: string
  points: [number, number, number]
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
    title: 'Big Bull', category: 'Business', team: [2, 3], zoneTeams: 2, closes: 25, date: '2026-12-28', endDate: '2026-12-29', start: '09:15', end: '15:30', venue: 'Virtual Trading App 2.0', points: [100, 60, 40],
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
    needs: ['One phone for the team with the free version of Virtual Trading App 2.0 by KavKrish Apps', 'Internet during market hours'],
    trouble: 'If the app stops working for everyone for more than 30 minutes, the organisers decide one common step for all. A problem on one team’s phone does not change the result.',
    resources: [['Virtual Trading App 2.0', 'Free version, to trade with virtual money', 'Free on the Play Store'], ['Microsoft Form', 'Collect the final value and the screenshots of each team', 'Link: TBD'], ['Two people for checking', 'Match the screenshots with the rules', 'TBD']],
    open: ['Check in the app that the free version starts with ₹10,00,000: TBD', 'Check that the app shows the date and time of each purchase: TBD', 'Check that the app works the same on iPhone: TBD', 'Microsoft Form link: TBD', 'Confirm on the NSE holiday list that both days are trading days: TBD'],
    notes: ['Prices in the free version may be about 15 minutes late, which is the same for every team.', '26 and 27 December are a Saturday and a Sunday, when the market is closed.', 'The market closes at 3:30 PM, so trading ends before the Batch 2 classes on both days.'],
  },
  {
    title: 'IPL Auction', category: 'Games', team: [3, 4], date: '2026-12-27', start: '18:30', end: '21:30', venue: 'MS Teams', points: [100, 60, 40],
    about: 'Your team runs a franchise. Bid live against the others, stay inside the purse and build the strongest squad.',
    tagline: 'Build the dream team before the money runs out.',
    objective: 'Test planning, quick maths and nerve in a live auction.',
    skills: 'Strategy, budgeting, cricket knowledge and teamwork',
    when: ['6:30 PM: Rules, purse and franchise draw', '6:45 PM: Auction, first half', '8:00 PM: 10 minute break', '8:10 PM: Auction, second half', '9:10 PM: Teams submit their best eleven', '9:30 PM: Close'],
    entry: ['One member makes the team on the website and the others join it', 'If more than 8 teams register, a 15 minute online cricket quiz on 25 December chooses the 8'],
    limit: '8 franchises in the live auction',
    rounds: [
      { name: 'Qualifier quiz (only if more than 8 teams register)', lines: ['20 questions in 15 minutes. One attempt for each team', 'The 8 highest scores go through. If scores are equal, the faster team goes through'] },
      { name: 'Live auction', lines: ['Every franchise gets a virtual purse of ₹100 crore', 'Players come up in sets: batters, bowlers, all-rounders and wicketkeepers', 'Each player has a base price. The bid closes after the third call', 'Squad of 11 to 15 players, with at most 4 overseas players in the best eleven', 'An unsold player may come back once at the end'] },
    ],
    winner: 'The highest total score out of 100 wins.',
    rules: ['One named bidder speaks for each team. Teams may change the bidder only at the break', 'The auctioneer’s call is final', 'A bid cannot be taken back', 'A team that cannot pay for a bid loses that player and pays a ₹1 crore penalty from its purse', 'Teams may not trade players or agree on bids with each other', 'A team without 11 valid players at the end is not ranked'],
    out: ['Agreeing on bids with another team', 'Disturbing the auction after one warning', 'A member bidding for two teams'],
    scoring: { by: 'score', rows: [['Total rating of the best eleven', '70 points'], ['Balance: enough batters, bowlers, an all-rounder and a wicketkeeper', '20 points'], ['Purse left', '10 points']], decider: 'total rating of the best eleven' },
    needs: ['One device for the bidder with a working microphone', 'A second device for the purse sheet is helpful'],
    trouble: 'If a bidder drops out, another member bids at once. The auction pauses only if the auctioneer drops out.',
    resources: [['Player list with base prices and ratings', 'Ratings are fixed and locked before the auction, and shown only afterwards', 'TBD'], ['Auctioneer', 'Runs the live auction', 'TBD'], ['Purse sheet', 'Shows every team’s money and players live', 'TBD'], ['Slides of the players', 'Shown on screen during bidding', 'TBD']],
    open: ['Second event head: TBD', 'Auctioneer: TBD', 'Where the player ratings come from: TBD'],
    notes: ['The ratings must come from one public source, so that no team can call them unfair.'],
  },
  {
    title: 'Ad War', category: 'Creative and Speaking', team: [2, 4], date: '2026-12-27', start: '14:30', end: '16:30', venue: 'MS Teams', points: [100, 60, 40],
    about: 'You are given an absurd product. Make a short video that makes people want it. The most absurd idea that still sells wins.',
    tagline: 'Sell the thing that nobody ever asked for.',
    objective: 'Let teams turn a silly product into a clever advertisement.',
    skills: 'Creativity, storytelling, video making and persuasion',
    when: ['26 December, 10:00 AM: Products are assigned', '27 December, 10:00 AM: Videos are due', '27 December, 2:30 PM: Videos are played, then judges ask questions', '27 December, 4:30 PM: Close'],
    entry: ['One member makes the team on the website and the others join it'],
    limit: '20 teams. The best 10 videos are shown live.',
    rounds: [
      { name: 'Make the advertisement', lines: ['Each team gets one absurd product by lot. It cannot be exchanged', 'Make a video of 60 to 90 seconds', 'Send a Google Drive link that anyone with the link can open'] },
      { name: 'Live pitch', lines: ['If there are more than 10 videos, the event team checks length, safety and the product, and the judges choose the 10', 'The video is played, then the team gets 2 minutes to pitch and 2 minutes for questions'] },
    ],
    winner: 'The highest average score from the judges wins.',
    rules: ['The assigned product must be the centre of the video', 'All acting, script and editing must be by the team', 'AI tools may help with images, voice or editing. Say in the last frame what was used', 'Use only music and clips that you are allowed to use', 'Do not attack a real person, religion, community or brand', 'Do not do anything dangerous on camera', 'Late videos are not accepted'],
    out: ['A copied advertisement', 'Offensive or unsafe content', 'Using a person’s face or voice without permission'],
    scoring: { by: 'judges', need: 2, marks: [['Absurd and original idea', 40], ['Persuasion: would anyone buy it?', 25], ['Story and humour', 20], ['Video quality and clarity', 15]] },
    needs: ['A phone or camera to record', 'Any video editor', 'A Google Drive link that opens for everyone'],
    trouble: 'The event team keeps a copy of every video and plays it from its own laptop. If a team drops out, its video is still judged and it may pitch at the end.',
    resources: [['List of absurd products', 'One for each team and a few spare', 'TBD'], ['External judges', 'At least two', 'TBD'], ['Submission form', 'Collect the video links', 'TBD']],
    open: ['Names of the external judges: TBD', 'The list of products: TBD'],
    notes: ['Products should be harmless and funny, for example an umbrella for indoor use.'],
  },
  {
    title: 'Reverse Feud', category: 'Games', team: [3, 5], date: '2026-12-27', start: '11:00', end: '13:00', venue: 'MS Teams', points: [100, 60, 40],
    about: 'You see a strange solution. Your team guesses the problem it was meant to solve. Better guesses score more, Family Feud style.',
    tagline: 'Here is the odd solution. What was the problem?',
    objective: 'A quick, funny quiz that rewards sideways thinking.',
    skills: 'Lateral thinking, speed and teamwork',
    when: ['11:00 AM: Rules and one practice question', '11:15 AM: Round 1', '11:55 AM: Semi-finals', '12:30 PM: Final', '1:00 PM: Close'],
    entry: ['One member makes the team on the website and the others join it'],
    limit: '16 teams',
    rounds: [
      { name: 'Round 1', lines: ['All teams see the same 8 solutions and type their answers', '60 seconds for each solution', 'The 4 highest scores go through'] },
      { name: 'Semi-finals', lines: ['Two teams face each other over 4 solutions', 'Teams answer in turns. Three wrong guesses pass the board to the other team'] },
      { name: 'Final', lines: ['The two winners play 5 solutions. The last one counts double', 'The semi-final team with the higher score that did not reach the final is the second runner-up'] },
    ],
    winner: 'The team with the most points in the final wins.',
    rules: ['Every board has several hidden problems. The closest one is worth the most', 'Only the captain’s answer counts', 'The first answer given is the final answer', 'Searching the internet and using AI tools are not allowed', 'The host decides if an answer is close enough, using the answer sheet fixed before the event', 'An objection must be raised before the next question starts'],
    out: ['Looking up answers', 'Taking help from another team', 'Rude answers after one warning'],
    scoring: { by: 'score', rows: [['Best answer on the board', '40 points'], ['Second best answer', '30 points'], ['Third best answer', '20 points'], ['Fourth best answer', '10 points']], decider: 'number of best answers found' },
    needs: ['One device for each member', 'A working microphone for the captain'],
    trouble: 'If the captain drops out, another member answers. If the game platform fails, the host shows the board on slides and scores by hand.',
    resources: [['Question bank', 'At least 25 solutions with ranked answers', 'TBD'], ['Game platform', 'Family Feud style board', 'TBD'], ['Host and scorer', 'Run the game and write the score', 'TBD']],
    open: ['Which Family Feud style platform to use: TBD', 'Host: TBD'],
    notes: ['Example: the solution is “a spoon tied to the ceiling fan”. The teams guess what problem it was meant to fix.'],
  },
  {
    title: 'Case Competition', category: 'Business', team: [3, 4], date: '2026-12-28', start: '17:30', end: '20:30', venue: 'MS Teams', points: [150, 100, 50],
    about: 'A company brings a real business problem. Your team studies it, makes a short deck and presents the answer to the people who live with that problem.',
    tagline: 'One messy business problem. One clear answer.',
    objective: 'Let students solve a live business problem and hear what the industry thinks.',
    skills: 'Problem solving, analysis, business sense and presenting',
    when: ['26 December, 10:00 AM: The case is released', '28 December, 10:00 AM: Decks are due', '28 December, 2:30 PM: The final six are announced', '28 December, 5:30 PM to 8:30 PM: Final presentations'],
    entry: ['One member makes the team on the website and the others join it', 'A student can be in one team only'],
    limit: 'No limit for Round 1. Six teams in the final.',
    rounds: [
      { name: 'Round 1: Deck', lines: ['Read the case and send a PDF deck of at most 8 slides', 'Write the name of the team on the first slide', 'The event team checks only the format. The judges choose the final six'] },
      { name: 'Final: Presentation', lines: ['10 minutes to present and 8 minutes for questions', 'No new slides after the deadline', 'Every member must speak or answer at least once'] },
    ],
    winner: 'The highest average score from the judges in the final wins.',
    rules: ['Name the source of every number', 'AI tools may help with research and writing. The team must be able to explain every line', 'Do not contact the company directly', 'Do not share the case or the company’s data outside the competition', 'Late decks are not accepted', 'A company’s team may not help a participant'],
    out: ['A copied deck', 'Made-up data', 'Sharing confidential material'],
    scoring: { by: 'judges', need: 3, marks: [['Quality of the solution', 35], ['Understanding and analysis of the problem', 25], ['Can it really be done? Cost, time and risk', 20], ['Presentation', 10], ['Answers to questions', 10]] },
    needs: ['A laptop to present from', 'A working camera and microphone', 'PowerPoint, Google Slides or a similar tool'],
    trouble: 'The event team keeps every deck ready to share. A team that drops out may present last. If it cannot come back, it is scored on its deck.',
    resources: [['Company and problem statement', 'The live case', 'TBD'], ['Backup case', 'A public business case, used if no company confirms in time', 'TBD'], ['External judges', 'At least three, from the company if possible', 'TBD'], ['Submission form', 'Collect the decks', 'TBD']],
    open: ['Company: TBD', 'Last day to wait for a company before using the backup case: TBD (22 December is proposed)', 'Cash prize, PPO or PPI: TBD, needs approval from Outreach'],
    notes: ['Do not announce a cash prize, PPO or PPI before Outreach approves it.', 'The final starts 30 minutes after the Batch 2 class on 28 December ends.'],
  },
  {
    title: 'Esports', category: 'Games', team: [1, 4], date: '2026-12-28', start: '10:00', end: '15:30', venue: 'In the game, with MS Teams for updates', points: [100, 60, 40],
    about: 'Three games in one day: Chess, COD and BGMI. Play one or try more. Chess is played alone, COD and BGMI in squads of four.',
    tagline: 'BGMI, COD and Chess. Pick your battle.',
    objective: 'Give every kind of player a fair game.',
    skills: 'Strategy, reflexes, calm and teamwork',
    when: ['10:00 AM to 12:00 PM: Chess', '12:15 PM to 1:45 PM: COD', '2:00 PM to 3:30 PM: BGMI'],
    entry: ['For Chess, make a team of one on the website', 'For COD and BGMI, one member makes the squad and the other three join it', 'Share your in-game name and ID before 25 December'],
    limit: 'Chess 64 players, COD 8 squads, BGMI 16 squads',
    rounds: [
      { name: 'Chess', lines: ['Swiss format, 5 rounds, 5 minutes for each player and 3 seconds added for each move', 'A win is 1 point and a draw is half a point'] },
      { name: 'COD', lines: ['Knockout bracket, best of one, and best of three in the final', 'Custom rooms made by the event team'] },
      { name: 'BGMI', lines: ['Three matches in custom rooms', 'Placement points and 1 point for each finish are added over all the matches'] },
    ],
    winner: 'Each game has its own winner, runner-up and second runner-up.',
    rules: ['Play only with the account shared before the event', 'Mobile devices only for BGMI. No emulators', 'Be in the lobby 10 minutes early. The match starts without late players', 'No help from chess engines or from another person', 'Take a screenshot of every result', 'Keep the chat clean', 'The referee’s decision is final'],
    out: ['Hacks, mods, scripts or chess engines', 'Playing on someone else’s account', 'Agreeing on a result with the opponent', 'Abuse in chat or voice'],
    scoring: { by: 'score', rows: [['Chess', 'Points after 5 rounds'], ['COD', 'Position in the bracket'], ['BGMI', 'Placement points plus finishes']], decider: 'score that decides the rank in that game' },
    needs: ['Chess: any device with a browser', 'COD and BGMI: a device that runs the game well', 'The latest version of the game, downloaded before the day'],
    trouble: 'If the server fails for everyone, the match is played again. If one player drops out, the match goes on. In chess the clock keeps running.',
    resources: [['Referee for each game', 'Run rooms and settle complaints', 'TBD'], ['Custom rooms', 'COD and BGMI matches', 'TBD'], ['Chess platform', 'Swiss tournament with fair play checks', 'TBD']],
    open: ['Both event heads: TBD', 'COD Mobile or another COD title: TBD', 'Does each game give 100, 60 and 40, or is there one combined ranking? TBD', 'Modes and maps for COD and BGMI: TBD'],
    notes: ['The games run one after the other, so a student can play in all three.', 'Big Bull trading is open at the same time. It needs only a few minutes, so a student can do both.'],
  },
  {
    title: 'Venture Vault', category: 'Business', team: [1, 4], date: '2026-12-29', start: '10:00', end: '13:30', venue: 'MS Teams', points: [150, 100, 50],
    about: 'Pitch your business to outside judges. A fresh idea and a running startup are both welcome, in one competition with the same marking.',
    tagline: 'Blazer on top, pyjamas below. Pitch it anyway.',
    objective: 'Give student founders an audience, hard questions and useful advice.',
    skills: 'Business thinking, storytelling, numbers and confidence',
    when: ['27 December, 8:00 PM: Pitch decks are due', '28 December, 6:00 PM: The final eight are announced', '29 December, 10:00 AM to 1:30 PM: Live pitches'],
    entry: ['One member makes the team on the website. Solo founders can make a team of one', 'Say if it is an idea or a running startup'],
    limit: 'No limit for Round 1. Eight teams in the final.',
    rounds: [
      { name: 'Round 1: Deck', lines: ['Send a PDF deck of at most 10 slides: problem, customer, solution, market, how it makes money, competition, team and next steps', 'A running startup adds what it has done so far', 'The judges choose the final eight'] },
      { name: 'Final: Live pitch', lines: ['7 minutes to pitch and 8 minutes for questions', 'Stop when the time is over'] },
    ],
    winner: 'The highest average score from the judges in the final wins.',
    rules: ['Ideas and running startups get the same marking. Revenue alone does not give extra marks', 'At least one founder must be in the team', 'Say clearly which numbers are real and which are estimates', 'AI tools may help with the deck. The team must be able to explain it', 'Do not share anything you need to keep secret. Judges do not sign a confidentiality agreement', 'Late decks are not accepted'],
    out: ['Pitching someone else’s business as your own', 'False numbers', 'An illegal or harmful business'],
    scoring: { by: 'judges', need: 3, marks: [['Problem and solution', 30], ['Market and customer', 25], ['Business model and numbers', 20], ['Can this team do it?', 15], ['Pitch and answers', 10]] },
    needs: ['A laptop to present from', 'A working camera and microphone'],
    trouble: 'The event team keeps every deck ready to share. A team that drops out may pitch last.',
    resources: [['External judges', 'At least three: founders, investors or mentors', 'TBD'], ['Submission form', 'Collect the decks', 'TBD'], ['Timer', 'Shown on screen', 'TBD']],
    open: ['Names of the external judges: TBD', 'Any prize or mentoring for the winners: TBD'],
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
    open: ['The five problem statements: TBD', 'Names of the external judges: TBD', 'Second event head: TBD', 'Who sits at the help desk at night: TBD', 'Check that the final does not clash with the classes of Batch 1 and Batch 3: TBD'],
    notes: ['Nobody has to stay awake for 24 hours. Teams should plan their sleep.', 'Building overlaps with Reverse Feud and Ad War on 27 December, and the final with Esports and Big Bull trading on 28 December.'],
  },
]

const bullets = (lines: string[]) => lines.map((line) => `- ${line}`).join('\n')
const table = (rows: (string | number)[][]) => [rows[0], rows[0].map(() => '---'), ...rows.slice(1)].map((row) => `| ${row.join(' | ')} |`).join('\n')
const clock = (time: string) => { const [h, m] = time.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
const day = (date: string) => `${Number(date.slice(8))} December 2026`
const size = (team?: [number, number]) => (!team ? 'Individual' : team[0] === team[1] ? `Teams of ${team[0]}` : `Teams of ${team[0]} to ${team[1]}`)

const HOURS: Record<string, string> = { 'Big Bull': 'Two market days, 6 hours 15 minutes each', Hackathon: '24 hours to build, then a live final of 90 minutes' }
const duration = (p: Plan) => {
  const mins = [p.start, p.end].map((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)))
  const total = mins[1] - mins[0]
  return HOURS[p.title] ?? `${Math.floor(total / 60)} hours${total % 60 ? ` ${total % 60} minutes` : ''}`
}

export function proposedSections(p: Plan): Record<SectionKey, string> {
  const judged = p.scoring.by === 'judges'
  return {
    overview: `**Tagline:** ${p.tagline}\n\n**Description:** ${p.about}\n\n**Objective:** ${p.objective}\n\n**Event type:** ${size(p.team)}\n\n**Skills tested:** ${p.skills}`,
    schedule: `- **Date:** ${day(p.date)}${p.endDate ? ` to ${day(p.endDate)}` : ''}\n- **Time:** ${clock(p.start)} to ${clock(p.end)} IST\n- **Duration:** ${duration(p)}\n- **Mode:** Online\n- **Platform:** ${p.venue}\n\n### Plan\n\n${bullets(p.when)}`,
    participation: `**Eligibility:** BBA DBE students of IIM Bangalore who are registered on the Nova website with their IIMB email\n\n**Team composition:** ${size(p.team)}. ${p.zoneTeams ? 'Everyone in a team is from the same zone. Any batch.' : p.team ? 'Members can be from any batch and any zone.' : 'Any batch and any zone.'}\n\n**Maximum participants:** ${p.limit}\n\n**Registration closes:** ${p.closes ?? LAST_DAY} December 2026, 11:59 PM\n\n**Registration process:**\n\n${bullets(p.entry)}`,
    structure: `**Number of rounds:** ${p.rounds.length}\n\n${[...p.rounds, ...(p.format ?? [])].map((r) => `### ${r.name}\n\n${bullets(r.lines)}`).join('\n\n')}\n\n### Winner selection\n\n${p.winner}`,
    rules: `${p.rules.map((rule, i) => `${i + 1}. ${rule}`).join('\n')}\n\n**Disqualification criteria:**\n\n${bullets(p.out)}\n\n**Additional instructions:** Be respectful. Report a problem to the event heads on the same day. The decision of the ${judged ? 'judges' : 'organisers'} is final.`,
    judging: p.scoring.by === 'judges'
      ? `${table([['Evaluation criteria', 'Marks'], ...p.scoring.marks, ['Total', p.scoring.marks.reduce((sum, [, marks]) => sum + marks, 0)]])}\n\n**Judging method:** Only external judges give marks. No student scores another student. Judges see the name of the team and an entry number (E01, E02 and so on). A judge who knows a team says so, and does not mark it. Every judge fills a separate sheet, and the average is the final score. Sheets are locked before the results are added up.\n\n**Tie-breaking criteria:** The higher mark in “${p.scoring.marks[0][0]}”, the heaviest criterion, wins. If that is also equal, the win is shared and both get the position.`
      : `${table([['What counts', 'How'], ...p.scoring.rows])}\n\n**Judging method:** The score decides. There are no judges’ marks. Two people check the final score sheet before it is locked.\n\n**Tie-breaking criteria:** The higher ${p.scoring.decider} wins. If that is also equal, the win is shared and both get the position.`,
    points: `**Winner selection:** ${p.winner}\n\n${table([['Position', 'Points'], ['Winner', p.points[0]], ['Runner-up', p.points[1]], ['Second runner-up', p.points[2]]])}\n\nResults are announced only after the final approval.`,
    online: `**Platform:** ${p.venue}\n\n**Technical requirements:**\n\n${bullets(p.needs)}\n\n**Communication channel:** TBD (an event group or a Teams channel)\n\n**Technical difficulties:** ${p.trouble}`,
    resources: table([['Resource or requirement', 'Purpose', 'Availability'], ...p.resources]),
    additional: `**Pending decisions:**\n\n${bullets(p.open)}\n\n**To confirm:** The times, team size, limits${judged ? ', marks' : ''} and rules on these pages are a proposal. The event heads should check and correct them.\n\n**Other information:**\n\n${bullets(p.notes)}`,
  }
}

/** The same plan as columns of the events table. The category is looked up by its name. */
export const proposedEvent = (p: Plan) => ({
  description: p.about, participation_type: p.team ? 'team' : 'individual', team_size_min: p.team?.[0] ?? null, team_size_max: p.team?.[1] ?? null, teams_per_zone: p.zoneTeams ?? null,
  event_date: p.date, end_date: p.endDate ?? null, start_time: p.start, end_time: p.end, deadline: `2026-12-${p.closes ?? LAST_DAY}T23:59:00+05:30`, venue: p.venue, rank_points: [...p.points], judges_needed: p.scoring.by === 'judges' ? p.scoring.need : 0,
})
