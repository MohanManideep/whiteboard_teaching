import { board, draw, formula, lesson, plot, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'How a leaf makes food',
    description: 'What goes in, what comes out, and where in the leaf it happens.',
    lesson: lesson(
      'How a leaf makes food',
      [
        board('A tree from thin air', [
          ['A huge tree grows from a tiny seed. Where does all that wood come from? Most people say: from the soil.', title('Where does a tree come from?')],
          ['But no! Most of a tree is made from air and water. Let me show you. Here is a leaf.', draw('d', '<path id="leaf" d="M120 160 Q200 60 300 150 Q210 240 120 160 Z" stroke="green" stroke-width="3" fill="none"/><path d="M120 160 L292 151" stroke="green" stroke-width="2"/>')],
          ['The sun shines on it. That is the energy.', draw('d', '<circle id="sun" cx="60" cy="46" r="24" stroke="red" stroke-width="3" fill="none"/><path d="M84 66 L150 112" stroke="red" stroke-width="2.5" marker-end="url(#arrow)"/><text x="126" y="34" font-size="19" text-anchor="middle">light</text>')],
          ['Water comes up from the roots.', draw('d', '<path d="M84 268 L140 186" stroke="blue" stroke-width="2.5" marker-end="url(#arrow)"/><text id="water" x="70" y="290" font-size="19" text-anchor="middle" fill="blue">water</text>')],
          ['And carbon dioxide, the gas we breathe out, comes in from the air.', draw('d', '<path d="M356 66 L286 122" stroke="black" stroke-width="2.5" marker-end="url(#arrow)"/><text id="co2" x="338" y="50" font-size="19" text-anchor="middle">carbon dioxide</text>')],
          ['The leaf puts them together and makes sugar, which is food for the plant. And it lets out oxygen.', draw('d', '<path d="M262 196 L312 246" stroke="green" stroke-width="2.5" marker-end="url(#arrow)"/><text id="out" x="306" y="276" font-size="19" text-anchor="middle" fill="green">sugar + oxygen</text>')],
          ['That oxygen is what you are breathing right now. So thank a plant today!', point('d.out', 'circle')],
        ]),
        board('The recipe', [
          ['Every cook has a recipe, and so does the leaf. Its name is photosynthesis.', title('The recipe')],
          ['Photo means light, and synthesis means putting together. So: putting together with light.', write('n1', '- Photo = light, synthesis = build', 'blue')],
          ['Six carbon dioxide and six water go in. Out come one sugar and six oxygen.', formula('f', '6CO_2 + 6H_2O \\to C_6H_{12}O_6 + 6O_2', 'black')],
          ['This long one is glucose, a sugar. It stores the energy of the sunlight, like a battery.', write('n2', '- Glucose = stored sunlight', 'green')],
          ['Count the carbon: six go in, and six come out. Nothing is lost, only rearranged, like building blocks.', point('f', 'underline')],
        ], ['Which two things does the leaf take in as ingredients?', 'Carbon dioxide and water', ['Oxygen and sugar', 'Soil and water', 'Sugar and carbon dioxide'], 'Carbon dioxide and water go in. Light is the energy, and sugar and oxygen come out.']),
        board('The green kitchen', [
          ['Where in the leaf does this happen? Let us zoom in.', title('The green kitchen')],
          ['A leaf is made of many small cells. Here is one.', draw('d', '<rect id="cell" x="30" y="50" width="340" height="200" rx="24" stroke="black" stroke-width="2.5" fill="none"/>')],
          ['Inside float small green capsules. These are the chloroplasts, and they are the kitchens.', draw('d', '<ellipse id="chl" cx="120" cy="115" rx="52" ry="26" stroke="green" stroke-width="3" fill="none"/><ellipse cx="280" cy="125" rx="52" ry="26" stroke="green" stroke-width="3" fill="none"/><ellipse cx="190" cy="200" rx="52" ry="26" stroke="green" stroke-width="3" fill="none"/>')],
          ['Here is the word: chloroplast.', write('n1', '- Chloroplast = the kitchen', 'green')],
          ['They hold a green pigment called chlorophyll. It catches the light, like a tiny solar panel.', write('n2', '- Chlorophyll catches light', 'green')],
          ['It takes in red and blue light well, but it reflects much of the green. That is why leaves look green to you.', write('n3', '- Green is reflected', 'black')],
          ['So the colour of a forest is really the light the leaves did not use. Nice, isn’t it?', point('n3', 'underline')],
        ], ['Why do leaves look green?', 'They reflect green light instead of using much of it', ['They absorb only green light', 'Sugar is green', 'Water in the leaf is green'], 'Chlorophyll absorbs mostly red and blue, and reflects much of the green to your eye.']),
        board('What slows it down', [
          ['A last question. Can a plant make food faster and faster? Not forever.', title('What sets the speed?')],
          ['Give it more light and it works faster, but only up to a point. Then the curve goes flat.', plot('g', ['10*x/(x+1.5)'], [0, 10])],
          ['It is flat because something else is now missing. A cook with ten ovens still needs flour.', write('n1', '- More light helps, then stops')],
          ['It might be carbon dioxide that is short.', write('n2', '- Needs enough carbon dioxide')],
          ['Or it may be too cold, or too hot, because the helpers inside, the enzymes, like it warm.', write('n3', '- Needs the right warmth', 'red')],
          ['The thing in shortest supply sets the speed. We call it the limiting factor. Farmers use this in their greenhouses.', point('n1', 'arrow')],
        ]),
      ],
      ['Photosynthesis turns carbon dioxide and water into sugar and oxygen, using light.', 'It happens in the chloroplasts, where chlorophyll catches the light.', 'Sugar stores the energy of sunlight.', 'The factor in shortest supply sets the speed.'],
      [
        ['What does photosynthesis release into the air?', 'Oxygen', ['Carbon dioxide', 'Nitrogen', 'Glucose'], 'Oxygen is let out, and the sugar stays in the plant.'],
        ['Where does most of the mass of a tree come from?', 'Carbon dioxide and water', ['The soil', 'Sunlight turned into matter', 'Fertiliser'], 'The carbon in wood comes from the air, and it is combined with water.'],
        ['What does chlorophyll do?', 'It catches light', ['It stores water', 'It moves sugar to the roots', 'It breaks down oxygen'], 'It works like a tiny solar panel.'],
        ['There is plenty of light, but the speed no longer rises. What is the best explanation?', 'Something else, like carbon dioxide, is now in short supply', ['The plant is full of light', 'Light destroys sugar', 'The roots have stopped growing'], 'The scarcest ingredient sets the speed.'],
      ],
    ),
  },
  {
    title: 'The two stages inside',
    description: 'Light reactions charge the batteries, and the Calvin cycle spends them to build sugar.',
    lesson: lesson(
      'The two stages inside',
      [
        board('Charge, then build', [
          ['Inside the chloroplast, the work is split in two. First charge the batteries, then use them.', title('Two stages')],
          ['Stage one is the light reactions. They need the sun.', draw('d', '<rect id="light" x="20" y="90" width="150" height="110" rx="12" stroke="red" stroke-width="3" fill="none"/><text x="95" y="138" font-size="21" text-anchor="middle" fill="red">1. Light</text><text x="95" y="164" font-size="21" text-anchor="middle" fill="red">reactions</text>')],
          ['Stage two is the Calvin cycle. It builds the sugar.', draw('d', '<rect id="calvin" x="230" y="90" width="150" height="110" rx="12" stroke="blue" stroke-width="3" fill="none"/><text x="305" y="138" font-size="21" text-anchor="middle" fill="blue">2. Calvin</text><text x="305" y="164" font-size="21" text-anchor="middle" fill="blue">cycle</text>')],
          ['Stage one sends charged batteries over to stage two.', draw('d', '<path d="M150 84 Q200 34 250 82" stroke="green" stroke-width="3" marker-end="url(#arrow)"/><text id="atp" x="200" y="36" font-size="19" text-anchor="middle" fill="green">ATP + NADPH</text>')],
          ['And stage two sends the empty ones back to be charged again.', draw('d', '<path d="M250 208 Q200 256 150 210" stroke="black" stroke-width="2.5" marker-end="url(#arrow)"/><text x="200" y="272" font-size="19" text-anchor="middle">empty, back again</text>')],
          ['The batteries are two molecules called A T P and N A D P H. You do not need to know their full names, only their job.', point('d.atp', 'circle')],
        ]),
        board('Stage 1: catch the light', [
          ['Let us look at stage one up close.', title('Stage 1: light reactions')],
          ['It happens in thin green membranes, stacked up like coins. They are called thylakoids.', write('n1', '- Where: thylakoid membranes', 'green')],
          ['Light hits chlorophyll and kicks its electrons up to a higher energy.', write('n2', '- Light gives electrons energy', 'red')],
          ['The leaf must replace those electrons, so it splits water. And the oxygen in water is let go.', formula('f', '2H_2O \\to O_2 + 4H^+ + 4e^-')],
          ['So here is a fun fact: the oxygen you breathe comes from water, not from carbon dioxide.', point('f', 'circle')],
          ['The energy of those electrons is packed into the two batteries.', write('n3', '- Makes ATP and NADPH', 'blue')],
        ], ['Where does the released oxygen come from?', 'From water', ['From carbon dioxide', 'From sugar', 'From chlorophyll'], 'Water is split in the light reactions, and its oxygen is let go.']),
        board('Stage 2: build the sugar', [
          ['Now stage two. This one does not need light directly, only the batteries.', title('Stage 2: the Calvin cycle')],
          ['It is a cycle, a round trip. First, an enzyme grabs carbon dioxide from the air and fixes it to a bigger molecule.', draw('d', '<path d="M200 40 A110 110 0 0 1 304 176" stroke="blue" stroke-width="3" marker-end="url(#arrow)"/><text id="fix" x="200" y="26" font-size="20" text-anchor="middle">1. grab carbon dioxide</text>')],
          ['Then the batteries are spent to turn it into a small sugar.', draw('d', '<path d="M296 194 A110 110 0 0 1 104 194" stroke="blue" stroke-width="3" marker-end="url(#arrow)"/><text id="spend" x="200" y="292" font-size="20" text-anchor="middle">2. spend ATP and NADPH</text>')],
          ['A little of that sugar leaves. The rest is used to rebuild the starting molecule, and round we go.', draw('d', '<path d="M96 176 A110 110 0 0 1 184 42" stroke="blue" stroke-width="3" marker-end="url(#arrow)"/><text id="again" x="200" y="142" font-size="20" text-anchor="middle">3. rebuild</text><text x="200" y="166" font-size="20" text-anchor="middle">and repeat</text>')],
          ['That enzyme has a name: rubisco. It may well be the most common protein on Earth.', write('n1', '- Rubisco grabs the carbon', 'green')],
          ['It takes six carbon dioxide to make one whole glucose. So six turns of the wheel.', write('n2', '- 6 turns = 1 glucose', 'red')],
          ['Light charges, the cycle builds. That is photosynthesis, inside out.', point('n2', 'tick', 'green')],
        ], ['What does the Calvin cycle need from the light reactions?', 'ATP and NADPH', ['Oxygen and water', 'Chlorophyll and light', 'Glucose'], 'Those are the charged batteries that pay for building sugar.']),
      ],
      ['The light reactions catch energy and store it in ATP and NADPH.', 'Splitting water gives off the oxygen we breathe.', 'The Calvin cycle uses ATP and NADPH to build sugar from carbon dioxide.', 'Six carbon dioxide make one glucose.'],
      [
        ['Where do the light reactions take place?', 'In the thylakoid membranes', ['In the roots', 'In the cell nucleus', 'In the air spaces'], 'These stacked green membranes sit inside the chloroplast.'],
        ['What is rubisco?', 'The enzyme that captures carbon dioxide', ['A green pigment', 'A kind of sugar', 'The outer layer of a leaf'], 'It fixes carbon dioxide at the start of the Calvin cycle.'],
        ['How many carbon dioxide molecules go into one glucose?', '6', ['1', '3', '12'], 'Glucose has six carbon atoms, and each comes from one carbon dioxide.'],
        ['What happens to the Calvin cycle after a long time in the dark?', 'It stops, because ATP and NADPH run out', ['It speeds up', 'It makes oxygen instead', 'Nothing changes'], 'It does not use light itself, but it needs the batteries that light charges.'],
      ],
    ),
  },
]
export default topics
