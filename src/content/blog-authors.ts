import { contactEmail, productName } from '@/lib/site-config';

// Who signs a guide. The one place to change it: to sign with a real person, add them here (kind 'person', their true
// role and one true line about them) and set `author: '<id>'` in a post, or make them DEFAULT_AUTHOR for every post that
// names nobody. Never an invented person, photo or qualification.
export interface BlogAuthor {
  kind: 'team' | 'person';
  name: string;
  role: string;
  roleHi: string;
  about: string;
  aboutHi: string;
  // A public profile page of the person, if they have one.
  url?: string;
}

export const DEFAULT_AUTHOR = 'team';

export const blogAuthors: Readonly<Record<string, BlogAuthor>> = {
  team: {
    kind: 'team',
    name: `${productName} team`,
    role: 'Writes and checks these guides',
    roleHi: 'ये गाइड लिखती और जाँचती है',
    about: `We build ${productName} for Indian schools. For each new guide we open the official page first and note the day we read it. Found a mistake, or a rule that has changed? Write to ${contactEmail} and we will correct it.`,
    aboutHi: `हम भारतीय स्कूलों के लिए ${productName} बनाते हैं। हर नई गाइड के लिए हम पहले सरकारी या बोर्ड का पेज खोलते हैं और पढ़ने की तारीख लिखते हैं। कोई गलती या बदला हुआ नियम दिखे, तो ${contactEmail} पर लिखें, हम सुधार देंगे।`,
  },
};

export function authorOf(id: string | undefined): BlogAuthor {
  return blogAuthors[id ?? DEFAULT_AUTHOR] ?? blogAuthors[DEFAULT_AUTHOR];
}
