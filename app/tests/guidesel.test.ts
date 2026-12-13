// One note is picked at a time, so Delete takes the one that is shown picked (#732)
import { expect, it } from "vitest";
import { pickDimension, pickedDimension } from "../src/dimsel";
import { pickGuide, pickedGuide } from "../src/guidesel";

it("picking a guide lets go of a dimension, and the other way round", () => {
  pickDimension(4);
  pickGuide(7);
  expect([pickedDimension(), pickedGuide()]).toEqual([null, 7]);
  pickDimension(4);
  expect([pickedDimension(), pickedGuide()]).toEqual([4, null]);
  pickGuide(null);
  expect(pickedDimension()).toBe(4);
});
