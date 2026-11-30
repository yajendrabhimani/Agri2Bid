// src/pages/admin/AdminCharts.jsx
// Dependency-free charts drawn with SVG. Every chart measures its own width,
// so lines and text stay crisp at any screen size.
import { useEffect, useMemo, useRef, useState } from "react";
import { formatDateTime, formatMoney, formatShort } from "./adminShared";

const reducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const useWidth = (ref) => {
    const [width, setWidth] = useState(0);
    useEffect(() => {
        if (!ref.current) return;
        const observer = new ResizeObserver(([entry]) =>
            setWidth(Math.floor(entry.contentRect.width))
        );
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [ref]);
    return width;
};

// flips to true one frame after mount so CSS transitions can "grow in"
const useReady = () => {
    const [ready, setReady] = useState(reducedMotion);
    useEffect(() => {
        if (ready) return;
        const id = requestAnimationFrame(() => setReady(true));
        return () => cancelAnimationFrame(id);
    }, [ready]);
    return [ready, setReady];
};

// "nice" axis values, e.g. (0, 7) -> 0,2,4,6,8
const niceTicks = (min, max, count = 4) => {
    const span = max - min || Math.max(Math.abs(max), 1);
    const rough = span / count;
    const mag = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rough);
    const start = Math.floor(min / step) * step;
    const end = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = start; v <= end + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
    return ticks;
};

const roundedTop = (x, top, w, h, r) => {
    const rr = Math.min(r, w / 2, h);
    return `M${x},${top + h} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + w - rr} Q${x + w},${top} ${x + w},${top + rr} V${top + h} Z`;
};

// smooth curve through points (Catmull-Rom -> Bezier), kept inside the plot
const smoothPath = (pts, yMin, yMax) => {
    const clamp = (v) => Math.min(Math.max(v, yMin), yMax);
    return pts.reduce((d, p, i, a) => {
        if (i === 0) return `M${p.x},${p.y}`;
        const p0 = a[i - 2] || a[i - 1], p1 = a[i - 1], p3 = a[i + 1] || p;
        const c1 = [p1.x + (p.x - p0.x) / 6, clamp(p1.y + (p.y - p0.y) / 6)];
        const c2 = [p.x - (p3.x - p1.x) / 6, clamp(p.y - (p3.y - p1.y) / 6)];
        return `${d} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p.x},${p.y}`;
    }, "");
};

/* ================================================================== */
/* Sparkline - tiny trend line for stat cards                          */
/* ================================================================== */
export const Sparkline = ({ values, className = "" }) => {
    if (values.length < 2) return null;
    const W = 96, H = 32;
    const max = Math.max(...values, 1);
    const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 3 - (v / max) * (H - 8)]);
    const line = pts.map((p) => p.join(",")).join(" ");

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden="true">
            <polygon points={`0,${H} ${line} ${W},${H}`} fill="currentColor" opacity=".12" />
            <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="3" fill="currentColor" />
        </svg>
    );
};

/* ================================================================== */
/* Donut - hover a slice (or its legend row) to focus it               */
/* ================================================================== */
export const Donut = ({ segments, centerLabel, compact = false }) => {
    const [hover, setHover] = useState(null);
    const [ready] = useReady();

    const R = 54, C = 2 * Math.PI * R;
    const total = segments.reduce((s, x) => s + x.value, 0);
    const focus = hover != null ? segments[hover] : null;
    let offset = 0;

    return (
        <div className={`flex items-center gap-5 ${compact ? "flex-row" : "flex-col"}`}>
            <div className={`relative ${compact ? "h-28 w-28 shrink-0" : "h-40 w-40"}`}>
                <svg viewBox="0 0 140 140" className="h-full w-full" role="img" aria-label={centerLabel}>
                    <circle cx="70" cy="70" r={R} fill="none" stroke="#eef3ec" strokeWidth="14" />
                    {segments.map((s, i) => {
                        const length = total ? (s.value / total) * C : 0;
                        const gap = segments.filter((x) => x.value > 0).length > 1 && length > 0 ? 3 : 0;
                        const dash = ready ? Math.max(length - gap, 0) : 0;
                        const node = (
                            <circle
                                key={s.label}
                                cx="70" cy="70" r={R}
                                fill="none"
                                stroke={s.color}
                                strokeWidth={hover === i ? 18 : 14}
                                strokeDasharray={`${dash} ${C - dash}`}
                                strokeDashoffset={-offset}
                                transform="rotate(-90 70 70)"
                                opacity={hover != null && hover !== i ? 0.3 : 1}
                                style={{ transition: "stroke-dasharray .9s cubic-bezier(.2,.8,.2,1), stroke-width .2s, opacity .2s" }}
                                onMouseEnter={() => setHover(i)}
                                onMouseLeave={() => setHover(null)}
                            />
                        );
                        offset += length;
                        return node;
                    })}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className={`font-bold tabular-nums text-gray-900 ${compact ? "text-2xl" : "text-3xl"}`}>
                        {(focus ? focus.value : total).toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs font-medium text-gray-500">{focus ? focus.label : centerLabel}</span>
                </div>
            </div>

            <ul className={`space-y-1 ${compact ? "min-w-0 flex-1" : "w-full"}`}>
                {segments.map((s, i) => (
                    <li
                        key={s.label}
                        onMouseEnter={() => setHover(i)}
                        onMouseLeave={() => setHover(null)}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm transition ${hover === i ? "bg-gray-50" : ""}`}
                    >
                        <span className="flex items-center gap-2 font-medium text-gray-700">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                            {s.label}
                        </span>
                        <span className="text-gray-500">
                            <b className="mr-2 font-bold text-gray-900">{s.value.toLocaleString("en-IN")}</b>
                            {total ? Math.round((s.value / total) * 100) : 0}%
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

/* ================================================================== */
/* WeeklyTrend - bars or smooth line, with average line                */
/* ================================================================== */
export const WeeklyTrend = ({ data, todayName }) => {
    const wrapRef = useRef(null);
    const width = useWidth(wrapRef);
    const [mode, setMode] = useState("bars");
    const [active, setActive] = useState(null);
    const [ready, setReady] = useReady();

    const todayIdx = Math.max(0, data.findIndex((d) => d.day === todayName));
    const shownIdx = active ?? todayIdx;
    const shown = data[shownIdx];

    const total = data.reduce((s, d) => s + d.total, 0);
    const max = Math.max(...data.map((d) => d.total));
    const average = total / (todayIdx + 1);
    const busiest = max > 0 ? data.find((d) => d.total === max) : null;

    const ticks = niceTicks(0, Math.max(max, 4));
    const yMax = ticks[ticks.length - 1];

    const H = 280, L = 34, R = 12, T = 18, B = 30;
    const plotW = Math.max(width - L - R, 0);
    const plotH = H - T - B;
    const band = plotW / 7;
    const cx = (i) => L + band * (i + 0.5);
    const y = (v) => T + plotH - (v / yMax) * plotH;
    const barW = Math.min(band * 0.5, 44);

    const linePts = data.slice(0, todayIdx + 1).map((d, i) => ({ x: cx(i), y: y(d.total), d }));
    const status = shownIdx === todayIdx ? " · today" : shownIdx > todayIdx ? " · upcoming" : "";

    const switchMode = (next) => {
        if (next === mode) return;
        setMode(next);
        setReady(false);
    };

    return (
        <section className="rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2 className="text-lg font-bold text-green-900!">Auctions created this week</h2>
                    <p className="text-sm text-gray-500">Monday to Sunday (IST)</p>
                </div>

                <div className="flex items-center gap-5">
                    <div className="text-right" aria-live="polite">
                        <p className="text-xs text-gray-500">{shown.day}{status}</p>
                        <p className="text-2xl font-bold tabular-nums text-green-800">
                            {shown.total}{" "}
                            <span className="text-sm font-medium text-gray-500">
                                {shown.total === 1 ? "auction" : "auctions"}
                            </span>
                        </p>
                    </div>

                    <div className="inline-flex rounded-full bg-gray-100 p-0.5 text-xs font-semibold">
                        {["bars", "line"].map((m) => (
                            <button
                                key={m}
                                onClick={() => switchMode(m)}
                                aria-pressed={mode === m}
                                className={`rounded-full px-3 py-1 capitalize transition ${mode === m ? "bg-white text-green-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div ref={wrapRef} className="mt-3 w-full" onMouseLeave={() => setActive(null)}>
                {width > 0 && (
                    <svg width={width} height={H} role="group" aria-label="Auctions created per day this week">
                        <defs>
                            <linearGradient id="wt-past" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#4ade80" />
                                <stop offset="100%" stopColor="#16a34a" />
                            </linearGradient>
                            <linearGradient id="wt-today" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#15803d" />
                                <stop offset="100%" stopColor="#14532d" />
                            </linearGradient>
                            <linearGradient id="wt-area" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#16a34a" stopOpacity=".28" />
                                <stop offset="100%" stopColor="#16a34a" stopOpacity="0" />
                            </linearGradient>
                        </defs>

                        {/* grid + y labels */}
                        {ticks.map((v) => (
                            <g key={v}>
                                <line x1={L} x2={L + plotW} y1={y(v)} y2={y(v)} stroke={v === 0 ? "#d1d5db" : "#eef0ee"} strokeDasharray={v === 0 ? "0" : "4 4"} />
                                <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#9ca3af">{v}</text>
                            </g>
                        ))}

                        {/* highlighted day */}
                        {active != null && (
                            <rect x={L + band * active + 3} y={T} width={band - 6} height={plotH} rx="10" fill="#f0fdf4" />
                        )}

                        {/* average line */}
                        {total > 0 && (
                            <g>
                                <line x1={L} x2={L + plotW} y1={y(average)} y2={y(average)} stroke="#d97706" strokeWidth="1.5" strokeDasharray="5 4" />
                                <text x={L + plotW} y={y(average) - 6} textAnchor="end" fontSize="11" fontWeight="600" fill="#b45309">
                                    avg {average.toFixed(1)}/day
                                </text>
                            </g>
                        )}

                        {/* bars */}
                        {mode === "bars" && data.map((d, i) => {
                            const future = i > todayIdx;
                            const h = future ? 4 : (d.total / yMax) * plotH;
                            const x = cx(i) - barW / 2;
                            const fill = future ? "#e5e7eb" : i === todayIdx || i === active ? "url(#wt-today)" : "url(#wt-past)";

                            return (
                                <g key={d.day} pointerEvents="none">
                                    <g style={{ transformBox: "fill-box", transformOrigin: "center bottom", transform: ready ? "scaleY(1)" : "scaleY(0)", transition: `transform .7s cubic-bezier(.2,.8,.2,1) ${i * 60}ms` }}>
                                        <path d={roundedTop(x, T + plotH - h, barW, h, 8)} fill={fill} />
                                    </g>
                                    {!future && d.total > 0 && (
                                        <text x={cx(i)} y={y(d.total) - 7} textAnchor="middle" fontSize="12" fontWeight="700" fill="#374151"
                                            style={{ opacity: ready ? 1 : 0, transition: "opacity .4s .5s" }}>
                                            {d.total}
                                        </text>
                                    )}
                                </g>
                            );
                        })}

                        {/* line */}
                        {mode === "line" && linePts.length > 0 && (
                            <g pointerEvents="none">
                                {linePts.length > 1 && (
                                    <>
                                        <path
                                            d={`${smoothPath(linePts, T, T + plotH)} L${linePts[linePts.length - 1].x},${T + plotH} L${linePts[0].x},${T + plotH} Z`}
                                            fill="url(#wt-area)"
                                            style={{ opacity: ready ? 1 : 0, transition: "opacity .9s" }}
                                        />
                                        <path
                                            d={smoothPath(linePts, T, T + plotH)}
                                            fill="none" stroke="#15803d" strokeWidth="3" strokeLinecap="round"
                                            pathLength="1" strokeDasharray="1" strokeDashoffset={ready ? 0 : 1}
                                            style={{ transition: "stroke-dashoffset 1s ease-out" }}
                                        />
                                    </>
                                )}
                                {linePts.map((p, i) => (
                                    <g key={p.d.day} style={{ opacity: ready ? 1 : 0, transition: `opacity .4s ${0.5 + i * 0.08}s` }}>
                                        <circle cx={p.x} cy={p.y} r={i === active ? 6 : 4} fill="#fff" stroke="#15803d" strokeWidth="2.5" />
                                        <text x={p.x} y={p.y - 12} textAnchor="middle" fontSize="12" fontWeight="700" fill="#374151">{p.d.total}</text>
                                    </g>
                                ))}
                            </g>
                        )}

                        {/* x labels */}
                        {data.map((d, i) => (
                            <text key={d.day} x={cx(i)} y={H - 9} textAnchor="middle" fontSize="12"
                                fontWeight={i === todayIdx ? 700 : 500} fill={i === todayIdx ? "#166534" : "#6b7280"}>
                                {d.day.slice(0, 3)}
                            </text>
                        ))}

                        {/* hit areas (on top, keyboard-focusable) */}
                        {data.map((d, i) => (
                            <rect
                                key={d.day}
                                x={L + band * i} y={T} width={band} height={plotH + B}
                                fill="transparent" tabIndex={0} role="img"
                                aria-label={`${d.day}: ${d.total} auctions`}
                                style={{ outline: "none", cursor: "pointer" }}
                                onMouseEnter={() => setActive(i)}
                                onFocus={() => setActive(i)}
                                onBlur={() => setActive(null)}
                                onClick={() => setActive(i)}
                            />
                        ))}
                    </svg>
                )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-gray-100 pt-4 text-center">
                <div>
                    <p className="text-xs text-gray-500">This week</p>
                    <p className="text-lg font-bold text-gray-900">{total}</p>
                </div>
                <div>
                    <p className="text-xs text-gray-500">Busiest day</p>
                    <p className="text-lg font-bold text-gray-900">{busiest ? busiest.day.slice(0, 3) : "-"}</p>
                </div>
                <div>
                    <p className="text-xs text-gray-500">Daily average</p>
                    <p className="text-lg font-bold text-gray-900">{average.toFixed(1)}</p>
                </div>
            </div>
        </section>
    );
};

/* ================================================================== */
/* BidChart - price over time as a step line, hover for bid details    */
/* ================================================================== */
export const BidChart = ({ bids, startingPrice }) => {
    const wrapRef = useRef(null);
    const width = useWidth(wrapRef);
    const [hover, setHover] = useState(null);
    const [ready] = useReady();

    const asc = useMemo(() => [...bids].reverse(), [bids]); // oldest -> newest
    const enough = asc.length >= 2;

    const times = asc.map((b) => new Date(b.createdAt).getTime());
    const amounts = asc.map((b) => b.amount);
    const t0 = times[0], span = (times[times.length - 1] - t0) || 1;
    const hasStart = Number.isFinite(startingPrice) && startingPrice > 0;
    const lo = enough ? Math.min(hasStart ? startingPrice : amounts[0], ...amounts) : 0;
    const hi = enough ? Math.max(...amounts) : 1;
    const ticks = niceTicks(lo, hi, 4);
    const yMin = ticks[0], yMax = ticks[ticks.length - 1];

    const H = 270, L = 54, R = 18, T = 18, B = 38;
    const plotW = Math.max(width - L - R, 0);
    const plotH = H - T - B;
    const x = (t) => L + ((t - t0) / span) * plotW;
    const y = (v) => T + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;

    const pts = asc.map((b, i) => ({ b, n: i + 1, prev: asc[i - 1], x: x(times[i]), y: y(b.amount) }));
    const step = pts.reduce((d, p, i) => (i === 0 ? `M${p.x},${p.y}` : `${d} H${p.x} V${p.y}`), "");
    const area = pts.length ? `${step} V${T + plotH} H${pts[0].x} Z` : "";

    const xTickCount = width < 480 ? 2 : 4;
    const xTicks = Array.from({ length: xTickCount }, (_, i) => t0 + (span * i) / (xTickCount - 1));
    const fmt = (t) => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

    const onMove = (e) => {
        const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
        let best = 0;
        pts.forEach((p, i) => { if (Math.abs(p.x - px) < Math.abs(pts[best].x - px)) best = i; });
        setHover(best);
    };

    const tip = hover != null ? pts[hover] : null;

    return (
        <section className="rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm lg:col-span-2">
            <h2 className="text-lg font-bold text-green-900!">Bid progression</h2>
            <p className="text-sm text-gray-500">The leading price over time. Hover to inspect each bid.</p>

            {!enough ? (
                <p className="py-16 text-center text-sm text-gray-500">
                    A chart appears once an auction has at least two bids.
                </p>
            ) : (
                <div ref={wrapRef} className="relative mt-3 w-full">
                    {width > 0 && (
                        <svg width={width} height={H} onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label="Bid amounts over time" style={{ touchAction: "pan-y" }}>
                            <defs>
                                <linearGradient id="bc-area" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#16a34a" stopOpacity=".25" />
                                    <stop offset="100%" stopColor="#16a34a" stopOpacity="0" />
                                </linearGradient>
                            </defs>

                            {ticks.map((v) => (
                                <g key={v}>
                                    <line x1={L} x2={L + plotW} y1={y(v)} y2={y(v)} stroke="#eef0ee" strokeDasharray="4 4" />
                                    <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#9ca3af">₹{formatShort(v)}</text>
                                </g>
                            ))}

                            {hasStart && (
                                <g>
                                    <line x1={L} x2={L + plotW} y1={y(startingPrice)} y2={y(startingPrice)} stroke="#d97706" strokeWidth="1.5" strokeDasharray="5 4" />
                                    <text x={L + plotW} y={y(startingPrice) - 6} textAnchor="end" fontSize="11" fontWeight="600" fill="#b45309">
                                        Starting price {formatMoney(startingPrice)}
                                    </text>
                                </g>
                            )}

                            <path d={area} fill="url(#bc-area)" style={{ opacity: ready ? 1 : 0, transition: "opacity .9s" }} />
                            <path d={step} fill="none" stroke="#15803d" strokeWidth="2.5" strokeLinejoin="round"
                                pathLength="1" strokeDasharray="1" strokeDashoffset={ready ? 0 : 1}
                                style={{ transition: "stroke-dashoffset 1.2s ease-out" }} />

                            {tip && <line x1={tip.x} x2={tip.x} y1={T} y2={T + plotH} stroke="#86a98f" strokeDasharray="3 3" />}

                            {pts.map((p, i) => (
                                <circle key={p.b._id ?? i} cx={p.x} cy={p.y}
                                    r={i === hover ? 6 : i === pts.length - 1 ? 5 : 3.5}
                                    fill={i === pts.length - 1 ? "#15803d" : "#fff"}
                                    stroke="#15803d" strokeWidth="2.5"
                                    style={{ transition: "r .15s", opacity: ready ? 1 : 0 }} />
                            ))}

                            {xTicks.map((t, i) => (
                                <text key={i} x={x(t)} y={H - 12} fontSize="11" fill="#6b7280"
                                    textAnchor={i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle"}>
                                    {fmt(t)}
                                </text>
                            ))}
                        </svg>
                    )}

                    {tip && (
                        <div
                            className="pointer-events-none absolute z-10 min-w-40 rounded-xl border border-green-900/10 bg-white px-3 py-2 text-xs shadow-lg"
                            style={{ left: Math.min(Math.max(tip.x, 90), width - 90), top: Math.max(tip.y - 12, 8), transform: "translate(-50%, -100%)" }}
                        >
                            <p className="font-semibold text-gray-500">Bid #{tip.n}</p>
                            <p className="mt-0.5 text-base font-bold text-green-800">{formatMoney(tip.b.amount)}</p>
                            <p className="font-medium text-gray-800">{tip.b.buyer?.name ?? "Deleted user"}</p>
                            <p className="text-gray-500">
                                {tip.prev ? `+${formatMoney(tip.b.amount - tip.prev.amount)} · ` : "Opening bid · "}
                                {formatDateTime(tip.b.createdAt)}
                            </p>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
};