import { board, formula, lesson, plot, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'What is machine learning?',
    description: 'How a computer can learn from examples, the three ways to do it, and how to tell if it really works.',
    lesson: lesson(
      'What is machine learning?',
      [
        board('Learning instead of rules', [
          ['How would you explain to a computer what a cat looks like? Four legs? So has a table. Fur? So has a teddy bear.', title('Learning instead of rules')],
          ['Normal programs follow rules that a person wrote down.', write('n1', '- Normal program: people write the rules', 'blue')],
          ['But for cats, nobody can write down all the rules.', point('n1', 'underline')],
          ['So we turn it around. We show the computer thousands of pictures, with the right answer for each.', write('n2', '- Machine learning: show examples', 'green')],
          ['It finds the patterns by itself. That is machine learning: the rules come from the data.', write('n3', '- The computer finds the rules', 'green')],
          ['You learned to recognise a cat in the same way. Nobody gave you a list.', point('n3', 'circle')],
        ], ['What is the big difference from a normal program?', 'The rules come from examples', ['It needs no computer', 'It is never wrong', 'It has no data'], 'In a normal program, a person writes the rules. Here, they are found in the data.']),
        board('Three ways to learn', [
          ['There are three main ways, and you know all three from your own life.', title('Three ways to learn')],
          ['One: with a teacher. Every example comes with the right answer. That is supervised learning.', write('a', '1. Supervised: with answers', 'blue')],
          ['Is this mail spam or not? What does a flat like this cost?', write('a2', '- Spam filter, house prices')],
          ['Two: without answers. The computer sorts things that are alike into groups. That is unsupervised learning.', write('b', '2. Unsupervised: find groups', 'green')],
          ['Like you, sorting a box of buttons, although nobody told you how.', write('b2', '- Groups of similar customers')],
          ['Three: by trying. There are points for good moves. That is reinforcement learning.', write('c', '3. Reinforcement: try and get points', 'red')],
          ['That is how you learned to ride a bike, and how computers learned to win at chess and Go.', write('c2', '- Games, robots')],
          ['Most things you meet every day belong to the first kind.', point('a', 'circle')],
        ], ['A shop wants to find groups of similar customers, and has no answers yet. Which kind fits?', 'Unsupervised learning', ['Supervised learning', 'Reinforcement learning', 'None of them'], 'There are no right answers to learn from, so it has to find the groups by itself.']),
        board('A model you can draw', [
          ['Let us build one ourselves. We want to guess the price of a flat from its size.', title('Example: the price of a flat')],
          ['We know some flats that were sold. Bigger ones cost more, roughly along a line.', plot('g', ['3*x + 20'], [0, 100])],
          ['So our model is just a line, with two numbers in it.', formula('m', '\\text{price} = w \\cdot \\text{size} + b')],
          ['Learning means: turn w and b until the line passes as close to the known flats as possible.', write('n1', '- Learning = find w and b', 'green')],
          ['Say we find three and twenty, in thousands. What does a flat with fifty square metres cost?', formula('c', '3 \\cdot 50 + 20 = 170', 'black')],
          ['About one hundred seventy thousand. The computer never saw that flat, and still has a good guess!', point('c', 'circle', 'green')],
          ['Big models work the same way. They only have millions or billions of numbers instead of two.', write('n2', '- Big models: billions of numbers')],
        ], ['In this example, what does the computer learn?', 'The two numbers w and b', ['The size of the flat', 'The names of the owners', 'How to draw'], 'The numbers are turned until the line fits the examples.']),
        board('Does it really work?', [
          ['Our model is ready. How do we know if it is any good?', title('Does it really work?')],
          ['Never test it with the examples it learned from. That would be like an exam with the questions you practised.', write('n1', '- Do not test with old examples', 'red')],
          ['So split the data. About eighty percent for learning, and twenty percent hidden for the test.', write('n2', '- 80% learn, 20% test', 'green')],
          ['Great in learning, bad in the test? Then it learned by heart. That is overfitting.', write('n3', '- Overfitting: learned by heart', 'red')],
          ['Bad in both? Then the model is too simple. That is underfitting.', write('n4', '- Underfitting: too simple', 'blue')],
          ['The goal is in the middle: simple enough to be general, and rich enough to be right.', point('n2', 'circle')],
        ], ['A model gets 99% on its learning examples and 55% in the test. What is wrong?', 'It overfits', ['It underfits', 'It is perfect', 'The test is useless'], 'It knows its examples by heart, but it did not learn the general pattern.']),
        board('Common mistakes', [
          ['Before you trust a model, look out for these three traps.', title('Common mistakes')],
          ['Trap one: bad data. If a company hired mostly men in the past, the model learns to prefer men.', write('a', '- Unfair data: unfair model', 'red')],
          ['Trap two: the wrong measure. One in a thousand people has a disease. A model that always says healthy is right in 99.9 percent, and completely useless.', write('b', '- 99.9% right can be useless', 'red')],
          ['Trap three: thinking it understands. It finds patterns, and patterns can mislead.', write('c', '- Patterns are not causes', 'red')],
          ['More ice cream is sold when more people drown. But ice cream does not drown anybody. Summer is behind both!', point('c', 'underline')],
          ['So always ask: where did the data come from, and how was it tested?', write('d', '- Ask: which data? which test?', 'green')],
          ['With those two questions, you already know more than most.', point('d', 'tick', 'green')],
        ]),
      ],
      ['In machine learning, the computer finds the rules in examples.', 'There are three ways: supervised, unsupervised and reinforcement learning.', 'Learning means turning numbers until the model fits the examples.', 'Always test with examples that the model has never seen.'],
      [
        ['What is supervised learning?', 'Learning from examples with right answers', ['Learning without any data', 'Sorting things into unknown groups', 'Learning by points in a game'], 'Every example comes with its answer, like exercises with solutions.'],
        ['Why do we keep some data hidden?', 'To test with examples it never saw', ['To save space', 'Because it is wrong', 'To make learning faster'], 'Only new examples show if the model learned the pattern, or just the examples.'],
        ['What is overfitting?', 'The model learned its examples by heart', ['The model is too small', 'There is too much data', 'The computer is too slow'], 'It then fails on anything new.'],
        ['A spam filter learned only from English mails. What will happen with mails in Spanish?', 'It will probably work badly', ['It will work just as well', 'It will translate them', 'It will learn Spanish by itself'], 'A model only knows what its examples showed it.'],
      ],
    ),
    deeper: [
      board('Going deeper: precision and recall', [
        ['How good is a spam filter? One number is not enough. You need two.', title('Precision and recall')],
        ['Say there are fifty spam mails. The filter marks forty mails, and thirty-six of them really are spam.', write('n1', '- 50 spam, 40 marked, 36 right')],
        ['Precision asks: of the marked ones, how many were right?', formula('p', '\\text{precision} = \\frac{36}{40} = 90\\%')],
        ['Recall asks: of all the spam, how much did it find?', formula('r', '\\text{recall} = \\frac{36}{50} = 72\\%', 'green')],
        ['They pull against each other. A stricter filter finds more spam, but also catches good mails.', write('n2', '- Catch more: more false alarms', 'red')],
        ['Which one matters more? For mail, precision: you do not want to lose a job offer. For a cancer test, recall: do not miss anyone.', write('n3', '- Mail: precision. Cancer: recall', 'blue')],
        ['So first ask which mistake is worse. Then choose.', point('n3', 'circle')],
      ], ['A test finds 45 of 50 sick people. What is 45/50?', 'The recall', ['The precision', 'The overfitting', 'The learning rate'], 'Recall is the share of the real cases that were found.']),
    ],
    answers: [
      [['what is the difference between ai and machine learning', 'is machine learning the same as ai'], ['Artificial intelligence is the big goal: machines that do things that seem to need thinking.', 'Machine learning is one way to get there, by learning from examples. It is the most successful one today.']],
      [['what is the difference between machine learning and deep learning', 'what is deep learning'], ['Deep learning is one kind of machine learning. It uses neural networks with many layers.', 'It is strong with pictures, sound and text, but it needs a lot of data and computing power.']],
      [['how much data do I need', 'how many examples does it need'], ['For a simple line, a few dozen examples can be enough. For pictures, it takes thousands or more.', 'Good and varied examples matter more than the plain number.']],
      [['where is machine learning used', 'give me an example', 'what is machine learning used for'], ['You meet it every day: spam filters, film tips, maps that guess your travel time, face unlock and translation.']],
      [['how does chatgpt work', 'how do language models work', 'what is a language model'], ['A language model has read a huge amount of text, and learned to guess which word comes next.', 'Doing that well needs a lot of knowledge about language and the world. But it can still be wrong, and sound very sure.']],
      [['what is training', 'what does training mean'], ['Training is the phase in which the model sees examples and turns its numbers to make fewer mistakes.']],
      [['will ai take our jobs', 'is machine learning dangerous'], ['It will change many jobs, and take over some tasks. How much, nobody can say for sure.', 'The real dangers today are unfair data, blind trust and misuse. That is why it helps to know how it works.']],
    ],
  },
]
export default topics
