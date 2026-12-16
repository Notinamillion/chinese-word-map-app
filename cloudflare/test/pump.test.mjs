import test from 'node:test';
import assert from 'node:assert/strict';
import { pickSentence, unknownWords } from '../src/pump.js';

// [id, zh, en, tokens]; tokens are [word, pinyin, meaning] or punctuation strings.
const sent = (id, words) => [id, words.join(''), '', words.map((w) => [w, '', ''])];
const status = new Map([['我', 'known'], ['喜欢', 'known'], ['他', 'known'], ['吃', 'learning'], ['汤姆', 'ignored']]);

test('learning words count half, known/ignored and the target count nothing', () => {
  assert.equal(unknownWords(sent(1, ['汤姆', '喜欢', '吃', '苹果']), '苹果', status), 0.5);
  assert.equal(unknownWords(sent(1, ['我', '买', '了', '苹果']), '苹果', status), 2);
});

test('picks the sentence with the fewest unknown words, then a sensible length', () => {
  const hard = sent(1, ['他', '昨天', '在', '超市', '买', '了', '苹果']);
  const easy = sent(2, ['我', '喜欢', '吃', '苹果', '和', '他', '喜欢']);
  const tooShort = sent(3, ['买', '苹果']); // 1 unknown + too short: loses to 1.5 unknown at a good length
  const [s, unknown] = pickSentence([hard, tooShort, easy], '苹果', status, new Set());
  assert.equal(s[0], 2);
  assert.equal(unknown, 1.5);
  assert.equal(pickSentence([hard, easy], '苹果', status, new Set([2]))[0][0], 1, 'seen sentences are skipped');
  assert.deepEqual(pickSentence([], '苹果', status, new Set()), [null, Infinity]);
});
