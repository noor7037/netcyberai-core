import { Container } from '@/components/ui/Container';
import { companyAddress, companyName, contactEmail, productName } from '@/lib/site-config';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

const LAST_UPDATED = '1 January 2027';

export const metadata = buildMetadata(pageMeta.privacy);

export default function PrivacyPage() {
  return (
    <Container reading className="flex flex-col gap-10 py-12">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-sapphire sm:text-3xl">Privacy Policy</h1>
        <p className="text-lg text-slate">
          This policy explains what {productName} collects on this website, what the school platform
          and TopperRoot hold about a child, a parent and a member of staff, where AI is used, how
          long things are kept, and a parent&rsquo;s rights under India&rsquo;s DPDP Act.
        </p>
        <p className="text-sm text-slate/70">Last updated {LAST_UPDATED}.</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">1. Who we are</h2>
        <p className="text-base leading-relaxed text-slate">
          {productName} is a product of {companyName} ({companyAddress}), which operates this website and,
          for schools that engage us, the {productName} school platform. For queries about this policy, contact{' '}
          <a href={`mailto:${contactEmail}`} className="underline">
            {contactEmail}
          </a>
          .
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">2. What this website collects today</h2>
        <p className="text-base leading-relaxed text-slate">
          This website does not use third-party analytics or advertising cookies, and browsing it
          does not require an account. We count page visits without cookies and without identifying
          anyone, and never inside the school or family apps. When you submit an enquiry form (Book a
          demo, Contact, a callback or a price request), we store what you type: your name, phone
          number, whether you are a school, a parent or someone else, your school and its city if we
          asked for it, and any optional details such as email, school size or message. We use it only to reply to your enquiry and to spot repeat requests
          from the same number. It is stored in our own database in India and is not sold. To have
          an enquiry deleted, email us at the address above. If you message us on WhatsApp using a
          link on this site, WhatsApp processes that conversation under its own privacy terms, and
          we receive and respond to what you send us.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">3. What the school platform holds</h2>
        <p className="text-base leading-relaxed text-slate">
          A school that uses {productName} decides which parts it uses and what it records. Depending on
          that, the platform holds:
        </p>
        <ul className="list-disc pl-5 text-base leading-relaxed text-slate">
          <li>
            About a student: name, class, roll number, date of birth, gender, RTE admission, attendance, homework, marks, pictures
            of answer sheets, fee records, and documents the school uploads.
          </li>
          <li>
            About a parent or guardian: name, phone number, email, relationship to the student, the
            consents they gave, and their messages and replies to the school.
          </li>
          <li>
            About staff: name, role, contact details, the classes they teach, attendance and leave.
          </li>
        </ul>
        <p className="text-base leading-relaxed text-slate">
          These are the school&rsquo;s records. We use them to run the service for that school, and one
          school cannot see another&rsquo;s.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">4. What TopperRoot holds</h2>
        <p className="text-base leading-relaxed text-slate">
          TopperRoot is our study app for families. A parent opens the account and agrees before a child
          uses it. It holds:
        </p>
        <ul className="list-disc pl-5 text-base leading-relaxed text-slate">
          <li>
            The parent&rsquo;s email address and the consents they gave.
          </li>
          <li>
            The child&rsquo;s first name, class, board, language and state.
          </li>
          <li>
            The child&rsquo;s answers, the questions they ask the tutor, and their progress.
          </li>
          <li>
            If the parent links the child&rsquo;s school: what the school shares for that child, such as
            attendance, homework, results, fees and notices.
          </li>
        </ul>
        <p className="text-base leading-relaxed text-slate">
          TopperRoot does not ask for a child&rsquo;s surname, phone number, Aadhaar number or a picture of
          the child.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">5. Children&rsquo;s personal data</h2>
        <p className="text-base leading-relaxed text-slate">
          Most of the data on the school platform is about children. A student record becomes active only
          when the consent of a parent or lawful guardian is recorded. Importing a list of students is not
          consent: those records wait until it is recorded.
        </p>
        <p className="text-base leading-relaxed text-slate">
          The platform can show school staff which children may need help. It works this out from
          attendance, homework, marks and parents&rsquo; replies. Only staff of that school see it, and
          a person decides what to do. We show children no advertising, we do not sell their data,
          and we do not follow them on other websites or apps. Focus Lock, in section 7, is a separate app
          that a parent chooses to install.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">6. Where AI is used</h2>
        <ul className="list-disc pl-5 text-base leading-relaxed text-slate">
          <li>
            In TopperRoot, AI explains lessons, answers the child&rsquo;s questions and checks practice. A
            child&rsquo;s name, the parent&rsquo;s email and ID numbers are removed from typed words before
            they are sent. A photo, a file or the child&rsquo;s voice is sent as it is.
          </li>
          <li>
            In a school, AI can read answer sheets and draft the marks. The pictures of the pages are
            sent, and these can show the name and roll number the child wrote. A teacher checks and approves
            the marks before they count.
          </li>
          <li>
            In a school, AI can also draft text for staff, such as a lesson plan or a reply to a parent.
            A person reads it before it is used.
          </li>
        </ul>
        <p className="text-base leading-relaxed text-slate">
          AI is run for us by outside services, and some of them may process data outside India. TopperRoot
          shows the ones behind its main features on its{' '}
          <a href="/family/about-ai" className="underline">
            How the AI works
          </a>{' '}
          page; to ask about any other, write to the address in section 1. AI can be wrong.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">7. Focus Lock (SchoolingRoot Focus app)</h2>
        <p className="text-base leading-relaxed text-slate">
          SchoolingRoot Focus is a separate Android app for parents. A parent chooses entertainment
          apps and study times, and the app keeps those apps closed in those times until the
          child&rsquo;s study for the day is done. It is for a parent to use on a phone their own
          child uses. It runs with a visible &ldquo;Focus Lock is on&rdquo; notification and is
          not hidden. Its children&rsquo;s data is handled under the terms of this page, including
          the DPDP Act terms in sections 5 and 9.
        </p>
        <h3 className="text-base font-semibold text-slate">What the app reads on the phone</h3>
        <p className="text-base leading-relaxed text-slate">
          With the parent&rsquo;s permission (usage access and display over other apps, both
          switched on by the parent in Android Settings), the app reads which app is in front, so
          it can show a &ldquo;Study first&rdquo; screen over a locked app. This stays on the
          phone. Which apps are opened, and when, is never sent to us or to anyone, and the list
          of apps the parent chose from is not sent either. The app does not use the Accessibility
          service and is not a device administrator.
        </p>
        <h3 className="text-base font-semibold text-slate">What is sent to our server</h3>
        <ul className="list-disc pl-5 text-sm text-slate">
          <li>
            The phone reads from our server whether today&rsquo;s study is done and the titles of
            what is still pending, so the block screen can show them.
          </li>
          <li>
            About every 30 minutes while the lock is on, the phone sends three facts and nothing
            else: the lock is on, its permissions are on, and the phone&rsquo;s clock was changed.
            We use them only to tell the parent in the parent area when the lock has stopped or
            been tampered with.
          </li>
          <li>
            A random id made on the phone identifies it to us, and we keep only a keyed hash of
            it.
          </li>
        </ul>
        <h3 className="text-base font-semibold text-slate">The parent PIN</h3>
        <p className="text-base leading-relaxed text-slate">
          The parent PIN is checked once against our server when the parent sets the app up. The
          phone then keeps it only as a salted hash and never shows it.
        </p>
        <h3 className="text-base font-semibold text-slate">
          No advertising, no selling, and how to delete
        </h3>
        <p className="text-base leading-relaxed text-slate">
          The app shows no advertising and we do not sell data. To delete what we hold for a
          phone, a parent removes the phone in the Focus Lock part of the parent area of the
          TopperRoot, or uninstalls SchoolingRoot Focus, which removes everything it
          keeps on the phone. A parent can also ask us to delete data at the address in section
          1.
        </p>
      </section>

      <section id="delete-account" className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">Deleting a TopperRoot account</h2>
        <p className="text-base leading-relaxed text-slate">
          In TopperRoot, open the parent area with the parent PIN and tap Delete the
          account. This deletes the account, every child, every answer and all progress, for good.
          A parent can also ask us by email at the address in section 1; we delete the account and
          its data and reply when it is done. Uninstalling SchoolingRoot Focus removes everything it
          keeps on the phone.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">8. Purpose limitation and consent</h2>
        <p className="text-base leading-relaxed text-slate">
          Each category of communication — daily updates, weekly summaries, recognition
          messages, fee reminders — is treated as a separately consentable purpose, defaulting
          to off until a parent or guardian has agreed to it, and withdrawable independently of the
          others at any time.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">9. Your rights and complaints</h2>
        <p className="text-base leading-relaxed text-slate">
          Subject to the DPDP Act and its rules, you may request access to, correction of, or
          erasure of personal data we hold about you or your child, and you may withdraw consent
          previously given, at any time and as easily as it was given. To exercise any of these
          rights, contact{' '}
          <a href={`mailto:${contactEmail}`} className="underline">
            {contactEmail}
          </a>
          .
        </p>
        <p className="text-base leading-relaxed text-slate">
          For a record that a school keeps, you can also ask the school, which can correct it directly. To
          complain about how personal data was handled, write to the same address with the word
          &ldquo;Privacy&rdquo; in the subject. If our answer does not settle it, the Act lets you take
          the complaint to the Data Protection Board of India.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">10. Where data is stored</h2>
        <p className="text-base leading-relaxed text-slate">
          Our database is in Mumbai, India. The outside services we use to run AI, send messages and serve
          the site may process data in other countries. See{' '}
          <a href="/security/data-ownership" className="underline">
            Data Ownership &amp; Security
          </a>{' '}
          for how each school&rsquo;s data is kept apart and how a school downloads its records.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">11. How long we keep it</h2>
        <ul className="list-disc pl-5 text-base leading-relaxed text-slate">
          <li>
            TopperRoot tutor chats, and the photos and files attached to them: 90 days. A parent can clear
            them sooner. Short summaries and the child&rsquo;s progress stay until the account is deleted.
          </li>
          <li>
            Voice recordings and homework photos in TopperRoot: read once and not kept.
          </li>
          <li>
            Pictures of answer sheets: 45 days after the result, unless the school chooses between 30 and
            365 days. The marks stay as the school&rsquo;s record.
          </li>
          <li>
            Other school records: for as long as the school uses the platform, or as the law requires.
          </li>
          <li>
            Enquiries from this website: until you ask us to delete them.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">12. Changes to this policy</h2>
        <p className="text-base leading-relaxed text-slate">
          We update this page when the product changes, and change the &ldquo;last updated&rdquo; date
          above when we do.
        </p>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.privacy)) }}
      />
    </Container>
  );
}
