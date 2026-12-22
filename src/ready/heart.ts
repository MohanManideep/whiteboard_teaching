import { board, draw, formula, lesson, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'How your heart works',
    description: 'Four rooms, four doors and two loops: the pump that never takes a day off.',
    lesson: lesson(
      'How your heart works',
      [
        board('A pump that never stops', [
          ['Make a fist. That is about how big your heart is. And it has not stopped for one minute since before you were born.', title('A pump that never stops')],
          ['The heart is a muscle that pumps blood through your whole body.', write('n1', '- A muscle that pumps blood', 'blue')],
          ['It beats about seventy times a minute. That makes about one hundred thousand times a day.', write('n2', '- About 100,000 beats a day', 'green')],
          ['But why does blood need to move at all? Because it is a delivery service.', write('n3', '- Blood = delivery service')],
          ['It brings oxygen and food to every cell, and takes the waste away.', write('n4', '- Brings oxygen and food, takes waste', 'red')],
          ['If the delivery stops, the brain notices within seconds. That is why the heart can never take a break.', point('n4', 'circle')],
        ], ['What is the main job of the heart?', 'To pump blood through the body', ['To make blood', 'To clean the air', 'To store oxygen'], 'It is a pump. Blood is made in the bones, and oxygen comes in through the lungs.']),
        board('Four rooms', [
          ['Let us look inside. The heart is like a house with four rooms.', title('Four rooms')],
          ['Here is the house, with a strong wall in the middle, so the two sides never mix.', draw('d', '<rect id="house" x="70" y="50" width="260" height="210" rx="40" stroke="black" stroke-width="3" fill="none"/><path id="wall" d="M200 50 L200 260" stroke="black" stroke-width="5"/>')],
          ['Each side has a small room on top, where the blood arrives. It is called the atrium.', draw('d', '<path id="floor" d="M70 130 L118 130 M152 130 L200 130 M200 130 L248 130 M282 130 L330 130" stroke="black" stroke-width="3"/><text x="135" y="98" font-size="21" text-anchor="middle" fill="blue">right atrium</text><text x="266" y="98" font-size="21" text-anchor="middle" fill="red">left atrium</text>')],
          ['And a big, strong room below, which pushes the blood out. That is the ventricle.', draw('d', '<text id="rv" x="135" y="200" font-size="21" text-anchor="middle" fill="blue">right ventricle</text><text id="lv" x="266" y="200" font-size="21" text-anchor="middle" fill="red">left ventricle</text>')],
          ['Why is right on the left side of my drawing? Because we look at a person who is facing us.', point('d.rv', 'underline', 'blue')],
          ['The gaps in the floor are doors, the valves. They open only one way, so blood can never flow back.', draw('d', '<path id="v1" d="M118 130 L134 154 M152 130 L136 154" stroke="green" stroke-width="3"/><path id="v2" d="M248 130 L264 154 M282 130 L266 154" stroke="green" stroke-width="3"/>')],
          ['The left ventricle has the thickest wall. It must push blood all the way to your toes.', point('d.lv', 'circle')],
        ], ['Why is the wall of the left ventricle so thick?', 'It pumps blood to the whole body', ['It stores more oxygen', 'It pumps to the lungs', 'It must keep warm'], 'The right side only pumps to the lungs nearby. The left side needs far more force.']),
        board('Two loops', [
          ['Now follow the blood. It does not run in one circle, but in two, like an eight.', title('Two loops')],
          ['Blood from the body comes back to the right side. It has given away its oxygen.', write('a', '1. Body to right side: little oxygen', 'blue')],
          ['The right side pumps it to the lungs. That is the short loop.', write('b', '2. Right side to the lungs', 'blue')],
          ['There it picks up fresh oxygen, and gives away carbon dioxide, which you breathe out.', write('c', '3. Lungs: oxygen in', 'green')],
          ['Then it returns to the left side, bright red now.', write('d', '4. Lungs to left side', 'red')],
          ['And the left side sends it out to the whole body. That is the long loop.', write('e', '5. Left side to the body', 'red')],
          ['One full round takes about one minute when you rest.', point('e', 'underline')],
          ['Keep this sentence: right side to the lungs, left side to the body.', point('b', 'circle')],
        ], ['Where does the right side of the heart pump the blood?', 'To the lungs', ['To the brain', 'To the legs', 'To the left side directly'], 'The blood must first pick up oxygen before the left side sends it to the body.']),
        board('Lub dub', [
          ['Put your ear on someone’s chest, and you hear: lub dub, lub dub. What is that?', title('Lub dub')],
          ['It is not the muscle. It is the doors slamming shut!', write('n1', '- The sound of closing valves', 'blue')],
          ['Lub: the ventricles squeeze, and the doors to the upper rooms close.', write('n2', '- Lub: doors to the atria close', 'red')],
          ['Dub: the ventricles relax, and the doors to the big vessels close.', write('n3', '- Dub: doors to the vessels close', 'green')],
          ['And who gives the rhythm? The heart has its own little clock, a spot that sends out a tiny electric signal.', write('n4', '- Its own clock: the sinus node')],
          ['So the heart beats without any order from the brain. The brain only says: faster, or slower.', point('n4', 'circle')],
        ], ['What makes the sound of your heartbeat?', 'The valves closing', ['The lungs filling', 'Blood hitting the ribs', 'Electric sparks'], 'Each beat has two sounds, because two pairs of valves close one after the other.']),
        board('Keep it healthy', [
          ['The heart feeds itself with blood, too, through thin vessels on its surface.', title('Keep it healthy')],
          ['If fat blocks one of them, a part of the muscle gets no oxygen. That is a heart attack.', write('n1', '- Blocked vessel: heart attack', 'red')],
          ['Pressure or pain in the chest that does not stop, pain in the arm, cold sweat: call an ambulance at once. Every minute counts.', write('n2', '- Chest pain that stays: call for help', 'red')],
          ['And how do you protect it? Move. The heart is a muscle, and training makes it stronger.', write('n3', '- Move every day', 'green')],
          ['A trained heart pumps more with each beat, so it can beat more slowly at rest.', point('n3', 'underline')],
          ['Do not smoke, eat vegetables, and sleep enough.', write('n4', '- No smoking, good food, sleep', 'green')],
          ['It works for you all your life. Be kind to it.', point('n3', 'tick', 'green')],
        ]),
      ],
      ['The heart is a muscle that pumps blood through two loops.', 'It has four rooms: two atria on top and two ventricles below.', 'The right side pumps to the lungs, the left side to the body.', 'Valves let blood flow only one way, and their closing makes the heartbeat.'],
      [
        ['Which part pumps blood out to the whole body?', 'The left ventricle', ['The right ventricle', 'The left atrium', 'The right atrium'], 'It is the strongest room, with the thickest wall.'],
        ['What is the job of the valves?', 'They let blood flow only one way', ['They make the blood warm', 'They give the rhythm', 'They clean the blood'], 'They are doors that close when blood tries to go back.'],
        ['Where does the blood pick up oxygen?', 'In the lungs', ['In the heart', 'In the stomach', 'In the brain'], 'The short loop leads through the lungs, and there oxygen enters the blood.'],
        ['Who gives the rhythm of the heart?', 'A small spot in the heart itself', ['The lungs', 'The stomach', 'The left ventricle'], 'The sinus node sends out an electric signal for every beat.'],
      ],
    ),
    deeper: [
      board('Going deeper: how much does it pump?', [
        ['Doctors want numbers. So how much blood does your heart really move?', title('Cardiac output')],
        ['Multiply two things: beats per minute, and blood per beat.', formula('f', '\\text{output} = \\text{heart rate} \\cdot \\text{stroke volume}')],
        ['At rest, that is about seventy beats, with seventy millilitres each.', formula('a', '70 \\cdot 70 \\text{ ml} = 4900 \\text{ ml}', 'black')],
        ['Almost five litres a minute. That is all the blood you have!', formula('b', '\\approx 5 \\text{ litres per minute}', 'green')],
        ['When you run, both numbers go up. An untrained person reaches about twenty litres, and a top athlete can reach thirty-five.', write('n1', '- Running: 20 litres or more', 'red')],
        ['And a trained heart gives more blood per beat. So it needs only fifty beats for the same five litres.', formula('c', '50 \\cdot 100 \\text{ ml} = 5 \\text{ litres}', 'black')],
        ['That is why athletes have a slow pulse.', point('c', 'circle')],
      ], ['A heart beats 60 times a minute and pumps 80 ml each time. How much is that per minute?', '4.8 litres', ['1.4 litres', '7.5 litres', '48 litres'], 'Sixty times eighty is 4800 millilitres.']),
      board('Going deeper: blood pressure', [
        ['One hundred twenty over eighty. You have heard it at the doctor. What does it mean?', title('Blood pressure')],
        ['The first number is the pressure while the heart squeezes. It is called systolic.', write('n1', '- 120: the heart squeezes', 'red')],
        ['The second one is the pressure while it rests between two beats. That is diastolic.', write('n2', '- 80: the heart rests', 'blue')],
        ['Why is it not zero in between? The big vessels are stretchy, like a balloon, and keep pushing.', write('n3', '- Stretchy vessels keep pushing', 'green')],
        ['If the pressure is too high for years, it damages the vessels, the heart, the brain and the kidneys.', write('n4', '- Too high for years: damage', 'red')],
        ['You do not feel it. That is why it is worth measuring now and then.', point('n4', 'circle')],
      ]),
    ],
    answers: [
      [['why does the heart have two sides', 'why are there two loops', 'why do we need two loops'], ['After the lungs, the blood has lost most of its pressure. So it comes back to the heart for a second push.', 'And the wall between the sides keeps blood with much oxygen apart from blood with little oxygen.']],
      [['why does the heart beat faster when I run', 'why does my heart beat faster'], ['Your muscles need more oxygen when you run. So the blood has to go around faster.', 'The brain sends a signal, and hormones such as adrenaline help. That is why it also races when you are scared.']],
      [['what is a heart attack', 'what causes a heart attack'], ['A heart attack happens when a vessel that feeds the heart muscle is blocked, mostly by fat and a blood clot.', 'The muscle behind it gets no oxygen and begins to die. So call an ambulance at once.']],
      [['what is a normal heart rate', 'what is a normal pulse'], ['For adults at rest, sixty to one hundred beats a minute is normal. Children are faster, and athletes are often slower.']],
      [['is blood blue', 'why are veins blue', 'why is blood drawn blue'], ['Blood is never blue. With much oxygen it is bright red, and with little oxygen it is dark red.', 'Veins look blue because of the way light passes through your skin. In drawings, blue only means little oxygen.']],
      [['does the brain control the heart', 'can the heart beat without the brain'], ['The heart has its own clock and beats by itself.', 'The brain only tells it to go faster or slower.']],
    ],
  },
]
export default topics
