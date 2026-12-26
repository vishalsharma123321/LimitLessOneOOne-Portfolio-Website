# LimitLessOneOOne

A responsive, client-only portfolio built with React 19, strict TypeScript, Vite, Inter Variable and Lucide. All fonts, artwork and motion files are local.

## Development

Use Node 24 LTS and run the following commands from the directory containing package.json.

    npm ci
    npm run dev

Open the address printed by Vite. Run npm test for automated tests, npm run typecheck for TypeScript, npm run format for Prettier, npm run build for a production build and npm run preview to check that build. Publish dist as a static site. For Render, select Static Site with the build command npm ci && npm run build and the publish directory dist.

## Walkthrough

Choose Concept preview in the header or the round play button on a phone. Start at the top to watch the full 60.8 seconds. The tour operates the page itself. It starts at the current chapter and resumes a paused hold. From the end it replays from the top. Wheel, touch, keyboard navigation or interacting with content stops playback. Normal scrolling works in both directions. Each product has three stage buttons. With reduced motion or a very short viewport the chapter controls switch between stills. The Casa Mar clip can also be played explicitly.

## Project map

- src/App.tsx composes the eight chapters. src/content/studio.ts defines section names, product descriptions and concept projects.
- src/motion/timeline.ts holds the timing of the cut, chapter positions, bidirectional mapping of scroll distances to seconds and pause points outside blended frames.
- src/motion/useWalkthrough.ts runs the optional tour with native scrolling. src/motion/useFilm.ts seeks one chapter at a time and uses continuous playback during the tour.
- src/sections/services/Film.tsx places controls over four short, silent product films. The service artwork and demonstration text are rendered into the films. Titles, descriptions and controls are also available as accessible HTML. Portrait screens use live headings and captions with product-specific cropping.
- public/films holds an MP4 and a WebM alternative per product, plus three stills. Only a supported encoding is needed per chapter. Use short keyframe intervals and a fast-start file layout when replacing videos. Update cue points, controls and stills together. After changing artwork check the portrait crop settings and the location of interactive buttons in film.css.
- public/media holds the project and team imagery. src/sections/portfolio contains the staggered gallery, project dialogs and About. Origin and Connect share a responsive canvas. The interactive controls and form use src/motion/followPointer.ts and src/styles/interaction.css.
- tests/site.test.ts verifies the motion timeline, chapter transitions, media, navigation and enquiry data. Test a desktop at 1536 by 864 and a phone at 390 by 844 when updating the scenes.

## Enquiries and publishing

The form creates a local brief for review, copying or downloading. It does not store or send any details. To offer a mail app link, copy .env.example to .env.local, set VITE_CONTACT_EMAIL to a confirmed public inbox and rebuild. This setting is public. Keep credentials out of the frontend.

The projects, logos, product demonstrations and team image are placeholders. Replace these with authorised material before public launch. The example order and booking controls only advance the demonstration. No order, booking or payment is made.
