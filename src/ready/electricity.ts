import { board, draw, formula, lesson, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'Electric circuits',
    description: 'Voltage, current and resistance, with one simple rule that ties them together.',
    lesson: lesson(
      'Electric circuits',
      [
        board('What flows in a wire?', [
          ['You press a switch, and the light is on at once. What happens in the wire?', title('What flows in a wire?')],
          ['In a metal, some electrons can move freely. When they all drift in one direction, we have an electric current.', write('n1', '- Current = moving electrons', 'blue')],
          ['They need a closed loop. We call it a circuit.', draw('d', '<path id="loop" d="M80 120 L80 60 L320 60 L320 125 M320 185 L320 250 L80 250 L80 144" stroke="black" stroke-width="3" fill="none"/>')],
          ['Here is the battery. It pushes.', draw('d', '<path id="battery" d="M55 120 L105 120 M66 144 L94 144" stroke="red" stroke-width="4"/><text x="50" y="112" font-size="24" text-anchor="end" fill="red">+</text>')],
          ['And here is the lamp. It uses the energy.', draw('d', '<circle id="lamp" cx="320" cy="155" r="30" stroke="green" stroke-width="3" fill="none"/><path d="M299 134 L341 176 M341 134 L299 176" stroke="green" stroke-width="3"/>')],
          ['Open the loop anywhere, and everything stops. That is all a switch does.', write('n2', '- Open the loop: nothing flows', 'red')],
          ['The lamp does not use up the electrons. Just as many come out as go in. What it takes is their energy.', point('d.lamp', 'circle')],
        ], ['What does a switch do when you turn the light off?', 'It opens the loop', ['It uses up the electrons', 'It empties the battery', 'It cools the wire'], 'Without a closed loop, no current can flow.']),
        board('Three words to know', [
          ['Think of water in a pipe. Then three difficult words become easy.', title('Three words')],
          ['Voltage is the pressure that pushes the water. We measure it in volts.', write('v', '- Voltage V: the push (volts)', 'red')],
          ['Current is how much water flows past each second. We measure it in amperes, or amps.', write('i', '- Current I: the flow (amps)', 'blue')],
          ['Resistance is how narrow the pipe is. We measure it in ohms.', write('r', '- Resistance R: the narrow pipe (ohms)', 'green')],
          ['A small battery has 1.5 volts, a phone charger mostly five, and a wall socket 120 or 230, depending on the country.', write('n1', '- Battery 1.5 V, socket 120 or 230 V')],
          ['So voltage is not something that flows. It pushes, and the current is what flows.', point('v', 'circle')],
        ], ['Which one is the push that makes electrons move?', 'Voltage', ['Current', 'Resistance', 'Power'], 'Voltage pushes, current flows, and resistance holds back.']),
        board("Ohm's law", [
          ['More push gives more flow. A narrower pipe gives less flow. That is already the whole law.', title("Ohm's law")],
          ['Current is voltage divided by resistance.', formula('f', 'I = \\frac{V}{R}')],
          ['Most people write it like this. It says exactly the same.', formula('g', 'V = I \\cdot R', 'black')],
          ['Let us use it. A lamp with six ohms, on a battery with twelve volts.', formula('a', 'I = \\frac{12 \\text{ V}}{6\\ \\Omega} = 2 \\text{ A}', 'green')],
          ['Twice the voltage: four amps. Twice the resistance: only one amp.', write('n1', '- More volts: more current')],
          ['Always check if the answer makes sense: more resistance must give less current.', write('n2', '- More ohms: less current')],
          ['This little formula solves most circuit questions at school.', point('f', 'circle')],
        ], ['A 9 volt battery pushes current through 3 ohms. How large is the current?', '3 A', ['27 A', '12 A', '0.33 A'], 'Nine divided by three is three amps.']),
        board('In a row or side by side', [
          ['You have two lamps. There are two ways to connect them, and the difference is big.', title('In a row or side by side?')],
          ['In a row is called series. There is only one path.', draw('d', '<path id="series" d="M30 70 L110 70 M150 70 L230 70 M270 70 L370 70" stroke="blue" stroke-width="3"/><circle cx="130" cy="70" r="20" stroke="blue" stroke-width="3" fill="none"/><circle cx="250" cy="70" r="20" stroke="blue" stroke-width="3" fill="none"/>')],
          ['If one lamp breaks, the path is open, and both go dark. Like an old string of fairy lights.', write('n1', '- Series: one breaks, all go dark', 'blue')],
          ['Side by side is called parallel. Every lamp has its own path.', draw('d', '<path id="parallel" d="M30 210 L90 210 M90 160 L90 260 M90 160 L180 160 M220 160 L310 160 M90 260 L180 260 M220 260 L310 260 M310 160 L310 260 M310 210 L370 210" stroke="green" stroke-width="3"/><circle cx="200" cy="160" r="20" stroke="green" stroke-width="3" fill="none"/><circle cx="200" cy="260" r="20" stroke="green" stroke-width="3" fill="none"/>')],
          ['If one breaks, the other stays on. That is how your home is wired.', write('n2', '- Parallel: the others stay on', 'green')],
          ['In a row, the resistances add up. Side by side, more paths make it easier, so the total resistance goes down.', point('n2', 'circle')],
        ], ['Why are the lamps in your home connected in parallel?', 'One can be off while the others stay on', ['It saves wire', 'It needs no voltage', 'They get darker that way'], 'Each lamp has its own path and gets the full voltage.']),
        board('Power, and staying safe', [
          ['One more thing: what do you pay for on the bill? Not electrons. Energy!', title('Power and safety')],
          ['Power says how much energy is used each second. It is voltage times current, in watts.', formula('p', 'P = V \\cdot I')],
          ['A kettle on 230 volts takes about nine amps. That makes about two thousand watts.', formula('q', '230 \\cdot 9 \\approx 2000 \\text{ W}', 'black')],
          ['A good lamp needs only eight. So heating costs far more than light.', write('n1', '- Kettle 2000 W, LED lamp 8 W', 'green')],
          ['And now the serious part. It is the current through your body that hurts you, and already a twentieth of an amp can kill.', write('n2', '- 0.05 A through the heart can kill', 'red')],
          ['Water makes your skin conduct much better. So never touch sockets or plugs with wet hands, and never put anything into a socket.', write('n3', '- Never with wet hands', 'red')],
          ['Experiments with small batteries are fine. The socket is not a toy.', point('n2', 'circle')],
        ]),
      ],
      ['Electric current is the flow of electrons in a closed loop.', 'Voltage pushes, current flows, resistance holds back.', "Ohm's law: V = I · R.", 'In series, one break stops all. In parallel, each has its own path.'],
      [
        ["What does Ohm's law say?", 'V = I · R', ['V = I + R', 'I = V · R', 'R = V · I'], 'Voltage is current times resistance.'],
        ['The resistance becomes twice as large, with the same battery. What happens to the current?', 'It halves', ['It doubles', 'It stays the same', 'It becomes zero'], 'Current is voltage divided by resistance.'],
        ['One lamp in a series circuit breaks. What happens?', 'All lamps go dark', ['The others get brighter', 'Nothing', 'Only the next one goes dark'], 'There is only one path, and it is open now.'],
        ['In which unit do we measure current?', 'Ampere', ['Volt', 'Ohm', 'Watt'], 'Volts are for voltage, ohms for resistance, and watts for power.'],
      ],
    ),
    deeper: [
      board('Going deeper: a mixed circuit', [
        ['Let us solve a typical exam circuit: two resistors side by side, and one in front of them.', title('A mixed circuit')],
        ['Start with the pair. Six ohms and three ohms, in parallel.', formula('a', '\\frac{1}{R} = \\frac{1}{6} + \\frac{1}{3} = \\frac{1}{2}', 'black')],
        ['Turn it over: two ohms. That is less than each of them, as it must be.', formula('b', 'R = 2\\ \\Omega', 'blue')],
        ['Now add the four ohms in front of them.', formula('c', '4 + 2 = 6\\ \\Omega', 'blue')],
        ['With twelve volts, the total current is two amps.', formula('d', 'I = \\frac{12}{6} = 2 \\text{ A}', 'green')],
        ['The pair gets two amps times two ohms, so four volts. That gives four sixths of an amp in one, and four thirds in the other.', formula('e', '\\tfrac{4}{6} + \\tfrac{4}{3} = 2 \\text{ A}', 'green')],
        ['Together that is two amps again. A perfect check!', point('e', 'tick', 'green')],
      ], ['Two equal resistors of 10 ohms are in parallel. What is the total?', '5 ohms', ['20 ohms', '10 ohms', '100 ohms'], 'Two equal paths let twice as much through, so the resistance halves.']),
    ],
    answers: [
      [['what is voltage', 'what is a volt'], ['Voltage is the push that makes electrons move, like the pressure in a water pipe.', 'It is measured in volts, and always between two points.']],
      [['what is current', 'what is an amp'], ['Current is how much charge flows past a point each second. It is measured in amperes.']],
      [['what is resistance', 'what is an ohm'], ['Resistance tells how hard it is for current to get through. It is measured in ohms.', 'A long, thin wire has more resistance than a short, thick one.']],
      [['what is the difference between ac and dc', 'what is alternating current'], ['A battery gives direct current: it always flows the same way.', 'The socket gives alternating current. It changes direction fifty or sixty times a second, and it is easier to send over long distances.']],
      [['what is a short circuit', 'why is a short circuit dangerous'], ['In a short circuit, the current finds a path with almost no resistance.', 'So it becomes huge, and the wire gets hot enough to start a fire. A fuse cuts it off in time.']],
      [['why do birds not get a shock on a power line', 'why can birds sit on wires'], ['Both feet of the bird are on the same wire, so there is almost no voltage between them.', 'Without voltage, no current flows through the bird.']],
      [['how fast do electrons move', 'why is the light on at once'], ['The electrons themselves crawl, slower than a snail. But the wire is already full of them.', 'The push travels nearly as fast as light, so they all start moving at once.']],
    ],
  },
]
export default topics
