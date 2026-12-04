import test from 'node:test';
import assert from 'node:assert/strict';
import { debounce } from './debounce';

test('debounce coalesces rapid calls and invokes once with latest arguments after delay', async () => {
  const calls: string[] = [];
  const fn = debounce((value: string) => {
    calls.push(value);
  }, 40);

  fn('ا');
  fn('ال');
  fn('الرحمن');

  assert.equal(calls.length, 0);

  await new Promise((resolve) => setTimeout(resolve, 70));
  assert.deepEqual(calls, ['الرحمن']);
});

test('debounce.cancel prevents pending invocation', async () => {
  let called = false;
  const fn = debounce(() => {
    called = true;
  }, 40);

  fn();
  fn.cancel();

  await new Promise((resolve) => setTimeout(resolve, 70));
  assert.equal(called, false);
});

test('debounce preserves this context when invoked as a method', async () => {
  const holder = {
    label: 'quran-search',
    received: '',
    run: debounce(function (this: { label: string; received: string }, query: string) {
      this.received = `${this.label}:${query}`;
    }, 30),
  };

  holder.run('الرحمن');
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(holder.received, 'quran-search:الرحمن');
});
