import type { GraphData } from "../../core/graph/buildGraph";

export interface GraphPoint {
  x: number;
  y: number;
}

export interface PlanPositionsInput {
  graph: GraphData;
  /** 上一次已经摆放好的坐标，按 note.id 索引（cytoscape model 坐标）。 */
  previous: Map<string, GraphPoint>;
  /** 视口中心，必须是 model 坐标：调用方用 (像素中心 − pan) / zoom 换算。 */
  center: GraphPoint;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * 计算下一次渲染的节点坐标：已存在节点冻结，只给新节点找位置。
 *
 * - 已有 id：原样返回 previous 的坐标，绝不重排（图页面内不漂移）。
 * - 新节点：优先放在「已定位邻居」的平均位置；没有邻居则围绕 center（model 坐标）按黄金角散开，
 *   避免多个孤立新节点叠在同一点、也避免把像素坐标当 model 坐标导致落到视口外。
 * - 已经从图里消失的 id 丢弃。
 */
export function planNodePositions({
  graph,
  previous,
  center,
}: PlanPositionsInput): Map<string, GraphPoint> {
  const positions = new Map<string, GraphPoint>();

  // 第一趟先冻结所有仍在图中的已有节点：无论 nodes 排列先后（如新建笔记前插），
  // 新节点都能看到全部已有邻居的真实坐标，也不会误读已从图中删除的旧节点。
  for (const node of graph.nodes) {
    const kept = previous.get(node.id);
    if (kept) positions.set(node.id, { x: kept.x, y: kept.y });
  }

  // 邻居按 id 去重：双向链接（A→B 且 B→A）不能把同一个邻居在平均坐标里算两遍。
  const neighbors = new Map<string, Set<string>>();
  for (const edge of graph.edges) {
    if (!neighbors.has(edge.source)) neighbors.set(edge.source, new Set());
    if (!neighbors.has(edge.target)) neighbors.set(edge.target, new Set());
    neighbors.get(edge.source)!.add(edge.target);
    neighbors.get(edge.target)!.add(edge.source);
  }

  let newIndex = 0;

  for (const node of graph.nodes) {
    if (positions.has(node.id)) continue;

    const placedNeighbors = [...(neighbors.get(node.id) ?? [])]
      .map((id) => positions.get(id))
      .filter((point): point is GraphPoint => Boolean(point));

    if (placedNeighbors.length > 0) {
      const sum = placedNeighbors.reduce(
        (acc, point) => ({ x: acc.x + point.x, y: acc.y + point.y }),
        { x: 0, y: 0 },
      );
      const average = {
        x: sum.x / placedNeighbors.length,
        y: sum.y / placedNeighbors.length,
      };
      // 只有一个邻居时中点就是邻居本身，会完全重叠；错开一个固定半径。
      const overlapsNeighbor = placedNeighbors.some(
        (point) => Math.hypot(point.x - average.x, point.y - average.y) < 1,
      );
      if (!overlapsNeighbor) {
        positions.set(node.id, average);
        continue;
      }
      const angle = newIndex * GOLDEN_ANGLE;
      positions.set(node.id, {
        x: average.x + Math.cos(angle) * 36,
        y: average.y + Math.sin(angle) * 36,
      });
      newIndex += 1;
      continue;
    }

    const radius = 40 + 22 * Math.sqrt(newIndex);
    const angle = newIndex * GOLDEN_ANGLE;
    positions.set(node.id, {
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
    });
    newIndex += 1;
  }

  return positions;
}
