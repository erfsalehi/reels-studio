import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBlackdetect, parseEbur128, parseFreezedetect, sniffAudio } from "../src/lib/ffmpeg";

const EBUR128 = `[Parsed_ebur128_0 @ 0x600001] t: 9.9 TARGET:-23 LUFS M: -14.2 S: -14.1 I: -14.3 LUFS LRA: 2.1 LU
[Parsed_ebur128_0 @ 0x600001] Summary:

  Integrated loudness:
    I:         -14.1 LUFS
    Threshold: -24.3 LUFS

  Loudness range:
    LRA:         3.2 LU
    Threshold: -34.4 LUFS
    LRA low:   -16.4 LUFS
    LRA high:  -13.2 LUFS

  True peak:
    Peak:       -1.4 dBFS
`;

test("ebur128 summary: integrated loudness and true peak from the Summary block only", () => {
  assert.deepEqual(parseEbur128(EBUR128), { integrated: -14.1, truePeak: -1.4 });
  assert.deepEqual(parseEbur128("no summary here I: -5.0 LUFS"), { integrated: null, truePeak: null });
  assert.equal(parseEbur128("Summary:\n  I:  -inf LUFS\n").integrated, -Infinity);
});

test("blackdetect intervals", () => {
  const log = `[blackdetect @ 0x1] black_start:0 black_end:0.5 black_duration:0.5
frame=  30 fps=0.0
[blackdetect @ 0x1] black_start:2.1 black_end:2.6 black_duration:0.5`;
  assert.deepEqual(parseBlackdetect(log), [
    { start: 0, end: 0.5, duration: 0.5 },
    { start: 2.1, end: 2.6, duration: 0.5 },
  ]);
  assert.deepEqual(parseBlackdetect("nothing"), []);
});

test("freezedetect intervals, including one that runs to the end of the file", () => {
  const log = `[freezedetect @ 0x2] lavfi.freezedetect.freeze_start: 1.001
[freezedetect @ 0x2] lavfi.freezedetect.freeze_duration: 2.5025
[freezedetect @ 0x2] lavfi.freezedetect.freeze_end: 3.5035
[freezedetect @ 0x2] lavfi.freezedetect.freeze_start: 7.2`;
  assert.deepEqual(parseFreezedetect(log), [
    { start: 1.001, end: 3.5035, duration: 2.5025 },
    { start: 7.2, end: null, duration: null },
  ]);
});

test("sniffAudio recognises containers and treats the rest as PCM", () => {
  const b = (s: string) => new Uint8Array([...s].map((c) => c.charCodeAt(0)));
  assert.equal(sniffAudio(b("RIFF....WAVE")), ".wav");
  assert.equal(sniffAudio(b("ID3\u0004")), ".mp3");
  assert.equal(sniffAudio(new Uint8Array([0xff, 0xfb, 0x90, 0])), ".mp3");
  assert.equal(sniffAudio(b("fLaC")), ".flac");
  assert.equal(sniffAudio(b("OggS")), ".ogg");
  assert.equal(sniffAudio(new Uint8Array([1, 2, 3, 4])), null);
});
