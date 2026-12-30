# Class 11 Accountancy (branch claude/c11-accountancy)

## Chapters done
- keac1 ch01 Introduction to Accounting: 8 topics, 8 labs, 20 test items. Chapters 2-9 not started.

## New templates
- shopbook: books of a small business. Modes: record (decide what goes in the book, work out the amount), place (put figures in statement boxes, then find profit and claim), post (choose what goes up or down; nothing posts until assets - liabilities = owner's claim).
- billdesk: build a bill with trade discount, optional GST and cash discount that depends on the day of payment.
- unitcost: one set of figures for financial, cost and management accounting; unit cost against output; plans compared by forecast.
- reportfix: repair two reports fault by fault until they can be compared fairly.

## Labs
- Sorting or matching: who-asks (match) and first-month (place, then two worked-out answers) = 2 of 8.
- The three starting labs (shop-profit, terms, drawings) were replaced: they needed trading accounts or debit and credit, which come later.

## Gaps against CBSE
- Incomplete records (statement of affairs method) is in the CBSE 2026-27 syllabus, Unit 3, but a text search of keac201 and keac202 does not find it. It needs a decision.
- Part C project work and computerised accounting are not covered.

## For the lead
- check_books allows a catalogue key once per book. CBSE has 3 catalogue rows for 9 chapters, so book.json links only chapters 1, 3 and 8. The others need more catalogue rows or a changed rule.
- labs/index.json, labs/catalogue.json and reader/content/books.json need a rebuild: 4 templates and 1 book are new.

## Doubts
- Hindi for expenditure (ख़र्च; पूँजीगत / आगमगत ख़र्च) and gain (अभिलाभ) was not checked against the Hindi NCERT book.
- Chapter 3 onwards needs a new template for compound debit and credit entries; the existing ledger template posts single entries only.
