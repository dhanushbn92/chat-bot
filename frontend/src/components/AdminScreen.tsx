import { useState, useEffect, useCallback } from 'react';
import type { KnowledgeDocument } from '../types';
import { useAuth } from '../AuthContext';
import { deleteDocument, getDocuments, uploadDocument } from '../api';

export default function AdminScreen() {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { getToken } = useAuth();

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const data = await getDocuments(token || undefined);
      setDocuments(data);
    } catch (e: unknown) {
      setError('Failed to load knowledge base documents.');
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0] ?? null;
    if (file && file.type !== 'application/pdf') {
      setError('Only PDF files are allowed.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setError(null);
    try {
      const token = await getToken();
      const msg = await uploadDocument(selectedFile, token || undefined, visibility);
      showSuccess(msg || 'Document uploaded successfully!');
      setSelectedFile(null);
      setVisibility('public');
      // Reset file input
      const input = document.getElementById('pdf-upload') as HTMLInputElement;
      if (input) input.value = '';
      await loadDocuments();
    } catch (e: unknown) {
      setError('Upload failed. Is the backend running?');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId: string, fileName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${fileName}"?`)) return;
    setError(null);
    try {
      const token = await getToken();
      const msg = await deleteDocument(docId, token || undefined);
      showSuccess(msg || 'Document deleted successfully.');
      await loadDocuments();
    } catch (e: any) {
      console.error('Delete error:', e);
      setError(`Failed to delete: ${e.message || 'Unknown error'}`);
    }
  };

  const formatDate = (iso: string) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="admin-screen">
      <h1 className="admin-heading">Library of Wisdom</h1>
      <p className="admin-sub">Curate the sacred documents that guide our collective reflection journey.</p>

      {/* ── Upload Card ── */}
      <div className="card upload-card">
        <h2 className="card-title">Upload Document</h2>
        <div className="upload-row">
          <label className="file-label" htmlFor="pdf-upload">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
            </svg>
            {selectedFile ? selectedFile.name : 'Select Wisdom (PDF)…'}
            <input
              id="pdf-upload"
              type="file"
              accept=".pdf,application/pdf"
              className="file-input-hidden"
              onChange={handleFileChange}
            />
          </label>

          <button
            className="btn-primary"
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
          >
            {uploading ? <span className="spinner" /> : 'Upload'}
          </button>
        </div>

        {/* ── Visibility Toggle ── */}
        <div className="visibility-toggle">
          <span className="visibility-label">Visibility:</span>
          <button
            className={`visibility-btn ${visibility === 'public' ? 'active' : ''}`}
            onClick={() => setVisibility('public')}
            title="Accessible to all users"
          >
            🌍 Public
          </button>
          <button
            className={`visibility-btn ${visibility === 'private' ? 'active private' : ''}`}
            onClick={() => setVisibility('private')}
            title="Accessible to admins only"
          >
            🔒 Private
          </button>
        </div>
        {visibility === 'private' && (
          <p className="visibility-hint">This document will only be shown to admin users during chat.</p>
        )}

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}
      </div>

      {/* ── Documents Table ── */}
      <div className="card table-card">
        <h2 className="card-title">
          <span>Uploaded Documents</span>
          <button className="btn-icon refresh-btn" onClick={loadDocuments} title="Refresh" disabled={loading}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
              style={{ transform: loading ? 'rotate(360deg)' : undefined, transition: 'transform 0.8s ease-in-out' }}>
              <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
              <polyline points="21 3 21 8 16 8" />
            </svg>
          </button>
        </h2>

        {loading ? (
          <p className="loader-text">Loading documents…</p>
        ) : documents.length === 0 ? (
          <p className="empty-state">No documents uploaded yet.</p>
        ) : (
          <div className="table-wrapper">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Visibility</th>
                  <th>Document ID</th>
                  <th>Uploaded At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.docId}>
                    <td>
                      <span className="file-icon">📄</span> {doc.fileName}
                    </td>
                    <td>
                      <span className={`visibility-badge ${doc.visibility === 'private' ? 'badge-private' : 'badge-public'}`}>
                        {doc.visibility === 'private' ? '🔒 Private' : '🌍 Public'}
                      </span>
                    </td>
                    <td className="doc-id">{doc.docId}</td>
                    <td>{formatDate(doc.uploadedAt)}</td>
                    <td>
                      <button
                        className="btn-delete-doc"
                        onClick={() => handleDelete(doc.docId, doc.fileName)}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
