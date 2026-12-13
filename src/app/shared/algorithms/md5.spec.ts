import { hex, leadingZeros, md5, md5Block, md5FirstWord } from './md5';

function digest(text: string) {
  const bytes = new TextEncoder().encode(text);
  const state = new Int32Array(4);
  md5(bytes, bytes.length, state);
  return hex(state);
}

describe('MD5', () => {
  // The test suite of RFC 1321.
  it.each([
    ['', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['a', '0cc175b9c0f1b6a831c399e269772661'],
    ['abc', '900150983cd24fb0d6963f7d28e17f72'],
    ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
    ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
    [
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
      'd174ab98d277d9f5a5611c2c9f419d9f',
    ],
    ['1234567890'.repeat(8), '57edf4a22be3c955ac49da2e2107b67a'],
  ])('hashes %j', (text, expected) => {
    expect(digest(text)).toBe(expected);
  });

  // Where the padding spills into another block. Expected values from Node's `crypto`.
  it.each([
    [55, 'ef1772b6dff9a122358552954ad0df65'],
    [56, '3b0c8ac703f828b04c6c197006d17218'],
    [64, '014842d480b571495a4a0363793f7367'],
  ])('hashes %i bytes', (length, expected) => {
    expect(digest('a'.repeat(length))).toBe(expected);
  });

  it('carries on from the blocks already mixed in', () => {
    const bytes = new TextEncoder().encode('abcdefg'.repeat(30));
    const mixed = new Int32Array(4);
    md5Block(bytes, 0, mixed);
    md5Block(bytes, 64, mixed);
    for (const length of [128, 150, 184, 192, 210]) {
      const state = mixed.slice();
      md5(bytes, length, state, 128);
      expect(hex(state)).toBe(digest('abcdefg'.repeat(30).slice(0, length)));
    }
  });

  it.each([
    ['', 0],
    ['a', 1],
  ])('counts the leading zeros of the digest of %j', (text, zeros) => {
    const state = new Int32Array(4);
    md5(new TextEncoder().encode(text), text.length, state);
    expect(leadingZeros(state)).toBe(zeros);
  });

  it('gives the same first word without the last steps, for any one-block message', () => {
    const words = new Int32Array(16);
    const bytes = new Uint8Array(words.buffer);
    const state = new Int32Array(4);
    for (let length = 0; length <= 55; length++) {
      words.fill(0);
      for (let i = 0; i < length; i++) bytes[i] = (i * 37 + length * 11) % 256;
      bytes[length] = 0x80;
      words[14] = length * 8;
      md5(bytes, length, state);
      expect(md5FirstWord(words)).toBe(state[0]);
    }
  });
});
