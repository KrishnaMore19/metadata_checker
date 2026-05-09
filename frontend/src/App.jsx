import { useState } from 'react'
import FileUpload from './components/FileUpload.jsx'
import ReportView from './components/ReportView.jsx'
import CompareView from './components/CompareView.jsx'

const API_BASE = import.meta.env.VITE_API_URL || ''

export default function App() {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [mode, setMode] = useState('single')

  const handleAnalyze = async (file) => {
    setLoading(true)
    setError(null)
    setReport(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(API_BASE + '/analyze', { method: 'POST', body: fd })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(err.detail || 'Analysis failed')
      }
      const data = await res.json()
      setReport(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.scanline} />
      <header style={styles.header}>
        <div style={styles.logo} onClick={() => { setReport(null); setMode('single') }}>
          <span style={styles.logoIcon}>◈</span>
          <span style={styles.logoText}>MetaCheck</span>
        </div>
        <div style={styles.headerRight}>
          {!report && (
            <div style={styles.modeToggle}>
              <button style={{...styles.modeBtn, ...(mode === 'single' ? styles.modeBtnActive : {})}} onClick={() => setMode('single')}>Single File</button>
              <button style={{...styles.modeBtn, ...(mode === 'compare' ? styles.modeBtnActive : {})}} onClick={() => setMode('compare')}>Compare Two</button>
            </div>
          )}
          <span style={styles.tagline}>Document Metadata Mutation Analyzer</span>
        </div>
      </header>

      <main style={styles.main}>
        {mode === 'compare' ? (
          <CompareView onBack={() => setMode('single')} />
        ) : !report ? (
          <div style={styles.uploadSection} className="animate-fade-up">
            <div style={styles.hero}>
              <h1 style={styles.h1}>Inspect what your<br /><span style={styles.h1Accent}>document hides.</span></h1>
              <p style={styles.subtitle}>Upload a PDF, JPG, or PNG to extract embedded metadata and detect inconsistencies that may indicate post-creation modification.</p>
            </div>
            <FileUpload onAnalyze={handleAnalyze} loading={loading} />
            {error && <div style={styles.errorBox}><strong>Error:</strong> {error}</div>}
            <div style={styles.pills}>
              {['🗓 Date analysis','🛠 Tool fingerprinting','📋 Structural checks','🔍 XMP vs DocInfo diff','⚖️ File comparison','📊 Risk scoring','⬇ JSON export'].map(p => <span key={p} style={styles.pill}>{p}</span>)}
            </div>
            <button style={styles.compareHint} onClick={() => setMode('compare')}>⚖️ Compare two documents side-by-side →</button>
          </div>
        ) : (
          <ReportView report={report} onReset={() => setReport(null)} />
        )}
      </main>

      <footer style={styles.footer}>
        <span>MetaCheck v2.0</span><span>·</span><span>Metadata signals are not proof of tampering</span>
      </footer>
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' },
  scanline: { position: 'fixed', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg, transparent, #00d4d420, transparent)', animation: 'scanline 6s linear infinite', pointerEvents: 'none', zIndex: 10 },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', borderBottom: '1px solid #1a1d25', flexWrap: 'wrap', gap: 12 },
  logo: { display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' },
  logoIcon: { color: '#00d4d4', fontSize: 22 },
  logoText: { fontFamily: "'Space Mono', monospace", fontSize: 18, fontWeight: 700, color: '#e8eaf0', letterSpacing: '-0.02em' },
  headerRight: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 },
  tagline: { fontSize: 11, color: '#4b5563', fontFamily: "'Space Mono', monospace", letterSpacing: '0.04em' },
  modeToggle: { display: 'flex', background: '#111318', border: '1px solid #22262f', borderRadius: 8, padding: 3, gap: 3 },
  modeBtn: { background: 'transparent', border: 'none', color: '#6b7280', borderRadius: 6, padding: '5px 14px', fontSize: 12, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", fontWeight: 500 },
  modeBtnActive: { background: '#22262f', color: '#00d4d4' },
  main: { flex: 1, padding: '48px 40px', maxWidth: 860, margin: '0 auto', width: '100%' },
  uploadSection: { display: 'flex', flexDirection: 'column', gap: 32 },
  hero: { textAlign: 'center' },
  h1: { fontSize: 44, fontWeight: 300, lineHeight: 1.2, color: '#e8eaf0', fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.03em', marginBottom: 16 },
  h1Accent: { color: '#00d4d4', fontWeight: 700 },
  subtitle: { fontSize: 15, color: '#6b7280', lineHeight: 1.7, maxWidth: 480, margin: '0 auto' },
  errorBox: { background: '#1a0e0e', border: '1px solid #3d1515', borderRadius: 10, padding: '14px 20px', color: '#ef4444', fontSize: 14, maxWidth: 600, margin: '0 auto', width: '100%' },
  pills: { display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  pill: { background: '#111318', border: '1px solid #22262f', borderRadius: 100, padding: '5px 14px', fontSize: 12, color: '#6b7280', fontFamily: "'DM Sans', sans-serif" },
  compareHint: { alignSelf: 'center', background: 'transparent', border: '1px solid #2a2f3a', color: '#00d4d4', borderRadius: 10, padding: '11px 20px', fontSize: 13, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", fontWeight: 500 },
  footer: { display: 'flex', gap: 12, justifyContent: 'center', padding: '20px 40px', borderTop: '1px solid #1a1d25', fontSize: 11, color: '#2a2f3a', fontFamily: "'Space Mono', monospace" },
}
