'use client';

import dynamic from 'next/dynamic';

// The syllabus editor is the largest form on the parent page and sits in a closed row on Me, so its code loads apart
// from the page's first load (the family budget, check_family_budget.py). It is still drawn on the server.
export const ChildSyllabusEditor = dynamic(() => import('../ChildSyllabusEditor').then((m) => m.ChildSyllabusEditor));

// The study priorities sit in the child's Settings view, hidden until the parent opens it, so their code also loads
// apart from the first load (the family budget; Class 10 added four subjects to the page).
export const StudyPrioritiesSection = dynamic(() => import('../StudyPrioritiesSection').then((m) => m.StudyPrioritiesSection));
