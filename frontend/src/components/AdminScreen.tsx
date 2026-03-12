import { useState, useEffect, useCallback } from 'react';
import type { KnowledgeDocument } from '../types';
import { deleteDocument, getDocuments, uploadDocument } from '../api';

export default function AdminScreen() {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getDocuments();
      setDocuments(data);
    } catch (e: unknown) {
      setError('Failed to load knowledge base documents.');
    } finally {
      setLoading(false);
    }
  }, []);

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
      const msg = await uploadDocument(selectedFile);
      showSuccess(msg || 'Document uploaded successfully!');
      setSelectedFile(null);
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
      const msg = await deleteDocument(docId);
      showSuccess(msg || 'Document deleted successfully.');
      // Refresh the list from the server to ensure sync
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
      <h1 className="admin-heading">Knowledge Base</h1>
      <p className="admin-sub">Upload PDF documents to power the reflection guide's knowledge.</p>

      {/* ── Upload Card ── */}
      <div className="card upload-card">
        <h2 className="card-title">Upload Document</h2>
        <div className="upload-row">
          <label className="file-label" htmlFor="pdf-upload">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            {selectedFile ? selectedFile.name : 'Choose PDF…'}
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

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}
      </div>

      {/* ── Documents Table ── */}
      <div className="card table-card">
        <h2 className="card-title">
          Uploaded Documents
          <button className="btn-icon refresh-btn" onClick={loadDocuments} title="Refresh" disabled={loading}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
              style={{ transform: loading ? 'rotate(360deg)' : undefined, transition: 'transform 0.6s' }}>
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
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
                    <td className="doc-id">{doc.docId}</td>
                    <td>{formatDate(doc.uploadedAt)}</td>
                    <td>
                      <button
                        className="btn-delete-doc"
                        onClick={() => handleDelete(doc.docId, doc.fileName)}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                          <path d="M10 11v6M14 11v6" />
                          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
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
