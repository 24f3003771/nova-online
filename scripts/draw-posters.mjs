// Draws the event and category posters into public/posters. Run: node scripts/draw-posters.mjs
// Each poster is 400 by 500. The top 150 stay calm, because the page letters the title there (see EventPoster).
import { mkdirSync, writeFileSync } from 'node:fs'

const INK = '#2A211C', PLUM = '#3B0A2A', PINK = '#D6115E', GOLD = '#FFC414', LEAF = '#1E7A46', CREAM = '#FFF1DC'
const r1 = (n) => Math.round(n * 10) / 10
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const line = (d, stroke, w, extra = '') => `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`
const c = (x, y, r, fill, extra = '') => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${fill}" ${extra}/>`
const oval = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
const box = (x, y, w, h, fill, rx = 0, extra = '') => `<rect x="${r1(x)}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${rx ? `rx="${rx}"` : ''} ${extra}/>`
const g = (t, ...body) => `<g transform="${t}">${body.join('')}</g>`
const num = (x, y, size, fill, text) => `<text x="${x}" y="${r1(y)}" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="${r1(size)}" fill="${fill}" text-anchor="middle">${text}</text>`
const rays = (x, y, n, fill, r = 520) => p(times(n, (i) => {
  const a = (i / n) * 2 * Math.PI, b = a + Math.PI / n
  return `M${x} ${y}L${r1(x + r * Math.cos(a))} ${r1(y + r * Math.sin(a))}L${r1(x + r * Math.cos(b))} ${r1(y + r * Math.sin(b))}Z`
}), fill)
const star = (x, y, n, big, small) => times(n * 2, (i) => {
  const a = (i / n) * Math.PI - Math.PI / 2, r = i % 2 ? small : big
  return `${i ? 'L' : 'M'}${r1(x + r * Math.cos(a))} ${r1(y + r * Math.sin(a))}`
}) + 'Z'
const head = (x, y, s, skin, { long = false, open = false } = {}) => g(`translate(${x} ${y}) scale(${s})`,
  long ? p('M-18 -2C-20 -26 20 -26 18 -2C20 12 20 22 15 27H-15C-20 22 -20 12 -18 -2Z', INK) : '',
  box(-5, 10, 10, 14, skin), c(0, 0, 15, skin), p('M-16 1C-19 -23 19 -23 16 1C11 -6 4 -9 -3 -9C-8 -8 -13 -5 -16 1Z', INK),
  c(-5.5, 2, 1.7, INK), c(5.5, 2, 1.7, INK), open ? p('M-5 6Q0 15 6 6Z', '#7A1230') : line('M-5 7Q0 12 5 7', INK, 1.8))
const coin = (x, y, r = 16) => c(x, y, r, '#B96F00') + c(x, y - 3, r, GOLD) + num(x, y + r * .4 - 3, r * 1.15, '#A35A00', '₹')

const events = {
  'ipl-auction': { bg: '#17246E', art: [
    rays(200, 350, 14, '#1D2E88'),
    // floodlights and the stand
    ...[[52, 1], [348, -1]].map(([x, d]) => p(`M${x - 26} 176L${x + d * 90} 420H${x + d * 270}L${x + 26} 196Z`, '#FFF3C4', 'opacity=".16"') + box(x - 3, 190, 6, 130, '#8FA0D8') + box(x - 30, 164, 60, 34, '#0C1440', 5) + times(6, (i) => c(x - 19 + (i % 3) * 19, 173 + Math.floor(i / 3) * 16, 6, '#FFF3C4'))),
    p('M0 296Q200 250 400 296V400H0Z', '#0C1440'),
    times(78, (i) => {
      const row = i % 3, x = 6 + Math.floor(i / 3) * 15.6 + row * 5
      return c(x, 306 - 26 * (1 - ((x - 200) / 200) ** 2) + row * 16, 5.6, ['#FF5C9A', GOLD, '#8CC9F0', '#FF7A45', '#7DE3C3', '#fff', '#B98B4A'][(i * 5 + row) % 7])
    }),
    p('M0 352Q200 320 400 352V500H0Z', '#2C9A50'), p('M0 400Q200 366 400 400V450Q200 412 0 450Z', '#3BB062'),
    // the player on the auction stage
    oval(200, 448, 112, 26, '#A35A00'), oval(200, 440, 112, 26, GOLD), oval(200, 438, 92, 19, '#FFE08A'),
    g('translate(0 8)', box(174, 358, 23, 72, '#fff', 8), box(205, 358, 23, 72, '#fff', 8), line('M178 378H193M178 396H193M209 378H224M209 396H224', '#C9D2E8', 3),
      p('M168 426H199V436H164Q162 428 168 426ZM205 426H234Q240 428 238 436H205Z', INK),
      line('M262 270L308 192', '#E0B27C', 21), line('M268 262L306 198', '#C98A4B', 3), line('M246 298L262 270', INK, 8),
      p('M166 298C166 276 236 276 236 298L230 368H172Z', PINK), p('M169 330H234L232 344H170Z', GOLD),
      line('M172 300L206 326L246 296M232 298L250 284', '#8A5A3C', 13), c(247, 295, 10, '#fff'), c(255, 281, 10, '#fff'),
      head(201, 254, 1.35, '#8A5A3C'), p('M177 252C174 218 228 218 225 252L234 254V260H176Z', '#A30B47'), line('M186 266H218M190 274H214M196 260V276M208 260V276', '#E9E6DE', 2.4)),
    // bids going up
    ...[[62, 420, -10, '#8CC9F0', '#17246E', '7', '#6F452D'], [336, 416, 9, '#FF7A45', '#fff', '45', '#B98B4A']].map(([x, y, a, fill, ink, n, skin]) =>
      g(`rotate(${a} ${x} ${y})`, line(`M${x} ${y + 60}V${y + 130}`, skin, 20), box(x - 4, y + 26, 8, 34, '#8F5B2E', 3), c(x, y, 34, '#fff'), c(x, y, 29, fill), num(x, y + 11, 31, ink, n), box(x - 14, y + 42, 28, 24, skin, 9))),
    // going, going
    g('translate(140 462) rotate(-28)', line('M20 0H96', '#8F5B2E', 12), box(-22, -36, 44, 72, '#B5652B', 7), box(-27, -42, 54, 15, '#8F5B2E', 5), box(-27, 27, 54, 15, '#8F5B2E', 5), box(-22, -18, 44, 6, GOLD), box(-22, 12, 44, 6, GOLD)),
  ] },

  esports: { bg: '#4A1B78', art: [
    ...[170, 132, 94].map((r, i) => c(200, 310, r, ['#55238A', '#622C9C', '#7238B0'][i])), line('M18 310H58M342 310H382', '#9C62DC', 6),
    // chess board
    p('M72 400H328L400 500H0Z', '#F4E3FF'),
    times(3, (row) => times(8, (i) => {
      if ((row + i) % 2) return ''
      const at = (k, t) => [72 - 72 * t + (256 + 144 * t) * (k / 8), 400 + 100 * t], a = row / 3, b = (row + 1) / 3
      return p(`M${[at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)].map((q) => q.map(r1).join(' ')).join('L')}Z`, '#2B0D4D')
    })),
    // supply drop
    line('M290 214L322 268M368 214L336 268M316 212L326 268M344 212L332 268', '#FFE3A3', 2.4),
    p('M276 214C276 162 382 162 382 214Q368 204 355 214Q342 204 329 214Q316 204 303 214Q290 204 276 214Z', '#FF7A45'), p('M303 214C303 178 318 172 329 172C340 172 355 178 355 214Q342 204 329 214Q316 204 303 214Z', GOLD),
    box(300, 266, 58, 46, '#2E9C9A', 4), box(300, 266, 58, 10, '#1F7472', 4), p('M324 276H334V312H324Z', GOLD), line('M329 322V338M314 322V332M344 322V332', '#C9A0F0', 4),
    // the knight, dressed for a long match
    g('translate(-36 4)', oval(206, 440, 82, 14, '#1B0633', 'opacity=".45"'), box(136, 412, 140, 26, '#E9D3FF', 9), box(150, 394, 112, 22, '#fff', 8),
      p('M160 394C154 338 204 326 196 288L164 310Q142 320 134 300Q128 280 150 264L186 226L190 194L214 216C270 226 276 310 250 394Z', '#fff'),
      p('M214 216C270 226 276 310 250 394H226C250 312 244 250 202 222Z', '#D9B8FA'), line('M150 300L162 294', '#7238B0', 4), c(184, 254, 6, INK), line('M174 240L192 244', INK, 4),
      line('M224 262C232 200 186 192 172 232', INK, 9), c(224, 266, 22, PINK), c(224, 266, 12, '#FF8DB5'), line('M214 284Q196 326 168 318', INK, 5), c(166, 317, 7, PINK)),
    // controller
    g('translate(302 424) rotate(-10)', p('M-60 -24C-84 -20 -92 46 -66 52C-48 54 -42 24 -26 24H26C42 24 48 54 66 52C92 46 84 -20 60 -24Z', GOLD), line('M-40 -10V14M-52 2H-28', INK, 8), c(40, -10, 6, PINK), c(52, 2, 6, '#2E9C9A'), c(28, 2, 6, '#6B2C91'), c(40, 14, 6, '#E0590F'), box(-9, -8, 18, 8, INK, 4)),
  ] },

  'reverse-feud': { bg: '#0F7F7C', art: [
    rays(200, 250, 16, '#15908C'),
    // the board: answers are shown, the question is missing
    box(66, 182, 280, 146, '#A35A00', 6), box(60, 176, 280, 146, GOLD, 6), box(74, 190, 252, 118, '#0B3B52', 3),
    times(15, (i) => c(70 + i * 18.6, 183, 3.6, '#fff') + c(70 + i * 18.6, 315, 3.6, '#fff')),
    ...[[80, 196, 1], [203, 196, 2], [80, 252, 3], [203, 252, 4]].map(([x, y, n]) => n === 2
      ? box(x, y, 117, 50, PINK, 4) + num(x + 58, y + 40, 42, '#fff', '?')
      : box(x, y, 117, 50, '#F4F9FF', 4) + box(x, y, 34, 50, '#8CC9F0', 4) + num(x + 17, y + 34, 24, '#0B3B52', n) + line(`M${x + 46} ${y + 18}h${n === 3 ? 58 : 50}M${x + 46} ${y + 32}h${n === 1 ? 34 : 46}`, '#0B3B52', 5)),
    p('M0 446H400V500H0Z', '#0A5F5D'),
    // two captains, one buzzer
    p('M34 500L46 420C48 388 132 388 134 420L142 500Z', '#FF7A45'), p('M258 500L266 420C268 388 352 388 354 420L366 500Z', '#6B2C91'),
    head(90, 370, 1.7, '#8A5A3C', { open: true }), head(310, 370, 1.7, '#B98B4A', { open: true, long: true }),
    p('M152 500L160 452H240L248 500Z', '#fff'), p('M157 474H243L246 490H154Z', GOLD), oval(200, 452, 46, 12, INK), p('M162 448C162 412 238 412 238 448Q200 462 162 448Z', '#E6246F'), line('M175 432Q185 420 200 421', '#FF9EC2', 5),
    line('M126 424L152 438L180 420', '#8A5A3C', 17), line('M274 424L248 438L222 418', '#B98B4A', 17), line('M164 396L154 380M200 390V370M236 396L246 380', GOLD, 6),
  ] },

  debate: { bg: '#FFC933', art: [
    rays(200, 262, 18, '#FFD75E'),
    p('M0 372C40 350 70 366 100 356C130 340 160 360 200 352C250 342 270 364 310 352C350 342 370 360 400 350V500H0Z', '#F59E1B'),
    // the clock tower, keeping the debate clock
    g('translate(0 26)', p('M200 138L205 160H195Z', '#A35A00'), p('M168 216L200 154L232 216Z', '#1E5B45'), p('M168 216L200 154V216Z', '#2B7A5E'), box(160, 214, 80, 12, '#8F5B2E'), box(164, 226, 72, 68, '#D69A5B'), box(168, 294, 64, 170, '#C2824A'), line('M182 306V460M200 306V460M218 306V460', '#A4673A', 5), box(160, 290, 80, 8, '#8F5B2E'),
      c(200, 260, 28, '#8F5B2E'), c(200, 260, 24, '#FFFDF5'), p('M200 260V236A24 24 0 0 1 224 260Z', '#E6246F'), line('M200 260V242M200 260H214', INK, 4)),
    // two sides
    p('M28 196H128Q138 196 138 206V238Q138 248 128 248H104L112 270L80 248H28Q18 248 18 238V206Q18 196 28 196Z', '#17246E'), line('M36 214H118M36 230H92', '#fff', 6),
    p('M272 196H372Q382 196 382 206V238Q382 248 372 248H320L288 270L296 248H272Q262 248 262 238V206Q262 196 272 196Z', '#A30B47'), line('M282 214H362M282 230H344', '#fff', 6),
    p('M52 444L58 374C60 350 120 350 122 374L128 444Z', '#17246E'), p('M78 356H102L90 384Z', '#fff'), p('M87 360H93L95 384L90 392L85 384Z', GOLD), line('M118 376L146 356L152 326', '#6F452D', 14), c(153, 320, 8, '#6F452D'), head(90, 322, 1.6, '#6F452D', { open: true }),
    p('M272 444L278 374C280 350 340 350 342 374L348 444Z', '#A30B47'), p('M298 356H322L310 384Z', '#fff'), line('M282 376L256 358L248 328', '#B98B4A', 14), c(247, 322, 8, '#B98B4A'), head(310, 322, 1.6, '#B98B4A', { open: true, long: true }),
    ...[90, 310].map((x) => p(`M${x - 64} 424H${x + 64}L${x + 54} 500H${x - 54}Z`, '#5B2310') + box(x - 70, 414, 140, 16, '#8F5B2E', 2) + c(x, 464, 17, GOLD)),
    line('M126 414Q126 396 114 390M274 414Q274 396 286 390', INK, 4), c(112, 388, 6, INK), c(288, 388, 6, INK),
  ] },

  'ad-war': { bg: '#F4511E', art: [
    rays(200, 320, 16, '#FF6A35'), p(star(200, 318, 12, 142, 112), GOLD),
    // the product nobody asked for
    line('M160 336L126 326L130 296M240 336L274 326L270 296', '#D98200', 13), c(130, 292, 10, '#D98200'), c(270, 292, 10, '#D98200'),
    p('M200 262L152 208L186 226L176 172L200 210L224 172L214 226L248 208Z', LEAF), p('M200 262L176 218L198 234L200 198L204 234L226 218Z', '#3BA354'),
    oval(200, 332, 56, 76, '#F59E1B'), line('M152 310L222 404M166 280L242 382M188 262L253 346M248 310L178 404M234 280L158 382M212 262L147 346', '#D98200', 3.5),
    p('M144 304H196V316Q194 336 172 336Q146 336 144 316ZM204 304H256V316Q254 336 228 336Q206 336 204 316Z', INK), line('M194 309H206', INK, 7), line('M154 313H168M214 313H228', '#fff', 5), p('M178 352Q200 380 224 350Q202 360 178 352Z', '#fff'),
    box(148, 410, 104, 16, '#fff', 4), p('M158 426H242L250 500H150Z', PLUM), p('M155 450H245L247 470H153Z', PINK),
    // both sides shouting about it
    ...[['translate(0 0)', '#17246E', '#8A5A3C'], ['translate(400 0) scale(-1 1)', '#6B2C91', '#B98B4A']].map(([t, body, skin]) => g(t,
      line('M6 520L46 458', skin, 24), g('translate(62 430) rotate(-24)', p('M-30 -14L34 -42V42L-30 14Z', '#fff'), oval(34, 0, 12, 42, GOLD), box(-50, -15, 24, 30, body, 5), line('M-18 14L-10 36', body, 11)), line('M118 372L132 358M128 400L146 396', '#fff', 6))),
    g('translate(322 204) rotate(9)', box(-40, -8, 80, 50, INK, 4), g('rotate(-14 -40 -10)', box(-40, -24, 80, 14, '#fff', 2), p('M-34 -24H-18L-26 -10H-40V-12ZM-6 -24H10L2 -10H-14ZM22 -24H38L30 -10H14Z', INK)), p('M-10 6L16 18L-10 30Z', GOLD)),
  ] },

  'case-competition': { bg: '#7FC4EF', art: [
    // the investigation wall
    box(22, 168, 356, 278, '#8F5B2E'), box(32, 178, 336, 262, '#E6B67C'), times(60, (i) => c(44 + ((i * 53) % 314), 190 + ((i * 89) % 236), 1.8, '#C98A4B')),
    line('M82 200L200 300M322 200L200 300M71 334L200 300M336 338L200 300', PINK, 3.5),
    g('rotate(-5 80 224)', box(44, 192, 74, 62, '#fff', 2), line('M56 238L70 222L82 230L104 206', LEAF, 5)), g('rotate(6 322 224)', box(288, 192, 70, 60, '#FFE08A', 2), line('M300 212H344M300 225H336M300 238H326', '#A35A00', 4)),
    g('rotate(4 70 350)', box(40, 326, 62, 62, '#FF9EC2', 2), num(71, 374, 42, '#A30B47', '?')), g('rotate(-5 336 360)', box(304, 330, 64, 56, '#A7E8CF', 2), p('M336 360V342A18 18 0 1 0 354 360Z', LEAF), p('M341 355V337A18 18 0 0 1 359 355Z', PINK)),
    c(82, 198, 6, PINK), c(322, 198, 6, PINK), c(71, 332, 6, PINK), c(336, 336, 6, PINK),
    // the clue, up close
    line('M258 360L322 428', '#5B2310', 30), line('M262 364L318 424', '#8F5B2E', 14), c(200, 300, 92, PLUM), c(200, 300, 78, '#F4FBFF'),
    '<clipPath id="lens"><circle cx="200" cy="300" r="78"/></clipPath><g clip-path="url(#lens)">', box(138, 318, 26, 70, '#8CC9F0'), box(172, 296, 26, 90, '#5796C2'), box(206, 268, 26, 120, GOLD), box(240, 316, 26, 80, '#E6246F'), box(110, 354, 180, 40, '#17246E'), '</g>', line('M142 300L178 276L212 248L250 292', PLUM, 6), p('M262 306L236 296L254 280Z', PLUM), line('M140 270Q150 246 174 234', '#fff', 8),
    // desk and briefcase
    box(0, 446, 400, 54, '#A30B47'), box(0, 446, 400, 10, PINK), line('M84 400V390Q84 380 94 380H122Q132 380 132 390V400', INK, 8), box(48, 398, 120, 78, '#5B2310', 8), box(48, 430, 120, 8, '#3A1408'), box(98, 424, 20, 20, GOLD, 3),
  ] },

  'casomania-1': { bg: '#C2185B', art: [
    rays(200, 330, 16, '#CE2A6B'),
    // the online class
    box(46, 170, 308, 212, PLUM, 16), box(60, 184, 280, 184, '#1E6B57', 6), box(60, 184, 280, 184, 'none', 6, 'stroke="#2C8A70" stroke-width="5"'),
    ...[[84, 40, '#8CC9F0'], [118, 62, '#FF9EC2'], [152, 88, '#FF7A45'], [186, 116, GOLD]].map(([x, h, fill]) => box(x, 340 - h, 24, h, fill, 3)), line('M76 342H222', '#fff', 4),
    line('M84 278L122 256L156 230L204 202', '#fff', 5), p('M218 194L206 218L192 199Z', '#fff'),
    // the one who cracked the case
    p('M238 368C238 318 252 302 282 302C312 302 326 318 326 368Z', '#17246E'), p('M270 302L282 326L294 302Z', '#fff'), p('M279 312H285L288 338L282 346L276 338Z', PINK), line('M252 326L226 300L218 262', '#17246E', 15), c(217, 256, 9, '#B98B4A'), head(282, 266, 1.45, '#B98B4A', { long: true, open: true }),
    p('M20 382H380L396 402Q398 412 386 412H14Q2 412 4 402Z', '#6B1C4F'), box(160, 382, 80, 9, PLUM, 4),
    // desk: books with a graduation cap, and the case itself
    box(0, 446, 400, 54, '#7A0F3A'), box(0, 446, 400, 9, '#FF5C9A'),
    box(34, 450, 128, 24, '#2E9C9A', 4), box(44, 455, 118, 14, '#FFF1DC', 2), box(46, 426, 108, 24, GOLD, 4), box(46, 431, 98, 14, '#FFF1DC', 2), box(38, 402, 118, 24, '#6B2C91', 4), box(48, 407, 108, 14, '#FFF1DC', 2),
    p('M64 372V394Q98 412 132 394V372Z', '#17246E'), p('M98 342L164 366L98 390L32 366Z', '#25358F'), line('M98 366L148 374V398', GOLD, 4), c(148, 402, 6, GOLD),
    line('M280 408V398Q280 386 292 386H324Q336 386 336 398V408', INK, 8), box(238, 406, 140, 78, '#B5652B', 9), box(238, 440, 140, 8, '#7E3417'), box(297, 433, 22, 22, GOLD, 4), coin(214, 476, 17),
  ] },

  'venture-vault': { bg: '#4A0D36', art: [
    rays(206, 320, 16, '#561341'),
    // the door, swung open
    oval(66, 322, 52, 130, '#6F7B8C'), oval(56, 322, 48, 124, '#A9B4C2'), oval(56, 322, 33, 92, '#C9D2DC'), line('M56 270V374M34 296L78 348M78 296L34 348', '#6F7B8C', 7), oval(56, 322, 13, 20, GOLD),
    // the vault
    c(224, 322, 134, '#6F7B8C'), c(224, 322, 124, '#A9B4C2'), times(16, (i) => c(224 + 112 * Math.cos((i * Math.PI) / 8), 322 + 112 * Math.sin((i * Math.PI) / 8), 5.5, '#6F7B8C')), c(224, 322, 98, '#2A0620'), c(224, 322, 86, '#E09600'), c(224, 322, 70, GOLD), c(224, 322, 48, '#FFF3C4'),
    // what was inside
    g('translate(256 292) rotate(34)', p('M-15 74Q0 150 15 74Z', '#FF7A45'), p('M-8 74Q0 116 8 74Z', '#FFF3C4'), p('M-26 34L-54 76L-22 66ZM26 34L54 76L22 66Z', PINK), p('M0 -96C40 -56 38 20 24 72H-24C-38 20 -40 -56 0 -96Z', '#fff'), p('M0 -96C40 -56 38 20 24 72H6C22 10 24 -50 0 -96Z', '#E3D7EA'), p('M0 -96C15 -81 24 -64 28 -46H-28C-24 -64 -15 -81 0 -96Z', PINK), c(0, -12, 19, PLUM), c(0, -12, 13, '#8CC9F0'), line('M-6 -17Q-3 -21 2 -21', '#fff', 3.5), box(-24, 62, 48, 12, PLUM, 3)),
    // money on the floor
    box(0, 462, 400, 38, '#2A0620'), ...[[98, 454], [306, 452], [40, 474], [78, 482], [118, 470], [156, 484], [204, 478], [248, 486], [288, 472], [326, 484], [366, 474]].map(([x, y]) => coin(x, y, 18)),
    line('M366 186V206M356 196H376M128 176V190M121 183H135M380 262V276M373 269H387', GOLD, 4),
  ] },

  'big-bull': { bg: '#0E5A38', art: [
    line('M0 210H400M0 270H400M0 330H400M0 390H400', '#1A6E48', 2.5),
    // a good week
    ...[[28, 384, 46, 0], [70, 352, 50, 1], [112, 366, 34, 0], [154, 312, 60, 1], [246, 282, 62, 1], [288, 296, 36, 0], [330, 226, 70, 1], [372, 192, 62, 1]].map(([x, y, h, up]) => line(`M${x} ${y - 18}V${y + h + 18}`, '#CFF5DD', 3) + box(x - 14, y, 28, h, up ? '#4FD68A' : '#FF5C9A', 3)),
    line('M18 400L104 310L168 326L262 224L352 176', GOLD, 8), p('M378 160L362 196L340 166Z', GOLD),
    // the bull
    p('M44 500C50 416 112 384 200 384C288 384 350 416 356 500Z', '#4A1C0C'),
    p('M152 284C100 288 64 256 70 200C88 238 120 250 164 250Z', '#FFE8B8'), p('M248 284C300 288 336 256 330 200C312 238 280 250 236 250Z', '#FFE8B8'), p('M70 200C72 216 80 230 92 240L84 254C72 240 66 222 70 200ZM330 200C328 216 320 230 308 240L316 254C328 240 334 222 330 200Z', GOLD),
    p('M150 296C122 290 102 300 94 318C116 330 140 328 156 318ZM250 296C278 290 298 300 306 318C284 330 260 328 244 318Z', '#5B2310'), p('M146 303C130 300 116 305 108 316C122 322 138 320 150 314ZM254 303C270 300 284 305 292 316C278 322 262 320 250 314Z', '#E58A6E'),
    p('M144 274C146 236 254 236 256 274L250 362C248 416 232 440 200 440C168 440 152 416 150 362Z', '#7E3417'), p('M172 244Q200 232 228 244Q222 276 200 296Q178 276 172 244Z', '#4A1C0C'),
    c(174, 332, 10, '#fff'), c(226, 332, 10, '#fff'), c(178, 334, 5.5, INK), c(222, 334, 5.5, INK), line('M154 312L186 326M246 312L214 326', INK, 8),
    oval(200, 406, 50, 36, '#E5A488'), oval(180, 398, 8, 10, '#4A1C0C'), oval(220, 398, 8, 10, '#4A1C0C'), line('M182 412C178 446 222 446 218 412', GOLD, 7),
    // dressed for the fest
    times(19, (i) => { const t = i / 18, x = 66 + 268 * t, y = 438 + 46 * Math.sin(Math.PI * t); return c(x, y, 12, i % 2 ? '#FF7A1A' : GOLD) + c(x, y, 5, i % 2 ? '#FF9E45' : '#FFE08A') }),
  ] },

  'directors-cut': { bg: '#57208A', art: [
    rays(200, 330, 16, '#6A2BA0'),
    // a strip of film across the set
    g('translate(200 222) rotate(-8)', box(-250, -36, 500, 72, '#240A3F'), times(24, (i) => box(-246 + i * 21, -31, 11, 9, '#F4E3FF', 2) + box(-246 + i * 21, 22, 11, 9, '#F4E3FF', 2)),
      times(6, (i) => box(-244 + i * 82, -17, 76, 34, ['#FF7A45', '#8CC9F0', GOLD, '#FF5C9A', '#7DE3C3', '#FF7A45'][i], 3))),
    p('M0 436Q200 408 400 436V500H0Z', '#35105A'),
    // the camera
    line('M106 336L58 478M106 336V480M106 336L154 478', '#C9A0F0', 8),
    c(78, 262, 27, INK), c(130, 256, 33, INK), c(78, 262, 17, '#8FA0D8'), c(130, 256, 22, '#8FA0D8'), c(78, 262, 6, INK), c(130, 256, 7, INK),
    p('M150 306L186 284V344L150 324Z', '#8FA0D8'), box(52, 284, 106, 58, PINK, 9), box(52, 284, 106, 15, '#A30B47', 7), box(64, 308, 46, 22, '#FFE08A', 4), c(138, 319, 8, '#FFE08A'),
    // the director calls action
    p('M236 500L246 418C248 386 346 386 348 418L358 500Z', '#2E9C9A'), p('M284 396L298 420L312 396Z', '#fff'),
    head(298, 354, 1.75, '#B98B4A', { open: true }), p('M264 340C258 306 330 294 336 332Q340 344 326 342Q296 332 264 340Z', GOLD), c(304, 309, 5, GOLD),
    p('M276 358L216 326V400L276 376Z', '#FF7A45'), oval(216, 363, 11, 37, '#fff'), oval(216, 363, 6, 27, '#FFD49A'), line('M272 432L246 416L254 384', '#B98B4A', 17),
    line('M200 336L188 326M196 363H180M200 390L188 400', GOLD, 6),
    // the clapperboard
    g('translate(134 456) rotate(-5) scale(.84)', box(-74, -26, 148, 80, INK, 6), box(-74, -26, 148, 18, '#fff', 4), times(5, (i) => p(`M${-68 + i * 30} -8L${-56 + i * 30} -26H${-42 + i * 30}L${-54 + i * 30} -8Z`, INK)),
      g('translate(-70 -28) rotate(-15)', box(-4, -18, 148, 18, '#fff', 4), times(5, (i) => p(`M${2 + i * 30} -18L${14 + i * 30} 0H${28 + i * 30}L${16 + i * 30} -18Z`, INK))), c(-66, -26, 6, GOLD),
      line('M-60 10H6M-60 28H-14', '#C9D2E8', 5), num(42, 36, 38, GOLD, '26')),
  ] },

  hackathon: { bg: '#191C52', art: [
    times(26, (i) => c((i * 67) % 400, 160 + ((i * 41) % 190), i % 3 ? 1.6 : 2.8, '#B9C2FF')),
    // twenty-four hours: half day, half night
    c(200, 304, 138, '#2C3180'), p('M200 176A128 128 0 0 0 200 432Z', '#FFB52E'), p('M200 176A128 128 0 0 1 200 432Z', '#0F1238'),
    times(24, (i) => { const a = (i * Math.PI) / 12, r = i % 6 ? 112 : 102; return line(`M${r1(200 + 120 * Math.sin(a))} ${r1(304 - 120 * Math.cos(a))}L${r1(200 + r * Math.sin(a))} ${r1(304 - r * Math.cos(a))}`, i > 0 && i < 12 ? '#8F98F0' : '#A35A00', i % 6 ? 3 : 6) }),
    c(128, 262, 18, '#FFF3C4'), times(8, (i) => { const a = (i * Math.PI) / 4; return line(`M${r1(128 + 25 * Math.cos(a))} ${r1(262 + 25 * Math.sin(a))}L${r1(128 + 32 * Math.cos(a))} ${r1(262 + 32 * Math.sin(a))}`, '#FFF3C4', 5) }),
    p('M278 238A26 26 0 1 0 292 278A21 21 0 0 1 278 238Z', '#FFF3C4'),
    // a helper made of code
    line('M200 254V230', '#E9E6DE', 6), c(200, 224, 10, PINK), box(162, 326, 76, 60, '#C9D2DC', 10), box(150, 252, 100, 76, '#F4F9FF', 22), box(163, 268, 74, 44, '#0B3B52', 14), c(184, 286, 7, '#7DE3C3'), c(216, 286, 7, '#7DE3C3'), line('M192 298Q200 305 208 298', '#7DE3C3', 4), box(138, 276, 12, 28, '#FF7A45', 4), box(250, 276, 12, 28, '#FF7A45', 4),
    // laptop
    box(0, 462, 400, 38, '#6B2C91'), box(0, 462, 400, 9, '#8E45BC'), box(104, 340, 192, 124, '#C9D2DC', 10), box(114, 350, 172, 104, '#23286E', 4), line('M158 382L138 402L158 422M242 382L262 402L242 422M212 374L188 430', GOLD, 9), p('M80 462H320L332 480H68Z', '#F4F9FF'), box(176, 462, 48, 7, '#8E99A8', 3),
    // tea, the real fuel
    line('M350 406Q342 398 350 390Q358 382 350 374M366 406Q358 398 366 390', '#B9C2FF', 4), p('M334 418H382L376 470H340Z', '#FFE8B8'), p('M336 432H380L376 470H340Z', '#B5652B'),
    box(16, 448, 50, 14, PINK), box(24, 434, 46, 14, GOLD), box(14, 420, 48, 14, '#2E9C9A'),
  ] },
}

// Categories are a family: the same arch under bougainvillea, with one thing standing in it.
const flowers = (x, flip) => g(`translate(${x} 206) scale(${flip} 1)`, ...[[0, 0, 26, LEAF], [34, -4, 20, '#3BA354'], [4, 34, 20, '#3BA354'], [14, 60, 12, LEAF]].map((a) => c(...a)),
  ...[[-4, -8, 9], [14, 6, 10], [32, -8, 8], [46, 4, 7], [-2, 22, 9], [16, 32, 8], [4, 46, 8], [14, 62, 7], [10, 78, 5]].map(([a, b, r], i) => c(a, b, r, i % 3 ? '#F0468F' : PINK) + c(a, b, r * .3, '#FFE08A')))
const arch = (frame, sun, ...thing) => ({ bg: frame, art: [
  box(16, 16, 368, 468, CREAM, 20), box(25, 25, 350, 450, 'none', 14, `stroke="${frame}" stroke-width="3"`),
  p('M76 475V300Q76 278 98 274Q98 242 130 236Q136 206 168 202Q184 188 200 162Q216 188 232 202Q264 206 270 236Q302 242 302 274Q324 278 324 300V475Z', frame),
  p('M90 475V302Q90 288 110 285Q110 252 140 247Q146 216 174 213Q188 202 200 184Q212 202 226 213Q254 216 260 247Q290 252 290 285Q310 288 310 302V475Z', '#fff'),
  c(200, 336, 92, sun), ...thing, box(60, 456, 280, 19, frame), box(48, 470, 304, 15, frame), flowers(76, -1), flowers(324, 1),
] })
const categories = {
  'cat-creative': arch(PINK, '#FFC7DC',
    line('M200 392V446M160 448H240', PLUM, 11), line('M146 322V338C146 406 254 406 254 338V322', PLUM, 9), box(164, 250, 72, 130, GOLD, 36), box(164, 312, 72, 14, PLUM), line('M178 274H222M172 292H228M172 344H228M180 360H220', '#A35A00', 5),
    line('M122 268L108 254M116 296H98M278 268L292 254M284 296H302', PINK, 6), g('translate(280 408) rotate(24)', box(-6, -34, 12, 76, '#6B2C91', 5), box(-8, -46, 16, 16, '#C9D2DC'), p('M-9 -46Q-12 -70 2 -82Q12 -66 9 -46Z', '#FF7A45'))),
  'cat-technology': arch(LEAF, '#BFE9CB',
    line('M200 262V236', PLUM, 6), c(200, 230, 10, PINK), box(156, 366, 88, 100, PLUM, 20), line('M190 390L176 406L190 422M210 390L224 406L210 422', GOLD, 7), line('M160 396L128 412L132 440M240 396L272 382L276 350', PLUM, 13), c(132, 442, 10, GOLD), c(276, 346, 10, GOLD),
    box(138, 260, 124, 94, '#fff', 26, `stroke="${PLUM}" stroke-width="7"`), box(156, 280, 88, 52, '#0B3B52', 16), c(180, 303, 8, '#7DE3C3'), c(220, 303, 8, '#7DE3C3'), line('M190 317Q200 325 210 317', '#7DE3C3', 4), box(120, 290, 16, 34, GOLD, 5), box(264, 290, 16, 34, GOLD, 5)),
  'cat-games': arch('#6B2C91', '#DDC3F2',
    p('M122 456Q122 424 154 424H246Q278 424 278 456Z', PLUM), line('M200 424V316', '#A9B4C2', 13), c(200, 300, 36, PINK), line('M180 292Q186 278 200 276', '#FF9EC2', 6), c(252, 440, 9, GOLD), c(148, 440, 9, '#2E9C9A'),
    g('translate(130 356) rotate(-14)', box(-29, -29, 58, 58, '#fff', 11, `stroke="${PLUM}" stroke-width="5"`), ...[[-13, -13], [13, 13], [0, 0], [13, -13], [-13, 13]].map(([x, y]) => c(x, y, 5, PINK))),
    g('translate(272 350) rotate(12)', box(-27, -38, 54, 76, '#fff', 8, `stroke="${PLUM}" stroke-width="5"`), p('M0 -18C-22 2 -16 16 -3 10L-8 22H8L3 10C16 16 22 2 0 -18Z', PLUM))),
  'cat-business': arch('#C9470A', '#FFD49A',
    line('M200 330V262', LEAF, 8), p('M200 290C170 292 152 274 150 248C180 246 198 264 200 290Z', '#3BA354'), p('M200 274C204 246 224 230 252 232C250 260 230 276 200 274Z', LEAF),
    line('M168 344V332Q168 320 180 320H220Q232 320 232 332V344', PLUM, 9), box(118, 344, 164, 112, '#8F3A0B', 12), p('M118 356Q118 344 130 344H270Q282 344 282 356V388Q200 416 118 388Z', '#B5521A'), box(186, 384, 28, 28, GOLD, 5), coin(122, 440, 19), coin(270, 438, 21)),
  'cat-other': arch('#14807C', '#BDE9E4',
    line('M200 196V240', PLUM, 4), p(star(200, 326, 5, 92, 36), PINK), ...Array.from({ length: 5 }, (_, i) => g(`translate(200 326) rotate(${i * 72})`, p('M0 0V-92L21.2 -29.1Z', '#FF7A45'))), c(200, 326, 15, GOLD), line('M200 392V446M188 392V430M212 392V430', GOLD, 5)),
}

const out = new URL('../public/posters/', import.meta.url)
mkdirSync(out, { recursive: true })
for (const [name, { bg, art }] of Object.entries({ ...events, ...categories })) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="400" height="500">${box(0, 0, 400, 500, bg)}${art.join('')}</svg>`.replace(/ +\/>/g, '/>')
  writeFileSync(new URL(`${name}.svg`, out), svg)
  console.log(name, `${(svg.length / 1024).toFixed(1)} KB`)
}
