import RiskMeter from './RiskMeter.jsx'
import FindingCard from './FindingCard.jsx'
import MetadataTable from './MetadataTable.jsx'

export default function ReportView({ report, onReset }) {
  const { document_name, file_type, metadata_risk_score, metadata_risk_level,
    summary, extracted_metadata, findings, recommended_action } = report

  const levelColor = metadata_risk_level === 'High' ? '#ef4444'
    : metadata_risk_level === 'Medium' ? '#f59e0b' : '#22c55e'

  const downloadJSON = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `metacheck_${document_name.replace(/\s+/g, '_')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={styles.wrapper} className="animate-fade-up">
      {/* Header */}
      <div style={styles.topBar}>
        <div>
          <p style={styles.docName}>{document_name}</p>
          <p style={styles.docType}>{file_type}</p>
        </div>
        <div style={styles.topActions}>
          <button style={styles.dlBtn} onClick={downloadJSON}>⬇ Export JSON</button>
          <button style={styles.resetBtn} onClick={onReset}>← New File</button>
        </div>
      </div>

      {/* Risk overview */}
      <div style={styles.riskCard}>
        <div style={styles.meterCol}>
          <RiskMeter score={metadata_risk_score} level={metadata_risk_level} />
        </div>
        <div style={styles.summaryCol}>
          <div style={{ ...styles.levelTag, color: levelColor, borderColor: levelColor + '40', background: levelColor + '12' }}>
            {metadata_risk_level} Metadata Risk
          </div>
          <p style={styles.summary}>{summary}</p>
          <div style={styles.actionBox}>
            <span style={styles.actionLabel}>Recommended action</span>
            <p style={styles.action}>{recommended_action}</p>
          </div>
        </div>
      </div>

      {/* Findings */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <span style={styles.sectionTitle}>Findings</span>
          <span style={styles.badge}>{findings.length}</span>
        </div>
        {findings.length === 0 ? (
          <div style={styles.noFindings}>✓ No suspicious patterns detected</div>
        ) : (
          <div style={styles.findingsList}>
            {findings.map((f, i) => <FindingCard key={i} finding={f} index={i} />)}
          </div>
        )}
      </section>

      {/* Metadata */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <span style={styles.sectionTitle}>Extracted Metadata</span>
        </div>
        <div style={styles.metaCard}>
          <MetadataTable metadata={extracted_metadata} />
        </div>
      </section>

      {/* Disclaimer */}
      <p style={styles.disclaimer}>
        ⚠ MetaCheck is a metadata analysis tool, not a forensic authority. Findings
        indicate possible inconsistencies only. They should be evaluated alongside
        other evidence and must not be treated as proof of tampering.
      </p>
    </div>
  )
}

const styles = {
  wrapper: { display: 'flex', flexDirection: 'column', gap: 24, width: '100%' },

  topBar: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
    flexWrap: 'wrap',
  },
  docName: { fontWeight: 700, fontSize: 17, color: '#e8eaf0', wordBreak: 'break-all' },
  docType: { fontSize: 12, color: '#6b7280', fontFamily: "'Space Mono', monospace", marginTop: 2 },

  topActions: { display: 'flex', gap: 8, flexShrink: 0 },
  dlBtn: {
    background: 'transparent',
    border: '1px solid #2a2f3a',
    color: '#9ca3af',
    borderRadius: 8,
    padding: '7px 14px',
    fontSize: 13,
    cursor: 'pointer',
    fontFamily: "'DM Sans', sans-serif",
    fontWeight: 500,
  },
  resetBtn: {
    background: 'transparent',
    border: '1px solid #2a2f3a',
    color: '#00d4d4',
    borderRadius: 8,
    padding: '7px 14px',
    fontSize: 13,
    cursor: 'pointer',
    fontFamily: "'DM Sans', sans-serif",
    fontWeight: 500,
  },

  riskCard: {
    background: '#111318',
    border: '1px solid #22262f',
    borderRadius: 14,
    padding: '28px 28px',
    display: 'flex',
    gap: 32,
    alignItems: 'flex-start',
    flexWrap: 'wrap',
  },
  meterCol: { flexShrink: 0 },
  summaryCol: { flex: 1, minWidth: 240, display: 'flex', flexDirection: 'column', gap: 14 },
  levelTag: {
    display: 'inline-block',
    padding: '4px 14px',
    borderRadius: 100,
    fontSize: 12,
    fontWeight: 700,
    fontFamily: "'Space Mono', monospace",
    border: '1px solid',
    letterSpacing: '0.04em',
    alignSelf: 'flex-start',
  },
  summary: { fontSize: 14, color: '#9ca3af', lineHeight: 1.7 },
  actionBox: {
    background: '#0a0c10',
    border: '1px solid #22262f',
    borderRadius: 10,
    padding: '12px 16px',
  },
  actionLabel: { fontSize: 10, color: '#4b5563', fontFamily: "'Space Mono', monospace", letterSpacing: '0.08em', textTransform: 'uppercase', display: 'block', marginBottom: 4 },
  action: { fontSize: 13, color: '#e8eaf0', lineHeight: 1.6 },

  section: { display: 'flex', flexDirection: 'column', gap: 14 },
  sectionHeader: { display: 'flex', alignItems: 'center', gap: 10 },
  sectionTitle: { fontSize: 13, fontWeight: 600, color: '#6b7280', fontFamily: "'Space Mono', monospace", letterSpacing: '0.05em', textTransform: 'uppercase' },
  badge: {
    background: '#22262f',
    color: '#9ca3af',
    borderRadius: 100,
    padding: '1px 9px',
    fontSize: 12,
    fontFamily: "'Space Mono', monospace",
  },

  findingsList: { display: 'flex', flexDirection: 'column', gap: 10 },
  noFindings: {
    padding: '20px',
    background: '#0d1a0d',
    border: '1px solid #1a3a1a',
    borderRadius: 10,
    color: '#22c55e',
    fontSize: 14,
    fontWeight: 500,
  },

  metaCard: {
    background: '#111318',
    border: '1px solid #22262f',
    borderRadius: 12,
    padding: '20px 24px',
  },

  disclaimer: {
    fontSize: 12,
    color: '#4b5563',
    lineHeight: 1.6,
    borderTop: '1px solid #1a1d25',
    paddingTop: 20,
    fontStyle: 'italic',
  },
}
