import assert from 'node:assert/strict';
import { test } from 'node:test';
import initSqlJs from 'sql.js';
import { labs, phases } from '../src/curriculum';
import {
  cleanBatch, dashboardTotals, forecast, joinOrders, keyHash, nextSearch, nextStream, nextTrial, partition, startSearch, startStream, trialStats,
} from '../src/labs/data-engine';
import { distanceSquared, dot, mean } from '../src/labs/math';
import {
  accuracy, classify, clusterPoints, clusterStep, confusion, fitTree, forward, initialClassifier, initialLine,
  lineStep, logisticStep, mse, nearest, neighborSamples, networkLoss, newNetwork, pca, pcaPoints,
  reconstructions, roc, startClusters, trainNetwork, treeTesting, treeTraining, xorRows,
} from '../src/labs/models';
import { populateDatabase, queries } from '../src/labs/sql-data';
import { agentStep, dagDone, dagStep, driftWindow, excerpt, questions, searchDocs, startAgent, startDag } from '../src/labs/systems';

test('every phase has a lab, and every lab has a unique route and instructions in three languages', () => {
  assert.equal(new Set(labs.map(lab => lab.id)).size, labs.length);
  for (const phase of phases) assert(labs.some(lab => lab.phase === phase.id));
  for (const lab of labs) {
    for (const locale of ['it', 'en', 'es'] as const) {
      assert(lab.title[locale] && lab.mission[locale] && lab.insight[locale]);
    }
  }
});

test('streaming accounts for every arrival and never exceeds queue capacity', () => {
  let state = startStream();
  for (let i = 0; i < 90; i++) {
    const next = nextStream(state, 150, 70);
    assert.equal(state.backlog + next.incoming, next.processed + next.backlog + next.dropped - state.dropped);
    assert(next.backlog <= 480);
    state = next;
  }
  assert(state.dropped > 0);
  assert.equal(state.history.length, 60);
  assert.deepEqual(nextStream(startStream(), 150, 70), nextStream(startStream(), 150, 70));
});

test('partitioning is deterministic and one hot key goes to a single bucket', () => {
  assert.equal(keyHash('hello'), 0x4f9f2cab);
  const result = partition(6, .65);
  assert.equal(result.hotBucket, keyHash('client-vip') % 6);
  assert(result.perBucket[result.hotBucket].hot > 180);
  assert.equal(result.perBucket.reduce((sum, item) => sum + item.normal + item.hot, 0), 360);
  assert.equal(result.perBucket.filter(item => item.hot > 0).length, 1);
});

test('medallion preserves raw rows, rejects invalid ones, and aggregates exactly the clean rows', () => {
  const { raw, clean, gold, audit } = cleanBatch(.65);
  assert.equal(audit.length, raw.length);
  assert.equal(new Set(clean.map(row => row.id)).size, clean.length);
  assert(clean.every(row => row.amount > 0));
  assert(audit.some(row => row.status === 'duplicate'));
  assert(audit.some(row => row.status === 'amount'));
  assert.equal(gold.reduce((sum, row) => sum + row.revenue, 0), clean.reduce((sum, row) => sum + row.amount, 0));
});

test('LEFT JOIN retains missing keys and duplicated dimension keys multiply matching facts', () => {
  assert.equal(joinOrders(false, false).length, 6);
  assert.equal(joinOrders(true, false).find(row => row.customer === 'C-14')?.name, null);
  assert.equal(joinOrders(true, true).length, 9);
});

test('binary search halves the interval and terminates for an absent key', () => {
  function run(binary: boolean, target: number) {
    let state = startSearch(64);
    while (!state.done) state = nextSearch(state, binary, target);
    return state;
  }
  assert.equal(run(false, 62).tick, 63);
  assert(run(true, 62).tick <= 7);
  assert.equal(run(true, 64).found, false);
});

test('promotion preserves the number of visits, and regional funnel aggregates real generated counts', () => {
  const total = dashboardTotals(8, false, 'all');
  const promoted = dashboardTotals(8, true, 'all');
  assert.equal(total.sessions, promoted.sessions);
  assert(promoted.carts > total.carts);
  assert(total.sessions > total.carts && total.carts > total.orders);
});

test('the confidence interval calculation narrows with larger equal-rate samples', () => {
  const small = trialStats({ tick: 1, n: 200, a: 39, b: 48 });
  const large = trialStats({ tick: 1, n: 2000, a: 390, b: 480 });
  assert.equal(small.lift, large.lift);
  assert(large.upper - large.lower < small.upper - small.lower);
  const before = { tick: 0, n: 0, a: 0, b: 0 };
  assert.deepEqual(nextTrial(before, .05, 200), nextTrial(before, .05, 200));
});

test('moving-average forecast uses only observations before the prediction', () => {
  const run = forecast(7);
  assert.equal(run.predicted[0].moving, mean(run.values.slice(run.split - 7, run.split)));
  assert.equal(run.predicted[0].naive, run.values[run.split - 1]);
  assert(run.movingMAE > 0 && run.naiveMAE > 0);
});

test('gradient descent fits the linear model and improves mean squared error', () => {
  let weights = initialLine;
  for (let i = 0; i < 45; i++) weights = lineStep(weights, .2);
  assert(mse(weights) < mse(initialLine) * .05);
  assert(Math.abs(weights.m - .92) < .15);
});

test('logistic training improves AUC and increasing threshold cannot increase positive predictions', () => {
  let model = initialClassifier;
  for (let i = 0; i < 45; i++) model = logisticStep(model, .55);
  const scored = classify(model);
  assert.equal(roc(classify(initialClassifier)).auc, .5);
  assert(roc(scored).auc > .78);
  const low = confusion(scored, .3);
  const high = confusion(scored, .8);
  assert(high.tp <= low.tp && high.fp <= low.fp);
  assert.equal(Object.values(high).reduce((sum, count) => sum + count, 0), 100);
});

test('nearest-neighbor votes use the nearest actual examples', () => {
  const row = neighborSamples[3];
  const result = nearest(neighborSamples, row.x, row.y, 1);
  assert.equal(result.neighbors[0].distance, 0);
  assert.equal(result.label, row.label);
});

test('CART partitions every training row without increasing weighted impurity', () => {
  const tree = fitTree(treeTraining, 3);
  assert(tree.split);
  assert.equal(tree.split.left.count + tree.split.right.count, tree.count);
  assert(tree.split.gain > 0);
  assert(accuracy(tree, treeTesting) > .72);
});

test('K-means assigns every point and inertia is non-increasing', () => {
  let state = startClusters(4);
  for (let i = 0; i < 12; i++) {
    const next = clusterStep(state);
    assert(next.inertia <= state.inertia + 1e-8);
    assert.equal(next.labels.length, clusterPoints.length);
    state = next;
  }
});

test('PCA returns ordered orthogonal components and full reconstruction matches centered data', () => {
  const result = pca(pcaPoints);
  const [a, b, c] = result.components;
  assert(a.variance >= b.variance && b.variance >= c.variance);
  assert(Math.abs(dot(a.vector, b.vector)) < 1e-9);
  assert(Math.abs(dot(a.vector, a.vector) - 1) < 1e-9);
  assert(reconstructions(result, 3).every((point, i) => distanceSquared(point, result.centered[i]) < 1e-10));
});

test('the neural network learns all four XOR training examples', () => {
  let network = newNetwork(4);
  for (let i = 0; i < 2000; i++) network = trainNetwork(network, .75);
  assert(networkLoss(network) < .03);
  for (const row of xorRows) assert.equal(Number(forward(network, row.x, row.y).probability >= .5), row.label);
});

test('BM25 retrieves the cited retention policy and abstains on an unrelated question', () => {
  for (const locale of ['it', 'en', 'es'] as const) {
    const [hit] = searchDocs(questions[0][locale], locale);
    assert.equal(hit.id, 'doc-2');
    assert.match(excerpt(hit), /30/);
    assert.deepEqual(searchDocs(questions[2][locale], locale), []);
  }
});

test('agent review either accepts a supported citation or exhausts its round limit', () => {
  for (const scenario of ['supported', 'unsupported'] as const) {
    let state = startAgent();
    for (let i = 0; i < 12; i++) state = agentStep(state, scenario, 3, 'it');
    assert.equal(state.stage, scenario === 'supported' ? 'done' : 'failed');
    assert.equal(state.round, scenario === 'supported' ? 2 : 3);
  }
});

test('DAG retries unblock downstream jobs and permanent failure blocks them', () => {
  for (const retries of [0, 1]) {
    let run = startDag();
    for (let i = 0; !dagDone(run) && i < 10; i++) run = dagStep(run, true, retries);
    assert.equal(run.state.profile.status, 'success');
    assert.equal(run.state.validate.attempts, retries + 1);
    assert.equal(run.state.monitor.status, retries ? 'success' : 'blocked');
  }
});

test('PSI increases for a controlled distribution shift', () => {
  const original = driftWindow(12, 0);
  const shifted = driftWindow(12, 1.6);
  assert(shifted.psi > original.psi && shifted.psi > .7);
  assert(Math.abs(shifted.current.reduce((sum, item) => sum + item, 0) - 1) < 1e-12);
});

test('SQLite executes all example queries and enforces query_only on the seeded data', async () => {
  const sqlite = await initSqlJs();
  const database = new sqlite.Database();
  populateDatabase(database);
  try {
    assert.equal(database.exec(queries.group.text)[0].values.length, 3);
    assert.equal(database.exec(queries.funnel.text)[0].values.length, 14);
    for (const query of Object.values(queries)) assert(database.exec(query.text)[0].values.length);
    assert.throws(() => database.run('DELETE FROM orders'), /readonly/);
  } finally {
    database.close();
  }
});
