export default function MetadataTable({ metadata }) {
  const skip = ['raw_info', 'file_name', 'file_type', 'extraction_error', 'xmp_fields', 'xmp_mismatches']

  const formatVal = (key, val) => {
    if (val === null || val === undefined) return <span style={styles.nil}>—</span>
    if (Array.isArray(val)) {
      if (val.length === 0) return <span style={styles.nil}>none</span>
      return <span>{val.length} item(s)</span>
    }
    if (typeof val === 'object') return <span style={styles.nil}>[object]</span>
    if (typeof val === 'boolean') return val
      ? <span style={styles.yes}>YES</span>
      : <span style={styles.no}>NO</span>
    if (key === 'file_size') return (val / 1024).toFixed(1) + ' KB'
    if (typeof val === 'number') return String(val)
    return String(val)
  }

  const label = (key) => key.replace(/_/g, ' ').replace(/\w/g, c => c.toUpperCase())

  const rows = Object.entries(metadata).filter(([k]) => !skip.includes(k))
  const xmpMismatches = metadata.xmp_mismatches || []
  const xmpFields = metadata.xmp_fields || {}

  return (
    <div style={styles.wrapper}>
      <table style={styles.table}>
        <tbody>
          {rows.map(([key, val]) => (
            <tr key={key} style={styles.row}>
              <td style={styles.key}>{label(key)}</td>
              <td style={styles.val}>{formatVal(key, val)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* XMP vs DocInfo mismatch table */}
      {xmpMismatches.length > 0 && (
        <details style={styles.details} open>
          <summary style={{...styles.summary, color: '#f59e0b'}}>
            ⚠ XMP vs DocInfo mismatches ({xmpMismatches.length} field{xmpMismatches.length > 1 ? 's' : ''})
          </summary>
          <div style={styles.raw}>
            <div style={styles.mismatchHeader}>
              <span style={{...styles.mismatchCell, color: '#6b7280'}}>Field</span>
              <span style={{...styles.mismatchCell, color: '#6b7280'}}>DocInfo value</span>
              <span style={{...styles.mismatchCell, color: '#6b7280'}}>XMP value</span>
            </div>
            {xmpMismatches.map(m => (
              <div key={m.field} style={styles.mismatchRow}>
                <span style={{...styles.mismatchCell, color: '#00d4d4', fontFamily: "'Space Mono',monospace", fontSize: 11}}>{m.field}</span>
                <span style={{...styles.mismatchCell, color: '#f59e0b', fontSize: 12}}>{m.docinfo_value}</span>
                <span style={{...styles.mismatchCell, color: '#f59e0b', fontSize: 12}}>{m.xmp_value}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* XMP fields panel */}
      {Object.keys(xmpFields).length > 0 && (
        <details style={styles.details}>
          <summary style={styles.summary}>XMP Metadata Fields ({Object.keys(xmpFields).length})</summary>
          <div style={styles.raw}>
            {Object.entries(xmpFields).map(([k, v]) => (
              <div key={k} style={styles.rawRow}>
                <span style={styles.rawKey}>{k}</span>
                <span style={styles.rawVal}>{String(v)}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Raw info */}
      {metadata.raw_info && Object.keys(metadata.raw_info).length > 0 && (
        <details style={styles.details}>
          <summary style={styles.summary}>Raw PDF Info Dictionary</summary>
          <div style={styles.raw}>
            {Object.entries(metadata.raw_info).map(([k, v]) => (
              <div key={k} style={styles.rawRow}>
                <span style={styles.rawKey}>{k}</span>
                <span style={styles.rawVal}>{String(v)}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}

const styles = {
  wrapper: { display: 'flex', flexDirection: 'column', gap: 12 },
  table: { width: '100%', borderCollapse: 'collapse' },
  row: { borderBottom: '1px solid #1a1d25' },
  key: { padding: '9px 0', color: '#6b7280', fontSize: 12, fontFamily: "'Space Mono', monospace", width: '38%', verticalAlign: 'top', paddingRight: 12, letterSpacing: '0.02em' },
  val: { padding: '9px 0', color: '#e8eaf0', fontSize: 13, wordBreak: 'break-all', verticalAlign: 'top' },
  nil: { color: '#2a2f3a', fontFamily: "'Space Mono', monospace" },
  yes: { color: '#22c55e', fontFamily: "'Space Mono', monospace", fontSize: 12, fontWeight: 700 },
  no: { color: '#6b7280', fontFamily: "'Space Mono', monospace", fontSize: 12 },
  details: { marginTop: 4 },
  summary: { cursor: 'pointer', fontSize: 12, color: '#6b7280', fontFamily: "'Space Mono', monospace", letterSpacing: '0.03em', padding: '8px 0', userSelect: 'none' },
  raw: { background: '#0a0c10', border: '1px solid #22262f', borderRadius: 8, padding: 14, marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 },
  mismatchHeader: { display: 'flex', gap: 12, paddingBottom: 6, borderBottom: '1px solid #22262f', marginBottom: 4 },
  mismatchRow: { display: 'flex', gap: 12, padding: '3px 0' },
  mismatchCell: { flex: 1, fontSize: 12, wordBreak: 'break-all' },
  rawRow: { display: 'flex', gap: 12, flexWrap: 'wrap' },
  rawKey: { color: '#00d4d4', fontFamily: "'Space Mono', monospace", fontSize: 11, minWidth: 180 },
  rawVal: { color: '#9ca3af', fontFamily: "'Space Mono', monospace", fontSize: 11, wordBreak: 'break-all' },
}
