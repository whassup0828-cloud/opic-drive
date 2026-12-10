// OPIc 연습 데이터
// type: desc(묘사) / routine(습관·루틴) / past(과거 경험) / compare(비교·변화) / roleplay(롤플레이) / issue(사회 이슈)
// 새 문제를 추가하려면 아래 형식 그대로 한 덩어리를 복사해서 내용만 바꾸면 됩니다.
window.OPIC_DATA = [
  {
    id: "intro-1", cat: "자기소개", type: "desc",
    ko: "자기소개를 해 주세요.",
    q: "Let's start the interview now. Tell me a little bit about yourself.",
    a: "Sure, I'd be happy to. My name is Min-su, and I'm in my mid-thirties. I work for a mid-sized company in Seoul, and I'm in charge of planning and managing projects. My job is pretty demanding, so I'm usually busy on weekdays. I commute by car, and it takes about forty minutes each way. These days, I'm using that time to study English, because I want to get a good score on this test. In my free time, I like watching movies and taking walks in the park near my place. I'm kind of an outgoing person, so I enjoy meeting new people too. Anyway, that's a little bit about me.",
    exp: [
      ["I'm in charge of ~", "나는 ~을 담당하고 있어요"],
      ["My job is pretty demanding.", "제 일은 꽤 힘든 편이에요"],
      ["It takes about forty minutes each way.", "편도로 40분 정도 걸려요"],
      ["Anyway, that's a little bit about me.", "아무튼, 저는 이런 사람이에요"]
    ]
  },
  {
    id: "home-1", cat: "집", type: "desc",
    ko: "당신이 사는 집을 묘사해 주세요. 방은 몇 개이고 어떻게 생겼나요?",
    q: "You indicated in the survey that you live in an apartment. Describe your home to me. What does it look like? How many rooms are there?",
    a: "Well, I live in an apartment on the fifteenth floor of a high-rise building. It's not that big, but it's really cozy. There are three bedrooms, two bathrooms, a living room, and a kitchen. My favorite place is definitely the living room. It has a huge window, so I get a lot of sunlight during the day. There's a comfy sofa and a big TV, so I usually relax there after work. The kitchen is right next to the living room, and it's pretty modern. Overall, I'm really satisfied with my place, because it's the only place where I can truly rest.",
    exp: [
      ["It's not that big, but it's really cozy.", "그렇게 크진 않지만 정말 아늑해요"],
      ["My favorite place is definitely ~", "제가 가장 좋아하는 곳은 단연 ~예요"],
      ["I get a lot of sunlight.", "햇빛이 잘 들어와요"],
      ["Overall, I'm really satisfied with ~", "전반적으로 ~에 정말 만족해요"]
    ]
  },
  {
    id: "home-2", cat: "집", type: "compare",
    ko: "어릴 때 살던 집과 지금 집을 비교해 주세요. 무엇이 달라졌나요?",
    q: "Compare the home you lived in when you were a child to the home you live in now. What are some similarities and differences?",
    a: "Okay, let me compare them. When I was a kid, I lived in a small house with a yard in my hometown. It was pretty old, and it got really cold in the winter. But I loved the yard, because I could play outside with my dog all day. Now, I live in an apartment in the city. It's much more convenient, because it has everything I need, like a parking lot, an elevator, and a convenience store right downstairs. On the other hand, I don't really know my neighbors these days. Back then, everyone in the neighborhood knew each other. So, I'd say my home now is more comfortable, but I sometimes miss the warm feeling of my old house.",
    exp: [
      ["When I was a kid, ~", "어릴 때는 ~"],
      ["It's much more convenient.", "훨씬 더 편리해요"],
      ["On the other hand, ~", "반면에 ~"],
      ["Back then, ~", "그 당시에는 ~"],
      ["I sometimes miss ~", "가끔 ~이 그리워요"]
    ]
  },
  {
    id: "home-3", cat: "집", type: "routine",
    ko: "집에서 주로 하는 집안일과 담당하는 일을 말해 주세요.",
    q: "Tell me about the household chores you do at home. Who does what in your family?",
    a: "Well, in my family, we split the chores pretty evenly. I'm usually in charge of doing the dishes and taking out the trash. I do the dishes right after dinner, because I hate seeing a pile of dirty dishes in the sink. On weekends, I also vacuum the whole house and do the laundry. My wife mostly does the cooking, because she's a much better cook than me, honestly. And we separate the recycling together every Sunday night. It can be a little annoying, but doing chores together actually helps us spend more time with each other.",
    exp: [
      ["We split the chores pretty evenly.", "집안일을 꽤 공평하게 나눠요"],
      ["do the dishes / take out the trash", "설거지하다 / 쓰레기를 버리다"],
      ["a pile of dirty dishes", "쌓인 설거지"],
      ["separate the recycling", "분리수거를 하다"]
    ]
  },
  {
    id: "neighbor-1", cat: "동네", type: "desc",
    ko: "당신이 사는 동네를 묘사해 주세요.",
    q: "Tell me about your neighborhood. What does it look like? What can you find there?",
    a: "Sure. My neighborhood is a residential area on the outskirts of Seoul. It's pretty quiet and peaceful, so it's a great place to live. There are lots of apartment complexes, and there's a big park right in the middle of the neighborhood. People often go jogging or walk their dogs there. Near the subway station, there are a bunch of restaurants, cafes, and a big supermarket, so it's really convenient. The best thing about my neighborhood is that it has a lot of trees, so the air is pretty fresh. Overall, I really like living here.",
    exp: [
      ["a residential area on the outskirts of ~", "~ 외곽의 주거 지역"],
      ["apartment complexes", "아파트 단지"],
      ["a bunch of ~", "많은 ~"],
      ["The best thing about ~ is that ~", "~의 가장 좋은 점은 ~라는 거예요"]
    ]
  },
  {
    id: "neighbor-2", cat: "동네", type: "past",
    ko: "동네에서 있었던 기억에 남는 일을 말해 주세요.",
    q: "Tell me about a memorable experience you had in your neighborhood. What happened, and why was it memorable?",
    a: "Let me think. Oh, I remember one thing. About two years ago, there was a huge snowstorm in my area. It snowed all night, and the next morning, everything was completely covered in snow. Cars couldn't move at all, so nobody could go to work. Then, something interesting happened. All the neighbors came out with shovels and started clearing the snow together. Some kids made a giant snowman, and one of my neighbors even brought out hot coffee for everyone. It was the first time I talked to so many of my neighbors. That's why it was really memorable. I felt like I was part of a real community.",
    exp: [
      ["Let me think. Oh, I remember one thing.", "생각해 볼게요. 아, 하나 기억나요"],
      ["everything was completely covered in snow", "모든 게 눈으로 완전히 덮였어요"],
      ["Then, something interesting happened.", "그때 재미있는 일이 일어났어요"],
      ["That's why it was really memorable.", "그래서 정말 기억에 남아요"]
    ]
  },
  {
    id: "movie-1", cat: "영화보기", type: "desc",
    ko: "좋아하는 영화 장르와 그 이유를 말해 주세요.",
    q: "You indicated that you like to watch movies. What kind of movies do you like to watch? Why do you like them?",
    a: "Well, I like all kinds of movies, but my favorite genre is definitely action. I love action movies because they're so exciting and they help me relieve stress. After a long day at work, I just want to sit back and watch something fun without thinking too much. The special effects are amazing these days, so I usually go to the theater to watch them on a big screen. I also like romantic comedies sometimes, especially when I'm with my wife. But if I had to pick one, I'd say action movies are my favorite.",
    exp: [
      ["my favorite genre is definitely ~", "제가 가장 좋아하는 장르는 단연 ~예요"],
      ["help me relieve stress", "스트레스를 푸는 데 도움이 돼요"],
      ["sit back and watch something", "편하게 앉아서 뭔가를 보다"],
      ["If I had to pick one, I'd say ~", "하나만 고르라면 ~라고 할게요"]
    ]
  },
  {
    id: "movie-2", cat: "영화보기", type: "routine",
    ko: "영화 보러 갈 때 보통 무엇을 하나요? 영화 보기 전후의 루틴을 말해 주세요.",
    q: "Describe your routine when you go to the movies. What do you do before and after the movie?",
    a: "Okay. First, I usually check the movie reviews online to choose what to watch. Then, I book the tickets in advance on an app, because good seats sell out fast, especially on weekends. On the day of the movie, I get to the theater about twenty minutes early. I always buy a large popcorn and a soda. I know it's kind of expensive, but a movie without popcorn just isn't the same. After the movie, I usually grab dinner with whoever I went with, and we talk about the movie. We share our favorite scenes and sometimes argue about the ending. That's pretty much my routine.",
    exp: [
      ["book the tickets in advance", "표를 미리 예매하다"],
      ["sell out fast", "빨리 매진되다"],
      ["~ just isn't the same", "~ 없으면 그 맛이 안 나요"],
      ["grab dinner", "저녁을 간단히 먹다"],
      ["That's pretty much my routine.", "제 루틴은 대충 이래요"]
    ]
  },
  {
    id: "movie-3", cat: "영화보기", type: "past",
    ko: "가장 기억에 남는 영화를 본 경험을 말해 주세요.",
    q: "Tell me about the most memorable movie you've seen. What was it about, and why was it so memorable?",
    a: "The most memorable movie I've ever seen was a disaster movie about a huge earthquake. I watched it with my friends at an IMAX theater a few years ago. The story was about a father trying to save his family after the city was destroyed. The special effects were so realistic that I felt like I was actually there. But what made it really memorable was the story. At the end, the father risked his life to save his daughter, and honestly, I almost cried. After the movie, I called my parents just to say hi. It made me realize how important my family is.",
    exp: [
      ["The most memorable ~ I've ever seen was ~", "제가 본 것 중 가장 기억에 남는 ~는 ~였어요"],
      ["so realistic that I felt like I was actually there", "너무 사실적이어서 실제로 거기 있는 것 같았어요"],
      ["What made it really memorable was ~", "정말 기억에 남게 한 건 ~였어요"],
      ["It made me realize ~", "그것 덕분에 ~를 깨달았어요"]
    ]
  },
  {
    id: "music-1", cat: "음악감상", type: "desc",
    ko: "좋아하는 음악 장르나 가수를 말해 주세요.",
    q: "You indicated that you enjoy listening to music. What kind of music do you like? Who are your favorite singers or composers?",
    a: "I listen to all kinds of music, but I'm really into pop and indie music these days. My favorite singer is a Korean indie band. Their songs are calm and their lyrics are really meaningful. When I listen to their music, I feel like I'm being comforted. I also like upbeat pop songs, especially when I'm driving or working out. They give me a lot of energy. I usually listen to music on a streaming app, and I make my own playlists for different moods. Music is a big part of my daily life.",
    exp: [
      ["I'm really into ~ these days.", "요즘 ~에 푹 빠져 있어요"],
      ["Their lyrics are really meaningful.", "가사가 정말 의미 있어요"],
      ["upbeat songs", "신나는 노래"],
      ["~ is a big part of my daily life.", "~는 제 일상의 큰 부분이에요"]
    ]
  },
  {
    id: "music-2", cat: "음악감상", type: "compare",
    ko: "처음 음악을 좋아하게 된 때와 지금 음악 취향이 어떻게 달라졌나요?",
    q: "How has your taste in music changed over the years? What kind of music did you listen to in the past, and what do you listen to now?",
    a: "My taste in music has changed a lot over the years. When I was a teenager, I was really into K-pop idol groups. I bought all their albums and memorized every dance move. In my twenties, I started listening to hip-hop, because I liked the strong beats and honest lyrics. But these days, I prefer calm music like indie or acoustic songs. I think it's because my life is so busy and stressful now, so I need something relaxing. Also, the way I listen to music has changed. In the past, I used CDs or MP3 players, but now I just stream everything on my phone.",
    exp: [
      ["My taste in ~ has changed a lot.", "제 ~ 취향이 많이 변했어요"],
      ["In my twenties, ~", "20대에는 ~"],
      ["These days, I prefer ~", "요즘은 ~를 더 좋아해요"],
      ["I think it's because ~", "~ 때문인 것 같아요"]
    ]
  },
  {
    id: "park-1", cat: "공원가기", type: "desc",
    ko: "자주 가는 공원을 묘사해 주세요.",
    q: "You indicated that you go to parks. Describe one of the parks you often go to. What does it look like?",
    a: "There's a big park about ten minutes from my house, and I go there almost every weekend. In the middle of the park, there's a large lake, and there's a walking trail all around it. The trail is lined with cherry trees, so it's absolutely beautiful in the spring. There's also a playground for kids, some basketball courts, and lots of benches where people can sit and relax. On weekends, it gets pretty crowded with families and people walking their dogs. I usually take a walk around the lake and then sit on a bench with a cup of coffee. It's my favorite place to clear my head.",
    exp: [
      ["almost every weekend", "거의 매주 주말"],
      ["The trail is lined with cherry trees.", "산책로를 따라 벚나무가 줄지어 있어요"],
      ["It gets pretty crowded.", "꽤 붐벼요"],
      ["clear my head", "머리를 식히다"]
    ]
  },
  {
    id: "park-2", cat: "공원가기", type: "past",
    ko: "공원에서 있었던 기억에 남는 경험을 말해 주세요.",
    q: "Tell me about a memorable or unexpected experience you had at a park.",
    a: "I have one funny story. Last spring, I went to the park near my house to have a picnic with my family. We brought sandwiches, fruit, and some drinks. Everything was perfect at first. But then, out of nowhere, it started pouring rain. The weather forecast said it would be sunny all day, so we didn't bring an umbrella. We had to run to a small shelter, and all our food got soaked. At first, we were really upset, but then we just started laughing because it was so ridiculous. We ended up eating soggy sandwiches under the shelter. Now, it's one of our favorite family memories.",
    exp: [
      ["out of nowhere", "갑자기, 난데없이"],
      ["It started pouring rain.", "비가 쏟아지기 시작했어요"],
      ["got soaked", "흠뻑 젖었어요"],
      ["We ended up ~ing", "결국 ~하게 됐어요"]
    ]
  },
  {
    id: "travel-1", cat: "해외여행", type: "desc",
    ko: "가 본 나라 중 하나를 묘사해 주세요. 어떤 곳이었나요?",
    q: "You indicated that you have traveled overseas. Tell me about one of the countries you have visited. What was it like?",
    a: "A few years ago, I traveled to Japan with my friends. We went to Osaka and Kyoto for five days. Osaka was a really lively city, full of street food and bright lights. We ate takoyaki and ramen almost every day, and the food was amazing. Kyoto was totally different. It was calm and traditional, with lots of old temples and beautiful gardens. We rented traditional clothes and walked around the old streets, which was really fun. The people were super friendly and polite, and the streets were very clean. It was one of the best trips I've ever had, and I definitely want to go back someday.",
    exp: [
      ["a really lively city", "정말 활기찬 도시"],
      ["~ was totally different.", "~는 완전히 달랐어요"],
      ["It was one of the best trips I've ever had.", "제가 해 본 최고의 여행 중 하나였어요"],
      ["I definitely want to go back someday.", "언젠가 꼭 다시 가고 싶어요"]
    ]
  },
  {
    id: "travel-2", cat: "해외여행", type: "routine",
    ko: "해외여행을 가기 전에 보통 어떻게 준비하나요?",
    q: "What do you usually do to prepare for a trip abroad? Tell me about your preparation process step by step.",
    a: "I'm a planner, so I prepare pretty carefully before a trip. First, I decide where to go and check flight prices on a few different websites. Once I book the flight, I look for a hotel that's close to public transportation. Then, I make a rough schedule for each day, including famous places and good restaurants. A few days before I leave, I exchange some money and buy a travel insurance plan. I also get a local SIM card or an eSIM so I can use the internet. The night before the trip, I pack my bag and double-check my passport. That way, I can enjoy my trip without worrying.",
    exp: [
      ["I'm a planner.", "저는 계획형 인간이에요"],
      ["Once I book the flight, ~", "비행기를 예약하고 나면 ~"],
      ["make a rough schedule", "대략적인 일정을 짜다"],
      ["double-check my passport", "여권을 한 번 더 확인하다"],
      ["That way, ~", "그렇게 하면 ~"]
    ]
  },
  {
    id: "travel-3", cat: "해외여행", type: "past",
    ko: "여행 중 겪었던 문제나 예상치 못한 일을 말해 주세요.",
    q: "Tell me about a problem or unexpected situation you experienced while traveling. What happened, and how did you deal with it?",
    a: "Oh, I'll never forget this. When I was traveling in Europe, my flight to Paris got canceled at the last minute because of a storm. I was stuck at the airport in Rome, and I had a hotel booked in Paris for that night. At first, I totally panicked. But I tried to stay calm and went to the airline counter. There was a really long line, so I waited for almost two hours. Finally, they put me on a flight the next morning and gave me a free hotel room near the airport. I also called my hotel in Paris and changed my reservation. It was really stressful, but I learned that it's important to stay calm and always have a plan B.",
    exp: [
      ["I'll never forget this.", "이건 절대 못 잊어요"],
      ["got canceled at the last minute", "막판에 취소됐어요"],
      ["I was stuck at ~", "~에 발이 묶였어요"],
      ["I tried to stay calm.", "침착하려고 노력했어요"],
      ["have a plan B", "대안을 마련해 두다"]
    ]
  },
  {
    id: "cafe-1", cat: "카페", type: "desc",
    ko: "자주 가는 카페를 묘사해 주세요.",
    q: "Describe a cafe or coffee shop you like to go to. Where is it, and what does it look like?",
    a: "There's a small cafe I really like near my office. It's on the first floor of an old building, just around the corner from the subway station. The inside has a warm and vintage feel, with wooden tables and soft lighting. They play calm jazz music, so it's a great place to read or think. My go-to drink there is an iced latte, and they also have amazing homemade cheesecake. The owner is really friendly and remembers my order, which makes me feel special. I usually go there during my lunch break or on weekend mornings.",
    exp: [
      ["just around the corner from ~", "~ 바로 근처에"],
      ["It has a warm and vintage feel.", "따뜻하고 빈티지한 분위기예요"],
      ["My go-to drink is ~", "제가 늘 마시는 음료는 ~예요"],
      ["during my lunch break", "점심시간에"]
    ]
  },
  {
    id: "walk-1", cat: "걷기·조깅", type: "routine",
    ko: "걷기나 조깅을 할 때 루틴을 말해 주세요. 언제, 어디서, 얼마나 하나요?",
    q: "You indicated that you go walking or jogging. Tell me about your routine. When and where do you usually go, and for how long?",
    a: "I try to go jogging at least three times a week. I usually go in the evening, around eight o'clock, after I finish dinner. I jog along the river near my house, because there's a nice trail and the view is great at night. Before I start, I always stretch for about five minutes so I don't get hurt. Then I put on my earphones, play some upbeat music, and jog for about forty minutes. After that, I walk slowly for ten minutes to cool down. When I get home, I take a shower and drink lots of water. It really helps me stay in shape and sleep better.",
    exp: [
      ["at least three times a week", "적어도 일주일에 세 번"],
      ["so I don't get hurt", "다치지 않도록"],
      ["cool down", "몸을 식히다, 정리운동하다"],
      ["stay in shape", "건강·몸매를 유지하다"]
    ]
  },
  {
    id: "shop-1", cat: "쇼핑", type: "compare",
    ko: "온라인 쇼핑과 매장 쇼핑을 비교해 주세요. 요즘 사람들은 어떻게 쇼핑하나요?",
    q: "How do people in your country usually shop these days? Compare shopping online with shopping in stores.",
    a: "These days, most people in Korea shop online, including me. Online shopping is super convenient, because you can buy almost anything with just a few taps on your phone. Also, delivery is really fast in Korea. If you order something at night, it often arrives the next morning. Plus, it's easy to compare prices and read reviews. On the other hand, shopping in stores has its own advantages. You can actually see and touch the products, and try clothes on before you buy them. So I usually buy daily necessities online, but I prefer going to stores for clothes and shoes.",
    exp: [
      ["with just a few taps on your phone", "휴대폰 몇 번만 누르면"],
      ["Plus, ~", "게다가 ~"],
      ["~ has its own advantages.", "~도 나름의 장점이 있어요"],
      ["daily necessities", "생활필수품"]
    ]
  },
  {
    id: "rp-1", cat: "롤플레이", type: "roleplay",
    ko: "[롤플레이] 친구와 영화를 보려고 합니다. 친구에게 전화해서 영화에 대해 질문 3~4개를 해 보세요.",
    q: "I'd like to give you a situation and ask you to act it out. You want to see a movie with your friend this weekend. Call your friend and ask three or four questions about the movie plans.",
    a: "Hey, Jenny! It's me. How are you doing? Listen, I was wondering if you want to see a movie with me this weekend. There's a new action movie that just came out, and the reviews are really good. Are you free on Saturday? If not, Sunday works for me too. What time is good for you? I was thinking of an evening show, maybe around seven. Oh, and which theater do you prefer? The one near your place or the one downtown? Also, do you want to grab dinner before the movie? Let me know, and I'll book the tickets. Talk to you soon!",
    exp: [
      ["I was wondering if you want to ~", "혹시 ~하고 싶은지 궁금했어"],
      ["Are you free on Saturday?", "토요일에 시간 돼?"],
      ["Sunday works for me too.", "나는 일요일도 괜찮아"],
      ["Let me know, and I'll ~", "알려 주면 내가 ~할게"]
    ]
  },
  {
    id: "rp-2", cat: "롤플레이", type: "roleplay",
    ko: "[롤플레이] 호텔에 예약하려고 합니다. 호텔에 전화해서 질문 3~4개를 해 보세요.",
    q: "You are planning a trip and want to stay at a hotel. Call the hotel and ask three or four questions to make a reservation.",
    a: "Hello, I'm calling to make a reservation. I'm planning to stay from the fifteenth to the eighteenth of next month, so that's three nights. First, do you have any rooms available for those dates? I'd like a double room with a nice view, if possible. Also, could you tell me how much it is per night? Does that include breakfast? And one more thing. Is there free parking at the hotel? I'm going to rent a car, so that's really important for me. Lastly, what time is check-in and check-out? Thank you so much for your help.",
    exp: [
      ["I'm calling to make a reservation.", "예약하려고 전화드렸어요"],
      ["Do you have any rooms available ~?", "~에 빈방 있나요?"],
      ["How much is it per night?", "1박에 얼마예요?"],
      ["Does that include breakfast?", "조식 포함인가요?"],
      ["And one more thing.", "그리고 하나 더요"]
    ]
  },
  {
    id: "rp-3", cat: "롤플레이", type: "roleplay",
    ko: "[롤플레이] 문제 상황: 예약한 호텔에 도착했는데 예약이 없다고 합니다. 직원에게 상황을 설명하고 대안 2~3가지를 제시하세요.",
    q: "I'm sorry, but there is a problem I need you to resolve. When you arrive at the hotel, the staff tells you there is no record of your reservation. Explain the situation and offer two or three alternatives.",
    a: "Excuse me, I think there's been a mistake. I booked a room here about a month ago through your website. I have the confirmation email right here on my phone. Let me show you. As you can see, it says a double room for three nights starting tonight. I've been traveling all day, and I'm really tired, so I need a room tonight. Could you check again, maybe under a different spelling of my name? If you really don't have a double room, I'd be okay with a different type of room, as long as it's at the same price. Or, could you recommend another hotel nearby and help me book it? Otherwise, I'd like to speak to the manager, please.",
    exp: [
      ["I think there's been a mistake.", "착오가 있는 것 같아요"],
      ["I have the confirmation email right here.", "확인 메일이 바로 여기 있어요"],
      ["as long as ~", "~하기만 하면"],
      ["Otherwise, I'd like to speak to the manager.", "그렇지 않으면 매니저와 이야기하고 싶어요"]
    ]
  },
  {
    id: "rp-4", cat: "롤플레이", type: "past",
    ko: "[롤플레이 후속] 예약이나 약속에 문제가 생겼던 실제 경험을 말해 주세요.",
    q: "Have you ever had a problem with a reservation or an appointment? Tell me what happened and how you solved the problem.",
    a: "Yes, I have. Last year, I made a reservation at a fancy restaurant for my wife's birthday. I booked it two weeks in advance because it's a really popular place. But when we got there, the staff said our reservation was for the next day. I was so embarrassed, because I was sure I had picked the right date. I checked my phone, and it turned out the app had made an error. Luckily, the manager was very understanding. He said they had one table left by the window, and he gave it to us. He even gave us a free dessert to apologize. In the end, it turned out to be a great night.",
    exp: [
      ["two weeks in advance", "2주 전에 미리"],
      ["It turned out ~", "알고 보니 ~였어요"],
      ["The manager was very understanding.", "매니저가 정말 이해심이 많았어요"],
      ["In the end, it turned out to be ~", "결국 ~한 결과가 됐어요"]
    ]
  },
  {
    id: "issue-1", cat: "사회 이슈", type: "issue",
    ko: "요즘 사람들이 쓰는 기술(스마트폰 등)의 변화와 그에 대한 걱정을 말해 주세요.",
    q: "Technology has changed a lot over the past few years. How has technology like smartphones changed people's lives? Are there any concerns about it?",
    a: "Technology has changed our lives in so many ways. Thanks to smartphones, we can do almost everything on the go, like banking, shopping, and even working. It saves a lot of time and makes life much more convenient. However, there are some concerns too. A lot of people, especially young people, are addicted to their phones. You can see people looking at their phones everywhere, even when they're having dinner with friends. Also, there are issues with personal information being leaked online. So I think technology is really helpful, but we need to use it wisely and set some limits for ourselves.",
    exp: [
      ["in so many ways", "정말 여러 면에서"],
      ["on the go", "이동 중에, 어디서든"],
      ["However, there are some concerns too.", "하지만 우려도 있어요"],
      ["be addicted to ~", "~에 중독되다"],
      ["use it wisely", "현명하게 사용하다"]
    ]
  },
  {
    id: "issue-2", cat: "사회 이슈", type: "issue",
    ko: "당신 나라 사람들이 건강을 위해 하는 일과, 과거와 비교해 어떻게 달라졌는지 말해 주세요.",
    q: "What do people in your country do to stay healthy? How is it different from the past?",
    a: "These days, Korean people care a lot about their health. Many people go to the gym, do yoga, or go hiking on weekends. Running crews are also really popular among young people. People also pay attention to what they eat. They try to eat less sugar and more vegetables, and a lot of people take vitamins every day. In the past, things were quite different. People were so focused on working hard that they didn't really have time to exercise. They thought being healthy just meant not being sick. But now, people think of health as part of their lifestyle. I think it's a really positive change.",
    exp: [
      ["care a lot about ~", "~에 관심이 많다"],
      ["pay attention to what they eat", "먹는 것에 신경을 쓰다"],
      ["In the past, things were quite different.", "예전에는 꽤 달랐어요"],
      ["I think it's a really positive change.", "정말 긍정적인 변화라고 생각해요"]
    ]
  }
];

// 어떤 주제에나 쓸 수 있는 OPIc 필러·연결 표현
window.OPIC_FILLERS = [
  ["Well, let me think about that for a second.", "음, 잠깐 생각해 볼게요"],
  ["That's a good question.", "좋은 질문이네요"],
  ["To be honest, ~", "솔직히 말하면 ~"],
  ["I'm not really sure, but I think ~", "잘은 모르겠지만 ~인 것 같아요"],
  ["What I mean is, ~", "제 말은 ~라는 거예요"],
  ["For example, ~", "예를 들면 ~"],
  ["The thing is, ~", "문제는 ~라는 거예요"],
  ["As far as I remember, ~", "제가 기억하기로는 ~"],
  ["I can't remember exactly, but ~", "정확히 기억은 안 나지만 ~"],
  ["Anyway, that's about it.", "아무튼, 대충 그래요"],
  ["That's all I can say about it.", "이 정도가 제가 말할 수 있는 전부예요"],
  ["It's hard to explain, but ~", "설명하기 어렵지만 ~"]
];
