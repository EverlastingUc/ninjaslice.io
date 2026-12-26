import test from "node:test";
import assert from "node:assert/strict";
import { chapters, storyChapter } from "../bot/story.mjs";
test("story chapters unlock only at their win thresholds", () => {
  assert.equal(chapters.length, 12);
  for (const [index, chapter] of chapters.entries()) {
    assert.equal(storyChapter(index + 1, chapter.wins), chapter);
    if (chapter.wins)
      assert.equal(storyChapter(index + 1, chapter.wins - 1), null);
  }
  assert.equal(storyChapter(0, 100), null);
  assert.equal(storyChapter(13, 100), null);
});
