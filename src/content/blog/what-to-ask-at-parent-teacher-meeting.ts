import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'what-to-ask-at-parent-teacher-meeting',
  title: 'What Should You Ask at a Parent-Teacher Meeting?',
  description:
    'Questions to ask in a PTM, class by class, in Hindi and English, with what to say when the teacher is vague, and a slip to write down what you both agreed.',
  line: 'Four questions for eight minutes, and what to ask when the answer is vague.',
  keyword: 'questions to ask in PTM',
  topic: 'parents',
  audience: 'parents, before a PTM',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: 'PTM', label: 'four questions worth asking' },
  answerFirst:
    'Ask four things: what my child does well, where exactly they get stuck, how they are with other children, and what we should do at home this month. Ask to see the notebook while you talk. Write the answer down before you stand up, and agree on a day to check. Leave rank and other children out.',
  atAGlance: [
    { label: 'Time you will get', value: 'Often five to ten minutes, so choose two questions first' },
    { label: 'Bring', value: 'One notebook, a pen, and your child’s own question' },
    { label: 'Ask to see', value: 'The notebook or the answer sheet, not only the marks' },
    { label: 'CBSE wants it to cover', value: 'Behaviour and well-being too, not only studies[^1]' },
    { label: 'Before you leave', value: 'One thing you will do, one thing the teacher will do, one date' },
  ],
  body: [
    { type: 'heading', text: 'Which four questions tell you the most?' },
    {
      type: 'paragraph',
      text: '“How is he doing?” gets you “fine” or “needs to work hard”. Both are useless at home. These four cannot be answered in one word.',
    },
    {
      type: 'table',
      caption: 'Carry these on your phone or on paper',
      columns: ['Ask', 'In Hindi', 'What you are really finding out'],
      rows: [
        ['What does my child do well in your class?', 'आपकी क्लास में मेरा बच्चा क्या अच्छा करता है?', 'Whether the teacher knows your child, and what to praise tonight'],
        ['Can you show me where the mistakes begin?', 'क्या आप दिखा सकते हैं कि गलती कहाँ से शुरू होती है?', 'The exact topic, on a page'],
        ['Who does my child sit and play with?', 'मेरा बच्चा किसके साथ बैठता और खेलता है?', 'Friends, loneliness, teasing'],
        ['What one thing should we do at home this month?', 'इस महीने घर पर हम एक काम क्या करें?', 'A plan instead of advice'],
      ],
    },
    {
      type: 'paragraph',
      text: 'The third question is the one parents skip. CBSE’s Parenting Calendar for 2026-27 asks that these meetings be a dialogue, and that they cover behaviour, well-being and friendships along with studies.[^1] A teacher sees your child among forty others. You never do.',
    },
    { type: 'heading', text: 'What should you ask for your child’s class?' },
    {
      type: 'table',
      caption: 'One or two extra questions, by age',
      columns: ['Class', 'Ask', 'Because'],
      rows: [
        ['Nursery to 2', 'Does my child ask for help, or stay quiet? Can they finish the tiffin and use the toilet on their own?', 'Confidence matters more than writing now'],
        ['3 to 5', 'Can my child read a new paragraph and tell you what it meant?', 'Every subject from here on is reading'],
        ['6 to 8', 'Which Maths topic from last year is still weak?', 'New chapters stand on old ones'],
        ['9', 'Is the school-assessed work complete: files, projects, the third language?', 'It adds to the result and is easy to forget'],
        ['10 and 12', 'Which two chapters would give the quickest gain before the boards?', 'Little time is left, so choose'],
        ['11', 'Is the stream suiting my child? What signs do you see?', 'Early weeks are the time to change'],
      ],
    },
    { type: 'heading', text: 'What do you say when the answer is vague?' },
    {
      type: 'paragraph',
      text: 'Teachers repeat the same lines forty times in a morning. It is tiredness, not rudeness. One polite follow-up usually gets you the real answer.',
    },
    {
      type: 'table',
      caption: 'If the teacher says this, ask that',
      columns: ['You hear', 'Ask next'],
      rows: [
        ['“He is careless.”', '“In which kind of sum? Could we look at two together?”'],
        ['“She has to work hard.”', '“If she has only 30 minutes a day, what should she do in them?”'],
        ['“He talks too much.”', '“With whom, and in which period? Would another seat help?”'],
        ['“She is very quiet.”', '“Does she answer when you ask her by name? Does she have a friend in class?”'],
        ['“Everything is fine.”', '“Good. What would make her even better by March?”'],
        ['“Send him to tuition.”', '“Which topic should the tuition teach? Could he come to you first with two doubts?”'],
      ],
    },
    { type: 'heading', text: 'What is better left unsaid?' },
    {
      type: 'list',
      items: [
        '**Rank, and other children’s marks.** The teacher should not tell you, and it changes nothing at home.',
        '**Scolding your child in front of the teacher.** They will remember the insult and not the advice. Listen calmly there, and talk at home.[^2]',
        '**A complaint about another teacher.** Take it to the coordinator, with a date and a fact.',
        '**Fees, bus and uniform.** The office has those answers. Your eight minutes are for the child.',
      ],
    },
    {
      type: 'callout',
      kind: 'tip',
      title: 'If something is really worrying you',
      text: 'Bullying, a sudden fear of school, a health matter: do not try to fit it into a queue. Say, “I need fifteen minutes with you alone this week. Which day suits you?” CBSE’s calendar also speaks of meetings between PTMs when a need comes up.[^1]',
    },
    { type: 'heading', text: 'How do you get ready in ten minutes the night before?' },
    {
      type: 'steps',
      items: [
        { title: 'Ask your child first', text: '“Is there anything you want me to ask, or not to say?” Then keep that promise. A child who trusts you about the PTM will tell you more all year.' },
        { title: 'Turn the pages of one notebook', text: 'Choose the weak subject. Put a slip at one page that puzzled you.' },
        { title: 'Choose two questions, not ten', text: 'One about study, one about the child. Write them where you can read them in a hurry.' },
        { title: 'Decide who will speak', text: 'If both parents go, one asks and the other writes. If grandfather is going, give him the slip below.' },
      ],
    },
    {
      type: 'notice',
      title: 'The PTM slip: fill it in before you get up',
      to: 'PTM of [date], [child’s name], Class [class]',
      subject: 'Teacher: [name], Subject: [subject]',
      body: [
        'Does well: [one line]',
        'Gets stuck at: [topic, page number]',
        'At home we will: [one thing, which days, how long]',
        'The teacher will: [one thing]',
        'We will check on: [date], by [phone, diary or next PTM]',
      ],
      signoff: ['[Parent]', '[Teacher, if willing]'],
    },
    { type: 'heading', text: 'What should you do after you come home?' },
    {
      type: 'paragraph',
      text: 'Begin with the good thing, and use the teacher’s own words: “Your Science teacher said you ask the best questions.” Wait for the smile. Then one thing to work on, not five. The rest can stay on the slip.',
    },
    {
      type: 'message',
      title: 'A note to the teacher two weeks later',
      when: 'It takes a minute, and a teacher remembers a parent who follows up.',
      en: 'Good evening Ma’am/Sir,\nAfter the PTM we have been doing [what you agreed] on [days]. [Child’s name] now finds [topic] [easier / still hard].\nIs there any change that you can see in class? Should we go on, or move to the next topic?\nThank you,\n[Parent’s name], parent of [child’s name], Class [class]',
      hi: 'नमस्ते मैम/सर,\nPTM के बाद हम [जो तय हुआ था] हफ़्ते में [दिन] कर रहे हैं। [बच्चे का नाम] को अब [टॉपिक] [आसान / अभी भी मुश्किल] लगता है।\nक्या क्लास में कुछ फ़र्क दिखा? यही जारी रखें या अगला टॉपिक लें?\nधन्यवाद,\n[अभिभावक का नाम]\n[बच्चे का नाम], कक्षा [कक्षा], के अभिभावक',
    },
    { type: 'heading', text: 'What if you cannot go?' },
    {
      type: 'paragraph',
      text: 'A daily wage lost is a real reason, and no one should make you feel small for it. Ask for a phone call at a time you can take it, or send an aunt or an elder cousin with the slip. What matters is that the teacher hears your two questions and that an answer comes back.',
    },
    {
      type: 'product',
      status: 'works today',
      text: 'The parent area in TopperRoot shows what your child studied there, how many answers were right in each subject and which topics are weak. Take the weakest topic to the PTM as your first question.',
      href: '/features/parent-controls-progress',
      label: 'See the parent area',
    },
  ],
  hindiSummary: [
    'चार सवाल काफ़ी हैं: क्या अच्छा करता है, कहाँ अटकता है, किसके साथ रहता है, और इस महीने घर पर क्या करें।',
    'नंबर से पहले कॉपी दिखाने को कहिए। गलती कहाँ से शुरू होती है, वही पूछिए।',
    '“मेहनत कम है” सुनें तो पूछिए: “रोज़ 30 मिनट हों तो उनमें क्या करे?”',
    'बच्चे को टीचर के सामने मत डाँटिए, और दूसरे बच्चों के नंबर मत पूछिए।',
    'उठने से पहले लिखिए: घर पर क्या करेंगे, टीचर क्या करेंगे, और किस तारीख को देखेंगे।',
  ],
  faqs: [
    {
      question: 'Should my child come along?',
      answer: 'From about Class 6 it helps, if the talk is about what to do next. For small children, or for a serious matter, go alone first. Follow the school’s rule if it has one.',
    },
    {
      question: 'I do not speak English. Will the teacher mind?',
      answer: 'No. Ask in Hindi or in your own language. The questions above are printed in Hindi too, so you can show the phone. What the teacher needs from you is what happens at home, and you know that best.',
    },
    {
      question: 'The teacher and I disagree. What then?',
      answer: 'Ask to see the work that the opinion rests on, and say what you see at home. If you still differ, agree to watch one thing for two weeks and talk again. Go to the coordinator only after that.',
    },
  ],
  sources: [
    { label: 'Parenting Calendar 2026-27 (PDF)', publisher: 'CBSE, April 2026', url: 'https://www.cbse.gov.in/cbsenew/documents/CBSE_Parenting_Calendar-2026-2027_29042026.pdf', checkedOn: '2027-01-01' },
    { label: 'Questions parents should never ask teachers in front of their children during PTMs', publisher: 'Lokmat Times, 6 August 2025', url: 'https://www.lokmattimes.com/education/questions-parents-should-never-ask-teachers-in-front-of-their-children-during-ptms-a525', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'And on the other days of the year?',
    text: 'Small questions to ask at dinner, so that the PTM holds no surprise.',
    href: '/blog/weekly-confidence-brief-dinner-table-questions',
    label: 'Questions for your child',
  },
};
