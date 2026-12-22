import { board, lesson, point, title, write, type ReadyTopic } from './kit'

const topics: ReadyTopic[] = [
  {
    title: 'World War II: how it began and ended',
    description: 'From a broken peace to the deadliest war in history, and the world it left behind.',
    lesson: lesson(
      'World War II: how it began and ended',
      [
        board('The big picture', [
          ['More than sixty million people died in six years. How could that happen, only twenty years after the First World War?', title('The big picture')],
          ['World War Two was a war between two groups of countries, from 1939 to 1945. It was fought on almost every ocean and in most parts of the world.', write('n1', '- 1939 to 1945, all over the world', 'blue')],
          ['On one side, the Axis: mainly Germany, Italy and Japan.', write('n2', '- Axis: Germany, Italy, Japan', 'red')],
          ['On the other side, the Allies: mainly Britain, the Soviet Union, the United States and China.', write('n3', '- Allies: Britain, USSR, USA, China', 'green')],
          ['France was one of the Allies, too, but it was occupied for four years.', point('n3', 'underline')],
          ['Most of the dead were not soldiers. They were ordinary people.', write('n4', '- Most victims were civilians')],
          ['Keep these two groups in mind, then the rest is much easier to follow.', point('n2', 'circle')],
        ], ['Which countries were the main Axis powers?', 'Germany, Italy and Japan', ['Britain, France and Poland', 'Germany, China and Spain', 'The USA and the Soviet Union'], 'These three signed a pact in 1940. The countries that fought them were the Allies.']),
        board('Why it began', [
          ['Wars do not fall from the sky. Let us look for the causes.', title('Why it began')],
          ['Germany had lost the First World War. The peace treaty of Versailles took land and demanded huge payments. Many Germans felt humiliated.', write('a', '- 1919: a bitter peace', 'blue')],
          ['Then came the Great Depression. In 1932, almost one in three German workers had no job.', write('b', '- 1929: no work, no hope')],
          ['In such times, many people listen to those who promise simple answers and blame others. Hitler blamed the Jews, and he promised a strong Germany.', write('c', '- 1933: Hitler takes power', 'red')],
          ['He built up the army and took Austria and Czechoslovakia. Britain and France gave in, because they feared another war.', write('d', '- 1938: others give in')],
          ['In Asia, Japan wanted land and oil, and had attacked China in 1937.', write('e', '- 1937: Japan attacks China', 'red')],
          ['Anger, poverty, and leaders who wanted conquest. That mixture was the cause.', point('c', 'circle')],
        ], ['Why did Britain and France give in to Hitler in 1938?', 'They wanted to avoid another war', ['They were his allies', 'They had no army at all', 'They wanted land in the east'], 'The memory of the First World War was still fresh. This policy is called appeasement.']),
        board('The war in five steps', [
          ['Now the war itself. Five dates are enough for the thread of the story.', title('Five steps')],
          ['On the first of September 1939, Germany attacks Poland. Two days later, Britain and France declare war.', write('a', '1. 1939: Poland is attacked', 'red')],
          ['In 1940, Germany overruns Denmark, Norway, the Netherlands, Belgium and France. Britain holds out.', write('b', '2. 1940: France falls', 'red')],
          ['1941 changes everything. In June, Germany attacks the Soviet Union. In December, Japan bombs Pearl Harbor, and the United States join the war.', write('c', '3. 1941: USSR and USA are in', 'blue')],
          ['In the winter of 1942 to 43, a whole German army is lost at Stalingrad. The tide turns.', write('d', '4. 1943: Stalingrad, the turn', 'green')],
          ['On the sixth of June 1944, D-Day, the Allies land in Normandy. Now Germany is pressed from both sides.', write('e', '5. 1944: D-Day', 'green')],
          ['If you remember one turning point, take the third one. After 1941, the Allies had far more people, factories and oil.', point('c', 'circle')],
        ], ['What brought the United States into the war?', 'The attack on Pearl Harbor', ['The attack on Poland', 'D-Day', 'The fall of France'], 'Japan attacked the American fleet in Hawaii on 7 December 1941.']),
        board('The Holocaust', [
          ['We cannot speak about this war without its darkest part.', title('The Holocaust')],
          ['The Nazis murdered six million Jews: men, women and children. It is called the Holocaust, or in Hebrew, the Shoah.', write('n1', '- Six million Jews murdered', 'red')],
          ['It began with laws and insults. First Jews lost their rights, then their work and their homes.', write('n2', '- It began with words and laws')],
          ['Then they were forced into ghettos and shot, or taken by train to camps like Auschwitz, built for killing.', write('n3', '- Ghettos, shootings, death camps', 'red')],
          ['Hundreds of thousands of Roma and disabled people were murdered as well, and millions of Soviet prisoners and Polish civilians.', write('n4', '- Roma, disabled people, many others')],
          ['It did not start with camps. It started with treating some people as worth less than others.', point('n2', 'circle')],
          ['That is why we still learn about it today.'],
        ], ['How did the persecution of the Jews begin?', 'With hate speech and laws against them', ['With the war in 1945', 'With D-Day', 'With the attack on Pearl Harbor'], 'Rights were taken away step by step, years before the mass murder started.']),
        board('The end, and what came after', [
          ['How did it end, and what is left of it today?', title('The end')],
          ['In April 1945, Soviet troops stand in Berlin, and Hitler kills himself. On the eighth of May, the war in Europe is over.', write('a', '- 8 May 1945: over in Europe', 'green')],
          ['Japan fights on. In August, the United States drop atomic bombs on Hiroshima and Nagasaki. Japan gives up, and signs on the second of September.', write('b', '- 2 September 1945: over in Asia', 'green')],
          ['Whether those bombs were needed is a question people still argue about.', point('b', 'underline')],
          ['After the war, countries founded the United Nations, to talk before they shoot.', write('c', '- 1945: the United Nations', 'blue')],
          ['But the winners soon split into East and West. The Cold War began, and Germany was divided for forty years.', write('d', '- Cold War: East against West', 'red')],
          ['And in Europe, old enemies began to work together. That became the European Union.', write('e', '- Old enemies became partners', 'blue')],
          ['From a bitter peace to a better one. That may be the most important lesson of all.', point('e', 'circle')],
        ]),
      ],
      ['World War II lasted from 1939 to 1945, between the Axis and the Allies.', 'A bitter peace, poverty and leaders who wanted conquest led to it.', 'Six million Jews were murdered in the Holocaust.', 'It led to the United Nations, the Cold War and a new Europe.'],
      [
        ['Which event started the war in Europe?', 'The German attack on Poland', ['The attack on Pearl Harbor', 'D-Day', 'The treaty of Versailles'], 'It began on 1 September 1939.'],
        ['Why was 1941 so important?', 'The Soviet Union and the USA entered the war', ['Hitler died', 'The atomic bomb was dropped', 'France was freed'], 'From then on, the Allies had far more people and factories.'],
        ['What was D-Day?', 'The landing of the Allies in Normandy', ['The end of the war in Asia', 'The attack on Poland', 'The first atomic bomb'], 'On 6 June 1944, the Allies came back to France by sea.'],
        ['What was founded in 1945 to help keep the peace?', 'The United Nations', ['The Axis', 'The Roman Empire', 'The League of Nations'], 'The League of Nations was the older attempt from 1920, and it had failed.'],
      ],
    ),
    deeper: [
      board('Going deeper: why did the Allies win?', [
        ['In 1941, the Axis looked unbeatable. Four years later it was over. Why?', title('Why the Allies won')],
        ['First: factories. In 1944, the United States alone built more planes than Germany and Japan together.', write('n1', '- Factories: far more of everything', 'blue')],
        ['Second: oil. Germany and Japan had almost none of their own. Tanks without fuel do not drive.', write('n2', '- Oil: the Axis ran short', 'red')],
        ['Third: the Soviet Union. About three quarters of the losses of the German army happened on the Eastern Front.', write('n3', '- The Eastern Front decided it', 'red')],
        ['Fourth: secrets. In Bletchley Park, the British read coded German messages.', write('n4', '- Broken codes', 'green')],
        ['And fifth: mistakes. Hitler attacked the Soviet Union before Britain was beaten, so he had to fight on two sides.', write('n5', '- Two fronts at once')],
        ['A good exam answer names several reasons, and says which one weighed most.', point('n3', 'circle')],
      ], ['Why was the lack of oil so serious for the Axis?', 'Tanks, planes and ships need fuel', ['Oil was used as money', 'Soldiers needed it for food', 'It was only needed in peace'], 'A modern army cannot move without fuel, and the Axis had few oil fields.']),
    ],
    answers: [
      [['why did world war 2 start', 'what caused world war 2', 'what were the causes of the war', 'why did the war start'], ['It started when Germany attacked Poland on 1 September 1939.', 'Behind it were a bitter peace after 1918, poverty and unemployment, and leaders in Germany, Italy and Japan who wanted to conquer land.']],
      [['how many people died', 'how many people died in world war 2'], ['Historians estimate between sixty and eighty-five million people. Most of them were civilians.', 'The Soviet Union and China lost the most people.']],
      [['who won world war 2', 'who won the war'], ['The Allies won: above all the Soviet Union, the United States, Britain and China.', 'Germany gave up in May 1945, and Japan in August. The papers were signed on 2 September.']],
      [['who was Hitler', 'how did Hitler come to power'], ['Adolf Hitler led the Nazi party and became chancellor of Germany in January 1933.', 'Within months, he had banned other parties and turned the country into a dictatorship. He started the war and ordered the Holocaust.']],
      [['why did the usa drop the atomic bomb', 'why was the atomic bomb used'], ['The American government said it wanted to end the war quickly, and avoid an invasion of Japan with many dead.', 'Others say that Japan was close to giving up, and that the bombs were also a signal to the Soviet Union. Historians still argue about it.']],
      [['what was the cold war'], ['The Cold War was the long conflict between the United States and the Soviet Union after 1945.', 'It was called cold because the two never fought each other directly.']],
    ],
  },
]
export default topics
