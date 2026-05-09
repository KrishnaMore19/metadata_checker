export default function FindingCard({ finding, index }) {
  const { title, severity, confidence, explanation } = finding

  const severityConfig = {
    High:   { color: '#ef4444', bg: '#1a0a0a', border: '#3d1515', dot: '#ef4444' },
    Medium: { color: '#f59e0b', bg: '#1a1400', border: '#3d3000', dot: '#f59e0b' },
    Low:    { color: '#6b7280', bg: '#111318', border: '#22262f', dot: '#4b5563' },
  }
  const cfg = severityConfig[severity] || severityConfig.Low
  const confPct = Math.round((confidence || 0) * 100)

  return (
    <div style={{
      ...styles.card,
      background: cfg.bg,
      border: `1px solid ${cfg.border}`,
      animationDelay: `${index * 0.07}s`,
    }} className="animate-fade-up">
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ ...styles.dot, background: cfg.dot }} />
          <span style={styles.title}>{title}</span>
        </div>
        <div style={styles.badges}>
          <span style={{ ...styles.badge, color: cfg.color, borderColor: cfg.border }}>
            {severity}
          </span>
          <span style={styles.confBadge} title="Confidence score">
            {confPct}%
          </span>
        </div>
      </div>

      {/* Confidence bar */}
      <div style={styles.barTrack}>
        <div style={{ ...styles.barFill, width: `${confPct}%`, background: cfg.color }} />
      </div>

      <p style={styles.explanation}>{explanation}</p>
    </div>
  )
}

const styles = {
  card: {
    borderRadius: 10,
    padding: '14px 18px',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    flexShrink: 0,
    marginTop: 4,
  },
  title: {
    fontWeight: 600,
    color: '#e8eaf0',
    fontSize: 14,
    lineHeight: 1.4,
  },
  badges: { display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 },
  badge: {
    fontSize: 11,
    fontWeight: 700,
    fontFamily: "'Space Mono', monospace",
    border: '1px solid',
    borderRadius: 6,
    padding: '2px 8px',
    letterSpacing: '0.04em',
  },
  confBadge: {
    fontSize: 11,
    fontFamily: "'Space Mono', monospace",
    color: '#6b7280',
    border: '1px solid #22262f',
    borderRadius: 6,
    padding: '2px 8px',
  },
  barTrack: {
    height: 3,
    background: '#22262f',
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 2,
    transition: 'width 0.6s ease',
    opacity: 0.7,
  },
  explanation: {
    fontSize: 13,
    color: '#9ca3af',
    lineHeight: 1.6,
  },
}
