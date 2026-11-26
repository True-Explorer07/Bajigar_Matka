import assert from "node:assert/strict";
import test from "node:test";
import { buildWalletPostingPair } from "../lib/ledger";

test("wallet ledger creates one user posting and one balancing treasury posting", () => {
  for (const amount of [50, -17, 1_250]) {
    const postings = buildWalletPostingPair("user-123", amount);
    assert.equal(postings.length, 2);
    assert.equal(postings[0].accountType, "USER");
    assert.equal(postings[0].userId, "user-123");
    assert.equal(postings[1].accountType, "TREASURY");
    assert.equal(postings[1].userId, null);
    assert.equal(postings.reduce((sum, posting) => sum + posting.amount, 0), 0);
  }
});

test("wallet ledger rejects zero and unsafe amounts", () => {
  assert.throws(() => buildWalletPostingPair("user-123", 0), /non-zero safe integer/);
  assert.throws(() => buildWalletPostingPair("user-123", Number.MAX_SAFE_INTEGER + 1), /non-zero safe integer/);
});
