---
title: "Article template"
summary: "Copy this file to start a new article. Not published while draft is true."
updated: 2026-11-28
status: "in progress"
draft: true
references:
  - "Author, A. (Year). Title of the paper. Venue."
  - "Author, B. (Year). Title of the book. Publisher."
---

Inline math goes between single dollar signs, like $e^{i\pi} + 1 = 0$. Display math uses double dollar signs:

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

Cite by number with a link to the reference list: [[1]](#ref-1).

Figures: put the image in `public/figures/` and use

<figure>
  <img src="/figures/example.png" alt="Describe the figure for screen readers" />
  <figcaption>Caption text.</figcaption>
</figure>

Then set `draft: false`, set `status`, and add the entry's `slug` (the file name without `.md`) in `src/data/site.ts`.
