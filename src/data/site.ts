// Everything personal lives here. Empty values are simply not shown on the site.
export const site = {
  name: 'Ayoub Nasr',
  tagline: 'Undergraduate, American University of Beirut',
  email: '',      // TODO: public contact email
  github: '',     // TODO: https://github.com/<username>
  linkedin: '',   // TODO: LinkedIn URL
  cv: '/cv.pdf',  // TODO: put your CV at public/cv.pdf
};

export const research = [
  // TODO: write a summary for each entry (shown only when non-empty) and add repo/links.
  { title: 'AUB Undergraduate Research Volunteer Program, 2025–2026', meta: 'With Prof. Sophie Moufawad and Prof. Nabil Nassif', summary: '', url: '' },
  { title: 'A two-phase study of Burgers’ equation', meta: 'Repository: pinns-burgers-structure-study', summary: '', url: '' }, // TODO url
  { title: 'Self-implemented SVD for POD/DMD reduced-order modeling of 1D Burgers', meta: '', summary: '', url: '' },
];

export const projects = [
  // TODO: add a url to each; ask before adding other projects.
  { title: 'CampusLink', blurb: 'A website built with React and Node.js.', url: '' },
  { title: 'Browser game', blurb: 'A game built in Godot and played in the browser.', url: '' }, // TODO real title
  { title: 'Final-year project', blurb: 'Testbeds for distributed quantum computing.', url: '' },
  { title: 'CanSat 2027', blurb: 'Our team’s entry in the CanSat World Contest 2027.', url: '' },
];

// Synthesis outline. Set status per entry; give an entry a `slug` once its file exists
// in src/content/synthesis/ (its page status then overrides the one here).
export const outline = [
  { group: 'Chronology', items: [{ title: 'A chronology of the field', status: 'planned', slug: '' }] },
  { group: 'Three failure modes', items: [
    { title: 'Approximation', status: 'planned', slug: '' },
    { title: 'Optimization', status: 'planned', slug: '' },
    { title: 'Selection', status: 'planned', slug: '' } ] },
  { group: 'Three lenses of analysis', items: [
    { title: 'Loss landscape geometry', status: 'planned', slug: '' },
    { title: 'Function-space inductive bias', status: 'planned', slug: '' },
    { title: 'Approximation-theoretic capacity', status: 'planned', slug: '' } ] },
  { group: 'Three learning paradigms', items: [
    { title: 'Empirical risk minimization', status: 'planned', slug: '' },
    { title: 'Physics-informed neural networks', status: 'planned', slug: '' },
    { title: 'Operator learning', status: 'planned', slug: '' } ] },
];
