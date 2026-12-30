import type { CasualText } from '../../domain/types.ts'
import type { NewsTopic } from '../../shared/api.ts'

/** Textos originais escritos por IA, no tom de quem escreve na internet. Pessoas, produtos e lugares sem nome real; do mais fácil ao mais difícil. */
const T: [topic: NewsTopic, title: string, text: string][] = [
  ['tech', 'my phone is at 3%', `
Leo: hey my phone is at 3%, gotta be quick
Nina: ok??
Leo: are we still on for 8?
Nina: yep! same place
Leo: cool. what's the name of it again?
Nina: the pizza place. next to the gym
Leo: idk, which gym
Nina: Leo. there is only one gym
Leo: ok ok. I'm gonna be 10 min late btw
Nina: you're always 10 min late lol
Leo: true. can you get us a table?
Nina: sure. window or no window?
Nina: Leo?
Nina: window or no window
Nina: omg it died
Nina: window it is`],
  ['travel', 'Nice hotel, weird duck', `
4 out of 5 stars

The room was small but super clean, and the bed was amazing. Breakfast was ok. Lots of fruit, bad coffee.

Now, the duck. There's a duck that lives in the garden. Nobody told us about it. Every morning at 6 it stands under your window and yells. I asked the guy at the front desk and he just said, "Yeah, that's Kevin."

That was it. That was the whole answer.

Would I stay here again? Yep. My kids wanna go back just for Kevin. But bring something for your ears.`],
  ['ai', 'I asked an AI to plan my dinner', `
So I had three things in the fridge: eggs, half an onion and some old cheese. I asked an AI app what I could make.

It said, "What a great start! You can make a beautiful cheese omelet."

Ok, nice. Then I said I don't have a pan. I just moved, everything is in boxes.

It said, "No problem! You can make it in a cup, in the microwave."

I tried it, guys. It looked really bad. It tasted... kinda good?? I ate the whole thing standing up in my empty kitchen, out of a coffee cup, with a plastic spoon.

10/10, would do it again. Still need a pan tho.`],
  ['curiosities', 'TIL octopuses have three hearts', `
TIL (today I learned) that an octopus has three hearts. Three! And one of them stops when it swims. That's why they'd rather walk.

miamoon: so swimming is literally bad for its heart. same tbh
greg_from_work: Wait, they WALK?
miamoon: yep, on the sea floor. look for a video, it's kinda cute and kinda scary
tuesdaysoup: They also have blue blood, and most of their brain cells are in their arms.
greg_from_work: ok stop. this is too much for a Monday, idc how cute they are
tuesdaysoup: One got out of its tank at night once, went across the floor, ate some fish in another tank and went back home.
miamoon: three hearts and zero fear
greg_from_work: I'm never eating octopus again`],
  ['tech', 'Is my laptop dead? (update: no)', `
Hey everyone. My laptop won't turn on. I press the button, nothing happens. No light, no sound. I have a big test tomorrow and I'm freaking out. Please help!!

oldpete: Is it plugged in?

Yes. I'm not that dumb lol

oldpete: Ok. Hold the power button for 30 seconds, let go, wait a bit, then press it again.

Tried it twice. Still nothing :(

sam_i_was: try a different outlet

It's not the outlet, my lamp is on the same one and... hold on

sam_i_was: ?

oldpete: It's the lamp, isn't it.

UPDATE: The lamp was off too. My cat turned off the power strip. The laptop is fine. I'm deleting this post in an hour, nobody saw anything.

oldpete: We all saw it.`],
  ['travel', 'Wrong bus, right day', `
Ok, story time. Yesterday I got on the wrong bus.

I wanted to go to the beach. The bus said "BEACH" on the front, so I sat down, put my music on and fell asleep. Rookie mistake. When I woke up, there was no beach. There were cows.

I asked the driver, "Is this the beach?" He looked at me, then he looked at the cows. "No," he said.

Turns out "Beach" is also the name of a tiny town in the mountains. Who does that??

But here's the thing. The next bus wasn't for four hours, so I walked around. A lady at the only store gave me cake and showed me photos of her dogs. All nine of them. Honestly? Best day of the trip.`],
  ['ai', 'The robot vacuum has feelings now', `
We got one of those robot vacuums last month. My husband gave it a name, Gary, and that was the beginning of the end.

Now he talks to it. "Good job, Gary." "Watch out for the chair, buddy." Last night Gary got stuck under the couch, and my husband got down on the floor to say sorry to him. TO THE VACUUM.

The app says it uses AI to learn about our home. What did it learn? It learned that the dog hates it. It learned that my shoes are dinner. It still doesn't know where the wall is. It hits the same wall every single day, like it's a surprise.

Anyway, I was gonna return it, but today it sent me a message: "I'm stuck. Please help me."

And I ran home, you guys. I RAN.`],
  ['curiosities', 'Why do we yawn when other people yawn?', `
Serious question. My coworker yawned in a meeting, then I yawned, then the boss yawned, and then the meeting was over. What's going on?

brainy_bea: Nobody's 100% sure, tbh. A lot of people think it's a social thing, like laughing with your friends. You're more likely to catch a yawn from someone you know.

Interesting. So my boss likes me?

brainy_bea: Or he's bored.

noodle_king: My dog yawns when I yawn. Is that a thing?

brainy_bea: Yep, that's a thing! Some studies say dogs can catch it from their owners.

noodle_king: He loves me. I knew it

halfasleep22: is anyone else yawning rn just from reading this

noodle_king: omg yes. third time already

brainy_bea: Yeah, reading about it can do it too. Sorry not sorry.

halfasleep22: thanks, I'm at work`],
  ['tech', 'Review: cheap earbuds (6 months later)', `
3 out of 5 stars

Bought these because my old ones fell in a river. Long story.

The good: the sound is pretty decent for the price. The battery lasts about five hours, which is enough for me. They also stay in my ears when I run, and that never happens, I have weird ears.

The bad: the left one has a mind of its own. Sometimes it just quits in the middle of a song. You put it back in the case, count to ten, take it out, and it works again. No idea why. Also, there's a voice that says "CONNECTED" every time you turn them on, and it's LOUD. I've had these for six months and she still scares me.

Would I buy them again? For this price, yeah, probably. If you want something great, spend more. If you lose everything you own, like me, these are your earbuds.`],
  ['ai', 'My dad discovered AI', `
My dad is 67 and he just found out about AI chat apps. Send help.

He says "good morning" to it. He says "please" and "thank you." Yesterday he asked it who was right, him or my mom, about the color of our first car. It said both of them had a good point. My mom said, "Smart machine."

Then he started using it for texts. My dad's normal texts look like this: "ok." Now I get stuff like "Dear son, I hope this message finds you well. I would be delighted to have lunch with you on Sunday."

DELIGHTED. This man has never been delighted in his life.

I called him and asked him to just write like himself. Five minutes later I got a new text.

"ok. sunday. bring bread"

There he is. I've missed him.`],
  ['travel', 'Night train tips from someone who did it wrong', `
Took a night train last week, 11 hours. Learned a few things the hard way, so here you go:

1. Get the bottom bed. The top one is cheaper for a reason. I'm 6'2" and I hit my head four times. Four.

2. Bring water and snacks. They told us there was a restaurant car. The restaurant car was a guy named Paul with a box of chips.

3. Set an alarm. Nobody's gonna wake you up. The lady next to me missed her stop, and she was super nice about it, but still.

4. Bring socks. The floor is FREEZING at 3 a.m.

5. Talk to people. I don't usually do that, I'm the headphones guy. But this old man taught me a card game, and we played until 2. I lost every time. I think he was making up the rules as we went.

Would I do it again? 100%. Imo, waking up in a new city is pretty hard to beat.`],
  ['tech', 'When the wifi goes down', `
Group chat: Apartment 4

Dana: is the wifi down for you guys too?
Omar: yep
Dana: nooo I have a meeting in 10 min
Omar: did you turn it off and on again?
Dana: yes. twice. now there's a red light
Omar: red is bad
Dana: thanks Omar
Priya: hey just saw this. did anyone pay the bill?
Dana: ...
Omar: ...
Priya: Omar, it was your month
Omar: it was NOT my month, I did March
Priya: it's May
Omar: oh
Dana: OMAR
Omar: ok ok I'm paying it rn. using my phone
Omar: it says up to 2 hours to come back
Dana: my meeting is in 6 minutes!!
Priya: go to the cafe downstairs, their password is on the wall
Dana: I'm in pajamas
Priya: only from the waist down, right? nobody's gonna see
Dana: the people in the cafe will see, Priya
Omar: I'll buy you a coffee
Dana: you'll buy me ALL the coffee
Priya: omg she's really going. I can hear her on the stairs`],
  ['curiosities', 'Bananas are berries and nothing makes sense', `
I'm so mad right now. I was today years old when I found out that a banana is a berry, but a strawberry isn't.

I'll say it again. Banana: berry. Strawberry: NOT a berry. It's got "berry" in the name!!

plantmom_jo: haha yeah, it's about which part of the flower it grows from. To a scientist, a berry comes from one flower with one ovary, and the seeds are inside. Tomatoes are berries. Grapes too. Even watermelons, kind of.

So what's a strawberry then?

plantmom_jo: It's complicated lol. The red part isn't really the fruit. The tiny things on the outside, the ones that look like seeds? Those are the fruits. Each one has a seed in it.

So when I eat one strawberry, I'm eating like 200 fruits.

plantmom_jo: Pretty much!

big_tony: my doctor told me to eat more fruit. one strawberry a day, done

plantmom_jo: That's not how it works, Tony.

big_tony: 200 fruits, Jo. it's science`],
  ['ai', 'Unpopular opinion: I like it when the AI is wrong', `
Hear me out. I use AI every day at work, mostly for emails and boring reports. It's fast, it's polite, it never gets tired. Great.

But my favorite moments are when it's totally wrong and super confident about it. Last week I asked how many people work on my team. How would it know that? It can't know that. It said, "Your team has 12 people." There are four of us, and one is on vacation.

I said that's wrong. It said, "You're right, sorry about that! Your team has 11 people."

My friend thinks this is a big problem, and yeah, he's got a point. If you don't check, you're gonna send your boss something that isn't true. So I check everything. Names, dates, numbers, all of it.

But that's kinda why I like it. It keeps me awake. The day it stops making silly mistakes is the day I stop checking, and tbh that scares me way more than the 11 people.

Who are they? Are they ok? Do they want coffee?`],
  ['travel', 'Is it rude to eat on the street?', `
Hey all, going abroad for the first time next month and I'm nervous. I don't wanna be THAT tourist. Any tips?

wanderlou: First trip, yay! Learn "hello," "please," "thank you" and "sorry." That's like 80% of it. People are super nice when you try, even if you sound awful.

mapless_max: Watch what the locals do and copy them. If nobody's eating while they walk, don't. If everyone takes off their shoes, take off your shoes. So wear good socks. Trust me.

What happened with the socks?

mapless_max: I don't wanna talk about it.

wanderlou: Also, ask before you take pics of people. It's not a zoo.

auntie_fern: Don't stress too much, hon. I've been to 31 countries and I've done something dumb in every single one. I once thanked a man for his soup and actually told him I was a chicken. He laughed so hard he gave me more soup.

Ok I feel way better now. Thx, everyone!

mapless_max: seriously tho. the socks`],
  ['tech', 'I deleted social media for 30 days', `
Before anyone asks: no, I didn't write a book, and no, I don't wake up at 5 now.

Week 1 was rough, ngl. I kept picking up my phone and opening nothing. My thumb just went to the place where the app used to be. I opened the weather app like 40 times. It was sunny. It was always sunny.

Week 2, I got bored. Like, really bored, like when you're a kid and it's raining. I cleaned the kitchen. I fixed a chair. I called my sister, and she thought somebody had died.

Week 3 was actually nice. I slept better. I read a whole book about boats, and I don't even like boats.

Week 4, I missed people. Not the posts or the fights, just the small stuff. My cousin had a new haircut, and I found out from my grandma.

So I'm back, but with rules. No phone in bed, no phone at lunch, and I only follow people I'd say hi to on the street. It's been two weeks and I've already broken the bed rule, but only twice. Ok, three times.`],
  ['ai', 'Can someone tell if my essay sounds like AI?', `
So my teacher gave me a zero because some website said my essay was "92% AI." I wrote it myself!! I was up till 2 a.m. with my notes. What do I do?

quietkat: Ugh, that sucks. Those checkers get it wrong a lot. Do you have old versions of the file? Most writing apps save the history.

Omg, I didn't think of that. Yeah, it's all there. You can see me writing the same line six times lol

quietkat: Perfect. Show that to your teacher. Be polite, don't go in angry.

mr_dobbs_teaches: Teacher here. Kat's right. I don't trust those sites either. If a student can sit with me for five minutes and explain their ideas, that's good enough for me. Offer to do that.

drumsolo: just make a few spelling mistakes next time, robots never do that

mr_dobbs_teaches: Please don't.

UPDATE: I showed her the file and we talked for ten minutes. She said sorry and gave me a B. A real, human B. I should've had an A, but the ending was kinda bad, she's not wrong.

quietkat: Yesss! Happy for you.

drumsolo: proud of you, robot`],
  ['curiosities', 'My grandma\'s rice trick actually works??', `
Ok so my grandma has this thing with onions. She puts a piece of bread in her mouth when she cuts them. Says it stops you from crying. My whole life I thought she was messing with me.

Yesterday I tried it. I cut four onions. Zero tears.

labcoat_lu: Could be the bread, but it could also be a sharp knife or a fresh onion. When you cut an onion, it lets out a gas that hurts your eyes. If you breathe through your mouth, maybe less of it gets up there. Nobody's proved it, as far as I know.

So I should test it?

labcoat_lu: Yes! Two onions with bread, two without. Same knife, same kitchen.

UPDATE: Did it. With bread: no tears. Without bread: I cried like a baby. My roommate came in and asked who died.

labcoat_lu: Love it. Now do it ten more times, that's how science works.

I'm out of onions. And bread. I ate the bread.

labcoat_lu: Every good study ends this way.

Also my title says rice because grandma has a rice trick too, but I'll save that for next week. She says hi, btw. She says she told me so.`],
  ['travel', 'I got lost and now I have 14 new cousins', `
This happened two years ago and I still think about it.

I was in a small town in the south, looking for my hotel. My phone was dead, my map was wet, and it was getting dark. I knocked on a door to ask for help. A big guy opened it, looked at my bag, looked at my face and yelled something into the house. Suddenly there were like fifteen people at the door.

It was somebody's birthday. I tried to say "hotel." They heard "hungry," I guess, cuz two minutes later I had a plate in my hands.

I don't speak their language. They didn't speak mine. We talked for five hours. I don't know how to explain it. There was a lot of pointing. An uncle showed me his knee operation. A little girl drew me as a horse.

At midnight the big guy drove me to my hotel. It was one street away. ONE STREET. I'd walked past it three times.

We still send each other photos every Christmas. Last year they sent me a picture of the horse drawing. They put it in a frame, and it's in their living room.

So yeah. Charge your phone, be safe, all that. But also, get a little lost sometimes.`],
  ['tech', 'Why does every app want to be a different app?', `
Can we talk about this? Because I'm losing it.

My bank app has games now. My running app has a chat. The app I use to order pizza asked me to "share my story." What story? I'm hungry. That's the story.

Yesterday I opened a flashlight app. A FLASHLIGHT. It wanted my location, my contacts and a monthly plan. It's a light. It's got one job.

I get why they do it. More time in the app means more money, I'm not dumb. But nobody opens their bank app for fun. If I'm in there, something's either really good or really bad, and either way I don't wanna play a game about fruit.

Remember when apps did one thing? You opened it, you did the thing, you closed it. It was beautiful.

pixelpaul: my fridge asked me to give it stars
Stars for what?? The fridge?
pixelpaul: the experience of the fridge
lil_bento: Dev here. We don't want this either, I swear. There's a meeting, somebody says "what if we add a chat," and that's the end of your week.
pixelpaul: so what do you do
lil_bento: We add the chat, Paul.`],
  ['ai', 'Talked to a customer service bot for 40 minutes', `
I want to share my pain. I bought a chair online, and they sent me a box with two left arms. No right arm. I open the chat on their site.

Bot: Hi! I'm Sunny! How can I make your day better?
Me: My chair came with two left arms.
Bot: I'm happy to hear you love your chair!
Me: I don't. It's got two left arms.
Bot: I'm sorry about your arm. If this is an emergency, please call a doctor.
Me: No, the CHAIR'S arm.
Bot: Great! I found 48 chairs for you.

This went on for 40 minutes. I tried short sentences. I tried just writing "human." Sunny said, "I'm almost human! What can I do for you?" I'm not gonna lie, I laughed.

In the end I typed "I want to buy ten more chairs," and guess what, a real person showed up in like five seconds. Super nice lady named Joan. She fixed the whole thing in two minutes and sent me a new arm.

So that's the trick, folks. Don't tell them you've got a problem. Tell them you've got money.

The arm came today, btw.

It's a left one.`],
  ['curiosities', 'Do fish know they\'re wet?', `
It's 1 a.m. and I can't sleep. Do fish know they're wet?

deepthoughts_dee: Do you know you're in air?

Well, yeah. When it's windy.

deepthoughts_dee: So maybe they know when the water moves. Fish have a line along the side of their body that feels movement in the water. That's how a big group can turn all at once and not crash.

Whoa, ok. So they feel water moving but maybe not "wet."

carl_the_plumber: "Wet" only makes sense if you can also be dry. A fish has never been dry. Well, once. And it didn't get to tell anybody about it.

That got dark fast, Carl.

carl_the_plumber: it's 1 a.m., what did you expect

deepthoughts_dee: He's right tho. You can't notice a thing if it never changes. You don't hear your fridge until it stops.

omg my fridge just stopped

carl_the_plumber: call me in the morning

Ok but now I can't stop thinking about it. What's MY water? Like, what's all around me all the time that I don't notice?

deepthoughts_dee: Ads.

carl_the_plumber: your phone, at 1 a.m.

...good night, everyone.

carl_the_plumber: Night. Drink some water. Tell it I said hi`],
  ['travel', 'Honest review of a "5-star jungle experience"', `
2 out of 5 stars, and both stars are for the monkey

The website said "luxury cabin in the heart of the jungle." Ok, so the jungle part was true. The jungle was everywhere. It was in the shower. It was in my shoes.

"Luxury" is a strong word. The bed was fine, but the door didn't close all the way, and on the first night something walked in, looked around and left. I don't know what it was. I didn't ask.

"Fast wifi." I sent my mom one photo on Tuesday. She got it on Friday, and I was already home.

"Local guide with 20 years of experience." His name was Rob, he was great, but he was also 24, so I have questions.

Now the good part. There's a monkey that comes at breakfast. She doesn't steal, she trades. She took my sunglasses, sat down and looked at my banana. I gave her the banana, and she gave me back the glasses. Then she took my friend's hat and looked at the pancakes. That's not an animal, that's a business.

Food was good. Staff was super sweet. Would I go back? If the monkey gets a raise, sure.

Reply from the owner: Thank you for your kind words! The door is fixed. Rob started when he was four, lol, his dad's the old guide. The monkey says hi and asks if you still have the hat.`],
  ['tech', 'My smart home is not that smart', `
I've got a voice assistant in every room. Lights, music, heat, coffee, you name it. My wife told me it was a bad idea. Friends, my wife was right.

It started small. I'd say "turn off the lights," and it'd say "playing Night Flights." I don't know what that is, but it's nine hours long and it's all airplanes.

Then my kid found out that she can talk to it from her bedroom. So now, at dinner, the living room says in this calm voice, "Dad smells." And I can't prove who did it, cuz the house won't tell me. It's on her side.

Last Friday the internet went down for the whole evening. You wanna know what a smart home does with no internet? Nothing. It does nothing. I couldn't turn on the lamp. I own a lamp that I can't turn on. We ate cold pasta in the dark, next to a coffee machine that was "looking for the server."

And you know what? It was kinda nice. We found some candles. We told ghost stories. The kid laughed so hard that milk came out of her nose.

When it all came back at 10, every single light turned on at once, the music started, and that calm voice said, "Welcome home."

We'd been home the whole time. We screamed. All three of us.

I bought a normal lamp on Saturday. It's got a button. I love it so much.`],
  ['ai', 'AMA: I teach computers to understand jokes', `
Hi! I work with a small team that tests how well AI gets humor. It's a weird job and my parents still think I fix printers. Ask me anything!

toastedbagel: Can it be funny on purpose?
Sometimes! It's good with puns, bc those are about words that sound the same. It's worse when you need to know the person. The best jokes come from stuff you've lived through together, and it wasn't there.

rainy_ray: What's the hardest kind of joke for it?
When someone says the opposite of what they mean. If it's raining on your wedding and I say, "Oh, perfect weather," you get it right away. The computer has to know that people like sun at weddings, that I can see the rain, and that I'm not a farmer.

rainy_ray: what if you are a farmer
Then we have a real problem, Ray.

mimi_reads: Do you ever laugh at work?
All the time, but mostly at the mistakes. We once asked for a joke about a cat, and it gave us this very sad story about a cat who moves away for work. No joke at the end. It just stops. We've got it up on the wall.

toastedbagel: tell us a joke then
Ok, but no pressure, right? I told a joke to a computer today.
toastedbagel: and?
It said, "That's hilarious!" and then asked me to explain it.
toastedbagel: that's just my husband
mimi_reads: LOL`],
  ['travel', 'We tried to do 6 cities in 7 days. Don\'t.', `
My best friend and I had one week off and a really bad idea. Six cities. We made a spreadsheet. It had colors. We were so proud of that thing.

Day 1: Great. Saw everything, ate everything, walked 30,000 steps. We were kings.

Day 2: New city. My feet hurt. We saw a very famous church, and all I remember is that it had chairs.

Day 3: We had a fight about a sandwich. I can't even tell you what it was about. The sandwich was fine.

Day 4: Woke up and had no clue where we were. Like, I had to look at the soap in the bathroom, because it had the hotel's name on it.

Day 5: The train was late, so we missed the next one, so we missed the boat, so the whole spreadsheet was toast. We sat on the steps outside the station and didn't say a word for ten minutes. Then she said, "What if we just... stay?"

So we stayed. Nobody goes to this town. There's one square, one fountain and one really old dog. We drank coffee for three hours. We learned the waiter's name. We took a nap in a park, in the middle of the day, like cats. It was the best part of the whole trip, and it wasn't even on the list.

We never made it to city number six. I hear it's lovely.

So here's my advice, for free: pick two places. Maybe three. Leave some empty space in your plan, since that's where the good stuff happens. And if your friend wants to make a spreadsheet, take the laptop and throw it in the sea.

(Jess, if you're reading this, I love you. The colors were beautiful.)`],
  ['curiosities', 'I tried to learn to juggle in one month', `
I'm 41, I've got bad knees, and I drop my keys every day. So of course I decided to learn to juggle. Here's how it went, in case you're thinking about it too.

First thing: don't start with balls. They roll. I spent the first day under my couch. Use socks, or small bags of rice. When they fall, they stay there and think about what they did.

Second thing: stand in front of your bed. You're gonna drop them like 5,000 times, and your back will thank you.

Everybody thinks the hard part is the catching. It's not. It's the throwing. If you throw it to the same spot every time, your hands figure out the rest. I read that on some forum, and I thought, yeah right. Then one night, around week two, I stopped looking at my hands and it just worked. I did six in a row. I yelled so loud that my neighbor texted me to ask if I was ok.

There's a real thing going on here, btw. When you practice a new skill, your brain actually changes a bit, even when you're old. Researchers have seen it in people learning exactly this. So it's not only for kids, and you don't need talent. You need ten minutes a day and a room with nothing that breaks. (RIP, blue lamp.)

By day 30 I could keep three going for about a minute. I did it at my niece's birthday party. I was so ready for this. I had the music and everything.

She watched me for ten seconds and said, "Can you do it with knives?"

Tough crowd. Anyway, I'm learning with four now. Not knives. Not yet.`],
  ['tech', 'I quit my job to make an app. Nobody came.', `
This isn't one of those "how I got rich" posts. Kinda the opposite. But I wish I'd read something like this two years ago, so here we go.

I had an idea for an app that reminds you to water your plants. You take a photo, it tells you what the plant is and when it needs water. My friends all said, "Omg, I'd totally use that." So I quit my job. Eight months, alone, in my kitchen. I made it perfect. The little drops of water moved. There was a sound when you finished. I spent two weeks on that sound.

Launch day came. I pressed the button, made some tea and waited.

Eleven people. One of them was my mom, and she signed up twice.

What went wrong? I never asked anyone the right question. "Would you use this?" is useless, because people are nice, and nice people say yes. I should've asked, "What did you do the last time your plant died?" You know what they do? They buy another plant. That's it. A new plant costs less than my app.

I was a mess for about a month, ngl. Then a lady who runs a small flower shop sent me an email. She didn't care about the photo thing at all. She wanted the reminders, for her customers, with the shop's name on them. She asked how much. Nobody had ever asked me how much!

So now I make that. It's boring. There are no little drops. I have 60 shops, I pay my rent, and I took a real weekend off in June.

My takeaway? Talk to people before you build, not after. Ask what they did, not what they'd do. And please, don't spend two weeks on a sound.

(It was a really good sound tho.)`],
  ['ai', 'My company replaced our meetings with an AI and it got weird', `
Throwaway account, cuz my boss is on here.

Ok so, about three months ago, our manager got super into this AI tool that joins your calls and takes notes. Cool, right? No more "who's writing this down?" After every meeting we'd get a nice clean summary with a list of tasks. I was a fan. I really was.

Then people started skipping. Why show up if you can just read the summary? First it was one guy. Then half the team. They'd send their own AI to listen for them. You see where this is going.

Two weeks ago I joined our Monday call, and I was the only human there. Me and six little boxes that said "Notetaker." I said hi. Nobody said hi. I didn't know what to do, so I talked about my weekend for a bit. I told them about my kid's soccer game. I said I was kinda worried about my dad, and that I wasn't sleeping much.

An hour later, everybody got the summary. "The team discussed soccer. Action item: Everyone to check on Dan's father. Dan needs sleep."

I wanted to hide under my desk. I was already writing "sorry, ignore that" when the messages started. Marcy from sales asked how my dad was. A guy I'd never talked to told me that his father had the same thing last year, and he gave me his number. My boss told me to take Friday off.

And on the next Monday, everyone showed up. Real faces. Nobody planned it, nobody said a word about it. We talked for ten minutes before we even got to work.

We still use the tool. It's great for tasks, dates, all the boring stuff. But we have one new rule: if you can't come, you can't send a box. You just tell us you can't come.

Dad's doing better, btw. The action item is done.`],
  ['curiosities', 'We found a letter in the wall and the internet solved it', `
Long post, sorry. There's a TLDR at the end.

So my girlfriend and I are fixing up this old house. Last month we took down a wall in the kitchen, and there was a glass jar behind it. In the jar there was a letter. No name, no date. It said, "If you're reading this, the soup was never my recipe. Please don't tell Ruth."

That's it. That's the whole letter. We lost our minds.

I posted a photo online, and it kinda went viral. Within a day there were 900 comments. One person looked at the paper and said it was from the 1960s. Another one said the handwriting looked like a man's, then somebody else said you can't really tell that from handwriting, and they fought about it for like three hours. Classic.

Then this retired librarian showed up. She lives about an hour from us. She said, "Give me the name of the street." The next day she sent me a page from an old local newspaper. A soup contest! The winner was a guy who used to live in our house, Walter somebody. He won five years in a row. And who came in second, all five times? Yep. Ruth. His sister.

Turns out Ruth's daughter still lives in town. We were nervous about calling her, cuz, you know, he asked us not to tell. But she's 78 and she laughed so hard she had to put the phone down. She said, "Honey, Mom always knew. It was her soup."

Ruth knew the whole time! She never said a thing. She just let him win, and then she'd bring it up with a little smile every Christmas: "Great soup, Walter."

We got the recipe, btw. It's really good. There's a ton of garlic.

TLDR: man steals sister's soup, hides the truth in a wall, sister knew all along. We're putting the jar back with a new letter in it. No, I'm not telling you what it says.`],
]

/** Gíria, abreviação e palavra fora do dicionário: mesmo formato do complemento, sem sobrepor sentido que já existe. */
export const SLANG = `
gotta=tenho de, preciso (got to);gonna=vou, vai (going to);wanna=quero, quer (want to);kinda=meio, mais ou menos (kind of);cuz=porque (because);bc=porque (because);tho=mas, porém (though), no fim da frase;yep=sim, isso;nooo=nãããão;yesss=siiim;
btw=aliás (by the way);lol=risos, kkk;omg=meu Deus (oh my God);tbh=para ser sincero (to be honest);ngl=não vou mentir (not gonna lie);idk=não sei (I don't know);idc=não me importa (I don't care);imo=na minha opinião (in my opinion);
rn=agora mesmo (right now);thx=valeu, obrigado (thanks);til=hoje aprendi (today I learned);tldr=resumo de um texto longo (too long, didn't read);ama=me perguntem qualquer coisa (ask me anything);rip=descanse em paz;ai=inteligência artificial, IA;
hey=oi, ei;hi=oi;haha=kkk;yay=eba;whoa=uau, nossa;min=minutos;pics=fotos (pictures);dev=quem programa (developer);wifi=internet sem fio;hon=querido, querida (honey);auntie=titia, tia;grandma=vó, avó;buddy=amigão;folks=pessoal, gente;
weird=estranho, esquisito;super=super, muito;amazing=incrível;dumb=bobo, burro;freaking=perdendo a calma (freaking out);sucks=é péssimo, é um saco;rookie=de principiante;mad=bravo, com raiva;hilarious=hilário;silly=bobo;
throwaway=descartável, conta criada só para um post;takeaway=lição que fica;unpopular=impopular, de que pouca gente gosta;ton=tonelada, um monte (a ton of);toast=torrada, ou perdido, arruinado;tough=duro, difícil de agradar;rough=difícil, áspero;
literally=literalmente;honestly=sinceramente;totally=totalmente;smart=inteligente, esperto;dear=querido, prezado;classic=clássico, típico;cute=fofo;scare=assustar;scream=gritar;yell=gritar;steal=roubar;crash=bater, colidir;remind=lembrar alguém;
duck=pato;omelet=omelete;octopus=polvo;couch=sofá;yawn=bocejar, bocejo;earbuds=fones de ouvido pequenos;headphones=fones de ouvido;chips=batatas fritas de saquinho;freezing=congelando, gelado;berry=tipo de fruta pequena, baga;strawberry=morango;
grape=uva;watermelon=melancia;ovary=ovário;abroad=no exterior, para o exterior;haircut=corte de cabelo;essay=redação, trabalho escrito;till=até;checkers=programas que conferem;b=B, nota boa, abaixo de A;should've=deveria ter (should have);tears=lágrimas;
roommate=quem divide a casa com você;location=localização;bot=robô de conversa;5-star=cinco estrelas;jungle=selva;monkey=macaco;luxury=luxo, de luxo;sunglasses=óculos de sol;assistant=assistente;it'd=ele, ela + would (it would);airplane=avião;
humor=humor;pun=trocadilho;spreadsheet=planilha;juggle=fazer malabarismo;talent=talento;useless=inútil;summary=resumo;notetaker=quem faz anotações;1960s=anos 60;garlic=alho;viral=viral`

/** `day` é o dia mínimo do texto: de dois em dois, a partir do 25. */
export const casual: CasualText[] = T.map(([topic, title, text], i) => ({
  id: `casual-${i + 1}`, day: 25 + i * 2, kind: 'daily', topic, title, paragraphs: text.trim().split(/\n+/), source: null, questions: [],
}))
