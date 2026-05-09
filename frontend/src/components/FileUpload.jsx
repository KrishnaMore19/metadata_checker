import { useState, useRef, useCallback } from 'react'

const ACCEPTED = ['application/pdf', 'image/jpeg', 'image/png']

export default function FileUpload({ onAnalyze, loading }) {
  const [dragging, setDragging] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [error, setError] = useState(null)
  const inputRef = useRef()

  const validate = (file) => {
    if (!ACCEPTED.includes(file.type)) {
      setError(`Unsupported type: ${file.type}. Use PDF, JPG, or PNG.`)
      return false
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('File exceeds 20 MB limit.')
      return false
    }
    setError(null)
    return true
  }

  const pick = (file) => {
    if (validate(file)) setSelectedFile(file)
  }

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) pick(f)
  }, [])

  const onDragOver = (e) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)

  const handleSubmit = () => {
    if (selectedFile && !loading) onAnalyze(selectedFile)
  }

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`
  }

  const fileIcon = (file) => {
    if (!file) return null
    if (file.type === 'application/pdf') return '📄'
    return '🖼️'
  }

  return (
    <div style={styles.wrapper}>
      {/* Drop zone */}
      <div
        style={{
          ...styles.dropzone,
          ...(dragging ? styles.dropzoneDrag : {}),
          ...(selectedFile ? styles.dropzoneReady : {}),
        }}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !selectedFile && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          style={{ display: 'none' }}
          onChange={(e) => e.target.files[0] && pick(e.target.files[0])}
        />

        {!selectedFile ? (
          <>
            <div style={styles.uploadIcon}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1M16 12l-4-4m0 0l-4 4m4-4v12" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <p style={styles.dropLabel}>Drop a document here</p>
            <p style={styles.dropSub}>or <span style={styles.link}>browse files</span></p>
            <p style={styles.dropTypes}>PDF · JPG · PNG · max 20 MB</p>
          </>
        ) : (
          <div style={styles.fileInfo}>
            <span style={styles.fileIconLarge}>{fileIcon(selectedFile)}</span>
            <div>
              <p style={styles.fileName}>{selectedFile.name}</p>
              <p style={styles.fileMeta}>
                {selectedFile.type} &nbsp;·&nbsp; {formatSize(selectedFile.size)}
              </p>
            </div>
            <button
              style={styles.clearBtn}
              onClick={(e) => { e.stopPropagation(); setSelectedFile(null) }}
            >✕</button>
          </div>
        )}
      </div>

      {error && <p style={styles.error}>⚠ {error}</p>}

      <button
        style={{
          ...styles.analyzeBtn,
          ...(!selectedFile || loading ? styles.analyzeBtnDisabled : {}),
        }}
        disabled={!selectedFile || loading}
        onClick={handleSubmit}
      >
        {loading ? (
          <span style={styles.spinnerRow}>
            <span style={styles.spinner} /> Analyzing…
          </span>
        ) : 'Run Metadata Analysis →'}
      </button>
    </div>
  )
}

const styles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    width: '100%',
    maxWidth: 600,
    margin: '0 auto',
  },
  dropzone: {
    border: '1.5px dashed #2a2f3a',
    borderRadius: 12,
    padding: '48px 32px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    cursor: 'pointer',
    transition: 'all 0.2s',
    background: '#111318',
    color: '#6b7280',
    position: 'relative',
    overflow: 'hidden',
  },
  dropzoneDrag: {
    borderColor: '#00d4d4',
    background: '#0d1a1a',
    color: '#00d4d4',
  },
  dropzoneReady: {
    borderColor: '#22c55e',
    borderStyle: 'solid',
    cursor: 'default',
  },
  uploadIcon: { color: '#00d4d4', marginBottom: 4 },
  dropLabel: { fontSize: 16, fontWeight: 500, color: '#e8eaf0' },
  dropSub: { fontSize: 13, color: '#6b7280' },
  link: { color: '#00d4d4', cursor: 'pointer' },
  dropTypes: { fontSize: 11, color: '#4b5563', marginTop: 4, fontFamily: "'Space Mono', monospace", letterSpacing: '0.05em' },
  fileInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    width: '100%',
  },
  fileIconLarge: { fontSize: 36 },
  fileName: { fontWeight: 600, color: '#e8eaf0', fontSize: 15, wordBreak: 'break-all' },
  fileMeta: { fontSize: 12, color: '#6b7280', fontFamily: "'Space Mono', monospace", marginTop: 2 },
  clearBtn: {
    marginLeft: 'auto',
    background: 'none',
    border: '1px solid #2a2f3a',
    color: '#6b7280',
    width: 28,
    height: 28,
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 13,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  error: { color: '#ef4444', fontSize: 13, padding: '8px 12px', background: '#1a0e0e', borderRadius: 8, border: '1px solid #3d1515' },
  analyzeBtn: {
    background: 'linear-gradient(135deg, #00d4d4 0%, #007a7a 100%)',
    color: '#000',
    border: 'none',
    borderRadius: 10,
    padding: '14px 28px',
    fontSize: 15,
    fontWeight: 700,
    fontFamily: "'DM Sans', sans-serif",
    cursor: 'pointer',
    transition: 'opacity 0.2s, transform 0.1s',
    letterSpacing: '-0.01em',
  },
  analyzeBtnDisabled: {
    opacity: 0.35,
    cursor: 'not-allowed',
    background: '#2a2f3a',
    color: '#6b7280',
  },
  spinnerRow: { display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' },
  spinner: {
    display: 'inline-block',
    width: 16,
    height: 16,
    border: '2px solid rgba(0,0,0,0.2)',
    borderTopColor: '#000',
    borderRadius: '50%',
    animation: 'spin 0.7s linear infinite',
  },
}
