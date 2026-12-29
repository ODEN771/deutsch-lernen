# Writing rules for the public pages and the blog

One text file per article (`blog/MM-DD.txt`) or page (`seiten/<id>.txt`). `node tools/web/bauen.mjs` turns them into HTML.
Every text exists in three languages: `=== en`, `=== de`, `=== ar`. Each version is written for its reader, not translated word by word.

## Voice
- Friendly, concrete, calm. Short sentences, short paragraphs (2–4 sentences). Address the reader as you / du / أنت.
- Say something useful in the first sentence. No "In this article we will…", no "In today's world", no "Did you know?", no conclusion that repeats the text, no exclamation-mark cheering, no "not just X but Y", few dashes, no emojis.
- German version: for learners. Use simple German at the level given in `stufe` (short main clauses at A1/A2). It is shorter (about 60 % of the English one).
- Arabic version: natural Modern Standard Arabic, not translated English. German words stay in Latin letters inside {curly brackets}. Compare with Arabic where it really helps (e.g. articles, sentence structure).
- Every German word or sentence inside the English or Arabic text goes in {curly brackets}: {die Brücke}. In the German version use no brackets.

## Facts
- Only facts you are sure of. Check anything with a number, date, price, law or current state with web search; if still unsure, leave it out. Prices and rules change: write "as of 2026" / "Stand 2026" / "حتى عام 2026" with them.
- No stereotypes. Say what is regional and what is common. Never "all Germans".
- German examples must be correct and natural. Check gender, case endings, word order, umlauts, ß.
- Never invent anything about the platform. Allowed facts are in FAKTEN.md. No reviews, user numbers, ratings, awards, teacher names or promises ("fluent in 3 months").

## File format (exact)
```
tag: 01-05                    (articles only)
stufe: A1                     (articles only: A1–C1, level of the reader)
slug_de: der-die-das-einfach-erklaert   (articles only: German URL, lowercase, ae oe ue ss, hyphens)
links: grammar, a1, beginners (2–4 page ids from the list below that really fit)
siehe: 01-28, 01-23           (articles only: 2–3 related days from plan.txt (all 366 exist))
vokabeln:                     (articles: 6–8 lines; pages: leave the whole key out)
- der Bahnhof, ¨-e | train station | محطة القطار
=== en
titel: H1, max 70 characters
seo: title for Google, max 58 characters, main search phrase first, without the site name
meta: 120–155 characters, what the reader gets
alt: what the picture shows (see picture hint), one short sentence
---
First paragraph (introduction, 2–3 sentences).

## Heading
Text with **bold** and {deutschen Wörtern}.

- list item
- list item

1. numbered item

| Head | Head |
| cell | cell |

> A tip box: one or two sentences.

[link text](page:a1) or [link text](tag:01-28)   (1–3 links inside the text, descriptive words, never "click here")

quiz: Question?
- [ ] wrong option
- [x] right option
- [ ] wrong option
! Explanation why, one or two sentences.
=== de
(same fields and structure)
=== ar
(same fields and structure)
```
- Articles: English 350–500 words, 3–4 `##` sections, one quiz. Pages: English 450–700 words, 4–6 `##` sections, one to three quizzes (question on real German, or on the exam format).
- Quizzes are in all three languages with the same German content; only the instructions change language.
- Use tables only for real tables (forms, comparisons), max 4 columns. No HTML. No images. No `###`.
- Pages may use `faq: Question?` followed by one answer paragraph (2–5 of them, at the end), only on pages where it helps.
- Titles, seo and meta are different on every page and in every language; write them for what people of that language search.

## Page ids
home, about, contact, courses, beginners, a1, a2, b1, b2, c1, c2, grammar, vocabulary, listening, reading, writing, speaking, exercises, exams, goethe, telc, oesd, pricing, faq, arabic, work, blog
