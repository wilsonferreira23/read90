import type { ReadingText } from '../../domain/types.ts'
import { shuffle } from '../util.ts'

/** Textos originais escritos por IA. Pessoas, lugares e empresas são fictícios; fatos de ciência e história são gerais e estáveis. */
const T: [day: number, title: string, text: string][] = [
  [1, 'My small street', `
My name is Bia. I am from Santos. This is my street. It is small and quiet.

The blue house is my house. The yellow house is old. Mr. Tito is my neighbor. He is 80 years old, and he is very funny. His dog is Rex. Rex is big, but he is not dangerous. He is a good friend.

The café is on the corner. The coffee is hot, and the bread is fresh. Ana is the owner. She is always happy.

It is a simple street. It is my favorite place.`],
  [3, 'What is in the bag?', `
This is a black bag. It is on a bus, but it is not my bag. The bus is empty. It is late.

What is in the bag? A book, an apple, two pens and a small red box. There is a name in the book: Laura Reis. There is a phone number, too.

What is in the red box? It is a ring. It is old and beautiful.

I am at home now. Laura is on the phone. She is very happy. The ring is from her grandmother.

“Are you an angel?” she asks.

No. I am a bus driver.`],
  [4, 'Three friends, one band', `
We are a band. We are not famous, but we are happy.

Caio is the singer. He is tall and a little shy. Lu is on the drums. She is a nurse, and she is always tired on Fridays. I am Davi. My guitar is older than me!

Our garage is the studio. It is small and very hot. The neighbors are nice, but their baby is not a fan. He is asleep at eight, so we are quiet at eight.

Our first show is on Saturday. The place is a pizza restaurant. The tickets are free. Are we ready? No. Are we nervous? Yes. Is it fun? Always.`],
  [5, 'The smallest museum', `
In my town, there is a very small museum. It is in an old elevator! There is one chair, one lamp and one wall with photos.

There are twelve photos on the wall. They are pictures of the town a hundred years ago. There is a horse in the main square. There are no cars. There is a boy with a big hat. He is not happy. Maybe the hat is not his.

There is space for two people in the museum. Is there a line? Yes, on Sundays. Is there a shop? No. There is only a box for coins and a sign: “Thank you. Please close the door.”`],
  [6, 'Where is the cat?', `
Our cat is not in the kitchen. His food is on the floor, but he is not there. He is not on the sofa. He is not under the bed. The window in the bedroom is open. Oh, no!

I am in the street now. It is dark. My brother is at the bus stop with a light. My mother is at the gate. “Nico! Nico!” The neighbors are at their windows.

Is he in the tree? No, that is a bird. Is he behind the car? No, that is a bag.

It is ten at night. We are at home again, and we are sad. My father opens the washing machine. Two green eyes are in there, on the clean towels.`],
  [7, 'A morning at the market', `
It is six in the morning, and the market is full of color. The oranges are in big boxes. The fish is on ice. There is music on a small radio.

Dona Rosa is at her table. Her tomatoes are red and sweet. They are not cheap, but they are the best in the city. “Is this your garden?” I ask. “It is my life,” she says.

There is a man with a parrot. The parrot is green and very rude. “You are late! You are late!” it says to everybody.

At noon, the market is empty. The boxes are in the trucks. The street is wet and clean. Only the parrot is still there.`],
  [8, 'A day on a small island', `
Marta lives on a small island. Only forty people live there. She teaches at the school. She has six students, and two of them are her children.

Every morning, she walks to the beach and looks at the sea. When the wind is strong, the boat does not come. No boat means no bread, no mail and no new teacher.

She likes the silence. Her husband likes it, too, but he misses the movies. On Friday nights, the families put a white sheet on the school wall and watch an old film together. The children always want the same one. Everybody knows the end, and everybody cries.`],
  [9, 'The man who fixes clocks', `
Mr. Abreu fixes clocks. He works in a very small shop near the train station. He opens at ten and closes at four. He has more than two hundred clocks, and they all tell a different time.

“Which one is right?” people ask.

He points to his stomach. “This one. It says lunch.”

He works slowly. He uses a small light and a very small tool. He never talks when he works, but he sings. Sometimes a clock takes a day. Sometimes it takes a month.

His daughter sells watches on the internet. She sells fifty in a week. He fixes two. They have lunch together every day, and they never talk about work.`],
  [10, 'Things I do not own', `
I live without a car. There is no television in my home, and I do not want one. My friends do not understand me.

I live in a small apartment in a big city. I take the bus, and I read on the way. My neighbor has a washing machine, and I have a good oven. She washes my clothes, and I make her bread. We do not use money.

My life is not perfect. I do not like the bus when it rains. My sister lives far away, and I do not see her every month. But I do not work on Saturdays, and I sleep well.

Do I need more things? I do not think so. Well, maybe a new pair of shoes.`],
  [11, 'Do plants sleep?', `
Do plants sleep? They do not have eyes, and they do not dream. But many plants change at night.

Some flowers close when the sun goes down. They open again in the morning. The leaves of some trees move down in the dark and go up with the light. Why do they do that? Scientists have different answers. Maybe the plant saves water. Maybe it keeps warm.

Do you have a bean plant at home? Look at its leaves at noon. Then look again at ten at night. Do you see a difference?

A plant does not have a clock on the wall, but it has a clock inside. It knows when the day begins.`],
  [12, 'Questions for a night guard', `
Where do you work?
At the art museum. I start at ten at night.

What do you do all night?
I walk. I check the doors. I drink a lot of coffee.

Who else is there?
Nobody. Well, four hundred people in the paintings.

Do you feel afraid?
No. The museum is quiet, but it is not silent. The wood makes noise. The old lamps make noise, too. I know every sound.

Which painting do you like?
The small one in Room 6. A woman reads a letter. She does not smile, and she does not cry. Every night I ask, “What does it say?” She never tells me.

When do you go home?
At six. I have breakfast, and my kids go to school.`],
  [13, 'The last bus on Fridays', `
Bus 40 leaves the square at half past eleven. On Fridays, it is always full. The driver, Wanda, knows many of the people by name.

A cook gets on with a bag of warm rolls. He gives one to Wanda, and he keeps one for his wife. A student sleeps with her head on the window. Wanda wakes her up at the right stop, every week. Two brothers get on with a big drum. They do not play it on the bus. Wanda has one rule, and that is the rule.

The trip takes fifty minutes. At the end, there is only one old man. He does not live near the last stop. He lives near the first one. He takes the bus because he likes the lights of the city at night.

Wanda never asks him for a ticket on the way back.`],
  [14, 'How a pencil works', `
Many people say that a pencil has lead inside. It does not. The black part is graphite, and graphite is a kind of carbon. It is soft, so it leaves a dark line on the paper.

Pencil makers mix graphite with clay. More clay makes a hard pencil with a light line. Less clay makes a soft pencil with a dark line. Look for a letter on your pencil. H means hard, and B means black. HB is in the middle.

A pencil also writes in very cold places, and it writes upside down. A normal pen often does not.

And when you make a mistake, you do not need a new page. You only need a small piece of rubber.`],
  [15, 'Easy bread for lazy people', `
This bread needs four things: flour, water, salt and a little yeast. It also needs time, but it does not need work.

Start at night. Put three cups of flour in a big bowl. Add salt and a very small spoon of yeast. Pour in a cup and a half of warm water. Mix everything with a spoon. Do not worry. It looks ugly now.

Cover the bowl and go to bed.

In the morning, the dough is big and full of bubbles. Put it on a table with some flour and make a ball. Wait one hour. Turn on the oven and heat an iron pot inside it. Be careful, because the pot gets very hot.

Put the ball in the pot, close it and wait forty minutes. Take it out. Now comes the difficult part: do not cut it for twenty minutes. Nobody follows this step. I do not follow it, either.`],
  [16, 'My grandfather and the sea', `
My grandfather worked on a fishing boat for thirty years. He started when he was fifteen. He never learned to swim.

“Why not?” I asked him.

“I worked on the water, not in it,” he said.

One night in July, a big wave turned the boat over. My grandfather held a piece of wood and waited. It was dark and very cold. He talked to the stars, and he talked to my grandmother. She was at home, asleep. In the morning, a small ship passed and stopped for him.

He walked into the kitchen that afternoon in somebody else's clothes. My grandmother looked at him. “You are late for lunch,” she said. Then she cried for an hour.

The next week, he returned to the sea. But first, he visited the public pool. He was sixty when he told me this story. He still hated the pool.`],
  [17, 'A letter in the wall', `
Last year, my parents bought an old house. The kitchen was dark, so they decided to open a wall. Behind it, the builder found a small metal box.

There was a letter in the box. A woman wrote it in 1952. Her name was Celina. She wrote about the house, the garden and the price of coffee. At the end, she said, “If you are reading this, please plant something yellow near the gate. I never had time.”

My mother read the letter three times. Then she went to the store and bought a small tree with yellow flowers.

My father wrote a new letter. He told Celina about the tree, the internet and the price of coffee. He put both letters in the box, and the builder closed the wall again.

I asked him what he said at the end.

“That's between me and the next kitchen,” he answered.`],
  [18, 'The day without internet', `
On Tuesday morning, the internet stopped in our whole town. Nobody knew why. My first thought was, “What do I do now?”

I didn't check the news. I didn't answer any emails. My boss didn't send me any messages. At ten o'clock, the office was so quiet that I heard the rain.

My coworker Ivo didn't know how to get to a meeting without his map. He asked a man in the street, and the man walked with him. They talked about football all the way.

At lunch, nobody took a picture of the food. We didn't look at our phones, so we looked at each other. I learned that Ivo has twins. I sit next to him every day, and I didn't know that.

The internet came back at five. We had three hundred new messages. Most of them weren't important.

On Wednesday, Ivo and I left our phones in a drawer at lunch. It only lasted one day, but it was a good day.`],
  [19, 'The most expensive sandwich', `
A chef named Remo wanted to be famous. He made a sandwich with gold on it, real gold, and he sold it for two hundred dollars.

On the first day, a rich man bought one. He took fourteen pictures. He ate half of it and left. On the second day, a TV reporter came. She asked, “How does it taste?” Remo thought about it. He didn't know. He never tried it.

So he sat down and ate one. It tasted like a cheese sandwich, because gold doesn't taste like anything.

That night, he took the sandwich off the menu. He put his mother's bean soup in its place, for six dollars. The reporter came back a month later. There was a long line outside.

“Is it the gold?” she asked a woman in the line.

“What gold?” said the woman.`],
  [20, 'Did you hear that?', `
My sister and I stayed at an old hotel in the mountains. We got there at night. The man at the front desk was very polite and very pale.

At two in the morning, I woke up. Tap, tap, tap.

“Did you hear that?” I asked.

“Hear what?” said my sister. She didn't open her eyes.

Tap, tap, tap. It came from the closet. I took my shoe in one hand and my phone in the other. Was I brave? No. Did I open the door? Yes.

There was nothing inside, only my coat. Then I heard it again, behind me. Tap, tap, tap. It was at the window. I pulled the curtain, and there he was: a small, wet and very angry bird. He saw himself in the glass, and he wanted to fight.

In the morning, I told the man at the desk. He smiled for the first time.

“That's Romeo,” he said. “Did he win?”`],
  [21, 'How I lost and found my bike', `
First, I bought a red bike. It was old, but it was fast. I went everywhere on it.

Then, one Monday, I left it outside the bakery for two minutes. When I came out with my bread, it wasn't there. I was so angry that I ate all the bread on the way home.

After that, I put up a sign on every corner: “Red bike. Old. Please call.” Three people called. One wanted to sell me a blue bike. One wanted to talk. The third said, “I think I have it.”

I went to his house. It was a boy of about twelve. He was very red in the face. “I took the wrong bike,” he said. “Mine is red, too. I only saw it at home.”

Finally, we went back to the bakery together. His bike was still there. Nobody wanted it, because it had a flat tire.

We fixed it that afternoon. Now he comes to my house on Mondays, and we ride together. I bought a green light for my bike, just to be safe.`],
  [22, 'Why the sky is blue', `
Light from the sun looks white, but it is really many colors together. You can see them in a rainbow.

When this light comes into the air around the Earth, it hits very, very small pieces of gas. Red light passes almost in a straight line. Blue light doesn't. It bounces in every direction, like a ball in a room full of chairs. So when you look up, blue light comes to your eyes from every part of the sky.

And why is the sky red in the evening? At that time, the sun is low, and its light travels a longer way through the air. Most of the blue goes off to the sides before it gets to you. The red stays.

For a long time, people had other ideas. Some thought that the sky was blue because of the sea. It was a pretty idea, but it was wrong. In fact, part of the sea's color comes from the sky.

The next time a child asks you this question, you can answer. The next question will be “Why?” again. Good luck.`],
  [23, 'We are going to do nothing', `
Every summer, my family makes a plan. Last year, we visited six cities in nine days. We saw eleven churches. My son slept in all of them. When we got home, we needed a vacation from our vacation.

This year, it's going to be different. We're going to rent a small house near a lake. There isn't a museum there. There isn't even a supermarket. We're going to take books, cards and a lot of coffee.

My husband is going to fish. He never catches anything, and he doesn't care. My daughter is going to learn to swim without holding my hand. My son is going to sleep, but this time nobody is going to wake him up.

And me? I'm not going to make a list. I'm not going to look for “ten things to do near the lake.” I'm going to sit in a chair and watch the water change color.

My mother called yesterday. “What are you going to do there all day?” she asked.

“Nothing,” I said.

There was a long silence. “Is there space for one more?”`],
  [24, 'A promise to a tree', `
When Otto was seven, his school gave a small tree to every child. “Take care of it,” said the teacher, “and it will take care of you.”

Otto planted his tree behind the house. He gave it water every day. “I'll be back tomorrow,” he always told it.

Then he grew up. He moved to another city, got a job and forgot about the tree. His parents sold the house.

Last month, Otto turned fifty. He went back to his old town for the first time in twenty years. He found the street, and he found the house. A young woman opened the door. She listened to his story and took him to the back.

The tree was enormous. There was a table under it, and three children were doing their homework in its shade.

“We have lunch here every Sunday,” said the woman. “The house gets hot, but it's always cool under the tree.”

Otto put his hand on it. He was a little embarrassed.

“I'm late,” he said quietly.

“Will you stay for coffee?” asked the woman.

“I will,” he said.`],
  [25, 'Can a phone help you sleep?', `
Many people take their phones to bed. They read one more message, watch one more video, and then it's one in the morning. The phone is the problem. Can it also be the answer?

There are hundreds of apps that promise a good night. Some play the sound of rain. Others tell you a slow and boring story. I tried one for a week. A man with a deep voice talked about trains for forty minutes. I slept on the first night. On the second night, I wanted to know more about trains.

A doctor gave me better advice, and it was free. “Could you leave your phone in the kitchen?” she asked. “Then can you do the same thing every night, at the same time? Read a paper book. Turn off the big light. Your body likes habits.”

“But my phone is my alarm,” I said.

“You can buy an alarm clock for ten dollars.”

I bought one. It's ugly, and it makes a terrible noise. But at night, my phone sleeps in the kitchen and I sleep in my bed.

In the morning, there are always messages waiting. Not one of them was ever urgent.`],
  [26, 'Because of a sandwich', `
I met my wife because of a sandwich.

I was at the airport in Belém. My flight was four hours late because there was a storm. I was hungry, so I bought the last cheese sandwich in the café. Behind me, a woman said a very bad word.

I turned around. She was small, and she had a big backpack and an angry face. “I wanted that one,” she said, “because I don't eat meat.”

I didn't want to share. I was tired, and it was a good sandwich. But I cut it in half because my grandmother taught me to do that.

We sat on the floor because there were no chairs. She was a biologist. She studied frogs. She talked about frogs for three hours, and I wasn't bored, because she did all the sounds.

When they called my flight, I wrote my number on the sandwich paper. She called me a week later.

“How did you know that I was a good person?” I asked her last night.

“I didn't,” she said. “I was just hungry.”

We always order two sandwiches now, because marriage is one thing and lunch is another.`],
  [27, 'The town that turned off its lights', `
In a small town in the hills, there were too many street lights. They were on all night, so it was never really dark. People slept badly, and the bill was high.

One winter, the town had no money, so the mayor made a decision. After eleven, the lights would go off. Some people were angry. They were afraid of accidents, so the town put small, soft lights near the roads.

On the first dark night, something happened. A girl went out to look for her dog. She looked up, and she forgot about the dog. There were thousands of stars, and a long white cloud across the sky. She ran back home and woke everybody up.

It wasn't a cloud. It was our own galaxy, and nobody under twenty knew that you could see it from there.

The next month, the school bought a telescope. Then visitors started to come, so an old lady opened a small hotel. She turns off her sign at eleven, too.

The town has money again now. Last year, the mayor asked the people a question: “Do you want the lights back?”

So far, nobody has said yes.`],
  [28, 'A room of my own at last', `
I shared a bedroom with my two brothers until I was twenty-six. Last month, I got my first apartment. It's so small that I can touch both walls of the kitchen at the same time. I love it.

There's one window, and it looks at another window. My neighbor over there has a yellow lamp and a gray cat. We don't know each other's names, but we wave.

I don't have much furniture yet. There's a mattress on the floor, a table that my aunt gave me and one good chair. When friends come, we sit on boxes. Nobody complains, because I make good pasta.

The first night was strange. At home, there was always a noise. My brothers talked, the TV was on and my father walked around in his old shoes. In the new place, I could hear my own breathing. I called my mother at midnight and said that everything was fine. She said that my bed was still there.

Now I'm getting used to it. I buy flowers on Saturdays. I leave my book on the table, and it's still there when I get back. Nobody eats my yogurt.

On Sunday, my brothers are coming to visit. I'm going to hide the yogurt.`],
  [29, 'Coffee: a short history', `
People tell a nice story about the discovery of coffee. A boy in Ethiopia took care of goats. One day, his goats ate some small red fruit and started to dance. The boy tried the fruit, and he couldn't sleep that night. It's probably not true, but the coffee plant really does come from that part of Africa.

From there, coffee traveled to Yemen, across the sea. People there grew it and drank it to stay awake at night. Soon there were coffee houses in many cities. Men went there to play games, listen to music and talk about politics. Some rulers didn't like that, and they tried to close them. It didn't work.

Later, coffee arrived in Europe. In London, you could sit in a coffee house for a penny and hear all the news of the day. In the 1700s, the plant came to Brazil, and today no country grows more of it.

There's one more thing. A coffee bean isn't really a bean. It's the seed of a fruit, and the fruit is a little sweet.

So tomorrow morning, when you hold your cup, remember the goats. They probably didn't dance. But you might.`],
  [30, 'The piano at the station', `
There is a piano at the central station. The city put it there three years ago, with a small sign: “Play me.”

At first, nobody touched it. People were in a hurry, and they were shy. Then a cleaner named Osvaldo sat down after work and played an old song, slowly, with two fingers. A few people stopped. One of them cried a little.

Now there's always somebody at the piano. In the morning, it's a girl who practices for her exams. She plays the same difficult part again and again, and the coffee seller knows it by heart. At noon, a man in a suit plays jazz for ten minutes and goes back to the bank. On Fridays, students sing, and they're terrible, and everybody claps.

Osvaldo still plays every evening. He uses all his fingers now. A music teacher who takes the 6:15 train saw him and offered to help. She teaches him one new thing each day, and it takes exactly five minutes, because she can't miss her train.

Next month, the city is going to repair the station. The piano will move to a school for six months. Osvaldo isn't worried. He'll take the bus to the school.

“And after that?” I asked him.

“After that, it will come home,” he said, “and so will I.”`],
  [31, 'Two hours in the dark', `
The lights went out at seven in the evening. I was making dinner, and my son was playing on the computer. Suddenly, the whole building was black. You could hear people laughing and complaining on every floor.

I was looking for candles when somebody knocked on the door. It was the teenager from upstairs, with a flashlight. He was checking on all the neighbors, one by one. “My grandmother told me to do it,” he said. “She's checking the fifth floor.”

A few minutes later, we were all sitting on the stairs. Somebody brought a guitar. Somebody else brought ice cream, because it was melting. A man I only knew as “the one with the loud car” told us about his first job, as a clown. He was wonderful. My son was laughing so hard that he couldn't breathe.

We were singing an old song, quite badly, when the lights came back. Everybody stopped. For a moment, nobody moved.

“Well,” said the grandmother, “my show starts at nine.”

People stood up, said good night and closed their doors. In two minutes, the stairs were empty.

But something was different after that. The man with the loud car now says good morning to me, and I know that his name is Milton. And last Friday, at seven, somebody turned off the lights on the stairs. On purpose.`],
  [33, 'Rules of the silent library', `
The oldest library in our city has a room where you can't speak at all. You can't whisper. You can't use a computer, because the keys make noise. You have to take off your shoes at the door and wear soft slippers. They only have two sizes, and both are wrong.

I went there because I needed to finish a report. I had to write it by hand. In the first ten minutes, I wanted to leave. I could hear my own stomach. I could hear a woman turning a page on the other side of the room.

Then something changed. I stopped looking for my phone. I wrote one page, and then another. When I looked up, it was dark outside.

You don't have to be a student to go there. You don't have to pay. The only person who can talk is the librarian, and in six visits I never heard her voice. She communicates with cards. “You have to close it now” means “Close the book.” “Water?” means that you can have some, but in the garden. There's one that says “Bless you.” She uses it a lot in the spring.

On my last visit, I wrote her a card: “Thank you. I finished my report.”

She looked in her box for a long time. She didn't have a card for that. So she took a pen and wrote a new one.

It said, “You have to come back anyway.”`],
  [34, 'What pilots eat', `
Here is a rule that surprises many people. On a lot of long flights, the two pilots must not eat the same meal. If the captain has the chicken, the other pilot has the pasta. Why? Food can make you sick, and if both of them got sick at the same time, there would be a real problem. It usually isn't a law, but many airlines follow it.

There are other small rules on a plane that have good reasons. You have to open your window shade when the plane lands. In an emergency, the crew needs to see what's happening outside. You have to put your seat up. It isn't for your back. It's for the person behind you, who may need to get out fast.

They turn the lights down before a night landing, too. Your eyes need some minutes to get used to the dark. If something goes wrong, you mustn't waste those minutes.

You don't have to be afraid, though. These rules exist because people studied old accidents very carefully and asked, “What can we do better?” Each one is the answer to a question that somebody asked on a bad day.

And you don't have to eat what you don't like. On my last flight, there was no chicken left, only pasta. I asked the flight attendant who got the last chicken.

She smiled and pointed at the front of the plane.`],
  [35, 'Should you make your bed?', `
Some people say that you should make your bed every morning. It takes two minutes, and you begin the day with one small victory. I have a friend who believes in this so much that he makes the beds in hotels.

I don't agree with him, and I have science on my side, at least a little. When you sleep, your body gives off heat and water. If you cover the bed right away, that water stays inside. So you should leave the bed open for an hour and let the air in. You can make it later. Or you can do what I do and forget.

My friend says that I should be more disciplined. I think he should relax. We had this conversation about twenty times until his wife got tired of it.

“You two should trade houses for a weekend,” she said.

So we did. On the first morning at his place, I left the bed open. By ten o'clock, I couldn't stand it. Everything else in that house was in perfect order, and the bed looked like a mistake. I made it.

On Sunday night, I went home and found him on my sofa, with his feet on the table and a book on his chest. There were three cups on the floor.

“How was it?” I asked.

“You shouldn't have such a comfortable house,” he said. “Can I stay until Tuesday?”`],
  [36, 'If you get lost in the forest', `
Most people who get lost in a forest make the same mistake. They keep walking. If you walk without knowing where you are, you'll probably go in circles. That isn't just something from the movies. When people can't see the sun or the moon, they really do turn, little by little, and they don't notice it.

So what should you do? Rangers teach children four easy steps. First, stop. If you sit down for five minutes, your heart will slow down, and you'll think better. Next, look around. Is there a path, a river or a sound that you know? After that, make yourself easy to find. If you have something with a bright color, hang it on a branch. Finally, stay near one place. If people know where you started, they'll begin looking there.

A whistle is better than your voice. If you shout for an hour, you won't have a voice anymore. You can blow a whistle all day. Three short sounds mean “help” in many parts of the world.

And tell somebody about your plans before you go. If you don't come back by dinner, that person will call for help. It's the most boring advice on the list, and it saves the most lives.

My nephew learned all this at school. Last week, he got lost at the supermarket. He stopped. He looked around. He sat down next to the bananas in his orange coat and waited. We found him in four minutes.

“If you had a whistle,” I told him, “it would take two.”

“I have one,” he said. “But people were shopping.”`],
  [37, 'When the robots serve dinner', `
A new restaurant opened near my office. When you sit down, a small robot brings you water. When you finish, it takes the dishes away. It has two blue eyes on a screen, and when a child stands in its way, the eyes turn into hearts.

I had lunch there on Monday. Before the food arrived, I watched people. Everybody was taking pictures of the robot. Nobody was looking at the waiters, and there were still two of them.

I asked one of them, Karina, if she was afraid of losing her job. She laughed. “After the robot came, I stopped carrying forty kilos of dishes a day,” she said. “My back doesn't hurt when I get home.” She also told me that the robot had problems. When the floor is wet, it stops and asks for help. Before Christmas, it got stuck behind a tree for an hour, wishing people a good meal.

Her coworker Beto was less happy. Before the robot, there were three waiters, not two. “It never gets tired, and it never asks for a day off,” he said. “But when an old man eats alone every Thursday, it doesn't sit down with him for a minute. I do.”

When I asked for the bill, Beto brought it himself. The robot was at the next table, showing its hearts to a baby. The baby wasn't looking at it. She was looking at Karina, who was making a funny face.

I left a good tip. After I put it on the table, I thought about something. The robot will never know the difference, but they will.`],
  [38, 'Unless it rains', `
Every year, on the first Sunday of May, our street has a party, unless it rains. My uncle Célio is in charge of the weather. That's what he says.

He looks at the sky all week. He calls a friend who lives in the hills. He watches the ants. On Saturday night, he makes his announcement. “We'll do it, unless something changes.” Something always changes.

One year, it was sunny until noon. We carried out forty chairs, two long tables and a cake the size of a door. At twelve fifteen, the rain came down like a waterfall. We couldn't save the cake unless somebody covered it, so my aunt opened her wedding umbrella and stood there for half an hour, getting wet. The cake was fine. She was in bed for a week.

Last year, we made a new rule. We'll have the party even if it rains. If the weather is good, we'll use the street. If it isn't, we'll go to the church garage. Nobody has to look at ants.

My uncle was sad. He didn't say much at dinner. So we gave him a new job. He's in charge of the music, unless he plays the same three songs all afternoon.

This year, the sun was out all day. We danced in the street until midnight. He played the same three songs, and nobody complained, because after the second hour we all knew the words.

“You see?” he said, looking up at the clear sky. “I told you.”`],
  [39, 'Slower is sometimes faster', `
Last summer, two friends and I had a small competition. We were in the same office, and we wanted to get to the same beach, 90 kilometers away. Raul went by car. Ingrid took the train. I took the bus, because it was cheaper than the other two.

Raul was the most confident. His car is newer and faster than any bus. He left at five on Friday afternoon, and so did half of the city. Two hours later, he was still looking at the same bridge.

Ingrid's train was more comfortable than my bus, and it was on time. But the station is farther from the beach than it looks on the map. She walked for forty minutes with a suitcase that had only one good wheel.

My bus was slower than the train, and it was older than me. It stopped in every little town. A man got on with a box of chickens. But there was a special lane for buses, and it stopped right in front of the sea.

I was in the water when Ingrid arrived. We were eating fried fish when Raul called. “The trip is shorter if you go through the hills,” he said. “I'm in the hills. I think I'm lost.”

He got there at ten. He was hungrier and angrier than I've ever seen him.

On Sunday, we all went home by bus. Raul left the car with his cousin, who lives there. The man with the chickens was on board again, but without the chickens. He looked happier, too.

“Good business?” I asked.

“Better than last week,” he said.`],
  [40, 'The best worst film ever', `
My friends and I have a tradition. On the last Friday of the month, we watch the worst film that we can find. It has to be really bad. A film that is only a little boring is no fun.

The most famous one on our list is about a giant tomato. The cheapest one is about a haunted lamp, and I think they made it in one afternoon, in the director's living room. You can see his mother in two scenes. She's the best actor in it.

The strangest thing is that I remember these films better than the good ones. I've seen many serious movies, with prizes and beautiful photography, and I can't tell you how they end. But I'll never forget the monster with a zipper on its back.

Why do we enjoy this so much? I have a theory. In a perfect film, you don't see the work. In a terrible one, you see everything: the paper mountains, the nervous actors, the friend who is holding the light. You see people who wanted to tell a story, didn't have enough money and did it anyway. It's the most human kind of cinema.

Last month, the oldest person in our group, Mr. Vasco, brought a film that none of us knew. It was awful. The hero forgot his lines twice. The horse was clearly two people.

At the end, we were crying with laughter. Then the names came up on the screen, and one of them was “Horse, back: Vasco Pinto.”

He stood up and bowed. It was the longest applause in the history of our Fridays.`],
  [41, 'Have you ever eaten an insect?', `
Have you ever eaten an insect? You probably have, even if you don't know it. Small pieces of insects get into flour, chocolate and coffee, and it's almost impossible to take them all out. They don't hurt you.

In many parts of the world, though, people eat insects because they like them. In Mexico, you can buy grasshoppers with salt and lime. In Thailand, markets sell bags of fried crickets, like popcorn. In some parts of Brazil, people have eaten a certain kind of large ant for hundreds of years. My grandfather grew up with that. He says that it tastes like peanuts and childhood.

I've never been brave with food. I've traveled a lot, but I've always looked for the restaurant with pictures on the menu. Last year, a friend served me a bowl of something brown and crunchy. “Have you tried these?” she asked. I ate one, then four, then half the bowl. She waited until I finished before she told me.

Was I angry? For about a minute. Then I had some more.

Insects need much less water and space than cows, so some scientists have studied them as food for the future. A few companies have started to sell cookies made with cricket flour. Not everybody has accepted the idea. My sister has already told me that she'll never visit me again if I put a cricket on the table.

But people have changed their minds about food before. Two hundred years ago, lobster was food for the poor in some places. Now it's the most expensive thing on the menu.

Maybe my grandfather was never behind the times. Maybe he was early.`],
  [42, 'I have already said goodbye twice', `
My grandmother is ninety-one, and she has already said goodbye to us twice.

The first time, she called the whole family to her house. We came from four cities. She was in bed, in her best nightdress, and she gave each of us an object. I got a blue teapot. Everybody cried. The next morning, she got up, made pancakes and asked for the teapot back, because she needed it.

The second time was two years later. We had just arrived when she sat up and said, “I haven't finished my book yet.” It had eight hundred pages.

She has finished it since then. She has also learned to use a phone, joined a choir and gone to the beach with three friends whose ages add up to 260. She hasn't stopped working in her garden, either, although the doctor has told her to. “I've already buried that doctor's father,” she says. “He gave good advice, too.”

I've asked her what her secret is. She has given me a different answer each time. Olive oil. Anger. Never sitting with your back to a door. Last week, she said something else. “I've always had something in the oven,” she told me. I thought that she meant bread. Then I realized that she might mean everything.

She hasn't called the family together this year. I've already bought my ticket anyway. We've decided to go without being invited, all of us, on the same day.

My cousin has asked her for the teapot. He says that it was promised to him.

“Not yet,” she said.`],
  [43, 'A city under the city', `
Although millions of people walk over it every day, few of them know what is under a big city. If you could cut the street open like a cake, you'd see many layers.

First come the cables, which carry light and the internet. Below them are the pipes for water and gas. Although they're close to each other, different companies take care of them, and they don't always talk. That's why somebody opens your street in March, closes it in April and opens it again in May.

Lower down, there are the big tunnels for rain. In old cities, some of them are more than a hundred years old and high enough to walk in. Although it isn't a pleasant place, people have worked there all their lives and even love it. An old worker once told me that he could name the street above him just by the sound of the traffic.

Then you come to the subway. In some cities, there are stations that nobody uses anymore. The trains pass them in the dark without stopping, and if you look carefully through the window, you can see an old clock or a poster for a film from long ago.

Workers who dig new tunnels often find surprises. They have found bones, boats, coins and entire Roman walls. Although this is wonderful for historians, it's terrible for the calendar. In Rome, it has taken decades to build a single subway line, because every few meters there's something that can't be destroyed.

So be patient the next time there's a hole in your street. Although it looks like a mess, somebody down there is moving the city one centimeter at a time. And maybe, for a moment, that person is holding a cup that no one has touched in two thousand years.`],
  [44, 'The runner who came last', `
The race was forty-two kilometers long, and Lúcio finished in seven hours and nine minutes. The winner took a little more than two. When Lúcio crossed the line, the winner had already gone home, had a shower and probably had a nap. The workers were taking down the signs.

However, there were almost two hundred people waiting for him.

Lúcio is fifty-eight. Three years ago, he couldn't climb the stairs to his own apartment. His doctor was very clear with him. He began by walking around the block. The first time, he sat down twice. A month later, he sat down once. However, he never told anyone that he wanted to run a marathon, because he thought that people would laugh.

On the day of the race, everything went well until kilometer thirty. Then his left leg stopped listening to him. An ambulance drove next to him, slowly, and a nurse asked if he wanted to get in. He said no. She asked again at thirty-three, and at thirty-five. At thirty-eight, she got out and walked beside him.

Somebody put a video on the internet. People who lived near the finish line saw it and came down to the street, some of them in slippers. A bakery stayed open. A school band that was on its way home got off its bus and started to play.

“I wasn't brave,” he told me later. “I was too tired to be brave. I was only thinking about the next tree.”

The city gave him a medal. However, that isn't the thing he keeps on his wall. It's a photo of a nurse and a tired man, seen from behind, walking down an empty avenue.

He's training again. This year, he wants to do it in six hours.

“And if you can't?” I asked.

“Then the bakery will sell more bread,” he said.`],
  [45, 'Choosing a language to learn', `
There are about seven thousand languages in the world. If you only have time to learn one more, which should you choose?

If you want a language that takes you to many countries, look at Spanish, French or Arabic. If you already speak Portuguese, Spanish will be quick, although it hides many traps. The word “exquisito” is a compliment there. If a Spanish cook hears that the soup is “exquisita,” she'll thank you.

If you love a challenge, you could try Hungarian, which has a long list of endings for its nouns, or Mandarin, in which the music of the voice changes the meaning of a word. If you prefer to use your hands, learn the sign language of your country. It isn't a copy of the spoken one. It has its own grammar, its own jokes and its own poetry.

If money is your reason, ask yourself who you want to work with, not which language is “the most important.” A nurse in a border town may need something very different from a programmer.

I asked a teacher who speaks nine languages for her advice. I expected a list. Instead, she asked me a question. “Who do you want to talk to?”

I said that my wife's grandmother spoke only Ukrainian, and that we had smiled at each other for eleven years.

“Then you've already chosen,” she said.

It's been a year now. My grammar is terrible. But last Sunday, the old lady told me a story about a stolen goose, and I understood almost all of it. When I laughed in the right place, she stopped. She put down her cup and looked at me as if I had just walked into the room.`],
  [46, 'Notes from a beekeeper', `
People ask me the same questions about bees, so I've written down the answers.

Do they sting? Yes, but most of them don't want to. A honeybee usually dies after it stings a person, so it's a very expensive decision. If you move slowly and don't stand in front of the door of their house, they'll ignore you.

Who is the boss? People say “the queen,” but she doesn't give orders. She lays eggs, sometimes more than a thousand in one day. The big decisions are made by the group. When the family gets too large, half of the bees leave with the old queen and hang from a tree like a brown bag. A few hundred of them go out and look for a new home. Each one comes back and dances to show where the place is. The better the place, the longer she dances. In the end, most of them are doing the same dance, and they all go.

How much honey does one bee make? In her whole life, less than a small spoon. Think about that when you leave some in the jar.

What do I do in the winter? I leave them alone. That was the hardest thing to learn. When I started, I opened the boxes every week because I was worried. An older beekeeper asked me to stop. “They've been doing this for millions of years,” he said. “You've been doing it since March.”

Why do I do it? It isn't for the money. When I open a box, I have to breathe slowly, or they get nervous. For one hour a day, I can't be angry, and I can't be in a hurry. My wife says that I should thank them for that. She says that she already has.`],
  [47, 'A message in seven words', `
Before phones were common, people sent telegrams. You paid for each word, so everyone learned to write very little. “Arriving Tuesday. Baby fine. Bring warm clothes.” Nobody wrote “I hope this message finds you well.” It was too expensive.

There's a famous story about a writer who wanted to know how his new book was selling. He sent his publisher a telegram with only one character: “?” The answer that came back was “!” Nobody is sure that it really happened, but everybody who writes for a living likes to believe it.

My great-aunt Odete worked in a telegraph office for thirty years. She read thousands of private messages, and she never repeated one of them, not even at the end of her life. But she did tell me how they made her feel. “Long messages were usually about money,” she said. “The short ones were about love or death.”

Sometimes people came in with a long text and not enough coins. She helped them cut it. “You don't need ‘very,’” she'd say. “You don't need ‘I think.’ And you don't need to say that you're sorry twice.” A young man once arrived with two full pages for his girlfriend. They worked on it together for an hour. In the end, he sent two words: “Come home.”

“Did she?” I asked.

“I'm not allowed to tell you,” said my great-aunt. But she was smiling.

I think of her when I write to people at work. Last week, I had to explain a problem to my team. I wrote eleven lines. Then I imagined that I was paying for each word, and I cut nine of them.

Everybody answered within an hour. That had never happened before.`],
  [48, 'The night shift at the bakery', `
While you're sleeping, somebody is making your breakfast. At our bakery, work starts at one in the morning. By five, there are eight hundred rolls on the shelves, and I'm eating one of them, too hot, standing up.

There are three of us. Seu Nestor is in charge of the ovens. He has been doing this for forty years, and he doesn't use a clock. He opens the door, listens and says “now.” He says that bread sings when it's ready. I thought it was a joke, but if you put your ear near a fresh loaf, you can hear the crust making tiny cracking sounds as it cools.

Yasmin makes the sweet things. She used to be a lawyer. When people ask her why she left, she shows them her hands, white with flour, and says, “Nobody has ever shouted at me about a cream bun.” Well, one person did. But he came back the next day and apologized.

I'm the newest, so I do everything else. I carry, I clean and I count.

It's a strange life. I have lunch when others have dinner. I've missed a lot of parties. My friends have stopped asking. On the other hand, I've seen more sunrises than any of them, and I know a city that they don't: the taxi drivers, the nurses, the man who feeds the cats behind the theater. They all come to our back door at four, when we're not open yet. Seu Nestor gives them the rolls that came out crooked.

“They taste the same,” he says.

Last week, a young couple in party clothes knocked on that door, holding their shoes in their hands. They had just got engaged. They bought nothing, because we weren't selling yet. We gave them the first tray.

I was exhausted. I wouldn't trade it for an office.`],
  [49, 'What maps don’t show', `
Every flat map of the world is wrong. It isn't the fault of the people who draw them. The Earth is round, and you can't put a round thing on a flat page without stretching it. Try it with the skin of an orange.

The map that most of us saw at school was designed for sailors, in the sixteenth century. It keeps directions right, and that was exactly what a ship needed. However, it makes places near the poles look much bigger than they are. Greenland seems as large as Africa on that map. In fact, Africa is about fourteen times larger.

Mapmakers have to choose. They can keep the shapes, or the sizes, or the distances, but never all of them at once. So a map isn't only a picture of a place. It's also a decision about what matters.

There are other kinds of silence on a map. For centuries, when Europeans didn't know what was in a region, they drew animals and mountains to fill the space. Meanwhile, the people who lived there knew every river by name. Nobody had asked them.

Some map companies have even added small towns that didn't exist, as a trap. If the same false town appeared on another company's map, they knew that it had been copied.

I grew up in a neighborhood that wasn't on any map. The streets had no official names, so we used our own: Water Street, Dead Dog Corner, the Stairs of the Two Sisters. When the city finally came to measure everything, they gave the streets numbers.

My mother still tells the taxi driver to turn left at Dead Dog Corner. If he's young, he looks at his phone and shakes his head. If he's old, he just turns left.`],
  [50, 'The secret life of elevators', `
In the first tall buildings, the best rooms were on the lower floors. Nobody rich wanted to climb six flights of stairs, so servants and poor artists lived at the top. Then came the safe elevator, and everything turned upside down. The top floor became the most expensive one in the building. A machine had changed what “high” meant.

Early passengers were afraid, and they had good reason to be. Cables broke. In the 1850s, an inventor named Elisha Otis found a way to stop the car when that happened. To show that it worked, he stood on a platform high above a crowd in New York and had the rope cut. The platform dropped a few centimeters and stopped. He took off his hat.

For a long time, elevators had operators, who opened the doors, announced the floors and knew everybody's business. When buttons came, people didn't trust them. They got in, looked around for the operator and got out again.

There's also a famous story about complaints. In one office building, workers said that the elevators were too slow. A new system would cost a fortune. Then somebody had a cheaper idea and put mirrors next to the doors. The elevators didn't get any faster, but the complaints stopped. People had something to look at while they waited: themselves.

And the “close door” button? In many buildings, it only works for firefighters. You can press it as much as you like.

I think about this every morning, on my way to the ninth floor. Eight strangers stand in a small box, all looking at the numbers. We never speak. But once, it stopped between two floors for twenty minutes. By the end, we'd shared a sandwich, and somebody was showing us pictures of her horse.

The next day, we got in, looked up at the numbers and said nothing. But everyone was smiling a little.`],
  [51, 'I expected a hero', `
When I was nineteen, I got a job as a driver for a famous writer. I'd read all her books. In them, brave women crossed deserts and spoke to kings. I expected somebody tall. Instead, a tiny lady in a green raincoat got into the car, put on her seat belt and said, “Please don't go over sixty. I get sick.”

I expected deep conversations. Instead, she asked me about traffic lights. How long did a yellow one last? Did all drivers count the seconds, or only me? She wrote down my answers in a small notebook, and I felt stupid, because I'd prepared some very intelligent questions about death.

She was afraid of dogs, bridges and the telephone. She never crossed a desert in her life. She told me that she'd once seen one from a train and closed the curtain, because it was “too much.”

One evening, there was an accident on the road. A truck had turned over, and a man was sitting on the ground, shaking. There were ten people around him, and none of us knew what to do. I expected her to stay in the car. Instead, she walked through the rain, took off that green raincoat and put it around him. She sat down next to him in the mud. She didn't say anything wise. She asked him what he had been carrying in the truck.

“Onions,” he said.

“How many?” she asked. And he started to tell her.

She caught a terrible cold and missed two important events. In her next book, there was a woman who crosses a battlefield to ask a soldier about his garden. The critics said that it was the most heroic scene she'd ever written.

I know where it came from. In the book, there are no onions. I once asked her why.

“Nobody would believe them,” she said.`],
  [52, 'How a song is made', `
You hear a song for three minutes on your way to work. You like it, or you don't. But a lot of people were in the room before you.

The first idea is often very small. The melody of one of the most recorded songs in history came to its author in a dream. He was so sure that he had heard it somewhere that he spent weeks asking people whose it was. While he waited for the words, he sang about scrambled eggs.

After the idea comes the work. A simple version, called a demo, is recorded, usually at home. Then the key is changed, because the singer can't reach the high note. Half of the second verse is thrown away. The drums are recorded first, and the voice is often recorded last, sometimes twenty times. The best parts of each take are put together, so the performance that makes you cry in the car may never have happened in one piece.

Next, the song is mixed. Someone decides how loud each sound should be. Small things are hidden there on purpose: a breath, a chair, a laugh. They're left in because a perfect recording can feel cold.

Not all songs are built like that. Some are made in one afternoon by a teenager with a laptop. Others are sung by a whole village and were never written by anyone in particular. They're changed a little by each voice that carries them.

My father wasn't a musician, but he sang one song to us every night. I looked for it for years. I asked experts, and I searched every site I could find. It wasn't recorded anywhere. In the end, I understood that he'd made it up.

It was played at my wedding, by a band that had learned it from my phone. My father was asked if he wanted to sing. He shook his head. Then, in the second verse, he forgot that he'd said no.`],
  [53, 'Who is allowed to laugh?', `
There's an old problem with jokes. A joke that makes one table fall off their chairs can make the next table go silent. Who decides what's funny?

Scientists have tried to answer this. Some of them say that we laugh when something breaks a rule but nobody really gets hurt. A man who slips on a banana is funny. A man who slips and doesn't get up isn't. The same thing happens with time. A disaster isn't funny on the day it happens, but thirty years later, only the people who were there are allowed to be angry about the joke, and often they're the ones who tell it best.

Animals seem to do something similar. When young rats are tickled, they make a sound that's too high for our ears, and they come back for more. Chimpanzees breathe in a special way when they play. It appears to mean “this is only a game.” In other words, laughter may have started as a kind of permission.

People laugh much more with others than alone. If you watch a comedy by yourself, you might smile. In a full cinema, the same scene makes you shout. And if you listen carefully to a group of friends, you'll notice that most of the laughter doesn't come after jokes at all. It comes after sentences like “I have to go now” or “Is that your coat?”

At my grandfather's funeral, nobody was supposed to laugh. Then my cousin tried to open the church door, pulled it, pushed it and pulled it again, for almost a minute, while everyone waited behind him with flowers. It was a sliding door. My grandmother made a small noise. We thought she was crying.

She wasn't. Soon, none of us could stop. It was the most disrespectful thing I've ever done, and it was exactly what he would have wanted. He had installed that door.`],
  [54, 'Leave it better', `
There's a small house in the mountains, three hours on foot from the nearest road. Nobody lives there, and it's never locked. Inside, there are six beds, a stove, some wood and a notebook. On the wall, there's a list of rules, written by hand.

“Take what you need. Leave what you don't. Keep the fire small. Close the door well, because of the foxes. Leave the house better than you found it.”

I arrived there one evening in October, wet and tired. Somebody had left dry wood next to the stove, a box of matches and half a bar of chocolate with a note: “For whoever comes next.” I've eaten in good restaurants, but I don't remember any dessert as well as I remember that one.

The notebook goes back eleven years. A couple wrote that they'd fixed the window. A man wrote that he'd come to think about a divorce and had decided to call his wife instead. A child had drawn the foxes. One page only says, “I couldn't sleep, so I washed all the cups.”

Who owns the place? I asked in the village the next day. A shopkeeper told me that it had belonged to a shepherd. He died without children, and people simply kept using it. The town council once wanted to close it, for safety. The following week, the council's president went up to check and got caught in a snowstorm. He stayed there for two nights. After that, he didn't mention safety again.

Before I left, I tried to follow the last rule. The wood was already piled up, the floor was clean, and the window worked. It isn't easy to improve a place that a hundred strangers have already improved. Finally, I noticed that the door made a horrible noise when it opened. I took a little oil from my dinner and put it on the metal.

I wrote it down in the notebook, and then I closed the door well. It didn't make a sound.`],
  [55, 'Waiting for the kettle', `
How much of your life do you spend waiting? For the bus, for the doctor, for a page to load, for somebody to say what they really mean? I've never counted, and I don't think I want to know.

We're worse at it than our grandparents were. They waited weeks for a letter. I've seen a man hit an elevator button nine times in ten seconds. I know, because I was the man.

People who study lines have discovered something interesting. We don't mind the time itself as much as the feeling that nobody has noticed us. If we know how long it will be, we relax. If the other line is moving faster, we suffer. And if there's something to do, the minutes shrink. That's why there are magazines at the dentist's and why airports make you walk so far to get your bags. If you got there at once, you'd have to stand and wait. While you walk, you think that you're getting somewhere.

My neighbor Hiroko has a different answer. She makes tea every afternoon in an old kettle that takes nine minutes to boil. Her son gave her an electric one, which takes two. She thanked him and put it in a cupboard.

“What do you do for nine minutes?” I asked her.

“I wait for the water,” she said, as if I'd asked her what she did with her feet.

I tried it at home. The first minute was easy. By the third, I was looking for my phone. In the fifth, I noticed a crack in the wall that looked like the coast of Chile. By the seventh, I had remembered the name of a girl from my first school, for no reason at all. When the water finally boiled, I was almost sorry.

I still haven't fixed the crack. I'm still using the slow kettle, too. My tea isn't any better than it was. But now, once a day, for nine minutes, I'm not late for anything.`],
  [56, 'Are we alone?', `
There are more than a hundred billion stars in our galaxy, and there may be as many galaxies as that, or more, in the part of the universe that we can see. Many of those stars have planets. Some of the planets might have water. So one evening, over lunch in fact, a physicist named Enrico Fermi is said to have asked a simple question. “Where is everybody?”

There are many possible answers. Life might be extremely rare. It may be common, but only as something small, like the green stuff on a wet wall. Intelligent beings might exist and be too far away. Even light, the fastest thing there is, takes more than four years to get here from the nearest star after the sun. A “hello” and its answer could take longer than a human life.

Or perhaps we're looking in the wrong way. We've been sending radio waves for a little more than a century. If someone out there uses something else, we might be like a person who shouts in the forest while everybody around them is sending text messages.

Some people think that we shouldn't call at all. If a much stronger neighbor hears us, it may not be friendly. Others say that anybody who's able to travel between the stars must have learned to live in peace first. Nobody knows. Both ideas say more about us than about them.

In 1977, two spacecraft left the Earth with a golden record on board. It has greetings in more than fifty languages, the sound of rain, a mother's first words to her child, and music from many countries. They're still flying, farther away than anything else that people have ever made. It'll be tens of thousands of years before either of them comes near another star.

It may never be found. The people who made it knew that. I like to think that they made it anyway for the same reason that my daughter puts letters in bottles. She doesn't really expect an answer. She just can't stand the idea that someone might be out there, waiting, and that nobody has written.`],
  [57, 'What happens when you press Send', `
You write “Good night,” you press Send, and a friend on the other side of the ocean reads it one second later. It feels like magic. What actually happens?

First, your message is cut into small pieces. Each piece gets a label with two addresses: where it comes from and where it's going. If you've ever moved house and written “kitchen, box 3” on the side of a box, you've already understood the idea.

Then the pieces leave your phone as radio waves. They don't travel far that way, usually only to an antenna in your neighborhood. From there, they go by cable. When people talk about “the cloud,” they imagine something up in the sky, but most of the internet is under our feet and under the sea. Hundreds of cables lie on the bottom of the oceans. Many of them are no thicker than a garden hose. Inside, there are glass threads as thin as a hair, and your “Good night” crosses them as flashes of light.

What happens when a cable breaks? It happens more often than you'd think, usually because of a fishing boat or an anchor. The pieces simply take another road. They don't all have to follow the same one, and they don't have to arrive in order. Your friend's phone reads the labels, puts everything together and asks for any piece that's missing. When all of it is there, a small sign appears on your screen.

The whole trip takes less time than it takes you to put the phone down.

What the machines can't do is the last part. Your friend reads the two words. Was there a period at the end? Yesterday, there was a heart. Are you angry? She looks at the screen for a long time. She writes something, deletes it, and writes again.

One second to cross an ocean. Eleven minutes to answer, “Good night :)”`],
  [58, 'The color that did not exist', `
In many ancient texts, the sea isn't blue. The Greek poet Homer calls it “dark as wine.” He describes honey as green and sheep as violet. In the nineteenth century, a British politician who loved Homer counted all the colors in the poems and noticed that blue was almost never mentioned. Was something wrong with the Greeks' eyes?

It wasn't. Their eyes were the same as ours. What was different was the language. Researchers who have compared many languages say that words for colors often appear in a similar order. First come dark and light, then red, then yellow or green. Blue usually arrives late. It might be because so few things in nature are truly blue. There's the sky, of course, but the sky isn't an object that you need to ask somebody to pass you.

This means that a word can teach us to see, or at least to pay attention. Russian has two basic words for blue, one for the light kind and one for the dark. In experiments, Russian speakers were a little faster than English speakers at telling the two apart. The difference was tiny, but it was there.

Blue was also expensive. For centuries, the best blue paint in Europe was made from a stone that came from the mountains of Afghanistan. It cost more than gold, so painters kept it for the clothes of the most important person in the picture. Some painters used cheaper blues, and you can sometimes still tell. With time, a few of those skies have turned gray.

I told all this to my niece, who's four, while she was drawing. She listened politely. Then she picked up a crayon and colored a dog.

“That's a blue dog,” I said.

She looked at me with great patience, the way one looks at an ancient Greek.

“It isn't blue,” she said. “It's Tuesday.”`],
  [59, 'Do not feed the pigeons', `
There's a sign in the main square of my city: “Please do not feed the pigeons.” Under it, every morning at eight, Dona Glória feeds the pigeons.

The city had good reasons for that sign. The birds damage old buildings, and there were too many of them. So one day an inspector came. He was young and very polite. “Madam, you can't do this here,” he said.

“I'm not doing it here,” she answered. “I'm dropping bread. They're the ones who come.”

He gave her a warning. The following week, he gave her a fine. She paid it in coins and fed the pigeons again on the way out of the office. A newspaper wrote about it. Half of the city took her side, and the other half sent photos of their cars.

Then a biologist from the university, Anselmo, asked if he could talk to her. He didn't tell her to stop. He asked her what she'd noticed in twenty years. It turned out that she'd noticed everything. She knew which birds were sick, which ones were couples and when they had their young. She had it all written down, on the backs of calendars.

Together, they made a plan that has worked in other cities, too. They built a small house for the birds on the roof of the old market. She feeds them there now, with proper grain, and not with bread, which is bad for them. The birds lay their eggs inside. Anselmo takes most of the eggs away and puts plastic ones in their place. The pigeons don't seem to notice. After three years, there are half as many in the square, and they look healthier than most of the people.

The sign is still there. Last week, I saw a tourist throwing a piece of his sandwich to the last few birds. An old lady in a city uniform walked up to him.

“Please don't do that,” she said, showing him her badge. “It isn't good for them. If you'd like to help, I open the roof at eight.”`],
  [60, 'The recipe that nobody could copy', `
My aunt Zuleica made a chocolate cake that people crossed the city to eat. When anybody asked for the recipe, she gave it to them, with a smile. The cake never came out the same. “You must have done something wrong,” she'd say.

For years, we suspected that she was hiding something. My mother followed the instructions to the letter. First, mix the butter and the sugar. Then add the eggs, one at a time. If the mixture looks strange, keep going. Finally, bake it for thirty-five minutes. The result was good. It wasn't Zuleica's.

When my aunt got older and moved in with us, I decided to solve the mystery. I stood beside her with a camera and a kitchen scale. I weighed everything before it went into the bowl.

The recipe said two cups of flour. Her “cup” was a cracked blue mug with no handle, and it held almost a third more than a normal one. The recipe said “a spoon of coffee.” It was a serving spoon. It said to bake the cake for thirty-five minutes, but her old oven had never reached the right temperature in its life, so she left it in until she'd finished washing up. If there were many dishes, the cake stayed longer. And before closing the oven, she sprinkled salt on the top without looking.

“You never told us about the salt!” I said.

“What salt?” she asked. She truly didn't know that she did it.

I wrote it all down, with real numbers, and I baked the cake myself. It was perfect. My mother tasted it and had to sit down.

Zuleica ate a whole slice in silence. We waited.

“It's nice,” she said. “It isn't mine, though.”

I was annoyed for a week. Then I understood. She was right. If nobody has to wash the dishes while it's in the oven, and nobody is telling you a story at the same time, it's a different cake.`],
  [61, 'Would you mind if I sat here?', `
The café was full, and there was only one empty chair, at a table by the window. An old man was sitting there with a chessboard.

“Would you mind if I sat here?” I asked.

“Not at all,” he said, “as long as you play black.”

I hadn't played since I was a child, and I told him so. He didn't mind. I lost in eleven moves. He asked me if I'd like to see where I'd gone wrong, and he put every piece back from memory.

I went back on Thursday. This time, I lasted nineteen moves. His name was Efraim, and he had been a train driver. He said that chess and trains had one thing in common: by the time you see the problem, you should have started braking a long time ago.

We never talked much about ourselves. After a few months, I knew how he took his coffee, that he attacked too early when he was in a good mood, and that he protected his queen like a daughter. I didn't know if he had one.

One Thursday, the chair was empty. I waited for an hour. I realized that I didn't have his number, or even his last name. The owner didn't know anything, either. I set up the pieces and moved both colors myself.

Three weeks later, a woman about my age stopped at the table. “Would you mind if I sat here?” she asked. She had his eyes. She told me that her father was in the hospital, that he was getting better and that he was driving the nurses crazy. She handed me a piece of paper. There was one line on it, in very bad handwriting: “Bishop to E5. Your move. Hurry up.”

I looked at the board. It was the game that we'd left unfinished, and I'd forgotten it completely. He hadn't.

It took me two days to answer him. It was a good move, I thought. She carried it to him in her pocket.

His reply came the next morning. I'd lost again. I've never been so happy about it.`],
  [63, 'Why bridges sing', `
On windy nights, the bridge near my house makes a sound. It's low and sad, like somebody blowing across the top of a bottle. New neighbors sometimes call the police about it.

The explanation is almost the same as for the bottle. When wind passes a cable, the air doesn't slide by smoothly. It breaks into little spirals, first on one side and then on the other. If that happens fast enough, you hear a note. Thin cables sing high, and thick ones sing low. People have long known this and have built harps that nobody has to play. They leave them in a window and let the wind choose the music.

Most of the time, it's harmless. Every so often, though, moving air can push a structure in time with its own natural movement, just as you push a child on a swing. In 1940, a new bridge in the state of Washington, in the United States, had already become famous for moving in the wind. People drove across it for fun. One November morning, in a wind that wasn't even very strong, it began to twist. The twisting grew. A few hours later, the middle of the bridge fell into the water. The only victim was a dog that had been left in a car and was too frightened to be rescued.

The film of that morning has been shown to engineering students ever since. It changed the way bridges are designed. Today, models are tested in wind tunnels, the edges are shaped so that the air can pass, and heavy weights are hidden inside some towers to calm them down.

An engineer I know says that a good bridge isn't one that doesn't move. That one would break. A good bridge moves, and it knows when to stop.

Last month, workers came to our bridge and fixed small plastic spirals around the cables. They work well. The singing has stopped.

It's very quiet now. The strange thing is that several people on my street have told me that they can't sleep.`],
  [64, 'The year I read only one book', `
Two years ago, I decided to read fifty books in twelve months. I'd seen a stranger do it on the internet, and she looked happy. I bought a notebook to keep count.

By March, I was exhausted. I chose thin books. I read while I was brushing my teeth. I finished a novel about a war and couldn't remember, a week later, who had won. I wasn't reading anymore. I was counting.

Then I went to stay with my uncle, who lives on a farm and owns, as far as I know, one novel. It's a big one, with a broken back and a coffee ring on page 212. He reads it every winter, and he has done so since 1987.

“Don't you get bored?” I asked him. “You already know what happens.”

“You've been to the beach more than once,” he said.

He told me that the first time he read it, he was in love with the main character. The second time, he thought that she was foolish. When his own daughter turned eighteen, he read the same pages and understood the mother, whom he'd never noticed before. “They keep changing it,” he said, and he wasn't completely joking.

So the next January, I picked a single book and stayed with it for a year. I read it once quickly and once slowly. I read a chapter aloud to a friend who was ill. I left it alone in June, because I was sick of it, and went back in August as if to an old apartment. I found a joke on the first page that nobody can understand until they've reached the last. The writer had left it there for people who came back.

I still read other things, of course. There were newspapers, recipes and a very long email from my landlord. But when people asked me what I was reading, I always gave the same answer, and they always looked a little worried.

This year, I'm not counting anything. I've lent the book to the woman who works at the pharmacy. She says that the main character is wonderful.

I didn't say anything. She's only on her first time.`],
  [65, 'The team that never won', `
In our league, there are twelve teams, and for nine years, Estrela do Morro finished in last place. They were so bad that other teams sent their children to play against them. The goalkeeper was a dentist who was afraid of the ball. The fastest player was fifty-three.

Even so, they had more fans than anyone else.

I couldn't understand it, so I went to see for myself. The field was on top of a hill, and it wasn't flat, so the ball always ran toward the same corner. There was a drum, a smell of grilled corn, and a very old lady who shouted at the referee with extraordinary creativity. Estrela lost six to one. When they scored their goal, the celebration lasted so long that the other team sat down on the grass to wait.

After the game, I spoke with the coach, a woman named Iracema who cuts hair during the week. I asked her why people kept coming. She pointed at a boy who was collecting the shirts. “His father's in prison,” she said. “That one over there doesn't talk, except here. The dentist's wife left him last year. Do you think that they come for the score?”

It sounded lovely, and I wrote it down. Then she added, “But don't put that we don't care about winning. We hate losing. We're just not good at anything else yet.”

Last season, a young man moved to the neighborhood. He'd been in a professional club until he hurt his knee. He could barely run, but he could place the ball wherever he wanted, and he understood that hill as if he'd designed it. For the first time, the slope worked in their favor.

They didn't become champions. This isn't that kind of story. They finished ninth. On the final day, when the whistle blew and they realized that three teams were below them, grown men lay down on the ground and wept. The dentist was carried through the streets.

I called Iracema this week to ask about the new season. They'd lost their first two games.

“Is everybody sad?” I asked.

“Furious,” she said, and I could hear the drum behind her.`],
  [66, 'How do you know that you know?', `
Think of a bicycle. You've seen thousands of them. Now take a piece of paper and draw one, with the frame, the pedals and the chain in the right places. Most people can't. They join the two wheels with a bar that would make it impossible to turn, or they put the chain around the front wheel. In one study, even people who rode every week made these mistakes.

What's interesting isn't that we don't know how a bicycle works. It's that we were sure that we did.

Psychologists asked volunteers to say how well they understood ordinary things, such as a zipper, a lock or a toilet. They gave themselves high marks. Then they were asked to explain, step by step, what happens inside. After trying, most of them lowered their marks. Nothing had been taken from them except an illusion.

We probably need that illusion. If I had to understand my refrigerator before I trusted it with the milk, I'd never have breakfast. We live by borrowing from what other people know, and most days it works well. The trouble begins when we forget that it's borrowed. It's easy to have a strong opinion about how a country should be run and much harder to explain how its taxes are actually collected. When people are asked to do that, some of them become noticeably less extreme.

A teacher I admire uses this in her physics class. She never asks, “Did you understand?” Everybody always says yes. Instead, she asks, “Who can explain it to Mateus?” Mateus is her seven-year-old son, whose photo is on her desk. Her students hate the question. Later, they're grateful for it.

I tried it on myself last night. I explained to an imaginary Mateus how the moon changes its shape. I was doing well until he asked why the dark part was dark. I'd believed for forty years that it was the shadow of the Earth. It isn't. It's simply the side that the sun isn't lighting. I had to look it up.

I felt stupid for a minute. Then I felt something much better. The moon was over the roof of the building across the street, half lit, exactly as it has always been, and for the first time I knew what I was looking at.`],
  [67, 'The house that was given away', `
When my grandparents got too old for their house by the river, they decided to give it away. It wasn't worth much. The floor was uneven, and the river came in every few years to look around. They had four children, and none of us wanted it. So my grandmother put a sign on the gate: “Free house. Apply inside.”

People thought it was a trick. Then they started to come.

My grandmother received all of them in the kitchen, with coffee. She didn't ask about money. She asked what they'd do when the river came in. A businessman said that he'd build a wall. A young couple said they'd sell. A retired teacher told her that she'd put her books on the top floor. “She's sensible,” said my grandfather, “but she'll be lonely.”

The last one was a mechanic named Dirce, who had three kids and a goat. She looked around, lifted up the corner of a rug and said, “This floor needs to come up. All of it. If you leave gaps between the boards, the water can go out the same way it came in.” My grandfather, who had been fighting that river with bags of sand for fifty years, stared at her.

They worked it out that same afternoon. Dirce got the house. In exchange, my grandparents could come back whenever they wanted, and the fig tree would never be cut down. There was no lawyer. My uncle was so angry that he didn't speak to anyone until Christmas.

The next flood came in February. We all drove there, expecting the worst. The furniture was hanging from the ceiling on ropes, like laundry. The kids were sitting on the stairs with their feet in the water, fishing. Two days later, the river got bored and left. Dirce opened the doors, swept out the mud and lowered the table. We had lunch on it.

My grandfather is ninety now. He gets on the bus every Sunday to have coffee in a house that he no longer owns. He says that he likes it better this way. He never enjoyed a flood when he had to take care of it.

As for the goat, she ate the sign. Nobody had thought of taking it down.`],
  [68, 'If you had one more hour', `
Imagine that tomorrow, for some reason, the day had twenty-five hours. Everyone would get the same extra one. What would you do with yours?

I've been asking people this question for months. A nurse said that she'd sleep. A student said that she'd sleep. A father of twins didn't even let me finish. But after that first answer, most of them stopped and thought, and the second one was always better.

A taxi driver told me that he'd park by the sea and turn off the engine. He drives past it eleven times a day. A woman who sells insurance said that she'd call her brother. I asked why she needed an extra hour for that. She was quiet for a moment. “I don't,” she said. “I'd need an extra reason.”

A boy of eight said that he'd save his hours until he had a whole day and then give it to his dog, because dogs don't get many.

If I were honest, I'd have to admit that I'd probably waste mine. I'd answer a few more emails. I'd watch videos of people cleaning carpets. We've been given extra hours before, after all. The washing machine, the car and the microwave were all supposed to set us free, and we filled every minute that they saved. If the day had thirty hours, we'd be tired for thirty hours.

An economist would say that time is only valuable because there's so little of it. My grandmother would say the same thing, but she'd say it while pulling on her boots to go out.

There's one answer that I can't forget. It came from a man who repairs violins in a basement. He wiped his hands and thought about it seriously, as if I might really be able to arrange it. “I wouldn't take it,” he said finally. “If there were one more hour, I'd have no excuse to stop when I'm tired. I like it when the day says that's enough.”

Then he looked at the clock on the wall, put down his tools and turned out the light, although there was a violin in pieces on the table and it was only half past five.

I still had two questions left. I didn't ask them.`],
  [69, 'The museum of broken things', `
In a side street near the harbor, there's a museum where everything is broken. There's a cup without a handle, a guitar without a neck and a radio that has been silent since 1961. If you've come to see masterpieces, you'd better go somewhere else.

The owner, Benedita, started it by accident. She used to have a repair shop. People brought in objects that couldn't be fixed, and when she told them so, many of them didn't want to take them back. They didn't want to throw them away, either. They'd stand there, holding a dead toaster as though it were a bird. So she'd say, “You can leave it here if you'd rather. Tell me about it, and I'll write it down.”

That was twenty years ago. Today, there are more than nine hundred objects, and next to each one there's a card with its story. The stories are the real collection. A wooden leg belonged to a sailor who, according to his granddaughter, lost it in a card game and won it back the next night. A wedding plate was thrown at a husband, missed him and hit the wall. They stayed married for forty-four years, and they always said that the plate had done them good.

I prefer the small, ordinary ones. “Alarm clock. It stopped on the day I retired. I didn't do anything to it.” Or this one, beside a child's shoe with no sole: “She walked so early that we had no time to buy better ones.”

Some museums would rather hide the damage. In Japan, there's an old craft that does the opposite. When a bowl breaks, the pieces are joined with lacquer and gold dust, so the cracks shine. The idea is that a break is part of an object's life and not the end of it. Benedita admires it, but it isn't her way. She doesn't join anything. “I'd rather leave the hole where it is,” she says. “People need somewhere to put their finger.”

Before I left, I noticed an empty shelf near the exit with a card that had already been written. “My voice,” it said. “I used to sing. I had an operation in the spring.” I turned around. Benedita was behind the desk, wearing a scarf around her neck. She'd been speaking so softly all afternoon that I'd thought it was only good manners.`],
  [70, 'Walking to work on the moon', `
What would an ordinary Tuesday be like if you lived on the moon? Writers have imagined it for centuries. Now that several countries want to build bases there, engineers have to imagine it as well, and their version is less romantic but, in my opinion, more fun.

You'd weigh about one-sixth of what you weigh here. That sounds wonderful, and for the first week it would be. You could lift your boss with one arm. However, walking would be awkward. The astronauts who went there soon found that it was easier to hop. Your bones and muscles would get weaker, too, so you'd have to exercise for a couple of hours a day, tied to a machine by elastic straps, just to be able to come home one day.

You wouldn't see much of the view. Without air to protect you, there's dangerous radiation, and tiny rocks fall from space at enormous speed. For that reason, the houses would probably be covered with a thick layer of moon dirt or built inside old lava tunnels. The most advanced humans in history would live in caves.

A day there, from one sunrise to the next, lasts about twenty-nine of ours. If you lived near the middle, you'd have two weeks of sunlight, followed by two weeks of night so cold that ordinary metal can become as easy to break as glass. That's why most plans choose places near the south pole, where the sun hardly sets on some of the hills and there's ice in craters that have never seen light.

Then there's the dust. It's as fine as flour and as sharp as glass, because there's no wind or water to make it smooth. It got into everything the astronauts had. They said that it smelled like fireworks.

And yet people would get used to it. That's what we do. After a year, somebody would complain about the coffee. Somebody would paint a door. Children, if there were any, would invent a game that we can't picture, with jumps as high as a house.

What would they see when they looked up? A blue ball, four times as wide as the moon looks to us, always hanging in the same place in the sky. It wouldn't rise or set. They'd grow up under it. And I suppose that sooner or later one of them would point at it and ask whether anybody really lived there.`],
  [71, 'Two sisters and a wall', `
My aunts, Nair and Olga, have lived next door to each other for thirty-eight years, and they haven't spoken for the last twelve. It began with a wall. Nair says that Olga's wall is twenty centimeters inside her garden. Olga says that it was Nair's husband who measured the land, and that he couldn't have measured a loaf of bread.

I've heard both versions many times. According to Nair, she offered to share the cost of moving it, and Olga laughed in her face. According to Olga, there was no offer, only a letter from a lawyer. Both of them agree that it was raining that day. It's the only thing about which they agree.

The family has tried everything. My father invited them to the same lunch without warning them. They sat at opposite ends of the table and asked other people to pass the salt. A priest came. A cousin who had studied psychology for a year and a half came, and he left before dessert.

Last winter, Olga fell in her kitchen. She lay there for some time, unable to reach the phone. It was Nair who found her. When we asked how she'd known, she got annoyed. She said that every morning for twelve years she'd heard Olga's radio through that wall at ten to seven, and that on that Tuesday she hadn't. That was all. Anybody would have noticed.

She had gone over with a ladder, at seventy-four.

I thought that this would be the end of the war. In a film, it would have been. Nair went to the hospital every afternoon, brought soup and sat by the bed. A nurse told me that they didn't talk. They watched a cooking show together, and from time to time one of them would snort.

Olga is home now. The wall hasn't moved. The two of them still tell their versions to whoever will listen, and neither has changed a word. However, there's something new. There's a small hole in the wall, at about the height of a person sitting down, where a brick has been taken out. Each of them says that the other one did it.

I looked through it last Sunday. On the far side, there was a chair. On this side, there was a chair as well. It was ten to seven, and the radio was on.`],
  [72, 'Two ways to cross a desert', `
In 1911, two groups of men set out for the same empty place, the South Pole. Nobody had ever been there. One group was led by Roald Amundsen, from Norway, and the other by Robert Scott, from Britain. Both leaders were brave, experienced and well prepared, but they'd prepared for different journeys.

Amundsen had lived among people of the Arctic and learned from them. He used dogs and skis, wore loose clothes made of fur, and planned to kill some of the dogs along the way for food. Scott trusted dogs less. He brought ponies and motor sledges as well. One of the machines fell through the ice before the trip had begun, the others broke down, and the ponies sank into the snow. For most of the way, his men pulled the sledges themselves.

Both of them left food along the route for the return. Amundsen marked his stores with long lines of flags on each side, so that they could be found even in a storm. Scott's were fewer and harder to find, and the largest one was placed farther north than he'd intended.

Amundsen reached the pole in December. Scott arrived about five weeks later and found a Norwegian tent with a letter inside. All five men in his group died on the way back. The last of them were in their tent, only eighteen kilometers from the next store of food.

For decades, people have argued about what this means. Some say that Scott was careless, while others point out that the weather that March was unusually cruel. Some admire Amundsen's planning, whereas others can't forgive him for the dogs, or for having hidden his plans from his rival until he was already on his way. Scott left moving letters and became a hero. Amundsen won and was asked, politely, why he'd made it look so easy.

There's one more difference, and it's the one I think about. Scott's men were also scientists. Even when they were dying, they didn't throw away the sixteen kilos of rocks that they'd collected. Among those rocks was a fossil plant that helped to show that this frozen continent had once been joined to warmer lands and covered in green.

Was it madness to pull stones through that cold? Probably. If they'd left them behind, would they have lived? Almost certainly not, according to most historians. In any case, both men found what they were looking for. They just hadn't been looking for the same thing.`],
  [73, 'What the interpreter heard', `
For twenty-six years, my job was to sit in a glass box at the back of a room and say in one language what somebody was saying in another, at the same time. People ask me how it's possible to listen and speak at once. I tell them that it isn't. You only learn to be a few seconds behind without falling.

You also learn not to be there. When the speaker says “I,” you say “I.” I've been a minister, a murderer, a fisherman and, on one occasion, a very angry cardinal. When they shouted, I didn't shout, but I let my voice get harder. When they lied, I lied too, as accurately as I could.

Jokes were the worst. A politician would tell one that depended on two words that sounded alike, and I had four seconds to save him. An older colleague taught me what to do. She'd lean toward the microphone and say calmly, “The speaker is telling a joke that can't be translated. Please laugh now.” They always did. The speaker was delighted.

Sometimes, the silence was harder than the words. I once worked at a meeting between two families from different countries. A young man had killed another in a car accident, and the parents had asked to see each other. The father of the dead boy spoke for a long time. I translated all of it. Then the mother of the other one opened her mouth and said nothing. She just breathed. I had to decide what to do with that. I turned on my microphone and breathed, too.

I retired last year. Machines do a large part of that work now, and they're better than people like to admit. They don't get tired, and they don't need water. I tried one recently with my grandson. We asked it to translate a poem, and it did so instantly and rather well.

“Is there anything that it can't do?” he asked me.

I thought about it. I told him that it had translated every word that the poet had written. What I'd been paid for, I think, was mostly the rest.

He asked what the rest was. I looked at him and didn't say anything. He waited. Then, slowly, he started to smile.

“OK,” he said. “I got that.”`],
  [74, 'The price of a perfect photo', `
There's a pink lake about two hours from here. It's pink because of tiny living things that love salt, and for most of history nobody cared except birds. Then, one spring, a singer had her picture taken there in a white dress. By the end of the month, four thousand people a day were coming.

I went, too. I'd like to say that I went as a journalist, but the truth is that I had bought a hat.

There was a line to stand on a particular rock. A teenager was charging five dollars to hold people's bags. When my turn came, I had about forty seconds. I smiled, my friend counted to three, and that was it. In the photo, I'm alone in front of an endless pink lake, looking thoughtful. What you can't see is a man eating a hot dog just outside the frame, or the woman behind me, saying, “Could you be thoughtful a bit faster?”

The following year, the lake turned brown. So many feet had broken the salt around it that dirty water ran in. The visitors complained online, gave it one star and left. The village, which had borrowed money to build two hotels, was left with a parking lot the size of a football field.

I called the mayor to ask what had gone wrong. I expected her to blame the tourists. She didn't. “They did what we invited them to do,” she said. “We put up a sign that said ‘best photo spot.’ We never put up a sign that explained what the lake was.”

They've closed it now and are letting it heal. A biologist thinks that it might be pink again in five or six years. In the meantime, there's a path, far from the water, and a guide who used to be the boy with the bags. His name is Ruan. He makes people leave their phones in a box for the first half hour. They grumble. Then he shows them the flamingos, which are pink for the same reason that the lake was. They eat the same tiny things.

At the end, he returns the phones, and people can take as many pictures as they like. He says that most of them take one or two and then put the phone back in their pocket.

I still have mine from that first day. I look good in it. It has more likes than anything I've ever written. Every time I see it, I look for the man with the hot dog. He's the only one of us, I think, who was having a good time.`],
  [75, 'The language of whistles', `
On one of the Canary Islands, off the coast of Africa, the valleys are so deep that you can see your neighbor's house and need two hours to reach it. Long before telephones, people there solved the problem in an elegant way. They learned to whistle their language.

It isn't a code like the one used by sailors, in which each sound stands for a letter or an order. It's real Spanish, with its words and grammar, turned into notes that rise and fall. A good whistler can be heard more than three kilometers away. You can use it to say that dinner is ready, that the doctor is needed or that your cousin's goat has eaten somebody's shirt.

It nearly disappeared. In the second half of the last century, roads were built, telephones arrived, and many families moved away. Parents began to see it as something for poor farmers. By the 1980s, few young people could do it. Then some of the old whistlers went to the government and asked for it to be taught at school. Since 1999, every child on the island has had to learn it, just like math.

There are other places in the world where people do this, in the mountains of Turkey and Mexico, for instance, and in the forests of the Amazon, where hunters use it because animals are less frightened by a whistle than by a voice. Scientists love these languages, since they show how little the human brain needs. You can take away almost everything that we think of as speech, the vowels, the consonants, the breath, and as long as the melody is there, people understand.

A friend of mine visited the island and took a lesson with a man named Isidro. By the end of the afternoon, she could whistle her own name. He took her to the edge of the valley and told her to try. She whistled as loudly as she could. Nothing happened. She was about to turn around when, from the other side, so faint that she thought she'd imagined it, her name came back.

“Is that an echo?” she asked.

Isidro listened. “No,” he said. “An echo would have the same accent as you.”

She asked him who it was. He shrugged. Somebody who was working over there, probably. Somebody who had heard a stranger say who she was and had thought that it would be rude not to answer.`],
  [76, 'A guide to being a beginner', `
At forty-six, I started learning the cello. I'd like to share what I've discovered, although very little of it is about music.

First, you'll be bad for much longer than you expect. When we're children, everybody around us is bad at things too, so nobody notices. An adult beginner is alone. In my first group class, the person on my left was nine. She leaned over and whispered, “It gets easier when your hands grow.”

Second, you'll want to buy things. A better bow, a special chair, a book called something like “Cello in Thirty Days.” Buying feels like progress. My teacher, Leopoldo, let me talk for five minutes about different kinds of strings. Then he asked me how many minutes I'd practiced that week. I'd spent more time than that choosing the strings.

Third, a little every day beats a lot on Sunday. I resisted this for months, because I had a busy job and a good excuse. Leopoldo compared it to watering a plant. If you forget it all week and then pour a bucket over it, you get a wet floor and a dead plant. There's research behind his advice. The brain seems to go on working on a skill after you stop, especially while you sleep, so ten short sessions give it ten chances.

Fourth, you won't notice that you're improving. I was sure that I was stuck. Then my daughter found a recording from the previous spring on her phone. We listened to it together. It sounded like furniture being moved by someone who was angry at it. She said, very kindly, “You can tell what the song is now.”

Finally, and this is the part I didn't expect, it'll change how you see other people. I run a team of twelve. When a new person asked the same question three times, I used to sigh. Now I remember a nine-year-old who showed me where to put my thumb, again and again, without sighing once.

I'll never play in an orchestra. I may never play in front of anyone but my cat, who leaves. But on some evenings, for perhaps four notes in a row, the sound is round and warm, and I can feel it in my ribs. Then the fifth note arrives and ruins everything.

Four notes. In March, it was two.`],
  [77, 'The town that voted for silence', `
Pedra Funda has eleven thousand people, one cinema and, until recently, forty-six loudspeakers. They were attached to cars, shops, churches and at least one bicycle. They announced sales, funerals, birthdays and the price of gas, and they began at half past seven in the morning.

“You stop hearing it,” a resident told me. Then she asked me to repeat my question.

Two years ago, a school nurse called Filomena Sá noticed that children who sat near the street were doing worse in reading than those on the other side of the building. She borrowed a device from a friend and measured the noise. She put the numbers on a poster and hung it at the bus station. Within a week, someone had written underneath, “Finally.”

Not everyone was pleased. For small shop owners, the loudspeakers were the only advertising that they could afford. “The supermarket has television,” said Adauto, who sells shoes. “I have my brother-in-law and a microphone.” There was also a question of tradition. For generations, the town had learned of its deaths from a voice that passed slowly through the streets, and many older people had no other way of finding out.

The council did something unusual. Instead of deciding, it organized an experiment. For thirty days, there would be no loudspeakers at all, and after that the town would vote.

The first morning was strange. People described it as “like snow,” although none of them had ever seen any. Dogs slept late. Birds turned out to exist. A baker realized that his refrigerator had been making a worrying noise, possibly for years. On the other hand, sales at the small shops fell by about a tenth, and a man missed his own cousin's funeral.

In the end, sixty-one percent voted for silence, with two exceptions. The shops may use the speakers on Saturdays, from ten to noon. And the funeral car can still go by on any day, but without music, and at walking speed.

I was there on a Wednesday when it passed. A voice said a name, an age and a time, and then it moved on to the next corner. People came to their doors. In the quiet, you could hear it for a very long way.

Filomena is now measuring the reading scores. They've gone up a little. She says that it's too early to be sure of the cause. She did sleep through her alarm for the first time in her life, though, and she's putting that on the poster.`],
  [78, 'How to read the small print', `
Nobody reads the terms and conditions. A few years ago, a company that offered free wireless internet hid a joke in the middle of its rules. By accepting them, users promised to do a thousand hours of public service, such as cleaning toilets at festivals. More than twenty thousand people agreed. Only one of them noticed.

It isn't really our fault. These texts are often longer than a short novel, and they're written by people whose job is to avoid being blamed. If you read every one that you accepted in a year, you'd need weeks to do it. So we scroll down, click and hope.

Still, there are a few places where it's worth slowing down. I asked a consumer lawyer, Quitéria Moura, what she looks for when she has only three minutes.

She begins with money that moves by itself. She searches the page for the words “renew” and “automatically.” A free trial that asks for your card number is rarely free. It's a subscription that hasn't started yet. She writes the last day in her calendar before she clicks on anything.

Next, she looks for the way out. How do you cancel? If you can sign up in one click but have to phone an office between nine and eleven on weekdays in order to leave, that tells you a great deal about the company.

Then she checks who carries the risk. Phrases such as “at our discretion” mean that they decide. “May change without notice” means what it says. She doesn't necessarily refuse, she told me, but she wants to know what kind of game she's playing.

Finally, she takes a picture of the offer as it was on the day that she accepted it. Pages change. Her photo doesn't.

“And does that work?” I asked.

“Most of the time,” she said. Then she laughed and admitted that the previous summer she'd rented an apartment for a week by the sea. She'd read the contract twice, corrected a comma and signed. It clearly stated, on page two, that the place was “cosy, with character, ideal for lovers of nature.” She knew perfectly well that none of those words had any legal meaning. She'd thought it was charming.

There was a family of bats in the bedroom.

“In all fairness,” she said, “it had been disclosed.”`],
  [79, 'Everyone saw it differently', `
Last April, a statue disappeared from the park in the middle of our town. It was a bronze man on a bronze chair, weighing about three hundred kilos, and it had been there since before I was born. I write for the local paper, so I was sent to find out what had happened.

I spoke to eight witnesses. By the end of the day, I knew less than when I'd started.

A woman who jogs had seen a white truck at six in the morning. A man who sells newspapers had seen it as well, but according to him it was gray and had arrived the night before. Two students swore that the statue was still there at midnight, because one of them had put a hat on it. A retired judge, whom everybody considered the most reliable person in town, told me with great confidence that there had never been a chair. The bronze man had always been standing.

I went to the archive to check. The judge was wrong. In every photo, the man was sitting down, but there was something that nobody had mentioned. Until 1994, he'd been holding a book. In later pictures, his hands were empty. The book had been missing for thirty years, and not one of the people who walked past him daily had reported it, including me.

Memory isn't a recording. Each time we recall something, we rebuild it, and we use whatever is lying around: what we expect, what we've been told, what would make a better story. A person can be completely honest and completely mistaken. Courts know this, although they haven't always acted on it.

The mystery was solved on Thursday. The statue had been taken away for cleaning. The city had sent out a notice three weeks earlier. It was on the board at the town hall, right beside the door, and I'd passed it four times while I was investigating. The truck was green.

They brought him back in June, shining. He looks younger. Somebody at the workshop had found an old photograph and made him a new book, free of charge.

I published a small article about it. The next day, I received a letter from the judge. He congratulated me on my work. He was glad, he said, that they'd finally given the man a chair.`],
  [80, 'The bread that crossed the border', `
I grew up in a town that's divided by a street. On one side, it's one country. On the other, it's another. There's no wall and no river. If you cross to buy an ice cream, you need a different coin.

When I was small, I didn't know that this was unusual. My school was here, and my dentist was there. My best friend, Pilar, lived eighty meters away, in a different time zone for part of the year. If she called me at five, it was four. We used to say that she was phoning from the future.

People like us mix everything. We'll begin a sentence in one language and finish it in the other, not because we don't know the word but because it has more flavor over there. Teachers on both sides used to complain about it. Visitors ask which language we dream in. I've never known what to say. In my dreams, people just understand each other.

Then, a few years ago, the border was closed for several months because of an epidemic. Soldiers put a row of concrete blocks along the middle of the street. For the first time in my life, there really were two sides. An uncle of mine was on the wrong one when it happened, holding a bag of lemons.

The bakery is over there. It had always been our bakery. On the first morning, people on this side stood at the blocks, looking across at it, as you'd look at a ship that had left without you. The baker, Don Aurelio, came out to his door and looked back. Neither side was allowed to cross. Nothing in the rules, however, said anything about bread.

He'd got hold of a long wooden pole, the kind that's used for picking fruit, with a basket on the end. He filled the basket, held it out across the blocks and waited. Somebody took the bread and left some coins. The soldiers discussed the matter among themselves for quite a while. In the end, one of them asked if there was any with cheese.

He did it every day for five months. The coins were from both countries, and he never counted them.

The blocks are gone now, although if you look carefully you can see the marks that they left on the ground. The pole hangs over the counter in the bakery. Tourists think that it's for reaching the top shelf. When they ask Don Aurelio, he says that it is.`],
  [81, 'What the forest says underground', `
Dig up a handful of soil from beneath an old tree, and you'll find a tangle of thin white threads. They aren't roots. They belong to fungi, the hidden bodies of what we call mushrooms, and a spoonful of healthy forest soil can contain several kilometers of them.

The threads and the roots have an agreement that's older than flowers. The fungus is better than the tree at finding water and minerals. The tree, on the other hand, can make sugar out of light. So they trade. Most plants on land depend on a partnership of this kind, and without it, there might never have been forests at all.

Since the same fungus can be connected to several trees at once, scientists began to wonder whether anything passed from one tree to another. In a famous experiment in Canada in the 1990s, a researcher named Suzanne Simard gave two kinds of trees different forms of carbon that could be traced. Some of it later turned up in the neighbor. When one tree was put in the shade, it appeared to receive more.

The idea was irresistible. Newspapers wrote about a “wood wide web,” about mother trees feeding their young, about warnings sent through the soil. It's a beautiful picture, and it has been in films, novels and at least three speeches that I've had to sit through at weddings.

But is it true? More recently, other researchers have gone back over the evidence and asked for caution. In a real forest, they argue, it's hard to show that the carbon traveled through the fungi and not simply through the soil. It's harder still to prove that it made any difference to the tree that received it. They don't say that the story is false. They say that we've been telling it as if it were finished.

I find that I like it better this way. A forest that behaves like a kind human family tells me mostly about humans. A forest whose rules we don't yet understand is still a forest.

My son, who's six, takes a more practical view. We were lying on our backs under a very large fig tree last weekend, and I was explaining all of this to him, with the doubts included.

“So nobody knows if they talk?” he asked.

“Not for certain.”

He put his ear to the ground and stayed like that for some time.

“Well,” he said at last, “somebody's chewing.”`],
  [82, 'The job I did not take', `
Ten years ago, I was offered the kind of job that you call your parents about. It was in another country, with a salary three times larger than mine and an office with a view of a river. I had two weeks to decide. I made a list of reasons for and against, as everyone advises you to do. The list said yes. I said no.

I'd like to tell you that I was following my heart, but the reason was a good deal less impressive. On the last day, I was standing in my kitchen with the phone in my hand, about to accept, when my neighbor's boy knocked on the door. He'd lost his key again. He sat at my table, as he did about once a week, and ate a banana. And I thought, quite clearly, that if I left, he'd have to wait on the stairs.

It was a ridiculous reason. He was eleven, and the stairs were perfectly comfortable. Yet I put the phone down.

For years, I wondered what would have happened. I even invented the other me. She had better shoes. She spoke French to waiters. Whenever I had a bad day at work, she was having a wonderful one, somewhere with a river in it. It took me far too long to notice that I'd never given her a headache, or a boring Sunday, or a neighbor whose television came through the wall. She was happy because I'd left all of that out.

Psychologists say that when we look back over an entire life, we tend to regret what we didn't do more than what we did. I believe it. Mistakes come with a story, and the story ends. The things we didn't try stay perfect.

Last month, I finally visited the city. I found the building. It was smaller than I'd imagined, and the company had moved out six years ago. A woman was eating her lunch by the river, on her own, with her shoes off. They were good shoes. For a moment, I had the absurd idea of asking her how it had been.

When I got home, there was a parcel outside my door, and a tall young man was sitting on the stairs, guarding it. He's twenty-one now and studies engineering. He's still my neighbor's son, and he had, he explained, lost his key.

I made coffee. He asked me about the trip, and I told him that the river was very pretty.

“Would you have liked living there?” he said.

“She did,” I said. He looked confused. I passed him a banana.`],
  [83, 'When everyone was wrong about ulcers', `
For most of the twentieth century, doctors knew what caused stomach ulcers. It was stress, along with spicy food and too much acid. Patients were told to calm down and drink milk. Some had part of their stomach removed. An entire industry sold them medicine that made the pain go away until they stopped taking it.

In Australia, at the beginning of the 1980s, a quiet doctor called Robin Warren kept seeing something odd through his microscope. There were small curved bacteria in samples taken from patients' stomachs. Everybody knew that nothing could live in there, because the acid was too strong. Warren was so used to being told this that he'd almost stopped mentioning it. Then a young colleague, Barry Marshall, became interested, and the two of them began to work together.

They found the bacteria in nearly every patient who had a certain kind of ulcer. They tried to grow them in the laboratory, and for months they failed. The samples were normally thrown out after two days. Over one Easter holiday, however, somebody forgot about them, and they were left for five. When the staff came back, there they were. The bacteria simply needed more time than anyone had been willing to give them.

Even so, hardly anybody believed it. The idea sounded too simple, and it came from two unknown men a long way from the famous hospitals. Marshall couldn't test it on animals, since the bacteria didn't make them sick. So in 1984, he did something that no committee would have approved. He mixed the bacteria into a glass of broth and drank it. Within days, he was vomiting, and his wife was complaining about his breath. A small camera showed that his healthy stomach had become inflamed.

It still took about ten years for the treatment to change. Today, most ulcers of this kind can be cured with a short course of antibiotics. In 2005, Warren and Marshall received the Nobel Prize.

It's tempting to conclude that the lonely rebel is always right. He isn't. For each Marshall, there are thousands of confident people with a wrong idea and a glass in their hand. What made these two different wasn't that they disagreed with everyone. It was that they could show other people how to check.

My favorite detail, though, is the Easter holiday. Years of effort, two stubborn men, and the answer arrived because, for once, everybody had gone home.`],
  [84, 'The last video store', `
The bell over the door still works. So does the owner, Genival, who is sixty-nine and has been standing behind the same counter since 1988. His shop rents films on discs and even on tape, and he believes that it's the last of its kind in the state. “I used to say the last in the city,” he told me. “Then a man in the next city died.”

On a normal day, he has between four and nine customers. The electricity bill is paid by his daughter. When I asked how the business survived, he looked at me as if I'd used an unfamiliar word.

Why would anybody rent a film in a shop when there are thousands of them a click away? I spent two afternoons there in order to find out.

The first customer, a girl with green hair, wanted something “sad but not boring.” Genival asked her three questions, none of which was about films. Had she eaten? Was she going to watch it alone? Did she want to feel better afterward, or worse? Then he walked to the back and returned with an old Iranian movie about a boy who's looking for his friend's house to give back a notebook. She'd never heard of it. She took it without reading the box.

The computer programs that suggest films to us are good at one thing. They give us more of what we've already liked. Genival does something else. He remembers what you said you hated, and he brings it back three years later, when he thinks that you're ready. A regular customer, a truck driver, told me that he'd refused the same black-and-white film eleven times. The twelfth time, his father had just died. He watched it twice in one night.

There are rules, of course. You can keep a film for three days, except at Christmas. Tapes must be rewound. If you didn't like it, you have to say why, and “it was slow” isn't accepted as an answer.

I asked him what would happen to the collection. He has more than eleven thousand titles, and some of them can't be found anywhere else, not even online. A university has offered to take them. He's thinking about it. His only condition is that they mustn't be put in alphabetical order.

At closing time, the girl with green hair came back. It was only the next day. She put the disc on the counter, and her eyes were red.

“He did the homework for his friend,” she said.

“I know,” said Genival. He was already walking toward the back of the shop.`],
  [85, 'Sleep, and what it is for', `
A giraffe sleeps for only a few hours a day, often in short pieces. A brown bat sleeps for around twenty. Dolphins rest one half of the brain at a time, so that the other half can remember to breathe. Even jellyfish, which don't have a brain at all, have periods in which they slow down and are difficult to wake. Whatever sleep is for, it must be important, because an animal that's asleep can be eaten.

And yet we still can't say exactly why we do it. If you ask ten researchers, you'll get several good answers, and they may all be partly right.

One is that sleep files our memories. During the night, the brain seems to replay parts of the day, strengthening some connections and letting others go. Students who sleep after studying generally remember more than those who stay up. Another answer has to do with cleaning. In experiments with mice, the fluid around the brain moved more freely during sleep and appeared to wash away waste that had built up while they were awake. A third has to do with the body as a whole. When people are kept from sleeping for a few nights, their defenses weaken, they get hungrier, and their mood collapses long before their muscles do.

What about the famous eight hours? It's an average, not a law. Most adults do well on something between seven and nine. A very small number of people carry a gene that lets them live happily on less. A much larger number believe that they're among them.

There's also a history to this. Some historians have found evidence that before electric light, many people in Europe slept in two parts. They'd go to bed soon after dark, wake up around midnight for an hour or so, and then sleep again until morning. In that quiet hour, they prayed, talked, visited neighbors or simply lay there thinking. If you wake up at two and stare at the ceiling, you may not be ill. You may only be old-fashioned.

That was a comfort to me when I first read about it. I used to lie awake doing sums. If I fall asleep now, I'll get five hours. If I fall asleep now, I'll get four. Nobody has ever fallen asleep that way.

These days, if I wake up, I don't look at the clock. I get up, sit in the kitchen in the dark and listen to the building breathe. More often than not, there's one other window with a light on, on the fourth floor across the street. I've never seen who it is. I raise my cup, just in case.`],
  [86, 'In defense of small talk', `
“I hate small talk,” people say, usually in order to seem deep. They'd rather discuss death, or childhood, or the future of humanity. I used to be one of them. I recommend that you give the weather another chance, because I've changed my mind, and I have two reasons.

The first came from research. In a series of experiments in Chicago, commuters were asked to do one of three things on their way to work: talk to a stranger, sit in silence or behave as they normally did. Others were asked to guess which group would enjoy the trip most. Almost everyone guessed the silent one. They were wrong. Those who had talked reported the most pleasant journey. It seems that each of us sits there thinking that nobody else wants to speak, and so an entire train full of people stays quiet out of politeness.

The second came from my father. After he'd retired and my mother had died, I used to phone him on Sundays and ask how he was. “Fine,” he'd say. I tried serious questions, and he'd find an excuse to hang up. One day, for lack of anything better, I asked him whether it had rained. He told me about the rain. Then he told me that the gutter had leaked, that he'd climbed up to look at it, that my mother had always held the ladder, and that he'd stood there for a while with one foot on the first step. He'd never said so much to me in his life. The rain had been the door.

That's what I'd failed to understand. Small talk isn't a poor version of a real conversation. It's how two people find out whether it's safe to have one. When a stranger says that the bus is late, they aren't giving you information. You can see that the bus is late. They're holding out a hand.

Of course, there are objections. It can be dull. Some people find it truly painful, and nobody should be forced to chat in an elevator. There are also countries where a friendly remark to a stranger makes them check that they still have their wallet. All of that is true. I'd only suggest that you don't judge it by its content. Nobody complains that “hello” lacks depth.

If you'd like to try, my advice is to start with something that both of you can see, and to end it before the other person has to. One minute is plenty.

I tried it this morning with a man at the bakery who had been standing in front of me every day for about two years. I said that the bread smelled good. He agreed. We both looked at the bread.

Then he turned around. “My wife used to make it,” he said.`],
  [87, 'The editor with the red pen', `
My first editor, Hortência, owned a red pen and very few illusions. She worked at a regional newspaper that no longer exists, in a room without windows, and in eighteen months she taught me more than four years of university had.

On my first day, I gave her an article about a fire in a warehouse. I'd worked on it all night. It began, “In what can only be described as a tragic turn of events.” She read that much and put it down.

“Can it only be described like that?” she asked. “What burned?”

“A warehouse.”

“Full of what?”

I didn't know. She waited. I went back, on two buses, and found out. It had been full of school uniforms, four thousand of them, a week before classes began. The new version started with that. I never needed the word “tragic.”

Hortência had a list of words that she called “fog.” Things, somehow, a number of, various, situation. If she found one, she drew a tiny cloud above it. She didn't tell me what to write instead. She'd simply ask, “Which things? What number?” It was maddening, because in most cases the honest answer was that I hadn't checked. The fog wasn't in my style. It was in my head, and I'd been hoping that nobody would notice.

She believed in reading aloud. “Your eyes forgive you,” she used to say. “Your ears won't.” Before anything was printed, the whole room would be muttering, six or seven of us at a time, like monks. If you ran out of breath, the sentence was too long. If you were embarrassed, it was false.

She also believed in throwing away the best part. If there was a phrase of which I was particularly proud, she could always find it, and she always asked what it was doing there. Usually, it was waving at the reader. I hated her for about a year.

When the paper closed, we all went to a bar. Somebody made a speech. Hortência gave each of us an envelope, and inside mine there was a page from that very first article, covered in clouds. At the bottom, she'd written one sentence, and for once there wasn't a mark on it. “You went back to ask.”

I edit other people now. The pen is blue, since red frightens them. Yesterday, a young man sent me a piece about a flood, which he said had affected various things in a number of ways.

I drew two small clouds, and I waited.`],
  [88, 'How to complain and be heard', `
My cousin Dalila gets refunds that nobody else can get. Airlines apologize to her. A phone company once sent her flowers. She isn't rich or famous, and she never raises her voice. When my new washing machine flooded the kitchen for the second time, I called her before I called the manufacturer.

“Read me what you've written so far,” she said.

I read it to her. It contained the words “disgrace,” “never again” and, twice, “my lawyer.” My lawyer doesn't exist.

“That's a lovely letter,” she said. “It's for you, though. Now let's write one for the person who has to open it.”

She explained that somewhere there was an employee with a hundred and forty messages to answer before lunch. That person hadn't built my machine. They might even want to help, provided that I made it easy. So she had me begin with the facts, in the order in which they'd happened: when I bought it, when it leaked, who came to repair it and what he said. There were four lines in all. She made me take out every adverb.

Then she asked me what I wanted, and I realized that I had no idea. I wanted them to be sorry. “They can't put that in the mail,” said Dalila. “Do you want a new machine, your money back or another repair? Choose one. If you don't, they'll choose for you.” I chose a new machine.

After that came the date. It couldn't be “as soon as possible,” because nobody has ever found that day on a calendar. We wrote, “Could you confirm by Friday the 14th?” Finally, she added something that I'd never have thought of. “The technician you sent, Mr. Aguiar, was careful and honest, and he left the floor cleaner than he'd found it.”

“Why should I be nice about it?” I protested.

“Because it's true,” she said. “And because now they know that you say what you see. So when you say that it leaked, it leaked.”

The answer came in two days. It was signed with a real name. They'd replace the machine on the following Tuesday, they were sorry about the floor, and they'd passed on my comment to Mr. Aguiar, who had apparently read it out to his wife.

I phoned my cousin to celebrate. I told her that she should do this for a living.

She was silent for a second. Then she confessed that she did. She'd been answering complaints for an insurance company for nineteen years.

“A hundred and forty a day,” she said. “I know exactly which ones I open first.”`],
]

type Check = { day: number; title: string; text: string; q: [prompt: string, right: string, ...wrong: string[]][] }
/** Quatro artigos paralelos: mesma extensão e estrutura (problema, teste com números, resultado com exceção, próximo passo). A quarta pergunta é a crítica. */
const CHECKS: Check[] = [
  { day: 2, title: 'A library without late fees', text: `
For many years, the public library in Porto Lindo charged people who returned books late. The fee was small, only 20 cents a day, but it grew quickly. Some families owed more than $30. The librarians noticed that these people did not pay. They simply stopped coming, and the books stayed at their homes.

Last March, the director, Helena Prado, decided to try something different. For six months, nobody would pay for a late book. Instead, the library sent a short message to each reader three days before the return date. Some members of the city council were against the idea. They thought that people would keep the books forever.

The opposite happened. By the end of September, 1,200 old books were back on the shelves, and almost 400 readers who had disappeared were using the library again. The library lost about $5,000 in fees, but it had spent more than that every year to replace missing books. There is still one rule. If a book is lost or damaged, the reader has to pay for a new one. Children under twelve are the only exception.

The city has now made the change permanent. Not everything is perfect, however. Popular books are returned a little later than before, so other readers have to wait. To solve this, the library is going to buy more copies of the twenty most popular titles. Helena also wants to visit the schools. “Many children believe that the library is a place where you get into trouble,” she says. “We need to change that first.”`,
    q: [
      ['Qual é a ideia principal do texto?', 'Acabar com a multa por atraso trouxe livros e leitores de volta', 'A biblioteca fechou por falta de dinheiro', 'A multa por atraso ficou mais cara', 'Os leitores passaram a comprar os próprios livros'],
      ['O que a biblioteca passou a fazer no lugar da multa?', 'Mandar uma mensagem três dias antes do prazo', 'Ligar para o leitor depois do prazo', 'Buscar os livros na casa das pessoas', 'Dar um desconto a quem devolve cedo'],
      ['Por que perder os 5 mil dólares em multas não foi um problema?', 'Repor livros sumidos custava mais do que isso por ano', 'A cidade devolveu todo esse dinheiro para a biblioteca', 'Os leitores fizeram doações maiores do que esse valor', 'A biblioteca vendeu livros antigos e recuperou o dinheiro'],
      ['Um adulto perde um livro. O que acontece?', 'Ele precisa pagar um livro novo', 'Ele não paga nada', 'Ele paga 20 centavos por dia', 'Ele não pode mais usar a biblioteca'],
      ['Que dificuldade apareceu depois da mudança?', 'Os livros mais procurados demoram mais a voltar', 'Menos crianças visitam a biblioteca', 'Os livros voltam estragados', 'As mensagens não chegam aos leitores'],
      ['O que Helena quer dizer com a frase final?', 'As crianças precisam deixar de ter medo da biblioteca', 'As crianças fazem muita bagunça na biblioteca', 'As escolas devem cobrar mais leitura', 'A biblioteca precisa de regras mais duras'],
    ] },
  { day: 32, title: 'The street that closed on Sundays', text: `
For a long time, Flower Street was one of the noisiest places in the city of Monte Claro. About 9,000 cars used it every day. The people who lived there kept their windows closed, and parents did not let their children play outside. The small shops had few customers, because it was hard to stop and even harder to cross.

Two years ago, a teacher named Sandro Melo asked the city to try something different. For three months, the street would be closed to cars every Sunday, from eight in the morning to six in the evening. Many shop owners were against the plan. They were sure that without cars there would be no business at all.

They were wrong. On the first Sunday, about 300 people came. By the end of the test, there were more than 2,000, and most of the shops were selling twice as much as on a normal Sunday. People walked slowly, looked at the windows and stopped for coffee. Cars still cannot enter the street on Sundays, but there is one exception. Ambulances and people with a disability card can go in at any time.

The city has now made the change permanent. Not everything is perfect, however. The cars have moved to the next street, and the families there are complaining about the noise. To solve this, the city is going to add a free bus from the train station. Sandro is pleased, but he wants more. “My students ask me why Monday can't be like this,” he says. “I still don't have a good answer.”`,
    q: [
      ['Qual é a ideia principal do texto?', 'Fechar a rua aos domingos trouxe gente e movimento ao comércio', 'A rua foi fechada para uma obra longa', 'As lojas da rua fecharam por falta de clientes', 'A cidade proibiu crianças de brincar na rua'],
      ['Durante o teste, em que horário a rua ficava fechada?', 'Aos domingos, das oito às dezoito', 'Aos domingos, o dia e a noite toda', 'Todos os dias, das oito às dezoito', 'Aos sábados e domingos, só de manhã'],
      ['Por que muitos comerciantes eram contra o plano?', 'Achavam que sem carros não haveria vendas', 'Queriam descansar no domingo', 'Teriam de pagar pelo teste', 'Não gostavam do barulho das pessoas'],
      ['Uma pessoa com cartão de deficiência quer entrar de carro no domingo. O que acontece?', 'Ela pode entrar a qualquer hora', 'Ela não pode entrar', 'Ela só pode entrar depois das seis', 'Ela precisa ir em uma ambulância'],
      ['Que dificuldade apareceu depois da mudança?', 'O trânsito e o barulho foram para a rua vizinha', 'As lojas ficaram sem produtos para vender no domingo', 'Menos pessoas passaram a pegar o trem na estação', 'A rua passou a ficar muito suja no fim do dia'],
      ['O que Sandro quer dizer com a frase final?', 'Ele gostaria que a rua fechasse em outros dias também', 'Ele acha que os alunos perguntam demais', 'Ele prefere dar aula no domingo', 'Ele quer que a rua volte a ter carros'],
    ] },
  { day: 62, title: 'The hospital that changed its nights', text: `
For many years, patients at the hospital in Serra Alta had the same complaint. They could not sleep. Doors closed loudly, machines made noise, and nurses turned on the lights at four in the morning to check temperatures. Some patients went home more tired than when they arrived, and doctors worried that this was slowing their recovery.

Last May, the head nurse, Beatriz Nunes, decided to try something different. For four months, one floor of the hospital would have quiet hours, from ten at night to six in the morning. The lights were turned down, and the staff wore soft shoes. Tests that were not urgent were moved to seven. Some doctors were against the idea. They were afraid that they would notice problems too late.

That did not happen. By the end of the test, patients on that floor were sleeping almost two hours more each night. They asked for half as much sleeping medicine, and they went home one day earlier on average. There is still one important rule. Patients who have had an operation in the last 24 hours are checked every two hours, even during quiet hours.

The hospital has now made the change permanent on all five floors. Not everything is perfect, however. The morning team has more work to do before breakfast, and some workers are not happy. To solve this, the hospital is going to hire three more nurses. Beatriz also wants to talk to the visitors. “The loudest thing on my floor is not a machine,” she says. “It's a phone at eleven at night.”`,
    q: [
      ['Qual é a ideia principal do texto?', 'Noites mais silenciosas ajudaram os pacientes a dormir e a sair antes', 'O hospital fechou um andar por causa do barulho', 'Os pacientes passaram a tomar mais remédio para dormir', 'Os médicos deixaram de trabalhar à noite'],
      ['O que aconteceu com os exames que não eram urgentes?', 'Passaram para as sete da manhã', 'Foram cancelados', 'Passaram para as dez da noite', 'Continuaram às quatro da manhã'],
      ['Por que alguns médicos eram contra a ideia?', 'Temiam perceber algum problema tarde demais', 'Não queriam usar sapatos macios', 'Achavam o plano caro demais', 'Queriam mandar os pacientes para casa'],
      ['Um paciente foi operado há dez horas. O que acontece com ele à noite?', 'É examinado a cada duas horas', 'Ninguém o acorda até as seis', 'É examinado só às sete', 'Recebe remédio para dormir'],
      ['Que dificuldade apareceu depois da mudança?', 'A equipe da manhã ficou com mais trabalho', 'Os pacientes ficam mais dias no hospital', 'As máquinas pararam de funcionar', 'Faltam quartos nos cinco andares'],
      ['O que Beatriz quer dizer com a frase final?', 'Os visitantes fazem barulho com o celular à noite', 'As máquinas são o pior barulho', 'Os pacientes ligam para ela à noite', 'O hospital precisa de telefones novos'],
    ] },
  { day: 89, title: 'The school that started later', text: `
For as long as anyone could remember, the high school in Vale Verde started at seven in the morning. Teachers had the same complaint every year. Students arrived late, slept on their desks and learned very little before ten. Many of them lived far away and had to get up at five. Some had stopped eating breakfast.

Last February, the principal, Marcos Teles, decided to try something different. For five months, classes would begin at half past eight. The school day would end one hour later, and lunch would be thirty minutes shorter. Many parents were against the idea. They were sure that their children would only go to bed later and sleep the same amount.

They were wrong. By the end of the test, students were sleeping about fifty minutes more each night. The number of late arrivals fell from 80 a week to 25, and grades in the first class of the day went up. There is still one important rule. Students who take the technical course must arrive at half past seven on Fridays, because they use the laboratory of another school.

The school has now made the change permanent. Not everything is perfect, however. Some students had jobs in the afternoon, and a few of them had to give them up. To solve this, the school is going to offer some classes online. Marcos also wants to change his own habits. “I still wake up at five and send messages to the teachers,” he says. “Last week, one of them asked me to read our own report.”`,
    q: [
      ['Qual é a ideia principal do texto?', 'Começar as aulas mais tarde fez os alunos dormirem e aprenderem melhor', 'A escola passou a dar aulas só à tarde para acabar com os atrasos', 'Os alunos passaram a dormir menos porque o dia na escola ficou mais longo', 'A escola fechou durante cinco meses porque os alunos chegavam atrasados'],
      ['O que mudou no horário durante o teste?', 'As aulas começavam às oito e meia e o almoço ficou mais curto', 'As aulas começavam às sete e o almoço ficou mais longo', 'As aulas começavam às dez', 'As aulas terminavam uma hora mais cedo'],
      ['Por que muitos pais eram contra a ideia?', 'Achavam que os filhos só iriam dormir mais tarde', 'Não tinham com quem deixar os filhos', 'Preferiam aulas pela internet', 'Achavam que o almoço ficaria caro'],
      ['Um aluno do curso técnico tem aula na sexta. A que horas ele precisa chegar?', 'Às sete e meia', 'Às oito e meia', 'Às sete', 'Às dez'],
      ['Que dificuldade apareceu depois da mudança?', 'Alguns alunos tiveram de deixar o trabalho da tarde', 'As notas da primeira aula caíram', 'Os professores passaram a chegar atrasados', 'O laboratório foi fechado'],
      ['O que Marcos quer dizer com a frase final?', 'Ele mesmo ainda não segue o que o relatório recomenda', 'Os professores não leram o relatório', 'O relatório da escola estava errado', 'Ele quer que os professores acordem às cinco'],
    ] },
]
const paragraphs = (t: string) => t.trim().split(/\n\n+/).map((p) => p.trim())
const daily = T.map(([day, title, text]): ReadingText => ({ id: `read-${day}`, day, kind: 'daily', title, paragraphs: paragraphs(text), source: null, questions: [] }))
const checks = CHECKS.map((c): ReadingText => ({
  id: `check-${c.day}`, day: c.day, kind: 'check', title: c.title, paragraphs: paragraphs(c.text), source: null,
  questions: c.q.map(([promptPt, right, ...wrong], i) => {
    const id = `check-${c.day}-${i + 1}`, options = shuffle([right, ...wrong], id)
    return { id, promptPt, options, answer: options.indexOf(right), critical: i === 3 }
  }),
}))
/** Um texto por dia, 1 a 89. Nos dias 2, 32, 62 e 89 a medição ocupa o lugar do texto diário. */
export const readings: ReadingText[] = [...daily, ...checks].sort((a, b) => a.day - b.day)
