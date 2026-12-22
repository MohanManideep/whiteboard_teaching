import { board, draw, formula, lesson, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'Fractions made easy',
    description: 'What a fraction means, and how to compare, add, multiply and divide without guessing.',
    lesson: lesson(
      'Fractions made easy',
      [
        board('What is a fraction?', [
          ['You share a pizza with friends. That is all you need to understand fractions.', title('What is a fraction?')],
          ['Here is the pizza, cut into four equal pieces.', draw('d', '<circle id="pizza" cx="200" cy="150" r="100" stroke="black" stroke-width="3" fill="none"/><path d="M200 50 L200 250 M100 150 L300 150" stroke="black" stroke-width="3"/>')],
          ['You take three of them.', draw('d', '<text id="t1" x="165" y="118" font-size="28" fill="green" text-anchor="middle">1</text><text x="235" y="118" font-size="28" fill="green" text-anchor="middle">2</text><text x="165" y="198" font-size="28" fill="green" text-anchor="middle">3</text>')],
          ['We write it like this: three quarters.', formula('f', '\\frac{3}{4}')],
          ['The number below tells how many equal pieces there are. It is the denominator.', write('n1', '- Below: how many equal pieces', 'blue')],
          ['The number on top tells how many you have. It is the numerator.', write('n2', '- On top: how many you have', 'green')],
          ['The important word is equal. Pieces of different sizes do not count as quarters.', point('n1', 'circle')],
        ], ['A cake is cut into 8 equal pieces, and you eat 3. Which fraction is that?', '3/8', ['8/3', '3/5', '5/8'], 'Eight equal pieces go below, and the three that you ate go on top.']),
        board('Same amount, other name', [
          ['Would you rather have one half of the pizza, or two quarters? Think!', title('Same amount, other name')],
          ['It is the same! We only cut more often.', formula('a', '\\frac{1}{2} = \\frac{2}{4} = \\frac{4}{8}')],
          ['Multiply top and bottom by the same number, and the amount stays the same.', write('n1', '- Times the same, top and bottom', 'green')],
          ['It works the other way as well. Divide both by the same number. That is called simplifying.', formula('b', '\\frac{6}{9} = \\frac{6 : 3}{9 : 3} = \\frac{2}{3}', 'black')],
          ['Two thirds is the same as six ninths, only easier to see.', point('b', 'underline')],
          ['But never add the same number to both. That changes the amount!', write('n2', '- Never add the same to both', 'red')],
        ], ['Which fraction is the same as 4/6?', '2/3', ['3/5', '4/8', '6/8'], 'Divide top and bottom by two.']),
        board('Adding and subtracting', [
          ['Two apples plus three apples is five apples. And two apples plus three pears? You cannot say it in one word.', title('Adding fractions')],
          ['It is the same with fractions. With the same number below, just add the tops.', formula('a', '\\frac{1}{5} + \\frac{2}{5} = \\frac{3}{5}', 'green')],
          ['The five stays, because it is only the name of the pieces.', point('a', 'circle')],
          ['With different numbers below, first make the pieces equal. Try a half plus a third.', formula('b', '\\frac{1}{2} + \\frac{1}{3}', 'black')],
          ['Which number is in both tables, of two and of three? Six!', formula('c', '= \\frac{3}{6} + \\frac{2}{6}', 'blue')],
          ['And now it is easy: five sixths.', formula('d', '= \\frac{5}{6}', 'green')],
          ['Subtracting works in exactly the same way.', write('n1', '- First the same number below')],
        ], ['What is 1/4 + 1/2?', '3/4', ['2/6', '1/6', '2/4'], 'One half is two quarters. One quarter plus two quarters is three quarters.']),
        board('Multiplying and dividing', [
          ['Surprise: multiplying fractions is easier than adding them.', title('Multiply and divide')],
          ['Of a half pizza, you take a half. That is a quarter.', formula('a', '\\frac{1}{2} \\cdot \\frac{1}{2} = \\frac{1}{4}', 'black')],
          ['So: top times top, bottom times bottom.', formula('b', '\\frac{2}{3} \\cdot \\frac{4}{5} = \\frac{8}{15}')],
          ['And dividing? Ask how often something fits. How often does a quarter fit into two pizzas? Eight times!', formula('c', '2 : \\frac{1}{4} = 8', 'black')],
          ['That is two times four. So we turn the second fraction over, and multiply.', formula('d', '\\frac{2}{3} : \\frac{4}{5} = \\frac{2}{3} \\cdot \\frac{5}{4} = \\frac{10}{12} = \\frac{5}{6}', 'green')],
          ['Only the second one is turned over, never the first.', write('n1', '- Divide: turn the second one over', 'red')],
          ['Say it once out loud: turn over the second, and multiply.', point('n1', 'circle')],
        ], ['What is 1/2 divided by 1/4?', '2', ['1/8', '1/2', '4'], 'One quarter fits into one half exactly two times.']),
        board('Common mistakes', [
          ['Let us look at the traps, so you do not fall into them.', title('Common mistakes')],
          ['Trap one: adding top and bottom. A half plus a half would then be two quarters, so again a half. That cannot be!', formula('a', '\\frac{1}{2} + \\frac{1}{2} \\ne \\frac{2}{4}', 'red')],
          ['Trap two: thinking that an eighth is more than a quarter, because eight is more than four.', formula('b', '\\frac{1}{8} < \\frac{1}{4}', 'blue')],
          ['More people at the table means smaller pieces for everyone.', write('n1', '- More pieces: smaller pieces')],
          ['Trap three: forgetting to simplify at the end.', formula('c', '\\frac{4}{8} = \\frac{1}{2}', 'green')],
          ['And a check that always helps: is my answer larger or smaller than one half? Does that fit?', write('n2', '- Check: more or less than 1/2?', 'green')],
          ['With that question, you will find most mistakes yourself.', point('n2', 'tick', 'green')],
        ], ['Which is larger?', '1/3', ['1/5', '1/8', '1/10'], 'With the same number on top, fewer pieces means larger pieces.']),
      ],
      ['The bottom counts the equal pieces, the top counts the ones you have.', 'Multiply or divide top and bottom by the same number, and the amount stays the same.', 'To add, first make the bottoms equal.', 'Multiply straight across. To divide, turn the second one over and multiply.'],
      [
        ['What is 2/7 + 3/7?', '5/7', ['5/14', '6/7', '6/49'], 'The pieces have the same size, so just add the tops.'],
        ['Simplify 10/15.', '2/3', ['1/5', '5/10', '3/2'], 'Divide top and bottom by five.'],
        ['What is 3/4 of 20?', '15', ['12', '5', '16'], 'One quarter of twenty is five, and three times five is fifteen.'],
        ['What is 1/2 + 1/5?', '7/10', ['2/7', '1/7', '2/10'], 'Five tenths plus two tenths is seven tenths.'],
      ],
    ),
    deeper: [
      board('Going deeper: decimals and percent', [
        ['Fractions, decimals and percent are three languages for the same thing.', title('Three languages')],
        ['A fraction is also a division. Three quarters is three divided by four.', formula('a', '\\frac{3}{4} = 3 : 4 = 0.75')],
        ['Percent means out of one hundred. So move the point by two places.', formula('b', '0.75 = 75\\%', 'green')],
        ['Some never end. One third is zero point three three three, forever.', formula('c', '\\frac{1}{3} = 0.333\\ldots', 'black')],
        ['When does it end? When the bottom, fully simplified, is built only from twos and fives, because ten is two times five.', write('n1', '- Ends: only 2s and 5s below', 'blue')],
        ['Eight is two times two times two, so one eighth ends. Six has a three inside, so one sixth does not.', formula('d', '\\frac{1}{8} = 0.125, \\quad \\frac{1}{6} = 0.1666\\ldots', 'black')],
        ['So keep the fraction as long as you can. It is exact.', point('a', 'circle')],
      ], ['Which one ends as a decimal?', '3/20', ['1/7', '2/3', '5/6'], 'Twenty is two times two times five, only twos and fives, so it ends: 0.15.']),
    ],
    answers: [
      [['why do we need a common denominator', 'why the same denominator', 'why can I not just add the bottoms'], ['The number below is the size of the pieces. You can only count pieces together when they have the same size.', 'So first cut them into equal pieces, and then add.']],
      [['why do we flip the second fraction', 'why turn over when dividing', 'why do we flip when dividing'], ['Dividing by one quarter asks how many quarters fit. In each whole, four fit, so you multiply by four.', 'And four is exactly one quarter turned over.']],
      [['what is an improper fraction', 'what is a mixed number'], ['When the top is larger than the bottom, you have more than one whole, like seven quarters.', 'You can write it as a mixed number: one whole and three quarters.']],
      [['how do I find a common denominator', 'how to find the common denominator'], ['Go through the table of the larger number until the smaller one fits, too.', 'For four and six: six does not fit, but twelve does. So use twelve.']],
      [['how do I turn a fraction into percent', 'fraction to percent'], ['Divide the top by the bottom, and multiply by one hundred.', 'Three divided by four is 0.75, so that is seventy-five percent.']],
      [['why can the bottom not be zero', 'why can we not divide by zero'], ['You cannot cut something into zero pieces.', 'And no number, multiplied by zero, gives you back what you had. So it has no meaning.']],
    ],
  },
]
export default topics
