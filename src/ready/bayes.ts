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
        board('A second example: spam', [
          ['Let us do the whole thing once more, with something from your own inbox.', title('Example: is it spam?')],
          ['Say twenty of every hundred e-mails are spam. That is our prior.', write('n1', '- Before: 20 in 100 are spam', 'blue')],
          ['The word winner is in half of all spam mails. That is ten of the twenty.', write('n2', '- Spam with "winner": 10', 'red')],
          ['But it is also in five of every hundred good mails. That is four of the eighty.', write('n3', '- Good mail with "winner": 4', 'green')],
          ['So fourteen mails have the word, and ten of them are spam.', formula('f', '\\frac{10}{10 + 4} \\approx 71\\%')],
          ['One single word took us from twenty percent to about seventy-one.', point('f', 'circle')],
          ['The recipe is always the same: count both groups, then see what share is the one you care about.', write('n4', '- Count both groups, then compare')],
        ], ['In the spam example, why is the answer not simply 50%?', 'Good mails can have the word too', ['The word is always spam', 'There are more spam mails', 'The filter is broken'], 'Fifty percent of spam has the word, but we asked the other way round: how many mails with the word are spam.']),
        board('Common mistakes', [
          ['Three mistakes happen again and again. If you know them, you are ahead of most people.', title('Common mistakes')],
          ['The first one: mixing up the direction. Sick people test positive is not the same as positive people are sick.', write('m1', '- Mixing up A given B and B given A', 'red')],
          ['Think of it like this. Every whale is a big animal, but not every big animal is a whale.', write('m2', '- Whales are big, not all big is whale')],
          ['The second one: forgetting how rare the thing is. That is called the base rate.', write('m3', '- Forgetting the base rate', 'red')],
          ['And the third one: starting from zero or from one hundred percent. Then no evidence can ever change your mind.', write('m4', '- Being 0% or 100% sure at the start', 'red')],
          ['Before you trust a scary number, ask: how many are there in both groups?', point('m3', 'circle')],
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
    deeper: [
      board('Going deeper: where the formula comes from', [
        ['Where does the formula come from? It takes only two lines.', title('Where it comes from')],
        ['Ask: how often do A and B happen together? You can count it in two ways.', write('n1', '- A and B together, counted twice')],
        ['First see B, and then A.', formula('a', 'P(A \\text{ and } B) = P(A|B) \\, P(B)', 'black')],
        ['Or first see A, and then B.', formula('b', 'P(A \\text{ and } B) = P(B|A) \\, P(A)', 'black')],
        ['Both are the same thing, so the right sides are equal.', formula('c', 'P(A|B) \\, P(B) = P(B|A) \\, P(A)')],
        ['Divide by P of B, and there is Bayes’ theorem.', formula('d', 'P(A|B) = \\frac{P(B|A) \\, P(A)}{P(B)}', 'green')],
        ['No new idea at all, only one thing counted in two ways.', point('d', 'circle')],
      ]),
      board('Going deeper: odds', [
        ['Professionals often use a shorter way. They think in odds.', title('The quick way: odds')],
        ['One sick person for every ninety-nine healthy ones. The odds are one to ninety-nine.', formula('a', '1 : 99', 'black')],
        ['The test is right for the sick with ninety percent, and wrong for the healthy with nine. Ninety over nine is ten.', formula('b', '\\frac{90\\%}{9\\%} = 10')],
        ['Now just multiply: ten to ninety-nine.', formula('c', '10 : 99', 'green')],
        ['That is ten out of one hundred nine, about nine percent, exactly as before.', write('n1', '- 10 of 109 is about 9%', 'green')],
        ['The factor ten is called the likelihood ratio. It says how strong the evidence is.', point('b', 'circle')],
      ]),
    ],
    answers: [
      [['where did 98 come from', 'why 98 people', 'where does 98 come from'], ['We counted one thousand people. Nine sick people test positive, and eighty-nine healthy people get a false alarm.', 'Nine plus eighty-nine is ninety-eight positive tests in total.']],
      [['why is the answer not ninety percent', 'why only nine percent', 'why is it so low'], ['The ninety percent tells you how often sick people test positive. You want the opposite: how often positive people are sick.', 'Because so few people are sick, the false alarms from the big healthy group win.']],
      [['what is Bayes theorem used for', 'where is Bayes used in real life', 'why is it useful'], ['It is used wherever evidence changes a belief: medical tests, spam filters, weather forecasts and search for missing ships and planes.', 'The pattern is always the same: old belief, new evidence, new belief.']],
      [['who was Bayes', 'who invented Bayes theorem'], ['Thomas Bayes was an English minister and mathematician in the 1700s.', 'His idea was published in 1763, after his death, and Pierre-Simon Laplace later turned it into the formula we use.']],
      [['what is the posterior', 'what does posterior mean'], ['The posterior is your new belief, after you have seen the evidence.', 'In our example it went from one percent before the test to about nine percent after it.']],
    ],
  },
]
export default topics
