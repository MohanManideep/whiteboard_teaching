import { board, draw, formula, lesson, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'What is a black hole?',
    description: 'Gravity so strong that not even light gets out: how it forms, and how we see something invisible.',
    lesson: lesson(
      'What is a black hole?',
      [
        board('No way out', [
          ['Throw a ball up, and it falls back. Throw it faster, and it goes higher. Could you throw it so fast that it never comes back?', title('No way out')],
          ['Yes! From the Earth you need about eleven kilometres per second. That is called the escape speed.', write('n1', '- Earth: 11 km per second to escape', 'blue')],
          ['Now press more and more mass into a small space. Gravity at its edge gets stronger, and you need to be faster.', write('n2', '- More mass, less space: harder to escape')],
          ['At some point, you would have to be faster than light. And nothing is faster than light.', write('n3', '- Black hole: faster than light', 'red')],
          ['So here is what it is: a black hole is a place where gravity is so strong that nothing gets out, not even light.', point('n3', 'circle')],
          ['That is why it is black. It is not really a hole, though. It is a lot of mass in a tiny space.', write('n4', '- Not empty: very much mass in little space')],
        ], ['Why is a black hole black?', 'Light cannot get out of it', ['It is painted by dust', 'It is very cold', 'It is empty inside'], 'We see things by the light that comes from them, and from there, none comes.']),
        board('The parts', [
          ['Let us draw one. There are only a few parts.', title('The parts')],
          ['Here is the edge. It is called the event horizon.', draw('d', '<circle id="horizon" cx="200" cy="150" r="58" stroke="black" stroke-width="4" fill="none"/>')],
          ['It is not a wall. It is simply the line of no return. Cross it, and there is no way back.', draw('d', '<path id="arrow" d="M330 60 L252 116" stroke="blue" stroke-width="3" marker-end="url(#arrow)"/><text x="300" y="46" font-size="24" text-anchor="middle" fill="blue">no return</text>')],
          ['In the centre, our theory says, everything is pressed into one point: the singularity.', draw('d', '<circle id="point" cx="200" cy="150" r="5" stroke="red" fill="red"/>')],
          ['Honestly, nobody knows what really happens there. Our best theories break down at that point.', point('d.point', 'circle')],
          ['Around it, there is often a glowing disk of hot gas, circling before it falls in.', draw('d', '<ellipse id="disk" cx="200" cy="150" rx="150" ry="34" stroke="red" stroke-width="3" fill="none"/><text x="200" y="250" font-size="24" text-anchor="middle" fill="red">disk of hot gas</text>')],
          ['So the hole is dark, but its surroundings can be among the brightest things in the universe.'],
        ], ['What is the event horizon?', 'The line of no return', ['A solid surface', 'The hot disk of gas', 'The point in the middle'], 'It is a border in space, not a wall: beyond it, nothing can come back.']),
        board('How one is born', [
          ['Where do black holes come from? Mostly from the death of very big stars.', title('How one is born')],
          ['A star is a fight. Gravity pulls inwards, and the heat from the centre pushes outwards.', write('a', '1. Gravity in, heat out: balance', 'blue')],
          ['For millions of years, both sides are equally strong.', point('a', 'underline')],
          ['Then the fuel runs out. The heat stops pushing, and gravity wins.', write('b', '2. Fuel gone: gravity wins', 'red')],
          ['The centre collapses in less than a second, and the outer part is often blown away. That is a supernova.', write('c', '3. The centre collapses', 'red')],
          ['If what is left is heavier than about three suns, nothing can stop it. A black hole is born.', write('d', '4. Over 3 suns left: black hole')],
          ['And our own Sun? Do not worry. It is far too light. It will end as a small, hot ball called a white dwarf.', write('e', '- Our Sun is too light', 'green')],
        ], ['Will our Sun become a black hole?', 'No, it is too light', ['Yes, tomorrow', 'Yes, in a few billion years', 'It already is one'], 'Only stars with many times the mass of the Sun leave a black hole behind.']),
        board('Seeing the invisible', [
          ['If they are black, how do we know they exist? The same way you know there is wind: you see what it does.', title('Seeing the invisible')],
          ['Stars near the centre of our galaxy race around something dark. From their speed we know its mass: four million suns.', write('n1', '- Stars circle something dark', 'blue')],
          ['Falling gas gets so hot that it shines in X-rays.', write('n2', '- Hot gas shines in X-rays', 'red')],
          ['When two black holes crash together, space itself trembles. We measured that for the first time in 2015.', write('n3', '- 2015: ripples in space', 'green')],
          ['And in 2019, we saw the first picture: a bright ring around a dark shadow.', write('n4', '- 2019: the first picture')],
          ['Four different ways, and they all tell the same story. That is how science gets sure of something.', point('n1', 'tick', 'green')],
        ], ['How did we learn the mass of the black hole in the middle of our galaxy?', 'From the speed of the stars around it', ['We weighed it', 'From its colour', 'From its sound'], 'The faster the stars go around at a given distance, the more mass must be pulling them.']),
        board('Three myths', [
          ['Films tell many strange stories about black holes. Let us check three of them.', title('Three myths')],
          ['Myth one: they suck in everything, like a vacuum cleaner. No! From far away, they pull just like a star of the same mass.', write('a', '- They do not pull in everything', 'red')],
          ['If the Sun turned into a black hole right now, the Earth would keep circling just as before. It would only get very dark and cold.', point('a', 'underline')],
          ['Myth two: they live forever. Stephen Hawking showed that they should lose energy, extremely slowly.', write('b', '- They may fade, very slowly', 'blue')],
          ['Myth three: falling in would be quick and painless. Near a small one, your feet would be pulled much more than your head.', write('c', '- Falling in: stretched like spaghetti', 'red')],
          ['Scientists really call that spaghettification.', point('c', 'circle')],
          ['So: strange, yes. Magic, no.'],
        ]),
      ],
      ['A black hole is a place where gravity is so strong that not even light escapes.', 'Its edge, the event horizon, is the line of no return.', 'Most form when a very heavy star collapses.', 'We find them by what they do to stars, gas and space around them.'],
      [
        ['What happens at the event horizon?', 'Nothing that crosses it can come back', ['You hit a hard surface', 'Time ends for the universe', 'Light becomes faster'], 'It is the border where the escape speed equals the speed of light.'],
        ['What usually makes a new black hole?', 'The collapse of a very heavy star', ['Two planets that crash', 'A comet', 'A cold cloud of dust'], 'When the fuel is gone, nothing holds the centre up any more.'],
        ['The Sun becomes a black hole of the same mass. What happens to the orbit of the Earth?', 'Nothing, it stays the same', ['The Earth falls in', 'The Earth flies away', 'The Earth stops'], 'The same mass at the same distance pulls with the same force.'],
        ['What did the picture from 2019 show?', 'A bright ring around a dark shadow', ['A blue star', 'A hole with a floor', 'A white dot'], 'The ring is hot gas and bent light, and the dark part is the shadow of the black hole.'],
      ],
    ),
    deeper: [
      board('Going deeper: how small is it?', [
        ['We can calculate how small you must press something to make a black hole. It is a surprisingly short formula.', title('How small?')],
        ['Escape speed equals the speed of light. Solve that for the radius, and you get this.', formula('f', 'r = \\frac{2GM}{c^2}')],
        ['G is the strength of gravity, M is the mass, and c is the speed of light. It is called the Schwarzschild radius.', point('f', 'circle')],
        ['For the Sun, that is about three kilometres. The whole Sun, in the size of a village!', formula('s', '\\text{Sun: } r \\approx 3 \\text{ km}', 'black')],
        ['For the Earth, it is nine millimetres. A small marble.', formula('e', '\\text{Earth: } r \\approx 9 \\text{ mm}', 'black')],
        ['Look at the formula: twice the mass gives twice the radius. So it is easy to scale.', write('n1', '- Twice the mass: twice the radius', 'blue')],
        ['So the one in the centre of our galaxy, with four million suns, is about twelve million kilometres in radius.', write('n2', '- 4 million suns: 12 million km', 'green')],
      ], ['A black hole has the mass of 10 suns. How large is its radius?', 'About 30 km', ['About 3 km', 'About 300 km', 'About 9 mm'], 'One sun gives three kilometres, and the radius grows in step with the mass.']),
      board('Going deeper: time runs slower', [
        ['Einstein found something hard to believe: gravity slows down time.', title('Slow time')],
        ['It happens here on Earth, too, only very little. The clocks in GPS satellites must be corrected for it every day.', write('n1', '- GPS clocks are corrected daily', 'blue')],
        ['Near a black hole, the effect is huge.', write('n2', '- Near a black hole: huge', 'red')],
        ['Say you watch a friend fall in. Your friend seems to move slower and slower, and never quite reaches the edge.', write('n3', '- Seen from outside: slower and slower')],
        ['For your friend, nothing special happens to the clock. It ticks as always, and the fall goes on.', write('n4', '- For the falling one: normal ticks', 'green')],
        ['Both are right. There is no single time for everybody, and that is the heart of relativity.', point('n3', 'circle')],
      ]),
    ],
    answers: [
      [['what is inside a black hole', 'what happens inside a black hole'], ['Nobody knows for sure, because nothing can come out and tell us.', 'The theory of Einstein says that everything is pressed into one point, but most scientists think that a better theory is needed there.']],
      [['can the earth fall into a black hole', 'is there a black hole near us', 'are black holes dangerous for us'], ['No, there is nothing to fear. The nearest one we know is about 1500 light years away.', 'And from far away, a black hole pulls just like a star of the same mass.']],
      [['what happens if you fall into a black hole', 'what would happen to me'], ['Near a small one, your feet would be pulled much harder than your head, and you would be stretched long before the edge.', 'With a very large one, you could cross the edge without noticing it. But you could never come back.']],
      [['who discovered black holes', 'who invented the name black hole'], ['The idea is old: John Michell wrote about dark stars in 1783. In 1916, Karl Schwarzschild found the first solution in the equations of Einstein.', 'John Wheeler made the name black hole famous in 1967.']],
      [['why can light not escape', 'why does light not get out'], ['Einstein showed that mass bends space, and light follows that bend.', 'Inside the event horizon, space is bent so strongly that every path leads further in.']],
      [['what is a wormhole', 'are wormholes real'], ['A wormhole would be a tunnel between two places in space. The equations allow it, but nobody has ever seen one.', 'So for now it belongs to films and to theory.']],
    ],
  },
]
export default topics
