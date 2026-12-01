import { add, clamp, distanceSquared, dot, mean, normal, random, scale, sigmoid, subtract, type Vec } from './math';

export const lineSamples = (() => {
  const rng = random(54);
  return Array.from({ length: 28 }, (_, i) => {
    const x = -1 + i * 2 / 27;
    return { x, y: .92 * x + .32 + normal(rng) * .13 };
  });
})();

export type LineFit = { m: number; b: number };
export const initialLine: LineFit = { m: -1.23, b: -.78 };

export function mse({ m, b }: LineFit) {
  return mean(lineSamples.map(({ x, y }) => (m * x + b - y) ** 2));
}

export function lineStep({ m, b }: LineFit, rate: number): LineFit {
  const errors = lineSamples.map(({ x, y }) => m * x + b - y);
  return { m: m - rate * 2 * mean(lineSamples.map(({ x }, i) => errors[i] * x)), b: b - rate * 2 * mean(errors) };
}

export type Example = { x: number; y: number; label: 0 | 1 };

function logisticSamples(count: number, seed: number): Example[] {
  const rng = random(seed);
  return Array.from({ length: count }, () => {
    const x = rng() * 2 - 1;
    const y = rng() * 2 - 1;
    return { x, y, label: rng() < sigmoid(3.3 * x - 2.6 * y + .33) ? 1 : 0 };
  });
}

const logisticTraining = logisticSamples(180, 8463);
export const logisticTesting = logisticSamples(100, 9671);
export type Classifier = { wx: number; wy: number; b: number };
export const initialClassifier: Classifier = { wx: 0, wy: 0, b: 0 };
export function probability(model: Classifier, point: { x: number; y: number }) {
  return sigmoid(model.wx * point.x + model.wy * point.y + model.b);
}

export function logisticStep(model: Classifier, learningRate: number): Classifier {
  const difference = logisticTraining.map(sample => probability(model, sample) - sample.label);
  return {
    wx: model.wx - learningRate * mean(logisticTraining.map((sample, index) => difference[index] * sample.x)),
    wy: model.wy - learningRate * mean(logisticTraining.map((sample, index) => difference[index] * sample.y)),
    b: model.b - learningRate * mean(difference),
  };
}

export function classify(model: Classifier) {
  return logisticTesting.map(sample => ({ score: probability(model, sample), label: sample.label }));
}

type Scored = ReturnType<typeof classify>;

export function confusion(scored: Scored, threshold: number) {
  const result = { tp: 0, fp: 0, fn: 0, tn: 0 };
  for (const point of scored) {
    if (point.score >= threshold) {
      if (point.label) result.tp++;
      else result.fp++;
    } else if (point.label) result.fn++;
    else result.tn++;
  }
  return result;
}

export function roc(scored: Scored) {
  const thresholds = [Infinity, ...new Set(scored.map(point => point.score).sort((a, b) => b - a))];
  const points = thresholds.map(threshold => {
    const { fp, tp, tn, fn } = confusion(scored, threshold);
    return { x: fp / (fp + tn || 1), y: tp / (tp + fn || 1) };
  });
  const auc = points.slice(1).reduce((area, point, index) =>
    area + (point.x - points[index].x) * (point.y + points[index].y) / 2, 0);
  return { points, auc };
}

export function shapeSamples(count: number, seed: number): Example[] {
  const rng = random(seed);
  return Array.from({ length: count }, () => {
    const x = rng() * 2 - 1;
    const y = rng() * 2 - 1;
    const curve = .46 * Math.sin(x * 3.6) + .13 * normal(rng);
    return { x, y, label: y > curve ? 1 : 0 };
  });
}

export const neighborSamples = shapeSamples(70, 25851);
export const treeTraining = shapeSamples(96, 1887);
export const treeTesting = shapeSamples(96, 5005);

export function nearest(training: Example[], x: number, y: number, k: number) {
  const neighbors = training.map((sample, index) => ({ index, sample, distance: (sample.x - x) ** 2 + (sample.y - y) ** 2 }))
    .sort((a, b) => a.distance - b.distance || a.index - b.index).slice(0, k);
  const ones = neighbors.reduce((count, row) => count + row.sample.label, 0);
  return { neighbors, ones, label: ones * 2 >= neighbors.length ? 1 : 0 };
}

type Feature = 'x' | 'y';
export type Tree = {
  label: 0 | 1; count: number; impurity: number;
  split?: { feature: Feature; threshold: number; gain: number; left: Tree; right: Tree };
};

function gini(ones: number, count: number) {
  const p = ones / count;
  return 2 * p * (1 - p);
}

export function fitTree(samples: Example[], depth: number): Tree {
  const count = samples.length;
  const ones = samples.reduce((sum, item) => sum + item.label, 0);
  const impurity = gini(ones, count);
  const node: Tree = { count, impurity, label: ones * 2 >= count ? 1 : 0 };
  const minLeaf = 4;
  if (depth <= 0 || count < 2 * minLeaf || impurity === 0) return node;
  let best: { feature: Feature; threshold: number; gain: number } | undefined;

  for (const feature of ['x', 'y'] as const) {
    const sorted = [...samples].sort((a, b) => a[feature] - b[feature]);
    let leftOnes = 0;
    for (let i = 1; i <= count - minLeaf; i++) {
      leftOnes += sorted[i - 1].label;
      if (i < minLeaf || sorted[i - 1][feature] === sorted[i][feature]) continue;
      const weighted = (i * gini(leftOnes, i) + (count - i) * gini(ones - leftOnes, count - i)) / count;
      const gain = impurity - weighted;
      if (gain > (best?.gain ?? 1e-10)) best = { feature, threshold: (sorted[i - 1][feature] + sorted[i][feature]) / 2, gain };
    }
  }

  if (!best) return node;
  const { feature, threshold } = best;
  return { ...node, split: {
    ...best,
    left: fitTree(samples.filter(row => row[feature] <= threshold), depth - 1),
    right: fitTree(samples.filter(row => row[feature] > threshold), depth - 1),
  } };
}

export function predictTree(tree: Tree, row: { x: number; y: number }): number {
  const split = tree.split;
  return split ? predictTree(row[split.feature] <= split.threshold ? split.left : split.right, row) : tree.label;
}

export function accuracy(tree: Tree, rows: Example[]) {
  return mean(rows.map(row => Number(predictTree(tree, row) === row.label)));
}

export const clusterPoints: Vec[] = (() => {
  const rng = random(975);
  const blobs: Vec[] = [[1.05, .6, .68], [-1.02, -.48, .82], [.26, -.8, -.92], [-.72, .87, -.69]];
  return blobs.flatMap(center => Array.from({ length: 28 }, () =>
    add(center, [normal(rng) * .28, normal(rng) * .24, normal(rng) * .28])));
})();

export type Clustering = { iteration: number; centers: Vec[]; labels: number[]; inertia: number; converged: boolean };

function assignClusters(centers: Vec[]) {
  let inertia = 0;
  const labels = clusterPoints.map(point => {
    let choice = 0;
    let closest = Infinity;
    centers.forEach((center, i) => {
      const distance = distanceSquared(point, center);
      if (distance < closest) {
        closest = distance;
        choice = i;
      }
    });
    inertia += closest;
    return choice;
  });
  return { labels, inertia };
}

export function startClusters(k: number): Clustering {
  const rng = random(1830);
  const centers = [...clusterPoints].sort((a, b) => a[0] - b[0]);
  const chosen: Vec[] = [];
  while (chosen.length < k) {
    chosen.push(...centers.splice(Math.floor(rng() * centers.length), 1));
  }
  return { iteration: 0, centers: chosen, ...assignClusters(chosen), converged: false };
}

export function clusterStep(state: Clustering): Clustering {
  const groups = state.centers.map(() => [] as Vec[]);
  clusterPoints.forEach((point, index) => groups[state.labels[index]].push(point));
  const centers: Vec[] = groups.map((group, i) => group.length
    ? [mean(group.map(p => p[0])), mean(group.map(p => p[1])), mean(group.map(p => p[2]))]
    : state.centers[i]);
  return { iteration: state.iteration + 1, centers, ...assignClusters(centers), converged: centers.every((center, i) => distanceSquared(center, state.centers[i]) < 1e-10) };
}

export const pcaPoints: Vec[] = (() => {
  const rng = random(9271);
  return Array.from({ length: 76 }, () => {
    const a = clamp(normal(rng), -2.05, 2.05);
    const b = clamp(normal(rng), -1.7, 1.7) * .49;
    const c = normal(rng) * .17;
    return [.66 * a - .56 * b, .48 * a + .78 * b - .28 * c, .56 * a + .32 * c];
  });
})();

export function pca(points: Vec[]) {
  const dimensions = [0, 1, 2] as const;
  const center: Vec = [mean(points.map(point => point[0])), mean(points.map(point => point[1])), mean(points.map(point => point[2]))];
  const centered = points.map(point => subtract(point, center));
  const covariance = dimensions.map(i => dimensions.map(j => centered.reduce((sum, point) => sum + point[i] * point[j], 0) / Math.max(1, points.length - 1)));
  const vectors = dimensions.map(i => dimensions.map(j => i === j ? 1 : 0 as number));
  const axes = [[0, 1], [0, 2], [1, 2]] as const;

  // Jacobi rotations diagonalize a real symmetric covariance matrix.
  for (let iteration = 0; iteration < 36; iteration++) {
    const [i, j] = axes.reduce((largest, pair) => Math.abs(covariance[pair[0]][pair[1]]) > Math.abs(covariance[largest[0]][largest[1]]) ? pair : largest);
    const ai = covariance[i][i];
    const aj = covariance[j][j];
    const off = covariance[i][j];
    if (Math.abs(off) < 1e-12) break;
    const angle = .5 * Math.atan2(2 * off, aj - ai);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    covariance[i][i] = c * c * ai - 2 * s * c * off + s * s * aj;
    covariance[j][j] = s * s * ai + 2 * s * c * off + c * c * aj;
    covariance[i][j] = covariance[j][i] = 0;
    for (const k of dimensions) {
      if (k !== i && k !== j) {
        const first = covariance[k][i];
        const second = covariance[k][j];
        covariance[k][i] = covariance[i][k] = c * first - s * second;
        covariance[k][j] = covariance[j][k] = s * first + c * second;
      }
      const first = vectors[k][i];
      const second = vectors[k][j];
      vectors[k][i] = c * first - s * second;
      vectors[k][j] = s * first + c * second;
    }
  }
  const components = dimensions.map(i => ({
    variance: Math.max(0, covariance[i][i]),
    vector: [vectors[0][i], vectors[1][i], vectors[2][i]] as Vec,
  })).sort((a, b) => b.variance - a.variance);
  return { centered, components };
}

export function reconstructions(result: ReturnType<typeof pca>, count: number) {
  return result.centered.map(point => result.components.slice(0, count).reduce<Vec>(
    (sum, { vector }) => add(sum, scale(vector, dot(point, vector))), [0, 0, 0]));
}

export const xorRows = [
  { x: 0, y: 0, label: 0 }, { x: 0, y: 1, label: 1 }, { x: 1, y: 0, label: 1 }, { x: 1, y: 1, label: 0 },
] as const;

type Neuron = { x: number; y: number; bias: number; output: number };
export type NeuralState = { epoch: number; bias: number; hidden: Neuron[] };

export function newNetwork(size: number): NeuralState {
  const rng = random(4207);
  const weight = () => (rng() - .5) * 2.5;
  return { epoch: 0, bias: 0, hidden: Array.from({ length: size }, () => ({ x: weight(), y: weight(), bias: weight(), output: weight() })) };
}

export function forward(network: NeuralState, x: number, y: number) {
  const a = x * 2 - 1;
  const b = y * 2 - 1;
  const hidden = network.hidden.map(node => Math.tanh(a * node.x + b * node.y + node.bias));
  const logit = network.hidden.reduce((sum, node, i) => sum + hidden[i] * node.output, network.bias);
  return { a, b, hidden, probability: sigmoid(logit) };
}

export function networkLoss(network: NeuralState) {
  return mean(xorRows.map(row => {
    const predicted = clamp(forward(network, row.x, row.y).probability, 1e-9, 1 - 1e-9);
    return -(row.label * Math.log(predicted) + (1 - row.label) * Math.log(1 - predicted));
  }));
}

export function trainNetwork(network: NeuralState, rate: number): NeuralState {
  const rows = xorRows.map(row => {
    const activations = forward(network, row.x, row.y);
    return { ...activations, error: activations.probability - row.label };
  });
  return {
    epoch: network.epoch + 1,
    bias: network.bias - rate * mean(rows.map(row => row.error)),
    hidden: network.hidden.map((node, i) => {
      const delta = rows.map(row => row.error * node.output * (1 - row.hidden[i] ** 2));
      return {
        x: node.x - rate * mean(rows.map((row, r) => delta[r] * row.a)),
        y: node.y - rate * mean(rows.map((row, r) => delta[r] * row.b)),
        bias: node.bias - rate * mean(delta),
        output: node.output - rate * mean(rows.map(row => row.error * row.hidden[i])),
      };
    }),
  };
}
