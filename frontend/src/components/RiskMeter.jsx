export default function RiskMeter({ score, level }) {
  const color = level === 'High' ? '#ef4444' : level === 'Medium' ? '#f59e0b' : '#22c55e'
  const pct = Math.min(score, 100)

  // SVG arc
  const r = 68
  const cx = 90
  const cy = 90
  const startAngle = -210
  const endAngle = 30
  const totalDeg = endAngle - startAngle

  const toRad = (deg) => (deg * Math.PI) / 180
  const polarToCart = (deg, radius) => ({
    x: cx + radius * Math.cos(toRad(deg)),
    y: cy + radius * Math.sin(toRad(deg)),
  })

  const arcPath = (start, end, r) => {
    const s = polarToCart(start, r)
    const e = polarToCart(end, r)
    const large = end - start > 180 ? 1 : 0
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`
  }

  const fillEnd = startAngle + (pct / 100) * totalDeg

  return (
    <div style={styles.wrapper}>
      <svg width={180} height={120} viewBox="0 0 180 120">
        {/* Track */}
        <path
          d={arcPath(startAngle, endAngle, r)}
          fill="none"
          stroke="#22262f"
          strokeWidth={10}
          strokeLinecap="round"
        />
        {/* Fill */}
        {pct > 0 && (
          <path
            d={arcPath(startAngle, fillEnd, r)}
            fill="none"
            stroke={color}
            strokeWidth={10}
            strokeLinecap="round"
            style={{ transition: 'all 0.8s ease' }}
          />
        )}
        {/* Score */}
        <text x={cx} y={cy + 8} textAnchor="middle" fill={color}
          style={{ fontSize: 28, fontWeight: 700, fontFamily: "'Space Mono', monospace" }}>
          {score}
        </text>
        <text x={cx} y={cy + 26} textAnchor="middle" fill="#6b7280"
          style={{ fontSize: 11, fontFamily: "'Space Mono', monospace" }}>
          / 100
        </text>
      </svg>

      <div style={{ ...styles.badge, background: color + '1a', border: `1px solid ${color}40`, color }}>
        {level} Risk
      </div>

      {/* Scale labels */}
      <div style={styles.labels}>
        <span style={{ color: '#22c55e' }}>LOW</span>
        <span style={{ color: '#f59e0b' }}>MED</span>
        <span style={{ color: '#ef4444' }}>HIGH</span>
      </div>
    </div>
  )
}

const styles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    padding: '4px 16px',
    borderRadius: 100,
    fontSize: 13,
    fontWeight: 700,
    letterSpacing: '0.05em',
    fontFamily: "'Space Mono', monospace",
  },
  labels: {
    display: 'flex',
    gap: 24,
    fontSize: 10,
    fontFamily: "'Space Mono', monospace",
    letterSpacing: '0.08em',
    opacity: 0.6,
  },
}
