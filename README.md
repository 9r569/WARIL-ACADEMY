# WARIL ACADEMY

**One Language. Every Technology.**

WARIL Academy is the learning and technical documentation space for the WARIL Language project.

## Website

- Homepage: https://9r569.github.io/WARIL-ACADEMY/
- Repository: https://github.com/9r569/WARIL-ACADEMY

## Current website structure

- Responsive documentation layout with desktop module navigation and mobile drawer.
- Twenty-three module entries, each with a dedicated URL using `module.html?id=<module-id>`.
- Module catalogue stored in `assets/data/modules.json`.
- Client-side search across module titles and descriptions (Ctrl/Cmd + K).
- Light-only visual system: white surfaces, turquoise and pink accents, black text.
- Accessible landmarks, skip link, keyboard-operable search and reduced-motion support.
- Static HTML, CSS and Vanilla JavaScript; no backend or database.

## Important documentation accuracy rule

The module pages provide a navigable documentation structure. Their section framework is a content foundation, not a substitute for the approved WARIL master specification. Populate normative syntax, architecture diagrams, API behavior, examples and test evidence only from approved source material.

An approved design is not the same as an implemented feature. Implementation is not the same as successful testing. Every technical claim must carry an accurate status.

The homepage's language examples and explanations are illustrative unless explicitly identified as implemented and verified. This website does not provide an executable WARIL compiler or runtime.

## Project structure

```text
WARIL-ACADEMY/
├── index.html
├── module.html
├── README.md
└── assets/
    ├── data/
    │   └── modules.json
    ├── css/
    │   └── styles.css
    ├── js/
    │   └── app.js
    └── images/
        └── waril-academy-logo.svg
```

## Run locally

Open `index.html` through a local static web server so the browser can fetch `assets/data/modules.json`. For example, use the Live Server feature in a code editor.

## Design tokens

- White background: `#FFFFFF`
- Turquoise accent: `#08D9D6`
- Pink accent: `#F22E63`
- Black text: `#000000`
- Manrope interface font
- JetBrains Mono for technical notation

## Deployment

A GitHub Actions workflow is configured to publish the repository to GitHub Pages when changes are pushed to `main`. The actual Pages deployment must be checked in the repository's Actions and Pages settings.

## License

License to be determined by the project owner.
