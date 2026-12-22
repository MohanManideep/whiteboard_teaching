import { board, draw, formula, lesson, point, title, write, type ReadyTopic } from './kit'

const dots = (() => {
  let s = ''
  for (let r = 0; r < 5; r++) for (let c = 0; c < 20; c++) if (r || c) s += `<circle cx="${20 + c * 19}" cy="${60 + r * 30}" r="3.5" stroke="black" stroke-width="1.5" fill="none"/>`
  return s
})()

const topics: ReadyTopic[] = [
  {
    title: "Bayes' theorem",
    description: 'A medical test, a surprising answer, and the formula behind it.',
    lesson: lesson(
      "Bayes' theorem",
      [
        board('A scary test result', [
          ['Imagine this. You take a test for a rare disease, and it comes back positive. Should you panic?', title('A scary test result')],
          ['Here is what we know. One person in a hundred has the disease.', write('n1', '- Sick: 1 in 100')],
          ['If you are sick, the test finds it nine times out of ten.', write('n2', '- Test finds 90% of the sick', 'green')],
          ['But if you are healthy, it is still wrong nine times in a hundred. A false alarm.', write('n3', '- False alarm: 9% of healthy', 'red')],
          ['So how likely is it that you are really sick? Most people say ninety percent. Even many doctors did, when they were asked.', write('n4', 'Are you sick? 90%?', 'blue')],
          ['The true answer is about nine percent. Let us see why.', point('n4', 'circle')],
        ]),
        board('Count people instead', [
          ['The trick is to stop thinking in percent, and count people. Take one thousand of them.', title('Count 1000 people')],
          ['One in a hundred is sick. So that is ten people. The other nine hundred ninety are healthy.', draw('d', '<text x="200" y="26" font-size="22" text-anchor="middle">1000 people</text><path d="M170 36 L90 74 M230 36 L310 74" stroke="black" stroke-width="2.5" marker-end="url(#arrow)"/><text id="sick" x="86" y="102" font-size="22" text-anchor="middle" fill="green">10 sick</text><text id="well" x="312" y="102" font-size="22" text-anchor="middle">990 healthy</text>')],
          ['Of the ten sick people, the test finds nine.', draw('d', '<path d="M86 114 L86 166" stroke="green" stroke-width="2.5" marker-end="url(#arrow)"/><text id="tp" x="86" y="194" font-size="22" text-anchor="middle" fill="green">9 positive</text>')],
          ['Of the healthy ones, nine percent get a false alarm. That is about eighty-nine people!', draw('d', '<path d="M312 114 L312 166" stroke="red" stroke-width="2.5" marker-end="url(#arrow)"/><text id="fp" x="312" y="194" font-size="22" text-anchor="middle" fill="red">89 positive</text>')],
          ['So ninety-eight people get a positive result, and only nine of them are really sick.', draw('d', '<path d="M90 206 L176 250 M308 206 L224 250" stroke="black" stroke-width="2"/><text id="all" x="200" y="280" font-size="23" text-anchor="middle" fill="blue">9 of 98 = 9%</text>')],
          ['The false alarms win, simply because there are so many healthy people.', point('d.fp', 'circle')],
        ], ['Why is the chance of being sick so low, even after a positive test?', 'Healthy people are so many that false alarms outnumber true ones', ['The test never works', 'Sick people are not tested', 'Percentages cannot be trusted'], 'A small share of a very large group is still a lot of people.']),
        board('The formula', [
          ['Now let us write down what we just did. This is Bayes’ theorem.', title("Bayes' theorem")],
          ['The chance of A, now that we have seen B.', formula('f', 'P(A \\mid B) = \\frac{P(B \\mid A) \\, P(A)}{P(B)}')],
          ['P of A is what you believed before. It is called the prior. For us, one percent.', write('n1', '- Prior: what you believed before', 'blue')],
          ['P of B given A says how well the evidence fits. For us, ninety percent.', write('n2', '- Likelihood: how well it fits', 'green')],
          ['And below is how often you see this evidence at all, sick or not.', write('n3', '- Below: all positive tests', 'red')],
          ['Put the numbers in, and out comes nine percent, just like when we counted.', formula('g', '\\frac{0.9 \\cdot 0.01}{0.098} \\approx 0.09', 'black')],
          ['This new belief is called the posterior. Old belief, plus evidence, gives new belief.', point('g', 'circle')],
        ], ['What is the prior?', 'What you believed before seeing the evidence', ['The result of the test', 'The final answer', 'The error of the test'], 'Prior means before. The evidence then moves it to the posterior.']),
        board('Change your mind step by step', [
          ['And now the best part. You can use it again and again.', title('Update again')],
          ['After one positive test, you are at nine percent. That is your new prior.', draw('d', `${dots}<circle id="one" cx="20" cy="60" r="7" stroke="red" fill="red"/><text x="200" y="28" font-size="20" text-anchor="middle">before: 1 in 100</text>`)],
          ['Take a second, independent test. If it is positive too, you jump to about fifty percent.', write('n1', '- 1 positive: 9%')],
          ['That is a coin flip, already five times more than before.', write('n2', '- 2 positive: about 50%', 'blue')],
          ['And a third one takes you to about ninety-one percent.', write('n3', '- 3 positive: about 91%', 'red')],
          ['So evidence moves you step by step. Not blindly, and not stubbornly.', point('n3', 'arrow')],
          ['Spam filters work this way, and so do doctors, and detectives. Now you can, too.', write('n4', 'Strong claims need strong evidence', 'green')],
        ]),
      ],
      ['When something is rare, most positive tests can be false alarms.', 'Counting people is easier than juggling percentages.', 'Prior plus evidence gives the posterior.', 'Each new piece of evidence updates your belief again.'],
      [
        ['A disease affects 1 in 1000. The test finds every case, and 1% of healthy people get a false alarm. You test positive. How likely are you sick?', 'About 9%', ['99%', '50%', '1%'], 'Of a thousand people, one is truly sick and about ten get false alarms. One in eleven is about nine percent.'],
        ['What does P(A | B) mean?', 'The chance of A when B is known to be true', ['The chance of A and B together', 'A divided by B', 'The chance of B when A is true'], 'The bar means given: we already know B.'],
        ['The prior is what you believe...', 'before the evidence', ['after the evidence', 'instead of the evidence', 'without ever changing it'], 'Prior comes before, posterior after.'],
        ['Which mistake is called ignoring the base rate?', 'Forgetting how rare something is to begin with', ['Using too many tests', 'Rounding numbers', 'Counting people twice'], 'If you forget the starting rate, a positive test looks far more certain than it is.'],
      ],
    ),
  },
]
export default topics
