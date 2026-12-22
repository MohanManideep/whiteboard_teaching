import { board, draw, lesson, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'The French Revolution',
    description: 'Why it broke out in 1789, what happened, and what it left behind.',
    lesson: lesson(
      'The French Revolution',
      [
        board('An unfair pyramid', [
          ['Paris, 1789. A loaf of bread costs most of a day’s pay. And the richest people hardly pay any tax. How long can that last?', title('France before 1789')],
          ['French society was a pyramid with three levels, called estates.', draw('d', '<path id="pyr" d="M200 20 L370 270 L30 270 Z" stroke="black" stroke-width="3" fill="none"/>')],
          ['At the top, the First Estate: the church.', draw('d', '<path d="M154 88 L246 88" stroke="black" stroke-width="2.5"/><text id="one" x="200" y="76" font-size="18" text-anchor="middle">clergy</text>')],
          ['Below it, the Second Estate: the nobles. Together, these two were only about two percent of the people.', draw('d', '<path d="M108 156 L292 156" stroke="black" stroke-width="2.5"/><text id="two" x="200" y="130" font-size="20" text-anchor="middle">nobles</text>')],
          ['And below, everybody else: farmers, workers, but also doctors and lawyers. The Third Estate.', draw('d', '<text id="three" x="200" y="222" font-size="24" text-anchor="middle" fill="red">everyone else: 98%</text>')],
          ['They carried most of the tax, and had the least to say.', write('n1', '- Pay most, decide least', 'red')],
          ['Now you can feel the pressure building down here.', point('d.three', 'circle')],
        ]),
        board('Why it exploded', [
          ['Unfair, yes. But it had been unfair for centuries. So why now? Three things came together.', title('Why in 1789?')],
          ['First, the king was broke. Wars, also the one helping America become independent, had emptied the treasury.', write('n1', '- The state is bankrupt', 'red')],
          ['Second, the harvest of 1788 was terrible, and bread prices shot up.', write('n2', '- Bad harvest, dear bread', 'red')],
          ['And third, there were new ideas. Thinkers of the Enlightenment asked: why should birth decide who rules?', write('n3', '- New ideas: all are equal', 'blue')],
          ['Think of dry wood, a hot summer, and a spark.', point('n1', 'arrow')],
          ['King Louis the Sixteenth needed money. So he called an old assembly, for the first time in 175 years. That was the spark.', write('n4', '- King calls the Estates-General')],
        ], ['Why did the king call the Estates-General in 1789?', 'He needed money', ['He wanted to step down', 'He was celebrating a victory', 'He wanted a war with America'], 'The state was nearly bankrupt, and new taxes needed support.']),
        board('What happened', [
          ['From here on, things moved fast. Let us put them on a line.', title('Ten wild years')],
          ['June 1789: the Third Estate breaks away and calls itself the National Assembly. They speak for the nation now.', draw('d', '<path d="M90 10 L90 290" stroke="black" stroke-width="3"/><circle cx="90" cy="34" r="6" stroke="red" fill="red"/><text x="76" y="40" font-size="19" text-anchor="end">June 1789</text><text id="e1" x="108" y="40" font-size="19">National Assembly</text>')],
          ['On the fourteenth of July, a crowd storms the Bastille, a royal prison and fortress. It is still the national holiday of France.', draw('d', '<circle cx="90" cy="88" r="6" stroke="red" fill="red"/><text x="76" y="94" font-size="19" text-anchor="end">July 1789</text><text id="e2" x="108" y="94" font-size="19" fill="red">Storming of the Bastille</text>')],
          ['In August, they declare the rights of man: people are born free and equal.', draw('d', '<circle cx="90" cy="142" r="6" stroke="red" fill="red"/><text x="76" y="148" font-size="19" text-anchor="end">Aug 1789</text><text id="e3" x="108" y="148" font-size="19">Rights of Man</text>')],
          ['1792: France becomes a republic. And in January 1793, the king is executed.', draw('d', '<circle cx="90" cy="196" r="6" stroke="red" fill="red"/><text x="76" y="202" font-size="19" text-anchor="end">1792-93</text><text id="e4" x="108" y="202" font-size="19">Republic, king executed</text>')],
          ['And in 1799, a young general takes power. His name is Napoleon.', draw('d', '<circle cx="90" cy="262" r="6" stroke="red" fill="red"/><text x="76" y="268" font-size="19" text-anchor="end">1799</text><text id="e5" x="108" y="268" font-size="19" fill="blue">Napoleon takes over</text>')],
          ['If you remember only one date, take this one.', point('d.e2', 'circle')],
        ], ['What happened on 14 July 1789?', 'A crowd stormed the Bastille', ['The king was executed', 'Napoleon took power', 'France became a republic'], 'The fall of the Bastille became the symbol of the Revolution.']),
        board('The dark side', [
          ['It began with freedom. But then it turned dark.', title('The Terror')],
          ['France was at war with its neighbours, and the leaders saw enemies everywhere, also at home.', write('n1', '- War outside, fear inside')],
          ['From 1793 to 1794, a small committee ruled. Its best known man was Robespierre.', write('n2', '- 1793-94: Robespierre', 'red')],
          ['About seventeen thousand people were officially sentenced to death. Many more died without a trial or in prison.', write('n3', '- About 17,000 executed', 'red')],
          ['In the end, Robespierre himself went to the guillotine.', write('n4', '- In 1794 he falls himself')],
          ['So here is a hard question people still argue about: can you defend freedom with terror?', point('n1', 'underline')],
        ]),
        board('What remains', [
          ['So was it all for nothing? France got an emperor after all.', title('What it left behind')],
          ['No. Three words went around the world: liberty, equality, fraternity.', write('n1', 'Liberty, equality, fraternity', 'blue')],
          ['The old privileges of birth were gone, and they never fully came back.', write('n2', '- Privileges by birth ended', 'green')],
          ['The idea that power comes from the people, not from God or a king, inspired others, from Haiti to Latin America.', write('n3', '- Power comes from the people', 'green')],
          ['Even left and right in politics come from there. It was where people sat in the assembly.', write('n4', '- Left and right in politics')],
          ['So when you hear those words in the news, you hear an echo of 1789.', point('n1', 'highlight')],
        ]),
      ],
      ['Most people paid the taxes but had little say.', 'Debt, hunger and new ideas came together in 1789.', 'The storming of the Bastille on 14 July 1789 is its symbol.', 'The Terror of 1793-94 cost many thousands of lives.', 'Its lasting ideas: equal rights, and power that comes from the people.'],
      [
        ['Who belonged to the Third Estate?', 'Everyone who was not clergy or nobility', ['Only farmers', 'The king’s family', 'Foreign soldiers'], 'About ninety-eight percent of the people, from farmers to lawyers.'],
        ['Which three things came together in 1789?', 'State debt, dear bread and new ideas', ['A plague, a flood and a war with Russia', 'A new king, new land and new taxes on nobles', 'An election, a strike and a famine in England'], 'Money, hunger and the Enlightenment formed the explosive mix.'],
        ['What was the Terror?', 'A period of mass arrests and executions in 1793-94', ['The storming of the Bastille', 'Napoleon’s wars', 'The famine of 1788'], 'The leaders hunted supposed enemies of the Revolution.'],
        ['Who took power in 1799?', 'Napoleon', ['Robespierre', 'Louis XVI', 'Voltaire'], 'General Napoleon Bonaparte ended the Revolution’s last government.'],
      ],
    ),
  },
]
export default topics
