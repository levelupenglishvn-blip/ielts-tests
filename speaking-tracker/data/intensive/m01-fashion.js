/* data/intensive/m01-fashion.js — Module 01 · Fashion. ACADEMIC CONTENT ONLY (no UI, no logic).
 * Source: "Ôn tập tổng quan/Module 1 - Fashion/Module 1 - Fashion.docx" (approved). Text is copied as written;
 * tests/verify_intensive_content.py checks every string below against the .docx.
 * **text** = bold in the source document. Audio: data/intensive/audio/m01/ (file names as written next to each model answer).
 * audioStatus 'pending_review': the recordings are waiting for the teacher's listening check — never shown as approved. */
window.LU_INTENSIVE.register({
  id: 'M01', no: '01', title: 'Fashion', docTitle: 'Module 1: Fashion',
  illustration: 'img/fashion-loafer.jpg',
  audioBase: 'data/intensive/audio/m01/', audioStatus: 'pending_review',

  overview: {
    heading: '1. Cách học module này',
    lead: 'Học theo từng câu: **tự nói trước, xem gợi ý sau, đọc bài mẫu cuối cùng.**',
    steps: [
      { label: 'Nói lần 1:', text: 'đọc câu hỏi và trả lời ngay. Chưa xem gợi ý.' },
      { label: 'Xem câu gợi ý:', text: 'tự trả lời từng câu gợi ý bằng vài từ khoá.' },
      { label: 'Nói lần 2:', text: 'nối các ý thành câu trả lời liền mạch.' },
      { label: 'Nghe và đọc bài mẫu:', text: 'ghi lại 1–2 cấu trúc hoặc cụm từ em muốn dùng.' },
      { label: 'Nói lần 3:', text: 'che bài mẫu, nói lại bằng ý của em. Không học thuộc.' },
      { label: 'Ghi âm:', text: 'nộp các câu được yêu cầu bên dưới.' }
    ],
    table: {
      head: ['Phần', 'Học trong module', 'Mỗi lần nói', 'Nộp ghi âm'],
      rows: [
        ['Part 1', '4 câu trọng tâm + 5 câu luyện thêm', '20–30 giây', '2 câu ngẫu nhiên'],
        ['Part 2', '1 đề', '1 phút chuẩn bị, 1,5–2 phút nói', 'Bắt buộc'],
        ['Part 3', '4 câu trọng tâm + 5 câu luyện thêm', 'Safe khoảng 30 giây · Advanced 35–50 giây', '2 câu ngẫu nhiên']
      ]
    },
    randomNote: 'Câu ngẫu nhiên lấy trong nhóm câu trọng tâm. Em chỉ biết câu nào khi tới bước ghi âm.',
    style: {
      heading: 'Cách nói trong bài mẫu',
      intro: 'Bài mẫu nhắm **từ vựng band 6.5–7**, chủ yếu dùng **câu đơn và câu ghép**, giọng semi-formal. Mỗi câu trả lời chỉ cần vài cụm đệm dưới đây, đừng chèn liên tục.',
      fillers: {
        head: ['Khi em cần', 'Cụm đệm'],
        rows: [
          ['Mở lời, có thêm thời gian nghĩ', "Well, … · That's an easy one."],
          ['Nêu ý kiến', "I'd say … · To be honest, …"],
          ['Nói rõ thêm', 'I mean, … · You know, …'],
          ['Nói có chừng mực', 'Generally speaking, … · Not necessarily.']
        ]
      },
      shortIntro: '**Nói tắt (giọng Anh-Mỹ):** bài mẫu viết luôn dạng nói tắt để em luyện theo. Không dùng các dạng này trong bài Writing.',
      shortForms: {
        head: ['Dạng nói', 'Đầy đủ', 'Lưu ý'],
        rows: [
          ['wanna', 'want to', 'I wanna, they wanna. Không dùng thay cho wants to hoặc wanted to.'],
          ['gonna', 'going to', 'Chỉ dùng khi đứng trước động từ: I\'m gonna keep it. Không nói "I\'m gonna school".'],
          ['kinda', 'kind of', 'Hay gặp với nghĩa "hơi, kiểu như": kinda nervous.']
        ]
      },
      criteria: {
        before: 'Theo ', link: 'tiêu chí chấm của IELTS',
        href: 'https://ielts.org/cdn/ielts-downloadable-assets/ielts-guidance-and-support/ielts-guides/ielts-speaking-key-assessment-criteria.pdf',
        after: ', Pronunciation xét nhiều yếu tố: ngắt cụm, nhịp, nối âm, nuốt âm, trọng âm, ngữ điệu, phát âm từng âm và độ dễ hiểu. Tài liệu không nêu riêng gonna, wanna hay kinda. Vì vậy hãy luyện nói tắt cùng cả cụm cho liền và rõ. Nếu còn gượng, em nói đầy đủ.'
      }
    }
  },

  part1: {
    methodSteps: ['Answer directly', 'Give a reason', 'Add a detail'],
    heading: '2. Part 1: 4 câu trọng tâm',
    formula: 'Công thức: **trả lời thẳng → lý do → chi tiết của em.** Đi lần lượt các câu gợi ý, mỗi gợi ý trả lời bằng khoảng 1 câu. Nói đủ 20–30 giây thì có thể dừng.',
    modelHeading: 'Bài mẫu: chỉ đọc sau khi đã nói 2 lần',
    modelNote: 'Câu có 2 phiên bản: chọn bản gần với em nhất, rồi đổi chi tiết cho đúng với mình.',
    questions: [
      {
        q: 'What kind of clothes do you usually wear?',
        highlight: 'clothes',
        guide: ['Casual or formal clothes? Name two items.', 'Why? Is it because of comfort, style or your job?', 'How do you feel in these clothes?', 'Do you dress differently on other occasions?'],
        expressions: ['casual clothes', 'easy to style', 'dress up a bit', 'dress professionally', 'get used to it'],
        modelTitle: 'Clothes',
        models: [
          { key: 'ver1', label: 'Ver 1', desc: 'Casual clothes', voice: 'Sarah', audio: 'M01_P1_Q1_Ver1.mp3',
            text: "Well, I usually go for simple, casual clothes, like a plain T-shirt and a pair of jeans. They're comfortable, and they're really easy to style. For work, though, I dress up a bit. I mean, I wanna look neat, but I don't wanna look too formal." },
          { key: 'ver2', label: 'Ver 2', desc: 'Office wear', voice: 'Michael', audio: 'M01_P1_Q1_Ver2.mp3',
            text: "Well, now that I'm an office worker, I have to dress professionally every day. So, as you can probably guess, my daily outfit is usually a shirt and pants. To be honest, I found it quite uncomfortable at first, but over time, I've gotten used to it." }
        ]
      },
      {
        q: 'Which do you prefer, fashionable shoes or comfortable shoes?',
        highlight: 'fashionable shoes',
        guide: ['Which one do you prefer?', 'Why? Think about your daily life.', 'When do you wear the other kind?', "What's the problem with fashionable or comfortable shoes? Give one example."],
        expressionGroups: [
          { name: 'Comfortable', items: ['comfort comes first', 'be on my feet a lot', 'on a daily basis'] },
          { name: 'Trendy', items: ['only wear them on special occasions', 'complete an outfit'] }
        ],
        modelTitle: 'Shoes',
        models: [
          { key: 'ver1', label: 'Ver 1', desc: 'Comfortable', voice: 'Sarah', audio: 'M01_P1_Q2_Ver1.mp3',
            text: "Comfortable ones, definitely. I walk a lot on a daily basis, so comfort comes first for me. To be honest, I only wear fashionable shoes on special occasions, such as weddings or birthday parties. I can't stand wearing high heels for a long time, for instance. They really hurt my feet." },
          { key: 'ver2', label: 'Ver 2', desc: 'Trendy', voice: 'Michael', audio: 'M01_P1_Q2_Ver2.mp3',
            text: "Well, I'd go for fashionable shoes. For me, the right pair can really complete an outfit. A nice pair of boots makes me look taller and feel more confident. They're not always comfortable, though. I mean, my feet sometimes hurt after a long day, but I think it's worth it." }
        ]
      },
      {
        q: 'Do you often wear jewelry?',
        highlight: 'jewelry',
        guide: ['Do you wear it often, or only sometimes?', 'Which pieces do you wear?', 'Why do you like or dislike wearing them?', 'Is it different on special occasions?'],
        expressions: ['get in the way', 'on special occasions', 'fit in with the crowd', 'add a nice touch', 'eye-catching'],
        modelTitle: 'Jewelry',
        models: [
          { key: 'ver1', label: 'Ver 1', desc: 'Occasionally', voice: 'Sarah', audio: 'M01_P1_Q3_Ver1.mp3',
            text: "Not really, I'd say. I find rings and bracelets kinda annoying, and they get in the way when I'm working at my desk. I do wear some jewelry on special occasions, though, like a necklace or earrings. They help me look more attractive and fit in with the crowd." },
          { key: 'ver2', label: 'Ver 2', desc: 'Every day', voice: 'Michael', audio: 'M01_P1_Q3_Ver2.mp3',
            text: "Yes, almost every day, actually. I usually wear small earrings and a thin silver necklace. They're simple, but they add a nice touch to my outfit. I mean, without them, I feel like something's missing. For parties, though, I might choose something more eye-catching." }
        ]
      },
      {
        q: "What's your favorite color?",
        highlight: 'favorite color',
        guide: ['What color is it?', 'Why do you like it? How does it look?', 'What colors go well with it?', 'Do you have many things in this color?'],
        expressions: ['go well with', 'neutral colors', "can't go wrong with"],
        modelTitle: 'Favorite color',
        models: [
          { key: 'single', label: '', desc: '', voice: 'Sarah', audio: 'M01_P1_Q4.mp3',
            text: "That's an easy one: navy blue. It looks sharp but not too serious, and it goes well with neutral colors like white or beige. I mean, you can't really go wrong with it. So, you know, half of my closet is navy." }
        ]
      }
    ]
  },

  part2: {
    methodSteps: ['Introduce the gift', 'Tell its story', 'Explain its meaning'],
    heading: '3. Part 2: một món đồ được tặng',
    storyLine: 'Kể như một câu chuyện: **nhận quà và mặc thử → ngày tốt nghiệp → những lần mặc sau này → lý do được tặng.**',
    cue: 'Describe an item of clothing that someone gave you.',
    highlight: 'item of clothing',
    cueSay: 'You should say:',
    bullets: ['what it is and who it came from', 'how it looks', 'the times you have worn it', 'and explain the reason behind this gift'],
    step1: { title: 'Bước 1: nói thử ngay', text: 'Chuẩn bị đúng 1 phút, rồi nói 1,5–2 phút. Chưa xem phần dưới.' },
    lensTitle: 'Bước 2: câu gợi ý theo Story Lens (Objects)',
    lensHead: ['Phần', 'Câu gợi ý', 'Note mẫu 1 phút'],
    lens: [
      { part: 'Lead-in + Background', sub: '', guide: 'What is it? Who bought it for you? When, and why did you need it?', note: 'blazer · older sister · 2 years ago · graduation · nothing to wear' },
      { part: 'Features', sub: 'kể lúc mặc thử', guide: 'When you tried it on, how did it feel? What did you see in the mirror?', note: 'light · breathable · not tight → navy · 2 buttons · minimalist · elegant' },
      { part: 'Experience', sub: 'ngày tốt nghiệp', guide: 'What did you wear it with? How did you feel before and during the ceremony? What happened after it?', note: 'white shirt + black pants · nervous → confident · not stuffy · photos' },
      { part: 'Functions', sub: 'sau này', guide: 'Have you worn it again? On what occasions? How else can you wear it?', note: 'job interview · meetings · T-shirt + jeans' },
      { part: 'Impact', sub: 'lý do và ý nghĩa', guide: 'Why did this person give it to you? What does it mean to you now?', note: 'proud of me · look my best · her support' }
    ],
    expressionsTitle: 'Cụm từ hữu ích',
    expressionsHead: ['Khi muốn nói về', 'Cụm từ'],
    expressions: [
      ['Lúc mặc thử', 'try it on right away · light and breathable · not tight at all'],
      ['Thiết kế', 'two buttons · a minimalist design · no fancy details · look elegant'],
      ['Ngày tốt nghiệp', 'the big day · go on stage · feel more grown-up · not feel stuffy'],
      ['Những lần mặc sau', 'on many occasions · versatile · my go-to piece · throw it on over a T-shirt'],
      ['Ý nghĩa', 'look my best · real sentimental value · remember her support']
    ],
    modelHeading: 'Bài mẫu: chỉ đọc sau khi đã nói 2 lần',
    model: { voice: 'Sarah', audio: 'M01_P2.mp3',
      paragraphs: [   // one paragraph per Story Lens part, in order
        "Well, I'd like to talk about a blazer that my older sister bought for me. It was about two years ago, just before my graduation, and I still had nothing suitable to wear.",
        "When she gave it to me, I tried it on right away. The first thing I noticed was how light it was. The fabric felt breathable, and it didn't feel tight at all. I mean, it felt really nice. Then I looked in the mirror. It was navy blue, with two buttons and a minimalist design. There were no fancy details, but it still looked really elegant.",
        "Then the big day came. I wore it with a white shirt and black pants. To be honest, I was kinda nervous about going on stage. But with that blazer on under my gown, I felt confident and more grown-up. It was a hot day, but I didn't feel stuffy. After the ceremony, I took off my gown, and we took lots of photos.",
        "Since then, I've worn it on many occasions, like my first job interview. It's very versatile, so now it's my go-to piece for important meetings. On weekends, I sometimes just throw it on over a T-shirt and jeans.",
        "So why did she give it to me? Well, she was proud of me, and she wanted me to look my best on such a special day. That's why this blazer has real sentimental value. Every time I put it on, I remember her support. I'm definitely gonna keep it for a long time."
      ] },
    step3: { title: 'Bước 3: nói lại và ghi âm (bắt buộc)', text: 'Che bài mẫu và note mẫu. Kể câu chuyện của em, sau đó ghi âm.' }
  },

  part3: {
    methodSteps: ['Make a point', 'Explain it', 'Show the result'],
    heading: '4. Part 3: 4 câu trọng tâm',
    formula: 'Công thức của handbook: **Point → Explain → Example → Result.** Example có thể bỏ nếu ý đã rõ.',
    versionsIntro: 'Mỗi câu có 2 phiên bản:',
    versions: [
      { key: 'safe', label: 'Safe', text: 'ý quen thuộc, dễ nghĩ ra. Khung: **ý chính → ví dụ hoặc nhóm A → đối lập với nhóm B → câu chốt.**' },
      { key: 'advanced', label: 'Advanced', text: 'thêm góc nhìn và từ vựng chủ đề phong phú hơn. Câu vẫn chủ yếu là câu đơn và câu ghép.' }
    ],
    versionsNote: 'Chọn một bản để luyện, không cần thuộc cả hai. Khi nói bản Safe đã trôi chảy, em mượn thêm 1–2 ý từ bản Advanced. Dùng bản Advanced không tự động được điểm cao hơn: ý rõ và nói trôi chảy vẫn quan trọng.',
    modelHeading: 'Bài mẫu: chỉ đọc sau khi đã nói 2 lần',
    questions: [
      {
        q: 'Why is fashion very important to some people?',
        highlight: 'fashion',
        guide: ['What can clothes tell us about a person?', 'Think of two types of people.', 'What does each type usually wear?'],
        expressions: ['express your identity', 'tend to', 'bright / simple colors', 'self-expression', 'send a message', 'a real boost'],
        modelTitle: 'Importance of fashion', direction: 'Hướng nghĩ: người hướng ngoại ↔ người hướng nội',
        models: [
          { key: 'safe', label: 'Safe', voice: 'Sarah', audio: 'M01_P3_Q1_Safe.mp3',
            text: "Well, I'd say it's because fashion can tell us a lot about someone's personality. It's kinda a way to express your identity. For instance, if somebody is a sociable person, they tend to pick clothes in bright colors, like red or orange. In contrast, those who are shy or introverted often go for simple colors, such as beige or black. So you can sometimes guess what a person is like from their outfit." },
          { key: 'advanced', label: 'Advanced', voice: 'Michael', audio: 'M01_P3_Q1_Advanced.mp3',
            text: "Well, I'd say it's mainly about self-expression. Clothes send a message, and people notice them before you even say a word. Some people wanna look creative, so they choose bold colors or unusual designs. Others wanna look professional, so they go for a more tailored style. There's also the confidence side. I mean, a good outfit can give you a real boost. So for these people, fashion isn't just about clothes. It's part of their identity." }
        ]
      },
      {
        q: 'What are the differences between clothes worn by old people and young people?',
        highlight: 'differences',
        guide: ['What do young people usually wear?', 'What about older people?', 'What does each group care about?'],
        expressions: ['trendy', 'adventurous with their style', 'fit in / stand out', 'classic pieces', 'matter more than'],
        modelTitle: 'Old and young', direction: 'Hướng nghĩ: người trẻ thích hợp mốt ↔ người lớn tuổi thích thoải mái',
        models: [
          { key: 'safe', label: 'Safe', voice: 'Sarah', audio: 'M01_P3_Q2_Safe.mp3',
            text: "Well, I'd say they're quite different, especially in style. Young people tend to wear trendy clothes, like oversized T-shirts or baggy jeans, because they wanna look cool. In contrast, older people usually go for simple, comfortable clothes in darker colors. For instance, my grandparents often wear loose shirts and soft pants. So for them, comfort matters more than trends." },
          { key: 'advanced', label: 'Advanced', voice: 'Michael', audio: 'M01_P3_Q2_Advanced.mp3',
            text: "Generally speaking, I think there's quite a clear difference. Young people tend to be more adventurous with their style. Many of them follow the latest trends on social media, and they wanna fit in with their friends or sometimes stand out. Older people, on the other hand, usually put comfort and practicality first. You know, they often prefer classic pieces and softer colors. Some of them keep the same shirt for years, and it still looks fine. Of course, not everyone is like that." }
        ]
      },
      {
        q: 'What kind of clothes do people wear in the workplace?',
        highlight: 'workplace',
        guide: ['Does it depend on the job?', 'Choose two different jobs.', 'What do they wear, and why?'],
        expressions: ['dress formally', 'dress code', 'totally acceptable', 'practical and safe', 'protective clothing'],
        modelTitle: 'Workplace', direction: 'Hướng nghĩ: nhân viên văn phòng ↔ y tá, công nhân',
        models: [
          { key: 'safe', label: 'Safe', voice: 'Sarah', audio: 'M01_P3_Q3_Safe.mp3',
            text: "Well, I'd say it depends on their jobs. For instance, office workers usually dress formally, so they often wear shirts with pants or skirts. It helps them look professional. In contrast, nurses or factory workers usually wear uniforms. I mean, their clothes need to be practical, clean and safe. So different jobs have different dress codes." },
          { key: 'advanced', label: 'Advanced', voice: 'Michael', audio: 'M01_P3_Q3_Advanced.mp3',
            text: "Well, it really depends on the job. Most offices have some kind of dress code, so people wear shirts with pants or skirts. They need to look professional, especially in front of clients. In creative fields, though, the atmosphere is usually more relaxed, and jeans are totally acceptable. Then there are jobs like nursing or construction. In those cases, I'd say safety and hygiene matter much more than style. Workers wear uniforms or protective clothing, and they don't really have a choice." }
        ]
      },
      {
        q: 'Does being fashionable mean spending more money on clothes?',
        highlight: 'spending more money',
        guide: ['Do you need a lot of money to look good?', 'Can affordable clothes look nice?', 'What matters more than price?'],
        expressions: ['look stylish', 'go well together', 'mix and match', 'spend a fortune on', 'what suits you'],
        modelTitle: 'Money', direction: 'Hướng nghĩ: đồ rẻ vẫn đẹp ↔ đồ hiệu phối không hợp',
        models: [
          { key: 'safe', label: 'Safe', voice: 'Sarah', audio: 'M01_P3_Q4_Safe.mp3',
            text: "Not really, I'd say. You don't need a lot of money to look fashionable. For instance, a plain white shirt and a nice pair of jeans can look really stylish, and they don't have to be expensive. On the other hand, some people buy luxury brands, but the pieces don't go well together. So the way you mix and match your clothes matters more than the price." },
          { key: 'advanced', label: 'Advanced', voice: 'Michael', audio: 'M01_P3_Q4_Advanced.mp3',
            text: "Not necessarily, I'd say. Money definitely gives you more options, but it doesn't automatically give you good taste. Some people spend a fortune on designer labels, but their outfits still don't quite work. On the other hand, you can buy a few basic items at a reasonable price and then mix and match them. The key is to know what suits you. I mean, a well-fitting shirt often looks better than an expensive one in the wrong size. So style is more about smart choices than price tags." }
        ]
      }
    ]
  },

  extra: {
    heading: '5. Các câu hỏi luyện tập thêm chủ đề Fashion',
    intro: 'Em tự trả lời bằng cùng công thức. Nhóm này không có bài mẫu.',
    part1: ['Do you like buying shoes?', 'Do you like wearing T-shirts?', 'Did you often wear T-shirts when you were a child?', 'Is wearing hats popular in your country?', 'Do you know what the fashion trend among young people is like in your country?'],
    part3: ['Does what people wear influence their mood?', 'Do you think schools and companies should ask people to wear uniforms?', 'When do people in Vietnam wear traditional clothes?', 'How much do famous people affect what others wear?', 'How has fashion changed in recent years?']
  },

  vocab: {
    heading: '6. Luyện từ và nói theo cụm',
    intro: 'Làm phần này sau khi học xong cả 3 Parts.',
    ex1: {
      title: 'Bài 1: điền cụm từ',
      bank: ['versatile', 'go-to', 'sentimental value', 'dress code', 'fit in', 'stand out', 'mix and match', 'spend a fortune on', 'get in the way', 'self-expression'],
      items: [
        { before: 'This jacket is really ', after: '. It works for the office and for a weekend party.', answer: 'versatile' },
        { before: 'These white sneakers are my ', after: ' pair, and I wear them almost every day.', answer: 'go-to' },
        { before: "The watch isn't expensive, but it has a lot of ", after: ' for me.', answer: 'sentimental value' },
        { before: 'Our company has a strict ', after: ", so shorts aren't allowed.", answer: 'dress code' },
        { before: 'He bought the same jacket as his classmates because he wanted to ', after: '.', answer: 'fit in' },
        { before: 'She wore a bright red dress to ', after: ' from the crowd.', answer: 'stand out' },
        { before: 'With a few basic items, you can ', after: ' them and create many outfits.', answer: 'mix and match' },
        { before: 'Some people ', after: " designer bags, but I'd rather save my money.", answer: 'spend a fortune on' },
        { before: 'Long bracelets often ', after: " when I'm typing.", answer: 'get in the way' },
        { before: 'For many teenagers, clothes are a form of ', after: '.', answer: 'self-expression' }
      ]
    },
    ex2: {
      title: 'Bài 2: nói theo cụm',
      intro: 'Đọc to từng câu. Chỉ ngắt nhẹ ở dấu **/**, không ngắt giữa cụm. Sau đó nói lại mà không nhìn.',
      sentences: [
        'I usually go for / simple, casual clothes, / like a plain T-shirt / and a pair of jeans.',
        'I walk a lot / on a daily basis, / so comfort comes first / for me.',
        "Some people spend a fortune / on designer labels, / but their outfits / still don't quite work.",
        'There were no fancy details, / but it still looked / really elegant.'
      ]
    }
  },

  checklist: {
    title: 'Tự kiểm tra',
    items: [
      'Mình trả lời được 4 câu Part 1 mà không nhìn gợi ý.',
      'Mình nói Part 2 được ít nhất 1,5 phút với câu chuyện của mình.',
      'Với Part 3, mình nêu được ý, giải thích và kết quả hoặc ví dụ.',
      'Mình dùng được ít nhất 5 cụm từ mới bằng câu của mình.',
      'Mình không ngắt giữa cụm từ và không lạm dụng cụm đệm.',
      'Mình đã nộp đủ ghi âm: 2 câu Part 1, bài Part 2, 2 câu Part 3.'
    ]
  }
});
