import { board, draw, formula, lesson, point, title, write, type ReadyTopic } from './kit'

const AXES = '<path d="M60 20 L60 250 L380 250" stroke="black" stroke-width="3" fill="none"/><text x="34" y="34" font-size="19" text-anchor="middle">price</text><text x="334" y="278" font-size="19" text-anchor="middle">amount</text>'

const topics: ReadyTopic[] = [
  {
    title: 'Supply and demand',
    description: 'Buyers, sellers, and the price where they meet.',
    lesson: lesson(
      'Supply and demand',
      [
        board('The buyers', [
          ['It is a hot day, and you want ice cream. At one euro, you buy two. At ten euros, you suddenly are not hungry.', title('Demand: the buyers')],
          ['Let me draw that. Price goes up here, and the amount goes along there.', draw('d', AXES)],
          ['When the price is high, people buy little. When it is low, they buy a lot. So this line goes down.', draw('d', '<path id="dem" d="M90 50 L340 226" stroke="blue" stroke-width="3.5"/><text x="352" y="216" font-size="20" text-anchor="middle" fill="blue">D</text>')],
          ['This is the demand curve: how much people want to buy at each price.', write('n1', '- Demand: what buyers want', 'blue')],
          ['Higher price, fewer buyers. That is called the law of demand.', write('n2', '- Price up, demand down')],
          ['So we move along this line whenever the price changes.', point('d.dem', 'underline')],
        ]),
        board('The sellers', [
          ['Now stand on the other side of the counter. You sell the ice cream.', title('Supply: the sellers')],
          ['Same picture, price and amount.', draw('d', AXES)],
          ['At a high price, it is worth making a lot. You even open on Sunday. At a low price, why bother? So this line goes up.', draw('d', '<path id="sup" d="M90 226 L340 50" stroke="red" stroke-width="3.5"/><text x="354" y="52" font-size="20" text-anchor="middle" fill="red">S</text>')],
          ['This is the supply curve: how much sellers offer at each price.', write('n1', '- Supply: what sellers offer', 'red')],
          ['Higher price, more on offer.', write('n2', '- Price up, supply up')],
          ['Buyers like it low, sellers like it high. So who wins?', point('d.sup', 'arrow')],
        ], ['The price of coffee rises. What will coffee farmers want to do, all else equal?', 'Offer more coffee', ['Offer less coffee', 'Offer the same', 'Stop selling'], 'A higher price makes it more worthwhile to produce and sell.']),
        board('Where they meet', [
          ['Nobody wins. They meet.', title('The balance')],
          ['Put both lines into one picture.', draw('d', `${AXES}<path d="M90 50 L340 226" stroke="blue" stroke-width="3.5"/><text x="354" y="226" font-size="20" text-anchor="middle" fill="blue">D</text><path d="M90 226 L340 50" stroke="red" stroke-width="3.5"/><text x="354" y="52" font-size="20" text-anchor="middle" fill="red">S</text>`)],
          ['Here they cross. At this price, buyers want exactly as much as sellers offer.', draw('d', '<circle id="eq" cx="215" cy="138" r="8" stroke="green" fill="green"/><path d="M215 146 L215 250 M207 138 L60 138" stroke="green" stroke-width="2" stroke-dasharray="6 6"/>')],
          ['This point is called the equilibrium. It simply means balance.', point('d.eq', 'circle', 'green')],
          ['If the price is too high, ice cream is left over, and sellers must lower the price.', write('n1', '- Too high: leftovers', 'red')],
          ['If it is too low, there is a queue, and the last ones get nothing. So the price goes up.', write('n2', '- Too low: queues', 'blue')],
          ['Nobody is in charge, and still the price finds its way to the middle.', write('n3', '- Price moves to the balance', 'green')],
        ], ['The price is set far below the balance. What happens?', 'A shortage: more is wanted than offered', ['Leftovers pile up', 'Nothing changes', 'Demand disappears'], 'At a low price many want to buy, but few want to sell.']),
        board('When the world changes', [
          ['Now a heat wave comes. Suddenly everybody wants ice cream, at any price.', title('When the world changes')],
          ['So the whole demand line moves to the right.', draw('d', `${AXES}<path d="M80 70 L280 226" stroke="blue" stroke-width="2.5"/><path d="M90 226 L340 50" stroke="red" stroke-width="3.5"/><path id="new" d="M160 50 L362 208" stroke="blue" stroke-width="3.5" stroke-dasharray="9 6"/><path d="M168 118 L204 104" stroke="black" stroke-width="2.5" marker-end="url(#arrow)"/>`)],
          ['Look where the lines cross now: further up, and further right.', draw('d', '<circle cx="184" cy="160" r="6" stroke="black" fill="black"/><circle id="e2" cx="238" cy="120" r="8" stroke="green" fill="green"/>')],
          ['So the price goes up, and more is sold.', write('n1', '- More demand: price up', 'blue')],
          ['And if a frost ruins the milk? Then supply shrinks. The price goes up too, but less is sold.', write('n2', '- Less supply: price up', 'red')],
          ['Next time you see a price jump, ask yourself: did the buyers change, or the sellers?', write('n3', 'Ask: which line moved?', 'green')],
          ['With that one question, you already think like an economist.', point('n3', 'circle')],
        ], ['A new machine makes phones much cheaper to build. What happens to their price?', 'It falls, because supply grows', ['It rises, because demand grows', 'It stays the same', 'It falls, because demand shrinks'], 'Cheaper production moves supply to the right, and the balance moves to a lower price.']),
        board('Common mistakes', [
          ['One mix-up is so common that almost every exam asks for it. Let us get it right.', title('Move along or shift?')],
          ['When only the price of ice cream changes, you walk along the same line.', write('n1', '- Price changes: along the line', 'blue')],
          ['When anything else changes, the whole line moves. That is called a shift.', write('n2', '- Anything else: the line shifts', 'red')],
          ['The weather, your income, a new fashion, or the price of something similar: these all shift demand.', write('n3', '- Weather, income, fashion: demand')],
          ['The cost of milk, new machines, or a tax: these shift supply.', write('n4', '- Costs, machines, tax: supply')],
          ['Ask one question: would people want more at the same price? If yes, it is a shift.', point('n2', 'circle')],
        ], ['Ice cream gets cheaper, so people buy more of it. What happened to the demand line?', 'Nothing, we moved along it', ['It shifted right', 'It shifted left', 'It disappeared'], 'Only the price changed, so we walk along the same line.']),
      ],
      ['Demand: the higher the price, the less people buy.', 'Supply: the higher the price, the more sellers offer.', 'The market price settles where both lines cross.', 'When demand or supply shifts, the balance moves.'],
      [
        ['What does the demand curve show?', 'How much people want to buy at each price', ['How much is produced', 'The profit of the seller', 'How prices change over the years'], 'It is the buyers’ side of the market.'],
        ['The price is above the balance. What do you see?', 'Leftover goods', ['Long queues', 'Empty shelves', 'No sellers'], 'Many want to sell and few want to buy.'],
        ['A bad harvest halves the wheat. What happens to the price, all else equal?', 'It rises', ['It falls', 'Nothing', 'It becomes zero'], 'Supply shrinks, so the balance moves to a higher price.'],
        ['Tea becomes fashionable. What happens to price and amount sold?', 'Both rise', ['Both fall', 'Price rises, amount falls', 'Price falls, amount rises'], 'Demand moves right along the supply curve: up and to the right.'],
      ],
    ),
    deeper: [
      board('Going deeper: how strongly do people react?', [
        ['If the price goes up by ten percent, do people buy a little less, or a lot less? That is elasticity.', title('Elasticity')],
        ['Divide the change in amount by the change in price, both in percent.', formula('f', '\\text{elasticity} = \\frac{\\%\\text{ change in amount}}{\\%\\text{ change in price}}')],
        ['Salt gets ten percent more expensive. You still buy it. Demand hardly reacts.', write('n1', '- Salt: hardly reacts', 'blue')],
        ['One brand of chocolate gets ten percent more expensive. You take another one. Demand reacts strongly.', write('n2', '- One chocolate brand: reacts a lot', 'red')],
        ['So the big question is: can you easily replace it, or live without it?', write('n3', '- Easy to replace: reacts strongly')],
        ['That is why taxes on petrol bring in so much money. In the short run, people still have to drive.', point('n1', 'circle')],
      ], ['Which of these will people still buy when the price doubles?', 'Medicine they need', ['One brand of cola', 'Cinema tickets', 'Flowers'], 'There is no easy replacement, so demand hardly reacts to the price.']),
      board('Going deeper: when prices are fixed', [
        ['Sometimes a government fixes a price. What happens then? Our picture tells us.', title('Fixed prices')],
        ['Say rents may not go above a certain limit, and the limit is below the balance.', write('n1', '- Limit below the balance', 'blue')],
        ['Then more people want a flat than there are flats. That is a shortage.', write('n2', '- Too low: shortage', 'red')],
        ['Now the opposite: a minimum price above the balance, for example for butter.', write('n3', '- Minimum above the balance')],
        ['Then more is made than people buy. That is a surplus.', write('n4', '- Too high: surplus', 'red')],
        ['This does not mean such rules are always wrong. Some people gain and some lose, and that is a question of politics.', point('n2', 'underline')],
      ]),
    ],
    answers: [
      [['why do prices rise', 'why does the price go up', 'what makes prices go up'], ['A price rises when people want more than before, or when there is less to sell.', 'In both cases the lines cross higher up: more buyers than goods push the price up.']],
      [['why do prices fall', 'why does the price go down'], ['A price falls when fewer people want something, or when sellers can offer more of it.', 'Then goods are left over, and sellers lower the price to get rid of them.']],
      [['what is inflation', 'why is there inflation'], ['Inflation means that prices in general rise, not only the price of one thing.', 'Supply and demand explain single prices. Inflation is about all of them together, and about how much money there is.']],
      [['who sets the price', 'who decides the price'], ['In a free market nobody decides alone. Sellers try a price, and buyers say yes or no with their money.', 'Step by step, the price moves to where both sides fit.']],
      [['why does the demand curve go down', 'why does demand slope down'], ['At a higher price, some people buy less, and others do not buy at all.', 'So a higher price goes with a smaller amount, and that makes the line go down.']],
    ],
  },
]
export default topics
