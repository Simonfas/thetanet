import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { stamp, stampText } from "../src/stamp.js";

const credit = "Billedet er redigeret på https://thetanet.dk";

async function blobOf(buffer, type) {
  return new Blob([buffer], { type });
}

test("PNG exports carry the credit text and stay readable", async () => {
  const png = await sharp({ create: { width: 4, height: 3, channels: 3, background: "#f00" } }).png().toBuffer();
  const stamped = await stamp(await blobOf(png, "image/png"));
  const bytes = Buffer.from(await stamped.arrayBuffer());
  assert.ok(bytes.includes(Buffer.from(credit, "utf8")));
  const info = await sharp(bytes).metadata();
  assert.equal(info.format, "png");
  assert.equal(info.width, 4);
  assert.equal(info.height, 3);
});

test("JPEG exports carry the credit text as a comment and stay readable", async () => {
  const jpeg = await sharp({ create: { width: 5, height: 2, channels: 3, background: "#0f0" } }).jpeg().toBuffer();
  const stamped = await stamp(await blobOf(jpeg, "image/jpeg"));
  const bytes = Buffer.from(await stamped.arrayBuffer());
  assert.equal(bytes[0], 0xff);
  assert.equal(bytes[1], 0xd8);
  assert.equal(bytes[2], 0xff);
  assert.equal(bytes[3], 0xfe);
  assert.ok(bytes.includes(Buffer.from(credit, "utf8")));
  const info = await sharp(bytes).metadata();
  assert.equal(info.format, "jpeg");
  assert.equal(info.width, 5);
});

test("the stamp text is only the credit line", () => {
  assert.equal(stampText, credit);
});
