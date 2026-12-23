import { t } from '../i18n/en';
import type { PluginEntry } from '../lib/types';
import { formatHash } from '../lib/router';

const NODE_W = 190, NODE_H = 36, COL_GAP = 90, ROW_GAP = 18, PAD = 12, ARC_STEP = 14;

function depths(plugins: PluginEntry[]): Map<string, number> {
  const byName = new Map(plugins.map((p) => [p.name, p]));
  const memo = new Map<string, number>();
  const depth = (name: string, seen: Set<string>): number => {
    const known = memo.get(name);
    if (known !== undefined) return known;
    if (seen.has(name)) return 0; // cycle guard
    seen.add(name);
    const deps = (byName.get(name)?.dependencies ?? []).filter((d) => byName.has(d.name));
    const d = deps.length ? 1 + Math.max(...deps.map((x) => depth(x.name, seen))) : 0;
    memo.set(name, d);
    return d;
  };
  plugins.forEach((p) => depth(p.name, new Set()));
  return memo;
}

export function DependencyGraph({ plugins }: { plugins: PluginEntry[] }) {
  const depth = depths(plugins);
  const rowsInCol = new Map<number, number>();
  const pos = new Map<string, { x: number; y: number }>();
  for (const p of plugins) {
    const col = depth.get(p.name) ?? 0;
    const row = rowsInCol.get(col) ?? 0;
    rowsInCol.set(col, row + 1);
    pos.set(p.name, { x: PAD + col * (NODE_W + COL_GAP), y: PAD + row * (NODE_H + ROW_GAP) });
  }
  const cols = Math.max(0, ...rowsInCol.keys()) + 1;
  const rows = Math.max(1, ...rowsInCol.values());
  const width = PAD * 2 + cols * NODE_W + (cols - 1) * COL_GAP;
  const baseH = PAD * 2 + rows * NODE_H + (rows - 1) * ROW_GAP;
  let extra = 0;

  const edges = plugins.flatMap((p) =>
    p.dependencies.flatMap((d) => {
      const from = pos.get(p.name), to = pos.get(d.name);
      if (!from || !to) return [];
      const x1 = from.x, y1 = from.y + NODE_H / 2, x2 = to.x + NODE_W, y2 = to.y + NODE_H / 2;
      const mx = (x1 + x2) / 2;
      const skip = Math.round((from.x - to.x) / (NODE_W + COL_GAP)) > 1;
      if (!skip) return [{ key: `${p.name}>${d.name}`, d: `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}` }];
      // column-skipping edge: arc below all rows so it clears intermediate nodes
      const peak = baseH + (extra += ARC_STEP);
      const cy = (peak - 0.125 * (y1 + y2)) / 0.75;
      return [{ key: `${p.name}>${d.name}`, d: `M${x1} ${y1} C${x1 - 60} ${cy} ${x2 + 60} ${cy} ${x2} ${y2}` }];
    }),
  );

  const height = baseH + extra + (extra ? PAD : 0);

  return (
    <div>
      <svg className="graph" viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true">
        <defs>
          <marker id="dep-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto">
            <path d="M0 0 L8 4 L0 8 z" fill="var(--text-dim)" />
          </marker>
        </defs>
        {edges.map((e) => (
          <path key={e.key} d={e.d} fill="none" stroke="var(--text-dim)" strokeWidth="1.5" markerEnd="url(#dep-arrow)" />
        ))}
        {plugins.map((p) => {
          const at = pos.get(p.name)!;
          return (
            <a key={p.id} href={formatHash({ name: 'plugin', id: p.id })} tabIndex={-1}>
              <rect x={at.x} y={at.y} width={NODE_W} height={NODE_H} rx="8" className="graph-node" />
              <text x={at.x + NODE_W / 2} y={at.y + NODE_H / 2 + 4} textAnchor="middle" className="graph-label">{p.name}</text>
            </a>
          );
        })}
      </svg>
      <ul className="graph-list">
        {plugins.map((p) => (
          <li key={p.id}>
            <a href={formatHash({ name: 'plugin', id: p.id })}>{p.name}</a>{' '}
            {p.dependencies.length === 0 ? (
              <span className="muted">{t('graph.noDeps')}</span>
            ) : (
              <>
                <span className="muted">{t('graph.dependsOn')}</span>{' '}
                {p.dependencies.map((d, i) => (
                  <span key={d.name}>
                    {i > 0 && ', '}
                    <a href={formatHash({ name: 'plugin', id: d.name })}>{d.name}</a>
                  </span>
                ))}
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
