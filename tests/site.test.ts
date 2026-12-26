import test from "node:test";
import assert from "node:assert/strict";
import { progressAt } from "../src/hooks/storyMath.ts";
import {
  activeIndexAt,
  computeChunkWindow,
  isInChunkWindow,
} from "../src/hooks/chunkWindow.ts";
import { formatBrief, mailLink } from "../src/sections/connect/brief.ts";
import { sections, services } from "../src/content/studio.ts";
import { showcases } from "../src/content/showcases.ts";
import { existsSync } from "node:fs";

test("scroll positions stay within the timeline", () => {
  assert.deepEqual(
    [-5, 0, 200, 400, 512].map((n) => progressAt(n, 400)),
    [0, 0, 0.5, 1, 1],
  );
  assert.equal(progressAt(0, 0), 0);
});
test("navigation IDs and demo frames are present", () => {
  assert.equal(new Set(sections.map((s) => s[0])).size, sections.length);
  for (const story of services) {
    assert.ok(sections.some(([id]) => id === story.id));
    assert.equal(story.steps.length, 3);
    assert.ok(isScene(story.id));
  }
});
test("enquiry avoids empty fields and encodes user text", () => {
  const text = formatBrief({
    organisation: "  ",
    description: " My app & web? #1 ",
    email: "a@example.org",
    services: ["Mobile", "Web"],
  });
  assert.equal(
    text,
    "Project enquiry — Mobile, Web\nContact: a@example.org\n\nMy app & web? #1",
  );
  assert.equal(
    new URL(mailLink("studio@example.org", text)).searchParams.get("body"),
    text,
  );
});

import {
  chapters,
  cues,
  duration,
  frameTime,
  scrollFraction,
  settled,
  offsetAt,
  timeAt,
  isScene,
  pose,
} from "../src/motion/timeline.ts";
const sampleBounds = chapters.map(({ id }, i) => ({
  top: i * 784 + 1365 * Math.max(0, Math.min(i - 1, 4)),
  travel: isScene(id) ? 1365 : 0,
}));

test("all eight chapters line up with the approved cut and slide boundaries", () => {
  assert.deepEqual(
    chapters.map((c) => c.id),
    sections.map(([id]) => id),
  );
  assert.equal(duration, 60.8);
  for (const [i, chapter] of chapters.entries()) {
    const at = sampleBounds[i];
    assert.equal(offsetAt(chapter.start, sampleBounds), at.top);
    assert.equal(offsetAt(chapter.end, sampleBounds), at.top + at.travel);
    if (i + 1 < chapters.length) {
      const next = chapters[i + 1];
      assert.ok(Math.abs(next.start - chapter.end - 1.2) < 1e-7);
      const midpoint = (chapter.end + next.start) / 2;
      const center = (at.top + at.travel + sampleBounds[i + 1].top) / 2;
      assert.ok(Math.abs(offsetAt(midpoint, sampleBounds) - center) < 1e-6);
      assert.ok(Math.abs(timeAt(center, sampleBounds) - midpoint) < 1e-6);
    }
  }
});
test("tour scrolling is monotone and reversible in every moving scene", () => {
  let last = 0;
  for (let f = 0; f <= 60.8 * 30; f++) {
    const seconds = f / 30;
    const y = offsetAt(seconds, sampleBounds);
    assert.ok(y >= last);
    last = y;
  }
  for (const { id } of chapters) {
    if (!isScene(id)) continue;
    for (let i = 0; i <= 100; i++) {
      const distance = i / 100;
      const t = frameTime(id, distance);
      assert.ok(Math.abs(scrollFraction(id, t) - distance) < 1e-6);
      assert.equal(pose(id, settled(id, t)), pose(id, t));
      assert.equal(settled(id, settled(id, t)), settled(id, t));
    }
    const [, a, b, c, d] = cues[id];
    assert.equal(settled(id, a + 0.04), a);
    assert.equal(settled(id, b - 0.04), b);
    assert.equal(settled(id, c + 0.04), c);
    assert.equal(settled(id, d - 0.04), d);
  }
});
test("each chapter has both encodings and three fallback poses", () => {
  for (const id of Object.keys(cues)) {
    for (const suffix of [".mp4", ".webm", "-0.webp", "-1.webp", "-2.webp"])
      assert.ok(existsSync("public/films/" + id + suffix));
  }
});

test("calculated chunk window preloads hero plus next section and slides with scroll", () => {
  // Initial landing at hero (0): only 0 and 1 are loaded out of 8 sections.
  assert.deepEqual(computeChunkWindow(0, 8, 1, { ahead: 1, behind: 0 }), [0, 1]);
  assert.deepEqual(computeChunkWindow(0, 8, 1, { ahead: 1, behind: 1 }), [0, 1]);
  // Scrolling down at section 2: keeps 1 (boundary), loads 2 (current) and 3 (next).
  assert.deepEqual(computeChunkWindow(2, 8, 1, { ahead: 1, behind: 1 }), [1, 3]);
  // Scrolling up at section 4: preloads 3 ahead, keeps 5 behind.
  assert.deepEqual(computeChunkWindow(4, 8, -1, { ahead: 1, behind: 1 }), [3, 5]);
  // Clamps cleanly at the end of the page.
  assert.deepEqual(computeChunkWindow(7, 8, 1, { ahead: 1, behind: 1 }), [6, 7]);
  // Empty section list.
  assert.deepEqual(computeChunkWindow(0, 0, 1), [0, -1]);

  // Membership checks.
  const win = computeChunkWindow(0, 5, 1, { ahead: 1, behind: 0 });
  assert.equal(isInChunkWindow(0, win), true);
  assert.equal(isInChunkWindow(1, win), true);
  assert.equal(isInChunkWindow(2, win), false);
  assert.equal(isInChunkWindow(4, win), false);
});

test("activeIndexAt resolves section index from cached bounds", () => {
  const bounds = [
    { top: 0, bottom: 700 },
    { top: 700, bottom: 2500 },
    { top: 2500, bottom: 4300 },
    { top: 4300, bottom: 5000 },
  ];
  assert.equal(activeIndexAt(0, 800, 72, 4200, bounds), 0);
  assert.equal(activeIndexAt(400, 800, 72, 4200, bounds), 1);
  assert.equal(activeIndexAt(2200, 800, 72, 4200, bounds), 2);
  assert.equal(activeIndexAt(4199, 800, 72, 4200, bounds), 3);
});

test("all scroll showcase images exist and each section uses a distinct animation", () => {
  const variants = new Set<string>();
  for (const id of Object.keys(cues) as (keyof typeof cues)[]) {
    const config = showcases[id];
    assert.ok(config, `Missing showcase for ${id}`);
    variants.add(config.variant);
    assert.equal(config.items.length, 4);
    for (const item of config.items) {
      const diskPath = "public/" + item.src.replace(/^\.\//, "");
      assert.ok(existsSync(diskPath), `Missing image ${diskPath}`);
    }
  }
  assert.equal(variants.size, 4);
});
