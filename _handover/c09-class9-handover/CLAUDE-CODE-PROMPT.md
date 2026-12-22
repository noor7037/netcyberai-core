Apply this handover folder to the netcyberai-core repo.

Context: Class 9 does not appear in the Family app because none of the six `reader/content/c09/<subject>/` folders has a
`book.json`, and `reader/scripts/index.mjs` only registers a book for a folder that has one. This folder adds the six.

1. Confirm you are on `main` at commit `e10febb9`. If not, check out `e10febb9` first.
2. Create a branch: `git checkout -b feat/c09-books`
3. Apply the patch from the repo root: `git apply 0001-c09-class9.patch`
   If the patch fails to apply, do not force it. Copy the files from `files/` into the repo root instead, preserving
   paths, and tell me which files the patch rejected.
4. Run `node reader/scripts/index.mjs`. It must print six `c9/...` lines and end with `books.json: 29 book(s)`. It
   regenerates `index.json`, `search.json` and `reader/content/books.json`, and it must run before committing.
5. Run `node reader/scripts/check_books.mjs`. It will report 8 problems in
   `reader/content/c09/mathematics/u.c09.mathematics.iemh1.ch02.json` and
   `reader/content/c09/science/u.c09.science.iesc1.ch11.json`, all of them lab ids the reader uses and the definition
   does not declare. That is expected and is not yours to fix in this change. Report any problem that is not one of
   those two files.
6. Commit with the message "Class 9: register the six books", push the branch, and open the PR using `PR_BODY.md`.

Do not modify any file outside `reader/content/c09/` and `labs/defs/c09/`. If something fails in a way this prompt does
not describe, stop and report it rather than editing content to make it pass.
