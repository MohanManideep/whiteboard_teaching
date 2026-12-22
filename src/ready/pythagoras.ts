import { board, draw, formula, lesson, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'The Pythagorean theorem',
    description: 'What it says, why it is true, and how to use it.',
    lesson: lesson(
      'The Pythagorean theorem',
      [
        board('The shortcut', [
          ['You want to cross a park. You can walk around two sides, or cut straight across. How much shorter is the shortcut?', title('How long is the shortcut?')],
          ['Here is the park. This way it is four, and up here it is three.', draw('d', '<path id="tri" d="M70 240 L310 240 L310 60 Z" stroke="black" stroke-width="3" fill="none"/><text id="four" x="190" y="270" font-size="24" text-anchor="middle">4</text><text id="three" x="332" y="156" font-size="24" text-anchor="middle">3</text>')],
          ['This corner is a right angle, a perfect square corner. That is important!', draw('d', '<path id="right" d="M288 240 L288 218 L310 218" stroke="red" stroke-width="2.5" fill="none"/>')],
          ['The long side, across from the right angle, has a special name: the hypotenuse.', draw('d', '<text id="hyp" x="168" y="134" font-size="24" text-anchor="middle" fill="blue">c = ?</text>')],
          ['It is always the longest side.', write('n1', '- Hypotenuse: longest side', 'blue')],
          ['And we want to know how long it is.', point('d.hyp', 'circle')],
        ]),
        board('Three squares', [
          ['More than two thousand years ago, people found something surprising.', title('Three squares')],
          ['Build a square on each of the short sides, and one on the long side.', draw('d', '<path id="t" d="M160 180 L240 180 L240 120 Z" stroke="black" stroke-width="3" fill="none"/><rect id="sa" x="160" y="180" width="80" height="80" stroke="green" stroke-width="2.5" fill="none"/><text x="200" y="228" font-size="22" text-anchor="middle" fill="green">16</text><rect id="sb" x="240" y="120" width="60" height="60" stroke="red" stroke-width="2.5" fill="none"/><text x="270" y="158" font-size="22" text-anchor="middle" fill="red">9</text>')],
          ['The big square on the long side holds exactly as much as the two small ones together.', draw('d', '<path id="sc" d="M160 180 L240 120 L180 40 L100 100 Z" stroke="blue" stroke-width="2.5" fill="none"/><text x="170" y="118" font-size="22" text-anchor="middle" fill="blue">25</text>')],
          ['Sixteen and nine is twenty-five. Always, for every triangle with a right angle.', formula('f', 'a^2 + b^2 = c^2')],
          ['Here a and b are the short sides, and c is always the hypotenuse.', point('f', 'circle')],
          ['So our shortcut, squared, is twenty-five. And which number times itself is twenty-five? Five!', formula('g', 'c = \\sqrt{25} = 5', 'green')],
          ['Walking around is seven, and the shortcut is only five.'],
        ], ['In $a^2 + b^2 = c^2$, which side is c?', 'The side across from the right angle', ['The shortest side', 'Any side you like', 'The bottom side'], 'c is the hypotenuse, the longest side, and it always lies across from the right angle.']),
        board('Why it is true', [
          ['But why? Do not just believe me. Here is a beautiful proof with almost no calculation.', title('Why is it true?')],
          ['Take a big square, and put four copies of the triangle in its corners.', draw('d', '<rect id="big" x="90" y="30" width="220" height="220" stroke="black" stroke-width="3" fill="none"/><path d="M90 130 L190 250 M190 250 L310 150 M310 150 L210 30 M210 30 L90 130" stroke="black" stroke-width="2.5"/>')],
          ['The hole in the middle is a tilted square. Its side is c, so its area is c squared.', draw('d', '<text id="hole" x="200" y="148" font-size="26" text-anchor="middle" fill="blue">c²</text>')],
          ['Now slide the same four triangles together into two rectangles, inside the same big square.', write('n1', '- Same box, same 4 triangles')],
          ['Now the empty space is two squares: one with side a, and one with side b.', write('n2', '- Other way: gaps a² and b²', 'red')],
          ['Same box, same triangles, so the empty space must be the same too. And that is the theorem!', formula('f', 'c^2 = a^2 + b^2', 'green')],
          ['Only moving pieces around. Lovely, isn’t it?', point('f', 'tick', 'green')],
        ]),
        board('Use it', [
          ['Now you try to think along. A ladder is ten metres long, and its foot is six metres from the wall.', title('How high does the ladder reach?')],
          ['The wall, the floor and the ladder make a right triangle.', draw('d', '<path id="wall" d="M300 40 L300 250 L110 250" stroke="black" stroke-width="3" fill="none"/><path id="ladder" d="M130 250 L300 50" stroke="blue" stroke-width="4"/><text x="196" y="138" font-size="22" text-anchor="middle" fill="blue">10</text><text x="214" y="278" font-size="22" text-anchor="middle">6</text><text id="h" x="326" y="156" font-size="22" text-anchor="middle" fill="red">?</text>')],
          ['Careful! The ladder is the long side here, so it is c. That is the classic mistake.', point('d.ladder', 'arrow')],
          ['Six squared plus the height squared is ten squared.', formula('a', '6^2 + h^2 = 10^2', 'black')],
          ['Take the thirty-six away from one hundred.', formula('b', 'h^2 = 100 - 36 = 64', 'black')],
          ['And the root of sixty-four is eight. The ladder reaches eight metres high.', formula('c', 'h = 8', 'green')],
          ['Know two sides, and you can always find the third.', point('c', 'circle', 'green')],
        ], ['The short sides are 5 and 12. How long is the hypotenuse?', '13', ['17', '7', '169'], 'Twenty-five plus one hundred forty-four is one hundred sixty-nine, and its root is thirteen.']),
        board('Common mistakes', [
          ['Let me show you the mistakes that cost the most points in exams.', title('Common mistakes')],
          ['First: using it without a right angle. No square corner, no Pythagoras.', write('m1', '- Only with a right angle', 'red')],
          ['Second: taking the wrong side as c. It is always the one across from the right angle.', write('m2', '- c is across from the right angle', 'red')],
          ['Third: adding first and squaring later. That gives something else.', formula('m3', '3^2 + 4^2 = 25 \\quad \\text{but} \\quad (3+4)^2 = 49', 'black')],
          ['And last: forgetting the root at the end. Twenty-five is the square, five is the side.', write('m4', '- Do not forget the root', 'red')],
          ['A quick test: c must be longer than each short side, but shorter than both together.', write('t', '- Test: c is longest, but less than a + b', 'green')],
          ['That test takes two seconds, and it catches almost every slip.', point('t', 'circle', 'green')],
        ], ['The short sides are 5 and 12. How long is the hypotenuse?', '13', ['17', '169', '7'], 'Twenty-five plus one hundred forty-four is one hundred sixty-nine, and its root is thirteen.']),
      ],
      ['In a right triangle, $a^2 + b^2 = c^2$.', 'c is the hypotenuse, the longest side, across from the right angle.', 'It works only when there is a right angle.', 'If you know two sides, you can find the third.'],
      [
        ['The short sides are 6 and 8. How long is the hypotenuse?', '10', ['14', '48', '100'], 'Thirty-six plus sixty-four is one hundred, and its root is ten.'],
        ['When does the theorem work?', 'Only in triangles with a right angle', ['In every triangle', 'Only when all sides are equal', 'Only with whole numbers'], 'Without the right angle, the squares no longer add up.'],
        ['The hypotenuse is 5 and one side is 3. How long is the other side?', '4', ['2', '8', '5.8'], 'Twenty-five minus nine is sixteen, and its root is four.'],
        ['Which three sides make a right triangle?', '5, 12, 13', ['4, 5, 6', '2, 3, 4', '6, 7, 8'], 'Twenty-five plus one hundred forty-four is one hundred sixty-nine, which is thirteen squared.'],
      ],
    ),
    deeper: [
      board('Going deeper: the distance between two points', [
        ['This theorem hides in every map and every computer game. Here is how.', title('Distance between two points')],
        ['Take two points. One at one, two. The other at four, six.', write('n1', '- From (1, 2) to (4, 6)')],
        ['Going across, that is three steps. Going up, it is four.', formula('a', '4 - 1 = 3, \\quad 6 - 2 = 4', 'black')],
        ['Across and up meet at a right angle. So the straight way is the hypotenuse.', formula('b', 'd = \\sqrt{3^2 + 4^2} = 5', 'green')],
        ['In general, it looks like this.', formula('f', 'd = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}')],
        ['It looks long, but it is only Pythagoras in disguise.', point('f', 'circle')],
      ], ['How far is it from (0, 0) to (6, 8)?', '10', ['14', '7', '100'], 'Thirty-six plus sixty-four is one hundred, and its root is ten.']),
      board('Going deeper: is it a right angle?', [
        ['It also works backwards, and builders use this every day.', title('Testing a corner')],
        ['If the three sides fit the formula, the corner must be a right angle.', write('n1', '- Fits the formula: right angle', 'green')],
        ['Take a rope with sides three, four and five.', formula('a', '9 + 16 = 25', 'green')],
        ['It fits, so the corner is perfectly square.', point('a', 'tick', 'green')],
        ['With four, five and six it does not fit. Sixteen and twenty-five is forty-one, not thirty-six.', formula('b', '16 + 25 = 41 \\ne 36', 'red')],
        ['The two short sides give more than c squared, so this corner is smaller than a right angle.', write('n2', '- a² + b² larger: a sharp angle')],
        ['Whole numbers that fit are called Pythagorean triples: three four five, five twelve thirteen, eight fifteen seventeen.', write('n3', '- 3 4 5, 5 12 13, 8 15 17', 'blue')],
      ]),
    ],
    answers: [
      [['why is it true', 'why does it work', 'why does the pythagorean theorem work', 'prove it', 'what is the proof'], ['Put four copies of the triangle into a big square. The hole in the middle is a tilted square with area c squared.', 'Slide the same four triangles together, and the empty space becomes two squares: a squared and b squared.', 'Same box, same triangles, so the empty space is the same. That is why a squared plus b squared equals c squared.']],
      [['does it work for all triangles', 'does it work for every triangle', 'does it work without a right angle'], ['No, it works only for triangles with a right angle.', 'If the angle is smaller, a squared plus b squared is more than c squared. If it is larger, it is less.']],
      [['give me an example', 'another example', 'example please'], ['A television is eighty centimetres wide and sixty centimetres high. How long is the diagonal?', 'Eighty squared is 6400 and sixty squared is 3600. Together that is 10000.', 'The root of 10000 is one hundred, so the diagonal is one hundred centimetres.']],
      [['where do we use it in real life', 'what is it used for', 'why do we need it'], ['Builders use it to check that a corner is square, and phones use it to measure distances on a map.', 'Whenever you know two sides of a right triangle, it gives you the third.']],
      [['who was Pythagoras', 'who invented the theorem'], ['Pythagoras was a Greek thinker who lived about 2500 years ago.', 'But the rule is older: clay tablets show that people in Babylon knew it more than a thousand years before him.']],
    ],
  },
]
export default topics
