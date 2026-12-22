import { board, draw, lesson, point, title, write, type ReadyTopic } from './kit'

const MOUNTAIN = '<path id="cone" d="M40 230 L165 80 L235 80 L360 230" stroke="black" stroke-width="3" fill="none"/>'

const topics: ReadyTopic[] = [
  {
    title: 'How a volcano works',
    description: 'What is under the mountain, why it erupts, and why some volcanoes flow and others explode.',
    lesson: lesson(
      'How a volcano works',
      [
        board('What is a volcano?', [
          ['Shake a bottle of cola and open it. It shoots out, right? A volcano works in a very similar way.', title('What is a volcano?')],
          ['A volcano is an opening in the ground where melted rock, ash and gas come out from below.', write('n1', '- An opening where hot rock comes out', 'blue')],
          ['Often a mountain grows around it, layer after layer. Here is one, cut in half.', draw('d', MOUNTAIN)],
          ['Deep below sits a big pocket of melted rock. It is called the magma chamber.', draw('d', '<ellipse id="chamber" cx="200" cy="268" rx="80" ry="24" stroke="red" stroke-width="3" fill="none"/><text x="290" y="282" font-size="24" fill="red">magma</text>')],
          ['A pipe leads up to the top. That is the vent.', draw('d', '<path id="vent" d="M194 245 L194 84 M206 245 L206 84" stroke="red" stroke-width="2.5" fill="none"/>')],
          ['And the bowl at the top is the crater.', draw('d', '<path id="crater" d="M165 80 Q200 104 235 80" stroke="black" stroke-width="3" fill="none"/><text x="246" y="76" font-size="24">crater</text>')],
          ['Melted rock below the ground is called magma. Once it is out, we call it lava. Same stuff, two names.', write('n2', '- Below: magma. Outside: lava', 'red')],
        ], ['What is the difference between magma and lava?', 'Magma is below the ground, lava is outside', ['Lava is hotter', 'Magma is made of ash', 'They come from different volcanoes'], 'It is the same melted rock. The name changes when it reaches the surface.']),
        board('Why it erupts', [
          ['So why does it not simply stay down there?', title('Why it erupts')],
          ['First: magma is lighter than the solid rock around it. So it slowly rises, like a cork in water.', write('a', '1. Magma is lighter, so it rises', 'blue')],
          ['Second: there is gas dissolved in it, like in a closed bottle of cola.', write('b', '2. Gas is trapped inside')],
          ['Third: higher up, there is less weight pressing on it. So the gas makes bubbles, and they need space.', write('c', '3. Higher up: bubbles grow', 'red')],
          ['The pressure builds, until the rock on top cannot hold it any more.', write('d', '4. The rock breaks: eruption!', 'red')],
          ['So the gas is the engine of the eruption. Remember the bottle.', point('c', 'circle')],
        ], ['What drives an eruption, like in a shaken bottle of cola?', 'Gas bubbles that expand', ['Wind above the crater', 'Rain in the vent', 'The heat of the sun'], 'Gas comes out of the magma when the pressure drops, and the bubbles push everything up.']),
        board('Gentle or violent', [
          ['Some volcanoes flow quietly, and others explode. The secret is how thick the magma is.', title('Gentle or violent?')],
          ['Think of water and honey. Blow air through water, and the bubbles escape easily.', write('n1', '- Runny magma: gas escapes, lava flows', 'green')],
          ['Now blow through honey. The bubbles get stuck, and then it spits.', write('n2', '- Thick magma: gas is trapped, explosion', 'red')],
          ['Runny lava flows far, and makes wide, flat mountains. They are called shield volcanoes, like in Hawaii.', draw('d', '<path id="shield" d="M20 120 Q200 50 380 120" stroke="green" stroke-width="3" fill="none"/><text x="200" y="146" font-size="24" text-anchor="middle" fill="green">shield volcano</text>')],
          ['Thick lava piles up into steep cones. These are stratovolcanoes, like Mount Fuji or Vesuvius.', draw('d', '<path id="strato" d="M110 270 L190 168 L210 168 L290 270" stroke="red" stroke-width="3" fill="none"/><text x="200" y="294" font-size="24" text-anchor="middle" fill="red">stratovolcano</text>')],
          ['So you can guess the character of a volcano from its shape. Flat is mostly calm, steep can be dangerous.', point('d.strato', 'circle')],
        ], ['Why do volcanoes with thick, sticky magma explode?', 'The gas cannot escape easily', ['The lava is colder than ice', 'They are taller', 'They have no crater'], 'Trapped gas builds up pressure until it breaks free all at once.']),
        board('Where volcanoes are', [
          ['Volcanoes are not spread evenly. Most of them stand in long lines. Why?', title('Where are they?')],
          ['The outer shell of the Earth is broken into huge pieces, called plates. They move about as fast as your fingernails grow.', write('n1', '- Plates move a few cm a year', 'blue')],
          ['Where two plates pull apart, magma fills the gap. Iceland is such a place.', write('n2', '- Plates pull apart: Iceland', 'green')],
          ['Where one plate dives under another, the rock deep down begins to melt. That happens all around the Pacific.', write('n3', '- One dives under: Ring of Fire', 'red')],
          ['And a few sit in the middle of a plate, above a hot spot, like Hawaii.', write('n4', '- Hot spot below: Hawaii')],
          ['About three quarters of the active volcanoes on land belong to the Ring of Fire around the Pacific.', point('n3', 'circle')],
        ]),
        board('Danger and gift', [
          ['Volcanoes are dangerous. But millions of people live next to them. Are they crazy? Not at all.', title('Danger and gift')],
          ['The biggest danger is usually not the lava. You can often walk away from it.', write('n1', '- Lava: mostly slow')],
          ['It is the hot cloud of gas and ash that races down the slope, faster than a car. In the year 79, it destroyed Pompeii.', write('n2', '- Hot ash clouds: fast and deadly', 'red')],
          ['On the other side, old ash makes very good soil.', write('n3', '- Good soil for farming', 'green')],
          ['And the heat below gives energy. In Iceland, it warms most houses.', write('n4', '- Heat and electricity', 'green')],
          ['Scientists watch volcanoes for small earthquakes, swelling ground and new gas, and so they can often warn people in time.', write('n5', '- Signs: quakes, swelling, gas', 'blue')],
          ['Now you know what goes on under the mountain.', point('n5', 'tick', 'green')],
        ]),
      ],
      ['A volcano is an opening where magma, ash and gas reach the surface.', 'Gas in the rising magma drives the eruption.', 'Runny magma flows, thick magma explodes.', 'Most volcanoes stand where plates of the Earth meet.'],
      [
        ['What is a magma chamber?', 'A pocket of melted rock below the volcano', ['The bowl at the top', 'A cave full of ash', 'A cooled lava flow'], 'It lies below the ground and feeds the volcano.'],
        ['A volcano is wide and flat. What do you expect?', 'Runny lava that flows calmly', ['Violent explosions', 'No lava at all', 'Only steam'], 'Runny lava spreads far before it cools, and that makes a flat shield.'],
        ['Why are there so many volcanoes around the Pacific?', 'Plates dive under other plates there', ['The water is warm', 'The islands are old', 'It rains a lot'], 'Where a plate sinks, rock melts deep below and rises.'],
        ['What destroyed Pompeii in the year 79?', 'Hot clouds of ash and gas', ['A slow lava river', 'A flood', 'A fire in the city'], 'Such clouds are far faster than lava, so people could not escape.'],
      ],
    ),
    deeper: [
      board('Going deeper: why the rock melts', [
        ['Here is a puzzle. The rock deep below is mostly solid, although it is very hot. So what makes it melt?', title('Three ways to melt rock')],
        ['High pressure keeps rock solid. So the first way is to lower the pressure. That happens where plates pull apart.', write('n1', '- Less pressure: plates pull apart', 'blue')],
        ['The second way is to add water. A sinking plate brings water down, and wet rock melts at a lower temperature.', write('n2', '- Add water: a plate sinks', 'green')],
        ['It is a little like salt on an icy road: something is mixed in, and the melting point drops.', point('n2', 'underline')],
        ['The third way is extra heat from below. That is what a hot spot does.', write('n3', '- Extra heat: a hot spot', 'red')],
        ['Sticky magma also has more silica in it, the stuff that sand and glass are made of.', write('n4', '- More silica: thicker magma')],
        ['So the place decides how the rock melts, and that decides how the volcano behaves.', point('n4', 'circle')],
      ], ['Why does a sinking plate lead to melted rock?', 'It brings water, which lowers the melting point', ['It rubs until it burns', 'It pushes the pressure to zero', 'It lets the sun in'], 'Wet rock melts at a lower temperature than dry rock.']),
    ],
    answers: [
      [['why do volcanoes erupt', 'why does a volcano erupt', 'what makes a volcano erupt'], ['Magma is lighter than the rock around it, so it rises. On its way up, the gas in it forms bubbles.', 'The bubbles need space and push, until the rock on top breaks.']],
      [['how hot is lava', 'what is the temperature of lava'], ['Fresh lava is between about 700 and 1200 degrees Celsius. That is three to five times as hot as a very hot kitchen oven.']],
      [['what is the biggest volcano', 'what is the largest volcano'], ['The largest active volcano on Earth is Mauna Loa in Hawaii. It is more than four kilometres above the sea, and even more of it lies below.', 'The tallest one we know is on Mars: Olympus Mons, about twenty-two kilometres high.']],
      [['can we predict eruptions', 'can scientists predict a volcano'], ['Often, yes, but not to the hour. Small earthquakes, swelling ground and new gases are warning signs.', 'In 1991, tens of thousands of people were saved at Mount Pinatubo in this way.']],
      [['what is the ring of fire'], ['The Ring of Fire is a long belt of volcanoes and earthquakes around the Pacific Ocean.', 'There, plates of the Earth sink under other plates, and rock melts below.']],
      [['what is the difference between active dormant and extinct', 'what does dormant mean'], ['An active volcano erupts or could erupt soon. A dormant one is asleep, but it can wake up.', 'An extinct one will most likely never erupt again, because its magma supply is gone.']],
    ],
  },
]
export default topics
