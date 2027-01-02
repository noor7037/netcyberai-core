import { ASSISTANT_NAMES } from '@/lib/mcp/assistant-names';
// Help Center guides (C129): one task per guide, 3 to 7 steps, written from
// the screens as they are today. Button and field names are quoted exactly
// as the screen shows them (the app's screens are in English, so the Hindi
// text keeps those names in English, in quotes).
//
// Hindi is a first translation and has NOT been reviewed by the founder:
// HINDI_REVIEWED stays false, and every Hindi page says so, until Noor
// approves it. test/help/help.test.ts checks every guide has both
// languages, 3 to 7 steps, and related guides that exist.

const GPT = ASSISTANT_NAMES.openai;

export type HelpLang = 'en' | 'hi';
export const HELP_LANGS: readonly HelpLang[] = ['en', 'hi'];
export const HINDI_REVIEWED = false;

export type L = Record<HelpLang, string>;

export type HelpCategoryId = 'account' | 'students' | 'daily' | 'support';
export const HELP_CATEGORIES: readonly { id: HelpCategoryId; label: L }[] = [
  { id: 'account', label: { en: 'Sign-in and account', hi: 'साइन-इन और खाता' } },
  { id: 'students', label: { en: 'Students and families', hi: 'विद्यार्थी और परिवार' } },
  { id: 'daily', label: { en: 'Daily work', hi: 'रोज़ का काम' } },
  { id: 'support', label: { en: 'Getting started and support', hi: 'शुरुआत और सहायता' } },
];

// Who the guide is for: everyone, the office (principal and school admin),
// or teachers too.
export type HelpAudience = 'everyone' | 'office' | 'office_and_teachers';
export const AUDIENCE_LABEL: Record<HelpAudience, L> = {
  everyone: { en: 'For everyone', hi: 'सभी के लिए' },
  office: { en: 'For the principal and school admin', hi: 'प्रिंसिपल और स्कूल एडमिन के लिए' },
  office_and_teachers: { en: 'For the office and teachers', hi: 'कार्यालय और शिक्षकों के लिए' },
};

export type HelpArticle = {
  slug: string;
  category: HelpCategoryId;
  audience: HelpAudience;
  title: L;
  summary: L;
  steps: readonly L[]; // 3 to 7
  tips?: readonly L[];
  // Where the task starts, when it is a page of the app or the website.
  start?: { href: string; label: L };
  related: readonly string[];
  // Extra words people search with (English, Hindi and Hinglish).
  keywords: readonly string[];
};

export const HELP_ARTICLES: readonly HelpArticle[] = [
  {
    slug: 'sign-in',
    category: 'account',
    audience: 'everyone',
    title: { en: 'Sign in, with or without an authenticator app', hi: 'साइन इन करें, authenticator ऐप के साथ या उसके बिना' },
    summary: {
      en: 'Password first, then one 6-digit code: from your authenticator app if you have one, otherwise from our email.',
      hi: 'पहले पासवर्ड, फिर एक 6 अंकों का कोड: authenticator ऐप हो तो उससे, नहीं तो हमारे ईमेल से।',
    },
    steps: [
      { en: 'Open the sign-in page. Enter your email or mobile number and your password, then press “Sign in”.', hi: 'साइन-इन पेज खोलें। अपना ईमेल या मोबाइल नंबर और पासवर्ड लिखें, फिर “Sign in” दबाएँ।' },
      { en: 'If your account has an authenticator app: open it on your phone and type the 6-digit code shown for SchoolingRoot. It changes every 30 seconds.', hi: 'अगर आपके खाते में authenticator ऐप जुड़ा है: फ़ोन पर ऐप खोलें और SchoolingRoot के लिए दिख रहा 6 अंकों का कोड लिखें। यह हर 30 सेकंड में बदलता है।' },
      { en: 'If it has none: open the email we just sent you and type its 6-digit code. Only the newest email’s code works.', hi: 'अगर ऐप नहीं जुड़ा है: हमारा अभी भेजा गया ईमेल खोलें और उसका 6 अंकों का कोड लिखें। केवल सबसे नए ईमेल का कोड चलता है।' },
      { en: '“Don’t ask for a code on this device for 30 days” is already ticked for the emailed code. On a shared computer, untick it. With an authenticator app, tick it yourself, on your own device only.', hi: 'ईमेल वाले कोड के लिए “Don’t ask for a code on this device for 30 days” पर टिक पहले से लगा है। साझा कंप्यूटर पर टिक हटा दें। authenticator ऐप हो तो टिक ख़ुद लगाएँ, और केवल अपने निजी डिवाइस पर।' },
      { en: 'If you work in more than one school, choose the school to open. You can switch later without signing out.', hi: 'अगर आप एक से ज़्यादा स्कूलों में काम करते हैं, तो जो स्कूल खोलना है उसे चुनें। बाद में साइन आउट किए बिना बदल सकते हैं।' },
    ],
    tips: [
      { en: 'The two codes are different: the authenticator code is never emailed, and the email code is never in the app.', hi: 'दोनों कोड अलग हैं: authenticator का कोड कभी ईमेल नहीं होता, और ईमेल का कोड कभी ऐप में नहीं होता।' },
      { en: 'No email after a minute? Check spam, then use “Send a new code”.', hi: 'एक मिनट में ईमेल नहीं आया? Spam देखें, फिर “Send a new code” दबाएँ।' },
      { en: 'You can also choose “Email me a sign-in code instead” and sign in without typing your password.', hi: 'आप “Email me a sign-in code instead” चुनकर बिना पासवर्ड लिखे भी साइन इन कर सकते हैं।' },
    ],
    start: { href: '/login', label: { en: 'Sign-in page', hi: 'साइन-इन पेज' } },
    related: ['forgot-password', 'set-up-authenticator', 'send-staff-reset-code'],
    keywords: ['login', 'log in', 'otp', 'code', 'mfa', '2fa', 'two factor', 'लॉगिन', 'ओटीपी', 'कोड', 'login nahi ho raha', 'sign in nahi ho raha'],
  },
  {
    slug: 'forgot-password',
    category: 'account',
    audience: 'everyone',
    title: { en: 'Forgot your password', hi: 'पासवर्ड भूल गए' },
    summary: { en: 'Get a 6-digit code by email and choose a new password.', hi: 'ईमेल पर 6 अंकों का कोड पाएँ और नया पासवर्ड चुनें।' },
    steps: [
      { en: 'On the sign-in page, choose “Forgot password?” under the password box.', hi: 'साइन-इन पेज पर पासवर्ड बॉक्स के नीचे “Forgot password?” चुनें।' },
      { en: 'Enter the email or mobile number your school registered and press “Send code”. We email you a 6-digit code.', hi: 'स्कूल में दर्ज अपना ईमेल या मोबाइल नंबर लिखें और “Send code” दबाएँ। हम आपको 6 अंकों का कोड ईमेल करते हैं।' },
      { en: 'Type the code from that email, then your new password twice. Use 8 to 72 characters.', hi: 'उस ईमेल का कोड लिखें, फिर नया पासवर्ड दो बार लिखें। 8 से 72 अक्षर रखें।' },
      { en: 'Press “Save password and sign in”. If your account has an authenticator app, type its 6-digit code to finish.', hi: '“Save password and sign in” दबाएँ। अगर खाते में authenticator ऐप जुड़ा है, तो पूरा करने के लिए उसका 6 अंकों का कोड लिखें।' },
      { en: 'You are signed in, and signed out on every other device.', hi: 'आप साइन इन हो गए हैं, और बाकी सभी डिवाइस से साइन आउट हो गए हैं।' },
    ],
    tips: [
      { en: 'Only accounts your school created get an email. No email? Ask your principal or school admin to send you a reset code.', hi: 'ईमेल केवल उन्हीं खातों को जाता है जो आपके स्कूल ने बनाए हैं। ईमेल नहीं आया? अपने प्रिंसिपल या स्कूल एडमिन से reset code भेजने को कहें।' },
      { en: 'A short sentence is easy to remember and hard to guess.', hi: 'एक छोटा वाक्य याद रखना आसान और अनुमान लगाना मुश्किल होता है।' },
    ],
    start: { href: '/login', label: { en: 'Sign-in page', hi: 'साइन-इन पेज' } },
    related: ['sign-in', 'send-staff-reset-code'],
    keywords: ['reset password', 'password bhool gaya', 'password reset', 'new password', 'पासवर्ड रीसेट', 'नया पासवर्ड'],
  },
  {
    slug: 'set-up-authenticator',
    category: 'account',
    audience: 'everyone',
    title: { en: 'Set up an authenticator app', hi: 'Authenticator ऐप सेट करें' },
    summary: {
      en: 'Add an app on your phone that shows a 6-digit code at every sign-in. Optional for school staff; safer than the email code.',
      hi: 'फ़ोन पर एक ऐप जोड़ें जो हर साइन-इन पर 6 अंकों का कोड दिखाता है। स्कूल स्टाफ़ के लिए वैकल्पिक; ईमेल कोड से ज़्यादा सुरक्षित।',
    },
    steps: [
      { en: 'Install Google Authenticator or Microsoft Authenticator from your phone’s app store.', hi: 'अपने फ़ोन के app store से Google Authenticator या Microsoft Authenticator इंस्टॉल करें।' },
      { en: 'In SchoolingRoot, open “My account”. Under “Authenticator app”, press “Set up authenticator app”.', hi: 'SchoolingRoot में “My account” खोलें। “Authenticator app” के नीचे “Set up authenticator app” दबाएँ।' },
      { en: 'Confirm it is you: type your current password and press “Continue”.', hi: 'पुष्टि करें कि यह आप ही हैं: अपना मौजूदा पासवर्ड लिखें और “Continue” दबाएँ।' },
      { en: 'Scan the QR code with the app on your phone. If you cannot scan, type the setup key shown instead.', hi: 'फ़ोन के ऐप से QR कोड स्कैन करें। स्कैन न हो सके तो दिखाई गई setup key लिखें।' },
      { en: 'Type the 6-digit code the app now shows and press “Turn on authenticator”.', hi: 'ऐप में अब दिख रहा 6 अंकों का कोड लिखें और “Turn on authenticator” दबाएँ।' },
      { en: 'From now on every sign-in asks for your password and then this app’s code, with no email code.', hi: 'अब से हर साइन-इन पर पासवर्ड और फिर इस ऐप का कोड माँगा जाएगा, ईमेल कोड नहीं।' },
    ],
    tips: [
      { en: 'New phone? Use “Replace authenticator” on the same page. The new one is added first; the old one stops only after the new one works.', hi: 'नया फ़ोन? उसी पेज पर “Replace authenticator” दबाएँ। पहले नया जुड़ता है; पुराना तभी बंद होता है जब नया काम करने लगे।' },
      { en: 'Lost the phone with the app? Raise a ticket or contact SchoolingRoot support; we remove it and you set up a new one.', hi: 'ऐप वाला फ़ोन खो गया? टिकट बनाएँ या SchoolingRoot सहायता से संपर्क करें; हम उसे हटा देते हैं और आप नया सेट करते हैं।' },
    ],
    start: { href: '/app/account', label: { en: 'My account', hi: 'मेरा खाता (My account)' } },
    related: ['sign-in', 'forgot-password', 'raise-a-ticket'],
    keywords: ['2fa', 'mfa', 'totp', 'google authenticator', 'microsoft authenticator', 'qr', 'two step', 'security', 'सुरक्षा', 'ऑथेंटिकेटर'],
  },
  {
    slug: 'connect-an-assistant',
    category: 'account',
    audience: 'office',
    title: { en: `Connect Claude or ${GPT} to your school`, hi: `Claude या ${GPT} को अपने स्कूल से जोड़ें` },
    summary: {
      en: 'Paste one address into your assistant, sign in and approve. It can look things up and prepare changes; a person approves every change here.',
      hi: 'अपने असिस्टेंट में एक पता डालें, साइन इन करें और मंज़ूरी दें। यह जानकारी देख सकता है और बदलाव तैयार कर सकता है; हर बदलाव यहाँ कोई व्यक्ति मंज़ूर करता है।',
    },
    steps: [
      { en: `Easiest: in “My account”, open “AI assistants” and press Connect next to your assistant. The address is copied for you.`, hi: `सबसे आसान: “My account” में “AI assistants” खोलें और अपने असिस्टेंट के आगे Connect दबाएँ। पता अपने-आप कॉपी हो जाता है।` },
      { en: 'Or copy this address exactly, with nothing after it: https://www.netcyberai.com/api/mcp', hi: 'या यह पता बिल्कुल ऐसे ही कॉपी करें, इसके बाद कुछ न जोड़ें: https://www.netcyberai.com/api/mcp' },
      { en: `Claude: open Settings, then Connectors, then Add custom connector, and paste the address. ${GPT}: open Settings, then Connectors (developer mode may need to be on), and add the address.`, hi: `Claude: Settings, फिर Connectors, फिर Add custom connector खोलें और पता डालें। ${GPT}: Settings, फिर Connectors खोलें (developer mode चालू करना पड़ सकता है) और पता जोड़ें।` },
      { en: 'Your assistant opens SchoolingRoot. If you are already signed in on this phone or computer, just press Allow and it is connected. We email you each time an assistant is connected.', hi: 'आपका असिस्टेंट SchoolingRoot खोलता है। अगर आप इस फ़ोन या कंप्यूटर पर पहले से साइन-इन हैं, तो बस अनुमति दें दबाएँ, जुड़ जाएगा। हर बार कोई असिस्टेंट जुड़ने पर हम आपको ईमेल करते हैं।' },
      { en: 'It now shows under “Connected assistants” in “My account”. Disconnect it there at any time.', hi: 'अब यह “My account” में “Connected assistants” के नीचे दिखता है। वहाँ से इसे कभी भी हटा सकते हैं।' },
    ],
    tips: [
      { en: 'Opening the address in a web browser brings you to this guide: it works only inside an assistant.', hi: 'यह पता वेब ब्राउज़र में खोलने पर यह गाइड खुलती है: यह केवल असिस्टेंट के अंदर काम करता है।' },
      { en: 'Students appear to the assistant as codes, never by name.', hi: 'असिस्टेंट को छात्र कोड के रूप में दिखते हैं, नाम से कभी नहीं।' },
    ],
    start: { href: '/app/account', label: { en: 'My account', hi: 'मेरा खाता (My account)' } },
    related: ['set-up-authenticator', 'sign-in'],
    keywords: ['mcp', 'claude', GPT.toLowerCase(), 'connector', 'assistant', 'ai', 'connect', 'असिस्टेंट', 'कनेक्टर'],
  },
  {
    slug: 'send-staff-reset-code',
    category: 'account',
    audience: 'office',
    title: { en: 'Send a staff member a password reset code', hi: 'स्टाफ़ सदस्य को पासवर्ड reset code भेजें' },
    summary: { en: 'When a teacher or colleague cannot sign in, email them a reset code from the Staff page.', hi: 'जब कोई शिक्षक या सहकर्मी साइन इन न कर पाए, तो Staff पेज से उन्हें reset code ईमेल करें।' },
    steps: [
      { en: 'Open “Staff” from the menu.', hi: 'मेनू से “Staff” खोलें।' },
      { en: 'Find the person: type their name, email or role in the search box.', hi: 'व्यक्ति को खोजें: search बॉक्स में उनका नाम, ईमेल या role लिखें।' },
      { en: 'If their account may be in the wrong hands, tick “Also sign them out on every device”.', hi: 'अगर खाता किसी और के हाथ में होने का शक हो, तो “Also sign them out on every device” पर टिक करें।' },
      { en: 'Press “Email reset code” beside their name. The code goes to the email on their account.', hi: 'उनके नाम के पास “Email reset code” दबाएँ। कोड उनके खाते में दर्ज ईमेल पर जाता है।' },
      { en: 'Tell them to open the sign-in page, choose “Forgot password?” and enter that code with a new password.', hi: 'उनसे कहें कि साइन-इन पेज खोलें, “Forgot password?” चुनें और वह कोड नए पासवर्ड के साथ लिखें।' },
    ],
    tips: [
      { en: 'You never see or choose their password.', hi: 'आप उनका पासवर्ड कभी नहीं देखते और न चुनते हैं।' },
      { en: '“No email on file” means no code can be sent. Raise a ticket so SchoolingRoot can help.', hi: '“No email on file” का मतलब है कि कोड नहीं भेजा जा सकता। टिकट बनाएँ ताकि SchoolingRoot मदद कर सके।' },
      { en: 'Wait a minute before sending a second code to the same person.', hi: 'उसी व्यक्ति को दूसरा कोड भेजने से पहले एक मिनट रुकें।' },
    ],
    start: { href: '/app/staff', label: { en: 'Staff', hi: 'Staff' } },
    related: ['forgot-password', 'sign-in', 'raise-a-ticket'],
    keywords: ['teacher cannot login', 'staff password', 'reset code', 'teacher login nahi ho raha', 'शिक्षक लॉगिन', 'स्टाफ पासवर्ड'],
  },
  {
    slug: 'add-a-student',
    category: 'students',
    audience: 'office',
    title: { en: 'Add a student', hi: 'विद्यार्थी जोड़ें' },
    summary: { en: 'Add one student by hand, then add their guardian.', hi: 'एक विद्यार्थी को हाथ से जोड़ें, फिर उनके अभिभावक को जोड़ें।' },
    steps: [
      { en: 'Open “Students”. If the class does not exist yet, press “Manage classes”, type its name (for example 8-A) and press “Add”.', hi: '“Students” खोलें। अगर कक्षा अभी नहीं बनी है, तो “Manage classes” दबाएँ, उसका नाम लिखें (जैसे 8-A) और “Add” दबाएँ।' },
      { en: 'Press “Add student”.', hi: '“Add student” दबाएँ।' },
      { en: 'Fill in “Full name”, and if you have them “Admission number”, “Class”, “Roll number” and “Date of birth”.', hi: '“Full name” भरें, और उपलब्ध हों तो “Admission number”, “Class”, “Roll number” और “Date of birth” भी।' },
      { en: 'Under “Is this child new?”, keep “New admission” or choose “Already studying here”. Fees start from the day a new child joins.', hi: '“Is this child new?” में “New admission” रहने दें या “Already studying here” चुनें। नए बच्चे की फ़ीस उसके आने के महीने से लगती है।' },
      { en: 'Press “Save”. The student starts as “pending consent”: in the attendance list with a “Consent pending” tag, and no message goes to the family yet.', hi: '“Save” दबाएँ। विद्यार्थी “pending consent” स्थिति से शुरू होता है: हाज़िरी सूची में “Consent pending” के निशान के साथ दिखता है, और परिवार को अभी कोई संदेश नहीं जाता।' },
      { en: 'Open the student and press “Add guardian”: name, “Phone (WhatsApp)”, email and relation.', hi: 'विद्यार्थी को खोलें और “Add guardian” दबाएँ: नाम, “Phone (WhatsApp)”, ईमेल और संबंध।' },
      { en: 'Under “Consent”, press “Verify” beside the guardian, then “Grant” for the two purposes marked “required for service”. The student becomes active.', hi: '“Consent” के नीचे अभिभावक के पास “Verify” दबाएँ, फिर “required for service” वाले दोनों उद्देश्यों के लिए “Grant” दबाएँ। विद्यार्थी सक्रिय हो जाता है।' },
    ],
    tips: [
      { en: 'Adding many students? Import them from a CSV file instead.', hi: 'बहुत से विद्यार्थी जोड़ने हैं? उन्हें CSV फ़ाइल से import करें।' },
      { en: 'If the guardian’s phone or email is already on record, the screen suggests a possible sibling.', hi: 'अगर अभिभावक का फ़ोन या ईमेल पहले से दर्ज है, तो स्क्रीन संभावित भाई-बहन (possible sibling) सुझाती है।' },
    ],
    start: { href: '/app/students', label: { en: 'Students', hi: 'Students' } },
    related: ['import-students-csv', 'link-siblings', 'student-id-cards'],
    keywords: ['new admission', 'new student', 'add class', 'guardian', 'parent', 'naya student', 'नया विद्यार्थी', 'दाखिला', 'अभिभावक', 'कक्षा'],
  },
  {
    slug: 'child-leaves-or-comes-back',
    category: 'students',
    audience: 'office',
    title: { en: 'A child leaves or comes back', hi: 'बच्चा स्कूल छोड़े या वापस आए' },
    summary: { en: 'Take a child off the class lists when they leave, and put them back if they return.', hi: 'बच्चा स्कूल छोड़े तो कक्षा की सूचियों से हटाएँ, और लौटे तो वापस जोड़ें।' },
    steps: [
      { en: 'Open “Students”, then open the child.', hi: '“Students” खोलें, फिर बच्चे को खोलें।' },
      { en: 'Press “Mark as left”. Choose the “Last day” and “Why they left”, then press “Mark as left”.', hi: '“Mark as left” दबाएँ। “Last day” और “Why they left” चुनें, फिर “Mark as left” दबाएँ।' },
      { en: 'Need a transfer certificate? Press “Make transfer certificate”.', hi: 'ट्रांसफ़र सर्टिफ़िकेट चाहिए? “Make transfer certificate” दबाएँ।' },
      { en: 'If the child returns, open them and press “Bring back”. Choose the class and roll number.', hi: 'बच्चा लौटे तो उसे खोलें और “Bring back” दबाएँ। कक्षा और रोल नंबर चुनें।' },
    ],
    tips: [
      { en: 'Marks, past attendance and fees stay on record. Money still owed stays in Fees.', hi: 'अंक, पुरानी हाज़िरी और फ़ीस का रिकॉर्ड बना रहता है। बाकी पैसा Fees में रहता है।' },
      { en: 'Parents who use the Family app still see the child’s results, fees, receipts and certificates. Homework, notices and the rest of the school day stop.', hi: 'Family app वाले अभिभावक बच्चे के परिणाम, फ़ीस, रसीदें और सर्टिफ़िकेट देखते रहते हैं। होमवर्क, सूचनाएँ और स्कूल के रोज़ के काम दिखना बंद हो जाते हैं।' },
    ],
    start: { href: '/app/students', label: { en: 'Students', hi: 'Students' } },
    related: ['add-a-student', 'import-students-csv'],
    keywords: ['left school', 'transfer', 'TC', 'withdraw', 'school chhod diya', 'स्कूल छोड़ा', 'वापस'],
  },
  {
    slug: 'import-students-csv',
    category: 'students',
    audience: 'office',
    title: { en: 'Import students from a CSV file', hi: 'CSV फ़ाइल से विद्यार्थी import करें' },
    summary: { en: 'Add a whole class or school at once from a spreadsheet saved as CSV.', hi: 'CSV के रूप में सेव की गई spreadsheet से पूरी कक्षा या पूरा स्कूल एक साथ जोड़ें।' },
    steps: [
      { en: 'Create the classes first: “Students” → “Manage classes” (“Add the standard classes” adds LKG to 12, sections A to C, in one step). A row’s class must match an existing class name exactly.', hi: 'पहले कक्षाएँ बनाएँ: “Students” → “Manage classes” (“Add the standard classes” एक बार में LKG से 12 तक, सेक्शन A से C, जोड़ देता है)। हर row की कक्षा का नाम किसी मौजूदा कक्षा से ठीक-ठीक मिलना चाहिए।' },
      { en: 'Prepare the file with these column names: name (required), admission_no, class_name, roll_no, dob (as YYYY-MM-DD) and gender (male, female or transgender, as Aadhaar prints it, or empty). Save it as CSV.', hi: 'फ़ाइल इन column नामों के साथ तैयार करें: name (ज़रूरी), admission_no, class_name, roll_no, dob (YYYY-MM-DD रूप में) और gender (male, female या transgender, जैसा आधार पर छपा है, या खाली)। इसे CSV के रूप में सेव करें।' },
      { en: 'In “Students”, press “Import CSV” and choose the file.', hi: '“Students” में “Import CSV” दबाएँ और फ़ाइल चुनें।' },
      { en: 'Press “Check file” first. It lists every row with a problem and imports nothing.', hi: 'पहले “Check file” दबाएँ। यह गड़बड़ी वाली हर row दिखाता है और कुछ भी import नहीं करता।' },
      { en: 'Fix the rows in your file, choose it again, and press “Import”.', hi: 'अपनी फ़ाइल में वे rows ठीक करें, फ़ाइल फिर चुनें और “Import” दबाएँ।' },
      { en: 'Read the result. If any row has a problem, nothing is imported and every row to correct is listed; correct them and import the file again. Every imported student starts as “pending consent”.', hi: 'नतीजा पढ़ें। किसी भी row में गड़बड़ी हो तो कुछ भी import नहीं होता और ठीक करने वाली हर row दिखाई जाती है; उन्हें ठीक करके फ़ाइल फिर से import करें। हर import किया गया विद्यार्थी “pending consent” से शुरू होता है।' },
    ],
    tips: [
      { en: 'Uploading the exact same file again is safe: it does not create duplicates.', hi: 'वही फ़ाइल दोबारा upload करना सुरक्षित है: इससे duplicate नहीं बनते।' },
      { en: 'Optional columns guardian_name, guardian_relation, guardian_phone and guardian_email add each child’s guardian and link them; brothers and sisters with the same number share one. The import never records consent: each guardian still needs it. A phone or email alone only suggests possible siblings; you confirm each one.', hi: 'वैकल्पिक columns guardian_name, guardian_relation, guardian_phone और guardian_email से हर बच्चे का अभिभावक जुड़ता और लिंक होता है; एक ही नंबर वाले भाई-बहनों का एक ही अभिभावक बनता है। Import कभी सहमति दर्ज नहीं करता: हर अभिभावक की सहमति अभी भी चाहिए। केवल फ़ोन या email संभावित भाई-बहन ही सुझाते हैं; हर एक की पुष्टि आप करते हैं।' },
      { en: 'Leave gender empty when you do not know it: the child is “Not given”, and the student data check lists them for you to fill in.', hi: 'लिंग पता न हो तो खाली छोड़ें: बच्चा “Not given” रहता है, और विद्यार्थी डेटा जाँच उसे भरने के लिए दिखाती है।' },
    ],
    start: { href: '/app/students', label: { en: 'Students', hi: 'Students' } },
    related: ['add-a-student', 'link-siblings'],
    keywords: ['excel', 'spreadsheet', 'bulk', 'upload', 'csv', 'sheet', 'bulk upload', 'एक्सेल', 'सूची', 'अपलोड'],
  },
  {
    slug: 'link-siblings',
    category: 'students',
    audience: 'office',
    title: { en: 'Link brothers and sisters into one family', hi: 'भाई-बहनों को एक परिवार में जोड़ें' },
    summary: { en: 'Link siblings so the school sees one family. Nothing is linked until the office confirms it.', hi: 'भाई-बहनों को जोड़ें ताकि स्कूल को एक परिवार दिखे। कार्यालय की पुष्टि के बिना कुछ नहीं जुड़ता।' },
    steps: [
      { en: 'Open “Students” and open one of the children.', hi: '“Students” खोलें और बच्चों में से किसी एक को खोलें।' },
      { en: 'In the “Siblings” panel, press “+ Link a sibling”.', hi: '“Siblings” पैनल में “+ Link a sibling” दबाएँ।' },
      { en: 'Find the brother or sister by name, admission number or guardian phone.', hi: 'भाई या बहन को नाम, admission number या अभिभावक के फ़ोन से खोजें।' },
      { en: 'Press “Link as sibling” beside the right student. Both now show in one family, with its guardians.', hi: 'सही विद्यार्थी के पास “Link as sibling” दबाएँ। अब दोनों एक परिवार में, उसके अभिभावकों के साथ दिखते हैं।' },
      { en: 'Linked the wrong child? Press “Remove from family” beside them. The other children stay in the family.', hi: 'ग़लत बच्चा जुड़ गया? उसके पास “Remove from family” दबाएँ। बाकी बच्चे परिवार में बने रहते हैं।' },
    ],
    tips: [
      { en: 'When you add a guardian whose phone or email is already on record, the screen shows “Possible sibling”. Press “Link to this guardian and family” only if it is the same person.', hi: 'जब आप ऐसा अभिभावक जोड़ते हैं जिसका फ़ोन या ईमेल पहले से दर्ज है, तो स्क्रीन “Possible sibling” दिखाती है। “Link to this guardian and family” तभी दबाएँ जब वह वही व्यक्ति हो।' },
      { en: 'The same guardian entered twice? Use “Merge duplicate guardians” in the family panel.', hi: 'एक ही अभिभावक दो बार दर्ज है? परिवार पैनल में “Merge duplicate guardians” का उपयोग करें।' },
      { en: 'A teacher sees a family only through students of their own classes.', hi: 'शिक्षक को परिवार केवल अपनी कक्षाओं के विद्यार्थियों के ज़रिए दिखता है।' },
    ],
    start: { href: '/app/students', label: { en: 'Students', hi: 'Students' } },
    related: ['add-a-student', 'import-students-csv'],
    keywords: ['sibling', 'brother', 'sister', 'family', 'same parent', 'bhai behen', 'भाई', 'बहन', 'परिवार', 'सिबलिंग'],
  },
  {
    slug: 'student-id-cards',
    category: 'students',
    audience: 'office_and_teachers',
    title: { en: 'Issue a student ID card and scan its QR code', hi: 'विद्यार्थी का ID card जारी करें और उसका QR कोड स्कैन करें' },
    summary: { en: 'Each card carries a QR code that opens that student’s record for staff of your school only.', hi: 'हर कार्ड पर एक QR कोड होता है जो केवल आपके स्कूल के स्टाफ़ के लिए उस विद्यार्थी का रिकॉर्ड खोलता है।' },
    steps: [
      { en: 'Open “Students”, open the student, and press “ID card”.', hi: '“Students” खोलें, विद्यार्थी को खोलें और “ID card” दबाएँ।' },
      { en: 'Choose one of the five card designs. The preview shows the front and the back at the real card size. The principal’s or school admin’s choice is kept for the whole school.', hi: 'पाँच कार्ड डिज़ाइन में से एक चुनें। झलक में कार्ड का आगे और पीछे का हिस्सा असली नाप में दिखता है। प्रधानाचार्य या स्कूल एडमिन की पसंद पूरे स्कूल के लिए रहती है।' },
      { en: 'Press “Issue ID card”. The card appears with its small QR code.', hi: '“Issue ID card” दबाएँ। कार्ड अपने छोटे QR कोड के साथ दिखता है।' },
      { en: 'Press “Print” and print it on card paper. For a whole class, press “Print cards for a class”, choose the class, issue any missing cards, and print: the cards come at their exact size, several to an A4 sheet.', hi: '“Print” दबाएँ और इसे कार्ड पेपर पर प्रिंट करें। पूरी कक्षा के लिए “Print cards for a class” दबाएँ, कक्षा चुनें, बाकी कार्ड जारी करें और प्रिंट करें: कार्ड असली नाप में, एक A4 शीट पर कई आते हैं।' },
      { en: 'To use it: press “Scan” in the app and point the phone’s camera at the card. If the camera does not open, press “Take a photo of the card”. The phone’s own camera or Google Lens also opens the card; staff who are signed in then see the student.', hi: 'उपयोग के लिए: ऐप में “Scan” दबाएँ और फ़ोन का कैमरा कार्ड की ओर करें। कैमरा न खुले तो “Take a photo of the card” दबाएँ। फ़ोन का अपना कैमरा या Google Lens भी कार्ड खोल देता है; साइन इन किया हुआ स्टाफ़ तब विद्यार्थी को देखता है।' },
      { en: 'Card lost? Open the same page and press “Report lost / cancel”. The old QR code stops working at once.', hi: 'कार्ड खो गया? वही पेज खोलें और “Report lost / cancel” दबाएँ। पुराना QR कोड तुरंत बंद हो जाता है।' },
      { en: 'To give a new card, press “Reissue (the current card stops working)” and print again.', hi: 'नया कार्ड देने के लिए “Reissue (the current card stops working)” दबाएँ और फिर प्रिंट करें।' },
    ],
    tips: [
      { en: 'A card from another school, or a revoked one, shows a message and opens nothing.', hi: 'किसी दूसरे स्कूल का या रद्द किया गया कार्ड केवल एक संदेश दिखाता है और कुछ नहीं खोलता।' },
      { en: 'The QR code holds no personal details: it is only a key that your school’s signed-in staff can use.', hi: 'QR कोड में कोई निजी जानकारी नहीं होती: यह केवल एक चाबी है जिसे आपके स्कूल का साइन-इन किया हुआ स्टाफ़ ही इस्तेमाल कर सकता है।' },
    ],
    start: { href: '/app/students', label: { en: 'Students', hi: 'Students' } },
    related: ['add-a-student', 'mark-attendance'],
    keywords: ['id card', 'identity card', 'qr', 'scan', 'lost card', 'reissue', 'print card', 'पहचान पत्र', 'आईडी कार्ड', 'स्कैन'],
  },
  {
    slug: 'mark-attendance',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Mark attendance for a class', hi: 'कक्षा की उपस्थिति दर्ज करें' },
    summary: { en: 'Everyone starts as present. Tap only the students who are absent, late or on leave, then submit. It works with no internet too.', hi: 'सभी शुरू में present माने जाते हैं। केवल absent, late या छुट्टी वाले विद्यार्थियों पर टैप करें, फिर submit करें। इंटरनेट न हो तब भी चलता है।' },
    steps: [
      { en: 'Open “Attendance” and choose the class under “Class”.', hi: '“Attendance” खोलें और “Class” के नीचे कक्षा चुनें।' },
      { en: 'Every student is “Present” to begin with. For a student who is not, tap “Absent”, “Late” or “On leave” beside their name. “Present all” puts everyone back to present.', hi: 'शुरू में हर विद्यार्थी “Present” होता है। जो नहीं है, उसके नाम के पास “Absent”, “Late” या “On leave” पर टैप करें। “Present all” से सब फिर present हो जाते हैं।' },
      { en: 'Check the list once, then press “Submit attendance” at the bottom. With no internet it is kept on the phone, the line at the top says how many changes are waiting, and it is sent when the internet is back.', hi: 'सूची एक बार जाँचें, फिर नीचे “Submit attendance” दबाएँ। इंटरनेट न हो तो हाज़िरी फ़ोन पर रहती है, ऊपर की पंक्ति बताती है कि कितने बदलाव भेजने बाकी हैं, और इंटरनेट आते ही भेज दी जाती है।' },
      { en: 'Made a mistake after submitting? Tap the right status beside the student. If a note is asked for, type the “Reason for the change” and press “Save correction”.', hi: 'Submit करने के बाद ग़लती दिखी? विद्यार्थी के पास सही status पर टैप करें। अगर कारण माँगा जाए, तो “Reason for the change” लिखें और “Save correction” दबाएँ।' },
      { en: 'A past date shows “Locked (past date)” and cannot be changed here.', hi: 'पिछली तारीख़ पर “Locked (past date)” दिखता है और उसे यहाँ बदला नहीं जा सकता।' },
    ],
    tips: [
      { en: 'When a parent has told the school about leave in TopperRoot, “On leave” is already chosen for that day and “Leave told by the parent” stands under the name. You still check it and submit.', hi: 'जब अभिभावक ने TopperRoot में छुट्टी बताई हो, तो उस दिन “On leave” पहले से चुना होता है और नाम के नीचे “Leave told by the parent” दिखता है। जाँचकर submit आप ही करते हैं।' },
      { en: 'A teacher sees only their own classes. The office sees every class.', hi: 'शिक्षक को केवल अपनी कक्षाएँ दिखती हैं। कार्यालय को सभी कक्षाएँ दिखती हैं।' },
      { en: '“No students in this class” means the class has no students yet. A student whose consent is pending is listed, with a “Consent pending” tag.', hi: '“No students in this class” का मतलब है कि कक्षा में अभी विद्यार्थी नहीं हैं। जिस विद्यार्थी की सहमति बाकी है, वह “Consent pending” के निशान के साथ दिखता है।' },
      { en: 'If someone else marked the class first, their marks stay. You see “Already marked differently” and can press “Save mine as a correction”.', hi: 'अगर किसी और ने कक्षा की हाज़िरी पहले लगा दी, तो उनकी हाज़िरी रहती है। आपको “Already marked differently” दिखता है और आप “Save mine as a correction” दबा सकते हैं।' },
      { en: 'The office can enter or correct a past day: choose the “Day”, write the “Reason”, then tap the mark. The school sets how many days back in Settings.', hi: 'दफ़्तर पिछले दिन की हाज़िरी दर्ज या ठीक कर सकता है: “Day” चुनें, “Reason” लिखें, फिर निशान पर टैप करें। कितने दिन पीछे तक, यह स्कूल Settings में तय करता है।' },
      { en: 'Marks made with no internet that arrive after the day ended are not lost: they wait for the office, which presses “Apply these marks” or “Dismiss”.', hi: 'बिना इंटरनेट के लगी हाज़िरी अगर दिन ख़त्म होने के बाद पहुँचे तो खोती नहीं: वह दफ़्तर का इंतज़ार करती है, जो “Apply these marks” या “Dismiss” दबाता है।' },
      { en: 'Where the school sends absence messages on WhatsApp, they wait 10 minutes. Correct a wrong “Absent” in that time and the parent hears nothing. Correct it later the same day and the parent gets a second message saying the child was at school.', hi: 'जहाँ स्कूल WhatsApp पर अनुपस्थिति का संदेश भेजता है, वहाँ संदेश 10 मिनट रुकता है। उतने समय में ग़लत “Absent” ठीक कर दें तो अभिभावक को कुछ नहीं जाता। उसी दिन बाद में ठीक करें तो अभिभावक को दूसरा संदेश जाता है कि बच्चा स्कूल में था।' },
      { en: 'Every correction is recorded with who made it and why.', hi: 'हर सुधार इस जानकारी के साथ दर्ज होता है कि किसने और क्यों किया।' },
    ],
    start: { href: '/app/attendance', label: { en: 'Attendance', hi: 'Attendance' } },
    related: ['student-id-cards', 'add-a-student', 'raise-a-ticket'],
    keywords: ['attendance', 'absent', 'present', 'late', 'roll call', 'register', 'haziri', 'हाज़िरी', 'उपस्थिति', 'अनुपस्थित'],
  },
  {
    slug: 'use-my-day',
    category: 'daily',
    audience: 'everyone',
    title: { en: 'Start your day from My Day', hi: 'मेरा दिन से अपना दिन शुरू करें' },
    summary: {
      en: 'My Day opens when you sign in. It lists what is waiting for you today, counted from your school’s own records, and each card opens the right screen in one tap.',
      hi: 'साइन इन करते ही मेरा दिन खुलता है। इसमें आज के बाकी काम दिखते हैं, जो आपके स्कूल के अपने रिकॉर्ड से गिने जाते हैं, और हर कार्ड एक टैप में सही स्क्रीन खोलता है।',
    },
    steps: [
      { en: 'Sign in. My Day opens by itself; you can always return to it from My Day at the top of the menu.', hi: 'साइन इन करें। मेरा दिन अपने-आप खुलता है; मेनू में सबसे ऊपर मेरा दिन से कभी भी यहाँ लौट सकते हैं।' },
      { en: 'Read the cards under things need you today. A teacher sees their own classes; the office and the principal see the whole school.', hi: 'आज … काम आपका इंतज़ार कर रहे हैं के नीचे के कार्ड पढ़ें। शिक्षक को अपनी कक्षाएँ दिखती हैं; दफ़्तर और प्रधानाचार्य को पूरा स्कूल।' },
      { en: 'Tap a card to open it. For example, Mark attendance: 5-A opens Attendance with that class already chosen.', hi: 'खोलने के लिए कार्ड पर टैप करें। जैसे हाज़िरी लगाएँ: 5-A से हाज़िरी खुलती है और वह कक्षा पहले से चुनी होती है।' },
      { en: 'When the work is done the card moves to Done today. With nothing waiting, the page says so.', hi: 'काम पूरा होने पर कार्ड आज हो चुके काम में चला जाता है। कुछ बाकी न हो तो पेज वही बताता है।' },
    ],
    tips: [
      { en: 'Why this? under a card says, in one line, the rule that put it there.', hi: 'कार्ड के नीचे यह क्यों दिख रहा है? एक पंक्ति में बताता है कि वह किस नियम से यहाँ आया।' },
      { en: 'There is no attendance card on a Sunday.', hi: 'रविवार को हाज़िरी का कार्ड नहीं आता।' },
    ],
    start: { href: '/app/my-day', label: { en: 'My Day', hi: 'मेरा दिन' } },
    related: ['mark-attendance', 'add-a-student', 'raise-a-ticket'],
    keywords: ['home', 'today', 'my day', 'dashboard', 'tasks', 'cards', 'आज', 'मेरा दिन', 'होम', 'aaj ka kaam'],
  },
  {
    slug: 'student-page',
    category: 'students',
    audience: 'office',
    title: { en: 'A student’s page: guardians, verification and consent', hi: 'विद्यार्थी का पेज: अभिभावक, पुष्टि और सहमति' },
    summary: {
      en: 'Each student has one page. Guardians are linked and verified there, and each consent a guardian gives or withdraws is recorded there.',
      hi: 'हर विद्यार्थी का एक पेज होता है। वहीं अभिभावक जोड़े और उनकी पुष्टि की जाती है, और अभिभावक की दी या वापस ली गई हर सहमति वहीं दर्ज होती है।',
    },
    steps: [
      { en: 'Open Students and tap the student’s name.', hi: 'Students खोलें और विद्यार्थी के नाम पर टैप करें।' },
      { en: 'Under “Guardians”, press “+ Add guardian” and enter the parent’s name, relation and mobile number.', hi: '“Guardians” के नीचे “+ Add guardian” दबाएँ और अभिभावक का नाम, रिश्ता और मोबाइल नंबर भरें।' },
      { en: 'Under “Consent”, press “Verify” beside the guardian and choose how you confirmed who they are.', hi: '“Consent” के नीचे अभिभावक के पास “Verify” दबाएँ और चुनें कि आपने उनकी पहचान कैसे पक्की की।' },
      { en: 'For each purpose the guardian agrees to, press “Grant”. If they later change their mind, press “Withdraw”.', hi: 'अभिभावक जिस-जिस उद्देश्य के लिए हाँ कहें, उसके लिए “Grant” दबाएँ। बाद में मन बदलें तो “Withdraw” दबाएँ।' },
    ],
    tips: [
      { en: '“Edit” changes the student’s details. “ID card” makes the card with its QR code.', hi: '“Edit” से विद्यार्थी की जानकारी बदलती है। “ID card” से QR कोड वाला कार्ड बनता है।' },
      { en: 'When a parent asks to see, correct or delete their child’s data, press “+ Log request” so it is followed to the end.', hi: 'जब कोई अभिभावक अपने बच्चे का डेटा देखने, सुधारने या हटाने को कहे, “+ Log request” दबाएँ ताकि वह अंत तक पूरा हो।' },
      { en: 'When both purposes marked “required for service” are granted by a verified guardian, the student becomes active. Withdrawing either one returns the student to “pending consent”.', hi: 'जब पुष्टि किया हुआ अभिभावक “required for service” वाले दोनों उद्देश्यों की सहमति दे देता है, विद्यार्थी सक्रिय हो जाता है। इनमें से कोई एक वापस लेने पर विद्यार्थी फिर “pending consent” में चला जाता है।' },
      { en: 'Consent is never edited: a change is recorded as a new line, and the old one stays in the history.', hi: 'सहमति कभी बदली नहीं जाती: बदलाव नई पंक्ति में दर्ज होता है, और पुरानी पंक्ति इतिहास में रहती है।' },
    ],
    start: { href: '/app/students', label: { en: 'Students', hi: 'Students' } },
    related: ['class-consent', 'add-a-student', 'link-siblings', 'student-id-cards'],
    keywords: ['guardian', 'parent', 'consent', 'verify', 'pending consent', 'profile', 'data request', 'अभिभावक', 'सहमति', 'पुष्टि', 'consent kaise le', 'parent kaise jode'],
  },
  {
    slug: 'taught-today',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Record what was taught today', hi: 'आज क्या पढ़ाया, यह दर्ज करें' },
    summary: {
      en: 'One tap per class and subject says what happened in today’s lesson. It is what the daily message to parents will be built from.',
      hi: 'हर कक्षा और विषय के लिए एक टैप बताता है कि आज के पाठ में क्या हुआ। अभिभावकों को जाने वाला रोज़ का संदेश इसी से बनेगा।',
    },
    steps: [
      { en: 'Open Academics. Each row is one class and subject you teach.', hi: 'Academics खोलें। हर पंक्ति एक कक्षा और विषय है जो आप पढ़ाते हैं।' },
      { en: 'If the row shows “Next:”, one tap on “Taught today” records that topic as taught.', hi: 'अगर पंक्ति में “Next:” दिखे, तो “Taught today” पर एक टैप उस विषय-बिंदु को पढ़ाया हुआ दर्ज कर देता है।' },
      { en: 'Or type the “Topic taught” and tap what happened: “Taught”, “Partly taught”, “Delayed” or “Not taught”. It is saved at once.', hi: 'या “Topic taught” लिखें और जो हुआ उस पर टैप करें: “Taught”, “Partly taught”, “Delayed” या “Not taught”। यह तुरंत सेव हो जाता है।' },
      { en: 'A row that shows “Not recorded” has nothing saved for today yet.', hi: 'जिस पंक्ति में “Not recorded” लिखा है, उसमें आज के लिए अभी कुछ सेव नहीं है।' },
      { en: 'Made a mistake? Tap the right one; the newest choice replaces the earlier one for today.', hi: 'ग़लती हो गई? सही विकल्प पर टैप करें; आज के लिए नया चुनाव पुराने की जगह ले लेता है।' },
      { en: 'To plan the year, open “Syllabus map” in the row, write one topic per line as Chapter | Topic, and press “Add topics”.', hi: 'साल की योजना के लिए पंक्ति में “Syllabus map” खोलें, हर पंक्ति में एक विषय-बिंदु Chapter | Topic के रूप में लिखें, और “Add topics” दबाएँ।' },
      { en: 'To add a whole syllabus at once, open the “Coverage” tab. Under “Your school’s own syllabus”, photograph the contents page of the book, choose a PDF, fill one spreadsheet for every class, or type it. Check the chapters, then press “Save the syllabus”.', hi: 'पूरा पाठ्यक्रम एक साथ जोड़ने के लिए “Coverage” टैब खोलें। “Your school’s own syllabus” में किताब की विषय-सूची की फ़ोटो लें, PDF चुनें, सभी कक्षाओं की एक स्प्रेडशीट भरें, या टाइप करें। अध्याय जाँचें, फिर “Save the syllabus” दबाएँ।' },
    ],
    tips: [
      { en: 'One tap also fills the classwork log and prepares the day’s message to parents. Nothing is sent to parents yet.', hi: 'एक टैप से कक्षा-कार्य का रजिस्टर भी भरता है और अभिभावकों का दिन का संदेश तैयार होता है। अभी अभिभावकों को कुछ भेजा नहीं जाता।' },
      { en: 'With no internet the tap is kept on the phone and sent when the internet is back.', hi: 'इंटरनेट न हो तो टैप फ़ोन पर रहता है और इंटरनेट आते ही भेज दिया जाता है।' },
      { en: 'No rows? A teacher sees only the classes and subjects assigned to them. Ask your school admin to assign yours.', hi: 'कोई पंक्ति नहीं? शिक्षक को सिर्फ़ वही कक्षाएँ और विषय दिखते हैं जो उन्हें दिए गए हैं। अपने स्कूल एडमिन से कहें।' },
    ],
    start: { href: '/app/syllabus', label: { en: 'Taught today', hi: 'Taught today' } },
    related: ['mark-attendance', 'use-my-day', 'raise-a-ticket'],
    keywords: ['syllabus', 'state board', 'upload', 'lesson', 'topic', 'taught', 'academics', 'class log', 'पाठ', 'पढ़ाया', 'सिलेबस', 'aaj kya padhaya'],
  },
  {
    slug: 'timetable',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Fill and read the timetable', hi: 'समय-सारणी भरें और देखें' },
    summary: {
      en: 'The office fills each class’s week, one period at a time or from a CSV file. A teacher sees their own week. A teacher can never be in two classes at once.',
      hi: 'दफ़्तर हर कक्षा का हफ़्ता भरता है, एक-एक पीरियड या CSV फ़ाइल से। शिक्षक को अपना हफ़्ता दिखता है। एक शिक्षक एक ही समय पर दो कक्षाओं में नहीं हो सकता।',
    },
    steps: [
      { en: 'Open “Timetable” and choose the class under “Class”. Each block is a day; each line is a period.', hi: '“Timetable” खोलें और “Class” के नीचे कक्षा चुनें। हर खाना एक दिन है; हर पंक्ति एक पीरियड।' },
      { en: 'Tap a period. Choose the “Subject” and the “Teacher”, then press “Save period”.', hi: 'किसी पीरियड पर टैप करें। “Subject” और “Teacher” चुनें, फिर “Save period” दबाएँ।' },
      { en: 'If that teacher is already teaching another class at that time, the period is not saved and the screen names the other class. Choose another teacher or another period.', hi: 'अगर वह शिक्षक उस समय पहले से दूसरी कक्षा पढ़ा रहा है, तो पीरियड सेव नहीं होता और स्क्रीन दूसरी कक्षा का नाम बताती है। दूसरा शिक्षक या दूसरा पीरियड चुनें।' },
      { en: 'To empty a period, tap it and press “Clear this period”.', hi: 'पीरियड खाली करने के लिए उस पर टैप करें और “Clear this period” दबाएँ।' },
      { en: 'To fill many periods at once, open “Import from CSV”, choose the file and press “Import”.', hi: 'एक साथ कई पीरियड भरने के लिए “Import from CSV” खोलें, फ़ाइल चुनें और “Import” दबाएँ।' },
      { en: 'To say which teachers teach a subject in a class, press “Who teaches what”, choose the “Teacher”, the “Class” and the “Subject”, and press “Add”. A period of that subject in that class then takes one of them.', hi: 'किसी कक्षा में कोई विषय कौन-से शिक्षक पढ़ाते हैं, यह बताने के लिए “Who teaches what” दबाएँ, “Teacher”, “Class” और “Subject” चुनें, और “Add” दबाएँ। फिर उस कक्षा में उस विषय का पीरियड उन्हीं में से किसी को मिलता है।' },
    ],
    tips: [
      { en: 'A CSV file with any problem or clash imports nothing. The screen lists each line to correct.', hi: 'जिस CSV फ़ाइल में कोई गड़बड़ी या टकराव हो, उससे कुछ भी इम्पोर्ट नहीं होता। स्क्रीन ठीक करने वाली हर पंक्ति बताती है।' },
      { en: 'A teacher sees only their own periods and their own classes’ timetable, and cannot change it.', hi: 'शिक्षक को केवल अपने पीरियड और अपनी कक्षाओं की समय-सारणी दिखती है, और वह उसे बदल नहीं सकता।' },
      { en: 'How many periods a day has is set by the office in Settings.', hi: 'एक दिन में कितने पीरियड हैं, यह दफ़्तर Settings में तय करता है।' },
    ],
    start: { href: '/app/timetable', label: { en: 'Timetable', hi: 'Timetable' } },
    related: ['mark-attendance', 'taught-today', 'use-my-day'],
    keywords: ['timetable', 'period', 'periods', 'schedule', 'clash', 'csv', 'time table', 'समय-सारणी', 'टाइम टेबल', 'पीरियड'],
  },
  {
    slug: 'daily-pulse-message',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Prepare the day’s message to parents', hi: 'अभिभावकों के लिए दिन का संदेश तैयार करें' },
    summary: {
      en: 'When you record a lesson in Taught today, its message to parents is written for you in English, Hindi and Hinglish, with the day’s homework. Read it, change it if you wish, and mark it ready.',
      hi: 'Taught today में पाठ दर्ज करते ही अभिभावकों का संदेश अंग्रेज़ी, हिंदी और हिंग्लिश में, दिन के गृहकार्य के साथ, अपने-आप लिख जाता है। पढ़ें, चाहें तो बदलें, और तैयार करें।',
    },
    steps: [
      { en: 'Record the lesson in Taught today. Set the day’s homework in Homework, if there is any.', hi: 'Taught today में पाठ दर्ज करें। अगर गृहकार्य है तो Homework में दें।' },
      { en: 'Open “Daily Pulse”. Under “Today’s messages to parents” there is one message for each lesson.', hi: '“Daily Pulse” खोलें। “Today’s messages to parents” के नीचे हर पाठ का एक संदेश है।' },
      { en: 'Tap “English”, “Hindi” or “Hinglish” to read each one. Change the words if you wish, then press “Save the words”.', hi: 'हर एक को पढ़ने के लिए “English”, “Hindi” या “Hinglish” टैप करें। चाहें तो शब्द बदलें, फिर “Save the words” दबाएँ।' },
      { en: 'Press “Mark ready”. “Back to draft” takes it back.', hi: '“Mark ready” दबाएँ। “Back to draft” से वापस ड्राफ़्ट हो जाता है।' },
      { en: 'When the words are right, press “Send to parents”. The message goes to the guardians of that class who have agreed to the Daily Pulse.', hi: 'जब शब्द सही हों, तो “Send to parents” दबाएँ। संदेश उस कक्षा के उन अभिभावकों को जाता है जिन्होंने Daily Pulse के लिए सहमति दी है।' },
    ],
    tips: [
      { en: 'Nothing goes to parents by itself: a person marks the message ready and a person sends it. Until WhatsApp is connected for your school, a sent message is recorded and reaches no phone.', hi: 'अभिभावकों को कुछ भी अपने आप नहीं जाता: एक व्यक्ति संदेश को तैयार चिह्नित करता है और एक व्यक्ति उसे भेजता है। जब तक आपके स्कूल के लिए WhatsApp जुड़ा नहीं है, भेजा गया संदेश दर्ज होता है और किसी फ़ोन तक नहीं पहुँचता।' },
      { en: 'A parent can answer 1 if the child understood, or 2 if the child needs help. An answer of 2 puts the child in the needs-help list for their teacher.', hi: 'अभिभावक जवाब में 1 लिख सकते हैं अगर बच्चे को समझ आया, या 2 अगर बच्चे को मदद चाहिए। 2 लिखने पर बच्चा अपने शिक्षक की मदद वाली सूची में आ जाता है।' },
      { en: 'A lesson marked “Not taught” has no message: parents are never told a lesson happened when it did not.', hi: '“Not taught” वाले पाठ का कोई संदेश नहीं बनता: अभिभावकों को कभी नहीं बताया जाता कि पाठ हुआ जबकि वह नहीं हुआ।' },
      { en: 'If you change the lesson in Taught today, its message is written again and goes back to draft.', hi: 'अगर आप Taught today में पाठ बदलते हैं, तो उसका संदेश फिर से लिखा जाता है और वापस ड्राफ़्ट हो जाता है।' },
    ],
    start: { href: '/app/pulse', label: { en: 'Daily Pulse', hi: 'Daily Pulse' } },
    related: ['taught-today', 'set-homework', 'needs-help-queue'],
    keywords: ['pulse', 'daily pulse', 'message', 'parents', 'hinglish', 'ready', 'draft', 'संदेश', 'अभिभावक', 'पल्स'],
  },
  {
    slug: 'needs-help-queue',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Follow up a student who needs help', hi: 'मदद चाहने वाले विद्यार्थी का फ़ॉलो-अप करें' },
    summary: {
      en: 'Daily Pulse lists the students who need a follow-up from you, with a suggestion. After you act, record what happened.',
      hi: 'Daily Pulse उन विद्यार्थियों की सूची दिखाता है जिन्हें आपके फ़ॉलो-अप की ज़रूरत है, एक सुझाव के साथ। काम करने के बाद दर्ज करें कि क्या हुआ।',
    },
    steps: [
      { en: 'Open “Daily Pulse”. Each card is one student, why they need help, and a “Suggested follow-up”.', hi: '“Daily Pulse” खोलें। हर कार्ड एक विद्यार्थी है, उसे मदद क्यों चाहिए, और एक “Suggested follow-up”।' },
      { en: 'Help the student in the way that fits. The suggestion is only a starting point.', hi: 'जो तरीक़ा ठीक लगे, उससे विद्यार्थी की मदद करें। सुझाव सिर्फ़ शुरुआत के लिए है।' },
      { en: 'Write a line under “What happened”, then tap “Done”. If no follow-up was needed after all, tap “Not needed”.', hi: '“What happened” के नीचे एक पंक्ति लिखें, फिर “Done” टैप करें। अगर फ़ॉलो-अप की ज़रूरत ही नहीं थी, तो “Not needed” टैप करें।' },
      { en: 'To note a student yourself, use “Add a student who needs help”: choose the class and the student, say what is needed, and press “Add to the queue”.', hi: 'विद्यार्थी को ख़ुद जोड़ने के लिए “Add a student who needs help” इस्तेमाल करें: कक्षा और विद्यार्थी चुनें, बताएँ क्या चाहिए, और “Add to the queue” दबाएँ।' },
    ],
    tips: [
      { en: 'A teacher sees only the students of their own classes. The office sees every class.', hi: 'शिक्षक को केवल अपनी कक्षाओं के विद्यार्थी दिखते हैं। दफ़्तर को सभी कक्षाएँ दिखती हैं।' },
      { en: 'The list is in the order the students were added. It does not rank children.', hi: 'सूची उसी क्रम में है जिसमें विद्यार्थी जोड़े गए। यह बच्चों की कोई रैंकिंग नहीं है।' },
      { en: 'Nothing is sent to parents from this screen. When WhatsApp sending starts, a parent’s reply will add the student here.', hi: 'इस स्क्रीन से अभिभावकों को कुछ नहीं भेजा जाता। WhatsApp शुरू होने पर अभिभावक का जवाब विद्यार्थी को यहाँ जोड़ देगा।' },
    ],
    start: { href: '/app/pulse', label: { en: 'Daily Pulse', hi: 'Daily Pulse' } },
    related: ['taught-today', 'mark-attendance', 'use-my-day'],
    keywords: ['needs help', 'follow up', 'follow-up', 'pulse', 'daily pulse', 'queue', 'मदद', 'फ़ॉलो-अप', 'पल्स'],
  },
  {
    slug: 'set-homework',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Set homework and check who has done it', hi: 'गृहकार्य दें और देखें किसने किया' },
    summary: {
      en: 'Write a homework once, copy it to every section it is for, and mark each student done or not done.',
      hi: 'गृहकार्य एक बार लिखें, जिन-जिन सेक्शन के लिए है उनमें कॉपी करें, और हर विद्यार्थी पर किया या नहीं किया लगाएँ।',
    },
    steps: [
      { en: 'Open “Homework”, then “Set homework”. Choose the “Subject” and the “Due date”, and write “What to do”.', hi: '“Homework” खोलें, फिर “Set homework”। “Subject” और “Due date” चुनें, और “What to do” लिखें।' },
      { en: 'Under “For which sections”, tick every section the homework is for. Each one gets its own copy.', hi: '“For which sections” के नीचे उन सभी सेक्शन पर निशान लगाएँ जिनके लिए गृहकार्य है। हर एक को अपनी कॉपी मिलती है।' },
      { en: 'If you wish, add “A photo or a PDF (optional)” of the page or worksheet. Then press the button to set it.', hi: 'चाहें तो पन्ने या वर्कशीट की “A photo or a PDF (optional)” जोड़ें। फिर देने के लिए बटन दबाएँ।' },
      { en: 'On the due date, press “Check who has done it” on a section’s homework. Tap “Done” or “Not done” beside each student, or “All done”, then “Save”.', hi: 'तारीख़ वाले दिन किसी सेक्शन के गृहकार्य पर “Check who has done it” दबाएँ। हर विद्यार्थी के पास “Done” या “Not done” टैप करें, या “All done”, फिर “Save”।' },
      { en: 'To correct a homework, press “Change”. Tick the sections whose copy should change; the others keep it as it was given.', hi: 'गृहकार्य ठीक करने के लिए “Change” दबाएँ। जिन सेक्शन की कॉपी बदलनी है उन पर निशान लगाएँ; बाकी की वैसी ही रहती है जैसी दी गई थी।' },
    ],
    tips: [
      { en: 'Checking works with no internet: it is kept on the phone and sent when the internet is back. Setting and changing a homework need the internet.', hi: 'जाँचना बिना इंटरनेट के भी चलता है: यह फ़ोन पर रहता है और इंटरनेट आते ही भेज दिया जाता है। गृहकार्य देने और बदलने के लिए इंटरनेट चाहिए।' },
      { en: 'A teacher sets homework only for their own classes. The office can set it for any class.', hi: 'शिक्षक सिर्फ़ अपनी कक्षाओं को गृहकार्य दे सकता है। दफ़्तर किसी भी कक्षा को दे सकता है।' },
      { en: 'Parents do not receive homework yet. That starts with WhatsApp.', hi: 'अभी अभिभावकों को गृहकार्य नहीं भेजा जाता। यह WhatsApp के साथ शुरू होगा।' },
    ],
    start: { href: '/app/homework', label: { en: 'Homework', hi: 'Homework' } },
    related: ['taught-today', 'needs-help-queue', 'mark-attendance'],
    keywords: ['homework', 'home work', 'assignment', 'worksheet', 'due', 'sections', 'गृहकार्य', 'होमवर्क'],
  },
  {
    slug: 'homework-recovery',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Help a student catch up on missed homework', hi: 'छूटे गृहकार्य की भरपाई में विद्यार्थी की मदद करें' },
    summary: {
      en: 'Homework Recovery lists the students who have not done several homeworks lately and suggests a catch-up plan. You approve it or dismiss it.',
      hi: 'Homework Recovery उन विद्यार्थियों की सूची दिखाता है जिन्होंने हाल में कई गृहकार्य नहीं किए, और भरपाई की योजना सुझाता है। आप उसे मंज़ूर या ख़ारिज करते हैं।',
    },
    steps: [
      { en: 'Open “Homework Recovery”. Each card is one student and the homeworks marked “Not done”.', hi: '“Homework Recovery” खोलें। हर कार्ड एक विद्यार्थी और उसके “Not done” वाले गृहकार्य हैं।' },
      { en: 'Read the suggested plan: one homework a school day, the oldest first.', hi: 'सुझाई गई योजना पढ़ें: हर स्कूल-दिन एक गृहकार्य, सबसे पुराना पहले।' },
      { en: 'Press “Approve the plan” to keep it, or “Dismiss” if the student does not need one.', hi: 'रखने के लिए “Approve the plan” दबाएँ, या अगर विद्यार्थी को ज़रूरत नहीं तो “Dismiss”।' },
    ],
    tips: [
      { en: 'A student is listed only from homework you marked “Not done” in Homework. Homework left unchecked is not counted.', hi: 'विद्यार्थी केवल उन गृहकार्यों से सूची में आता है जिन पर आपने Homework में “Not done” लगाया। बिना जाँचा गृहकार्य नहीं गिना जाता।' },
      { en: 'Nothing is sent to parents yet. An approved plan waits for the message that starts with WhatsApp.', hi: 'अभी अभिभावकों को कुछ नहीं भेजा जाता। मंज़ूर योजना उस संदेश का इंतज़ार करती है जो WhatsApp के साथ शुरू होगा।' },
      { en: 'The list is by name. It does not rank children, and students and parents never see it.', hi: 'सूची नाम के क्रम में है। यह बच्चों की रैंकिंग नहीं है, और विद्यार्थी व अभिभावक इसे कभी नहीं देखते।' },
    ],
    start: { href: '/app/recovery', label: { en: 'Homework Recovery', hi: 'Homework Recovery' } },
    related: ['set-homework', 'needs-help-queue', 'daily-pulse-message'],
    keywords: ['recovery', 'catch up', 'catch-up', 'missed homework', 'not done', 'भरपाई', 'छूटा गृहकार्य'],
  },
  {
    slug: 'teacher-copilot',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Get a first draft from Teacher Copilot', hi: 'Teacher Copilot से पहला मसौदा लें' },
    summary: {
      en: 'Copilot writes a first draft of a lesson plan, a worksheet or the day’s message from a topic on your syllabus map. You read it, change it and approve it.',
      hi: 'Copilot आपके पाठ्यक्रम के नक्शे के विषय-बिंदु से पाठ-योजना, वर्कशीट या दिन के संदेश का पहला मसौदा लिखता है। आप उसे पढ़ते, बदलते और मंज़ूर करते हैं।',
    },
    steps: [
      { en: 'Open “Teacher Copilot”. Under “Taught today”, tap the lesson you taught; or open “Pick another topic” and choose the “Class and subject” and the “Topic”.', hi: '“Teacher Copilot” खोलें। “Taught today” के नीचे वह पाठ दबाएँ जो आपने पढ़ाया; या “Pick another topic” खोलकर “Class and subject” और “Topic” चुनें।' },
      { en: 'Under “What to draft”, choose “Lesson plan”, “Worksheet” or “Message to parents”, then press “Write a draft”.', hi: '“What to draft” के नीचे “Lesson plan”, “Worksheet” या “Message to parents” चुनें, फिर “Write a draft” दबाएँ।' },
      { en: 'Read the draft and change what is needed. A draft can be wrong. Then press “Approve these words”, or “Discard”.', hi: 'मसौदा पढ़ें और जो ज़रूरी हो बदलें। मसौदा ग़लत हो सकता है। फिर “Approve these words” दबाएँ, या “Discard”।' },
      { en: 'Use it: “Keep as my lesson plan”; for a worksheet, “Set as homework” (check what to do, the due date and the sections, then “Set the homework”); for the message, “Send as today’s Pulse”, which opens today’s message with the words in, ready for you to save. Nothing is sent from Copilot.', hi: 'इसका उपयोग करें: “Keep as my lesson plan”; वर्कशीट के लिए “Set as homework” (क्या करना है, अंतिम तारीख और सेक्शन देखें, फिर “Set the homework”); संदेश के लिए “Send as today’s Pulse”, जो आज का संदेश इन शब्दों के साथ खोलता है, ताकि आप उसे सेव करें। Copilot से कुछ भी भेजा नहीं जाता।' },
    ],
    tips: [
      { en: 'Only the class level, the subject and the topic are sent to write a draft. Nothing about any student, parent or teacher is sent.', hi: 'मसौदा लिखने के लिए सिर्फ़ कक्षा का स्तर, विषय और विषय-बिंदु भेजे जाते हैं। किसी विद्यार्थी, अभिभावक या शिक्षक के बारे में कुछ नहीं भेजा जाता।' },
      { en: 'Nothing is kept until you approve, and nothing is sent to parents from here.', hi: 'आपकी मंज़ूरी तक कुछ नहीं रखा जाता, और यहाँ से अभिभावकों को कुछ नहीं भेजा जाता।' },
      { en: 'Each school has a monthly limit. If the screen says Copilot is not switched on, nothing is needed from you.', hi: 'हर स्कूल की एक मासिक सीमा है। अगर स्क्रीन कहे कि Copilot चालू नहीं है, तो आपसे कुछ नहीं चाहिए।' },
    ],
    start: { href: '/app/teacher-copilot', label: { en: 'Teacher Copilot', hi: 'Teacher Copilot' } },
    related: ['taught-today', 'daily-pulse-message', 'set-homework'],
    keywords: ['copilot', 'ai', 'draft', 'lesson plan', 'worksheet', 'मसौदा', 'पाठ-योजना', 'वर्कशीट'],
  },
  {
    slug: 'ask-the-assistant',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Ask the assistant to do school work', hi: 'सहायक से स्कूल का काम करवाएँ' },
    summary: {
      en: 'Tell the assistant what you need. It looks at your school’s own data, prepares the changes, and nothing is real until you press “Go live”.',
      hi: 'सहायक को बताइए क्या चाहिए। वह आपके स्कूल का अपना डेटा देखता है, बदलाव तैयार करता है, और जब तक आप “लाइव करें” न दबाएँ, कुछ भी असली नहीं होता।',
    },
    steps: [
      { en: 'Tap “Ask” at the top of the menu, on any screen. Type or speak what you need, for example “Make section C for Class 6”.', hi: 'किसी भी स्क्रीन पर मेनू खोलें और सबसे ऊपर “Ask” दबाएँ। जो चाहिए वह लिखें या बोलें, जैसे “Make section C for Class 6”।' },
      { en: 'For a question, it answers from your school’s data. For a change, it shows “Check and go live”.', hi: 'सवाल का जवाब वह आपके स्कूल के डेटा से देता है। बदलाव के लिए वह “Check and go live” दिखाता है।' },
      { en: 'Read “What will change”. To see it in the real app first, press “See it in the app first”; an orange bar says Preview, and nobody else sees it.', hi: '“What will change” पढ़ें। पहले असली ऐप में देखने के लिए “See it in the app first” दबाएँ; नारंगी पट्टी Preview बताती है, और किसी और को नहीं दिखता।' },
      { en: 'Press “Go live” to make it real, or “Discard”. After it is live, “Undo this” prepares the reverse for you to check.', hi: 'असली करने के लिए “Go live” दबाएँ, या “Discard”। लाइव होने के बाद “Undo this” उल्टा बदलाव तैयार करता है, जिसे आप देखते हैं।' },
    ],
    tips: [
      { en: 'It works only inside your school, with your own permissions. It never moves money, marks attendance or results, or changes staff accounts.', hi: 'यह सिर्फ़ आपके स्कूल के अंदर, आपकी अपनी अनुमति से काम करता है। यह पैसे का लेन-देन, हाज़िरी या नतीजे, और स्टाफ़ खाते कभी नहीं बदलता।' },
      { en: 'Anything parents see, settings and deletions are made live by the principal.', hi: 'जो अभिभावक देखते हैं, सेटिंग और हटाना, यह प्रधानाचार्य लाइव करते हैं।' },
      { en: 'If the school changed after the change was prepared, nothing happens; ask again.', hi: 'अगर बदलाव तैयार होने के बाद स्कूल बदल गया, तो कुछ नहीं होता; फिर से पूछें।' },
    ],
    start: { href: '/app/ask', label: { en: 'Ask', hi: 'पूछें' } },
    related: ['teacher-copilot', 'use-my-day'],
    keywords: ['ask', 'assistant', 'agent', 'ai', 'go live', 'preview', 'सहायक', 'पूछें'],
  },
  {
    slug: 'fee-structures',
    category: 'daily',
    audience: 'office',
    title: { en: 'Set what each class pays', hi: 'तय करें कि हर कक्षा कितना देती है' },
    summary: {
      en: 'Name what the school charges for, then set each class’s amounts. A change starts from a date and never rewrites the earlier amounts.',
      hi: 'स्कूल किस-किस की फ़ीस लेता है, यह नाम दें, फिर हर कक्षा की राशियाँ तय करें। बदलाव एक तारीख़ से शुरू होता है और पहले की राशियाँ कभी नहीं बदलता।',
    },
    steps: [
      { en: 'Open “Fees” and choose “Fee plans”. Under “Fee heads”, type a name such as Tuition and press “Add head”.', hi: '“Fees” खोलें और “Fee plans” चुनें। “Fee heads” के नीचे ट्यूशन जैसा नाम लिखें और “Add head” दबाएँ।' },
      { en: 'For a fee only some children pay, such as transport, untick “Every child pays it”, press “Choose children”, tick them and press “Save”. Only they are charged.', hi: 'जो फ़ीस कुछ ही बच्चे देते हैं, जैसे ट्रांसपोर्ट, उस पर से “Every child pays it” हटाएँ, “Choose children” दबाएँ, बच्चे चुनें और “Save” दबाएँ। फ़ीस सिर्फ़ उन्हीं की लगती है।' },
      { en: 'Under “Fee structure by class”, choose the “Class” and the “Session”.', hi: '“Fee structure by class” के नीचे “Class” और “Session” चुनें।' },
      { en: 'Choose the date under “Applies from”, type the “Amount in rupees” for each head and choose “How often”.', hi: '“Applies from” के नीचे तारीख़ चुनें, हर मद की “Amount in rupees” लिखें और “How often” चुनें।' },
      { en: 'Press “Save as a new version”. The page shows “In force now” on the version that applies today.', hi: '“Save as a new version” दबाएँ। जो रूप आज लागू है उस पर “In force now” दिखता है।' },
      { en: 'To change fees later, press “Start from these amounts”, change what is needed, choose the new date and save again.', hi: 'बाद में फ़ीस बदलने के लिए “Start from these amounts” दबाएँ, जो ज़रूरी हो बदलें, नई तारीख़ चुनें और फिर सेव करें।' },
    ],
    tips: [
      { en: 'Nothing saved here is ever changed or deleted. A mistake is corrected by a new version from the same or a later date.', hi: 'यहाँ सेव की हुई कोई चीज़ कभी बदली या हटाई नहीं जाती। ग़लती नए रूप से ठीक होती है।' },
      { en: 'Only the principal, the school admin and the accountant see fees. Teachers do not.', hi: 'फ़ीस केवल प्रिंसिपल, स्कूल एडमिन और अकाउंटेंट को दिखती है। शिक्षकों को नहीं।' },
      { en: 'A fee head that is no longer used can be retired with “Retire”. It stays on the structures already made.', hi: 'जो मद अब इस्तेमाल नहीं होता उसे “Retire” से बंद किया जा सकता है। पहले बने ढाँचों में वह बना रहता है।' },
    ],
    start: { href: '/app/fees?tab=plans', label: { en: 'Fees', hi: 'Fees' } },
    related: ['add-a-student', 'raise-a-ticket'],
    keywords: ['fees', 'fee', 'fee structure', 'fee head', 'tuition', 'amount', 'फ़ीस', 'शुल्क', 'ट्यूशन'],
  },
  {
    slug: 'raise-fee-dues',
    category: 'daily',
    audience: 'office',
    title: { en: 'Raise a month’s fee dues, with concessions', hi: 'महीने की फ़ीस की देय राशि बनाएँ, रियायतों के साथ' },
    summary: {
      en: 'Each month the office raises the dues for a class. Every student on the rolls gets a line for each head due, less any approved concession.',
      hi: 'हर महीने दफ़्तर कक्षा की देय राशि बनाता है। नामांकित हर विद्यार्थी को हर देय मद की एक पंक्ति मिलती है, मंज़ूर रियायत घटाकर।',
    },
    steps: [
      { en: 'Open “Fees”, choose “Dues” and open “Raise dues, concessions and RTE marks”. Under “Raise dues for a month”, choose the “Class”, the “Month” and the “Due date”.', hi: '“Fees” खोलें, “Dues” चुनें और “Raise dues, concessions and RTE marks” खोलें। “Raise dues for a month” के नीचे “Class”, “Month” और “Due date” चुनें।' },
      { en: 'Press “Raise dues”. The page lists every line, with what was billed, what was conceded and what is to pay.', hi: '“Raise dues” दबाएँ। पेज हर पंक्ति दिखाता है: कितना बिल बना, कितनी रियायत, कितना देना है।' },
      { en: 'To give a concession, go to “Concessions”: choose the “Student”, the “Kind of concession”, a percentage or an amount, write the “Reason” and press “Propose concession”.', hi: 'रियायत देने के लिए “Concessions” में जाएँ: “Student”, “Kind of concession”, प्रतिशत या राशि चुनें, “Reason” लिखें और “Propose concession” दबाएँ।' },
      { en: 'The principal or the school admin presses “Approve” in “Concessions of the school”. Until then the concession applies to nothing.', hi: 'प्रिंसिपल या स्कूल एडमिन “Concessions of the school” में “Approve” दबाते हैं। तब तक रियायत किसी पर लागू नहीं होती।' },
      { en: 'For a child admitted under RTE, tick the child in the list, give the “Class at admission” and “Admitted on”, then “Save RTE mark”.', hi: 'RTE के तहत दाख़िल बच्चे के लिए सूची में बच्चे पर निशान लगाएँ, “Class at admission” और “Admitted on” दें, फिर “Save RTE mark”।' },
    ],
    tips: [
      { en: 'For brothers and sisters: switch on “Sibling concession” in “Settings” under “Fees”, then press “Check sibling concessions” here. It proposes one for each child the rule covers, only in families the office has linked; each waits for “Approve”.', hi: 'भाई-बहनों के लिए: “Settings” में “Fees” के नीचे “Sibling concession” चालू करें, फिर यहाँ “Check sibling concessions” दबाएँ। नियम में आने वाले हर बच्चे के लिए एक रियायत प्रस्तावित होती है, सिर्फ़ उन परिवारों में जिन्हें दफ़्तर ने जोड़ा है; हर एक “Approve” का इंतज़ार करती है।' },
      { en: 'Raising the same month twice is safe: it adds only the lines that are missing, for example for a student who joined later.', hi: 'वही महीना दो बार बनाना सुरक्षित है: सिर्फ़ छूटी हुई पंक्तियाँ जुड़ती हैं, जैसे बाद में आए विद्यार्थी की।' },
      { en: 'A due that has been raised is never changed. A concession approved later applies to the months raised after it.', hi: 'बन चुकी देय राशि कभी नहीं बदलती। बाद में मंज़ूर रियायत उसके बाद बने महीनों पर लागू होती है।' },
      { en: 'A student whose parent’s consent is still awaited is billed like any other; consent decides messages, not fees. A student who has left or is inactive is not billed.', hi: 'जिस विद्यार्थी के अभिभावक की सहमति अभी बाकी है, उसका बिल बाकी सबकी तरह बनता है; सहमति संदेशों का फ़ैसला करती है, फ़ीस का नहीं। जो विद्यार्थी स्कूल छोड़ चुका है या निष्क्रिय है, उसका बिल नहीं बनता।' },
    ],
    start: { href: '/app/fees?tab=dues', label: { en: 'Fees', hi: 'Fees' } },
    related: ['fee-structures', 'add-a-student'],
    keywords: ['dues', 'fees', 'raise dues', 'concession', 'discount', 'rte', 'scholarship', 'sibling', 'देय', 'रियायत', 'छूट'],
  },
  {
    slug: 'take-fee-payment',
    category: 'daily',
    audience: 'office',
    title: { en: 'Take a fee payment and give a receipt', hi: 'फ़ीस का भुगतान लें और रसीद दें' },
    summary: {
      en: 'Find the student, see what is owed, type what was received and how. One press gives one numbered receipt to print.',
      hi: 'विद्यार्थी चुनें, देखें कितना बाकी है, कितना मिला और कैसे, यह लिखें। एक बार दबाने पर एक नंबर वाली रसीद बनती है।',
    },
    steps: [
      { en: 'Open “Fees”. Under “Take a payment”, type the child’s name and tap it, or choose the “Class” and the “Student”. The dues still owed are listed, oldest first.', hi: '“Fees” खोलें। “Take a payment” के नीचे बच्चे का नाम लिखकर उस पर टैप करें, या “Class” और “Student” चुनें। बाकी देय राशियाँ दिखती हैं, सबसे पुरानी पहले।' },
      { en: 'Type the “Amount received, in rupees”, choose “How it was paid” and, for a cheque or UPI, the reference.', hi: '“Amount received, in rupees” लिखें, “How it was paid” चुनें और चेक या UPI हो तो संदर्भ लिखें।' },
      { en: 'Press “Take payment”. The money goes to the oldest due first.', hi: '“Take payment” दबाएँ। रकम सबसे पुरानी देय राशि में पहले जाती है।' },
      { en: 'Press “Open the receipt to print”, then “Print”.', hi: '“Open the receipt to print” दबाएँ, फिर “Print”।' },
    ],
    tips: [
      { en: 'Under “Payment link for the family”, the office can make one link for everything the family owes. Until online payment is switched on for your school it says so, and the payment is taken at the counter.', hi: '“Payment link for the family” के नीचे दफ़्तर परिवार के पूरे बकाये के लिए एक लिंक बना सकता है। जब तक आपके स्कूल के लिए ऑनलाइन भुगतान चालू नहीं होता, वहाँ यही लिखा रहता है और भुगतान काउंटर पर लिया जाता है।' },
      { en: 'With the family ticked, “What the family owes” lists each child’s amount and one total.', hi: 'परिवार पर निशान लगाने पर “What the family owes” में हर बच्चे की राशि और एक कुल जोड़ दिखता है।' },
      { en: 'If a parent wants the money to go to a particular due, tick “Choose which dues this money is for (otherwise the oldest first)” and type the amount beside each.', hi: 'अगर अभिभावक चाहें कि रकम किसी ख़ास देय में जाए, तो “Choose which dues this money is for (otherwise the oldest first)” पर निशान लगाएँ और हर एक के पास राशि लिखें।' },
      { en: 'For brothers and sisters, tick “Take it for the whole family (brothers and sisters together)”. One receipt covers them all.', hi: 'भाई-बहनों के लिए “Take it for the whole family (brothers and sisters together)” पर निशान लगाएँ। एक रसीद सबके लिए बनती है।' },
      { en: 'If the family pays more than is owed, tick the box that keeps the rest as an advance. It pays the next fees by itself. The principal or the school admin can record money given back.', hi: 'अगर परिवार बाकी से ज़्यादा पैसा दे, तो बाकी पैसा एडवांस रखने वाले बॉक्स पर निशान लगाएँ। वह अगली फ़ीस में अपने आप लग जाता है। वापस दिया गया पैसा प्रिंसिपल या स्कूल एडमिन दर्ज कर सकते हैं।' },
      { en: 'A wrong receipt is not edited. The principal or the school admin presses “Reverse” and writes why; the dues are then owed again and the number is not used again.', hi: 'ग़लत रसीद बदली नहीं जाती। प्रिंसिपल या स्कूल एडमिन “Reverse” दबाकर कारण लिखते हैं; देय राशि फिर बाकी हो जाती है और वह नंबर दोबारा इस्तेमाल नहीं होता।' },
    ],
    start: { href: '/app/fees?tab=collect', label: { en: 'Fees', hi: 'Fees' } },
    related: ['raise-fee-dues', 'fee-structures'],
    keywords: ['payment', 'receipt', 'cash', 'cheque', 'upi', 'fees', 'collect', 'reverse', 'भुगतान', 'रसीद', 'नकद'],
  },
  {
    slug: 'compliance-screen',
    category: 'daily',
    audience: 'office',
    title: { en: 'Read the Compliance screen', hi: 'Compliance स्क्रीन को समझें' },
    summary: {
      en: 'Three things in one place: your state’s fee-notice rule, how long each kind of record is kept, and every time SchoolingRoot staff opened your school’s data.',
      hi: 'एक जगह तीन चीज़ें: आपके राज्य का फ़ीस नोटिस नियम, हर तरह का रिकॉर्ड कितने समय रखा जाता है, और SchoolingRoot के स्टाफ़ ने कब-कब आपके स्कूल का डेटा खोला।',
    },
    steps: [
      { en: 'Open Compliance from the menu.', hi: 'मेनू से Compliance खोलें।' },
      { en: '“Haryana Form 6 fee advisory” says whether that rule applies to your school, and shows the “Filing deadline” when it does.', hi: '“Haryana Form 6 fee advisory” बताता है कि वह नियम आपके स्कूल पर लागू है या नहीं, और लागू होने पर “Filing deadline” दिखाता है।' },
      { en: '“How long records are kept” is your school’s own rule for each kind of record. Change the years, or leave a box empty to keep that kind for good. No record is deleted because of a rule.', hi: '“How long records are kept” में हर तरह के रिकॉर्ड के लिए आपके स्कूल का अपना नियम है। साल बदलें, या हमेशा रखने के लिए खाली छोड़ दें। नियम की वजह से कोई रिकॉर्ड डिलीट नहीं होता।' },
      { en: '“Support access to this school” lists each time SchoolingRoot staff viewed your data, with the time and the reason given first.', hi: '“Support access to this school” में हर वह बार दर्ज है जब SchoolingRoot के स्टाफ़ ने आपका डेटा देखा, समय और पहले दिए गए कारण के साथ।' },
    ],
    tips: [
      { en: 'Consent and parents’ data requests are recorded on each student’s page, not here.', hi: 'सहमति और अभिभावकों के डेटा अनुरोध हर विद्यार्थी के पेज पर दर्ज होते हैं, यहाँ नहीं।' },
      { en: 'If the fee advisory does not apply to your state, the screen says so and there is nothing to do.', hi: 'अगर फ़ीस नोटिस का नियम आपके राज्य पर लागू नहीं है, स्क्रीन यही बताती है और कुछ करने की ज़रूरत नहीं।' },
    ],
    start: { href: '/app/compliance', label: { en: 'Compliance', hi: 'Compliance' } },
    related: ['student-page', 'raise-a-ticket'],
    keywords: ['compliance', 'retention', 'form 6', 'fee notice', 'support access', 'audit', 'dpdp', 'नियम', 'डेटा', 'रिकॉर्ड', 'kisne data dekha'],
  },
  {
    slug: 'fees-overdue-late-fee',
    category: 'daily',
    audience: 'office',
    title: { en: 'Overdue fees and the late fee', hi: 'बकाया फ़ीस और विलंब शुल्क' },
    summary: {
      en: 'Each night the app marks every fee past its due date with money still owed as overdue, part paid or not. A late fee is charged only if the school sets one.',
      hi: 'हर रात ऐप उस हर फ़ीस को बकाया चिह्नित करता है जिसकी जमा तारीख़ निकल चुकी है और पैसा बाकी है, चाहे कुछ हिस्सा जमा हो। विलंब शुल्क तभी लगता है जब स्कूल उसे तय करे।',
    },
    steps: [
      { en: 'Open “Fees” and choose “Dues”. The box at the top shows “Overdue”: the money still owed on fees past their due date.', hi: '“Fees” खोलें और “Dues” चुनें। ऊपर के बॉक्स में “Overdue” दिखता है: जमा तारीख़ निकल चुकी फ़ीस पर बाकी पैसा।' },
      { en: 'Choose “Collect” and, under “Take a payment”, the student. A due past its date is marked “Overdue”.', hi: '“Collect” चुनें और “Take a payment” के नीचे विद्यार्थी चुनें। जिस देय राशि की तारीख़ निकल चुकी है, उस पर “Overdue” लिखा होता है।' },
      { en: 'To charge a late fee, the principal or the school admin opens “Settings”, and under “Fees” switches on “Charge a late fee”, types the “Late fee, in rupees” and the “Days of grace before a late fee”, and presses “Save”.', hi: 'विलंब शुल्क लगाने के लिए प्रिंसिपल या स्कूल एडमिन “Settings” खोलते हैं, “Fees” के नीचे “Charge a late fee” चालू करते हैं, “Late fee, in rupees” और “Days of grace before a late fee” लिखते हैं, और “Save” दबाते हैं।' },
    ],
    tips: [
      { en: 'A part-paid fee past its date counts as overdue on what is left, not on the full amount.', hi: 'कुछ हिस्सा जमा हो चुकी फ़ीस की तारीख़ निकलने पर सिर्फ़ बाकी रकम बकाया गिनी जाती है, पूरी रकम नहीं।' },
      { en: 'A late fee is a new due beside the fee. The fee itself is never changed, and each fee gets one late fee at most.', hi: 'विलंब शुल्क फ़ीस के साथ एक नई देय राशि है। फ़ीस ख़ुद कभी नहीं बदलती, और हर फ़ीस पर ज़्यादा से ज़्यादा एक विलंब शुल्क लगता है।' },
      { en: 'Switching the late fee on never fines the past: only fees falling due from that day on.', hi: 'विलंब शुल्क चालू करने से पुरानी फ़ीस पर जुर्माना नहीं लगता: सिर्फ़ उस दिन से देय होने वाली फ़ीस पर।' },
      { en: 'To go back to no late fee, press “Reset to default” under “Charge a late fee”.', hi: 'विलंब शुल्क हटाने के लिए “Charge a late fee” के नीचे “Reset to default” दबाएँ।' },
    ],
    start: { href: '/app/fees?tab=dues', label: { en: 'Fees', hi: 'Fees' } },
    related: ['take-fee-payment', 'raise-fee-dues'],
    keywords: ['overdue', 'late fee', 'fine', 'fees', 'due date', 'बकाया', 'विलंब शुल्क', 'जुर्माना'],
  },
  {
    slug: 'verify-upi-payment',
    category: 'daily',
    audience: 'office',
    title: { en: 'Verify a UPI payment a parent has made', hi: 'अभिभावक के UPI भुगतान की जाँच करें' },
    summary: {
      en: 'A parent pays the school’s own UPI ID and enters the UTR. The receipt goes out only when someone at the school has found that payment in the school’s bank.',
      hi: 'अभिभावक स्कूल की अपनी UPI ID पर भुगतान करके UTR लिखते हैं। रसीद तभी जाती है जब स्कूल में कोई उस भुगतान को स्कूल के बैंक में देख ले।',
    },
    steps: [
      { en: 'Open “Fees” and choose “Payments”. Payments waiting for you are at the top, each with the family, the amount and the UTR.', hi: '“Fees” खोलें और “Payments” चुनें। जाँच का इंतज़ार कर रहे भुगतान सबसे ऊपर हैं: परिवार, राशि और UTR के साथ।' },
      { en: 'Look for that UTR in the school’s own bank app or statement.', hi: 'स्कूल के अपने बैंक ऐप या स्टेटमेंट में वह UTR ढूँढें।' },
      { en: 'If it is there, press “Found in bank”, type the “Amount seen in the bank, in rupees”, tick the box and press “Confirm and issue the receipt”.', hi: 'अगर वह वहाँ है, तो “Found in bank” दबाएँ, “Amount seen in the bank, in rupees” लिखें, बॉक्स पर निशान लगाएँ और “Confirm and issue the receipt” दबाएँ।' },
      { en: 'If it is not there, press “Not found”. The parent is asked to check the UTR or contact the office.', hi: 'अगर वह वहाँ नहीं है, तो “Not found” दबाएँ। अभिभावक से UTR जाँचने या दफ़्तर से संपर्क करने को कहा जाता है।' },
    ],
    tips: [
      { en: 'A screenshot from a parent is never proof. Only what you see in the school’s bank is.', hi: 'अभिभावक का स्क्रीनशॉट कभी सबूत नहीं है। सबूत सिर्फ़ वही है जो आप स्कूल के बैंक में देखते हैं।' },
      { en: 'If the bank shows a different amount, type the amount you saw. That is what is credited; anything extra goes to the refund list.', hi: 'अगर बैंक में अलग राशि दिखे, तो वही लिखें जो आपने देखी। वही जमा होती है; अतिरिक्त रकम वापसी सूची में जाती है।' },
      { en: 'Above the amount your school has set, the principal must also confirm before the receipt goes out.', hi: 'स्कूल की तय की हुई रकम से ऊपर, रसीद जाने से पहले प्रिंसिपल की पुष्टि भी ज़रूरी है।' },
    ],
    start: { href: '/app/fees?tab=payments', label: { en: 'Fees', hi: 'Fees' } },
    related: ['take-fee-payment', 'fees-overdue-late-fee'],
    keywords: ['upi', 'utr', 'verify', 'bank', 'payment', 'receipt', 'यूपीआई', 'जाँच', 'भुगतान'],
  },
  {
    slug: 'upload-bank-statement',
    category: 'daily',
    audience: 'office',
    title: { en: 'Give the school’s bank statement', hi: 'स्कूल का बैंक स्टेटमेंट दें' },
    summary: {
      en: 'The bank statement is the proof of what reached the school. You download it from net banking and give it here; only the money that came in is kept.',
      hi: 'बैंक स्टेटमेंट इस बात का सबूत है कि स्कूल तक क्या पहुँचा। आप इसे नेट बैंकिंग से डाउनलोड करके यहाँ देते हैं; सिर्फ़ आया हुआ पैसा रखा जाता है।',
    },
    steps: [
      { en: 'In your bank’s net banking, download the account statement as a CSV file.', hi: 'अपने बैंक की नेट बैंकिंग में खाते का स्टेटमेंट CSV फ़ाइल के रूप में डाउनलोड करें।' },
      { en: 'Open “Fees”, choose “Payments” and go to “Bank statements”. The first time, the principal or school admin uses “Add a bank account”.', hi: '“Fees” खोलें, “Payments” चुनें और “Bank statements” पर जाएँ। पहली बार प्रिंसिपल या स्कूल एडमिन “Add a bank account” से खाता जोड़ते हैं।' },
      { en: 'Fill “Statement from” and “Statement to”, choose the file and read the statement.', hi: '“Statement from” और “Statement to” भरें, फ़ाइल चुनें और स्टेटमेंट पढ़वाएँ।' },
      { en: 'Check the number of payments and the total against your statement. If they are wrong, correct the columns and press “Read again with these columns”.', hi: 'भुगतानों की संख्या और कुल राशि अपने स्टेटमेंट से मिलाएँ। ग़लत हों तो कॉलम ठीक करके “Read again with these columns” दबाएँ।' },
      { en: 'When they are right, confirm. Only then are the rows kept, and each is checked against the payments waiting.', hi: 'सही होने पर पुष्टि करें। तभी पंक्तियाँ रखी जाती हैं, और हर एक को इंतज़ार कर रहे भुगतानों से मिलाया जाता है।' },
      { en: 'Under “Money in the bank waiting for a person”, match each credit to its family with “Credit this to the family”, or set it aside with “Not a fee”. Both ask why.', hi: '“Money in the bank waiting for a person” के नीचे हर रकम को “Credit this to the family” से उसके परिवार से मिलाएँ, या “Not a fee” से अलग रखें। दोनों में कारण पूछा जाता है।' },
    ],
    tips: [
      { en: 'Giving the same statement twice, or one that overlaps the last, is safe: only new rows are added.', hi: 'वही स्टेटमेंट दो बार देना, या पिछले से मिलता-जुलता स्टेटमेंट देना सुरक्षित है: सिर्फ़ नई पंक्तियाँ जुड़ती हैं।' },
      { en: 'If you see “Does not continue from the statement before it”, a statement in between may be missing. Download and give that one too.', hi: 'अगर “Does not continue from the statement before it” दिखे, तो बीच का कोई स्टेटमेंट छूटा हो सकता है। उसे भी डाउनलोड करके दें।' },
      { en: 'A payment is confirmed by itself only when the bank’s line carries the family’s payment reference, or the UTR the parent entered with the same amount. The amount or the date alone is never enough.', hi: 'भुगतान अपने आप तभी पक्का होता है जब बैंक की पंक्ति में परिवार का भुगतान संदर्भ हो, या अभिभावक का लिखा UTR उसी राशि के साथ हो। सिर्फ़ राशि या तारीख़ कभी काफ़ी नहीं है।' },
      { en: 'The principal sees “Confirmed by hand, but not in the bank statement” in red when a payment someone confirmed is missing from the statement.', hi: 'जब किसी की पुष्टि किया हुआ भुगतान स्टेटमेंट में न हो, तो प्रिंसिपल को “Confirmed by hand, but not in the bank statement” लाल रंग में दिखता है।' },
    ],
    start: { href: '/app/fees?tab=payments', label: { en: 'Fees', hi: 'Fees' } },
    related: ['verify-upi-payment', 'take-fee-payment'],
    keywords: ['bank', 'statement', 'csv', 'upload', 'reconcile', 'fees', 'बैंक', 'स्टेटमेंट'],
  },
  {
    slug: 'follow-up-unpaid-fees',
    category: 'daily',
    audience: 'office',
    title: { en: 'Follow up unpaid fees', hi: 'बकाया फ़ीस का फ़ॉलो-अप करें' },
    summary: {
      en: 'One list of the families whose fees are past their date, with what the office last did. Note calls, promises to pay and hardship, and keep track of money to give back.',
      hi: 'उन परिवारों की एक सूची जिनकी फ़ीस की तारीख़ निकल चुकी है, और दफ़्तर ने पिछली बार क्या किया। कॉल, भुगतान के वादे और आर्थिक कठिनाई दर्ज करें, और लौटाए जाने वाले पैसे का हिसाब रखें।',
    },
    steps: [
      { en: 'Open “Fees”, choose “Dues” and go to “Follow up unpaid fees”. The family that has waited longest is first.', hi: '“Fees” खोलें, “Dues” चुनें और “Follow up unpaid fees” पर जाएँ। सबसे लंबे समय से बाक़ी परिवार सबसे पहले है।' },
      { en: 'After speaking to a family, press “Log call” and write what was said.', hi: 'परिवार से बात करने के बाद “Log call” दबाएँ और जो बात हुई वह लिखें।' },
      { en: 'If they give a date, press “Promise” and fill “They will pay by”.', hi: 'अगर वे तारीख़ दें, तो “Promise” दबाएँ और “They will pay by” भरें।' },
      { en: 'If the family cannot pay, press “Hardship”, write what they told you and the concession to request. The principal or school admin then decides it under concessions.', hi: 'अगर परिवार भुगतान नहीं कर सकता, तो “Hardship” दबाएँ, उन्होंने जो बताया वह और माँगी जाने वाली रियायत लिखें। फिर प्रिंसिपल या स्कूल एडमिन रियायतों में उस पर फ़ैसला करते हैं।' },
    ],
    tips: [
      { en: 'While a promise or hardship is open, that family is sent no reminder. Close it when it ends.', hi: 'जब तक वादा या आर्थिक कठिनाई खुली है, उस परिवार को कोई रिमाइंडर नहीं जाता। ख़त्म होने पर उसे बंद करें।' },
      { en: 'Reminders go by email only if the principal or school admin has switched on “Email fee reminders to guardians” in Settings. They go 3 days before a fee is due, on the day and 7 days after, to guardians who have an email address and have agreed to messages from the school.', hi: 'रिमाइंडर ईमेल से तभी जाते हैं जब प्रिंसिपल या स्कूल एडमिन ने Settings में “Email fee reminders to guardians” चालू किया हो। वे फ़ीस की तारीख़ से 3 दिन पहले, उसी दिन और 7 दिन बाद उन अभिभावकों को जाते हैं जिनका ईमेल पता है और जिन्होंने स्कूल के संदेशों के लिए सहमति दी है।' },
      { en: 'When you choose a student under “Take a payment”, “Fee clearance for a transfer or leaving certificate” shows whether fees are still owed. Only the principal or school admin can “Let it through”, with a reason.', hi: '“Take a payment” में विद्यार्थी चुनने पर “Fee clearance for a transfer or leaving certificate” दिखाता है कि फ़ीस बाक़ी है या नहीं। सिर्फ़ प्रिंसिपल या स्कूल एडमिन कारण के साथ “Let it through” कर सकते हैं।' },
      { en: 'Hardship only asks for a concession. Nothing is taken off the fees until someone other than you approves it.', hi: 'आर्थिक कठिनाई सिर्फ़ रियायत माँगती है। जब तक आपके अलावा कोई और मंज़ूर न करे, फ़ीस में से कुछ नहीं घटता।' },
      { en: 'Under “Refund list” is money that arrived and could not be put against a fee. The school gives it back itself; the principal or school admin then uses “Record that it was given back”.', hi: '“Refund list” में वह पैसा है जो आया पर किसी फ़ीस में नहीं लग सका। स्कूल उसे ख़ुद लौटाता है; फिर प्रिंसिपल या स्कूल एडमिन “Record that it was given back” से दर्ज करते हैं।' },
    ],
    start: { href: '/app/fees?tab=dues', label: { en: 'Fees', hi: 'Fees' } },
    related: ['fees-overdue-late-fee', 'take-fee-payment'],
    keywords: ['follow up', 'overdue', 'promise', 'hardship', 'refund', 'recovery', 'fees', 'बकाया', 'वादा', 'वापसी'],
  },
  {
    slug: 'see-a-guardian',
    category: 'students',
    audience: 'office_and_teachers',
    title: { en: 'See everything about one guardian', hi: 'एक अभिभावक के बारे में सब कुछ देखें' },
    summary: {
      en: 'The Parents screen shows a guardian’s children, what they have agreed to, whether messages reach their number, and their data requests.',
      hi: 'Parents स्क्रीन पर अभिभावक के बच्चे, उनकी सहमति, संदेश उनके नंबर तक पहुँचते हैं या नहीं, और उनके डेटा अनुरोध दिखते हैं।',
    },
    steps: [
      { en: 'Open “Parents” and type the guardian’s name or their child’s name.', hi: '“Parents” खोलें और अभिभावक का नाम या उनके बच्चे का नाम लिखें।' },
      { en: 'Tap the guardian. “Their number” says whether messages can go to it.', hi: 'अभिभावक पर दबाएँ। “Their number” बताता है कि उस पर संदेश जा सकते हैं या नहीं।' },
      { en: 'Under “Children and consent”, each kind of message shows “Agreed” or “Not agreed” for each child.', hi: '“Children and consent” में हर बच्चे के लिए हर तरह के संदेश पर “Agreed” या “Not agreed” दिखता है।' },
      { en: 'The principal or school admin presses “Record agreement” or “Record withdrawal” when the parent tells the school.', hi: 'जब अभिभावक स्कूल को बताएँ, तो प्रिंसिपल या स्कूल एडमिन “Record agreement” या “Record withdrawal” दबाते हैं।' },
    ],
    tips: [
      { en: 'A change in consent applies from the very next message.', hi: 'सहमति में बदलाव अगले ही संदेश से लागू होता है।' },
      { en: 'A teacher sees only the guardians of children in their own classes, and the last four digits of the number.', hi: 'शिक्षक को सिर्फ़ अपनी कक्षाओं के बच्चों के अभिभावक दिखते हैं, और नंबर के आख़िरी चार अंक।' },
      { en: 'To connect a guardian to TopperRoot, open “TopperRoot”, press “Make a TopperRoot code”, then “Share on WhatsApp”. The guardian only taps the link.', hi: 'अभिभावक को TopperRoot से जोड़ने के लिए “TopperRoot” खोलें, “Make a TopperRoot code” दबाएँ, फिर “Share on WhatsApp”। अभिभावक को बस लिंक दबाना है।' },
      { en: 'Under “Language of messages” the office can choose English or Hindi for one guardian.', hi: '“Language of messages” में कार्यालय एक अभिभावक के लिए अंग्रेज़ी या हिन्दी चुन सकता है।' },
    ],
    start: { href: '/app/parents', label: { en: 'Parents', hi: 'Parents' } },
    related: ['message-states', 'answer-a-parent'],
    keywords: ['parent', 'guardian', 'consent', 'language', 'stop', 'number', 'अभिभावक', 'सहमति'],
  },
  {
    slug: 'message-states',
    category: 'daily',
    audience: 'office',
    title: { en: 'See where each message to a parent got to', hi: 'देखें कि अभिभावक को गया हर संदेश कहाँ तक पहुँचा' },
    summary: {
      en: 'Every WhatsApp message your school sends is listed with its state: sent, delivered, read, failed, or held back with the reason.',
      hi: 'आपके स्कूल का भेजा हर WhatsApp संदेश अपनी स्थिति के साथ सूची में है: भेजा गया, पहुँचा, पढ़ा गया, विफल, या कारण के साथ रोका गया।',
    },
    steps: [
      { en: 'Open “Communication”. “Messages to parents” lists the last days, newest first.', hi: '“Communication” खोलें। “Messages to parents” में पिछले दिनों के संदेश हैं, सबसे नया पहले।' },
      { en: 'Tap “Failed” to see the messages that could not be delivered, then check that guardian’s number on the student’s page.', hi: 'जो संदेश नहीं पहुँच सके उन्हें देखने के लिए “Failed” दबाएँ, फिर विद्यार्थी के पेज पर उस अभिभावक का नंबर जाँचें।' },
      { en: 'Tap “Held back” to see what was not sent and why.', hi: 'क्या नहीं भेजा गया और क्यों, यह देखने के लिए “Held back” दबाएँ।' },
    ],
    tips: [
      { en: 'A message held back because the parent has not agreed is not sent later by itself. Record the parent’s consent on the student’s page first.', hi: 'अभिभावक की सहमति न होने से रोका गया संदेश बाद में अपने आप नहीं जाता। पहले विद्यार्थी के पेज पर अभिभावक की सहमति दर्ज करें।' },
      { en: 'While WhatsApp is not connected, the page says so: messages are recorded, and none reaches a phone.', hi: 'जब तक WhatsApp जुड़ा नहीं है, पेज यह बताता है: संदेश दर्ज होते हैं, पर कोई भी फ़ोन तक नहीं पहुँचता।' },
    ],
    start: { href: '/app/communication', label: { en: 'Communication', hi: 'Communication' } },
    related: ['whatsapp-settings', 'mark-attendance'],
    keywords: ['message', 'whatsapp', 'delivered', 'read', 'failed', 'held', 'communication', 'संदेश', 'पहुँचा'],
  },
  {
    slug: 'send-a-notice',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Send a notice to a class’s parents', hi: 'किसी कक्षा के अभिभावकों को नोटिस भेजें' },
    summary: {
      en: 'Staff write a notice for a class. The principal approves it, and only then does it go to that class’s guardians on WhatsApp.',
      hi: 'स्टाफ़ किसी कक्षा के लिए नोटिस लिखता है। प्रिंसिपल उसे मंज़ूर करते हैं, और तभी वह उस कक्षा के अभिभावकों को WhatsApp पर जाता है।',
    },
    steps: [
      { en: 'Open “Communication” and find “Notices to parents”.', hi: '“Communication” खोलें और “Notices to parents” देखें।' },
      { en: 'Choose the class, write the notice as parents will read it, and press “Send for approval”.', hi: 'कक्षा चुनें, नोटिस वैसा लिखें जैसा अभिभावक पढ़ेंगे, और “Send for approval” दबाएँ।' },
      { en: 'The principal reads it and presses “Approve and send”, or “Do not approve” with a reason the writer sees.', hi: 'प्रिंसिपल उसे पढ़कर “Approve and send” दबाते हैं, या “Do not approve” के साथ कारण लिखते हैं जो लिखने वाले को दिखता है।' },
      { en: 'After it is sent, the notice shows how many guardians it was delivered to and how many read it.', hi: 'भेजे जाने के बाद नोटिस दिखाता है कि वह कितने अभिभावकों तक पहुँचा और कितनों ने पढ़ा।' },
    ],
    tips: [
      { en: 'A teacher writes only for a class of their own. A notice for “All classes” is written by the principal or the school admin.', hi: 'शिक्षक सिर्फ़ अपनी कक्षा के लिए लिखते हैं। “All classes” का नोटिस प्रिंसिपल या स्कूल एडमिन लिखते हैं।' },
      { en: 'A notice cannot be edited after it is written. If the words are wrong, the principal does not approve it and it is written again.', hi: 'लिखने के बाद नोटिस बदला नहीं जा सकता। शब्द ग़लत हों, तो प्रिंसिपल उसे मंज़ूर नहीं करते और वह फिर लिखा जाता है।' },
      { en: 'A parent who has not agreed to messages, or who wrote STOP, is not sent the notice.', hi: 'जिस अभिभावक ने संदेशों की सहमति नहीं दी, या STOP लिखा, उसे नोटिस नहीं भेजा जाता।' },
    ],
    start: { href: '/app/communication', label: { en: 'Communication', hi: 'Communication' } },
    related: ['message-states', 'answer-a-parent'],
    keywords: ['notice', 'circular', 'class', 'parents', 'approve', 'whatsapp', 'नोटिस', 'सूचना'],
  },
  {
    slug: 'plan-a-ptm',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Plan a parent-teacher meeting', hi: 'अभिभावक-शिक्षक बैठक तय करें' },
    summary: {
      en: 'The office plans a meeting day and invites parents on WhatsApp. A parent books a time by replying, and the teacher marks who came.',
      hi: 'कार्यालय बैठक का दिन तय करता है और अभिभावकों को WhatsApp पर बुलाता है। अभिभावक जवाब देकर समय लेते हैं, और शिक्षक दर्ज करते हैं कि कौन आया।',
    },
    steps: [
      { en: 'Open “PTM Scheduler”. Under “Plan a meeting day”, give the name, the date, the times and the classes, then press “Make the meeting”.', hi: '“PTM Scheduler” खोलें। “Plan a meeting day” में नाम, तारीख़, समय और कक्षाएँ भरें, फिर “Make the meeting” दबाएँ।' },
      { en: 'Check the teachers and times, then press “Invite the parents”. Each parent gets one message from each of their children’s class teachers.', hi: 'शिक्षक और समय जाँचें, फिर “Invite the parents” दबाएँ। हर अभिभावक को अपने बच्चों के हर कक्षा-शिक्षक की ओर से एक संदेश मिलता है।' },
      { en: 'A parent replies with a time, such as 10:30, and that time shows their name. For a parent who phones, choose them and press “Book this time”.', hi: 'अभिभावक एक समय लिखकर भेजते हैं, जैसे 10:30, और उस समय पर उनका नाम दिखता है। फ़ोन करने वाले अभिभावक को चुनकर “Book this time” दबाएँ।' },
      { en: 'On the day, the teacher presses “Came” or “Did not come” for each parent and can add a note.', hi: 'बैठक के दिन शिक्षक हर अभिभावक के लिए “Came” या “Did not come” दबाते हैं और टिप्पणी जोड़ सकते हैं।' },
    ],
    tips: [
      { en: 'A time can be booked by one parent only. A parent who asks for a taken time is told which times are free.', hi: 'एक समय सिर्फ़ एक अभिभावक ले सकता है। लिया हुआ समय माँगने वाले अभिभावक को बताया जाता है कि कौन-से समय ख़ाली हैं।' },
      { en: 'Each parent who has booked is reminded the day before.', hi: 'समय ले चुके हर अभिभावक को एक दिन पहले याद दिलाया जाता है।' },
      { en: '“Cancel the meeting” tells every parent who had booked.', hi: '“Cancel the meeting” समय ले चुके हर अभिभावक को बता देता है।' },
    ],
    start: { href: '/app/ptm', label: { en: 'PTM Scheduler', hi: 'PTM Scheduler' } },
    related: ['send-a-notice', 'answer-a-parent'],
    keywords: ['ptm', 'meeting', 'parent teacher', 'slot', 'book', 'reminder', 'बैठक', 'समय'],
  },
  {
    slug: 'invite-to-an-event',
    category: 'daily',
    audience: 'office',
    title: { en: 'Invite parents to a school event', hi: 'अभिभावकों को स्कूल के कार्यक्रम में बुलाएँ' },
    summary: {
      en: 'Add an event for some classes or for every class, invite the parents on WhatsApp, and see how many are coming.',
      hi: 'कुछ कक्षाओं या सभी कक्षाओं के लिए कार्यक्रम जोड़ें, अभिभावकों को WhatsApp पर बुलाएँ, और देखें कितने आ रहे हैं।',
    },
    steps: [
      { en: 'Open “Events”. Under “Add an event”, give the name, the date, where it is and who is invited, then press “Save the event”.', hi: '“Events” खोलें। “Add an event” में नाम, तारीख़, जगह और किसे बुलाना है भरें, फिर “Save the event” दबाएँ।' },
      { en: 'Check the event in the list, then press “Invite the parents”. Only the classes you chose are told.', hi: 'सूची में कार्यक्रम जाँचें, फिर “Invite the parents” दबाएँ। सिर्फ़ चुनी हुई कक्षाओं को बताया जाता है।' },
      { en: 'Parents reply YES or NO. The event shows how many were invited, how many are coming and how many are not.', hi: 'अभिभावक YES या NO लिखते हैं। कार्यक्रम पर दिखता है कि कितने बुलाए गए, कितने आ रहे हैं और कितने नहीं।' },
    ],
    tips: [
      { en: 'A parent using TopperRoot can answer there with one tap. It counts the same as YES or NO on WhatsApp, and the newest answer is kept.', hi: 'TopperRoot इस्तेमाल करने वाले अभिभावक वहीं एक बार दबाकर जवाब दे सकते हैं। वह WhatsApp के YES या NO जैसा ही गिना जाता है, और सबसे नया जवाब रखा जाता है।' },
      { en: 'Everyone invited who has not said NO is reminded the day before.', hi: 'जिन बुलाए गए अभिभावकों ने NO नहीं कहा, उन्हें एक दिन पहले याद दिलाया जाता है।' },
      { en: '“Cancel the event” tells every parent who was invited.', hi: '“Cancel the event” हर बुलाए गए अभिभावक को बता देता है।' },
      { en: 'A parent who has not agreed to school messages, or who wrote STOP, is not sent the invitation.', hi: 'जिस अभिभावक ने स्कूल के संदेशों की सहमति नहीं दी, या STOP लिखा, उसे बुलावा नहीं भेजा जाता।' },
    ],
    start: { href: '/app/events', label: { en: 'Events', hi: 'Events' } },
    related: ['send-a-notice', 'plan-a-ptm'],
    keywords: ['event', 'function', 'sports day', 'invite', 'rsvp', 'cancel', 'कार्यक्रम', 'बुलावा'],
  },
  {
    slug: 'handle-a-complaint',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Record and settle a parent’s complaint', hi: 'अभिभावक की शिकायत दर्ज करें और सुलझाएँ' },
    summary: {
      en: 'A complaint is recorded with who will look into it and by when. The parent is told when it is noted and when it is closed.',
      hi: 'शिकायत इस बात के साथ दर्ज होती है कि उसे कौन देखेगा और कब तक। दर्ज होने और बंद होने पर अभिभावक को बताया जाता है।',
    },
    steps: [
      { en: 'Open “Complaints”. Under “Record a complaint”, find the guardian and write what they said.', hi: '“Complaints” खोलें। “Record a complaint” में अभिभावक को खोजें और लिखें कि उन्होंने क्या कहा।' },
      { en: 'The principal or school admin chooses who will look into it and by when, then presses “Record the complaint”.', hi: 'प्रिंसिपल या स्कूल एडमिन चुनते हैं कि इसे कौन देखेगा और कब तक, फिर “Record the complaint” दबाते हैं।' },
      { en: 'While you look into it, write what you find and press “Add as a note”. Notes stay inside the school.', hi: 'इसे देखते समय जो पता चले वह लिखकर “Add as a note” दबाएँ। टिप्पणियाँ स्कूल के भीतर रहती हैं।' },
      { en: 'When it is settled, write what was done and press “Close, and tell the parent this”.', hi: 'सुलझ जाने पर लिखें कि क्या किया गया और “Close, and tell the parent this” दबाएँ।' },
    ],
    tips: [
      { en: 'A parent can also send a complaint from TopperRoot. It goes to the principal and shows on My Day, and the words you close it with show in the parent’s app.', hi: 'अभिभावक TopperRoot से भी शिकायत भेज सकते हैं। वह प्रिंसिपल के पास जाती है और My Day पर दिखती है, और बंद करते समय लिखे आपके शब्द अभिभावक के ऐप में दिखते हैं।' },
      { en: 'A complaint cannot be closed without your words: the parent reads them.', hi: 'आपके शब्दों के बिना शिकायत बंद नहीं हो सकती: अभिभावक उन्हें पढ़ते हैं।' },
      { en: 'A complaint not settled by its due time is passed to the principal and shows on the principal’s My Day.', hi: 'जो शिकायत अपने समय तक नहीं सुलझती वह प्रिंसिपल को सौंप दी जाती है और उनके My Day पर दिखती है।' },
      { en: 'A complaint about a member of staff is not shown to that person until the principal has seen it.', hi: 'स्टाफ़ के किसी सदस्य के बारे में शिकायत उस व्यक्ति को तब तक नहीं दिखती जब तक प्रिंसिपल उसे देख न लें।' },
    ],
    start: { href: '/app/complaints', label: { en: 'Complaints', hi: 'Complaints' } },
    related: ['answer-a-parent', 'see-a-guardian'],
    keywords: ['complaint', 'concern', 'grievance', 'escalate', 'principal', 'close', 'शिकायत', 'समस्या'],
  },
  {
    slug: 'what-to-do-at-home',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Tell a parent what they can do at home', hi: 'अभिभावक को बताएँ कि वे घर पर क्या कर सकते हैं' },
    summary: {
      en: 'A draft answer is put together from what the child’s class was taught this week and the child’s own homework. You read it and approve it before it goes.',
      hi: 'जवाब का मसौदा इस हफ़्ते बच्चे की कक्षा में जो पढ़ाया गया और बच्चे के अपने होमवर्क से बनता है। जाने से पहले आप उसे पढ़कर मंज़ूर करते हैं।',
    },
    steps: [
      { en: 'Open “Children who need help” from the menu and press “Help at home”. Under “Draft an answer for a parent”, find the guardian and choose the child.', hi: 'मेनू से “Children who need help” खोलें और “Help at home” दबाएँ। “Draft an answer for a parent” में अभिभावक को खोजें और बच्चा चुनें।' },
      { en: 'Press “Draft the answer”. The draft appears under “Answers” with “What this answer used”.', hi: '“Draft the answer” दबाएँ। मसौदा “Answers” में “What this answer used” के साथ दिखता है।' },
      { en: 'Read it and change the words if you need to. Then press “Approve and send”, or “Discard”.', hi: 'इसे पढ़ें और ज़रूरत हो तो शब्द बदलें। फिर “Approve and send” या “Discard” दबाएँ।' },
    ],
    tips: [
      { en: 'Nothing goes to a parent until a person has approved it.', hi: 'किसी व्यक्ति की मंज़ूरी के बिना अभिभावक को कुछ नहीं जाता।' },
      { en: 'The draft uses only this child’s class topics and this child’s own homework. No other child’s work is in it.', hi: 'मसौदा सिर्फ़ इस बच्चे की कक्षा के विषय और इस बच्चे का अपना होमवर्क इस्तेमाल करता है। किसी और बच्चे का काम इसमें नहीं होता।' },
      { en: 'If nothing has been recorded as taught this week, there is nothing to base an answer on. Record what was taught in Daily Pulse first.', hi: 'अगर इस हफ़्ते कुछ पढ़ाया गया दर्ज नहीं है, तो जवाब का कोई आधार नहीं है। पहले Daily Pulse में दर्ज करें कि क्या पढ़ाया गया।' },
    ],
    start: { href: '/app/parent-ai', label: { en: 'Help at home', hi: 'घर पर मदद (Help at home)' } },
    related: ['answer-a-parent', 'daily-pulse-message'],
    keywords: ['home', 'help', 'parent ai', 'what to do', 'homework', 'tip', 'घर', 'मदद'],
  },
  {
    slug: 'answer-a-parent',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Answer a parent who wrote back', hi: 'जवाब लिखने वाले अभिभावक को उत्तर दें' },
    summary: {
      en: 'When a parent replies to a message from the school, it appears as a conversation. You can answer in your own words for 24 hours after they write.',
      hi: 'जब कोई अभिभावक स्कूल के संदेश का जवाब देता है, तो वह एक बातचीत के रूप में दिखता है। उनके लिखने के बाद 24 घंटे तक आप अपने शब्दों में जवाब दे सकते हैं।',
    },
    steps: [
      { en: 'Open “Communication”. “What parents wrote back” lists each conversation, new ones first.', hi: '“Communication” खोलें। “What parents wrote back” में हर बातचीत है, नई सबसे पहले।' },
      { en: 'Tap a conversation to read everything the parent wrote and everything the school sent to that number.', hi: 'अभिभावक ने जो लिखा और स्कूल ने उस नंबर पर जो भेजा, वह सब पढ़ने के लिए बातचीत पर दबाएँ।' },
      { en: 'Write in “Your reply” and press “Send reply”. It goes within a minute.', hi: '“Your reply” में लिखें और “Send reply” दबाएँ। यह एक मिनट के भीतर जाता है।' },
    ],
    tips: [
      { en: 'After 24 hours without a new message from the parent, a reply in your own words can no longer be sent. If they write again, you can answer.', hi: 'अभिभावक का नया संदेश आए बिना 24 घंटे बीत जाएँ, तो अपने शब्दों में जवाब नहीं भेजा जा सकता। वे फिर लिखें, तो आप जवाब दे सकते हैं।' },
      { en: 'A parent who writes STOP gets no more WhatsApp messages from the school. When they ask for messages again, the principal or school admin uses “Start messages again” and writes how they asked.', hi: 'जो अभिभावक STOP लिखता है, उसे स्कूल से और WhatsApp संदेश नहीं मिलते। जब वे फिर संदेश माँगें, तो प्रिंसिपल या स्कूल एडमिन “Start messages again” दबाकर लिखते हैं कि उन्होंने कैसे कहा।' },
      { en: 'A teacher sees only the conversations of parents of their own classes.', hi: 'शिक्षक को सिर्फ़ अपनी कक्षाओं के अभिभावकों की बातचीत दिखती है।' },
    ],
    start: { href: '/app/communication', label: { en: 'Communication', hi: 'Communication' } },
    related: ['message-states', 'mark-attendance'],
    keywords: ['reply', 'parent', 'whatsapp', 'conversation', 'stop', 'answer', 'जवाब', 'अभिभावक', 'बातचीत'],
  },
  {
    slug: 'whatsapp-settings',
    category: 'support',
    audience: 'office',
    title: { en: 'Settings: what is switched on, and your school’s WhatsApp', hi: 'सेटिंग: क्या चालू है, और आपके स्कूल का WhatsApp' },
    summary: {
      en: 'Settings shows which parts of SchoolingRoot your school has, and lets you connect the school’s own WhatsApp number. Most schools set WhatsApp up together with SchoolingRoot.',
      hi: 'सेटिंग में दिखता है कि SchoolingRoot के कौन-से हिस्से आपके स्कूल में चालू हैं, और यहीं से स्कूल का अपना WhatsApp नंबर जोड़ा जाता है। ज़्यादातर स्कूल WhatsApp को SchoolingRoot के साथ मिलकर सेट करते हैं।',
    },
    steps: [
      { en: 'Open Settings from the menu.', hi: 'मेनू से Settings खोलें।' },
      { en: 'The first list shows each part, whether it is on, and what changes when it is off. To change one, raise a ticket.', hi: 'पहली सूची में हर हिस्सा है: वह चालू है या नहीं, और बंद होने पर क्या बदलता है। बदलने के लिए टिकट भेजें।' },
      { en: 'Under “How each part is set up”, each part of the app has its own settings, each with a sentence on what it changes. Change a value and press “Save”; “Reset to default” puts back the starting value.', hi: '“How each part is set up” के नीचे ऐप के हर हिस्से की अपनी सेटिंग हैं, हर एक के साथ एक वाक्य कि वह क्या बदलती है। मान बदलें और “Save” दबाएँ; “Reset to default” शुरुआती मान वापस रख देता है।' },
      { en: 'Under “WhatsApp Business Account”, press “Connect your own WhatsApp Business Account”.', hi: '“WhatsApp Business Account” के नीचे “Connect your own WhatsApp Business Account” दबाएँ।' },
      { en: 'Enter the “WABA ID”, the “Phone number ID (Meta)”, the “Access token” and the “Webhook verify token” from your Meta Business account, then save.', hi: 'अपने Meta Business खाते से “WABA ID”, “Phone number ID (Meta)”, “Access token” और “Webhook verify token” भरें, फिर सेव करें।' },
    ],
    tips: [
      { en: 'Not sure where to find these? Raise a ticket and SchoolingRoot will set it up with you.', hi: 'ये कहाँ मिलेंगे, पक्का नहीं? टिकट भेजें, SchoolingRoot आपके साथ मिलकर सेट कर देगा।' },
      { en: 'Until your own number is connected and checked, your school’s messages do not go out from your own number.', hi: 'जब तक आपका अपना नंबर जुड़कर जाँच नहीं लिया जाता, आपके स्कूल के संदेश आपके अपने नंबर से नहीं जाते।' },
    ],
    start: { href: '/app/settings', label: { en: 'Settings', hi: 'Settings' } },
    related: ['raise-a-ticket', 'compliance-screen'],
    keywords: ['settings', 'whatsapp', 'waba', 'token', 'modules', 'switch', 'plan', 'सेटिंग', 'व्हाट्सऐप', 'whatsapp kaise jode'],
  },
  {
    slug: 'make-a-certificate',
    category: 'daily',
    audience: 'office',
    title: { en: 'Make a certificate with the free certificate tool', hi: 'मुफ़्त certificate tool से प्रमाणपत्र बनाएँ' },
    summary: {
      en: 'The free tool on our website makes transfer, bonafide, character, study and achievement certificates as a PDF, without your student records. Certificates from the student record, with the issue register and a QR code to verify them, are in the school app under Documents & Certificates.',
      hi: 'हमारी वेबसाइट का मुफ़्त tool transfer, bonafide, character, study और achievement प्रमाणपत्र PDF के रूप में बनाता है, आपके विद्यार्थी रिकॉर्ड के बिना। विद्यार्थी रिकॉर्ड से बने प्रमाणपत्र, issue register और जाँच के लिए QR code के साथ, स्कूल ऐप में Documents & Certificates में हैं।',
    },
    steps: [
      { en: 'Open “Free tools” on the SchoolingRoot website and choose the certificate you need.', hi: 'SchoolingRoot वेबसाइट पर “Free tools” खोलें और जो प्रमाणपत्र चाहिए उसे चुनें।' },
      { en: 'Press “Add school” once and add the name, address and logo. Every free tool then uses them.', hi: 'एक बार “Add school” दबाएँ और नाम, पता और logo जोड़ें। फिर हर free tool इन्हीं का उपयोग करता है।' },
      { en: 'Fill in the student’s details exactly as in your school records. The page beside the boxes changes as you type.', hi: 'विद्यार्थी का विवरण ठीक वैसा भरें जैसा स्कूल के रिकॉर्ड में है। लिखते ही साथ का पन्ना बदलता जाता है।' },
      { en: 'Open “More details” only for what your board or office needs.', hi: '“More details” तभी खोलें जब आपके board या कार्यालय को और जानकारी चाहिए।' },
      { en: 'Check every detail on the page, then press “Download PDF” or “Print”.', hi: 'पन्ने पर हर विवरण जाँचें, फिर “Download PDF” या “Print” दबाएँ।' },
      { en: 'Download the issue register before closing the tab, and keep it with your school records.', hi: 'टैब बंद करने से पहले issue register डाउनलोड करें और उसे स्कूल के रिकॉर्ड के साथ रखें।' },
    ],
    tips: [
      { en: 'Nothing is uploaded. Your school details stay in this browser until you clear them; the student’s details are gone when you close the tab.', hi: 'कुछ भी upload नहीं होता। आपके स्कूल का विवरण इसी browser में रहता है, जब तक आप उसे न मिटाएँ; टैब बंद करते ही विद्यार्थी का विवरण मिट जाता है।' },
      { en: 'This tool does not read your student records and keeps no issue register for you. Certificates inside the app do both.', hi: 'यह tool आपके विद्यार्थी रिकॉर्ड नहीं पढ़ता और आपके लिए कोई issue register नहीं रखता। ऐप के अंदर के प्रमाणपत्र ये दोनों करते हैं।' },
    ],
    start: { href: '/free-tools', label: { en: 'Free tools', hi: 'Free tools' } },
    related: ['issue-certificates', 'student-id-cards', 'raise-a-ticket'],
    keywords: ['tc', 'transfer certificate', 'bonafide', 'character certificate', 'study certificate', 'pdf', 'प्रमाणपत्र', 'टीसी', 'बोनाफाइड', 'सर्टिफिकेट'],
  },
  {
    slug: 'raise-a-ticket',
    category: 'support',
    audience: 'everyone',
    title: { en: 'Raise a support ticket', hi: 'सहायता टिकट बनाएँ' },
    summary: { en: 'Ask SchoolingRoot for help and follow the answer in the app.', hi: 'SchoolingRoot से मदद माँगें और जवाब ऐप में ही देखें।' },
    steps: [
      { en: 'Open “Raise Ticket” under “Help” in the menu and press “Raise a ticket”.', hi: 'मेनू में “Help” के नीचे “Raise Ticket” खोलें और “Raise a ticket” दबाएँ।' },
      { en: 'Choose what it is about and, if you know it, which part of the app.', hi: 'चुनें कि यह किस बारे में है और, पता हो तो, ऐप का कौन-सा हिस्सा।' },
      { en: 'Write a short subject, then what you were doing, what you expected and what you saw.', hi: 'एक छोटा subject लिखें, फिर लिखें कि आप क्या कर रहे थे, क्या उम्मीद थी और क्या दिखा।' },
      { en: 'Add up to 5 screenshots if they help (PNG, JPEG or WebP, 4 MB each).', hi: 'ज़रूरत हो तो 5 तक screenshot जोड़ें (PNG, JPEG या WebP, हर एक 4 MB तक)।' },
      { en: 'Press “Raise ticket”. Note the reference, for example T-1A2B3C4D.', hi: '“Raise ticket” दबाएँ। reference नोट कर लें, जैसे T-1A2B3C4D।' },
      { en: 'Open the ticket to read replies. When it says “Waiting on school”, reply so work can continue.', hi: 'जवाब पढ़ने के लिए टिकट खोलें। जब “Waiting on school” लिखा हो, तो जवाब दें ताकि काम आगे बढ़े।' },
      { en: 'When it is “Resolved”, press “Yes, it is solved: close”, or “Not solved: reopen”.', hi: 'जब “Resolved” लिखा हो, तो “Yes, it is solved: close” या “Not solved: reopen” दबाएँ।' },
    ],
    tips: [
      { en: 'Never put a password or a one-time code in a ticket.', hi: 'टिकट में कभी पासवर्ड या one-time code न लिखें।' },
      { en: 'Hide anything private before you take a screenshot.', hi: 'Screenshot लेने से पहले कोई भी निजी जानकारी छिपा दें।' },
      { en: 'The principal and school admin see all of the school’s tickets. Everyone else sees only their own.', hi: 'प्रिंसिपल और स्कूल एडमिन को स्कूल के सभी टिकट दिखते हैं। बाकी सभी को केवल अपने टिकट दिखते हैं।' },
    ],
    start: { href: '/app/help/ticket', label: { en: 'Support tickets', hi: 'सहायता टिकट' } },
    related: ['sign-in', 'mark-attendance'],
    keywords: ['support', 'help', 'problem', 'issue', 'complaint', 'bug', 'error', 'madad', 'मदद', 'समस्या', 'शिकायत', 'टिकट'],
  },
  {
    slug: 'register-your-school',
    category: 'support',
    audience: 'everyone',
    title: { en: 'Register your school', hi: 'अपना स्कूल रजिस्टर करें' },
    summary: { en: 'For a school that is not on SchoolingRoot yet: apply online; the principal gets an invitation once it is approved.', hi: 'उस स्कूल के लिए जो अभी SchoolingRoot पर नहीं है: ऑनलाइन आवेदन करें; मंज़ूरी के बाद प्रिंसिपल को निमंत्रण मिलता है।' },
    steps: [
      { en: 'Open the “Register your school” page on the SchoolingRoot website.', hi: 'SchoolingRoot वेबसाइट पर “Register your school” पेज खोलें।' },
      { en: 'Step 1, “About your school”: school name, city or town, state, board, approximate number of students, and the principal’s name, email and mobile.', hi: 'Step 1, “About your school”: स्कूल का नाम, शहर या क़स्बा, राज्य, बोर्ड, विद्यार्थियों की अनुमानित संख्या, और प्रिंसिपल का नाम, ईमेल और मोबाइल।' },
      { en: 'Press “Continue: email me a code”. We send a 6-digit code to the principal’s email.', hi: '“Continue: email me a code” दबाएँ। हम प्रिंसिपल के ईमेल पर 6 अंकों का कोड भेजते हैं।' },
      { en: 'Step 2, “Confirm your email”: type that code and press “Confirm and send application”. The code works for 15 minutes.', hi: 'Step 2, “Confirm your email”: वह कोड लिखें और “Confirm and send application” दबाएँ। कोड 15 मिनट तक चलता है।' },
      { en: 'Our team reviews the application. Once approved, the principal gets an email invitation to set a password.', hi: 'हमारी टीम आवेदन की समीक्षा करती है। मंज़ूरी के बाद प्रिंसिपल को पासवर्ड सेट करने का ईमेल निमंत्रण मिलता है।' },
      { en: 'The principal signs in, opens “Staff” and presses “Add staff”: name, role and email, then “Add”. For a person with no email, tick “They have no email”.', hi: 'प्रिंसिपल साइन इन करके “Staff” खोलते हैं और “Add staff” दबाते हैं: नाम, role और ईमेल, फिर “Add”। जिनका ईमेल नहीं है उनके लिए “They have no email” पर टिक करें।' },
    ],
    tips: [
      { en: 'No code? Check spam, then use “Send a new code”.', hi: 'कोड नहीं आया? Spam देखें, फिर “Send a new code” दबाएँ।' },
      { en: 'Parents and students never need an account.', hi: 'माता-पिता और विद्यार्थियों को कभी खाता बनाने की ज़रूरत नहीं होती।' },
      { en: 'The details are used only to review the application and contact the principal.', hi: 'यह जानकारी केवल आवेदन की समीक्षा और प्रिंसिपल से संपर्क के लिए उपयोग होती है।' },
    ],
    start: { href: '/register-school', label: { en: 'Register your school', hi: 'Register your school' } },
    related: ['sign-in', 'raise-a-ticket'],
    keywords: ['new school', 'onboarding', 'apply', 'application', 'signup', 'sign up', 'join', 'नया स्कूल', 'आवेदन', 'पंजीकरण', 'रजिस्ट्रेशन'],
  },
  // --- P5 (docs/26): one block a slice. A slice's lines go between its own two marker lines, nowhere else. ---
  // p5-8a begin
  // p5-8a end
  // p5-8b begin
  {
    slug: 'staff-leave',
    category: 'daily',
    audience: 'everyone',
    title: { en: 'Ask for leave, and decide a leave request', hi: 'छुट्टी माँगें, और छुट्टी की माँग तय करें' },
    summary: {
      en: 'A member of staff asks for whole days of leave on their own account page. The principal or the school admin decides, and nobody decides their own.',
      hi: 'स्टाफ़ का सदस्य अपने खाते के पेज पर पूरे दिनों की छुट्टी माँगता है। प्रिंसिपल या स्कूल एडमिन तय करते हैं, और कोई अपनी माँग ख़ुद तय नहीं करता।',
    },
    steps: [
      { en: 'Open “My account”. Under “My leave”, choose the “First day” and the “Last day”, then the “Kind of leave”, and write the “Reason”.', hi: '“My account” खोलें। “My leave” में “First day” और “Last day” चुनें, फिर “Kind of leave”, और “Reason” लिखें।' },
      { en: 'Press “Ask for leave”. The request shows under “My requests” as “Waiting”.', hi: '“Ask for leave” दबाएँ। माँग “My requests” में “Waiting” के रूप में दिखती है।' },
      { en: 'The principal or the school admin opens “Staff”. Under “Leave requests waiting” they press “Approve”, or write a note and press “Refuse”.', hi: 'प्रिंसिपल या स्कूल एडमिन “Staff” खोलते हैं। “Leave requests waiting” में वे “Approve” दबाते हैं, या टिप्पणी लिखकर “Refuse” दबाते हैं।' },
      { en: 'Open “My account” again to read the answer. To take a request back, press “Withdraw”.', hi: 'जवाब पढ़ने के लिए “My account” फिर खोलें। माँग वापस लेने के लिए “Withdraw” दबाएँ।' },
      { en: 'When someone phones in, the principal or the school admin fills in “Record leave for a member of staff” on “Staff” and presses “Record leave”.', hi: 'जब कोई फ़ोन करके बताए, तो प्रिंसिपल या स्कूल एडमिन “Staff” पर “Record leave for a member of staff” भरते हैं और “Record leave” दबाते हैं।' },
    ],
    tips: [
      { en: 'Only you, the principal and the school admin can read a leave request and its reason.', hi: 'छुट्टी की माँग और उसका कारण सिर्फ़ आप, प्रिंसिपल और स्कूल एडमिन पढ़ सकते हैं।' },
      { en: 'Nobody decides their own request: the principal’s is decided by the school admin, and the school admin’s by the principal.', hi: 'कोई अपनी माँग ख़ुद तय नहीं करता: प्रिंसिपल की माँग स्कूल एडमिन तय करते हैं, और स्कूल एडमिन की प्रिंसिपल।' },
      { en: 'You can withdraw a request while it waits, or approved leave before its first day. After that, the principal or the school admin cancels it.', hi: 'माँग जब तक इंतज़ार में है, या मंज़ूर छुट्टी अपने पहले दिन से पहले, आप वापस ले सकते हैं। उसके बाद प्रिंसिपल या स्कूल एडमिन उसे रद्द करते हैं।' },
      { en: 'To change the days, withdraw the request and ask again. Leave is for whole days.', hi: 'दिन बदलने के लिए माँग वापस लें और फिर माँगें। छुट्टी पूरे दिनों की होती है।' },
    ],
    start: { href: '/app/account', label: { en: 'My account', hi: 'मेरा खाता (My account)' } },
    related: ['send-staff-reset-code', 'use-my-day'],
    keywords: ['leave', 'day off', 'sick leave', 'casual leave', 'approve leave', 'refuse leave', 'withdraw leave', 'chutti', 'chhutti', 'छुट्टी', 'अवकाश'],
  },
  // p5-8b end
  // c572 begin
  {
    slug: 'staff-check-in',
    category: 'daily',
    audience: 'everyone',
    title: { en: 'Check in at school, and see your days', hi: 'स्कूल में चेक-इन करें, और अपने दिन देखें' },
    summary: {
      en: 'Staff check in and out with one button, only at the school: on My Day on a phone, and at the top of the menu everywhere. The phone’s place is read when you tap, and only the distance is kept. The principal turns it on.',
      hi: 'स्टाफ़ एक बटन से स्कूल में ही चेक-इन और चेक-आउट करता है: फ़ोन पर मेरा दिन में, और हर जगह मेनू में सबसे ऊपर। फ़ोन की जगह टैप के समय पढ़ी जाती है, और केवल दूरी रखी जाती है। प्रिंसिपल इसे चालू करते हैं।',
    },
    steps: [
      { en: 'The principal opens “Staff presence”, presses “Use this device’s location” while at the school, adjusts the point if needed, chooses the radius (100 metres to start), and presses “Turn on”.', hi: 'प्रिंसिपल “Staff presence” खोलते हैं, स्कूल में रहते हुए “Use this device’s location” दबाते हैं, ज़रूरत हो तो जगह ठीक करते हैं, दायरा चुनते हैं (शुरू में 100 मीटर), और “Turn on” दबाते हैं।' },
      { en: 'On arrival at school, tap “Check in” on My Day, or at the top of the menu. The first time, read the short notice and press “I agree”. Allow location when the phone asks.', hi: 'स्कूल पहुँचकर मेरा दिन में, या मेनू में सबसे ऊपर, “Check in” टैप करें। पहली बार छोटी सूचना पढ़कर “I agree” दबाएँ। फ़ोन पूछे तो लोकेशन की अनुमति दें।' },
      { en: 'You see at once if it passed. If you are too far, it says how far, and nothing is marked.', hi: 'तुरंत दिखता है कि हुआ या नहीं। अगर आप बहुत दूर हैं तो लिखा आता है कितनी दूर, और कुछ दर्ज नहीं होता।' },
      { en: 'When you leave, tap “Check out”. Signing out while checked in also asks for your place; if you are outside the school you are signed out all the same, and it does not count as a check-out.', hi: 'जाते समय “Check out” टैप करें। चेक-इन रहते हुए साइन-आउट करने पर भी जगह माँगी जाती है; अगर आप स्कूल के बाहर हैं तब भी आप साइन-आउट हो जाते हैं, पर वह चेक-आउट नहीं गिना जाता।' },
      { en: 'Open “My attendance” from the same button to see your month: each day, the times, whether each check was inside the school and how far, and your leave. “Apply for leave” opens the same leave form as “My account”.', hi: 'उसी बटन से “My attendance” खोलें: आपका महीना, हर दिन, समय, हर जाँच स्कूल के अंदर थी या नहीं और कितनी दूर, और आपकी छुट्टी। “Apply for leave” वही फ़ॉर्म खोलता है जो “My account” में है।' },
    ],
    tips: [
      { en: 'Opening the app marks nothing. Only a tap on the Attendance button does. You may turn location off after checking in; nothing is tracked.', hi: 'ऐप खोलने से कुछ दर्ज नहीं होता। केवल Attendance बटन का टैप करता है। चेक-इन के बाद आप लोकेशन बंद कर सकते हैं; कुछ ट्रैक नहीं होता।' },
      { en: 'The school keeps only the distance, the accuracy, inside or outside, and the time. Never your coordinates.', hi: 'स्कूल केवल दूरी, सटीकता, अंदर या बाहर, और समय रखता है। आपके निर्देशांक कभी नहीं।' },
      { en: 'A day the school is closed, or a day of approved leave, is never marked absent. The principal can correct a day, with a reason, on “Staff presence”.', hi: 'स्कूल बंद होने का दिन, या मंज़ूर छुट्टी का दिन, कभी अनुपस्थित नहीं गिना जाता। प्रिंसिपल “Staff presence” पर कारण लिखकर किसी दिन को ठीक कर सकते हैं।' },
    ],
    start: { href: '/app/my-attendance', label: { en: 'My attendance', hi: 'मेरी उपस्थिति (My attendance)' } },
    related: ['staff-leave', 'use-my-day'],
    keywords: ['check in', 'check out', 'staff presence', 'location', 'geofence', 'late', 'absent', 'चेक-इन'],
  },
  // c572 end
  // c573 begin
  {
    slug: 'run-payroll',
    category: 'daily',
    audience: 'office',
    title: { en: 'Run a month’s payroll', hi: 'किसी महीने का वेतन चलाएँ' },
    summary: {
      en: 'The accountant drafts the month from each person’s salary heads and attendance, checks it, the principal approves it, and it is marked paid with the bank’s reference. A paid month never changes.',
      hi: 'अकाउंटेंट हर व्यक्ति के वेतन-मद और उपस्थिति से महीना तैयार करता है, जाँचता है, प्रिंसिपल मंज़ूर करते हैं, और बैंक के रेफ़रेंस के साथ “भुगतान हुआ” दर्ज होता है। भुगतान हुआ महीना कभी नहीं बदलता।',
    },
    steps: [
      { en: 'Open “People and salary”. For each person add their heads (basic, allowances, deductions) with the date each starts, say whether provident fund, ESI and professional tax apply, and add their bank details. Staff accounts come in by themselves; use “Add a person” for a cook, driver or guard.', hi: '“People and salary” खोलें। हर व्यक्ति के मद (बेसिक, भत्ते, कटौतियाँ) शुरू होने की तारीख़ के साथ जोड़ें, बताएँ कि प्रोविडेंट फ़ंड, ESI और प्रोफ़ेशनल टैक्स लागू हैं या नहीं, और बैंक विवरण जोड़ें। स्टाफ़ खाते अपने-आप आ जाते हैं; रसोइये, ड्राइवर या गार्ड के लिए “Add a person” इस्तेमाल करें।' },
      { en: 'Open “Run”, choose the month and press “Draft this month”. Anything that stops the month is written in plain words beside the person: a rule SchoolingRoot has not typed yet, a professional tax table that is missing, or attendance not closed.', hi: '“Run” खोलें, महीना चुनें और “Draft this month” दबाएँ। जो भी महीने को रोकता है वह व्यक्ति के पास सरल शब्दों में लिखा होता है: ऐसा नियम जो SchoolingRoot ने अभी नहीं डाला, प्रोफ़ेशनल टैक्स की तालिका का न होना, या उपस्थिति का बंद न होना।' },
      { en: 'Loss of pay comes from staff attendance (absent days). If attendance is off, or a person has no login, type their days under “Loss of pay days” with a reason. Add one-off lines (a bonus, a correction of a paid month) under “One-off lines”.', hi: 'वेतन-कटौती (loss of pay) स्टाफ़ उपस्थिति के अनुपस्थित दिनों से आती है। उपस्थिति बंद हो या व्यक्ति का लॉगिन न हो तो “Loss of pay days” में कारण के साथ दिन लिखें। एक-बार की पंक्तियाँ (बोनस, भुगतान हुए महीने का सुधार) “One-off lines” में जोड़ें।' },
      { en: 'The accountant presses “Check”. The principal opens the month and presses “Approve”. The person who checked cannot approve the same month; the school admin may do either step, never both.', hi: 'अकाउंटेंट “Check” दबाता है। प्रिंसिपल महीना खोलकर “Approve” दबाते हैं। जिसने जाँचा वह उसी महीने को मंज़ूर नहीं कर सकता; स्कूल एडमिन कोई एक चरण कर सकता है, दोनों कभी नहीं।' },
      { en: 'Press “Download the bank file”, pay in the bank, then type the bank’s reference and press “Mark paid”. Each person now sees their payslip on “My account”.', hi: '“Download the bank file” दबाएँ, बैंक में भुगतान करें, फिर बैंक का रेफ़रेंस लिखकर “Mark paid” दबाएँ। अब हर व्यक्ति अपनी पेस्लिप “My account” में देखता है।' },
    ],
    tips: [
      { en: 'No rate or limit is built in. Provident fund, ESI and professional tax apply only from rules SchoolingRoot (or the school, for professional tax) has typed with their source and date. A person flagged for a rule that is missing stops the month; it is never taken as zero.', hi: 'कोई दर या सीमा पहले से नहीं भरी है। प्रोविडेंट फ़ंड, ESI और प्रोफ़ेशनल टैक्स केवल उन नियमों से लागू होते हैं जो SchoolingRoot (या प्रोफ़ेशनल टैक्स के लिए स्कूल) ने स्रोत और तारीख़ के साथ डाले हैं। जिस नियम का इंतज़ार है उसके लिए चिह्नित व्यक्ति महीने को रोकता है; उसे कभी शून्य नहीं माना जाता।' },
      { en: 'A paid month cannot be changed. A mistake is put right as a one-off line in the next month. A raise typed late for an earlier paid month comes as an “Arrears” line.', hi: 'भुगतान हुआ महीना बदला नहीं जा सकता। ग़लती अगले महीने की एक-बार की पंक्ति से सुधरती है। पहले के भुगतान हुए महीने की देर से डाली गई वेतन-वृद्धि “Arrears” पंक्ति बनकर आती है।' },
      { en: 'The bank file is a generic payment list. The format of a particular bank comes later, from that bank’s own document.', hi: 'बैंक फ़ाइल एक सामान्य भुगतान-सूची है। किसी विशेष बैंक का प्रारूप बाद में, उसी बैंक के अपने दस्तावेज़ से आएगा।' },
    ],
    start: { href: '/app/payroll', label: { en: 'Payroll', hi: 'पेरोल (Payroll)' } },
    related: ['staff-check-in', 'read-my-payslip'],
    keywords: ['payroll', 'salary', 'payslip', 'provident fund', 'pf', 'esi', 'professional tax', 'tds', 'loss of pay', 'bank file', 'वेतन', 'पेरोल'],
  },
  {
    slug: 'read-my-payslip',
    category: 'daily',
    audience: 'everyone',
    title: { en: 'Read and print my payslip', hi: 'अपनी पेस्लिप देखें और प्रिंट करें' },
    summary: {
      en: 'Once the principal has approved a month, your payslip is on “My account”. You see only your own.',
      hi: 'प्रिंसिपल के महीना मंज़ूर करने के बाद आपकी पेस्लिप “My account” में होती है। आप केवल अपनी देखते हैं।',
    },
    steps: [
      { en: 'Open “My account”. Under “My payslips” each approved or paid month is listed with what you are paid.', hi: '“My account” खोलें। “My payslips” में हर मंज़ूर या भुगतान हुआ महीना, आपको मिलने वाली राशि के साथ, लिखा होता है।' },
      { en: 'Press the month. The payslip lists every earning and deduction, the loss of pay with its days, and the net.', hi: 'महीने को दबाएँ। पेस्लिप में हर आय और कटौती, दिनों के साथ वेतन-कटौती, और शुद्ध राशि होती है।' },
      { en: 'Press “Print or save as PDF” to keep a copy.', hi: 'प्रति रखने के लिए “Print or save as PDF” दबाएँ।' },
    ],
    tips: [
      { en: 'If a figure looks wrong, tell the accountant. A paid month is not changed; the fix comes as a line in the next month.', hi: 'कोई राशि ग़लत लगे तो अकाउंटेंट को बताएँ। भुगतान हुआ महीना नहीं बदलता; सुधार अगले महीने की पंक्ति में आता है।' },
    ],
    start: { href: '/app/account', label: { en: 'My account', hi: 'मेरा खाता (My account)' } },
    related: ['run-payroll', 'staff-check-in'],
    keywords: ['payslip', 'salary slip', 'salary', 'print', 'वेतन पर्ची', 'पेस्लिप'],
  },
  // c573 end
  // p5-8c begin
  {
    slug: 'cover-a-class',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Give a class a teacher when its own teacher is on leave', hi: 'जब कक्षा के शिक्षक छुट्टी पर हों, तो कक्षा को दूसरा शिक्षक दें' },
    summary: {
      en: 'Proxy Auto lists the periods of every teacher on approved leave, with the free teachers for each. A person assigns with one tap; nothing is assigned by itself.',
      hi: 'Proxy Auto उन सभी शिक्षकों के पीरियड दिखाता है जिनकी छुट्टी मंज़ूर है, और हर पीरियड के लिए खाली शिक्षक। सौंपना एक व्यक्ति का एक टैप है; अपने आप कुछ नहीं सौंपा जाता।',
    },
    steps: [
      { en: 'Open “Proxy Auto”. It opens on “Today”. To plan ahead, press “Tomorrow” or choose “Another day”.', hi: '“Proxy Auto” खोलें। यह “Today” पर खुलता है। आगे की तैयारी के लिए “Tomorrow” दबाएँ या “Another day” चुनें।' },
      { en: 'Each period of a teacher on leave is marked “Needs cover”. Under “Free teachers”, every name says why it is offered.', hi: 'छुट्टी पर गए शिक्षक के हर पीरियड पर “Needs cover” लिखा होता है। “Free teachers” में हर नाम के साथ लिखा है कि वह क्यों सुझाया गया।' },
      { en: 'Press “Assign” beside the teacher you choose. The period is now marked “Covered”.', hi: 'जिस शिक्षक को चुनें उसके सामने “Assign” दबाएँ। अब पीरियड पर “Covered” लिखा दिखेगा।' },
      { en: 'To change it, press “Undo”, then assign another teacher.', hi: 'बदलने के लिए “Undo” दबाएँ, फिर किसी दूसरे शिक्षक को सौंपें।' },
      { en: 'The teacher opens “Proxy Auto” and reads “Your covers”. The same periods show on My Day. No message is sent.', hi: 'शिक्षक “Proxy Auto” खोलकर “Your covers” पढ़ते हैं। वही पीरियड My Day पर भी दिखते हैं। कोई संदेश नहीं भेजा जाता।' },
    ],
    tips: [
      { en: 'An empty list means no teacher’s leave is approved for that day. The principal or the school admin approves leave, or records it for someone who phoned in, on “Staff”.', hi: 'सूची खाली होने का मतलब है कि उस दिन के लिए किसी शिक्षक की छुट्टी मंज़ूर नहीं है। प्रिंसिपल या स्कूल एडमिन “Staff” पर छुट्टी मंज़ूर करते हैं, या फ़ोन करके बताने वाले की छुट्टी वहीं दर्ज करते हैं।' },
      { en: 'The order is: teaches the subject, then the fewest periods that day, then the fewest covers that week. You may choose any free teacher on the list.', hi: 'क्रम यह है: जो वह विषय पढ़ाते हैं, फिर जिनके उस दिन सबसे कम पीरियड हैं, फिर जिनकी उस हफ़्ते सबसे कम एवज़ी है। आप सूची के किसी भी खाली शिक्षक को चुन सकते हैं।' },
      { en: 'A period is covered once, and a teacher covers one class in a period. A second tap for the same period or the same teacher is refused.', hi: 'एक पीरियड की एवज़ी एक ही बार तय होती है, और एक शिक्षक एक पीरियड में एक ही कक्षा लेते हैं। उसी पीरियड या उसी शिक्षक के लिए दूसरा टैप नहीं माना जाता।' },
      { en: 'If approved leave is cancelled, its covers from today on are undone with it, and each covering teacher is told on My Day.', hi: 'अगर मंज़ूर छुट्टी रद्द हो जाए, तो आज से आगे की उसकी एवज़ी उसी के साथ हट जाती है, और हर एवज़ी शिक्षक को उसके दिन की सूची में बताया जाता है।' },
    ],
    start: { href: '/app/proxy', label: { en: 'Proxy Auto', hi: 'एवज़ी शिक्षक (Proxy Auto)' } },
    related: ['staff-leave', 'timetable'],
    keywords: ['proxy', 'cover', 'substitute', 'substitution', 'arrangement', 'free period', 'absent teacher', 'evazi', 'एवज़ी', 'प्रॉक्सी', 'अनुपस्थित शिक्षक'],
  },
  // p5-8c end
  // p5-8d begin
  {
    slug: 'read-the-dashboard',
    category: 'daily',
    audience: 'office',
    title: { en: 'Read the school’s numbers and open the rows behind one', hi: 'स्कूल के आँकड़े पढ़ें और किसी संख्या के पीछे की पंक्तियाँ खोलें' },
    summary: {
      en: 'My Day shows the school’s numbers below the day’s work: for today, 7 days, 30 days or any days you choose, counted from the school’s own records. A number opens the rows behind it, and every number says how it is counted.',
      hi: 'मेरा दिन में दिन के काम के नीचे स्कूल की संख्याएँ दिखती हैं: आज, 7 दिन, 30 दिन या आपके चुने दिनों की, जो स्कूल के अपने रिकॉर्ड से गिनी जाती हैं। संख्या अपने पीछे की पंक्तियाँ खोलती है, और हर संख्या बताती है कि वह कैसे गिनी जाती है।',
    },
    steps: [
      { en: 'Open “My Day”. The cards at the top are the work that waits today; tap one to go straight to it.', hi: '“My Day” खोलें। सबसे ऊपर के कार्ड वे काम हैं जो आज बाकी हैं; किसी पर टैप करें और सीधे वहाँ पहुँचें।' },
      { en: 'Scroll down to “The school in numbers”. If something has no card of its own, it is listed there under “Needs your attention” with one button.', hi: 'नीचे “The school in numbers” तक जाएँ। जिस काम का अपना कार्ड नहीं है, वह वहाँ “Needs your attention” में एक बटन के साथ दिखता है।' },
      { en: 'Choose the days: “Today”, “7 days” or “30 days”. Numbers about a span of days change; each number says which days it is about.', hi: 'दिन चुनें: “Today”, “7 days” या “30 days”। कई दिनों वाली संख्याएँ बदलती हैं; हर संख्या बताती है कि वह किन दिनों की है।' },
      { en: 'Tap a number to open the rows behind it: the classes not marked, the fee entries overdue, the messages held back. The list’s title says how many rows it has; a number that is not a link has no such list yet.', hi: 'किसी संख्या पर टैप करके उसके पीछे की पंक्तियाँ खोलें: बिना हाज़िरी की कक्षाएँ, तारीख़ निकली फ़ीस, रोके गए संदेश। सूची का शीर्षक बताता है कि उसमें कितनी पंक्तियाँ हैं; जो संख्या लिंक नहीं है, उसकी ऐसी सूची अभी नहीं है।' },
      { en: 'Open “Why this?” under a number to read how it is counted, what it is counted from, and when.', hi: 'किसी संख्या के नीचे “Why this?” खोलें और पढ़ें कि वह कैसे, किससे और कब गिनी गई।' },
      { en: 'On a chart, press “Table” to read the same numbers as a list. “Download CSV” saves what is on the screen.', hi: 'किसी चार्ट पर “Table” दबाएँ और वही संख्याएँ सूची के रूप में पढ़ें। “Download CSV” स्क्रीन पर जो है उसे सेव करता है।' },
    ],
    tips: [
      { en: 'A number you do not see is one your role cannot read, or its module is switched off. It is never shown as zero.', hi: 'जो संख्या आपको नहीं दिखती, उसे आपकी भूमिका पढ़ नहीं सकती या उसका मॉड्यूल बंद है। उसे कभी शून्य के रूप में नहीं दिखाया जाता।' },
      { en: '“Not set up yet” means the thing it counts has not been started: for example, no fee raised or no monthly budget.', hi: '“Not set up yet” का मतलब है कि जो चीज़ गिनी जाती है वह अभी शुरू नहीं हुई: जैसे कोई फ़ीस नहीं लगाई गई या मासिक बजट तय नहीं है।' },
      { en: 'The school’s numbers are for the principal and the school admin. Everyone else sees only their own day.', hi: 'स्कूल के आँकड़े प्रिंसिपल और स्कूल एडमिन के लिए हैं। बाक़ी सब को सिर्फ़ अपना दिन दिखता है।' },
    ],
    start: { href: '/app/my-day#numbers', label: { en: 'My Day', hi: 'मेरा दिन' } },
    related: ['use-my-day', 'message-states'],
    keywords: ['dashboard', 'numbers', 'tiles', 'attention', 'export', 'csv', 'spreadsheet', 'why this', 'range', 'डैशबोर्ड', 'संख्या', 'रिपोर्ट'],
  },
  // p5-8d end
  // p5-8e begin
  // p5-8e end
  // p5-8f begin
  // p5-8f end
  // p5-8g begin
  // p5-8g end
  // p5-8h begin
  {
    slug: 'run-a-report',
    category: 'daily',
    audience: 'office',
    title: { en: 'Run a report and download it as a CSV file', hi: 'रिपोर्ट निकालें और उसे CSV फ़ाइल के रूप में डाउनलोड करें' },
    summary: {
      en: 'A report is one table about your school for the days you choose, with a total row. The CSV file has exactly the rows on the screen.',
      hi: 'रिपोर्ट आपके चुने दिनों के लिए स्कूल की एक तालिका है, कुल की पंक्ति के साथ। CSV फ़ाइल में ठीक वही पंक्तियाँ होती हैं जो स्क्रीन पर हैं।',
    },
    steps: [
      { en: 'Open “Reports” from the menu. Under “Your reports” you see the reports your role may read.', hi: 'मेनू से “Reports” खोलें। “Your reports” के नीचे वे रिपोर्ट दिखती हैं जो आपकी भूमिका पढ़ सकती है।' },
      { en: 'Choose a report, for example “Daily collection” or “Attendance by class”. It opens below the list.', hi: 'कोई रिपोर्ट चुनें, जैसे “Daily collection” या “Attendance by class”। वह सूची के नीचे खुलती है।' },
      { en: 'Choose the days: “Today”, “7 days” or “30 days”. For any other days, type them under “Two dates” and press “Show these days”.', hi: 'दिन चुनें: “Today”, “7 days” या “30 days”। किसी और दिनों के लिए उन्हें “Two dates” के नीचे लिखें और “Show these days” दबाएँ।' },
      { en: 'Read the table. The last row, “Total”, adds up the rows above it.', hi: 'तालिका पढ़ें। आख़िरी पंक्ति “Total” ऊपर की पंक्तियों का जोड़ है।' },
      { en: 'Open “Why this?” under the table to read what a row is and how it is counted.', hi: 'तालिका के नीचे “Why this?” खोलें और पढ़ें कि एक पंक्ति क्या है और वह कैसे गिनी जाती है।' },
      { en: 'Press “Download CSV” to save the same rows and total as a file that opens in any spreadsheet.', hi: '“Download CSV” दबाएँ और वही पंक्तियाँ और कुल एक फ़ाइल में सेव करें जो किसी भी स्प्रेडशीट में खुलती है।' },
    ],
    tips: [
      { en: 'The accountant sees the fee reports, the academic coordinator the attendance and homework reports, and the principal and school admin all of them.', hi: 'अकाउंटेंट को फ़ीस की रिपोर्ट दिखती हैं, एकेडमिक कोऑर्डिनेटर को हाज़िरी और होमवर्क की, और प्रिंसिपल व स्कूल एडमिन को सभी।' },
      { en: 'Each download is written to the audit trail: who, which report and which days. The rows themselves are not copied there.', hi: 'हर डाउनलोड ऑडिट रिकॉर्ड में लिखा जाता है: किसने, कौन-सी रिपोर्ट और कौन-से दिन। पंक्तियाँ वहाँ कॉपी नहीं होतीं।' },
      { en: 'A report covers at most 366 days at a time. Rows come in the order of a date or a name, never from most to least.', hi: 'एक रिपोर्ट एक बार में ज़्यादा से ज़्यादा 366 दिन की होती है। पंक्तियाँ तारीख़ या नाम के क्रम में आती हैं, ज़्यादा से कम के क्रम में कभी नहीं।' },
    ],
    start: { href: '/app/reports', label: { en: 'Reports', hi: 'Reports' } },
    related: ['read-the-dashboard', 'follow-up-unpaid-fees', 'mark-attendance'],
    keywords: ['report', 'reports', 'csv', 'export', 'download', 'collection', 'defaulters', 'dues', 'absentees', 'attendance report', 'total', 'रिपोर्ट', 'वसूली', 'बकाया', 'अनुपस्थित'],
  },
  // p5-8h end
  // p5-8i begin
  {
    slug: 'school-check-up',
    category: 'daily',
    audience: 'office',
    title: { en: 'Run a check-up of your school', hi: 'अपने स्कूल की जाँच चलाएँ' },
    summary: {
      en: 'The School Health Auditor looks at twelve things in your school’s own records by fixed rules, and says how many checks pass of those that apply.',
      hi: 'School Health Auditor तय नियमों से आपके स्कूल के अपने रिकॉर्ड में बारह चीज़ें देखता है, और बताता है कि लागू होने वाली जाँचों में से कितनी ठीक हैं।',
    },
    steps: [
      { en: 'Open “Setup” and press “Check the school’s records” at the end of the page. Then press “Run the first check-up”, or “Check again” if one has been run before.', hi: '“Setup” खोलें और पेज के अंत में “Check the school’s records” दबाएँ। फिर “Run the first check-up” दबाएँ, या पहले कोई जाँच हुई हो तो “Check again”।' },
      { en: 'Read the result at the top: how many checks pass, of the checks that apply. A check that is not set up yet is not counted.', hi: 'ऊपर नतीजा पढ़ें: लागू होने वाली जाँचों में से कितनी ठीक हैं। जो जाँच अभी शुरू नहीं हुई, वह गिनी नहीं जाती।' },
      { en: 'Under “Needs attention”, each check says how many it found. Press its button to open the screen that fixes it.', hi: '“Needs attention” में हर जाँच बताती है कि उसे कितने मिले। उसे ठीक करने वाली स्क्रीन खोलने के लिए उसका बटन दबाएँ।' },
      { en: 'Press “Why this?” under a check to read its rule and where it is counted.', hi: 'किसी जाँच का नियम और गिनने की जगह पढ़ने के लिए उसके नीचे “Why this?” दबाएँ।' },
      { en: 'After you fix something, come back and press “Check again”. The check passes once the records are right.', hi: 'कुछ ठीक करने के बाद लौटें और “Check again” दबाएँ। रिकॉर्ड ठीक होते ही जाँच ठीक हो जाती है।' },
      { en: '“Last check-ups” keeps one line for each day a check-up was run: that is your trend.', hi: '“Last check-ups” में हर उस दिन की एक पंक्ति रहती है जब जाँच चली: यही आपका रुझान है।' },
    ],
    tips: [
      { en: 'Rules only: no AI model is used, and there is no score, grade or percentage. Each check passes, needs attention, or is not set up yet.', hi: 'सिर्फ़ नियम: कोई AI मॉडल नहीं, और कोई अंक, ग्रेड या प्रतिशत नहीं। हर जाँच ठीक है, ध्यान चाहती है, या अभी शुरू नहीं हुई।' },
      { en: '“Not set up yet” lists what has not been started, such as a timetable, a fee structure or a message budget, and says what to set up first.', hi: '“Not set up yet” में वह है जो शुरू नहीं हुआ, जैसे समय-सारणी, फ़ीस ढाँचा या संदेशों का बजट, और यह कि पहले क्या शुरू करना है।' },
      { en: 'A check that could not be run is never shown as passing. Press “Check again”; if it keeps happening, raise a ticket.', hi: 'जो जाँच नहीं चल सकी, उसे कभी ठीक नहीं दिखाया जाता। “Check again” दबाएँ; बार-बार ऐसा हो तो टिकट बनाएँ।' },
      { en: 'Only the principal and the school admin run and read check-ups. A past day’s check-up is never changed.', hi: 'जाँच सिर्फ़ प्रिंसिपल और स्कूल एडमिन चलाते और पढ़ते हैं। बीते दिन की जाँच कभी नहीं बदलती।' },
    ],
    start: { href: '/app/school-auditor', label: { en: 'School Health Auditor', hi: 'स्कूल की सेहत (School Health Auditor)' } },
    related: ['read-the-dashboard', 'use-my-day'],
    keywords: ['auditor', 'check-up', 'checkup', 'health', 'school health', 'checks', 'audit', 'fix list', 'जाँच', 'सेहत', 'ऑडिट'],
  },
  // p5-8i end
  // c571-twin begin
  {
    slug: 'twin-what-if',
    category: 'daily',
    audience: 'office',
    title: { en: 'Ask a “what if” about your school', hi: 'अपने स्कूल के बारे में “अगर ऐसा हो तो” पूछें' },
    summary: {
      en: 'The Digital Twin answers three questions from your school’s own records: what a fee change would bring in, what hiring teachers does to each teacher’s periods, and what an attendance target needs. Each answer is a range, with every assumption written out.',
      hi: 'Digital Twin आपके स्कूल के अपने रिकॉर्ड से तीन सवालों के जवाब देता है: फ़ीस बदलने से कितनी आमदनी होगी, शिक्षक रखने से हर शिक्षक के पीरियड कैसे बदलेंगे, और हाज़िरी के लक्ष्य के लिए क्या चाहिए। हर जवाब एक दायरा है, जिसमें हर मान्यता लिखी है।',
    },
    steps: [
      { en: 'Open “Digital Twin” and pick one of the three questions.', hi: '“Digital Twin” खोलें और तीन सवालों में से एक चुनें।' },
      { en: 'Fill the small form under it: a fee change in percent, how many teachers to add, or the attendance target.', hi: 'उसके नीचे का छोटा फ़ॉर्म भरें: फ़ीस में बदलाव प्रतिशत में, कितने शिक्षक जोड़ने हैं, या हाज़िरी का लक्ष्य।' },
      { en: 'Press “Show me the range”. The answer has a low and a high figure, what it is based on, every assumption and the dates of the records used.', hi: '“Show me the range” दबाएँ। जवाब में एक कम और एक ज़्यादा आँकड़ा, उसका आधार, हर मान्यता और इस्तेमाल हुए रिकॉर्ड की तारीख़ें होती हैं।' },
      { en: 'Read “What this does not cover” before you decide anything.', hi: 'कुछ तय करने से पहले “What this does not cover” पढ़ें।' },
      { en: 'Earlier questions stay at the bottom, each with its assumptions and dates.', hi: 'पिछले सवाल नीचे रहते हैं, हर एक अपनी मान्यताओं और तारीख़ों के साथ।' },
    ],
    tips: [
      { en: 'It is a range from your own history, never a promise. If your records are too short it says so and shows no figure.', hi: 'यह आपके अपने इतिहास से बना दायरा है, कोई वादा नहीं। रिकॉर्ड बहुत छोटे हों तो यह कह देता है और कोई आँकड़ा नहीं दिखाता।' },
      { en: 'For a fee change you can type your own figure for families who leave in a year; the answer is then marked “Your assumption”.', hi: 'फ़ीस में बदलाव के लिए आप साल में जाने वाले परिवारों का अपना आँकड़ा लिख सकते हैं; तब जवाब पर “Your assumption” लिखा होता है।' },
      { en: 'Only the principal and the school admin can ask and read. No AI model is used.', hi: 'सिर्फ़ प्रिंसिपल और स्कूल एडमिन पूछ और पढ़ सकते हैं। कोई AI मॉडल इस्तेमाल नहीं होता।' },
    ],
    start: { href: '/app/twin', label: { en: 'Digital Twin', hi: 'डिजिटल ट्विन (Digital Twin)' } },
    related: ['read-the-dashboard', 'school-check-up'],
    keywords: ['twin', 'digital twin', 'what if', 'simulation', 'fee change', 'hiring', 'attendance target', 'range', 'assumption', 'अगर', 'फ़ीस', 'अनुमान'],
  },
  // c571-twin end
  // p5-8j begin
  {
    slug: 'early-warning-flags',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Look at the children Early Warning has flagged', hi: 'उन बच्चों को देखें जिनके लिए Early Warning ने संकेत दिया है' },
    summary: {
      en: 'A flag is a reason to look at a child’s attendance, homework, a needs-help follow-up or exam marks. It says why, a person writes what was done, and it closes by itself when its reasons are gone. Nothing is sent to parents.',
      hi: 'संकेत किसी बच्चे की हाज़िरी, होमवर्क, मदद के फ़ॉलो-अप या परीक्षा के अंकों को देखने का एक कारण है। वह अपना कारण बताता है, कोई व्यक्ति लिखता है कि क्या किया गया, और कारण न रहने पर वह अपने आप बंद हो जाता है। अभिभावकों को कुछ नहीं भेजा जाता।',
    },
    steps: [
      { en: 'Open “Children who need help” from the menu. It opens on “Who needs help”. A teacher sees the children of their own classes; the principal, the school admin and the academic coordinator see the whole school.', hi: 'मेनू से “Children who need help” खोलें। वह “Who needs help” पर खुलता है। शिक्षक को अपनी कक्षाओं के बच्चे दिखते हैं; प्रिंसिपल, स्कूल एडमिन और एकेडमिक कोऑर्डिनेटर को पूरा स्कूल।' },
      { en: 'The principal, the school admin or the academic coordinator presses “Check now”. The check reads the attendance, homework, needs-help follow-ups and exam marks already on record.', hi: 'प्रिंसिपल, स्कूल एडमिन या एकेडमिक कोऑर्डिनेटर “Check now” दबाते हैं। जाँच पहले से दर्ज हाज़िरी, होमवर्क, मदद के फ़ॉलो-अप और परीक्षा के अंक पढ़ती है।' },
      { en: 'Under “Open flags”, each child has one flag with its reasons. Open “Why this?” to read the days and homeworks it rests on, the rule and its version, and when it was last checked.', hi: '“Open flags” में हर बच्चे का एक संकेत उसके कारणों के साथ होता है। “Why this?” खोलकर पढ़ें कि वह किन दिनों और होमवर्क पर टिका है, नियम और उसका संस्करण क्या है, और पिछली जाँच कब हुई।' },
      { en: 'Talk to the child or the family, or give extra help. Then press “Add what was done”, choose what you did, write a note, and press “Save what was done”.', hi: 'बच्चे या परिवार से बात करें, या अलग से मदद दें। फिर “Add what was done” दबाएँ, चुनें कि आपने क्या किया, टिप्पणी लिखें, और “Save what was done” दबाएँ।' },
      { en: 'If you learn later what came of it, add it as a new entry in the same way. Nothing already written is changed.', hi: 'अगर बाद में पता चले कि इससे क्या हुआ, तो उसे उसी तरह नई प्रविष्टि के रूप में जोड़ें। पहले से लिखा कुछ नहीं बदलता।' },
      { en: 'At the next check, a flag whose reasons are gone moves to the closed list by itself. If a reason comes back, a new flag opens.', hi: 'अगली जाँच में, जिस संकेत के कारण नहीं रहे वह अपने आप बंद सूची में चला जाता है। कारण लौटे तो नया संकेत खुलता है।' },
    ],
    tips: [
      { en: 'A flag is not a verdict about a child. Children, classes and teachers are never ranked: every list is in the order of class and name.', hi: 'संकेत बच्चे के बारे में कोई फ़ैसला नहीं है। बच्चों, कक्षाओं और शिक्षकों की कभी रैंकिंग नहीं होती: हर सूची कक्षा और नाम के क्रम में है।' },
      { en: 'Attendance counts only when enough days were marked, and days on recorded leave are left out. The principal or the school admin can change the numbers in Settings.', hi: 'हाज़िरी तभी गिनी जाती है जब काफ़ी दिन हाज़िरी लगी हो, और दर्ज छुट्टी के दिन नहीं गिने जाते। प्रिंसिपल या स्कूल एडमिन सेटिंग में संख्याएँ बदल सकते हैं।' },
      { en: 'While too few days are marked, the check says nothing about a child’s attendance. It opens no flag for it, a flag already open for attendance stays open and says it could not be checked again, and the page says for how many students attendance could be used.', hi: 'जब तक काफ़ी दिन हाज़िरी नहीं लगी, जाँच बच्चे की हाज़िरी के बारे में कुछ नहीं कहती। इसके लिए नया संकेत नहीं खुलता, हाज़िरी के लिए पहले से खुला संकेत खुला रहता है और बताता है कि उसे दोबारा जाँचा नहीं जा सका, और पेज बताता है कि कितने विद्यार्थियों की हाज़िरी इस्तेमाल हो सकी।' },
      { en: 'Fees are never a reason, and a student waiting for consent is not flagged.', hi: 'फ़ीस कभी कारण नहीं होती, और सहमति का इंतज़ार कर रहे विद्यार्थी के लिए संकेत नहीं बनता।' },
      { en: 'Nothing here is sent to a parent. “Spoke to the guardian, in person or by phone” records something a person did themself.', hi: 'यहाँ से अभिभावक को कुछ नहीं भेजा जाता। “Spoke to the guardian, in person or by phone” वह दर्ज करता है जो किसी व्यक्ति ने ख़ुद किया।' },
    ],
    start: { href: '/app/early-warning', label: { en: 'Who needs help', hi: 'किसे मदद चाहिए (Who needs help)' } },
    related: ['needs-help-queue', 'homework-recovery'],
    keywords: ['early warning', 'flag', 'at risk', 'attendance', 'absent', 'homework', 'needs help', 'check now', 'chetavni', 'चेतावनी', 'संकेत', 'अनुपस्थित'],
  },
  // p5-8j end
  // c574 begin
  {
    slug: 'career-graph',
    category: 'daily',
    audience: 'office',
    title: { en: 'Career Graph: decide a career suggestion', hi: 'Career Graph: करियर सुझाव पर फ़ैसला करें' },
    summary: {
      en: 'Career Graph drafts career suggestions from a child’s own marks and interests, from class 9, using only a framework the school has adopted. A person approves or rejects each draft with a note. It is switched off until the school’s framework and the legal check are done.',
      hi: 'Career Graph कक्षा 9 से बच्चे के अपने अंकों और रुचियों से करियर सुझाव का मसौदा बनाता है, केवल स्कूल के अपनाए ढाँचे से। हर मसौदे को कोई व्यक्ति टिप्पणी के साथ मंज़ूर या अस्वीकार करता है। स्कूल का ढाँचा और क़ानूनी जाँच पूरी होने तक यह बंद रहता है।',
    },
    steps: [
      { en: 'Open “Career Graph” from the menu. While it is switched off the page says so, and shows nothing about any child.', hi: 'मेनू से “Career Graph” खोलें। बंद रहने पर पेज यही बताता है और किसी बच्चे के बारे में कुछ नहीं दिखाता।' },
      { en: 'When it is on, read each draft under “Drafts to decide”: the cluster, and “What it rests on”, the child’s own marks and interests.', hi: 'चालू होने पर “Drafts to decide” में हर मसौदा पढ़ें: करियर समूह, और “What it rests on”, यानी बच्चे के अपने अंक और रुचियाँ।' },
      { en: 'Write a note saying why, then press “Approve” or “Reject”. A note is required.', hi: 'वजह बताती टिप्पणी लिखें, फिर “Approve” या “Reject” दबाएँ। टिप्पणी ज़रूरी है।' },
    ],
    tips: [
      { en: 'A child’s marks are read only against that child’s own earlier marks, never against classmates.', hi: 'बच्चे के अंक केवल उसी के पहले के अंकों से देखे जाते हैं, कभी सहपाठियों से नहीं।' },
      { en: 'A teacher or a parent sees a suggestion only after it is approved.', hi: 'कोई शिक्षक या अभिभावक सुझाव को मंज़ूर होने के बाद ही देखता है।' },
    ],
    start: { href: '/app/career', label: { en: 'Career Graph', hi: 'Career Graph' } },
    related: ['early-warning-flags', 'needs-help-queue'],
    keywords: ['career', 'stream', 'counsellor', 'class 9', 'suggestion', 'करियर'],
  },
  // c574 end
  // c210-rls begin
  // c210-rls end
  // c210-leave begin
  // c210-leave end
  // c210-jobs begin
  // c210-jobs end
  // c210-ui begin
  // c210-ui end
  // p6-9a begin
  {
    slug: 'set-up-grading-scheme',
    category: 'support',
    audience: 'office',
    title: { en: 'Set up your school’s grading scheme', hi: 'अपने स्कूल की ग्रेडिंग योजना बनाएँ' },
    summary: {
      en: 'Check your board, start from its preset or from nothing, and set the bands, pass marks, components, terms and what the report card shows. Saving makes a new version; the latest is in force.',
      hi: 'अपना बोर्ड जाँचें, उसके प्रीसेट से या ख़ाली से शुरू करें, और बैंड, पास अंक, भाग, सत्र और रिपोर्ट कार्ड में क्या दिखे, यह तय करें। सहेजने से नया संस्करण बनता है; सबसे नया लागू होता है।',
    },
    steps: [
      { en: 'Open “Grading scheme” from Exams. “Your school’s board” shows the board SchoolingRoot recorded for your school. If it is wrong, raise a ticket: SchoolingRoot changes it in Control.', hi: 'Exams से “Grading scheme” खोलें। “Your school’s board” में वह बोर्ड दिखता है जो SchoolingRoot ने आपके स्कूल के लिए दर्ज किया है। अगर यह ग़लत है, तो टिकट बनाएँ: SchoolingRoot इसे Control में बदलता है।' },
      { en: 'Press the button that starts from your board’s preset, or “Start empty”. A preset says which official document it was copied from, with a link to open it.', hi: 'अपने बोर्ड के प्रीसेट से शुरू करने वाला बटन दबाएँ, या “Start empty”। प्रीसेट बताता है कि वह किस आधिकारिक दस्तावेज़ से लिया गया है, और उसे खोलने का लिंक देता है।' },
      { en: 'Change the bands: from, to, grade and meaning. Press “Add a band” for one more. “Gaps and overlaps” lists any percent in no band, or in two; a gap copied from the board’s document says so.', hi: 'बैंड बदलें: से, तक, ग्रेड और अर्थ। एक और जोड़ने के लिए “Add a band” दबाएँ। “Gaps and overlaps” में वह हर प्रतिशत दिखता है जो किसी बैंड में नहीं, या दो में है; जो कमी बोर्ड के दस्तावेज़ से आई है, वह यह बताती है।' },
      { en: 'If the board’s document gives no mark ranges, enter the range your school uses for each grade, or leave them all empty: report cards then show marks only.', hi: 'अगर बोर्ड का दस्तावेज़ अंक-सीमा नहीं देता, तो हर ग्रेड के लिए अपने स्कूल की सीमा भरें, या सब ख़ाली छोड़ें: तब रिपोर्ट कार्ड में सिर्फ़ अंक दिखते हैं।' },
      { en: 'Set the pass mark, the components and their shares, the terms, and what the report card shows.', hi: 'पास अंक, भाग और उनके हिस्से, सत्र, और रिपोर्ट कार्ड में क्या दिखे, यह तय करें।' },
      { en: 'Type a percent under “Try it” to see the grade and the pass it gets. Then press “Save as version” and the new version is in force.', hi: '“Try it” में कोई प्रतिशत लिखकर देखें कि उसे कौन-सा ग्रेड और पास मिलता है। फिर “Save as version” दबाएँ और नया संस्करण लागू हो जाता है।' },
    ],
    tips: [
      { en: 'Nothing saved is ever changed. To change the scheme, press “Change the scheme” and save again: earlier versions stay on record.', hi: 'सहेजा गया कुछ भी कभी नहीं बदलता। योजना बदलनी हो तो “Change the scheme” दबाएँ और फिर से सहेजें: पुराने संस्करण रिकॉर्ड में रहते हैं।' },
      { en: 'Presets exist for CBSE, CISCE, Gujarat and Tripura, each copied from the board’s official document. On another board, press “Start empty” and enter your board’s table, or raise a ticket with the board’s circular and SchoolingRoot adds the preset.', hi: 'CBSE, CISCE, गुजरात और त्रिपुरा के प्रीसेट हैं, हर एक बोर्ड के आधिकारिक दस्तावेज़ से लिया गया। किसी और बोर्ड के लिए “Start empty” दबाकर अपने बोर्ड की तालिका भरें, या बोर्ड के परिपत्र के साथ टिकट बनाएँ और SchoolingRoot प्रीसेट जोड़ देता है।' },
      { en: 'A percent in no band gets no grade, never the nearest one. The academic coordinator can read the scheme; only the principal and the school admin change it.', hi: 'जो प्रतिशत किसी बैंड में नहीं, उसे कोई ग्रेड नहीं मिलता, सबसे पास वाला भी नहीं। एकेडमिक कोऑर्डिनेटर योजना पढ़ सकते हैं; बदलते सिर्फ़ प्रिंसिपल और स्कूल एडमिन हैं।' },
    ],
    start: { href: '/app/exams/scheme', label: { en: 'Grading scheme', hi: 'ग्रेडिंग योजना (Grading scheme)' } },
    related: ['use-my-day', 'school-check-up'],
    keywords: ['grading', 'grade', 'grades', 'scheme', 'board', 'cbse', 'icse', 'isc', 'cisce', 'state board', 'pass mark', 'bands', 'report card', 'marks', 'ग्रेड', 'ग्रेडिंग', 'बोर्ड', 'पास अंक', 'रिपोर्ट कार्ड'],
  },
  // p6-9a end
  // p6-9b begin
  {
    slug: 'enter-exam-marks',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Make an exam and enter its marks', hi: 'परीक्षा बनाएँ और उसके अंक भरें' },
    summary: {
      en: 'The office makes an exam with a paper for each class and subject. Teachers enter each child’s marks on a phone, in roll order. The class result shows each child’s percent and grade by the grading scheme.',
      hi: 'ऑफ़िस हर कक्षा और विषय के पेपर के साथ परीक्षा बनाता है। शिक्षक हर बच्चे के अंक फ़ोन पर, रोल क्रम में भरते हैं। कक्षा का परिणाम हर बच्चे का प्रतिशत और ग्रेड ग्रेडिंग योजना से दिखाता है।',
    },
    steps: [
      { en: 'Office: open Exams and press “Make an exam”. Choose “Which exam”, the “First day” and the “Marks of a paper”. Every class gets its teachers’ subjects, one paper a day, with no Sunday or holiday. Tap a subject to take it out, then press the button that starts “Make the exam”. For one paper at a time, press “Choose each paper myself”.', hi: 'ऑफ़िस: Exams खोलें और “Make an exam” दबाएँ। “Which exam”, “First day” और “Marks of a paper” चुनें। हर कक्षा के पढ़ाए जाने वाले विषय अपने-आप आ जाते हैं, दिन में एक पेपर, रविवार या छुट्टी को कोई नहीं। कोई विषय हटाने के लिए उसे दबाएँ, फिर “Make the exam” से शुरू होने वाला बटन दबाएँ। एक-एक पेपर ख़ुद चुनने के लिए “Choose each paper myself” दबाएँ।' },
      { en: 'Office: open a paper, then “Date and chapters”. Tick the chapters it assesses from the class’s syllabus map and press “Save the paper”.', hi: 'ऑफ़िस: कोई पेपर खोलें, फिर “Date and chapters”। कक्षा के सिलेबस मैप से वे अध्याय चुनें जिन्हें यह जाँचता है और “Save the paper” दबाएँ।' },
      { en: 'Teachers: on My Day or under “Papers waiting for your marks”, press “Enter marks”. The children of the class are listed in roll order.', hi: 'शिक्षक: “मेरा दिन” में या “Papers waiting for your marks” में “Enter marks” दबाएँ। कक्षा के बच्चे रोल क्रम में दिखते हैं।' },
      { en: 'Type each child’s mark for each part, out of its maximum. For a child who missed it, press “Absent”; for one who does not take it, press “Exempt”. Neither is a zero.', hi: 'हर बच्चे का हर भाग का अंक, उसके अधिकतम में से, लिखें। जो बच्चा नहीं आया उसके लिए “Absent” दबाएँ; जो यह पेपर नहीं देता उसके लिए “Exempt”। दोनों में से कोई शून्य नहीं है।' },
      { en: 'Press “Save marks” as you go. When every child has a mark, absent or exempt for every part, the paper says “Entered”.', hi: 'साथ-साथ “Save marks” दबाते रहें। जब हर बच्चे का हर भाग का अंक, अनुपस्थित या छूट दर्ज हो जाए, पेपर पर “Entered” दिखता है।' },
      { en: 'Press “Class result” for a class to see each child’s marks, percent and grade, in roll order, by the grading scheme in force.', hi: 'किसी कक्षा के लिए “Class result” दबाएँ और हर बच्चे के अंक, प्रतिशत और ग्रेड देखें, रोल क्रम में, लागू ग्रेडिंग योजना से।' },
    ],
    tips: [
      { en: 'A teacher enters marks only for their own subject in a class, or for their class as class teacher. The office and the academic coordinator enter any. The accountant sees no marks.', hi: 'शिक्षक सिर्फ़ किसी कक्षा में अपने विषय के, या कक्षा अध्यापक के रूप में अपनी कक्षा के अंक भरते हैं। ऑफ़िस और एकेडमिक कोऑर्डिनेटर कोई भी भर सकते हैं। अकाउंटेंट को कोई अंक नहीं दिखता।' },
      { en: 'A mark above the part’s maximum, below zero, or with more than one decimal place is not saved. Absent and exempt are left out of the percent.', hi: 'भाग के अधिकतम से ज़्यादा, शून्य से कम, या एक से ज़्यादा दशमलव वाला अंक सहेजा नहीं जाता। अनुपस्थित और छूट प्रतिशत से बाहर रहते हैं।' },
      { en: 'Children are never ranked: the class result is in roll order, and no one is compared with another child.', hi: 'बच्चों की कभी रैंक नहीं बनती: कक्षा का परिणाम रोल क्रम में है, और किसी की तुलना दूसरे बच्चे से नहीं होती।' },
    ],
    start: { href: '/app/exams', label: { en: 'Exams', hi: 'परीक्षाएँ (Exams)' } },
    related: ['check-copies', 'set-up-grading-scheme', 'use-my-day'],
    keywords: ['exam', 'exams', 'marks', 'marks entry', 'enter marks', 'paper', 'absent', 'exempt', 'result', 'class result', 'grade', 'percent', 'pariksha', 'ank', 'परीक्षा', 'अंक', 'पेपर', 'परिणाम', 'अनुपस्थित'],
  },
  // p6-9b end
  // c684 begin
  {
    slug: 'check-copies',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Check a class’s copies with the AI', hi: 'AI की मदद से क्लास की कॉपियाँ जाँचें' },
    summary: {
      en: 'Photograph the question paper, then each child’s copy. The AI suggests the marks. You look at the few it was not sure of and approve the rest in one tap.',
      hi: 'पहले प्रश्नपत्र की फ़ोटो लें, फिर हर बच्चे की कॉपी की। AI अंक सुझाता है। जिन कॉपियों में वह पक्का नहीं था उन्हें आप देखें, बाक़ी एक टैप में मंज़ूर करें।',
    },
    steps: [
      { en: 'On My Day press “Check copies”, then tap the class and subject. If the office has already made this exam, tap its name; otherwise press “A new class test”.', hi: '“मेरा दिन” में “Check copies” दबाएँ, फिर क्लास और विषय पर टैप करें। अगर ऑफ़िस ने यह परीक्षा पहले से बनाई है तो उसके नाम पर टैप करें; नहीं तो “A new class test” दबाएँ।' },
      { en: 'Press “Photograph the question paper” and take one photo a page. On a computer, press “Choose photos or a PDF”. If you have the answers on paper, photograph them last. Then press “That is every page”.', hi: '“Photograph the question paper” दबाएँ और हर पन्ने की एक फ़ोटो लें। कंप्यूटर पर “Choose photos or a PDF” दबाएँ। उत्तर काग़ज़ पर हों तो उनकी फ़ोटो आख़िर में लें। फिर “That is every page” दबाएँ।' },
      { en: 'Look through the questions and marks the AI filled in, and correct anything wrong. Press “Save and go to the copies”.', hi: 'AI के भरे प्रश्न और अंक देखें और जो ग़लत हो उसे ठीक करें। “Save and go to the copies” दबाएँ।' },
      { en: 'Photograph the copies, one child after another. The app finds each child by the name or roll number on the copy.', hi: 'एक-एक करके हर बच्चे की कॉपी की फ़ोटो लें। ऐप कॉपी पर लिखे नाम या रोल नंबर से बच्चे को पहचानता है।' },
      { en: 'When the marks are in, the page says how many are ready and how many need a look. Open those that need a look and decide the marks.', hi: 'अंक आ जाने पर पेज बताता है कि कितनी तैयार हैं और कितनी देखनी हैं। जो देखनी हैं उन्हें खोलें और अंक तय करें।' },
      { en: 'Press “Approve all” for the ready ones. You can still change a mark afterwards, until the result is published.', hi: 'तैयार कॉपियों के लिए “Approve all” दबाएँ। परिणाम प्रकाशित होने तक आप बाद में भी अंक बदल सकते हैं।' },
    ],
    tips: [
      { en: 'No mark counts until a teacher approves it.', hi: 'जब तक शिक्षक मंज़ूर न करे, कोई अंक नहीं गिना जाता।' },
      { en: 'When every child of the class has a mark, the principal sees “Result ready” on My Day, with the button to publish.', hi: 'जब क्लास के हर बच्चे का अंक आ जाता है, प्रिंसिपल को “मेरा दिन” में “Result ready” और प्रकाशित करने का बटन दिखता है।' },
      { en: 'Making a question paper, bubble sheets and online tests are on the same page, under “Other tools”.', hi: 'प्रश्नपत्र बनाना, बबल शीट और ऑनलाइन टेस्ट उसी पेज पर “Other tools” में हैं।' },
    ],
    start: { href: '/app/exams/check', label: { en: 'Check copies', hi: 'कॉपियाँ जाँचें (Check copies)' } },
    related: ['enter-exam-marks', 'publish-report-cards'],
    keywords: ['check copies', 'copies', 'answer sheets', 'copy checking', 'mark with ai', 'ai marking', 'question paper', 'class test', 'photo', 'scan', 'approve', 'copy jaanch', 'copy check', 'कॉपी', 'कॉपियाँ', 'जाँच', 'उत्तर पुस्तिका', 'प्रश्नपत्र', 'टेस्ट'],
  },
  // c684 end
  // c686 begin
  {
    slug: 'todays-class',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Write today’s class in one place', hi: 'आज की कक्षा एक ही जगह लिखें' },
    summary: {
      en: 'After a class, one page takes what you taught, the homework and the message to parents.',
      hi: 'कक्षा के बाद एक ही पेज पर लिखें कि क्या पढ़ाया, होमवर्क क्या है और अभिभावकों को क्या संदेश जाएगा।',
    },
    steps: [
      { en: 'On My Day, tap the card “Today’s class”. It opens your first class that is not written yet.', hi: 'मेरा दिन पर “Today’s class” कार्ड पर टैप करें। आपकी पहली कक्षा खुलेगी जो अभी लिखी नहीं गई।' },
      { en: 'Tap the next topic of the syllabus, or write what you taught. If it is not finished, tick “Not finished”.', hi: 'सिलेबस के अगले विषय पर टैप करें, या लिखें कि क्या पढ़ाया। पूरा न हुआ हो तो “Not finished” पर निशान लगाएँ।' },
      { en: 'Write the homework, or leave it empty. The due date is filled in with the next school day, and you can change it.', hi: 'होमवर्क लिखें, या खाली छोड़ दें। तारीख़ में स्कूल का अगला दिन पहले से भरा है, आप उसे बदल सकते हैं।' },
      { en: 'Press “Save”. The message to parents appears below, written from what you saved.', hi: '“Save” दबाएँ। आपने जो लिखा उसी से बना अभिभावकों का संदेश नीचे दिखेगा।' },
      { en: 'Read the message and press “Send to parents”. Then go on with “Next class”.', hi: 'संदेश पढ़ें और “Send to parents” दबाएँ। फिर “Next class” पर जाएँ।' },
    ],
    tips: [
      { en: 'Nothing goes to parents until you press “Send to parents”. To change the words first, tap “Change the words”.', hi: 'जब तक आप “Send to parents” न दबाएँ, कुछ नहीं जाता। पहले शब्द बदलने हों तो “Change the words” पर टैप करें।' },
      { en: 'With no internet, what you taught is kept on the phone and sent later. Homework and the message need the internet.', hi: 'इंटरनेट न हो तो आपने जो पढ़ाया वह फ़ोन पर रहता है और बाद में भेजा जाता है। होमवर्क और संदेश के लिए इंटरनेट चाहिए।' },
      { en: 'If the class did not happen, tap the last link on the page and choose “Not taught” or “Delayed”.', hi: 'कक्षा न हुई हो तो पेज के आख़िरी लिंक पर टैप करें और “Not taught” या “Delayed” चुनें।' },
    ],
    start: { href: '/app/today-class', label: { en: 'Today’s class', hi: 'आज की कक्षा' } },
    related: ['taught-today', 'set-homework', 'use-my-day'],
    keywords: ['today’s class', 'taught', 'homework', 'message', 'parents', 'lesson', 'after class', 'aaj ki class', 'आज की कक्षा', 'होमवर्क', 'संदेश'],
  },
  // c686 end
  // c687 begin
  {
    slug: 'class-consent',
    category: 'students',
    audience: 'office',
    title: { en: 'Record consent for a whole class', hi: 'पूरी कक्षा की सहमति दर्ज करें' },
    summary: {
      en: 'Print a form for each child, send it home, and when the signed forms come back tick those children and save once.',
      hi: 'हर बच्चे का फ़ॉर्म छापें, घर भेजें, और हस्ताक्षर वाले फ़ॉर्म लौटने पर उन बच्चों पर निशान लगाकर एक बार सेव करें।',
    },
    steps: [
      { en: 'Open Students and press “Consent for a class”, or tap the consent card on My Day.', hi: 'विद्यार्थी खोलें और “Consent for a class” दबाएँ, या मेरा दिन पर सहमति वाले कार्ड पर टैप करें।' },
      { en: 'Choose the class and press “Print the forms”. Each form has the child’s, the class’s and the parent’s names, in English and Hindi.', hi: 'कक्षा चुनें और “Print the forms” दबाएँ। हर फ़ॉर्म पर बच्चे, कक्षा और अभिभावक का नाम अंग्रेज़ी और हिन्दी के साथ छपता है।' },
      { en: 'When a signed form comes back, tick “Form signed” for that child. Tick “Daily update too” only if the parent ticked it on the form.', hi: 'हस्ताक्षर वाला फ़ॉर्म लौटे तो उस बच्चे के लिए “Form signed” पर निशान लगाएँ। “Daily update too” पर तभी, जब अभिभावक ने फ़ॉर्म पर उसे चुना हो।' },
      { en: 'Press “Save”. Those children become active, and school messages can reach their families.', hi: '“Save” दबाएँ। वे बच्चे सक्रिय हो जाते हैं, और स्कूल के संदेश उनके परिवार तक पहुँच सकते हैं।' },
    ],
    tips: [
      { en: 'Tick only a child whose signed form you have. Each one is recorded under your name, and nothing is ticked for you.', hi: 'निशान उसी बच्चे पर लगाएँ जिसका हस्ताक्षर वाला फ़ॉर्म आपके पास है। हर एक आपके नाम से दर्ज होता है, और अपने आप कोई निशान नहीं लगता।' },
      { en: 'If a child has no parent yet, tap “Add a parent” first.', hi: 'बच्चे का कोई अभिभावक न जुड़ा हो तो पहले “Add a parent” पर टैप करें।' },
      { en: 'If a parent changes their mind, open the child’s page and switch that consent off there. A family that said no is marked here, and no new form is printed for it.', hi: 'अभिभावक का मन बदले तो बच्चे का पेज खोलें और वहीं वह सहमति बंद करें। जिस परिवार ने मना किया हो उस पर यहाँ निशान दिखता है, और उसका नया फ़ॉर्म नहीं छपता।' },
    ],
    start: { href: '/app/students/consent', label: { en: 'Consent for a class', hi: 'पूरी कक्षा की सहमति' } },
    related: ['student-page', 'add-a-student', 'use-my-day'],
    keywords: ['consent', 'permission', 'form', 'signed', 'whole class', 'pending consent', 'सहमति', 'फ़ॉर्म', 'अनुमति', 'sahmati', 'consent form'],
  },
  // c687 end
  // c668 begin
  {
    slug: 'run-an-improvement-group',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Run an improvement group for a month', hi: 'एक महीने का सुधार समूह चलाएँ' },
    summary: {
      en: 'Choose children who need help, give them a first test on this month’s chapters, and a second one after a month. The page shows how far each child has come from their own first test.',
      hi: 'जिन बच्चों को मदद चाहिए उन्हें चुनें, इस महीने के चैप्टर का पहला टेस्ट दें और एक महीने बाद दूसरा। पेज दिखाता है कि हर बच्चा अपने पहले टेस्ट से कितना आगे बढ़ा।',
    },
    steps: [
      { en: 'Office: open Exams, press “Improvement groups”, then “Start a group”.', hi: 'ऑफ़िस: परीक्षाएँ खोलें, “Improvement groups” दबाएँ, फिर “Start a group”।' },
      { en: 'Choose the class, the subject, this month’s chapters and the children. Write the improvement you agreed, in points, and press “Start the group”.', hi: 'क्लास, विषय, इस महीने के चैप्टर और बच्चे चुनें। तय सुधार अंकों में लिखें और “Start the group” दबाएँ।' },
      { en: 'Press “Print in English” or “Print in Hindi”. Print one paper for each child and give the test in class.', hi: '“Print in English” या “Print in Hindi” दबाएँ। हर बच्चे के लिए एक पेपर प्रिंट करें और क्लास में टेस्ट दें।' },
      { en: 'Press “Enter answers” beside a child. Tap the letter the child marked for each question, then “Save answers”. The marks are counted for you.', hi: 'बच्चे के पास “Enter answers” दबाएँ। हर सवाल में बच्चे का चुना अक्षर टैप करें, फिर “Save answers”। अंक अपने आप गिने जाते हैं।' },
      { en: 'After a month, open the group again. The second test is ready to print two days before the last day. Give it and enter the answers the same way.', hi: 'एक महीने बाद समूह फिर खोलें। दूसरा टेस्ट आख़िरी दिन से दो दिन पहले प्रिंट के लिए तैयार होता है। उसे दें और जवाब उसी तरह भरें।' },
      { en: 'Read the result: the average before and after, how many children went up, and whether the agreed points are reached.', hi: 'नतीजा पढ़ें: पहले और बाद का औसत, कितने बच्चे आगे बढ़े, और तय अंक पूरे हुए या नहीं।' },
    ],
    tips: [
      { en: 'Each week, “Who did their part” shows the days a lesson was recorded, the days each child practised at home, and whether the parent checked. Home practice shows only after the parent connects TopperRoot to the school and says yes.', hi: 'हर हफ़्ते “Who did their part” दिखाता है कि कितने दिन पाठ दर्ज हुआ, हर बच्चे ने घर पर कितने दिन अभ्यास किया, और माता-पिता ने देखा या नहीं। घर का अभ्यास तभी दिखता है जब माता-पिता TopperRoot को स्कूल से जोड़ें और हाँ कहें।' },
      { en: 'Under “Written practice”, choose a chapter and print its short and long questions for each child. “Print the answers” gives the teacher a model answer and one point for each mark. These questions are not in either test.', hi: '“Written practice” में चैप्टर चुनें और हर बच्चे के लिए छोटे और लंबे सवाल प्रिंट करें। “Print the answers” से टीचर को मॉडल जवाब और हर अंक की एक बात मिलती है। ये सवाल किसी टेस्ट में नहीं हैं।' },
      { en: 'The questions and the children cannot be changed after the group starts, so the result stays fair.', hi: 'समूह शुरू होने के बाद सवाल और बच्चे बदले नहीं जा सकते, ताकि नतीजा सही रहे।' },
      { en: 'The agreed points are judged only when every child still in the class has sat both tests.', hi: 'तय अंकों का फ़ैसला तभी होता है जब क्लास का हर चुना हुआ बच्चा दोनों टेस्ट दे दे।' },
      { en: 'A teacher sees only the groups of their own classes. Children are never ranked, and families do not see this page.', hi: 'शिक्षक सिर्फ़ अपनी क्लास के समूह देखते हैं। बच्चों की रैंक नहीं बनती, और परिवार यह पेज नहीं देखते।' },
    ],
    start: { href: '/app/exams/improvement', label: { en: 'Improvement groups', hi: 'सुधार समूह' } },
    related: ['enter-exam-marks', 'find-curriculum-gaps'],
    keywords: ['improvement', 'improvement group', 'weak students', 'first test', 'second test', 'pilot', 'progress', 'remedial', 'सुधार', 'कमज़ोर बच्चे', 'टेस्ट', 'समूह'],
  },
  // c668 end
  // p6-9c begin
  {
    slug: 'publish-report-cards',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Publish a result and download report cards', hi: 'परिणाम प्रकाशित करें और रिपोर्ट कार्ड डाउनलोड करें' },
    summary: {
      en: 'When every paper of a class is entered, the office publishes the class’s result: its marks are frozen and the grading scheme is kept with it. The office and the class teacher then download each child’s report card as a PDF.',
      hi: 'जब किसी कक्षा का हर पेपर भर जाए, ऑफ़िस उस कक्षा का परिणाम प्रकाशित करता है: उसके अंक जम जाते हैं और ग्रेडिंग योजना उसके साथ रखी जाती है। फिर ऑफ़िस और कक्षा अध्यापक हर बच्चे का रिपोर्ट कार्ड PDF में डाउनलोड करते हैं।',
    },
    steps: [
      { en: 'Open Exams. Under an exam, press “Publish and report cards” for a class.', hi: 'Exams खोलें। किसी परीक्षा में किसी कक्षा के लिए “Publish and report cards” दबाएँ।' },
      { en: 'Class teacher: write a remark for each child, then press “Save remarks”. Remarks are frozen with the marks once the result is published.', hi: 'कक्षा अध्यापक: हर बच्चे के लिए टिप्पणी लिखें, फिर “Save remarks” दबाएँ। परिणाम प्रकाशित होते ही टिप्पणियाँ अंकों के साथ जम जाती हैं।' },
      { en: 'Office: when every paper says “Entered”, press “Publish the result”. The marks of the class are frozen, and the grading scheme in force is kept with them.', hi: 'ऑफ़िस: जब हर पेपर पर “Entered” दिखे, “Publish the result” दबाएँ। कक्षा के अंक जम जाते हैं, और लागू ग्रेडिंग योजना उनके साथ रखी जाती है।' },
      { en: 'The box shows how many guardians will get a WhatsApp message and why the others will not. Principal or school admin: press “Publish and tell” to do both at once, or “Publish only”. Keep the page open until it says the messages are queued.', hi: 'डिब्बा दिखाता है कि कितने अभिभावकों को WhatsApp संदेश मिलेगा और बाक़ी को क्यों नहीं। प्रिंसिपल या स्कूल एडमिन: दोनों काम एक साथ करने के लिए “Publish and tell” दबाएँ, या “Publish only”। जब तक पेज यह न बताए कि संदेश कतार में हैं, उसे खुला रखें।' },
      { en: 'Press “Show card” to see a child’s report card, “Download PDF” for that child, or “Download every report card” for the whole class in one PDF.', hi: 'किसी बच्चे का रिपोर्ट कार्ड देखने के लिए “Show card”, उसी बच्चे के लिए “Download PDF”, या पूरी कक्षा की एक PDF के लिए “Download every report card” दबाएँ।' },
      { en: 'Principal: to correct a mark after publishing, write why under “Reopen for corrections” and press “Reopen with this reason”. Correct the marks, then publish again: the card says which publication it is.', hi: 'प्रिंसिपल: प्रकाशन के बाद कोई अंक सुधारना हो तो “Reopen for corrections” में कारण लिखें और “Reopen with this reason” दबाएँ। अंक सुधारें, फिर दोबारा प्रकाशित करें: कार्ड बताता है कि यह कौन सा प्रकाशन है।' },
    ],
    tips: [
      { en: 'Personal Best and Most Improved are on the card only where the school’s plan includes them. Each child is compared only with their own earlier published exams; a first exam has neither, and the card says so.', hi: 'पर्सनल बेस्ट और मोस्ट इम्प्रूव्ड कार्ड पर तभी आते हैं जब स्कूल के प्लान में शामिल हों। हर बच्चे की तुलना सिर्फ़ उसकी अपनी पिछली प्रकाशित परीक्षाओं से होती है; पहली परीक्षा में दोनों नहीं होते, और कार्ड यह बताता है।' },
      { en: 'A report card shows one child’s own marks, percent and grade. Children are listed in roll order and never compared with each other.', hi: 'रिपोर्ट कार्ड एक बच्चे के अपने अंक, प्रतिशत और ग्रेड दिखाता है। बच्चे रोल क्रम में हैं और कभी एक-दूसरे से तुलना नहीं होती।' },
      { en: 'The WhatsApp message holds a private link to the child’s own result. No marks are written in the message, and the report card itself is printed or handed over.', hi: 'WhatsApp संदेश में बच्चे के अपने परिणाम का निजी लिंक होता है। संदेश में अंक नहीं लिखे होते, और रिपोर्ट कार्ड छापकर या हाथ में दिया जाता है।' },
    ],
    start: { href: '/app/exams', label: { en: 'Exams', hi: 'परीक्षाएँ (Exams)' } },
    related: ['enter-exam-marks', 'set-up-grading-scheme'],
    keywords: ['report card', 'report cards', 'publish', 'result', 'reopen', 'remark', 'remarks', 'pdf', 'personal best', 'most improved', 'marksheet', 'progress card', 'रिपोर्ट कार्ड', 'परिणाम', 'प्रकाशित', 'टिप्पणी'],
  },
  // p6-9c end
  // p6-9d begin
  {
    slug: 'find-curriculum-gaps',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'See which units were taught, assessed or skipped', hi: 'देखें कौन-सी इकाइयाँ पढ़ाई गईं, जाँची गईं या छूट गईं' },
    summary: {
      en: 'For a class and a subject, every unit of the syllabus map is shown once with its state: taught and assessed, taught but not assessed, assessed before it was taught, skipped, or not taught yet, and the days it rests on.',
      hi: 'किसी कक्षा और विषय के लिए पाठ्यक्रम के नक्शे की हर इकाई एक बार अपनी स्थिति के साथ दिखती है: पढ़ाई और जाँची गई, पढ़ाई पर जाँची नहीं गई, पढ़ाने से पहले जाँची गई, छूट गई, या अभी नहीं पढ़ाई गई, और वे दिन जिन पर यह टिकी है।',
    },
    steps: [
      { en: 'Open “Children who need help” from the menu and press “Not taught yet”. A teacher sees their own classes; the principal, the school admin and the academic coordinator can choose any class.', hi: 'मेनू से “Children who need help” खोलें और “Not taught yet” दबाएँ। शिक्षक को अपनी कक्षाएँ दिखती हैं; प्रिंसिपल, स्कूल एडमिन और एकेडमिक कोऑर्डिनेटर कोई भी कक्षा चुन सकते हैं।' },
      { en: 'Choose the class under “Class” and the subject under “Subject”. A subject marked “no syllabus map yet” has no map for that class. Under “Session”, the current session is chosen; choose another to see its lessons and its exams’ papers only.', hi: '“Class” में कक्षा और “Subject” में विषय चुनें। जिस विषय पर “no syllabus map yet” लिखा है, उसका उस कक्षा के लिए कोई नक्शा नहीं है। “Session” में चालू सत्र चुना होता है; किसी दूसरे सत्र के सिर्फ़ उसके पाठ और उसकी परीक्षाओं के पेपर देखने के लिए उसे चुनें।' },
      { en: 'The counts at the top say how many units are in each state. Below them, every unit of the syllabus map is listed once, in the map’s order, with its state.', hi: 'ऊपर की गिनती बताती है कि हर स्थिति में कितनी इकाइयाँ हैं। उसके नीचे पाठ्यक्रम के नक्शे की हर इकाई एक बार, नक्शे के क्रम में, अपनी स्थिति के साथ दिखती है।' },
      { en: 'Under each unit are the days its state rests on: when it was taught, and the exam papers that assess it with their dates. “How each state is decided” gives the rule.', hi: 'हर इकाई के नीचे वे दिन हैं जिन पर उसकी स्थिति टिकी है: वह कब पढ़ाई गई, और कौन-से परीक्षा पेपर उसे जाँचते हैं, उनकी तारीख़ों के साथ। “How each state is decided” नियम बताता है।' },
      { en: 'If the page says “Not set up”, it says why: the class has no syllabus map for that subject yet, or no lesson of it is marked in the session chosen. Press “Open Taught today” to add the chapters and topics under “Syllabus map”, or to mark lessons.', hi: 'अगर पेज पर “Not set up” लिखा है, तो वह कारण बताता है: उस कक्षा का उस विषय के लिए अभी कोई नक्शा नहीं है, या चुने गए सत्र में उसका कोई पाठ दर्ज नहीं है। “Syllabus map” के नीचे अध्याय और विषय-बिंदु जोड़ने, या पाठ दर्ज करने के लिए “Open Taught today” दबाएँ।' },
      { en: 'To close a gap, record the lesson in “Taught today”, or have the unit ticked under “Chapters this paper assesses” on the exam paper. The page shows the new state the next time it opens.', hi: 'किसी छूटे हिस्से को पूरा करने के लिए “Taught today” में पाठ दर्ज करें, या परीक्षा पेपर में “Chapters this paper assesses” के नीचे इकाई पर निशान लगवाएँ। अगली बार खुलने पर पेज नई स्थिति दिखाता है।' },
    ],
    tips: [
      { en: '“Skipped” means never taught while a unit after it in the map was taught. “Assessed before it was taught” means the unit is on a paper and was not taught before the paper’s date.', hi: '“Skipped” का मतलब है कभी नहीं पढ़ाई गई, जबकि नक्शे में उसके बाद की कोई इकाई पढ़ाई जा चुकी है। “Assessed before it was taught” का मतलब है इकाई किसी पेपर में है और पेपर की तारीख़ से पहले नहीं पढ़ाई गई।' },
      { en: 'Only lessons marked “Taught” count. A lesson marked partly taught, delayed or not taught does not.', hi: 'सिर्फ़ “Taught” दर्ज पाठ गिने जाते हैं। कुछ पढ़ाया, टल गया या नहीं पढ़ाया दर्ज पाठ नहीं गिने जाते।' },
      { en: 'Nothing here ranks a class or a teacher, and nothing is sent to parents. The states are worked out by fixed rules from what is recorded, each time the page opens.', hi: 'यहाँ किसी कक्षा या शिक्षक की रैंक नहीं बनती, और अभिभावकों को कुछ नहीं भेजा जाता। स्थितियाँ दर्ज जानकारी से तय नियमों के हिसाब से, हर बार पेज खुलने पर निकाली जाती हैं।' },
    ],
    start: { href: '/app/curriculum-gap', label: { en: 'Not taught yet', hi: 'अभी नहीं पढ़ाया (Not taught yet)' } },
    related: ['taught-today', 'enter-exam-marks'],
    keywords: ['curriculum', 'gap', 'gaps', 'syllabus', 'syllabus map', 'skipped', 'not taught', 'assessed', 'untaught', 'chapter', 'unit', 'pathyakram', 'पाठ्यक्रम', 'छूटे', 'इकाई', 'अध्याय'],
  },
  // p6-9d end
  // p6-9e begin
  {
    slug: 'read-a-learning-genome',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Read a child’s Learning Genome', hi: 'किसी बच्चे का लर्निंग जीनोम पढ़ें' },
    summary: {
      en: 'One child’s own percent in each published exam, homework done, and the parents’ Daily Pulse replies to each chapter, with strengths and gaps by the school’s lines. The child is compared only with themselves.',
      hi: 'एक बच्चे का हर प्रकाशित परीक्षा में अपना प्रतिशत, किए गए होमवर्क, और हर अध्याय पर अभिभावकों के Daily Pulse जवाब, स्कूल की रेखाओं से मज़बूतियों और कमियों के साथ। बच्चे की तुलना सिर्फ़ उसी से होती है।',
    },
    steps: [
      { en: 'Open “Children who need help” from the menu and press “One child”. Under “Choose a child”, choose the “Class”, then the “Child”. A teacher sees the classes they teach or are class teacher of.', hi: 'मेनू से “Children who need help” खोलें और “One child” दबाएँ। “Choose a child” में पहले “Class” चुनें, फिर “Child”। शिक्षक को वे कक्षाएँ दिखती हैं जिन्हें वे पढ़ाते हैं या जिनके कक्षा अध्यापक हैं।' },
      { en: 'Read “Strengths” and “Gaps” first. Each says what the school’s rule found and the line it was held against, such as the points a subject rose or fell against the child’s own previous exam.', hi: 'पहले “Strengths” और “Gaps” पढ़ें। हर एक बताता है कि स्कूल के नियम ने क्या पाया और किस रेखा से मिलाया, जैसे कोई विषय बच्चे की अपनी पिछली परीक्षा से कितने अंक बढ़ा या घटा।' },
      { en: 'Under “Subjects”, each exam published for the class shows the child’s percent and grade, and the marks it was worked out from. Absent and exempt are not marks and are left out.', hi: '“Subjects” में, कक्षा के लिए प्रकाशित हर परीक्षा बच्चे का प्रतिशत और ग्रेड दिखाती है, और वे अंक जिनसे यह निकला। अनुपस्थित और छूट अंक नहीं हैं, वे बाहर रहते हैं।' },
      { en: 'Each subject also shows its homework: how many were done of those checked, and the days they were due.', hi: 'हर विषय उसका होमवर्क भी दिखाता है: जाँचे गए में से कितने किए गए, और वे किन दिनों देय थे।' },
      { en: 'Under “Chapters”, each chapter shows how often the parents replied “needs help” or “understood” to the Daily Pulse of its taught lessons, and which lessons those were.', hi: '“Chapters” में हर अध्याय दिखाता है कि उसके पढ़ाए गए पाठों के Daily Pulse पर अभिभावकों ने कितनी बार “needs help” या “understood” कहा, और वे कौन-से पाठ थे।' },
      { en: 'Under “Topics from answer sheets”, each chapter and topic shows the marks the child got out of the marks possible, from their approved answer sheets of published exams. Open a topic to see the answers it comes from; each links to its paper.', hi: '“Topics from answer sheets” में हर अध्याय और विषय-बिंदु दिखाता है कि बच्चे को, प्रकाशित परीक्षाओं की स्वीकार की गई उत्तर पुस्तिकाओं में, कुल अंकों में से कितने मिले। किसी विषय-बिंदु को खोलें तो वे उत्तर दिखते हैं जिनसे यह बना है; हर एक अपने पेपर से जुड़ा है।' },
      { en: '“Progress by chapter” holds a chapter against the child’s own previous exam. “Mistakes that keep coming back” lists a kind of mistake seen in enough answers across enough papers, by the two lines it shows. “Practise next” is the practice list of the latest approved answer sheet that has one, in each subject.', hi: '“Progress by chapter” हर अध्याय को बच्चे की अपनी पिछली परीक्षा से मिलाता है। “Mistakes that keep coming back” वह ग़लती दिखाता है जो पर्याप्त उत्तरों में, पर्याप्त पेपरों में दिखी, उसकी दिखाई दो रेखाओं से। “Practise next” हर विषय की सबसे नई स्वीकार की गई उत्तर पुस्तिका की, जिसमें अभ्यास सूची हो, वह सूची है।' },
    ],
    tips: [
      { en: 'Nothing is stored and nothing is sent to parents: the genome is worked out each time it is opened, from the marks, homework and replies on record.', hi: 'कुछ सहेजा नहीं जाता और अभिभावकों को कुछ नहीं जाता: जीनोम हर बार खोलने पर दर्ज अंकों, होमवर्क और जवाबों से निकाला जाता है।' },
      { en: 'No child is ranked or compared with another child, and no AI model is used: only the rules and the lines shown. The principal and the school admin change the lines in Settings.', hi: 'किसी बच्चे की रैंक नहीं बनती, न किसी की तुलना दूसरे बच्चे से होती है, और कोई AI मॉडल इस्तेमाल नहीं होता: सिर्फ़ दिखाए गए नियम और रेखाएँ। प्रिंसिपल और स्कूल एडमिन Settings में रेखाएँ बदलते हैं।' },
      { en: 'An exam counts once it is published for the class, and only while it stays published: while the principal has reopened it to correct a mark, it is left out until it is published again. A teacher of the child’s class sees every chapter’s replies, as the office does.', hi: 'कोई परीक्षा तब गिनी जाती है जब वह कक्षा के लिए प्रकाशित हो, और तभी तक जब तक प्रकाशित रहे: जब प्रिंसिपल किसी अंक को सुधारने के लिए उसे फिर खोलते हैं, तो वह फिर से प्रकाशित होने तक बाहर रहती है। बच्चे की कक्षा के शिक्षक, कार्यालय की तरह, हर अध्याय के जवाब देखते हैं।' },
    ],
    start: { href: '/app/learning-genome', label: { en: 'One child', hi: 'एक बच्चा (One child)' } },
    related: ['enter-exam-marks', 'early-warning-flags'],
    keywords: ['learning genome', 'genome', 'strengths', 'gaps', 'weak', 'chapter', 'topic', 'mistakes', 'practise', 'answer sheet', 'subject', 'progress', 'child', 'pulse', 'needs help', 'understood', 'homework', 'marks', 'जीनोम', 'मज़बूती', 'कमी', 'अध्याय', 'विषय-बिंदु', 'प्रगति'],
  },
  // p6-9e end
  // p6-9f begin
  {
    slug: 'early-warning-marks',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'See why exam marks raised an early-warning flag', hi: 'देखें कि परीक्षा के अंकों से Early Warning का संकेत क्यों बना' },
    summary: {
      en: 'Early Warning also looks at exam marks: a child whose own percent fell by the school’s number of points from their own exam before, or who is below the pass mark in the school’s number of subjects. A child is compared only with themselves. Fees are never used, and nothing is sent to parents.',
      hi: 'Early Warning परीक्षा के अंक भी देखता है: वह बच्चा जिसका अपना प्रतिशत उसकी अपनी पिछली परीक्षा से स्कूल के तय अंकों जितना गिरा, या जो स्कूल की तय संख्या के विषयों में पास अंक से नीचे है। बच्चे की तुलना सिर्फ़ उसी से होती है। फ़ीस कभी इस्तेमाल नहीं होती, और अभिभावकों को कुछ नहीं भेजा जाता।',
    },
    steps: [
      { en: 'Enter every paper of the exam for the class, then publish it on the report cards screen. An exam counts for Early Warning only once it is published for that class, and while it stays published.', hi: 'कक्षा के लिए परीक्षा का हर पेपर भरें, फिर उसे रिपोर्ट कार्ड वाली स्क्रीन पर प्रकाशित करें। कोई परीक्षा Early Warning में तभी गिनी जाती है जब वह उस कक्षा के लिए प्रकाशित हो, और जब तक प्रकाशित रहे।' },
      { en: 'The check runs by itself each night. To look now, the principal, the school admin or the academic coordinator opens “Children who need help” and presses “Check now”.', hi: 'जाँच हर रात अपने आप चलती है। अभी देखने के लिए प्रिंसिपल, स्कूल एडमिन या एकेडमिक कोऑर्डिनेटर “Children who need help” खोलें और “Check now” दबाएँ।' },
      { en: 'A flag for marks shows “Marks”. Open “Why this?” to see the exam, each paper’s percent, the child’s own exam before it, and by how many points the percent fell or which subjects are below the pass mark.', hi: 'अंकों का संकेत “Marks” दिखाता है। “Why this?” खोलें: परीक्षा, हर पेपर का प्रतिशत, बच्चे की अपनी पिछली परीक्षा, और प्रतिशत कितने अंक गिरा या कौन से विषय पास अंक से नीचे हैं, यह दिखेगा।' },
      { en: 'Talk to the child or the family, or give extra help. Then press “Add what was done” and write what you did.', hi: 'बच्चे या परिवार से बात करें, या अलग से मदद दें। फिर “Add what was done” दबाएँ और जो आपने किया वह लिखें।' },
      { en: 'To change the two numbers, the principal or the school admin opens Settings, changes “A fall of at least this many points in an exam” or “Or below the pass mark in at least this many subjects”, and saves. The next check uses them.', hi: 'दोनों संख्याएँ बदलने के लिए प्रिंसिपल या स्कूल एडमिन सेटिंग खोलें, “A fall of at least this many points in an exam” या “Or below the pass mark in at least this many subjects” बदलें, और सहेजें। अगली जाँच इन्हें इस्तेमाल करती है।' },
    ],
    tips: [
      { en: 'Absent and exempt are not marks: they are left out of the percent, never counted as zero.', hi: 'अनुपस्थित और छूट अंक नहीं हैं: उन्हें प्रतिशत में नहीं गिना जाता, कभी शून्य नहीं माना जाता।' },
      { en: 'A child’s first exam has nothing before it to compare with, so only the pass mark is used. Without a grading scheme there is no pass mark, so only the fall is used.', hi: 'बच्चे की पहली परीक्षा से पहले तुलना के लिए कुछ नहीं होता, इसलिए सिर्फ़ पास अंक देखा जाता है। ग्रेडिंग योजना के बिना कोई पास अंक नहीं होता, इसलिए सिर्फ़ गिरावट देखी जाती है।' },
      { en: 'A child is never compared with another child: there is no rank, average or position anywhere in Early Warning.', hi: 'बच्चे की तुलना कभी किसी और बच्चे से नहीं होती: Early Warning में कहीं कोई रैंक, औसत या स्थान नहीं है।' },
    ],
    start: { href: '/app/early-warning', label: { en: 'Who needs help', hi: 'किसे मदद चाहिए (Who needs help)' } },
    related: ['early-warning-flags', 'enter-exam-marks'],
    keywords: ['early warning', 'marks', 'exam', 'percent', 'pass mark', 'fall', 'drop', 'flag', 'ank', 'pariksha', 'अंक', 'परीक्षा', 'चेतावनी', 'संकेत'],
  },
  // p6-9f end
  // am-6 begin
  {
    slug: 'read-a-paper-class-view',
    category: 'daily',
    audience: 'office_and_teachers',
    title: { en: 'Read how the class did on one paper', hi: 'देखें कि एक पेपर पर कक्षा कैसी रही' },
    summary: {
      en: 'From the approved answer sheets of one paper: each question’s average marks, how many attempted it and the mistake seen most often; each topic’s marks; and the children who may need support, in roll order. No child is ranked.',
      hi: 'एक पेपर की स्वीकार की गई उत्तर पुस्तिकाओं से: हर प्रश्न के औसत अंक, कितनों ने उसे हल किया और सबसे ज़्यादा दिखी ग़लती; हर विषय-बिंदु के अंक; और वे बच्चे जिन्हें मदद की ज़रूरत हो सकती है, रोल क्रम में। किसी की रैंक नहीं बनती।',
    },
    steps: [
      { en: 'Approve the marked answer sheets of the paper first. Only approved sheets are counted; a sheet that is not approved yet, or was changed after it was approved, is counted apart and left out.', hi: 'पहले पेपर की जाँची हुई उत्तर पुस्तिकाएँ स्वीकार करें। केवल स्वीकार की गई पुस्तिकाएँ गिनी जाती हैं; जो अभी स्वीकार नहीं हुई, या स्वीकार होने के बाद बदली गई, वह अलग गिनी जाती है और बाहर रहती है।' },
      { en: 'Open the class view of the paper. Under “Question by question”, each question shows the average marks out of its marks, how many sheets attempted it, and the most common kind of mistake.', hi: 'पेपर का कक्षा व्यू खोलें। “Question by question” में हर प्रश्न अपने अंकों में से औसत अंक, कितनी पुस्तिकाओं ने उसे हल किया, और सबसे आम ग़लती का प्रकार दिखाता है।' },
      { en: 'Under “Topic by topic”, each topic of the syllabus shows the marks the class got out of the marks possible, with the questions it comes from. Tap a question to jump to it.', hi: '“Topic by topic” में सिलेबस का हर विषय-बिंदु दिखाता है कि कक्षा को कुल अंकों में से कितने मिले, और वे प्रश्न जिनसे यह बना। किसी प्रश्न पर जाने के लिए उस पर दबाएँ।' },
      { en: 'Under “Children who may need support”, children whose approved total is below the school’s line are listed in roll order. The line is shown there; the principal or the school admin changes it in Settings under Exams.', hi: '“Children who may need support” में वे बच्चे रोल क्रम में दिखते हैं जिनका स्वीकार किया गया कुल स्कूल की रेखा से कम है। रेखा वहीं दिखती है; प्रिंसिपल या स्कूल एडमिन उसे Settings में Exams के अंतर्गत बदलते हैं।' },
    ],
    tips: [
      { en: 'Nothing is stored and no AI model is used: the class view is worked out each time from the approved marks. Questions are in the paper’s order, topics in the syllabus order and children in roll order, never by marks.', hi: 'कुछ सहेजा नहीं जाता और कोई AI मॉडल इस्तेमाल नहीं होता: कक्षा व्यू हर बार स्वीकार किए गए अंकों से निकाला जाता है। प्रश्न पेपर के क्रम में हैं, विषय-बिंदु सिलेबस के क्रम में और बच्चे रोल क्रम में, अंकों के क्रम में कभी नहीं।' },
      { en: 'A teacher sees the papers of their own classes; the office and the academic coordinator see every class. The accountant sees none.', hi: 'शिक्षक अपनी कक्षाओं के पेपर देखते हैं; कार्यालय और एकेडमिक कोऑर्डिनेटर हर कक्षा के। अकाउंटेंट को कोई नहीं दिखता।' },
    ],
    start: { href: '/app/exams', label: { en: 'Exams', hi: 'परीक्षाएँ (Exams)' } },
    related: ['enter-exam-marks', 'read-a-learning-genome'],
    keywords: ['class view', 'class result', 'paper', 'question', 'average', 'topic', 'mistake', 'support', 'answer sheet', 'insights', 'कक्षा व्यू', 'प्रश्न', 'औसत', 'विषय-बिंदु', 'मदद'],
  },
  // am-6 end
  // c212-pricing begin
  // c212-pricing end
  // p7-10a begin
  {
    slug: 'admissions-enquiries',
    category: 'students',
    audience: 'office',
    title: { en: 'Record admission enquiries, follow them up and admit a child', hi: 'दाख़िले की पूछताछ दर्ज करें, संपर्क रखें और बच्चे को दाख़िला दें' },
    summary: {
      en: 'Every family that asks about a place is written down with who follows it up and when. Admit makes the child’s student record in the class sought, on the class’s fee structure.',
      hi: 'दाख़िले के बारे में पूछने वाला हर परिवार इस बात के साथ लिखा जाता है कि कौन संपर्क रखेगा और कब। दाख़िला देने से चुनी कक्षा में, कक्षा के फ़ीस ढाँचे पर, बच्चे का विद्यार्थी रिकॉर्ड बनता है।',
    },
    steps: [
      { en: 'Open “Admissions” and press “+ Record an enquiry”. Write the child, the class sought, the parent or guardian, the phone and how they asked, choose who follows it up and when, then press “Record the enquiry”.', hi: '“Admissions” खोलें और “+ Record an enquiry” दबाएँ। बच्चा, कौन सी कक्षा, माता-पिता या अभिभावक, फ़ोन और उन्होंने कैसे पूछा, यह लिखें, चुनें कि कौन संपर्क रखेगा और कब, फिर “Record the enquiry” दबाएँ।' },
      { en: 'Each day, start with “Follow up today”: the enquiries whose follow-up date is today or has passed, the most overdue first. They are on My Day too.', hi: 'हर दिन “Follow up today” से शुरू करें: वे पूछताछ जिनकी संपर्क तारीख़ आज है या निकल गई है, सबसे पुरानी पहले। ये My Day पर भी दिखती हैं।' },
      { en: 'After a call or a visit, open “Record what happened” on the enquiry, write what happened, choose the stage and the next follow-up, and press “Save what happened”. Every step is kept under “Steps”.', hi: 'फ़ोन या मुलाक़ात के बाद पूछताछ पर “Record what happened” खोलें, जो हुआ वह लिखें, चरण और अगला संपर्क चुनें, और “Save what happened” दबाएँ। हर कदम “Steps” में रहता है।' },
      { en: '“Gone quiet” lists the open enquiries with no contact for the number of days your school set in Settings. Call them, or choose “Not joining” and write why.', hi: '“Gone quiet” में वे खुली पूछताछ दिखती हैं जिनसे उतने दिनों से संपर्क नहीं हुआ जितने आपके स्कूल ने सेटिंग में तय किए हैं। उन्हें फ़ोन करें, या “Not joining” चुनें और कारण लिखें।' },
      { en: 'When the family confirms, press “Admit”, add the admission number and date of birth if you have them, and confirm with the button that names the class.', hi: 'परिवार के हाँ कहने पर “Admit” दबाएँ, दाख़िला नंबर और जन्म तिथि हों तो भरें, और कक्षा के नाम वाले बटन से पक्का करें।' },
      { en: 'One student record is made in that class, waiting for a guardian’s consent like every new pupil, and the child is on the class’s fee structure. The child is listed under “Waiting for consent” until consent is recorded.', hi: 'उस कक्षा में एक विद्यार्थी रिकॉर्ड बनता है, हर नए विद्यार्थी की तरह अभिभावक की सहमति की प्रतीक्षा में, और बच्चा कक्षा के फ़ीस ढाँचे पर होता है। सहमति दर्ज होने तक बच्चा “Waiting for consent” में दिखता है।' },
    ],
    tips: [
      { en: 'To pass an enquiry to a colleague in the office, choose them under “Give it to”.', hi: 'पूछताछ दफ़्तर के किसी साथी को देने के लिए उन्हें “Give it to” में चुनें।' },
      { en: 'Never write an Aadhaar number in an enquiry: a number of twelve digits like one is refused.', hi: 'पूछताछ में कभी आधार नंबर न लिखें: उसके जैसा बारह अंकों का नंबर नहीं लिया जाता।' },
      { en: 'Only the principal and the school admin see enquiries. Teachers and the accountant do not.', hi: 'पूछताछ सिर्फ़ प्रिंसिपल और स्कूल एडमिन देखते हैं। शिक्षक और अकाउंटेंट नहीं।' },
      { en: 'Recorded by mistake, or the family asks? Press “Delete this enquiry” on it and confirm: it goes with its steps. An admitted enquiry is the child’s record and is never deleted.', hi: 'ग़लती से दर्ज हुई, या परिवार कहे? उस पर “Delete this enquiry” दबाएँ और पक्का करें: वह अपने कदमों के साथ हट जाती है। दाख़िल पूछताछ बच्चे का रिकॉर्ड है और कभी हटाई नहीं जाती।' },
      { en: 'A parent of a family that never joined asks you to delete what you hold: open “Delete a family’s enquiries”, type their phone number, press “Find their enquiries”, read the list, and confirm.', hi: 'जिस परिवार ने कभी दाख़िला नहीं लिया उसके अभिभावक कहें कि आप उनकी जानकारी हटा दें: “Delete a family’s enquiries” खोलें, उनका फ़ोन नंबर लिखें, “Find their enquiries” दबाएँ, सूची पढ़ें, और पक्का करें।' },
    ],
    start: { href: '/app/admissions', label: { en: 'Admissions', hi: 'दाख़िले (Admissions)' } },
    related: ['add-a-student', 'import-students-csv'],
    keywords: ['admission', 'admissions', 'enquiry', 'inquiry', 'follow up', 'follow-up', 'pipeline', 'new family', 'admit', 'dakhila', 'poochtaachh', 'दाख़िला', 'दाखिला', 'पूछताछ', 'संपर्क'],
  },
  // p7-10a end
  // p7-10b begin
  {
    slug: 'student-data-check',
    category: 'students',
    audience: 'office',
    title: { en: 'Check children’s details against Aadhaar for UDISE+ and APAAR', hi: 'UDISE+ और APAAR के लिए बच्चों का विवरण आधार से मिलाएँ' },
    summary: {
      en: 'Type each child’s name, date of birth and gender as printed on Aadhaar. The differences are listed, most serious first. Ask the parent on WhatsApp, then correct the record or close the request.',
      hi: 'हर बच्चे का नाम, जन्म तिथि और लिंग वैसा भरें जैसा आधार पर छपा है। अंतर सबसे गंभीर से शुरू करके दिखते हैं। अभिभावक से WhatsApp पर पूछें, फिर रिकॉर्ड ठीक करें या अनुरोध बंद करें।',
    },
    steps: [
      { en: 'Open “Student data check”. Choose a class, and under “Show” choose “Not typed yet”.', hi: '“Student data check” खोलें। कक्षा चुनें, और “Show” में “Not typed yet” चुनें।' },
      { en: 'Press “Type as printed”. Type the name, date of birth and gender exactly as printed on the child’s Aadhaar, then press “Save what Aadhaar prints”. Never type the Aadhaar number: it is refused.', hi: '“Type as printed” दबाएँ। बच्चे के आधार पर जैसा छपा है ठीक वैसा नाम, जन्म तिथि और लिंग भरें, फिर “Save what Aadhaar prints” दबाएँ। आधार नंबर कभी न भरें: उसे मना किया जाता है।' },
      { en: 'Choose “Needing a look”. A “Real difference” comes first and needs the family; spacing, order or a “Likely spelling slip” needs a careful look.', hi: '“Needing a look” चुनें। “Real difference” सबसे पहले आता है और उसके लिए परिवार चाहिए; जगह, क्रम या “Likely spelling slip” को ध्यान से देखें।' },
      { en: 'To ask the family, press “Ask the parent”, choose the guardian and the details, press “See the message” and read it, then press “Send on WhatsApp”.', hi: 'परिवार से पूछने के लिए “Ask the parent” दबाएँ, अभिभावक और बातें चुनें, “See the message” दबाकर संदेश पढ़ें, फिर “Send on WhatsApp” दबाएँ।' },
      { en: 'The parent’s reply on WhatsApp is kept with the request by itself. If they answer in person or by phone, write it and press “Attach the answer”.', hi: 'WhatsApp पर अभिभावक का जवाब अपने आप अनुरोध के साथ रखा जाता है। अगर वे सामने या फ़ोन पर बताएँ, तो लिखकर “Attach the answer” दबाएँ।' },
      { en: 'Then put the right value and press “Correct the record”, or write why and press “Close the request”.', hi: 'फिर सही विवरण भरकर “Correct the record” दबाएँ, या कारण लिखकर “Close the request” दबाएँ।' },
    ],
    tips: [
      { en: 'The message goes through the school’s send-gate: only with the parent’s consent, outside quiet hours and within the month’s budget.', hi: 'संदेश स्कूल के भेजने वाले द्वार से जाता है: सिर्फ़ अभिभावक की सहमति से, शांत घंटों के बाहर और महीने के बजट के भीतर।' },
      { en: 'Each correction is kept in the audit trail with the value before and after.', hi: 'हर सुधार पहले और बाद के विवरण के साथ ऑडिट रिकॉर्ड में रखा जाता है।' },
      { en: 'The class teacher sees their own class’s children and requests and changes nothing. The accountant does not see them.', hi: 'कक्षा शिक्षक अपनी कक्षा के बच्चे और अनुरोध देखते हैं और कुछ नहीं बदलते। अकाउंटेंट इन्हें नहीं देखते।' },
    ],
    start: { href: '/app/students/data-check', label: { en: 'Student data check', hi: 'विद्यार्थी विवरण जाँच (Student data check)' } },
    related: ['student-page', 'answer-a-parent'],
    keywords: ['aadhaar', 'apaar', 'udise', 'data check', 'mismatch', 'date of birth', 'gender', 'correction', 'aadhar', 'आधार', 'अपार', 'मिलान', 'जन्म तिथि', 'लिंग'],
  },
  // p7-10b end
  // p7-10c begin
  {
    slug: 'claim-rte-reimbursement',
    category: 'daily',
    audience: 'office',
    title: { en: 'Claim RTE reimbursement from the state', hi: 'राज्य से RTE प्रतिपूर्ति का दावा करें' },
    summary: {
      en: 'For each child admitted under RTE, the year’s claim is the lower of the state’s per-child rate and the school’s fee for the child’s class. Keep each child’s evidence, raise the claims, record what the state pays, in parts if it pays in parts, and see what is still unpaid. For the principal, the school admin and the accountant.',
      hi: 'RTE के तहत दाख़िल हर बच्चे के लिए साल का दावा राज्य की प्रति बच्चा दर और बच्चे की कक्षा की स्कूल फ़ीस में से जो कम हो, वह है। हर बच्चे के सबूत रखें, दावे बनाएँ, राज्य जो दे वह दर्ज करें, किस्तों में दे तो किस्तों में, और देखें कि क्या अभी बकाया है। प्रिंसिपल, स्कूल एडमिन और अकाउंटेंट के लिए।',
    },
    steps: [
      { en: 'First mark each child admitted under RTE: on the Fees page, under “RTE admissions”, tick the child. Then open the RTE claim desk from the Fees page.', hi: 'पहले RTE के तहत दाख़िल हर बच्चे को दर्ज करें: फ़ीस पेज पर “RTE admissions” में बच्चे पर निशान लगाएँ। फिर फ़ीस पेज से RTE दावा डेस्क खोलें।' },
      { en: 'Choose the “School year”. Type the “State rate per child (₹)” from your state’s notification and, under “Where this rate comes from”, its number, date or link. Press “Save the rate”. A new rate later replaces it; claims already raised keep theirs.', hi: '“School year” चुनें। अपने राज्य की अधिसूचना से “State rate per child (₹)” लिखें और “Where this rate comes from” में उसका नंबर, तारीख़ या लिंक। “Save the rate” दबाएँ। बाद की नई दर इसकी जगह लेती है; पहले से बने दावे अपनी दर रखते हैं।' },
      { en: 'Each child shows the school fee for the year (the heads listed under “Fee heads counted in a claim”, from the class’s fee structure), the state rate, and the claim, which is the lower of the two. Check your state’s notification for which fees count. Choose the day under “Raised on”, then press “Raise the claim” for a child, or “Raise every ready claim”.', hi: 'हर बच्चे के लिए साल की स्कूल फ़ीस (कक्षा के फ़ीस ढाँचे से, “Fee heads counted in a claim” में लिखे मद), राज्य की दर, और दावा दिखता है, जो दोनों में से कम है। कौन-सी फ़ीस गिनी जाती है, यह अपने राज्य की अधिसूचना में देखें। “Raised on” में दिन चुनें, फिर किसी बच्चे के लिए “Raise the claim” या “Raise every ready claim” दबाएँ।' },
      { en: 'For a year that is over, the claim takes the class the child was in that year, from that year’s fee dues. If there are none, the principal or the school admin chooses it under “Class in” the year, then presses “Raise with this class”.', hi: 'जो साल बीत गया, उसका दावा उस साल बच्चे की कक्षा लेता है, उस साल के फ़ीस बकाया से। अगर वे नहीं हैं, तो प्रिंसिपल या स्कूल एडमिन साल की “Class in” में कक्षा चुनें, फिर “Raise with this class” दबाएँ।' },
      { en: 'When the state pays, press “Record a payment”, type the “Amount received (₹)”, choose the day under “Received on”, type “The state’s reference” and press “Save the payment”. Once the payments cover the claim it is paid. If the rest will not come, press “Write off what is still due” and say why under “Why it is written off”; the principal or the school admin can later press “Reopen the claim”. A payment typed wrongly is undone with “Take back”.', hi: 'जब राज्य भुगतान करे, “Record a payment” दबाएँ, “Amount received (₹)” लिखें, “Received on” में दिन चुनें, “The state’s reference” लिखें और “Save the payment” दबाएँ। जब भुगतान दावे के बराबर हो जाएँ, दावे का भुगतान पूरा होता है। अगर बाक़ी नहीं आएगा, “Write off what is still due” दबाएँ और “Why it is written off” में कारण लिखें; प्रिंसिपल या स्कूल एडमिन बाद में “Reopen the claim” दबा सकते हैं। ग़लत लिखा भुगतान “Take back” से हटता है।' },
      { en: 'Open a child’s evidence and press “Add evidence”: choose “What it is”, then one of the child’s captured documents under “A captured document”, or type a note. Never type an Aadhaar number.', hi: 'बच्चे के सबूत खोलें और “Add evidence” दबाएँ: “What it is” चुनें, फिर “A captured document” में बच्चे का कोई स्कैन किया दस्तावेज़ चुनें, या नोट लिखें। कभी आधार नंबर न लिखें।' },
      { en: 'Press “Download the claim sheet (CSV)” for the year’s sheet to file with the education office. “Unpaid claims by age” shows, year by year, each claim still unpaid by how long ago it was raised.', hi: 'शिक्षा कार्यालय में जमा करने के लिए साल की शीट पाने को “Download the claim sheet (CSV)” दबाएँ। “Unpaid claims by age” साल-दर-साल हर बकाया दावा दिखाता है, इस हिसाब से कि वह कितने समय पहले बना।' },
    ],
    tips: [
      { en: 'No claim can be raised without the year’s state rate, and a child is claimed once a year. The amount is worked out by the rule; it is never typed.', hi: 'साल की राज्य की दर के बिना कोई दावा नहीं बनता, और एक बच्चे का दावा साल में एक बार बनता है। राशि नियम से निकलती है; इसे कभी लिखा नहीं जाता।' },
      { en: 'The desk prepares the claim. It does not file it: file it on your state’s RTE portal or with the education office, and check every figure against the state’s notification.', hi: 'डेस्क दावा तैयार करता है। यह उसे जमा नहीं करता: इसे अपने राज्य के RTE पोर्टल पर या शिक्षा कार्यालय में जमा करें, और हर आँकड़ा राज्य की अधिसूचना से मिलाएँ।' },
    ],
    start: { href: '/app/fees/rte', label: { en: 'RTE claim desk', hi: 'RTE दावा डेस्क' } },
    related: ['fee-structures', 'raise-fee-dues'],
    keywords: ['rte', 'right to education', 'reimbursement', 'claim', 'state rate', '12(1)(c)', 'section 12', 'evidence', 'lottery', 'admission order', 'unpaid', 'ageing', 'pratipurti', 'प्रतिपूर्ति', 'दावा', 'आरटीई', 'सबूत'],
  },
  // p7-10c end
  // p7-10d begin
  {
    slug: 'keep-the-compliance-desk',
    category: 'daily',
    audience: 'office',
    title: { en: 'Keep the compliance desk: teacher qualifications, disclosure, Form 6 and SQAAF', hi: 'अनुपालन डेस्क रखें: शिक्षकों की योग्यताएँ, सार्वजनिक जानकारी, फ़ॉर्म 6 और SQAAF' },
    summary: {
      en: 'Record each teacher’s qualifications and TET and see what is missing and what ends soon; keep the public disclosure your board asks for, with where each item comes from; read Form 6 fee data from your fee structures; and tag SQAAF evidence to CBSE’s standards. For the principal and the school admin.',
      hi: 'हर शिक्षक की योग्यताएँ और TET दर्ज करें और देखें कि क्या दर्ज नहीं है और क्या जल्द ख़त्म होता है; बोर्ड जो सार्वजनिक जानकारी माँगता है उसे रखें, हर मद कहाँ से आता है इसके साथ; अपने फ़ीस ढाँचों से फ़ॉर्म 6 का फ़ीस डेटा पढ़ें; और SQAAF के सबूत CBSE के मानकों से जोड़ें। प्रिंसिपल और स्कूल एडमिन के लिए।',
    },
    steps: [
      { en: 'Open the Compliance page and press “Open the compliance desk”. It lists what is missing or ends soon, the most urgent first. Each row’s button opens just that form; “Back to the list” returns.', hi: 'अनुपालन पेज खोलें और “Open the compliance desk” दबाएँ। जो दर्ज नहीं है या जल्द ख़त्म होता है वह सूची में है, सबसे ज़रूरी पहले। हर पंक्ति का बटन सिर्फ़ वही फ़ॉर्म खोलता है; “Back to the list” से लौटें।' },
      { en: 'Under the list, open “Teacher qualifications and TET”, then press “Record qualifications” beside a teacher. Choose the “Stage taught”, type the degrees, choose the “TET” and its “TET paper”, and the “TET certificate date”. Fill “TET valid until” only if the certificate has an end date. Press “Save qualifications”.', hi: 'सूची के नीचे “Teacher qualifications and TET” खोलें, फिर किसी शिक्षक के पास “Record qualifications” दबाएँ। “Stage taught” चुनें, डिग्रियाँ लिखें, “TET” और उसका “TET paper” चुनें, और “TET certificate date”। “TET valid until” तभी भरें जब प्रमाणपत्र की कोई अंतिम तारीख़ हो। “Save qualifications” दबाएँ।' },
      { en: 'To bring in many teachers at once, open “Import from a spreadsheet (CSV)”, press “Download the template (CSV)”, fill it in, choose it, press “Check the file”, then save the rows that are ready.', hi: 'एक साथ कई शिक्षक लाने के लिए “Import from a spreadsheet (CSV)” खोलें, “Download the template (CSV)” दबाएँ, उसे भरें, चुनें, “Check the file” दबाएँ, फिर तैयार पंक्तियाँ सहेजें।' },
      { en: 'Certificates and approvals ending soon, or already passed, are at the top of the list and also show on My Day. Press “Change what each stage needs in Settings” to change what each stage needs and how many days ahead to look.', hi: 'जल्द ख़त्म होने वाले या ख़त्म हो चुके प्रमाणपत्र और मंज़ूरियाँ सबसे पहले दिखते हैं और “मेरा दिन” पर भी। हर स्तर की ज़रूरतें और कितने दिन आगे देखना है, बदलने के लिए “Change what each stage needs in Settings” दबाएँ।' },
      { en: 'Open “Mandatory public disclosure” under the list. Type each item your board asks for under “Item, as your board names it”, then “What the school discloses” and “Where it comes from”, and press “Add the item”. Press “Open the page to print” to print it, or “Download the disclosure (CSV)”.', hi: 'सूची के नीचे “Mandatory public disclosure” खोलें। बोर्ड जो-जो माँगता है, हर मद “Item, as your board names it” में लिखें, फिर “What the school discloses” और “Where it comes from”, और “Add the item” दबाएँ। प्रिंट के लिए “Open the page to print” दबाएँ, या “Download the disclosure (CSV)”।' },
      { en: 'Under the list, “Form 6 fee data” is worked out from your fee structures, class by class, against the year before. The CPI and the filing deadline are never assumed: press “Enter the CPI” or “Enter the filing deadline”, type the figure, paste the web address of its official source and choose “The day you read it”, then press “Save”. Switch on “New pay commission” in the year your school starts one: the limit is then higher.', hi: '“Form 6 fee data” आपके फ़ीस ढाँचों से, हर कक्षा के लिए, पिछले साल से तुलना करके निकलता है। CPI और जमा करने की अंतिम तारीख़ कभी मान नहीं ली जातीं: “Enter the CPI” या “Enter the filing deadline” दबाएँ, आँकड़ा लिखें, उसके सरकारी स्रोत का वेब पता चिपकाएँ और “The day you read it” चुनें, फिर “Save” दबाएँ। जिस साल आपका स्कूल नया वेतन आयोग लागू करे, उस साल “New pay commission” चालू करें: तब सीमा ज़्यादा होती है।' },
      { en: 'Open “SQAAF evidence” under the list, open a domain, press “Add evidence” under a standard, type a note or choose a photo or PDF, and press “Add the evidence”. Never an Aadhaar number, and never a scan of an Aadhaar card.', hi: 'सूची के नीचे “SQAAF evidence” खोलें, कोई क्षेत्र खोलें, किसी मानक के नीचे “Add evidence” दबाएँ, नोट लिखें या फ़ोटो या PDF चुनें, और “Add the evidence” दबाएँ। कभी आधार नंबर नहीं, और कभी आधार कार्ड का स्कैन नहीं।' },
    ],
    tips: [
      { en: 'A TET certificate with no valid-until date has no end date: the NCTE made TET certificates valid for life in 2021. The desk never works an end date out for you.', hi: 'जिस TET प्रमाणपत्र की मान्य-तक तारीख़ नहीं है, उसकी कोई अंतिम तारीख़ नहीं: NCTE ने 2021 में TET प्रमाणपत्रों को आजीवन मान्य कर दिया। डेस्क आपके लिए कभी अंतिम तारीख़ नहीं निकालता।' },
      { en: 'Nothing on the desk is put on a website. Every change to a disclosure item is kept, with who made it and when.', hi: 'डेस्क से कुछ भी वेबसाइट पर नहीं जाता। सार्वजनिक जानकारी के हर मद का हर बदलाव रखा जाता है, किसने और कब किया, इसके साथ।' },
      { en: 'A teacher who has left is listed under “People who have left” while their qualifications are kept. When the school no longer needs them, press “Erase their qualifications”, then “Yes, erase for good”.', hi: 'जो शिक्षक स्कूल छोड़ चुके हैं, जब तक उनकी योग्यताएँ रखी हैं, वे “People who have left” में दिखते हैं। जब स्कूल को उनकी ज़रूरत न रहे, “Erase their qualifications” दबाएँ, फिर “Yes, erase for good”।' },
    ],
    start: { href: '/app/compliance/desk', label: { en: 'Compliance desk', hi: 'अनुपालन डेस्क' } },
    related: ['compliance-screen', 'fee-structures'],
    keywords: ['compliance', 'tet', 'ctet', 'teacher qualification', 'b.ed', 'd.el.ed', 'expiry', 'disclosure', 'mandatory public disclosure', 'form 6', 'sqaaf', 'sqaa', 'cbse', 'evidence', 'anupalan', 'अनुपालन', 'योग्यता', 'सबूत'],
  },
  // p7-10d end
  // p7-10e begin
  {
    slug: 'issue-certificates',
    category: 'daily',
    audience: 'office',
    title: { en: 'Issue certificates from the student record', hi: 'विद्यार्थी के रिकॉर्ड से प्रमाणपत्र जारी करें' },
    summary: {
      en: 'Transfer, bonafide, character and study certificates are filled from the student record, for one child or a whole class. Every certificate goes into the issue register with its own number and a QR code anyone can scan to check it.',
      hi: 'स्थानांतरण, बोनाफ़ाइड, चरित्र और अध्ययन प्रमाणपत्र विद्यार्थी के रिकॉर्ड से भरे जाते हैं, एक बच्चे या पूरी कक्षा के लिए। हर प्रमाणपत्र अपने नंबर और QR कोड के साथ रजिस्टर में जाता है, जिसे कोई भी स्कैन करके जाँच सकता है।',
    },
    steps: [
      { en: 'Open “Documents & Certificates”. Under “Issue certificates”, choose the “Certificate” and the “Class”.', hi: '“Documents & Certificates” खोलें। “Issue certificates” में “Certificate” और “Class” चुनें।' },
      { en: 'Type what the record does not hold, once for everyone: the “Reason for leaving” for a transfer certificate, the “Purpose” for a bonafide or study certificate.', hi: 'जो रिकॉर्ड में नहीं है वह सबके लिए एक बार लिखें: स्थानांतरण प्रमाणपत्र के लिए “Reason for leaving”, बोनाफ़ाइड या अध्ययन प्रमाणपत्र के लिए “Purpose”।' },
      { en: 'Each child shows the fee clearance. Press “Select everyone who can be issued one”, or tick children one by one.', hi: 'हर बच्चे के साथ फ़ीस क्लियरेंस दिखता है। “Select everyone who can be issued one” दबाएँ, या एक-एक बच्चे पर निशान लगाएँ।' },
      { en: 'Where the school asks the fee clearance, a child who owes is held. Only the principal can press “Waive the fee clearance” and write “Why the fee clearance is waived”; it is kept with the certificate.', hi: 'जहाँ स्कूल फ़ीस क्लियरेंस माँगता है, वहाँ जिसकी फ़ीस बाक़ी है वह रुका रहता है। सिर्फ़ प्रिंसिपल “Waive the fee clearance” दबाकर “Why the fee clearance is waived” लिख सकते हैं; यह प्रमाणपत्र के साथ रखा जाता है।' },
      { en: 'Press the issue button. Then press “Download these as one PDF” to print the batch: one page for each child, in roll order.', hi: 'जारी करने का बटन दबाएँ। फिर बैच छापने के लिए “Download these as one PDF” दबाएँ: हर बच्चे का एक पन्ना, रोल नंबर के क्रम में।' },
      { en: 'In the “Issue register”, press “Download PDF” for one certificate, or “Send to the family” to send it on WhatsApp through the school’s send-gate.', hi: '“Issue register” में किसी एक प्रमाणपत्र के लिए “Download PDF” दबाएँ, या स्कूल के भेजने वाले द्वार से WhatsApp पर भेजने के लिए “Send to the family” दबाएँ।' },
      { en: 'Issued by mistake? The principal presses “Withdraw”, writes “Why it is withdrawn” and presses “Withdraw the certificate”. It keeps its number, and its QR code says it is withdrawn.', hi: 'ग़लती से जारी हुआ? प्रिंसिपल “Withdraw” दबाएँ, “Why it is withdrawn” लिखें और “Withdraw the certificate” दबाएँ। वह अपना नंबर रखता है, और उसका QR कोड बताता है कि वह वापस ले लिया गया है।' },
    ],
    tips: [
      { en: 'Under “Seal and signature”, the principal uploads the school seal and their own signature once. A certificate carries the signature of the person who issued it: the principal’s, or that of a school admin the principal names under “Who else signs”. Anyone else’s carries a line for the principal’s hand signature.', hi: '“Seal and signature” में प्रिंसिपल एक बार स्कूल की मुहर और अपने हस्ताक्षर अपलोड करते हैं। प्रमाणपत्र पर उसी के हस्ताक्षर होते हैं जिसने उसे जारी किया: प्रिंसिपल के, या उस स्कूल एडमिन के जिसे प्रिंसिपल “Who else signs” में चुनें। बाक़ी सबके प्रमाणपत्रों पर प्रिंसिपल के हाथ के हस्ताक्षर की जगह होती है।' },
      { en: 'Whether a certificate waits for the fee clearance is set for each kind in “Settings”, under Documents & Certificates. It starts off for the transfer certificate, because the rule for holding a TC for fees differs by state.', hi: 'कोई प्रमाणपत्र फ़ीस क्लियरेंस का इंतज़ार करे या नहीं, यह हर तरह के लिए “Settings” में Documents & Certificates के नीचे तय होता है। ट्रांसफ़र सर्टिफ़िकेट के लिए यह शुरू में बंद रहता है, क्योंकि फ़ीस के लिए TC रोकने का नियम हर राज्य में अलग है।' },
      { en: 'Under “Certificate numbers”, set a prefix and the number to start from once, before the first certificate is issued under them; after that they are fixed.', hi: '“Certificate numbers” में प्रीफ़िक्स और शुरुआती नंबर एक बार तय करें, उनके तहत पहला प्रमाणपत्र जारी होने से पहले; उसके बाद वे बदलते नहीं।' },
      { en: 'A child has one transfer certificate at a time. Need another paper? Print a copy from the register instead of issuing a new number.', hi: 'एक बच्चे का एक समय में एक ही स्थानांतरण प्रमाणपत्र होता है। दूसरा काग़ज़ चाहिए? नया नंबर जारी करने के बजाय रजिस्टर से प्रति छापें।' },
      { en: 'The QR page shows only valid or withdrawn, the certificate, the school, the number, the date and the first name with the surname’s initial. Never an Aadhaar number, a date of birth or fees.', hi: 'QR पेज पर सिर्फ़ मान्य या वापस लिया गया, प्रमाणपत्र, स्कूल, नंबर, तारीख़ और पहला नाम उपनाम के पहले अक्षर के साथ दिखते हैं। कभी आधार नंबर, जन्म तिथि या फ़ीस नहीं।' },
    ],
    start: { href: '/app/documents-id-cards', label: { en: 'Documents & Certificates', hi: 'दस्तावेज़ और प्रमाणपत्र (Documents & Certificates)' } },
    related: ['make-a-certificate', 'take-fee-payment'],
    keywords: ['certificate', 'tc', 'transfer certificate', 'leaving certificate', 'bonafide', 'character certificate', 'study certificate', 'register', 'qr', 'verify', 'withdraw', 'seal', 'signature', 'fee clearance', 'प्रमाणपत्र', 'टीसी', 'बोनाफाइड', 'स्थानांतरण', 'चरित्र प्रमाणपत्र'],
  },
  // p7-10e end
  // p7-10f begin
  {
    slug: 'make-a-timetable',
    category: 'daily',
    audience: 'office',
    title: { en: 'Make a timetable with the generator', hi: 'जनरेटर से टाइमटेबल बनाएँ' },
    summary: {
      en: 'Say what each class needs and when teachers cannot teach. The generator proposes a week where no teacher is in two classes at once; you check it beside the timetable now, swap periods if you wish, and publish it. For the principal, the school admin and the academic coordinator.',
      hi: 'बताएँ कि हर कक्षा को क्या चाहिए और शिक्षक कब नहीं पढ़ा सकते। जनरेटर ऐसे हफ़्ते का प्रस्ताव देता है जिसमें कोई शिक्षक एक साथ दो कक्षाओं में नहीं होता; आप उसे अभी के टाइमटेबल के साथ मिलाकर देखते हैं, चाहें तो पीरियड बदलते हैं, और प्रकाशित करते हैं। प्रिंसिपल, स्कूल एडमिन और एकेडमिक कोऑर्डिनेटर के लिए।',
    },
    steps: [
      { en: 'Open “Timetable” and press “Use the generator”. “The school day” shows the days, the periods a day and the most periods in a row for one teacher, from Settings.', hi: '“Timetable” खोलें और “Use the generator” दबाएँ। “The school day” में दिन, एक दिन के पीरियड और एक शिक्षक के लगातार सबसे ज़्यादा पीरियड दिखते हैं, सेटिंग्स से।' },
      { en: 'Under “Periods each class needs”, choose the class. Choose the “Subject”, type the “Periods a week”, choose the “Teacher” and press “Save subject”. Do this for every subject of every class.', hi: '“Periods each class needs” में कक्षा चुनें। “Subject” चुनें, “Periods a week” लिखें, “Teacher” चुनें और “Save subject” दबाएँ। हर कक्षा के हर विषय के लिए ऐसा करें।' },
      { en: 'Under “When teachers cannot teach”, choose a teacher, tap the periods they cannot teach or “Whole day”, and press “Save periods”.', hi: '“When teachers cannot teach” में शिक्षक चुनें, वे पीरियड टैप करें जिनमें वे नहीं पढ़ा सकते या “Whole day”, और “Save periods” दबाएँ।' },
      { en: 'Press “Make a proposal”. The timetable does not change yet. Anything that could not be placed is listed, with the reason.', hi: '“Make a proposal” दबाएँ। टाइमटेबल अभी नहीं बदलता। जो नहीं रखा जा सका, वह कारण के साथ लिखा आता है।' },
      { en: 'Under “The proposal”, choose a class under “Class”. “Now” and “Proposed” are side by side, and every period that is different is marked. To swap two periods, tap one under “Proposed”, then the other.', hi: '“The proposal” में “Class” के नीचे कक्षा चुनें। “Now” और “Proposed” साथ-साथ हैं, और हर अलग पीरियड चिह्नित है। दो पीरियड बदलने के लिए “Proposed” में एक पर टैप करें, फिर दूसरे पर।' },
      { en: 'Press “Publish”, read what it replaces, and press “Publish” again. Or press “Discard”.', hi: '“Publish” दबाएँ, पढ़ें कि यह क्या बदलता है, और फिर से “Publish” दबाएँ। या “Discard” दबाएँ।' },
      { en: 'Under “Published timetables”, press “Before and after” to read an earlier timetable back.', hi: 'पहले का टाइमटेबल फिर से देखने के लिए “Published timetables” में “Before and after” दबाएँ।' },
    ],
    tips: [
      { en: 'A proposal never puts a teacher in two classes at once, a class in two subjects in one period, or a teacher in a period they cannot teach.', hi: 'प्रस्ताव कभी किसी शिक्षक को एक साथ दो कक्षाओं में, किसी कक्षा को एक पीरियड में दो विषयों में, या किसी शिक्षक को ऐसे पीरियड में नहीं रखता जिसमें वे नहीं पढ़ा सकते।' },
      { en: 'If the timetable is changed by hand after a proposal is made, that proposal cannot be published: make a new one.', hi: 'अगर प्रस्ताव बनने के बाद टाइमटेबल हाथ से बदला गया, तो वह प्रस्ताव प्रकाशित नहीं हो सकता: नया बनाएँ।' },
      { en: 'Teachers see only the published timetable, as before. The proposal and what each class needs are the office’s.', hi: 'शिक्षक पहले की तरह सिर्फ़ प्रकाशित टाइमटेबल देखते हैं। प्रस्ताव और हर कक्षा की ज़रूरत दफ़्तर की है।' },
    ],
    start: { href: '/app/timetable/generator', label: { en: 'Timetable generator', hi: 'टाइमटेबल जनरेटर' } },
    related: ['timetable', 'cover-a-class'],
    keywords: ['timetable generator', 'generate timetable', 'auto timetable', 'propose', 'schedule', 'periods per week', 'teacher availability', 'clash', 'publish timetable', 'time table banao', 'समय-सारणी बनाएँ', 'टाइमटेबल जनरेटर'],
  },
  // p7-10f end
  // p7-10g begin
  {
    slug: 'set-up-your-school',
    category: 'support',
    audience: 'office',
    title: { en: 'Set up your school: the checklist, sessions and subjects', hi: 'अपना स्कूल सेट अप करें: सूची, सत्र और विषय' },
    summary: {
      en: 'Setup lists what the school still needs, counted from what it has now. Add the academic session and make it current, add the subjects you teach, and retire one the school no longer teaches without losing its marks or timetable. For the principal and the school admin.',
      hi: 'सेटअप बताता है कि स्कूल में अभी क्या बाक़ी है, जो स्कूल के अभी के रिकॉर्ड से गिना जाता है। शैक्षणिक सत्र जोड़कर उसे चालू करें, अपने पढ़ाए जाने वाले विषय जोड़ें, और जो विषय स्कूल अब नहीं पढ़ाता उसे बंद करें, उसके अंक या टाइमटेबल खोए बिना। प्रिंसिपल और स्कूल एडमिन के लिए।',
    },
    steps: [
      { en: 'Open “Setup”. The checklist shows each step of getting the school ready and how many are done. Tap a step to open the screen where it is done.', hi: '“Setup” खोलें। सूची में स्कूल को तैयार करने का हर कदम और कितने पूरे हुए, यह दिखता है। किसी कदम पर टैप करके वह स्क्रीन खोलें जहाँ वह काम होता है।' },
      { en: 'Under “Keep these up to date”, open “Academic sessions”. Under “Add a session” write the name, like 2026-27, choose the “First day” and the “Last day”, and press “Add session”.', hi: '“Keep these up to date” में “Academic sessions” खोलें। “Add a session” में नाम लिखें, जैसे 2026-27, “First day” और “Last day” चुनें, और “Add session” दबाएँ।' },
      { en: 'Press “Make current” beside the session. Read what follows the current session, then press “Make current” again. Only one session is current at a time.', hi: 'सत्र के पास “Make current” दबाएँ। पढ़ें कि चालू सत्र के हिसाब से क्या-क्या चलता है, फिर दोबारा “Make current” दबाएँ। एक समय में एक ही सत्र चालू रहता है।' },
      { en: 'Open “Subjects”. Under “Add a subject” type the “Subject name” and press “Add subject”. Press “Rename” to change a name.', hi: '“Subjects” खोलें। “Add a subject” में “Subject name” लिखें और “Add subject” दबाएँ। नाम बदलने के लिए “Rename” दबाएँ।' },
      { en: 'A subject the school no longer teaches: press “Retire”, read what stays, and press “Retire” again. Its marks, homework and timetable periods stay as they are. To undo it, press “Bring back”.', hi: 'जो विषय स्कूल अब नहीं पढ़ाता: “Retire” दबाएँ, पढ़ें कि क्या वैसा ही रहेगा, और फिर “Retire” दबाएँ। उसके अंक, होमवर्क और टाइमटेबल के पीरियड वैसे ही रहते हैं। वापस लाने के लिए “Bring back” दबाएँ।' },
      { en: 'Give each class its subjects on Staff, under “Who teaches what”. The step “Subjects, taught in every class” is done when every class has a subject taught in it.', hi: 'स्टाफ़ में “Who teaches what” के नीचे हर कक्षा को उसके विषय दें। जब हर कक्षा में कोई विषय पढ़ाया जाने लगे, तब “Subjects, taught in every class” वाला कदम पूरा हो जाता है।' },
    ],
    tips: [
      { en: 'The checklist is never ticked by hand. A step opens again if what it needs is removed, for example when the last student is made inactive.', hi: 'सूची पर हाथ से निशान नहीं लगता। जिस चीज़ पर कदम टिका है वह हट जाए, जैसे आख़िरी विद्यार्थी चालू न रहे, तो वह कदम फिर खुल जाता है।' },
      { en: 'A session is never deleted, because classes, exams and fee structures refer to it. Making another session current changes nothing already saved.', hi: 'सत्र कभी हटाया नहीं जाता, क्योंकि कक्षाएँ, परीक्षाएँ और फ़ीस ढाँचे उससे जुड़े हैं। दूसरा सत्र चालू करने से पहले से सेव कुछ नहीं बदलता।' },
    ],
    start: { href: '/app/setup', label: { en: 'Setup', hi: 'सेटअप' } },
    related: ['send-staff-reset-code', 'fee-structures', 'make-a-timetable'],
    keywords: ['setup', 'checklist', 'onboarding', 'academic session', 'current session', 'session', 'subject', 'subjects', 'retire subject', 'add subject', 'set up school', 'सेटअप', 'सत्र', 'शैक्षणिक सत्र', 'विषय', 'विषय जोड़ें', 'चालू सत्र'],
  },
  // p7-10g end
  // c224 begin
  // c224 end
  // c225 begin
  // c225 end
  // c226 begin
  // c226 end
  // c570 begin
  {
    slug: 'automation-approvals',
    category: 'daily',
    audience: 'office',
    title: { en: 'Switch on an Automation rule and approve its messages', hi: 'ऑटोमेशन का नियम चालू करें और उसके संदेश मंज़ूर करें' },
    summary: {
      en: 'A prebuilt rule runs each night after midnight and makes work for people: a card for a teacher, and a message for the family that waits for the principal. Nothing goes to a family until the principal approves it.',
      hi: 'पहले से बना नियम हर रात आधी रात के बाद चलता है और लोगों के लिए काम बनाता है: शिक्षक के लिए कार्ड, और परिवार के लिए संदेश जो प्रिंसिपल का इंतज़ार करता है। प्रिंसिपल के मंज़ूर करने तक परिवार को कुछ नहीं जाता।',
    },
    steps: [
      { en: 'Open “Automation” from the menu. Under “Rules”, press “Turn on” for “A student absent 3 school days in a row”.', hi: 'मेनू से “Automation” खोलें। “Rules” में “A student absent 3 school days in a row” के आगे “Turn on” दबाएँ।' },
      { en: 'The rule runs tonight after midnight. For each student absent 3 school days in a row it makes a card for the class teacher, which shows on their “My Day”, and a message for the family.', hi: 'नियम आज रात आधी रात के बाद चलता है। लगातार 3 स्कूली दिन अनुपस्थित हर विद्यार्थी के लिए वह कक्षा शिक्षक का कार्ड बनाता है, जो उनके “My Day” पर दिखता है, और परिवार के लिए एक संदेश।' },
      { en: 'The principal opens “Approvals”, reads each message, and presses “Approve” or “Reject”.', hi: 'प्रिंसिपल “Approvals” खोलते हैं, हर संदेश पढ़ते हैं, और “Approve” या “Reject” दबाते हैं।' },
      { en: 'After “Approve”, the WhatsApp gate checks the family’s consent, opt-outs and quiet hours. If it holds a message back, the page says why.', hi: '“Approve” के बाद WhatsApp गेट परिवार की सहमति, रोक और शांत घंटे जाँचता है। संदेश रोकने पर पेज कारण बताता है।' },
      { en: 'Open “Runs” to see when each rule ran, what it found and what it made.', hi: '“Runs” खोलकर देखें कि हर नियम कब चला, उसे क्या मिला और उसने क्या बनाया।' },
    ],
    tips: [
      { en: 'The principal and the school admin can turn a rule on or off. Only the principal can approve or reject a message.', hi: 'प्रिंसिपल और स्कूल एडमिन नियम चालू या बंद कर सकते हैं। संदेश को केवल प्रिंसिपल मंज़ूर या नामंज़ूर कर सकते हैं।' },
      { en: 'A family is told once in 7 days for the same student, whether by this rule or by “Tell the family” in Attendance.', hi: 'एक ही विद्यार्थी के लिए परिवार को 7 दिन में एक बार बताया जाता है, चाहे इस नियम से या Attendance के “Tell the family” से।' },
      { en: 'The card goes away by itself when the child is back in school.', hi: 'बच्चे के स्कूल लौटते ही कार्ड अपने आप हट जाता है।' },
    ],
    start: { href: '/app/automation', label: { en: 'Automation', hi: 'ऑटोमेशन (Automation)' } },
    related: ['early-warning-flags', 'send-a-notice'],
    keywords: ['automation', 'rule', 'absent', 'absent 3 days', 'approve', 'approval', 'draft', 'whatsapp', 'ऑटोमेशन', 'नियम', 'अनुपस्थित', 'मंज़ूरी'],
  },
  // c570 end
  // c235d begin
  {
    slug: 'attach-documents',
    category: 'students',
    audience: 'office',
    title: { en: 'Keep scanned documents on a staff or student record', hi: 'स्टाफ़ या विद्यार्थी के रिकॉर्ड पर स्कैन किए गए दस्तावेज़ रखें' },
    summary: {
      en: 'The principal or the school admin keeps scanned papers (IDs, certificates, transcripts, letters) on a staff member’s or a student’s record. A new upload keeps the earlier versions.',
      hi: 'प्रिंसिपल या स्कूल एडमिन स्टाफ़ या विद्यार्थी के रिकॉर्ड पर स्कैन किए गए काग़ज़ (पहचान पत्र, प्रमाणपत्र, अंकपत्र, पत्र) रखते हैं। नया अपलोड पुराने संस्करण भी रखता है।',
    },
    steps: [
      { en: 'Open “Staff” and press a person’s name, then “Documents”. For a student, open the student’s record from “Students”.', hi: '“Staff” खोलें और किसी व्यक्ति का नाम दबाएँ, फिर “Documents”। विद्यार्थी के लिए “Students” से उसका रिकॉर्ड खोलें।' },
      { en: 'Press “+ Add a document”. Choose the “Kind of document”, write the “Name of the document” and choose the “File”: PDF, JPG or PNG.', hi: '“+ Add a document” दबाएँ। “Kind of document” चुनें, “Name of the document” लिखें और “File” चुनें: PDF, JPG या PNG।' },
      { en: 'Press “Upload”. The document shows with its version, who uploaded it and when.', hi: '“Upload” दबाएँ। दस्तावेज़ अपने संस्करण, अपलोड करने वाले और समय के साथ दिखता है।' },
      { en: 'For a newer copy, press “Upload a new version”. The earlier versions stay and can still be opened with “Open”.', hi: 'नई प्रति के लिए “Upload a new version” दबाएँ। पुराने संस्करण बने रहते हैं और “Open” से खुलते हैं।' },
    ],
    tips: [
      { en: 'Do not write an ID number in the name. An Aadhaar card or number is never kept.', hi: 'नाम में कोई पहचान संख्या न लिखें। आधार कार्ड या नंबर कभी नहीं रखा जाता।' },
      { en: 'A member of staff can open their own documents. A teacher can open the documents of students in their own classes. Parents cannot see documents.', hi: 'स्टाफ़ का सदस्य अपने दस्तावेज़ खोल सकता है। शिक्षक अपनी कक्षाओं के विद्यार्थियों के दस्तावेज़ खोल सकते हैं। अभिभावक दस्तावेज़ नहीं देख सकते।' },
      { en: '“Remove” deletes the document and all its versions. Every upload, opening and removal is written to the school’s audit trail.', hi: '“Remove” दस्तावेज़ और उसके सभी संस्करण मिटा देता है। हर अपलोड, खोलना और हटाना स्कूल के ऑडिट रिकॉर्ड में लिखा जाता है।' },
    ],
    start: { href: '/app/staff', label: { en: 'Staff', hi: 'स्टाफ़ (Staff)' } },
    related: ['send-staff-reset-code', 'add-a-student'],
    keywords: ['documents', 'papers', 'scan', 'certificate', 'transcript', 'id proof', 'upload', 'version', 'दस्तावेज़', 'प्रमाणपत्र', 'काग़ज़'],
  },
  // c235d end
  // w16-a3 begin
  {
    slug: 'add-a-school-tutor',
    category: 'daily',
    audience: 'office',
    title: { en: 'Add your school’s own tutor', hi: 'अपने स्कूल का अपना ट्यूटर जोड़ें' },
    summary: {
      en: 'AI Tutors lists SchoolingRoot’s tutors, which you can switch on or off for your school, and lets you add tutors of your own. Both reach TopperRoot of a family linked to your school.',
      hi: 'AI Tutors में SchoolingRoot के ट्यूटर दिखते हैं, जिन्हें आप अपने स्कूल के लिए चालू या बंद कर सकते हैं, और आप अपने ट्यूटर भी जोड़ सकते हैं। दोनों आपके स्कूल से जुड़े परिवार के TopperRoot ऐप में पहुँचते हैं।',
    },
    steps: [
      { en: 'Open “AI Tutors” from the menu.', hi: 'मेनू से “AI Tutors” खोलें।' },
      { en: 'Under the platform’s tutors, switch a tutor off if you do not want families of your school to see it. Switch it on again at any time.', hi: 'प्लेटफ़ॉर्म के ट्यूटर में, किसी ट्यूटर को बंद करें अगर आप नहीं चाहते कि आपके स्कूल के परिवार उसे देखें। कभी भी उसे फिर चालू करें।' },
      { en: 'Under your school’s tutors, press “Add a tutor”. Type a name, choose the subject, write one line on how this tutor teaches, and choose the language.', hi: 'अपने स्कूल के ट्यूटर में “Add a tutor” दबाएँ। नाम लिखें, विषय चुनें, एक पंक्ति में लिखें कि यह ट्यूटर कैसे पढ़ाता है, और भाषा चुनें।' },
      { en: 'Press “Save”. The tutor shows in TopperRoot of a family that has linked to your school, under your school’s name.', hi: '“Save” दबाएँ। ट्यूटर आपके स्कूल से जुड़े परिवार के TopperRoot ऐप में आपके स्कूल के नाम के नीचे दिखता है।' },
      { en: 'To change a tutor, press “Edit”. To stop showing it, switch it off: it stays in the list and can be switched on again.', hi: 'ट्यूटर बदलने के लिए “Edit” दबाएँ। उसे दिखाना रोकने के लिए बंद करें: वह सूची में रहता है और फिर चालू हो सकता है।' },
    ],
    tips: [
      { en: 'Only the principal and the school admin change tutors. Every change is written to the audit trail.', hi: 'ट्यूटर सिर्फ़ प्रिंसिपल और स्कूल एडमिन बदलते हैं। हर बदलाव ऑडिट रिकॉर्ड में लिखा जाता है।' },
      { en: 'A family sees your school’s tutors only after it has linked to your school with a code, and only while a child of theirs has your school’s consent.', hi: 'परिवार आपके स्कूल के ट्यूटर तभी देखता है जब वह कोड से आपके स्कूल से जुड़ चुका हो, और जब तक उनके बच्चे की आपके स्कूल में सहमति है।' },
      { en: 'Keep the line on how the tutor teaches short and plain. The tutor still follows the same safety rules as every SchoolingRoot tutor.', hi: 'ट्यूटर के पढ़ाने के तरीके की पंक्ति छोटी और सरल रखें। ट्यूटर वही सुरक्षा नियम मानता है जो SchoolingRoot का हर ट्यूटर मानता है।' },
    ],
    start: { href: '/app/ai-tutors', label: { en: 'AI Tutors', hi: 'AI Tutors' } },
    related: ['school-check-up', 'use-my-day'],
    keywords: ['tutor', 'tutors', 'ai tutor', 'family app', 'school tutor', 'ट्यूटर', 'शिक्षक'],
  },
  // w16-a3 end
  // w21-m5 begin
  {
    slug: 'read-a-register-page',
    category: 'students',
    audience: 'office',
    title: { en: 'Read a page of your paper register', hi: 'अपने काग़ज़ी रजिस्टर का एक पन्ना पढ़ें' },
    summary: { en: 'Photograph a page of the admission register; the app reads the rows into the student import for you to check.', hi: 'दाखिला रजिस्टर के एक पन्ने की फ़ोटो लें; ऐप उसकी पंक्तियाँ विद्यार्थी import में पढ़ लेता है, जिन्हें आप जाँचते हैं।' },
    steps: [
      { en: 'Create the classes first (“Students” → “Manage classes”), as for a CSV import: a row’s class must match an existing class.', hi: 'पहले कक्षाएँ बनाएँ (“Students” → “Manage classes”), जैसे CSV import के लिए: हर पंक्ति की कक्षा किसी मौजूदा कक्षा से मिलनी चाहिए।' },
      { en: 'In “Students”, under “Import CSV”, press “Or read a page of your paper register”.', hi: '“Students” में, “Import CSV” के नीचे, “Or read a page of your paper register” दबाएँ।' },
      { en: 'Choose a photo or a PDF scan of the page (up to three pages). Hold the phone straight over the page, in good light. Press “Read the page”.', hi: 'पन्ने की फ़ोटो या PDF स्कैन चुनें (ज़्यादा से ज़्यादा तीन पन्ने)। फ़ोन को पन्ने के ठीक ऊपर, अच्छी रोशनी में रखें। “Read the page” दबाएँ।' },
      { en: 'Read every row beside the photo. A field marked “Check this against the photo” was read with less certainty: correct it. A field reading “Not read” was empty or unreadable: fill it in or leave it.', hi: 'फ़ोटो के बगल में हर पंक्ति पढ़ें। “Check this against the photo” से चिह्नित फ़ील्ड कम भरोसे से पढ़ा गया है: उसे ठीक करें। “Not read” वाला फ़ील्ड खाली या अपठनीय था: उसे भरें या छोड़ दें।' },
      { en: 'A row that is not a student (a heading, a total, a crossed-out line)? Press “Remove this row”.', hi: 'कोई पंक्ति विद्यार्थी नहीं है (शीर्षक, योग, कटी हुई पंक्ति)? “Remove this row” दबाएँ।' },
      { en: 'Press “Check the rows” first. It lists every row with a problem and imports nothing. Fix them, then press “Import the rows”.', hi: 'पहले “Check the rows” दबाएँ। यह गड़बड़ी वाली हर पंक्ति दिखाता है और कुछ भी import नहीं करता। उन्हें ठीक करें, फिर “Import the rows” दबाएँ।' },
    ],
    tips: [
      { en: 'Nothing is saved until you import. The import saves every row or none, exactly as a CSV import does, and every imported student starts as “pending consent”.', hi: 'जब तक आप import नहीं करते, कुछ सेव नहीं होता। import हर पंक्ति सेव करता है या कोई नहीं, ठीक CSV import की तरह, और हर import किया गया विद्यार्थी “pending consent” से शुरू होता है।' },
      { en: 'The page is read by the AI reading chain your school uses for exam papers. If reading is not set up for your school, you can still import a CSV file.', hi: 'पन्ना उसी AI पढ़ने की श्रृंखला से पढ़ा जाता है जो आपका स्कूल परीक्षा की कॉपियों के लिए उपयोग करता है। अगर आपके स्कूल के लिए पढ़ना सेट नहीं है, तो आप अब भी CSV फ़ाइल import कर सकते हैं।' },
    ],
    start: { href: '/app/students/read-register', label: { en: 'Read a register page', hi: 'Read a register page' } },
    related: ['import-students-csv', 'add-a-student', 'student-data-check'],
    keywords: ['register', 'paper register', 'admission register', 'photo', 'scan', 'ocr', 'read register', 'रजिस्टर', 'दाखिला रजिस्टर', 'फ़ोटो', 'स्कैन'],
  },
  // w21-m5 end
];

export function helpArticle(slug: string): HelpArticle | null {
  return HELP_ARTICLES.find((a) => a.slug === slug) ?? null;
}

export function isHelpLang(v: unknown): v is HelpLang {
  return v === 'en' || v === 'hi';
}

// Words of the Help Center's own screens.
export const HELP_TEXT = {
  title: { en: 'Help Center', hi: 'सहायता केंद्र' },
  intro: { en: 'Step-by-step guides.', hi: 'क़दम-दर-क़दम गाइड।' },
  search: { en: 'Search the guides', hi: 'गाइड खोजें' },
  searchHint: { en: 'For example: password, attendance, CSV', hi: 'जैसे: पासवर्ड, हाज़िरी, CSV' },
  results: { en: 'guides found', hi: 'गाइड मिलीं' },
  resultOne: { en: 'guide found', hi: 'गाइड मिली' },
  noResults: { en: 'No guide matches that.', hi: 'इससे मिलती कोई गाइड नहीं मिली।' },
  noResultsDo: { en: 'Try a shorter word, or raise a ticket and we will help.', hi: 'कोई छोटा शब्द आज़माएँ, या टिकट बनाएँ और हम मदद करेंगे।' },
  allGuides: { en: 'All guides', hi: 'सभी गाइड' },
  steps: { en: 'Steps', hi: 'क़दम' },
  tips: { en: 'Good to know', hi: 'ध्यान रखें' },
  startHere: { en: 'Start here', hi: 'यहाँ से शुरू करें' },
  related: { en: 'Related guides', hi: 'संबंधित गाइड' },
  stuck: { en: 'Still stuck?', hi: 'अब भी अटके हैं?' },
  stuckDo: { en: 'Raise a ticket and SchoolingRoot will answer in the app.', hi: 'टिकट बनाएँ, SchoolingRoot ऐप में ही जवाब देगा।' },
  raise: { en: 'Raise a ticket', hi: 'टिकट बनाएँ' },
  back: { en: 'All guides', hi: 'सभी गाइड' },
  language: { en: 'Language', hi: 'भाषा' },
  notFound: { en: 'This guide does not exist.', hi: 'यह गाइड मौजूद नहीं है।' },
  screensInEnglish: { en: '', hi: 'ऐप की स्क्रीन अभी अंग्रेज़ी में हैं, इसलिए बटनों के नाम अंग्रेज़ी में ही लिखे गए हैं।' },
  unreviewed: {
    en: 'The Hindi version is a first translation and has not been reviewed yet.',
    hi: 'यह हिंदी अनुवाद पहला मसौदा है और अभी इसकी समीक्षा नहीं हुई है। कोई बात साफ़ न हो तो अंग्रेज़ी संस्करण देखें।',
  },
} as const satisfies Record<string, L>;
