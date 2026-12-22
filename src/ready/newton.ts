import { board, draw, formula, lesson, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: "Newton's three laws",
    description: 'Inertia, F = ma, and why every push pushes back.',
    lesson: lesson(
      "Newton's three laws",
      [
        board('Law 1: things keep going', [
          ['Roll a ball on the floor, and it stops. So things want to stop, right? Newton said: no!', title('Law 1: inertia')],
          ['Imagine perfectly smooth ice. Give a puck one push.', draw('d', '<path d="M20 210 L380 210" stroke="black" stroke-width="3"/><rect id="puck" x="60" y="180" width="70" height="28" rx="6" stroke="blue" stroke-width="3" fill="none"/>')],
          ['It slides on, and on, at the same speed, in a straight line. Nothing stops it.', draw('d', '<path id="v" d="M140 194 L300 194" stroke="green" stroke-width="3" marker-end="url(#arrow)"/><text x="220" y="176" font-size="20" text-anchor="middle" fill="green">keeps going</text>')],
          ['So why did the ball on the floor stop? Because the floor rubs against it. That is friction, a force.', write('n1', '- Friction is what stops things', 'red')],
          ['The first law: without a net force, things keep doing what they do.', write('n2', '- No net force: no change', 'blue')],
          ['You feel it in a car. When the car brakes, your body wants to keep going. That is why there are seat belts.', write('n3', '- Car stops, you keep going')],
          ['This stubbornness is called inertia.', point('n2', 'circle')],
        ], ['A spaceship far from everything turns off its engines. What happens?', 'It keeps moving at the same speed', ['It slowly stops', 'It stops at once', 'It falls down'], 'No force acts on it, so nothing changes its motion.']),
        board('Law 2: F = ma', [
          ['So a force does not keep things moving. It changes how they move. But by how much?', title('Law 2: F = ma')],
          ['Three letters say it all. Force is mass times acceleration.', formula('f', 'F = m \\cdot a')],
          ['Push twice as hard, and it speeds up twice as fast.', write('n1', '- More force: speeds up more', 'green')],
          ['But push something twice as heavy, and it speeds up only half as fast.', write('n2', '- More mass: speeds up less', 'red')],
          ['You know this from the supermarket. An empty cart flies away, a full one hardly moves.', draw('d', '<path d="M50 70 L70 70 L84 120 L160 120 L172 84 L74 84" stroke="black" stroke-width="2.5" fill="none"/><circle cx="96" cy="134" r="8" stroke="black" stroke-width="2.5" fill="none"/><circle cx="150" cy="134" r="8" stroke="black" stroke-width="2.5" fill="none"/><path id="fast" d="M186 104 L356 104" stroke="green" stroke-width="3.5" marker-end="url(#arrow)"/><path d="M50 210 L70 210 L84 260 L160 260 L172 224 L74 224" stroke="black" stroke-width="2.5" fill="none"/><path d="M84 222 L84 196 L116 196 L116 222 M118 222 L118 186 L156 186 L156 222" stroke="blue" stroke-width="2.5" fill="none"/><circle cx="96" cy="274" r="8" stroke="black" stroke-width="2.5" fill="none"/><circle cx="150" cy="274" r="8" stroke="black" stroke-width="2.5" fill="none"/><path id="slow" d="M186 244 L240 244" stroke="red" stroke-width="3.5" marker-end="url(#arrow)"/>')],
          ['Let us calculate. A ten kilogram cart, and we want two metres per second faster, every second.', formula('g', 'F = 10 \\cdot 2 = 20 \\text{ N}', 'black')],
          ['Twenty newtons. Yes, the unit of force is named after him.', point('g', 'circle')],
        ], ['You push a 5 kg box with 15 N, and there is no friction. How does it accelerate?', '3 m/s²', ['75 m/s²', '10 m/s²', '20 m/s²'], 'Force divided by mass: fifteen over five is three.']),
        board('Law 3: every push pushes back', [
          ['The third law sounds strange at first. Push a wall, and the wall pushes you.', title('Law 3: action and reaction')],
          ['Two skaters stand on the ice. The left one pushes the right one.', draw('d', '<circle cx="150" cy="90" r="18" stroke="blue" stroke-width="3" fill="none"/><path d="M150 108 L150 180 L134 230 M150 180 L166 230 M150 130 L196 132" stroke="blue" stroke-width="3" fill="none"/><circle cx="250" cy="90" r="18" stroke="red" stroke-width="3" fill="none"/><path d="M250 108 L250 180 L234 230 M250 180 L266 230 M250 130 L204 132" stroke="red" stroke-width="3" fill="none"/><path d="M30 236 L370 236" stroke="black" stroke-width="2"/>')],
          ['The right one slides away, of course.', draw('d', '<path id="r" d="M290 140 L370 140" stroke="red" stroke-width="3.5" marker-end="url(#arrow)"/>')],
          ['But so does the left one, the other way! Same force, opposite direction.', draw('d', '<path id="l" d="M110 140 L30 140" stroke="blue" stroke-width="3.5" marker-end="url(#arrow)"/>')],
          ['Forces always come in pairs.', write('n1', '- Forces come in pairs', 'blue')],
          ['They are equal, opposite, and act on two different things.', write('n2', '- Equal, opposite, on two things', 'red')],
          ['That is how a rocket flies: it throws hot gas down, and the gas pushes the rocket up.', write('n3', '- Rocket: gas down, rocket up', 'green')],
          ['And that is how you walk. You push the ground backwards, and the ground pushes you forwards.', point('n2', 'underline')],
        ], ['A big truck hits a small car. Which one feels the larger force?', 'Both feel the same force', ['The car', 'The truck', 'Neither feels any'], 'Forces come in equal pairs. The car is damaged more because its small mass changes speed far more.']),
        board('All three together', [
          ['Let us put all three on one board.', title('The three laws')],
          ['One: no net force, no change.', write('a', '1. No net force: no change', 'blue')],
          ['Two: force is mass times acceleration.', write('b', '2. F = m a', 'red')],
          ['Three: every push has an equal push back.', write('c', '3. Every push pushes back', 'green')],
          ['Think of kicking a football. It rests until you kick it, that is one. A harder kick makes it faster, that is two. And your foot feels it, that is three.', point('a', 'tick', 'green')],
          ['With these three lines, people have flown to the Moon. And now they are yours.', point('b', 'circle')],
        ]),
      ],
      ['Without a net force, motion does not change.', 'Force equals mass times acceleration: $F = ma$.', 'Forces come in pairs: equal, opposite, and on two different things.'],
      [
        ['A bus brakes suddenly and you lurch forward. Which law is this?', 'The first law', ['The second law', 'The third law', 'None of them'], 'Your body keeps moving as it was: inertia.'],
        ['The same force acts on 2 kg and on 4 kg. Which speeds up more?', 'The 2 kg one, twice as much', ['The 4 kg one', 'Both the same', 'The 2 kg one, four times as much'], 'Acceleration is force divided by mass: half the mass, twice the acceleration.'],
        ['Action and reaction do not cancel each other out. Why?', 'They act on two different things', ['One is always stronger', 'They happen one after the other', 'They point the same way'], 'Forces only cancel when they act on the same object.'],
        ['What force gives 8 kg an acceleration of 3 m/s²?', '24 N', ['11 N', '2.7 N', '5 N'], 'Eight times three is twenty-four.'],
      ],
    ),
  },
]
export default topics
