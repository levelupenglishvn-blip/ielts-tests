/* data/intensive/program.js — Speaking Intensive: programme-level settings (NOT module content).
 * - catalog: 18 Core Modules + 7 Extension Modules. `content` points to the module's data file; null = not built yet.
 * - competencies: the 6 Core Speaking Competencies (ids are stable, stored in the Sheet).
 * - orientation: text of the Learning Orientation pop-up.
 * To publish a new module later: add its data file, set `content` + `status: 'available'` here. No UI code changes. */
(function () {
  'use strict';
  const I = window.LU_INTENSIVE = window.LU_INTENSIVE || {};

  I.core = [
    { id: 'M01', illustration: 'img/fashion-loafer.jpg', no: '01', topic: 'Fashion', status: 'available', content: 'data/intensive/m01-fashion.js' },
    { id: 'M02', illustration: 'img/m02-food.jpg', no: '02', topic: 'Food & Eating Habits', status: 'available', content: 'data/intensive/m02-food.js' },
    { id: 'M03', illustration: 'img/m03-health.jpg', no: '03', topic: 'Health & Sports', status: 'available', content: 'data/intensive/m03-health.js' },
    { id: 'M04', illustration: 'img/m04-art.jpg', no: '04', topic: 'Art & Creativity', status: 'available', content: 'data/intensive/m04-art.js' },
    { id: 'M05', illustration: 'img/m05-tourism.jpg', no: '05', topic: 'Tourism', status: 'available', content: 'data/intensive/m05-tourism.js' },
    { id: 'M06', illustration: 'img/m06-urban.jpg', no: '06', topic: 'Urban & Rural Life', status: 'available', content: 'data/intensive/m06-urban.js' },
    { id: 'M07', illustration: 'img/m07-work.jpg', no: '07', topic: 'Work & Career', status: 'available', content: 'data/intensive/m07-work.js' },
    { id: 'M08', illustration: 'img/m08-children.jpg', no: '08', topic: 'Children', status: 'available', content: 'data/intensive/m08-children.js' },
    { id: 'M09', illustration: 'img/m09-advertising.jpg', no: '09', topic: 'Advertising', status: 'available', content: 'data/intensive/m09-advertising.js' },
    { id: 'M10', illustration: 'img/m10-rules.jpg', no: '10', topic: 'Rules & Laws', status: 'available', content: 'data/intensive/m10-rules.js' },
    { id: 'M11', illustration: 'img/m11-cultures.jpg', no: '11', topic: 'Cultures & Traditions', status: 'available', content: 'data/intensive/m11-cultures.js' },
    { id: 'M12', illustration: 'img/m12-history.jpg', no: '12', topic: 'History & Heritage', status: 'available', content: 'data/intensive/m12-history.js' },
    { id: 'M13', illustration: 'img/m13-education.jpg', no: '13', topic: 'Education & Teachers', status: 'available', content: 'data/intensive/m13-education.js' },
    { id: 'M14', illustration: 'img/m14-films.jpg', no: '14', topic: 'Films & Leisure', status: 'available', content: 'data/intensive/m14-films.js' },
    { id: 'M15', illustration: 'img/m15-technology.jpg', no: '15', topic: 'Technology', status: 'available', content: 'data/intensive/m15-technology.js' },
    { id: 'M16', illustration: 'img/m16-shopping.jpg', no: '16', topic: 'Shopping & Services', status: 'available', content: 'data/intensive/m16-shopping.js' },
    { id: 'M17', illustration: 'img/m17-nature.jpg', no: '17', topic: 'Nature & Environment', status: 'available', content: 'data/intensive/m17-nature.js' },
    { id: 'M18', illustration: 'img/m18-news.jpg', no: '18', topic: 'News & Media', status: 'available', content: 'data/intensive/m18-news.js' }
  ];
  I.extension = [
    { id: 'T1', no: 'T1', topic: 'Planning & Decisions', status: 'in_development', content: null },
    { id: 'T2', no: 'T2', topic: 'Friendship & Communication', status: 'in_development', content: null },
    { id: 'T3', no: 'T3', topic: 'Success & Ambition', status: 'in_development', content: null },
    { id: 'T4', no: 'T4', topic: 'Housing & Architecture', status: 'in_development', content: null },
    { id: 'T5', no: 'T5', topic: 'Time, Routines & Stress', status: 'in_development', content: null },
    { id: 'T6', no: 'T6', topic: 'Transport & Traffic', status: 'in_development', content: null },
    { id: 'T7', no: 'T7', topic: 'Languages', status: 'in_development', content: null }
  ];

  I.competencies = [
    { id: 'direct_responding', name: 'Direct Responding', goal: 'Trả lời trực tiếp và đúng trọng tâm câu hỏi.' },
    { id: 'idea_selection', name: 'Idea Selection', goal: 'Chọn lọc ý tưởng vừa đủ và phù hợp.' },
    { id: 'idea_development', name: 'Idea Development', goal: 'Giải thích rõ tại sao và như thế nào.' },
    { id: 'logical_sequencing', name: 'Logical Sequencing', goal: 'Sắp xếp và liên kết các ý một cách logic.' },
    { id: 'response_control', name: 'Response Control', goal: 'Nói đủ ý, tránh lan man và lặp lại.' },
    { id: 'spontaneous_retrieval', name: 'Spontaneous Retrieval', goal: 'Truy xuất và vận dụng ý tưởng, ngôn ngữ đã học khi gặp câu hỏi mới.' }
  ];
  /* Starting text the teacher can pick when writing a Personal Focus (always editable). The first two come from the brief. */
  I.focusSuggestions = {
    direct_responding: 'Trong module này, hãy trả lời thẳng vào câu hỏi ngay ở câu đầu tiên, rồi mới giải thích.',
    idea_selection: 'Trong module này, hãy chọn 1–2 ý phù hợp nhất thay vì cố nói hết mọi ý nghĩ ra.',
    idea_development: 'Trong module này, hãy tập trung giải thích sâu một ý tưởng thay vì liệt kê nhiều ý tưởng khác nhau.',
    logical_sequencing: 'Đảm bảo mỗi câu nói đều có mối liên hệ rõ ràng với ý tưởng chính.',
    response_control: 'Nói đủ ý rồi dừng bằng một câu chốt, tránh lặp lại ý đã nói.',
    spontaneous_retrieval: 'Khi gặp câu hỏi mới, hãy chủ động dùng lại ý tưởng và cụm từ đã học trong các module trước.'
  };

  I.orientation = {
    title: 'HỆ THỐNG LUYỆN NÓI INTENSIVE',
    tagline: 'Build ideas. Develop fluency. Speak with clarity.',
    goalsTitle: 'Mục tiêu luyện tập',
    goals: [
      { name: 'Build Ideas', text: 'Hình thành và tích lũy ý tưởng theo từng chủ đề.' },
      { name: 'Build Language', text: 'Chọn lọc từ vựng, cấu trúc và hình thành phản xạ sử dụng chúng khi nói.' }
    ],
    goalsResult: 'Qua đó, giảm tải nhận thức khi nói, giúp chúng ta diễn đạt ý tưởng một cách tự nhiên, trôi chảy và mạch lạc hơn.',
    compTitle: '6 Core Speaking Competencies',
    compIntro: 'Trong quá trình luyện tập, hãy luôn chú ý rèn luyện sáu năng lực sau:',
    closing: 'The goal is not to memorise answers, but to become a better speaker.',
    button: "Let's get started!"
  };

  I.parts = {   // the five recordings of every Core Module
    slots: [
      { id: 'p1a', part: 'part1', label: 'Part 1 · Câu 1' }, { id: 'p1b', part: 'part1', label: 'Part 1 · Câu 2' },
      { id: 'p2', part: 'part2', label: 'Part 2' },
      { id: 'p3a', part: 'part3', label: 'Part 3 · Câu 1' }, { id: 'p3b', part: 'part3', label: 'Part 3 · Câu 2' }
    ]
  };

  /* Module content files call this. Content stays separate from UI and logic. */
  I.modules = I.modules || {};
  I.register = function (m) { I.modules[m.id] = m; };
  I.find = id => I.core.concat(I.extension).find(x => x.id === id) || null;
})();
