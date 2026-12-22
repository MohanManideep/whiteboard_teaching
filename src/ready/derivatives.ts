import { board, draw, formula, lesson, plot, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'What is a derivative?',
    description: 'Speed at one exact moment, and the slope of a curve at one exact point.',
    lesson: lesson(
      'What is a derivative?',
      [
        board('How fast, right now?', [
          ['You drive one hundred kilometres in two hours. How fast were you? Fifty, on average.', title('How fast, right now?')],
          ['But your speedometer did not show fifty all the time. It shows your speed at this very moment.', write('n1', '- Average: 100 km / 2 h = 50', 'black')],
          ['That is the idea of a derivative: not the average, but the change right now.', write('n2', '- Derivative = change right now', 'blue')],
          ['Think of a hill. Here it is steep, further along it is flat. The steepness changes at every step.', plot('g', ['4*sin(x/2)'], [0, 6.2])],
          ['On a straight road, steepness is easy: how much you go up, divided by how much you go along.', formula('s', '\\text{slope} = \\frac{\\text{up}}{\\text{along}}')],
          ['But how do you get the slope of a curve, which bends all the time? Let us find out.', point('s', 'circle')],
        ]),
        board('Zoom in', [
          ['Here is the trick that started calculus: zoom in.', title('The trick: zoom in')],
          ['Take a curve, and pick a point on it.', draw('d', '<path id="curve" d="M30 270 Q200 262 370 30" stroke="blue" stroke-width="3" fill="none"/><circle id="p" cx="170" cy="214" r="6" stroke="red" fill="red"/>')],
          ['Now pick a second point, a little further along, and draw a straight line through both.', draw('d', '<circle id="q" cx="318" cy="105" r="6" stroke="black" fill="black"/><path d="M100 266 L388 53" stroke="black" stroke-width="2"/>')],
          ['The slope of this line is only roughly right. But watch: slide the second point closer and closer.', write('n1', '- Two points: a rough slope')],
          ['In the end, the line just touches the curve at our point. It is called the tangent.', draw('d', '<path id="tan" d="M60 270 L330 133" stroke="red" stroke-width="3"/><text x="344" y="150" font-size="19" fill="red">tangent</text>')],
          ['The slope of that tangent is the derivative at this point.', write('n2', '- Tangent slope = derivative', 'red')],
          ['Even a curve looks straight if you zoom in enough. The Earth is round, and still your street looks flat.', point('d.p', 'circle')],
        ], ['What is the derivative at a point of a curve?', 'The slope of the tangent there', ['The height of the curve there', 'The area under the curve', 'The length of the curve'], 'Zoom in at the point and the curve looks like its tangent line. The slope of that line is the derivative.']),
        board('Do it with numbers', [
          ['Let us do it for real, with x squared, at the point three.', title('Try it: x squared at 3')],
          ['At three, the height is nine.', formula('a', '3^2 = 9', 'black')],
          ['Move a tiny bit, to three point one. The height is nine point six one.', formula('b', '3.1^2 = 9.61', 'black')],
          ['Up zero point six one, along zero point one. That gives a slope of six point one.', formula('c', '\\frac{0.61}{0.1} = 6.1')],
          ['An even smaller step, three point zero one, gives six point zero one.', formula('d', '\\frac{0.0601}{0.01} = 6.01')],
          ['Do you see where this is going? It wants to be exactly six.', write('e', 'Slope at 3 is 6', 'green')],
          ['And six is two times three. That is no accident, and the next lesson shows why.', point('e', 'circle', 'green')],
        ], ['The slope of $x^2$ at 3 is 6. What would you guess it is at 5?', '10', ['5', '25', '7'], 'The slope of x squared is always two times x, so at five it is ten.']),
        board('In symbols', [
          ['Now you can read the famous definition, and it will not scare you.', title('In symbols')],
          ['Take a small step h. See how much the height changes. Divide by h. And let h shrink towards zero.', formula('f', "f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}")],
          ['The top is how much you go up, and the bottom is how much you go along. It is just a slope!', point('f', 'circle')],
          ['We write it with a little dash and say f prime.', write('n1', "- f'(x), say: f prime", 'blue')],
          ['Positive means the curve goes up here.', write('n2', '- Positive: going up', 'green')],
          ['Negative means it goes down.', write('n3', '- Negative: going down', 'red')],
          ['And zero means flat, for example at the top of a hill. That is how we find the best and the worst points.', write('n4', '- Zero: flat')],
        ]),
      ],
      ['A derivative is the rate of change at one exact moment.', 'On a graph, it is the slope of the tangent.', 'You find it by letting a small step shrink towards zero.', 'Positive means going up, negative going down, zero flat.'],
      [
        ['A car’s position is a curve over time. What is its derivative?', 'Its speed at each moment', ['The total distance', 'The time it took', 'The size of the car'], 'The derivative of position tells how quickly position changes, which is speed.'],
        ['At the top of a smooth hill, the derivative is...', '0', ['1', 'The height of the hill', 'As large as possible'], 'At the top the ground is flat for a moment.'],
        ['A curve has a negative derivative. What is it doing?', 'Going down', ['Going up', 'Staying flat', 'It lies below zero'], 'The sign tells the direction, not the height.'],
        ['In the definition, what happens to h?', 'It shrinks towards 0', ['It grows forever', 'It is always 1', 'It equals x'], 'The smaller the step, the closer the line gets to the tangent.'],
      ],
    ),
  },
  {
    title: 'The rules you need',
    description: 'The power rule, constants, sums and the chain rule, each with an example.',
    lesson: lesson(
      'The rules you need',
      [
        board('The power rule', [
          ['Good news: nobody uses that long definition every time. There are shortcuts. This is the best one.', title('The power rule')],
          ['Bring the power down in front, then make the power one smaller.', formula('f', "(x^n)' = n \\, x^{n-1}")],
          ['So for x squared: the two comes down, and the power becomes one. Two x.', formula('a', "(x^2)' = 2x", 'black')],
          ['For x to the fifth: five in front, and power four.', formula('b', "(x^5)' = 5x^4", 'black')],
          ['Plain x has power one. Its derivative is just one, because a straight line has the same slope everywhere.', formula('c', "(x)' = 1", 'black')],
          ['Down in front, one less on top. Say it a few times, and you will never forget it.', point('f', 'circle')],
        ], ['What is the derivative of $x^4$?', '$4x^3$', ['$x^3$', '$4x^4$', '$3x^4$'], 'Bring the four down in front and lower the power to three.']),
        board('Numbers and sums', [
          ['Real problems have several pieces. Luckily, you can take them one at a time.', title('Numbers and sums')],
          ['A plain number never changes, so its derivative is zero.', formula('a', "(7)' = 0")],
          ['A number in front just waits there and multiplies.', formula('b', "(3x^2)' = 3 \\cdot 2x = 6x")],
          ['And with a plus or minus, you do each part on its own.', formula('c', "(x^3 + 3x^2 - 7)' = 3x^2 + 6x", 'black')],
          ['See? The seven simply disappeared. Moving a curve up or down does not change how steep it is.', point('c', 'underline')],
        ], ['What is the derivative of $5x^2 + 4$?', '$10x$', ['$10x + 4$', '$5x$', '$7x$'], 'Five times two x is ten x, and the plain four becomes zero.']),
        board('The chain rule', [
          ['Now a function inside another function, like a box inside a box.', title('The chain rule')],
          ['Here, three x plus one sits inside a square.', formula('a', 'y = (3x + 1)^2', 'black')],
          ['Open the outer box first. Do the power rule, and leave the inside alone.', formula('b', '2(3x + 1)')],
          ['Then multiply by the derivative of the inside, which is three.', formula('c', '2(3x + 1) \\cdot 3', 'red')],
          ['And tidy up. Done!', formula('d', "y' = 6(3x + 1)", 'green')],
          ['Outside first, then times the inside. Forgetting that last step is the most common mistake of all.', point('c', 'circle')],
          ['Think of gears. If one wheel turns twice as fast as the next, and that one three times as fast as the last, you multiply: six times.'],
        ], ['What is the derivative of $(2x)^3$?', '$6(2x)^2$', ['$3(2x)^2$', '$2(2x)^3$', '$6x^2$'], 'The outside gives three times two x squared, and the inside gives another two. Three times two is six.']),
      ],
      ['Power rule: bring the power down, make it one smaller.', 'Plain numbers vanish, and numbers in front stay.', 'Sums are done piece by piece.', 'Chain rule: outside first, times the derivative of the inside.'],
      [
        ['What is the derivative of $x^3$?', '$3x^2$', ['$x^2$', '$3x^3$', '$2x^3$'], 'Three comes down, and the power becomes two.'],
        ['What is the derivative of 12?', '0', ['12', '1', '12x'], 'A constant never changes.'],
        ['What is the derivative of $x^2 + 3x$?', '$2x + 3$', ['$2x + 3x$', '$x + 3$', '$2x$'], 'Do each part by itself: two x, and three.'],
        ['What is the derivative of $(x + 5)^2$?', '$2(x + 5)$', ['$2x$', '$(x + 5)$', '$2(x + 5) \\cdot 5$'], 'The outside gives two times x plus five, and the inside has slope one.'],
      ],
    ),
  },
]
export default topics
