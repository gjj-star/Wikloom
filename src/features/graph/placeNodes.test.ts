import { describe, expect, it } from "vitest";
import type { GraphData, GraphEdge, GraphNode } from "../../core/graph/buildGraph";
import { planNodePositions } from "./placeNodes";

function node(id: string): GraphNode {
  return { id, title: id, tags: [], degree: 0 };
}

function edge(source: string, target: string): GraphEdge {
  return { source, target, linkCount: 1 };
}

function graph(nodes: string[], edges: Array<[string, string]> = []): GraphData {
  return {
    nodes: nodes.map(node),
    edges: edges.map(([source, target]) => edge(source, target)),
    missingLinks: 0,
    selfLinks: 0,
  };
}

const center = { x: 500, y: 400 };

describe("planNodePositions", () => {
  it("keeps every existing node exactly where it was", () => {
    const previous = new Map([
      ["a", { x: 10, y: 20 }],
      ["b", { x: 300, y: 400 }],
    ]);

    const positions = planNodePositions({
      graph: graph(["a", "b"], [["a", "b"]]),
      previous,
      center,
    });

    expect(positions.get("a")).toEqual({ x: 10, y: 20 });
    expect(positions.get("b")).toEqual({ x: 300, y: 400 });
  });

  it("drops ids that are no longer in the graph", () => {
    const previous = new Map([
      ["a", { x: 1, y: 2 }],
      ["gone", { x: 3, y: 4 }],
    ]);

    const positions = planNodePositions({
      graph: graph(["a"]),
      previous,
      center,
    });

    expect(positions.has("a")).toBe(true);
    expect(positions.has("gone")).toBe(false);
  });

  it("places a new node at the average of its positioned neighbors", () => {
    const previous = new Map([
      ["a", { x: 0, y: 0 }],
      ["b", { x: 100, y: 200 }],
    ]);

    const positions = planNodePositions({
      graph: graph(["a", "b", "c"], [
        ["a", "c"],
        ["c", "b"],
      ]),
      previous,
      center,
    });

    expect(positions.get("c")).toEqual({ x: 50, y: 100 });
  });

  it("offsets a new node from its only neighbor instead of stacking on it", () => {
    const positions = planNodePositions({
      graph: graph(["a", "b"], [["a", "b"]]),
      previous: new Map([["a", { x: 0, y: 0 }]]),
      center,
    });

    const point = positions.get("b")!;
    const distance = Math.hypot(point.x - 0, point.y - 0);
    expect(distance).toBeGreaterThan(20);
    expect(distance).toBeLessThan(50);
  });

  it("places a prepended new node next to an existing neighbor listed after it", () => {
    // 回归（2026-11-06 复测 P2）：新建笔记前插在 nodes 首位，邻居排在后面，
    // 但邻居坐标已冻结在 previous 里，新节点应贴着邻居而不是落到视口中心。
    const positions = planNodePositions({
      graph: graph(["new", "existing"], [["new", "existing"]]),
      previous: new Map([["existing", { x: 1000, y: 1000 }]]),
      center: { x: 0, y: 0 },
    });

    expect(positions.get("existing")).toEqual({ x: 1000, y: 1000 });
    const point = positions.get("new")!;
    const distance = Math.hypot(point.x - 1000, point.y - 1000);
    expect(distance).toBeGreaterThan(20);
    expect(distance).toBeLessThan(50);
  });

  it("deduplicates bidirectional edges when averaging neighbor positions", () => {
    const positions = planNodePositions({
      graph: graph(
        ["new", "a", "b"],
        [
          ["new", "a"],
          ["a", "new"],
          ["new", "b"],
        ],
      ),
      previous: new Map([
        ["a", { x: 0, y: 0 }],
        ["b", { x: 100, y: 0 }],
      ]),
      center,
    });

    // 若未去重会算成 (0 + 0 + 100) / 3 ≈ 33.3，去重后应落在中点 (50, 0)。
    expect(positions.get("new")).toEqual({ x: 50, y: 0 });
  });

  it("treats the centre as model coordinates, not pixels", () => {
    const modelCenter = { x: -300, y: 150 };
    const positions = planNodePositions({
      graph: graph(["a"]),
      previous: new Map(),
      center: modelCenter,
    });

    const point = positions.get("a")!;
    expect(
      Math.hypot(point.x - modelCenter.x, point.y - modelCenter.y),
    ).toBeLessThan(200);
  });

  it("spreads isolated new nodes around the given model-space centre", () => {
    const positions = planNodePositions({
      graph: graph(["a", "b", "c"]),
      previous: new Map(),
      center,
    });

    const points = ["a", "b", "c"].map((id) => positions.get(id)!);
    for (const point of points) {
      const distance = Math.hypot(point.x - center.x, point.y - center.y);
      expect(distance).toBeGreaterThan(30);
      expect(distance).toBeLessThan(200);
    }
    expect(new Set(points.map((point) => `${point.x}:${point.y}`)).size).toBe(3);
  });
});
