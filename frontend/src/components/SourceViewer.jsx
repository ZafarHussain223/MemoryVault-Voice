import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { getDocument } from '../services/api';

export default function SourceViewer() {
  const { docId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const targetPage = parseInt(searchParams.get('page')) || 1;
  const shouldHighlight = searchParams.get('highlight') === 'true';

  const [document, setDocument] = useState(null);
  const [currentPage, setCurrentPage] = useState(targetPage - 1); // 0-indexed
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await getDocument(docId);
        setDocument(data);
        // Set to target page (0-indexed)
        const idx = Math.max(0, Math.min(targetPage - 1, (data.pages || []).length - 1));
        setCurrentPage(idx);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [docId, targetPage]);

  // Scroll to highlighted page
  useEffect(() => {
    if (shouldHighlight && document) {
      const el = window.document.getElementById('page-content');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [shouldHighlight, document, currentPage]);

  const handlePrev = useCallback(() => {
    setCurrentPage(p => Math.max(0, p - 1));
  }, []);

  const handleNext = useCallback(() => {
    if (!document) return;
    setCurrentPage(p => Math.min((document.pages || []).length - 1, p + 1));
  }, [document]);

  if (loading) {
    return (
      <div className="source-viewer">
        <div className="loading-state">
          <div className="spinner-lg" />
          <p>Loading document...</p>
        </div>
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="source-viewer">
        <div className="empty-state">
          <span className="empty-icon">⚠️</span>
          <p>{error || 'Document not found.'}</p>
        </div>
        <button className="back-button" onClick={() => navigate(-1)}>← Go back</button>
      </div>
    );
  }

  const pages = document.pages || [];
  const page = pages[currentPage];
  const totalPages = pages.length;
  const isHighlighted = shouldHighlight && currentPage === (targetPage - 1);

  return (
    <div className="source-viewer">
      <button className="back-button" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <div className="source-header">
        <h1>{document.title || docId}</h1>
        {document.subject && (
          <span className={`subject-badge ${getSubjectClassLocal(document.subject)}`}>
            {document.subject}
          </span>
        )}
      </div>

      {page ? (
        <div
          id="page-content"
          className={`page-content glass-card${isHighlighted ? ' highlighted' : ''}`}
        >
          {page.section && (
            <div className="section-heading">{page.section}</div>
          )}
          <div className="section-text">{page.content || ''}</div>
        </div>
      ) : (
        <div className="empty-state">
          <p>No content on this page.</p>
        </div>
      )}

      {totalPages > 1 && (
        <div className="page-nav">
          <button onClick={handlePrev} disabled={currentPage === 0}>
            ← Previous
          </button>
          <span className="page-info">Page {currentPage + 1} of {totalPages}</span>
          <button onClick={handleNext} disabled={currentPage >= totalPages - 1}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

function getSubjectClassLocal(subject) {
  if (!subject) return 'default';
  const s = subject.toLowerCase();
  if (s.includes('electric') || s.includes('ee')) return 'ee';
  if (s.includes('program') || s.includes('comp') || s.includes('code')) return 'prog';
  if (s.includes('math') || s.includes('calculus') || s.includes('algebra')) return 'math';
  return 'default';
}
