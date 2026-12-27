/**
 * Renders an astronomical sun-elevation curve across 05:00-20:00
 * with sunrise, sunset, and golden-hour bands highlighted.
 */
export default function SolarCurveChart({ solar, height = 240 }) {
  const curve = solar?.elevation_curve || []
  if (!curve.length) {
    return (
      <div
        style={{ height }}
        className="w-full rounded-lg border border-[rgba(31,27,22,0.09)] bg-[#f7f4ee] flex items-center justify-center text-sm text-[#7b7266]"
      >
        Solar elevation data unavailable
      </div>
    )
  }

  const width = 640
  const padLeft = 36
  const padRight = 16
  const padTop = 20
  const padBottom = 28
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const maxElev = Math.max(45, ...curve.map((p) => p.elevation))
  const minElev = Math.min(-15, ...curve.map((p) => p.elevation))
  const spanY = maxElev - minElev || 1

  const toX = (hourFloat) => padLeft + ((hourFloat - 5) / 15) * plotW
  const toY = (elev) => padTop + ((maxElev - elev) / spanY) * plotH

  const parseHour = (hhmm) => {
    if (!hhmm || !hhmm.includes(':')) return null
    const [h, m] = hhmm.split(':').map(Number)
    return h + m / 60
  }

  const points = curve.map((pt) => {
    const h = parseHour(pt.hour) ?? 12
    return { x: toX(h), y: toY(pt.elevation), elev: pt.elevation, hour: pt.hour }
  })

  // Build smooth SVG cubic path
  const linePath = points.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
    const prev = points[idx - 1]
    const cx = ((prev.x + pt.x) / 2).toFixed(1)
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
  }, '')

  const horizonY = toY(0)
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${horizonY.toFixed(1)} L ${points[0].x.toFixed(1)} ${horizonY.toFixed(1)} Z`

  const mgStart = parseHour(solar.morning_golden_start)
  const mgEnd = parseHour(solar.morning_golden_end)
  const egStart = parseHour(solar.evening_golden_start)
  const egEnd = parseHour(solar.evening_golden_end)
  const sunriseH = parseHour(solar.sunrise)
  const sunsetH = parseHour(solar.sunset)

  const gridHours = [6, 9, 12, 15, 18]

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none"
      role="img"
      aria-label={`Solar elevation chart for ${solar.date}`}
    >
      <defs>
        <linearGradient id="daylightFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b45309" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#b45309" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {/* Morning & evening golden hour bands */}
      {mgStart !== null && mgEnd !== null && (
        <rect
          x={toX(mgStart)}
          y={padTop}
          width={Math.max(4, toX(mgEnd) - toX(mgStart))}
          height={plotH}
          fill="#b45309"
          fillOpacity="0.1"
          rx="2"
        />
      )}
      {egStart !== null && egEnd !== null && (
        <rect
          x={toX(egStart)}
          y={padTop}
          width={Math.max(4, toX(egEnd) - toX(egStart))}
          height={plotH}
          fill="#b45309"
          fillOpacity="0.14"
          rx="2"
        />
      )}

      {/* Vertical grid lines */}
      {gridHours.map((h) => {
        const x = toX(h)
        return (
          <g key={h}>
            <line
              x1={x}
              y1={padTop}
              x2={x}
              y2={padTop + plotH}
              stroke="rgba(31,27,22,0.07)"
              strokeDasharray="3 3"
            />
            <text
              x={x}
              y={height - 8}
              textAnchor="middle"
              fill="#7b7266"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              {`${String(h).padStart(2, '0')}:00`}
            </text>
          </g>
        )
      })}

      {/* Horizon 0 degree line */}
      <line
        x1={padLeft}
        y1={horizonY}
        x2={width - padRight}
        y2={horizonY}
        stroke="rgba(31,27,22,0.16)"
      />
      <text
        x={padLeft - 6}
        y={horizonY + 3}
        textAnchor="end"
        fill="#7b7266"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
      >
        0°
      </text>

      {/* Sun elevation area & curve */}
      <path d={areaPath} fill="url(#daylightFill)" />
      <path d={linePath} fill="none" stroke="#1f1b16" strokeWidth="1.75" />

      {/* Sunrise & Sunset nodes */}
      {sunriseH !== null && (
        <g>
          <circle cx={toX(sunriseH)} cy={horizonY} r="4" fill="#b45309" />
          <text
            x={toX(sunriseH)}
            y={horizonY - 10}
            textAnchor="middle"
            fill="#92400e"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            {solar.sunrise}
          </text>
        </g>
      )}
      {sunsetH !== null && (
        <g>
          <circle cx={toX(sunsetH)} cy={horizonY} r="4" fill="#b45309" />
          <text
            x={toX(sunsetH)}
            y={horizonY - 10}
            textAnchor="middle"
            fill="#92400e"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            {solar.sunset}
          </text>
        </g>
      )}
    </svg>
  )
}
