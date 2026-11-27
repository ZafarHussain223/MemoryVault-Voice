import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { getDocuments } from '../services/api';

const SUBJECTS = ['All', 'Electrical Engineering', 'Programming', 'Mathematics'];

function getSubjectClass(subject) {
  if (!subject) return 'default';
  const s = subject.toLowerCase();
  if (s.includes('electric') || s.includes('ee')) return 'ee';
  if (s.includes('program') || s.includes('comp') || s.includes('code')) return 'prog';
  if (s.includes('math') || s.includes('calculus') || s.includes('algebra')) return 'math';
  return 'default';
}

export default function MemoryLibrary() {
  const navigate = useNavigate();
  const { documentCount } = useAppContext();

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('All');

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await getDocuments();
        setDocuments(data.documents || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    if (activeFilter === 'All') return documents;
    return documents.filter(d =>
      (d.subject || '').toLowerCase().includes(activeFilter.toLowerCase())
    );
  }, [documents, activeFilter]);

  const handleDocClick = useCallback((doc) => {
    navigate(`/source/${encodeURIComponent(doc.id)}`);
  }, [navigate]);

  if (loading) {
    return (
      <div className="library-page">
        <div className="loading-state">
          <div className="spinner-lg" />
          <p>Loading your library...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="library-page">
        <div className="empty-state">
          <span className="empty-icon">⚠️</span>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="library-page">
      <div className="library-header">
        <h1>📚 Memory Library</h1>
        <p>{documentCount} documents in your MemoryVault</p>
      </div>

      <div className="filter-tabs">
        {SUBJECTS.map(s => (
          <button
            key={s}
            className={`filter-tab${activeFilter === s ? ' active' : ''}`}
            onClick={() => setActiveFilter(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📭</span>
          <p>No documents found{activeFilter !== 'All' ? ` for "${activeFilter}"` : ''}.</p>
        </div>
      ) : (
        <div className="docs-grid">
          {filtered.map(doc => (
            <div
              key={doc.id}
              className="doc-card glass-card"
              onClick={() => handleDocClick(doc)}
            >
              <div className="doc-icon">📄</div>
              <h3>{doc.title || doc.id}</h3>
              {doc.subject && (
                <span className={`subject-badge ${getSubjectClass(doc.subject)}`}>
                  {doc.subject}
                </span>
              )}
              <div className="doc-meta">
                {doc.pages ? `${Array.isArray(doc.pages) ? doc.pages.length : doc.pages} pages` : ''}
              </div>
              {doc.topics && doc.topics.length > 0 && (
                <div className="topic-pills">
                  {doc.topics.slice(0, 4).map((t, i) => (
                    <span key={i} className="topic-pill">{t}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
