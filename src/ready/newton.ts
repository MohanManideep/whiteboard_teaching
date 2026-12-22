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
        board('Common mistakes', [
          ['These laws are short, but our everyday feeling often tells us something else. Let us clear that up.', title('Common mistakes')],
          ['Mistake one: moving things need a force to keep moving. No! They need a force to change.', write('m1', '- Force changes motion, it does not keep it', 'red')],
          ['Mistake two: heavy things fall faster. Without air, a hammer and a feather land together.', write('m2', '- Without air, all things fall alike', 'red')],
          ['An astronaut really tried it on the Moon in 1971, and they hit the ground at the same time.', point('m2', 'underline')],
          ['Mistake three: mass and weight are the same. Mass is how much stuff there is. Weight is how hard gravity pulls on it.', write('m3', '- Mass in kg, weight in N', 'blue')],
          ['On Earth, one kilogram weighs about ten newtons.', formula('w', 'W = m \\cdot g, \\quad g \\approx 9.8 \\text{ m/s}^2')],
          ['On the Moon your weight is only a sixth, but your mass stays the same.', point('m3', 'circle')],
        ], ['An astronaut has a mass of 80 kg on Earth. What is the mass on the Moon?', '80 kg', ['About 13 kg', '0 kg', '800 kg'], 'Mass is the amount of stuff, and it does not change. Only the weight becomes smaller.']),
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
    deeper: [
      board('Going deeper: several forces at once', [
        ['In real life, several forces act at the same time. What counts is the sum: the net force.', title('Net force')],
        ['You push a twenty kilogram box with one hundred newtons to the right.', formula('a', 'F_1 = 100 \\text{ N}', 'green')],
        ['Friction pulls it back with forty newtons to the left.', formula('b', 'F_2 = -40 \\text{ N}', 'red')],
        ['Add them up, with their signs.', formula('c', 'F = 100 - 40 = 60 \\text{ N}', 'black')],
        ['Now use the second law. Divide by the mass.', formula('d', 'a = \\frac{60}{20} = 3 \\text{ m/s}^2')],
        ['And what if friction were one hundred, too? Then the net force is zero, and the speed stays the same.', write('n1', '- Net force 0: steady speed')],
        ['So steady speed does not mean no forces. It means the forces cancel out.', point('n1', 'circle')],
      ], ['A car drives at a steady speed on a straight road. What is the net force on it?', 'Zero', ['Forward', 'Backward', 'It depends on the speed'], 'The speed does not change, so the forces cancel: the engine balances friction and air.']),
      board('Going deeper: momentum', [
        ['Newton himself wrote the second law in another way, with momentum.', title('Momentum')],
        ['Momentum is mass times speed. A slow truck can have more of it than a fast ball.', formula('p', 'p = m \\cdot v')],
        ['A force changes momentum, and it needs time to do it.', formula('q', 'F \\cdot t = \\Delta p', 'black')],
        ['That explains airbags. Your momentum must go to zero either way.', write('n1', '- Same change of momentum')],
        ['But the airbag makes it take longer. More time, less force.', write('n2', '- More time, less force', 'green')],
        ['It is the same reason why you bend your knees when you jump down.', point('n2', 'circle')],
      ]),
    ],
    answers: [
      [['why do we need seat belts', 'why seat belts'], ['When the car stops suddenly, your body keeps moving at the old speed. That is inertia, the first law.', 'The seat belt gives you the force that stops you together with the car.']],
      [['why does a rocket fly', 'how does a rocket work', 'how do rockets fly in space'], ['A rocket throws hot gas down with great force, and the gas pushes the rocket up. That is the third law.', 'It does not need air to push against, so it works in empty space, too.']],
      [['what is friction', 'why does a ball stop rolling'], ['Friction is a force between two things that rub against each other. It works against the motion.', 'Without friction, a rolling ball would keep rolling at the same speed.']],
      [['what is inertia', 'what does inertia mean'], ['Inertia means that things keep doing what they do: resting things rest, and moving things keep moving.', 'The more mass something has, the harder it is to change its motion.']],
      [['why do action and reaction not cancel out', 'why do the forces not cancel'], ['The two forces act on two different things. You push the wall, and the wall pushes you.', 'Forces can only cancel when they act on the same thing.']],
      [['what is a force', 'what does force mean'], ['A force is a push or a pull. It can change how fast something moves, or in which direction.', 'We measure it in newtons. One newton is about the weight of a small apple.']],
    ],
  },
]
export default topics
