import { useState, useRef } from 'react'
import RiskMeter from './RiskMeter.jsx'
import FindingCard from './FindingCard.jsx'

const FIELD_LABELS = {
  author: 'Author', creator: 'Creator', producer: 'Producer',
  title: 'Title', subject: 'Subject', keywords: 'Keywords',
  created_date: 'Created Date', modified_date: 'Modified Date',
  pdf_version: 'PDF Version', page_count: 'Page Count',
  is_encrypted: 'Encrypted', xmp_present: 'XMP Present',
  incremental_updates: 'Incremental Updates', file_size: 'File Size',
  file_type: 'File Type',
}

function FilePicker({ label, file, onPick }) {
  const ref = useRef()
  return (
    <div
      style={{ ...css.picker, ...(file ? css.pickerDone : {}) }}
      onClick={() => !file && ref.current?.click()}
    >
      <input ref={ref} type="file" accept=".pdf,.jpg,.jpeg,.png"
        style={{ display: 'none' }}
        onChange={e => e.target.files[0] && onPick(e.target.files[0])} />
      {file ? (
        <div style={css.pickedRow}>
          <span style={{ fontSize: 26 }}>📄</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={css.pickedName}>{file.name}</p>
            <p style={css.pickedMeta}>{(file.size / 1024).toFixed(1)} KB</p>
          </div>
          <button style={css.clearBtn} onClick={e => { e.stopPropagation(); onPick(null) }}>✕</button>
        </div>
      ) : (
        <>
          <div style={css.pickerIcon}>⊕</div>
          <p style={css.pickerLabel}>{label}</p>
          <p style={css.pickerSub}>PDF · JPG · PNG</p>
        </>
      )}
    </div>
  )
}

function DocSummary({ doc, side }) {
  const { document_name, metadata_risk_score, metadata_risk_level, findings } = doc
  const [open, setOpen] = useState(false)
  return (
    <div style={css.docSummary}>
      <p style={css.docName}>{document_name}</p>
      <RiskMeter score={metadata_risk_score} level={metadata_risk_level} />
      <button style={css.toggleBtn} onClick={() => setOpen(o => !o)}>
        {open ? '▲' : '▼'} {findings.length} finding{findings.length !== 1 ? 's' : ''}
      </button>
      {open && (
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {findings.length === 0
            ? <p style={{ color: '#22c55e', fontSize: 13 }}>No findings</p>
            : findings.map((f, i) => <FindingCard key={i} finding={f} index={i} />)}
        </div>
      )}
    </div>
  )
}

function DiffTable({ diff, nameA, nameB }) {
  const { matched, changed, only_in_a, only_in_b } = diff

  const fmtVal = (v) => {
    if (v === null || v === undefined) return <span style={{ color: '#2a2f3a' }}>—</span>
    if (typeof v === 'boolean') return v ? <span style={{ color: '#22c55e' }}>YES</span> : <span style={{ color: '#6b7280' }}>NO</span>
    if (typeof v === 'number' && String(v).length > 6) return `${(v / 1024).toFixed(1)} KB`
    return String(v)
  }

  const label = f => FIELD_LABELS[f] || f

  return (
    <div style={css.diffTable}>
      {/* Header */}
      <div style={{ ...css.diffRow, ...css.diffHeader }}>
        <div style={css.fieldCol}>Field</div>
        <div style={css.valCol}>{nameA}</div>
        <div style={css.valCol}>{nameB}</div>
        <div style={css.statusCol}>Status</div>
      </div>

      {/* Changed rows */}
      {changed.map(({ field, value_a, value_b, suspicious }) => (
        <div key={field} style={{
          ...css.diffRow,
          background: suspicious ? '#1a0e00' : '#120d00',
          borderColor: suspicious ? '#3d2000' : '#2a1c00',
        }}>
          <div style={css.fieldCol}>{label(field)}</div>
          <div style={{ ...css.valCol, color: '#ef8844' }}>{fmtVal(value_a)}</div>
          <div style={{ ...css.valCol, color: '#ef8844' }}>{fmtVal(value_b)}</div>
          <div style={css.statusCol}>
            <span style={{ ...css.statusBadge, background: suspicious ? '#3d200060' : '#2a1c0060', color: suspicious ? '#f59e0b' : '#9ca3af' }}>
              {suspicious ? '⚠ Changed' : 'Changed'}
            </span>
          </div>
        </div>
      ))}

      {/* Matched rows */}
      {matched.map(({ field, value }) => (
        <div key={field} style={{ ...css.diffRow }}>
          <div style={css.fieldCol}>{label(field)}</div>
          <div style={css.valCol}>{fmtVal(value)}</div>
          <div style={css.valCol}>{fmtVal(value)}</div>
          <div style={css.statusCol}>
            <span style={{ ...css.statusBadge, background: '#0d1a0d60', color: '#22c55e' }}>✓ Match</span>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function CompareView({ onBack }) {
  const [fileA, setFileA] = useState(null)
  const [fileB, setFileB] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const API_BASE = import.meta.env?.VITE_API_URL || ''

  const handleCompare = async () => {
    if (!fileA || !fileB || loading) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const fd = new FormData()
      fd.append('file_a', fileA)
      fd.append('file_b', fileB)
      const res = await fetch(`${API_BASE}/compare`, { method: 'POST', body: fd })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(err.detail || 'Compare failed')
      }
      setResult(await res.json())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const downloadJSON = () => {
    if (!result) return
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `metacheck_diff_${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={css.wrapper}>
      {/* Top bar */}
      <div style={css.topBar}>
        <div>
          <h2 style={css.heading}>Document Comparison</h2>
          <p style={css.sub}>Upload two documents to diff their metadata side-by-side</p>
        </div>
        <button style={css.backBtn} onClick={onBack}>← Back</button>
      </div>

      {!result ? (
        <>
          <div style={css.pickers}>
            <FilePicker label="Document A" file={fileA} onPick={setFileA} />
            <div style={css.vs}>VS</div>
            <FilePicker label="Document B" file={fileB} onPick={setFileB} />
          </div>

          {error && <div style={css.errorBox}>⚠ {error}</div>}

          <button
            style={{ ...css.compareBtn, ...(!fileA || !fileB || loading ? css.compareBtnDis : {}) }}
            disabled={!fileA || !fileB || loading}
            onClick={handleCompare}
          >
            {loading ? '⏳ Comparing…' : 'Compare Documents →'}
          </button>
        </>
      ) : (
        <div style={css.results}>
          {/* Controls */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 8 }}>
            <button style={css.backBtn} onClick={downloadJSON}>⬇ Export JSON</button>
            <button style={css.backBtn} onClick={() => { setResult(null); setFileA(null); setFileB(null) }}>
              Compare Another
            </button>
          </div>

          {/* Side-by-side risk scores */}
          <div style={css.scoreRow}>
            <DocSummary doc={result.document_a} side="a" />
            <div style={css.scoreDivider} />
            <DocSummary doc={result.document_b} side="b" />
          </div>

          {/* Diff summary stats */}
          <div style={css.statRow}>
            {[
              { label: 'Fields changed', val: result.diff.changed_count, color: result.diff.changed_count > 0 ? '#f59e0b' : '#22c55e' },
              { label: 'Suspicious changes', val: result.diff.suspicious_count, color: result.diff.suspicious_count > 0 ? '#ef4444' : '#22c55e' },
              { label: 'Fields matched', val: result.diff.matched.length, color: '#22c55e' },
            ].map(s => (
              <div key={s.label} style={css.statCard}>
                <p style={{ ...css.statNum, color: s.color }}>{s.val}</p>
                <p style={css.statLabel}>{s.label}</p>
              </div>
            ))}
          </div>

          {/* Diff table */}
          <div style={css.section}>
            <p style={css.sectionTitle}>Metadata Diff</p>
            <DiffTable
              diff={result.diff}
              nameA={result.document_a.document_name}
              nameB={result.document_b.document_name}
            />
          </div>
        </div>
      )}
    </div>
  )
}

const css = {
  wrapper: { display: 'flex', flexDirection: 'column', gap: 24, width: '100%' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 },
  heading: { fontSize: 22, fontWeight: 700, color: '#e8eaf0', letterSpacing: '-0.02em' },
  sub: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  backBtn: { background: 'transparent', border: '1px solid #2a2f3a', color: '#00d4d4', borderRadius: 8, padding: '7px 14px', fontSize: 13, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", flexShrink: 0 },

  pickers: { display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' },
  picker: { flex: 1, minWidth: 200, border: '1.5px dashed #2a2f3a', borderRadius: 12, padding: '32px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, cursor: 'pointer', background: '#111318', color: '#6b7280', transition: 'all 0.2s' },
  pickerDone: { borderColor: '#22c55e', borderStyle: 'solid', cursor: 'default' },
  pickerIcon: { fontSize: 28, color: '#00d4d4' },
  pickerLabel: { fontWeight: 600, color: '#e8eaf0', fontSize: 15 },
  pickerSub: { fontSize: 11, color: '#4b5563', fontFamily: "'Space Mono',monospace" },
  pickedRow: { display: 'flex', alignItems: 'center', gap: 12, width: '100%' },
  pickedName: { fontWeight: 600, color: '#e8eaf0', fontSize: 13, wordBreak: 'break-all' },
  pickedMeta: { fontSize: 11, color: '#6b7280', fontFamily: "'Space Mono',monospace" },
  clearBtn: { background: 'none', border: '1px solid #2a2f3a', color: '#6b7280', width: 26, height: 26, borderRadius: 6, cursor: 'pointer', fontSize: 12, flexShrink: 0 },
  vs: { fontFamily: "'Space Mono',monospace", color: '#4b5563', fontWeight: 700, fontSize: 13 },

  compareBtn: { background: 'linear-gradient(135deg,#00d4d4,#007a7a)', color: '#000', border: 'none', borderRadius: 10, padding: '14px 28px', fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" },
  compareBtnDis: { opacity: 0.35, cursor: 'not-allowed', background: '#2a2f3a', color: '#6b7280' },
  errorBox: { background: '#1a0e0e', border: '1px solid #3d1515', borderRadius: 10, padding: '12px 16px', color: '#ef4444', fontSize: 13 },

  results: { display: 'flex', flexDirection: 'column', gap: 20 },

  scoreRow: { display: 'flex', gap: 0, background: '#111318', border: '1px solid #22262f', borderRadius: 14, overflow: 'hidden' },
  docSummary: { flex: 1, padding: '24px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 },
  scoreDivider: { width: 1, background: '#22262f' },
  docName: { fontWeight: 600, color: '#e8eaf0', fontSize: 13, textAlign: 'center', wordBreak: 'break-all' },
  toggleBtn: { background: 'transparent', border: '1px solid #2a2f3a', color: '#6b7280', borderRadius: 8, padding: '5px 12px', fontSize: 12, cursor: 'pointer', fontFamily: "'Space Mono',monospace" },

  statRow: { display: 'flex', gap: 12 },
  statCard: { flex: 1, background: '#111318', border: '1px solid #22262f', borderRadius: 10, padding: '16px', textAlign: 'center' },
  statNum: { fontSize: 28, fontWeight: 700, fontFamily: "'Space Mono',monospace" },
  statLabel: { fontSize: 12, color: '#6b7280', marginTop: 4 },

  section: { display: 'flex', flexDirection: 'column', gap: 12 },
  sectionTitle: { fontSize: 11, fontWeight: 600, color: '#6b7280', fontFamily: "'Space Mono',monospace", letterSpacing: '0.06em', textTransform: 'uppercase' },

  diffTable: { border: '1px solid #22262f', borderRadius: 10, overflow: 'hidden' },
  diffRow: { display: 'flex', gap: 0, borderBottom: '1px solid #1a1d25', background: '#111318' },
  diffHeader: { background: '#0a0c10', borderColor: '#22262f' },
  fieldCol: { width: 160, flexShrink: 0, padding: '10px 14px', fontSize: 12, fontFamily: "'Space Mono',monospace", color: '#6b7280' },
  valCol: { flex: 1, padding: '10px 14px', fontSize: 12, color: '#e8eaf0', wordBreak: 'break-all', borderLeft: '1px solid #1a1d25' },
  statusCol: { width: 110, flexShrink: 0, padding: '10px 14px', borderLeft: '1px solid #1a1d25', display: 'flex', alignItems: 'center' },
  statusBadge: { fontSize: 11, fontFamily: "'Space Mono',monospace", borderRadius: 6, padding: '2px 8px' },
}
