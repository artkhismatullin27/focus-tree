import React, { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "tech-tree-codesandbox-v2-pages";
const GRID = 20;
const NODE_W = 220;
const NODE_H = 120;

const seed = {
  pages: [
    {
      id: "page-1",
      name: "Турецкий",
      nodes: [
        { id: "a", title: "Открыть материал", desc: "Открыть текст, слова или упражнение.", x: 40, y: 120, requires: [], group: null, completed: false },
        { id: "b", title: "5 новых фраз", desc: "Взять 5 новых фраз в контексте.", x: 340, y: 120, requires: ["a"], group: null, completed: false },
        { id: "c", title: "Разобрать грамматику", desc: "Понять 1 конструкцию или 1 суффикс.", x: 340, y: 280, requires: ["a"], group: null, completed: false },
        { id: "d", title: "Сделать 5 предложений", desc: "Закрепить материал своими примерами.", x: 690, y: 200, requires: ["b", "c"], group: null, completed: false }
      ]
    },
    {
      id: "page-2",
      name: "Webflow",
      nodes: [
        { id: "s1", title: "Открыть проект", desc: "Просто открыть текущий проект.", x: 60, y: 160, requires: [], group: null, completed: false },
        { id: "s2", title: "Выбрать 1 микро-шаг", desc: "Только следующее действие, без перегруза.", x: 350, y: 160, requires: ["s1"], group: null, completed: false },
        { id: "s3", title: "Сделать правку", desc: "Например: отступ, класс, wrapper, flex.", x: 650, y: 160, requires: ["s2"], group: null, completed: false }
      ]
    },
    {
      id: "page-3",
      name: "Зал",
      nodes: [
        { id: "g1", title: "Собраться", desc: "Форма, вода, выйти из дома.", x: 60, y: 160, requires: [], group: null, completed: false },
        { id: "g2", title: "Разминка", desc: "5–10 минут без спешки.", x: 360, y: 110, requires: ["g1"], group: null, completed: false },
        { id: "g3", title: "Главные упражнения", desc: "Сделать ключевой блок тренировки.", x: 360, y: 260, requires: ["g1"], group: null, completed: false },
        { id: "g4", title: "Закончить и записать", desc: "Зафиксировать веса / повторения.", x: 700, y: 190, requires: ["g2", "g3"], group: null, completed: false }
      ]
    }
  ],
  activePageId: "page-1",
};

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function snap(n) {
  return Math.round(n / GRID) * GRID;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw);
    return parsed?.pages?.length ? parsed : seed;
  } catch {
    return seed;
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getAvailable(nodes) {
  return nodes.filter(
    (n) => !n.completed && n.requires.every((r) => nodes.find((x) => x.id === r)?.completed)
  );
}

function getDependentCompletedIds(nodes, startId) {
  const ids = new Set();
  const dfs = (id) => {
    nodes.forEach((node) => {
      if (node.requires.includes(id) && node.completed) {
        ids.add(node.id);
        dfs(node.id);
      }
    });
  };
  dfs(startId);
  return ids;
}

function EdgeLayer({ nodes }) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const edges = nodes.flatMap((node) => node.requires.map((req) => ({ source: byId[req], target: node })));

  return (
    <svg style={styles.edgeLayer}>
      <defs>
        <marker id="arrowHead" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
        </marker>
        <marker id="arrowHeadActive" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#22c55e" />
        </marker>
      </defs>

      {edges.map((edge, i) => {
        if (!edge.source || !edge.target) return null;
        const x1 = edge.source.x + NODE_W;
        const y1 = edge.source.y + NODE_H / 2;
        const x2 = edge.target.x;
        const y2 = edge.target.y + NODE_H / 2;
        const mid = x1 + Math.max(46, (x2 - x1) / 2);
        const active = edge.source.completed;
        const d = `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`;

        return (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={active ? "#22c55e" : "#334155"}
            strokeWidth={active ? 4 : 2.5}
            markerEnd={active ? "url(#arrowHeadActive)" : "url(#arrowHead)"}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}

function Node({ node, nodes, setNodes, selectedId, setSelectedId, zoom }) {
  const unlocked = node.requires.every((r) => nodes.find((x) => x.id === r)?.completed);
  const locked = !unlocked;
  const selected = selectedId === node.id;

  const startDrag = (e) => {
    if (e.target.closest("button")) return;
    e.preventDefault();
    setSelectedId(node.id);

    const startX = e.clientX;
    const startY = e.clientY;
    const initialX = node.x;
    const initialY = node.y;

    const onMove = (ev) => {
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, x: snap(initialX + dx), y: snap(initialY + dy) } : n)));
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const toggleComplete = () => {
    if (!node.completed && locked) return;

    if (node.group && !node.completed) {
      setNodes((prev) => prev.map((n) => (n.group === node.group ? { ...n, completed: n.id === node.id } : n)));
      return;
    }

    if (node.completed) {
      const dependentIds = getDependentCompletedIds(nodes, node.id);
      setNodes((prev) => prev.map((n) => (n.id === node.id || dependentIds.has(n.id) ? { ...n, completed: false } : n)));
      return;
    }

    setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, completed: true } : n)));
  };

  return (
    <div
      onMouseDown={startDrag}
      onDoubleClick={() => setSelectedId(node.id)}
      style={{
        ...styles.node,
        left: node.x,
        top: node.y,
        borderColor: node.completed ? "#22c55e" : locked ? "#ef4444" : selected ? "#818cf8" : "#24324f",
        background: node.completed ? "#0d1f17" : locked ? "#241114" : "#0b1220",
        boxShadow: node.completed
          ? "0 0 0 1px rgba(34,197,94,.35), 0 10px 26px rgba(0,0,0,.30)"
          : locked
          ? "0 0 0 1px rgba(239,68,68,.25), 0 10px 26px rgba(0,0,0,.25)"
          : selected
          ? "0 0 0 3px rgba(129,140,248,.18)"
          : "0 10px 26px rgba(0,0,0,.25)",
      }}
    >
      <div style={styles.nodeHeader}>
        <div style={styles.nodeTitleWrap}>
          <div style={styles.nodeTitle}>{node.title || "Без названия"}</div>
          {node.completed && <div style={styles.doneDot} title="Выполнено" />}
          {!node.completed && locked && <div style={styles.lockBadge}>Недоступно</div>}
        </div>
      </div>

      <div style={styles.nodeDesc}>{node.desc || "Без описания"}</div>

      <div style={styles.nodeFooter}>
        <div style={styles.metaRow}>
          {node.group ? <span style={styles.metaTag}>Ветка: {node.group}</span> : <span style={styles.metaTag}>Обычный</span>}
          {node.requires.length > 0 ? <span style={styles.metaTag}>Зависит: {node.requires.length}</span> : <span style={styles.metaTag}>Старт</span>}
        </div>
        <button onClick={toggleComplete} disabled={!node.completed && locked} style={{ ...styles.primaryBtn, opacity: !node.completed && locked ? 0.45 : 1 }}>
          {node.completed ? "Снять" : "Сделать"}
        </button>
      </div>
    </div>
  );
}

function Sidebar({ state, setState, nodes, setNodes, selectedId, setSelectedId, zoom, zoomIn, zoomOut, resetZoom, fitToView }) {
  const selected = nodes.find((n) => n.id === selectedId) || null;
  const completedCount = nodes.filter((n) => n.completed).length;
  const progress = nodes.length ? Math.round((completedCount / nodes.length) * 100) : 0;
  const nextStep = getAvailable(nodes)[0] || null;

  const patchSelected = (key, value) => {
    if (!selected) return;
    setNodes((prev) => prev.map((n) => (n.id === selected.id ? { ...n, [key]: value } : n)));
  };

  const addNode = () => {
    const id = uid();
    const newNode = { id, title: "Новый шаг", desc: "", x: 120, y: 120, requires: [], group: null, completed: false };
    setNodes((prev) => [...prev, newNode]);
    setSelectedId(id);
  };

  const removeNode = () => {
    if (!selected) return;
    setNodes((prev) => prev.filter((n) => n.id !== selected.id).map((n) => ({ ...n, requires: n.requires.filter((r) => r !== selected.id) })));
    setSelectedId(null);
  };

  const resetProgress = () => {
    setNodes((prev) => prev.map((n) => ({ ...n, completed: false })));
  };

  const autoLayout = () => {
    setNodes((prev) => prev.map((n, index) => ({ ...n, x: 60 + (index % 4) * 280, y: 80 + Math.floor(index / 4) * 180 })));
  };

  const addPage = () => {
    const id = uid();
    setState((prev) => ({ ...prev, pages: [...prev.pages, { id, name: `Новая страница ${prev.pages.length + 1}`, nodes: [] }], activePageId: id }));
    setSelectedId(null);
  };

  const renamePage = (id, currentName) => {
    const next = prompt("Название страницы", currentName);
    if (!next || !next.trim()) return;
    setState((prev) => ({ ...prev, pages: prev.pages.map((p) => (p.id === id ? { ...p, name: next.trim() } : p)) }));
  };

  const deletePage = (id) => {
    if (state.pages.length <= 1) return;
    const nextPages = state.pages.filter((p) => p.id !== id);
    setState((prev) => ({ ...prev, pages: nextPages, activePageId: prev.activePageId === id ? nextPages[0].id : prev.activePageId }));
    setSelectedId(null);
  };

  return (
    <div style={styles.sidebar}>
      <div style={styles.panel}>
        <div style={styles.panelTitle}>Страницы</div>
        <div style={styles.pageList}>
          {state.pages.map((page) => {
            const active = page.id === state.activePageId;
            return (
              <div key={page.id} style={{ ...styles.pageItem, borderColor: active ? "#4f46e5" : "#1f2a44" }}>
                <button style={{ ...styles.pageButton, background: active ? "#1a2140" : "transparent", color: active ? "#fff" : "#cbd5e1" }} onClick={() => { setState((prev) => ({ ...prev, activePageId: page.id })); setSelectedId(null); }}>
                  {page.name}
                </button>
                <div style={styles.pageActions}>
                  <button style={styles.tinyBtn} onClick={() => renamePage(page.id, page.name)}>✎</button>
                  <button style={styles.tinyBtn} onClick={() => deletePage(page.id)}>×</button>
                </div>
              </div>
            );
          })}
        </div>
        <button style={{ ...styles.secondaryBtn, width: "100%", marginTop: 10 }} onClick={addPage}>Добавить страницу</button>
      </div>

      <div style={styles.panel}>
        <div style={styles.panelTitle}>Focus Tree</div>
        <div style={styles.brandText}>Твоя личная карта запуска: Турецкий, Webflow, зал и любые другие направления.</div>
        <div style={styles.progressRow}>
          <div style={styles.progressTrack}><div style={{ ...styles.progressFill, width: `${progress}%` }} /></div>
          <div style={styles.progressText}>{progress}%</div>
        </div>
        <div style={styles.nextStepBox}>
          <div style={styles.mutedLabel}>Следующий доступный шаг</div>
          <div style={styles.nextTitle}>{nextStep ? nextStep.title : "Все выполнено"}</div>
        </div>
        <div style={styles.grid2}>
          <button style={styles.primaryBtn} onClick={addNode}>Добавить</button>
          <button style={styles.secondaryBtn} onClick={resetProgress}>Сброс</button>
        </div>
        <div style={{ fontSize: 12, color: "#9aa4b2", marginTop: 12, marginBottom: 8 }}>Масштаб карты</div>
        <div style={styles.zoomRow}>
          <button style={styles.secondaryBtn} onClick={zoomOut}>−</button>
          <div style={styles.zoomValue}>{Math.round(zoom * 100)}%</div>
          <button style={styles.secondaryBtn} onClick={zoomIn}>+</button>
        </div>
        <button style={{ ...styles.secondaryBtn, width: "100%", marginTop: 10 }} onClick={resetZoom}>Сбросить масштаб</button>
        <button style={{ ...styles.secondaryBtn, width: "100%", marginTop: 10 }} onClick={fitToView}>Показать всю карту</button>
        <button style={{ ...styles.secondaryBtn, width: "100%", marginTop: 10 }} onClick={autoLayout}>Авто-расстановка</button>
      </div>

      <div style={styles.panel}>
        <div style={styles.panelTitle}>Редактор узла</div>
        {!selected ? (
          <div style={styles.emptyText}>Выбери любой блок на карте.</div>
        ) : (
          <>
            <input style={styles.input} value={selected.title} onChange={(e) => patchSelected("title", e.target.value)} placeholder="Название" />
            <textarea style={{ ...styles.input, minHeight: 90, resize: "vertical" }} value={selected.desc} onChange={(e) => patchSelected("desc", e.target.value)} placeholder="Описание" />

            <div style={styles.fieldLabel}>Зависимости</div>
            <div style={styles.checkboxList}>
              {nodes.filter((n) => n.id !== selected.id).map((n) => {
                const checked = selected.requires.includes(n.id);
                return (
                  <label key={n.id} style={styles.checkboxItem}>
                    <input type="checkbox" checked={checked} onChange={(e) => {
                      const next = e.target.checked ? [...selected.requires, n.id] : selected.requires.filter((id) => id !== n.id);
                      patchSelected("requires", next);
                    }} />
                    <span>{n.title}</span>
                  </label>
                );
              })}
            </div>

            <div style={styles.fieldLabel}>Группа развилки</div>
            <input style={styles.input} value={selected.group || ""} onChange={(e) => patchSelected("group", e.target.value || null)} placeholder="Например: branch-1" />

            <button style={{ ...styles.secondaryBtn, width: "100%", marginTop: 12, borderColor: "#7f1d1d", color: "#fecaca", background: "#241114" }} onClick={removeNode}>Удалить узел</button>
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [selectedId, setSelectedId] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  useEffect(() => {
    saveState(state);
  }, [state]);

  const activePage = useMemo(() => state.pages.find((p) => p.id === state.activePageId) || state.pages[0], [state]);
  const nodes = activePage?.nodes || [];

  const setNodes = (updater) => {
    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (p.id !== prev.activePageId) return p;
        const nextNodes = typeof updater === "function" ? updater(p.nodes) : updater;
        return { ...p, nodes: nextNodes };
      }),
    }));
  };

  const boardWidth = useMemo(() => Math.max(1800, ...nodes.map((n) => n.x + 420)), [nodes]);
  const boardHeight = useMemo(() => Math.max(1100, ...nodes.map((n) => n.y + 320)), [nodes]);

  const zoomIn = () => setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)));
  const zoomOut = () => setZoom((z) => Math.max(0.35, +(z - 0.1).toFixed(2)));
  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const fitToView = () => {
    if (!nodes.length) return;
    const padding = 120;
    const maxX = Math.max(...nodes.map((n) => n.x + NODE_W));
    const maxY = Math.max(...nodes.map((n) => n.y + NODE_H));
    const viewportW = typeof window !== "undefined" ? Math.max(window.innerWidth - 430, 500) : 900;
    const viewportH = typeof window !== "undefined" ? Math.max(window.innerHeight - 130, 500) : 700;
    const scaleX = viewportW / (maxX + padding);
    const scaleY = viewportH / (maxY + padding);
    const nextZoom = Math.max(0.35, Math.min(1.2, +(Math.min(scaleX, scaleY)).toFixed(2)));
    setZoom(nextZoom);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div style={styles.app}>
      <div style={styles.layout}>
        <Sidebar state={state} setState={setState} nodes={nodes} setNodes={setNodes} selectedId={selectedId} setSelectedId={setSelectedId} zoom={zoom} zoomIn={zoomIn} zoomOut={zoomOut} resetZoom={resetZoom} fitToView={fitToView} />

        <div style={styles.boardCard}>
          <div style={styles.boardHeader}>Focus Tree — личное приложение</div>
          <div
            style={styles.boardScroll}
            onWheel={(e) => {
              if (!e.ctrlKey && !e.metaKey) return;
              e.preventDefault();
              const delta = e.deltaY > 0 ? -0.08 : 0.08;
              setZoom((z) => Math.max(0.35, Math.min(2, +(z + delta).toFixed(2))));
            }}
            onMouseDown={(e) => {
              if (e.target !== e.currentTarget && e.target.closest("button")) return;
              if (!(e.button === 1 || e.altKey || e.shiftKey)) return;
              e.preventDefault();
              const startX = e.clientX;
              const startY = e.clientY;
              const initialPan = { ...pan };
              const onMove = (ev) => {
                const dx = ev.clientX - startX;
                const dy = ev.clientY - startY;
                setPan({ x: initialPan.x + dx, y: initialPan.y + dy });
              };
              const onUp = () => {
                window.removeEventListener("mousemove", onMove);
                window.removeEventListener("mouseup", onUp);
              };
              window.addEventListener("mousemove", onMove);
              window.addEventListener("mouseup", onUp);
            }}
          >
            <div style={{ ...styles.boardScaleWrap, width: boardWidth * zoom, height: boardHeight * zoom, transform: `translate(${pan.x}px, ${pan.y}px)` }}>
              <div style={{ ...styles.board, width: boardWidth, height: boardHeight, transform: `scale(${zoom})`, transformOrigin: "top left" }}>
                <EdgeLayer nodes={nodes} />
                {nodes.map((node) => (
                  <Node key={node.id} node={node} nodes={nodes} setNodes={setNodes} selectedId={selectedId} setSelectedId={setSelectedId} zoom={zoom} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  app: {
    minHeight: "100vh",
    background: "#0b0f17",
    color: "#e5e7eb",
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    padding: 16,
    boxSizing: "border-box",
  },
  layout: {
    maxWidth: 1500,
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "340px 1fr",
    gap: 16,
    alignItems: "start",
  },
  sidebar: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
    position: "sticky",
    top: 16,
  },
  panel: {
    background: "#0f1624",
    border: "1px solid #1f2a44",
    borderRadius: 18,
    padding: 16,
    boxShadow: "0 10px 30px rgba(0,0,0,.35)",
  },
  panelTitle: {
    fontSize: 18,
    fontWeight: 700,
    marginBottom: 12,
  },
  brandText: {
    fontSize: 13,
    lineHeight: 1.5,
    color: "#9aa4b2",
    marginBottom: 12,
  },
  pageList: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  pageItem: {
    display: "grid",
    gridTemplateColumns: "1fr auto",
    gap: 8,
    alignItems: "center",
    border: "1px solid #1f2a44",
    borderRadius: 12,
    padding: 6,
    background: "#0b1220",
  },
  pageButton: {
    textAlign: "left",
    border: "none",
    background: "transparent",
    color: "#cbd5e1",
    borderRadius: 8,
    padding: "8px 10px",
    fontSize: 14,
    cursor: "pointer",
  },
  pageActions: {
    display: "flex",
    gap: 6,
  },
  tinyBtn: {
    border: "1px solid #24324f",
    background: "#111827",
    color: "#cbd5e1",
    width: 30,
    height: 30,
    borderRadius: 8,
    cursor: "pointer",
  },
  progressRow: {
    display: "grid",
    gridTemplateColumns: "1fr auto",
    gap: 10,
    alignItems: "center",
    marginBottom: 12,
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    background: "#111a2e",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    background: "#4f46e5",
    borderRadius: 999,
  },
  progressText: {
    fontSize: 13,
    color: "#9aa4b2",
  },
  nextStepBox: {
    border: "1px solid #1f2a44",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    background: "#0b1220",
  },
  mutedLabel: {
    fontSize: 12,
    color: "#9aa4b2",
    marginBottom: 6,
  },
  nextTitle: {
    fontSize: 14,
    fontWeight: 600,
  },
  grid2: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 10,
  },
  zoomRow: {
    display: "grid",
    gridTemplateColumns: "48px 1fr 48px",
    gap: 8,
    alignItems: "center",
  },
  zoomValue: {
    textAlign: "center",
    fontSize: 14,
    fontWeight: 600,
    color: "#c7d2fe",
  },
  primaryBtn: {
    border: "1px solid #4f46e5",
    background: "#4f46e5",
    color: "#fff",
    borderRadius: 12,
    padding: "10px 12px",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
  },
  secondaryBtn: {
    border: "1px solid #24324f",
    background: "#0b1220",
    color: "#e5e7eb",
    borderRadius: 12,
    padding: "10px 12px",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #24324f",
    borderRadius: 12,
    padding: "10px 12px",
    fontSize: 14,
    marginBottom: 10,
    fontFamily: "inherit",
    background: "#0b1220",
    color: "#e5e7eb",
  },
  fieldLabel: {
    fontSize: 12,
    color: "#9aa4b2",
    marginBottom: 8,
    marginTop: 4,
  },
  checkboxList: {
    maxHeight: 180,
    overflow: "auto",
    border: "1px solid #1f2a44",
    borderRadius: 12,
    padding: 8,
    marginBottom: 10,
    background: "#0b1220",
  },
  checkboxItem: {
    display: "flex",
    gap: 8,
    alignItems: "center",
    fontSize: 14,
    padding: "6px 4px",
  },
  emptyText: {
    fontSize: 14,
    color: "#9aa4b2",
  },
  boardCard: {
    background: "#0f1624",
    border: "1px solid #1f2a44",
    borderRadius: 18,
    overflow: "hidden",
    boxShadow: "0 10px 30px rgba(0,0,0,.35)",
  },
  boardHeader: {
    padding: "14px 16px",
    borderBottom: "1px solid #1f2a44",
    fontSize: 16,
    fontWeight: 700,
    background: "#0b1220",
  },
  boardScroll: {
    overflow: "auto",
    height: "calc(100vh - 70px)",
    minHeight: 820,
    padding: 12,
    boxSizing: "border-box",
    cursor: "default",
  },
  boardScaleWrap: {
    position: "relative",
  },
  board: {
    position: "relative",
    backgroundImage: "linear-gradient(to right, rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.08) 1px, transparent 1px)",
    backgroundSize: `${GRID}px ${GRID}px`,
  },
  edgeLayer: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    overflow: "visible",
  },
  node: {
    position: "absolute",
    width: NODE_W,
    minHeight: NODE_H,
    border: "1px solid #24324f",
    borderRadius: 16,
    boxSizing: "border-box",
    padding: 12,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    cursor: "grab",
    userSelect: "none",
  },
  nodeHeader: {
    marginBottom: 8,
  },
  nodeTitleWrap: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  nodeTitle: {
    fontSize: 14,
    fontWeight: 700,
    lineHeight: 1.3,
    flex: 1,
    color: "#e5e7eb",
    minWidth: 0,
  },
  doneDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
    background: "#22c55e",
    boxShadow: "0 0 0 4px rgba(34,197,94,.12)",
    flexShrink: 0,
  },
  lockBadge: {
    fontSize: 11,
    color: "#fecaca",
    background: "#3b1118",
    border: "1px solid #7f1d1d",
    borderRadius: 999,
    padding: "4px 8px",
    opacity: 1,
  },
  nodeDesc: {
    fontSize: 12,
    color: "#9aa4b2",
    lineHeight: 1.45,
    minHeight: 34,
    marginBottom: 10,
  },
  nodeFooter: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  metaRow: {
    display: "flex",
    gap: 6,
    flexWrap: "wrap",
  },
  metaTag: {
    fontSize: 11,
    color: "#c7d2fe",
    background: "#0f1624",
    border: "1px solid #24324f",
    borderRadius: 999,
    padding: "4px 8px",
  },
};
