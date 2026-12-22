import { board, draw, formula, lesson, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'Atoms and the periodic table',
    description: 'What everything is made of, how to read the periodic table, and why atoms stick together.',
    lesson: lesson(
      'Atoms and the periodic table',
      [
        board('What is an atom?', [
          ['Cut a piece of gold in half. Then again, and again. Could you go on forever?', title('What is an atom?')],
          ['No. After about twenty-five cuts, one single atom is left. Cut that, and it is not gold any more.', write('n1', '- Atom: smallest piece of an element', 'blue')],
          ['Atoms are incredibly small. A human hair is about half a million atoms wide.', write('n2', '- A hair: about 500,000 atoms wide')],
          ['An element is a pure stuff, with only one kind of atom: gold, oxygen, iron. There are one hundred eighteen of them.', write('n3', '- 118 elements, like 118 letters', 'green')],
          ['And from these letters, everything is written: water, stones, your phone, and you.', point('n3', 'circle')],
        ], ['What is an element?', 'A stuff with only one kind of atom', ['Any small thing', 'A mixture of two gases', 'A part of an atom'], 'Gold is an element, because all its atoms are gold atoms. Water is not, because it has two kinds.']),
        board('Inside the atom', [
          ['Let us look inside. An atom has only three kinds of parts.', title('Inside the atom')],
          ['In the middle sits the nucleus, tiny and heavy.', draw('d', '<circle id="nucleus" cx="200" cy="150" r="26" stroke="black" stroke-width="3" fill="none"/>')],
          ['It is made of protons, which are positive, and neutrons, which have no charge.', draw('d', '<text x="190" y="157" font-size="22" text-anchor="middle" fill="red">p</text><text x="212" y="157" font-size="22" text-anchor="middle" fill="green">n</text><text id="names" x="200" y="205" font-size="24" text-anchor="middle">protons + neutrons</text>')],
          ['Around it move the electrons. They are negative and extremely light.', draw('d', '<circle id="shell" cx="200" cy="150" r="110" stroke="blue" stroke-width="2.5" fill="none"/><circle cx="90" cy="150" r="7" stroke="blue" fill="blue"/><circle cx="310" cy="150" r="7" stroke="blue" fill="blue"/><text x="200" y="28" font-size="24" text-anchor="middle" fill="blue">electrons</text>')],
          ['Positive and negative attract each other. That is what holds the atom together.', write('n1', '- Plus and minus attract', 'red')],
          ['My drawing cheats a little. If the nucleus were a pea, the electrons would be in the last rows of a football stadium.', point('d.nucleus', 'circle')],
          ['So an atom is almost completely empty.', write('n2', '- Almost all empty space')],
        ], ['Which parts are in the nucleus?', 'Protons and neutrons', ['Protons and electrons', 'Only electrons', 'Only neutrons'], 'The electrons are outside. Protons and neutrons sit together in the middle.']),
        board('Read the periodic table', [
          ['The periodic table looks like a wall of letters. But you need only two ideas to read it.', title('Read the periodic table')],
          ['Every box is one element. This one is carbon.', draw('d', '<rect id="box" x="130" y="60" width="140" height="170" stroke="black" stroke-width="3" fill="none"/><text x="200" y="165" font-size="60" text-anchor="middle" fill="blue">C</text>')],
          ['The number on top counts the protons. Carbon has six. That number is its name tag: six protons is always carbon.', draw('d', '<text id="number" x="150" y="95" font-size="26" fill="red">6</text><text x="50" y="95" font-size="24" fill="red">protons</text>')],
          ['The number below is the mass: about twelve, from six protons and six neutrons.', draw('d', '<text id="mass" x="200" y="215" font-size="24" text-anchor="middle" fill="green">12.0</text><text x="290" y="215" font-size="24" fill="green">mass</text>')],
          ['So reading from left to right, each box has one proton more.', write('n1', '- To the right: one proton more')],
          ['And elements in the same column behave alike, like a family.', write('n2', '- Same column: same family', 'blue')],
          ['The last column, for example, holds the noble gases: helium, neon, argon. They want to be left alone.', point('n2', 'circle')],
        ], ['Oxygen has the number 8. What does that tell you?', 'It has 8 protons', ['It has 8 neutrons', 'It was found in the year 8', 'It weighs 8 grams'], 'The number in the periodic table counts the protons, and that decides which element it is.']),
        board('Why atoms stick together', [
          ['Atoms rarely stay alone. Why do they join?', title('Why atoms join')],
          ['Electrons sit in layers, called shells. The first one has room for two, the next one for eight.', write('n1', '- Shells: 2, then 8', 'blue')],
          ['And here is the secret of chemistry: atoms are most stable when their outer shell is full.', write('n2', '- Goal: a full outer shell', 'red')],
          ['One way: give electrons away. Sodium gives one, chlorine takes it. Now they are plus and minus, and they stick. That is table salt!', write('n3', '- Give and take: ionic bond (salt)', 'green')],
          ['Another way: share. Oxygen shares electrons with two hydrogens. That is water.', write('n4', '- Share: covalent bond (water)', 'green')],
          ['The formula tells you how many atoms there are.', formula('f', '\\text{H}_2\\text{O}')],
          ['The small two belongs to the hydrogen: two H, one O. When atoms share like this, we call it a molecule.', point('f', 'circle')],
        ], ['Why do atoms form bonds?', 'To get a full outer shell', ['To become heavier', 'To get more protons', 'Because they are cold'], 'A full outer shell is the most stable state, and bonds are a way to reach it.']),
        board('Count and check', [
          ['Now you try. How many of each part are in one sodium atom? Its number is eleven, its mass is twenty-three.', title('Example: sodium')],
          ['The number gives the protons.', formula('a', '\\text{protons} = 11', 'red')],
          ['An atom is neutral. So it needs just as many electrons.', formula('b', '\\text{electrons} = 11', 'blue')],
          ['The rest of the mass are neutrons.', formula('c', '\\text{neutrons} = 23 - 11 = 12', 'green')],
          ['Fill the shells: two, eight, and one is left over.', formula('d', '2 + 8 + 1 = 11', 'black')],
          ['That lonely electron is easy to give away. That is why sodium reacts so strongly, even with water.', point('d', 'circle')],
          ['A classic mistake: people think the mass is the number of neutrons. Always subtract the protons first!', point('c', 'underline')],
        ], ['Chlorine has number 17, and one kind has mass 35. How many neutrons is that?', '18', ['17', '35', '52'], 'Thirty-five minus seventeen protons leaves eighteen neutrons.']),
      ],
      ['Everything is made of atoms, and there are 118 kinds of them.', 'An atom has a nucleus of protons and neutrons, with electrons around it.', 'The number of protons decides which element it is.', 'Atoms join to get a full outer shell.'],
      [
        ['What decides which element an atom is?', 'The number of protons', ['The number of neutrons', 'Its size', 'Its temperature'], 'Change the number of protons, and you have another element.'],
        ['Which charge do electrons have?', 'Negative', ['Positive', 'None', 'It changes every second'], 'Electrons are negative, protons positive, and neutrons neutral.'],
        ['How many atoms are in one molecule of H₂O?', '3', ['2', '1', '4'], 'Two hydrogen atoms and one oxygen atom.'],
        ['What is special about elements in the same column?', 'They behave alike', ['They have the same mass', 'They have the same number of protons', 'They are all gases'], 'They have the same number of outer electrons, and those decide how an element reacts.'],
      ],
    ),
    deeper: [
      board('Going deeper: isotopes', [
        ['Two atoms of the same element can have different masses. How is that possible?', title('Isotopes')],
        ['The number of protons must be the same. But the number of neutrons can change.', write('n1', '- Same protons, other neutrons', 'blue')],
        ['Normal carbon has six protons and six neutrons.', formula('a', '{}^{12}_{6}\\text{C}', 'black')],
        ['A rare one has eight neutrons.', formula('b', '{}^{14}_{6}\\text{C}', 'red')],
        ['It is not stable, and falls apart very slowly. After about 5700 years, half of it is gone.', write('n2', '- Half is gone after 5700 years', 'red')],
        ['Living things keep taking it in. When they die, the clock starts to run. So we can tell how old a bone or a piece of wood is.', write('n3', '- Carbon dating: how old is it?', 'green')],
        ['After two half-lives, a quarter is left. So that piece of wood would be about 11,400 years old.', point('n2', 'circle')],
      ], ['A bone has a quarter of its carbon-14 left. How old is it?', 'About 11,400 years', ['About 5,700 years', 'About 2,850 years', 'About 22,800 years'], 'One half-life leaves a half, two leave a quarter. Two times 5700 is 11,400.']),
    ],
    answers: [
      [['how small is an atom', 'how big is an atom'], ['An atom is about a tenth of a millionth of a millimetre wide.', 'If an apple were as large as the Earth, its atoms would be about as large as real apples.']],
      [['what is an ion', 'what does ion mean'], ['An ion is an atom that has gained or lost electrons, so it is no longer neutral.', 'Sodium loses one electron and becomes positive. Chlorine gains one and becomes negative.']],
      [['what is a molecule', 'what is the difference between an atom and a molecule'], ['A molecule is a group of atoms that share electrons and stay together.', 'One oxygen atom is an atom. Two oxygen atoms joined together are a molecule, the oxygen you breathe.']],
      [['who invented the periodic table', 'who made the periodic table'], ['Dmitri Mendeleev published his table in 1869. He left gaps for elements that nobody had found yet.', 'When they were found, they fitted just as he had said.']],
      [['can you see an atom', 'can we see atoms'], ['Not with a normal microscope, because atoms are smaller than the waves of light.', 'But special microscopes can feel or scan them, and show single atoms as small bumps.']],
      [['why do noble gases not react'], ['Their outer shell is already full. So they have no reason to give, take or share electrons.']],
    ],
  },
]
export default topics
