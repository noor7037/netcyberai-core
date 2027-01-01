import type { BlogPost } from '../contract';

export const feeRecoverySequenceD3ToD7Playbook: BlogPost = {
  slug: 'fee-recovery-sequence-d3-to-d7-playbook',
  title: 'School Fee Reminders: A Three-Message Plan',
  description:
    'When to remind parents about school fees, what each of the three messages should say, and when a person should call instead. With wording you can copy today.',
  publishedOn: '2026-09-16',
  answerFirst:
    'Remind each family three times and then stop: three days before the due date, on the due date and seven days after. Each message names the amount, the date and how to pay, in a calm tone. If the fee is still unpaid after the third message, a person should call, because another message will not help.',
  body: [
    {
      type: 'paragraph',
      text: 'This post is about the plan, not about results. We have no measured result from a school to share yet, so we do not quote one. What follows is why there are three messages, what each one should say and where a person takes over.',
    },
    {
      type: 'heading',
      text: 'Three days before: a heads-up',
    },
    {
      type: 'paragraph',
      text: 'Three days before a fee is due, a parent gets a short message stating the amount and a UPI payment link. The tone here should be entirely neutral — this is a heads-up, not a warning. Nothing about a fee reminder this early should read as urgent, because it is not yet urgent.',
    },
    {
      type: 'heading',
      text: 'On the due date: the same link again',
    },
    {
      type: 'paragraph',
      text: 'On the due date itself, the same payment link goes out again. This is deliberate repetition, not a new message with new wording — a parent who intends to pay that day should be able to do it in one tap without hunting for a link they saw three days earlier.',
    },
    {
      type: 'paragraph',
      text: 'You can use this wording: “Dear parent, the school fee of Rs ___ is due today. You can pay here: ___. If you have already paid, please ignore this message. Thank you.”',
    },
    {
      type: 'heading',
      text: 'Seven days after: one last message, then a call',
    },
    {
      type: 'paragraph',
      text: 'A week later, if the fee is still unpaid, one more message goes out. Keep threats and penalty words out of it. Most late payments are not refusals: the parent missed the first two messages, or is waiting for a salary.',
    },
    {
      type: 'paragraph',
      text: 'After that, the office calls. Automation gives you three well-timed messages and then hands over to a person. A system that keeps messaging after this point becomes noise, and parents learn to ignore every later reminder too.',
    },
    {
      type: 'list',
      items: [
        'Three days before: a neutral heads-up with the amount and a UPI link.',
        'Due date: the same link, so paying is one tap.',
        'Seven days after: one polite reminder, with no penalty words.',
        'After that: a call from the office, with a note of what the family said.',
      ],
    },
    {
      type: 'heading',
      text: 'What determines whether a fee shows as paid',
    },
    {
      type: 'paragraph',
      text: 'None of this sequence should ever set a fee’s status directly. The status should always be computed from actual recorded payments against the amount due — a reminder being sent, a payment page being opened, or a link being clicked should never move a fee into "paid." This is covered in more depth in [our guide to automating WhatsApp fee reminders with UPI](/blog/automate-school-fee-reminders-whatsapp-upi-india), and in the underlying [fee recovery feature](/features/whatsapp-fee-recovery-upi) itself.',
    },
    {
      type: 'heading',
      text: 'Adapting the sequence without breaking it',
    },
    {
      type: 'paragraph',
      text: 'A school may want different days for its own calendar. What should not change is the shape: a small, fixed number of messages, a calm tone throughout, and a clear point where the messages stop and a person takes over. If your school is also tracking compliance with a state fee-hike rule alongside collection itself, see our [Haryana Form 6 compliance guide](/blog/haryana-form-6-fee-hike-compliance-guide), which covers a related but separate part of the same fee cycle.',
    },
  ],
  faqs: [
    {
      question: 'Why three messages, and not more?',
      answer:
        'Three covers the moments that matter: before the due date, on it and a week after. A daily message gets muted.',
    },
    {
      question: 'Should the tone change if a fee is very overdue?',
      answer:
        'The automated messages should stay non-punitive throughout. Once a real escalation is warranted, that should happen through a human conversation, not a harsher automated message.',
    },
    {
      question: 'Does this sequence work the same way for every fee type?',
      answer:
        'The shape works generally, but a school may reasonably want different timing for, say, an annual fee versus a monthly transport fee. What should stay the same is a small number of messages and a person at the end.',
    },
    {
      question: 'What happens to the sequence if a parent already paid in cash?',
      answer:
        'The sequence should stop as soon as a real payment is recorded against that fee, regardless of channel — the trigger is the payment record, not which stage the sequence happened to be at.',
    },
  ],
  sources: [],
  caseStudy: null,
};
