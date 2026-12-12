'use client'

import { useRef, useState } from 'react'
import { RegisterNowButton } from './RegisterNowButton'

type Question = { ask: string; right: number; options: { text: string; reply: string }[] }

const questions: Question[] = [
  {
    ask: 'The Statistics CLA was open all week and closes at 10:30 pm. When does a DBE student start it?',
    right: 1,
    options: [
      { text: 'On day one, calmly', reply: 'Outlier. You have been removed from the sample.' },
      { text: '10:13 pm, full confidence', reply: 'Correct. Seventeen minutes is plenty.' },
      { text: 'After finishing all the lectures', reply: 'Lovely idea. You are still on week 2.' },
      { text: 'Wait, there was a CLA?', reply: 'Honest answer. Still zero.' },
    ],
  },
  {
    ask: 'Your Statistics term exam is tomorrow. Null hypothesis: you will pass. What do you do?',
    right: 0,
    options: [
      { text: 'Fail to reject it and sleep', reply: 'Correct. Never reject the one thing on your side.' },
      { text: 'Reject it at 5% significance', reply: 'Careful, the exam may reject you back.' },
      { text: 'Learn all of Bayes tonight', reply: 'P(Bayes by morning | it is 2 am) is very small.' },
      { text: 'Ask for a larger sample of marks', reply: 'Request noted. Request rejected.' },
    ],
  },
  {
    ask: 'You got 9 in Statistics. Your friend got 91. What do you tell your parents?',
    right: 2,
    options: [
      { text: 'The truth', reply: 'Brave. Wrong, but brave.' },
      { text: 'That correlation is not causation', reply: 'They will now cause something.' },
      { text: 'That the two of you averaged 50', reply: 'Correct. Finally, a use for the mean.' },
      { text: 'The median instead', reply: 'With two people that is also 50. Nice try.' },
    ],
  },
  {
    ask: 'Last one. What is P(good week | you register for Nova)?',
    right: 3,
    options: [
      { text: '0.05', reply: 'You just typed the only number you remember.' },
      { text: 'Need the z-table', reply: 'Put the table down. It is a fest.' },
      { text: 'Will solve it after this CLA', reply: 'You said that about the last CLA.' },
      { text: '1', reply: 'Correct. No working needed.' },
    ],
  },
]

const verdict = (score: number) =>
  score === questions.length ? 'Full marks in Statistics. Are you the TA?'
    : score >= 2 ? 'You passed Statistics. Take a screenshot before anyone rechecks.'
    : 'Statistics wins again. The good news is that Nova has no pass marks.'

export function NoticeBoard({ signedIn }: { signedIn: boolean }) {
  const [at, setAt] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const ask = useRef<HTMLParagraphElement>(null)
  const question = questions[at]
  const done = !question

  const pick = (i: number) => {
    if (picked !== null) return
    setPicked(i)
    if (i === question.right) setScore(score + 1)
  }
  const go = (to: number) => {
    setAt(to)
    setPicked(null)
    if (to === 0) setScore(0)
    ask.current?.focus({ preventScroll: true })
  }

  return (
    <section className="board">
      <div className="board-paper">
        <div className="board-head">
          <h2>This week&apos;s CLA</h2>
          <span>{done ? 'Submitted' : `Question ${at + 1} of ${questions.length}`}</span>
        </div>
        <p ref={ask} tabIndex={-1} className="board-ask">{done ? verdict(score) : question.ask}</p>
        {done ? (
          <p className="board-score">{score}<small> out of {questions.length}</small></p>
        ) : (
          <div className="board-options" role="group" aria-label="Answers">
            {question.options.map((option, i) => (
              <button key={option.text} type="button" aria-pressed={picked === i} aria-disabled={picked !== null} data-right={picked !== null && i === question.right} onClick={() => pick(i)}>
                <i aria-hidden="true">{'ABCD'[i]}</i>
                {option.text}
              </button>
            ))}
          </div>
        )}
        <div className="board-foot">
          <p aria-live="polite">{done ? 'Re-attempts are free here. Enjoy that.' : picked === null ? 'Not graded. Breathe.' : question.options[picked].reply}</p>
          {done ? <button type="button" onClick={() => go(0)}>Try again</button>
            : picked !== null && <button type="button" onClick={() => go(at + 1)}>{at + 1 === questions.length ? 'Submit CLA' : 'Next question'}</button>}
        </div>
      </div>
      <div className="board-side">
        <h2>{signedIn ? 'You are in' : 'Registration is open'}</h2>
        <p>{signedIn ? 'Pick your events from your page.' : 'Everything runs online, so you can join from anywhere you attend lectures. Yes, bed counts.'}</p>
        <RegisterNowButton signedIn={signedIn} />
      </div>
    </section>
  )
}
