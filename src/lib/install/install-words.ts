// Plain words for the three install pages, English and Hindi, each app called what its manifest calls it
// (public/*.webmanifest). Kept here, not in the shared message files, so the install pages stay one small slice.
export type InstallLang = 'en' | 'hi';

export const INSTALL_WORDS = {
  en: {
    install: 'Install',
    open: 'Open the app',
    openHere: 'Open on this computer',
    installedNote: 'The app is already on this phone.',
    ios: 'Tap Share, then Add to Home Screen.',
    desktop: 'To install it, open this page on your phone.',
    menu: 'Tap the browser menu (three dots), then Install app or Add to Home screen.',
    address: 'This page address',
    after: 'After installing',
    family: {
      name: 'TopperRoot',
      what: "TopperRoot is an app for parents and children. It gives your child an AI tutor, study chapters and practice, and it gives you a separate parent area. To install it on your phone, tap the big Install button below. On an iPhone, tap Share, then Add to Home Screen.",
      steps: ['Open the TopperRoot app from your home screen.', 'Sign in with the code we send to your email.', 'Add your child and start learning.'],
    },
    teacher: {
      name: 'TeacherRoot',
      what: "TeacherRoot is the school’s app for teachers. After you sign in with your own school login it shows your day, your classes and attendance, and only what a teacher may see. To install it, tap the big Install button below. On an iPhone, tap Share, then Add to Home Screen.",
      steps: ['Open the TeacherRoot app from your home screen.', 'Sign in with your own school login.', 'See your day and take attendance.'],
    },
    school: {
      name: 'SchoolingRoot',
      what: "SchoolingRoot is the school's own app for the principal and the office. It opens your dashboard, every module you use and the Ask assistant from your phone's home screen, like any other app. To install it, tap the big Install button below. On an iPhone, tap Share, then Add to Home Screen.",
      steps: ['Open the SchoolingRoot app from your home screen.', 'Sign in with your school login.', 'Your dashboard opens; tap Ask to get work done.'],
    },
  },
  hi: {
    install: 'इंस्टॉल करें',
    open: 'ऐप खोलें',
    openHere: 'इसी कंप्यूटर पर खोलें',
    installedNote: 'ऐप इस फ़ोन में पहले से है।',
    ios: 'Share दबाएँ, फिर Add to Home Screen दबाएँ।',
    desktop: 'इंस्टॉल करने के लिए यह पेज अपने फ़ोन पर खोलें।',
    menu: 'ब्राउज़र का मेन्यू (तीन बिंदु) दबाएँ, फिर Install app या Add to Home screen दबाएँ।',
    address: 'इस पेज का पता',
    after: 'इंस्टॉल के बाद',
    family: {
      name: 'TopperRoot',
      what: 'TopperRoot माता-पिता और बच्चों के लिए एक ऐप है। इसमें आपके बच्चे के लिए AI ट्यूटर, पढ़ाई के अध्याय और अभ्यास हैं, और आपके लिए एक अलग माता-पिता वाला हिस्सा है। इसे अपने फ़ोन पर इंस्टॉल करने के लिए नीचे का बड़ा इंस्टॉल बटन दबाएँ। iPhone पर Share दबाएँ, फिर Add to Home Screen दबाएँ।',
      steps: ['होम स्क्रीन से TopperRoot ऐप खोलें।', 'ईमेल पर आए कोड से साइन इन करें।', 'अपने बच्चे को जोड़ें और पढ़ाई शुरू करें।'],
    },
    teacher: {
      name: 'TeacherRoot',
      what: 'TeacherRoot शिक्षकों के लिए स्कूल का ऐप है। अपने स्कूल के लॉगिन से साइन इन करने के बाद यह आपका दिन, आपकी कक्षाएँ और हाज़िरी दिखाता है, और सिर्फ़ वही जो एक शिक्षक देख सकता है। इंस्टॉल करने के लिए नीचे बड़ा Install बटन दबाएँ। iPhone पर Share दबाएँ, फिर Add to Home Screen दबाएँ।',
      steps: ['होम स्क्रीन से TeacherRoot ऐप खोलें।', 'अपने स्कूल के लॉगिन से साइन इन करें।', 'अपना दिन देखें और हाज़िरी लें।'],
    },
    school: {
      name: 'SchoolingRoot',
      what: 'SchoolingRoot स्कूल का अपना ऐप है, प्रधानाचार्य और ऑफ़िस के लिए। इसमें आपका डैशबोर्ड, आपके सभी मॉड्यूल और Ask सहायक आपके फ़ोन की होम स्क्रीन से खुलते हैं, किसी भी दूसरे ऐप की तरह। इंस्टॉल करने के लिए नीचे बड़ा Install बटन दबाएँ। iPhone पर Share दबाएँ, फिर Add to Home Screen दबाएँ।',
      steps: ['होम स्क्रीन से SchoolingRoot ऐप खोलें।', 'अपने स्कूल के लॉगिन से साइन इन करें।', 'आपका डैशबोर्ड खुलेगा; काम करवाने के लिए Ask दबाएँ।'],
    },
  },
} as const;

