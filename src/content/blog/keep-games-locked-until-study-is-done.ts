import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'keep-games-locked-until-study-is-done',
  title: 'Keep Games Locked on a Child’s Phone Until Study Is Done',
  description:
    'Three ways to keep games closed on a child’s phone until homework is finished: a shared phone, a child’s own Android phone and an iPhone, with exact settings.',
  line: 'Exact settings for a shared phone, a child’s own Android and an iPhone.',
  keyword: 'app to lock games until homework is done',
  topic: 'parents',
  audience: 'parents of children who use a smartphone',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '15 min', label: 'to set the lock once' },
  answerFirst:
    'Most phones can keep games closed until study is done, with free controls that are already built in. On a shared Android phone, pin the study app. On a child’s own Android phone, block games and open them after you check the work. On an iPhone, use Screen Time. Setting any one takes about 15 min.',
  atAGlance: [
    { label: 'Your phone, shared with the child', value: 'App pinning: only one app opens[^1]' },
    { label: 'Child’s own Android phone', value: 'Google Family Link, from your phone[^2]' },
    { label: 'Child’s own iPhone', value: 'Screen Time, with a passcode only you know[^6]' },
    { label: 'What all of them miss', value: 'They read the clock. You still check the work' },
    { label: 'Calls', value: 'Stay open during Family Link’s downtime[^3]' },
  ],
  body: [
    { type: 'heading', text: 'Which way fits your home?' },
    {
      type: 'comparison',
      title: 'Three ways that work today',
      options: [
        {
          name: 'Pin one app',
          bestFor: 'One family phone that the child borrows in the evening',
          good: ['Nothing to install', 'Takes ten seconds each time', 'Your PIN is needed to leave the app[^1]'],
          watch: ['You must do it every time', 'Google’s page does not say what happens to calls, so try one first'],
        },
        {
          name: 'Family Link',
          bestFor: 'A child with their own Android phone',
          good: ['You change it from your own phone', 'Any game can be blocked by name[^2]', 'Extra time can be added for one day[^2]'],
          watch: ['The child needs a Google Account that you supervise', 'It cannot supervise an iPhone[^4]'],
        },
        {
          name: 'Screen Time',
          bestFor: 'A child with an iPhone or iPad',
          good: ['Part of the phone', 'Separate limits for games and social media[^6]'],
          watch: ['Needs Family Sharing and an Apple Account for the child[^7]', 'Menu names changed with iOS 27[^7]'],
        },
      ],
    },
    { type: 'heading', text: 'How do you lock a shared Android phone to one study app?' },
    {
      type: 'steps',
      title: 'App pinning, set once',
      items: [
        { title: 'Switch it on', text: 'Settings, then Security, then Advanced, then App pinning. The names differ a little by brand, so search “pin” in Settings if you do not see it.' },
        { title: 'Check your screen lock', text: 'Your PIN or pattern is what stops the child from leaving. If they know it, change it today.' },
        { title: 'Open the study app, then pin it', text: 'Swipe up and hold to see recent apps, tap the app’s icon at the top, and tap Pin.' },
        { title: 'Hand over the phone', text: 'The child can use only that app. When study is over, they bring the phone to you and you unpin it.' },
      ],
    },
    {
      type: 'paragraph',
      text: 'These steps are from Google’s Android help.[^1] For a family with one phone this is the closest thing to “study first” that costs nothing: the phone has to come back to you before a game can open.',
    },
    { type: 'heading', text: 'How do you set “study first” on a child’s own Android phone?' },
    {
      type: 'steps',
      title: 'With Google Family Link',
      items: [
        { title: 'Install Family Link on your phone', text: 'It runs on Android or iPhone for the parent. The child’s phone must be Android 6 or later, and app limits need Android 7.[^2][^4]' },
        { title: 'Block the three games that matter', text: 'Choose your child, then Screen time, Time limits, App limits. Tap the game and choose Blocked. Start with three, not thirty.' },
        { title: 'Keep the good apps open', text: 'Set the dictionary, the study app and the calculator to Unlimited time. They stay open even when the daily limit is over.[^2]' },
        { title: 'Set downtime for the night', text: 'Screen time, then Schedules, then Downtime. Pick the days and the hours. Calls still work.[^3]' },
        { title: 'Open the games after you see the work', text: 'Look at the notebook, or ask for a photo of it if you are at work. Then set the game to a limit, for example 30 minutes. Block it again at night, when you plug in the phones.' },
      ],
    },
    {
      type: 'callout',
      kind: 'tip',
      title: 'Newer phones have it in Settings',
      text: 'On Android 17 or later, Settings has its own Parental controls with a PIN, a daily limit, downtime and blocked apps, with no second app. Changing the date or resetting the phone also asks for the PIN.[^5]',
    },
    { type: 'heading', text: 'What about an iPhone?' },
    {
      type: 'paragraph',
      text: 'Open Settings, tap Family, then your child’s name, then Screen Time. You can give games a small daily allowance and set a schedule for school days.[^6] Set the passcode on your own phone, not on the child’s.[^6] As with Android, a schedule opens by the clock. To make it “study first”, keep the games allowance very small and add time yourself after you have seen the work.',
    },
    { type: 'heading', text: 'What counts as “study is done”?' },
    {
      type: 'paragraph',
      text: 'This is where most homes quarrel. “I finished” and “show me” are two different things. Agree on proof that takes you one minute to check, and say it before the evening begins.',
    },
    {
      type: 'table',
      caption: 'Proof you can check in a minute',
      columns: ['Class', 'Weak proof', 'Proof that counts'],
      rows: [
        ['1 to 3', '“I read the lesson”', 'Reads five lines aloud to you, or to grandmother'],
        ['4 to 6', 'Sat at the table for an hour', 'Homework page shown, and one sum solved again in front of you'],
        ['7 and 8', 'Watched a video on the chapter', 'Tells you three things from it with the book closed'],
        ['9 to 12', '“Revised Physics”', 'Ten questions attempted, checked and the wrong ones marked'],
      ],
    },
    {
      type: 'message',
      title: 'What to send the child before you change the phone',
      when: 'Talk first if you can. A lock that appears by surprise feels like a punishment.',
      en: 'From Monday, games open after study. Every day, same rule, no shouting.\n\nStudy = [what you agreed]\nShow me = [notebook or photo]\nThen games are open for [30] minutes.\n\nCalls and messages are always open. If the rule is unfair on some day, tell me before it starts, not after.',
      hi: 'सोमवार से गेम पढ़ाई के बाद खुलेंगे। रोज़ यही नियम, कोई चिल्लाएगा नहीं।\n\nपढ़ाई = [जो तय हुआ]\nदिखाना = [कॉपी या फ़ोटो]\nफिर गेम [30] मिनट के लिए खुलेंगे।\n\nकॉल और मैसेज हमेशा खुले हैं। किसी दिन नियम ठीक न लगे तो शुरू होने से पहले बताना, बाद में नहीं।',
    },
    { type: 'heading', text: 'How will a clever child get around it?' },
    {
      type: 'list',
      items: [
        '**Your PIN.** They have watched you type it. Change it, and turn your hand.',
        '**The browser.** Games run inside it too. Block the browser during study, or keep one that you can see.',
        '**Another phone.** A cousin’s, or grandfather’s. Tell the whole house the rule.',
        '**A second user or a reset.** Phones on Android 17 ask for the PIN for both.[^5] On older phones, glance at the phone once a week: is your control still on?',
        '**“My homework is on the phone.”** Often true. Sit near, let the homework be copied into the notebook, and close it.',
      ],
    },
    {
      type: 'paragraph',
      text: 'No lock is perfect, and a phone that is only a prison teaches nothing. Every few months, loosen one thing that the child has handled well, and say that you noticed.',
    },
    {
      type: 'product',
      status: 'planned',
      text: 'Focus Lock is our Android app for this. It keeps games, videos, social apps and browsers closed until today’s study in TopperRoot is done from checked answers, then opens them by itself. It is built, but was not on the Play Store on 1 January 2027, so use one of the ways above for now.',
      href: '/products/focus-lock',
      label: 'See what Focus Lock will do',
    },
  ],
  hindiSummary: [
    'घर का एक ही फ़ोन हो तो पढ़ाई वाला ऐप “पिन” कर दीजिए। बाहर निकलने के लिए आपका पिन लगेगा।',
    'बच्चे का अपना एंड्रॉइड फ़ोन हो तो Google के Family Link में गेम “Blocked” रखिए और काम देखकर खोलिए।',
    'iPhone पर Settings, Family, बच्चे का नाम, फिर Screen Time।',
    'ये सब घड़ी देखकर खुलते हैं, पढ़ाई देखकर नहीं। कॉपी आपको ही देखनी होगी।',
    'पढ़ाई पूरी होने का सबूत पहले तय कीजिए, जैसे दस सवाल हल और जाँचे हुए।',
  ],
  faqs: [
    {
      question: 'Is there an app that checks homework and then unlocks games?',
      answer: 'Some apps ask a few quiz questions before a game opens. That shows the child answered a quiz, not that the homework is done. Our own app, Focus Lock, will open on the day’s study in TopperRoot, and is not on the Play Store yet. Homework on paper still needs a parent’s eye.',
    },
    {
      question: 'Should WhatsApp be locked too?',
      answer: 'Ask whether the school sends homework there and whether relatives call on it. If yes, leave it open and mute the groups that only send videos. Calls and messages should always work, so that the child can reach you.',
    },
    {
      question: 'At what age should a child get their own phone?',
      answer: 'There is no single right age. Ask what the phone is for. If it is only to call you from tuition, a simple phone without internet does the job. A smartphone can wait until the child keeps a study-first rule on yours.',
    },
  ],
  sources: [
    { label: 'Pin and unpin screens', publisher: 'Google, Android Help', url: 'https://support.google.com/android/answer/9455138?hl=en', checkedOn: '2027-01-01' },
    { label: 'Set app time limits on your child’s device', publisher: 'Google For Families Help', url: 'https://support.google.com/families/answer/15957417?hl=en', checkedOn: '2027-01-01' },
    { label: 'Set a schedule on your child’s device', publisher: 'Google For Families Help', url: 'https://support.google.com/families/answer/15938652?hl=en', checkedOn: '2027-01-01' },
    { label: 'Get started with Family Link', publisher: 'Google For Families Help', url: 'https://support.google.com/families/answer/7101025?hl=en', checkedOn: '2027-01-01' },
    { label: 'Set up parental controls on an Android device', publisher: 'Google, Android Help', url: 'https://support.google.com/android/answer/16766047?hl=en', checkedOn: '2027-01-01' },
    { label: 'Use Screen Time to manage your child’s iPhone or iPad', publisher: 'Apple Support', url: 'https://support.apple.com/en-us/108806', checkedOn: '2027-01-01' },
    { label: 'Set up parental controls to manage your child’s iPhone or iPad', publisher: 'Apple Support', url: 'https://support.apple.com/en-us/105121', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'Give “study” a clear finish line',
    text: 'TopperRoot shows today’s plan and checks the answers, so both of you can see when it is done.',
    href: '/topperroot',
    label: 'See TopperRoot',
  },
};
