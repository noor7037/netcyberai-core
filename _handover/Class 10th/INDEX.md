# Class 10 delivery index

**Snapshot `ec12af0ac37d9d05692f60a4c369a26fc3bb0dbef9f25dff06675e21f0a78327`**, packed 2026-12-23 12:34 IST, supersedes all earlier packs (previous snapshot `ca44a720130d59469ce654ba107ba4a44c9e81aa654c72d55b258a4a71164227`).

This is a point-in-time copy of a build that is still running. The lanes continue after it was packed, so applying this folder gives a tree that matches this snapshot and not the next one. Every subject tarball carries the same line at `_snapshot/SNAPSHOT.txt`. That directory is provenance, not repo content: do not copy it in.

Built on `1dec1cdc42ab4420a7f4276ca90f4b7c79205732`.

Extract each subject tarball over the repo root, then run `node reader/scripts/index.mjs` once. `c10-shared` carries the catalog files and the documents, which belong to no single subject; it must go on before the app can resolve catalog keys.

## How much is done

| Subject | Chapters in the book | With a reader | Marks per chapter | Tarball | Files | Size |
|---|---|---|---|---|---|---|
| english | 33 | 33 | 38 lit, 38 poetry, 38-39 grammar | `c10-english.tar.gz` | 36 | 2011 KB |
| hindi | 15 | 15 | 40 | `c10-hindi.tar.gz` | 18 | 878 KB |
| sanskrit | 36 | 36 | 41 jhsk1, 40 jsab1 | `c10-sanskrit.tar.gz` | 39 | 1933 KB |
| social_science | 22 | 21 | 37 geography, 38 civics | `c10-social_science.tar.gz` | 24 | 1573 KB |
| mathematics | 14 | 14 | 38-39 | `c10-mathematics.tar.gz` | 16 | 990 KB |
| science | 13 | 13 | 37 | `c10-science.tar.gz` | 16 | 1977 KB |
| **total** | **133** | **132** | | | **189** | |

band scan --latin: bandcheck --latin: 0 hit(s) in 0 chapter(s)
band scan --function: bandcheck --function: 22 hit(s) in 15 chapter(s)

`c10-shared`: 40 files, 850 KB, sha256 `3fd8a78654c628cf713abbd5c91e573be516e7de9f304e3b076865c6249e5db6`.

`c10-handover-docs.tar.gz`: 8 files, 9512 KB, sha256 `a0b1a0745553d031a4e41ec25f11d3edb64b826f82839b827833c1832712635c`. The documents: what was built, why, and STATUS.md's chapter rows. Nothing in it goes into the repo.

## Checksums

| Tarball | sha256 |
|---|---|
| `c10-english.tar.gz` | `fa586dd4670155c29c6dc60af0e24a58d06dcb691b71616807470f644d7e74fe` |
| `c10-hindi.tar.gz` | `977d50aeda852555b4b476197b4dddc5ac69205598a20b44f04d6be95333a63f` |
| `c10-sanskrit.tar.gz` | `8db8d490f3801c29e7b582378c12097d6a781ea9238f5aeee21b0e84c3cbc84f` |
| `c10-social_science.tar.gz` | `ba68cbb3875d5274dd5c7c5e5b5bc798140dcb0ec09a06295bcda1540a63cba3` |
| `c10-mathematics.tar.gz` | `7d630a7abb8754295a927fa182edee08f136ca266add53f7bc01fa30def8ad4d` |
| `c10-science.tar.gz` | `c91d706c591d21542813237a1baf0a220b05d2b87840fa4999063cfcf84f851b` |
| `c10-shared.tar.gz` | `3fd8a78654c628cf713abbd5c91e573be516e7de9f304e3b076865c6249e5db6` |
| `c10-handover-docs.tar.gz` | `a0b1a0745553d031a4e41ec25f11d3edb64b826f82839b827833c1832712635c` |
