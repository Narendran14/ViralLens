'use client';

import { useEffect, useState } from 'react';

const API_URL = 'http://localhost:5000/api';

interface Document {
  id: string;
  filename: string;
  status: string;
  created_at: string;
}

export default function Dashboard() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<
    { id: string; filename: string; content: string; similarity: number }[]
  >([]);
  const [chatLoading, setChatLoading] = useState(false);

  const completedDocuments = documents.filter(
    (document) => document.status === 'completed'
  ).length;

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      window.location.href = '/';
      return;
    }

    const user = localStorage.getItem('user');

    if (user) {
      setUserEmail(JSON.parse(user).email);
    }

    fetchDocuments();
  }, []);

  async function fetchDocuments() {
    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_URL}/documents`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load documents');
      }

      setDocuments(data.documents);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.type !== 'application/pdf') {
      setMessage('Please select a PDF file.');
      event.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_URL}/documents/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'PDF upload failed');
      }

      setMessage('PDF uploaded successfully!');
      await fetchDocuments();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  async function handleDelete(id: string) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this document?'
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_URL}/documents/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Delete failed');
      }

      setMessage('Document deleted successfully!');
      await fetchDocuments();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Delete failed');
    }
  }

  async function handleAskQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!question.trim()) return;

    setChatLoading(true);
    setAnswer('');
    setSources([]);
    setMessage('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to get an answer');
      }

      setAnswer(data.answer);
      setSources(data.sources || []);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong'
      );
    } finally {
      setChatLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
  }

  return (
    <main className="min-h-screen bg-[#0D0815] text-[#F5EDFF]">
      <header className="sticky top-0 z-50 border-b border-[#382448] bg-[#0D0815]/90 px-6 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          {/* ViralLens Branding */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-xl font-bold shadow-lg shadow-purple-500/20">
              V
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Viral
                <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                  Lens
                </span>
              </h1>
              <p className="text-xs text-slate-500">AI Document Intelligence</p>
            </div>
          </div>

          {/* User Profile and Logout */}
          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-200">{userEmail}</p>
              <p className="text-xs text-slate-500">Personal Workspace</p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-purple-500/40 bg-purple-500/15 font-semibold text-purple-300 shadow-lg shadow-purple-500/10">
              {userEmail ? userEmail.charAt(0).toUpperCase() : 'U'}
            </div>

            <button
              onClick={handleLogout}
              className="rounded-lg border border-[#382448] px-4 py-2 text-sm font-medium text-[#C4B5D0] transition hover:border-fuchsia-500/50 hover:bg-fuchsia-500/10 hover:text-fuchsia-300"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-5xl space-y-8 px-6 py-10">
        <div className="relative overflow-hidden rounded-2xl border border-[#382448] bg-gradient-to-br from-[#21152E] via-[#171020] to-[#110B1A] p-7 sm:p-9">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-purple-600/10 blur-3xl" />

          <div className="relative">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-fuchsia-400">
              Your AI Workspace
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome to <span className="text-purple-400">ViralLens</span>
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-7 text-[#A99AB8] sm:text-base">
              Your documents, understood intelligently. Upload your PDFs,
              explore their contents, and get answers with AI-powered insights.
            </p>

            <div className="mt-6 flex items-center gap-2 text-sm text-purple-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Your workspace is ready
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {/* Total Documents */}
          <div className="rounded-2xl border border-[#382448] bg-[#171020] p-6 transition duration-300 hover:-translate-y-1 hover:border-purple-500/60">
            <p className="text-sm font-medium text-[#A99AB8]">
              Total Documents
            </p>

            <p className="mt-3 text-4xl font-bold text-[#F5EDFF]">
              {documents.length}
            </p>

            <p className="mt-2 text-xs text-purple-400">
              Documents in your workspace
            </p>
          </div>

          {/* Processed Documents */}
          <div className="rounded-2xl border border-[#382448] bg-[#171020] p-6 transition duration-300 hover:-translate-y-1 hover:border-fuchsia-500/60">
            <p className="text-sm font-medium text-[#A99AB8]">
              Processed Documents
            </p>

            <p className="mt-3 text-4xl font-bold text-fuchsia-400">
              {completedDocuments}
            </p>

            <p className="mt-2 text-xs text-fuchsia-300/70">
              Successfully processed by AI
            </p>
          </div>

          {/* Pending Documents */}
          <div className="rounded-2xl border border-[#382448] bg-[#171020] p-6 transition duration-300 hover:-translate-y-1 hover:border-amber-500/60">
            <p className="text-sm font-medium text-[#A99AB8]">
              Pending Documents
            </p>

            <p className="mt-3 text-4xl font-bold text-amber-400">
              {documents.length - completedDocuments}
            </p>

            <p className="mt-2 text-xs text-amber-300/70">
              Awaiting processing
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#382448] bg-[#171020] p-6 transition hover:border-purple-500/40">
          <h3 className="text-lg font-semibold">Upload a PDF</h3>

          <p className="mt-2 text-sm text-slate-400">
            Select a PDF document. Maximum file size: 10 MB.
          </p>

          <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#58366F] bg-[#21152E]/50 p-10 transition hover:border-purple-400 hover:bg-purple-500/5">
            <span className="font-semibold text-purple-300">
              {uploading ? 'Uploading and processing...' : 'Choose PDF file'}
            </span>

            <span className="mt-2 text-xs text-[#A99AB8]">
              PDF files only · Maximum 10 MB
            </span>

            <input
              type="file"
              accept="application/pdf"
              disabled={uploading}
              onChange={handleUpload}
              className="hidden"
            />
          </label>
        </div>

        {message && (
          <p className="rounded-lg bg-slate-800 p-4 text-sm text-slate-200">
            {message}
          </p>
        )}

        <div className="rounded-2xl border border-[#382448] bg-[#171020] p-6">
          <h3 className="text-lg font-semibold text-[#F5EDFF]">
            Ask your documents
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Ask questions and get AI-powered answers from your uploaded PDFs.
          </p>

          <form
            onSubmit={handleAskQuestion}
            className="mt-5 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What is this document about?"
              className="flex-1 rounded-xl border border-[#493258] bg-[#21152E] px-4 py-3 text-[#F5EDFF] outline-none placeholder:text-[#8F7D9F] focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            />

            <button
              type="submit"
              disabled={chatLoading || !question.trim()}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3 font-semibold text-white shadow-lg shadow-purple-900/30 transition hover:from-violet-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {chatLoading ? 'Thinking...' : 'Ask AI'}
            </button>
          </form>

          {answer && (
            <div className="mt-6 rounded-xl border border-[#493258] bg-[#21152E] p-5">
              <h4 className="font-semibold text-blue-400">AI Answer</h4>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-200">
                {answer}
              </p>

              {sources.length > 0 && (
                <div className="mt-5 border-t border-slate-700 pt-4">
                  <h4 className="text-sm font-semibold text-slate-300">
                    Sources
                  </h4>

                  {sources.map((source) => (
                    <div
                      key={source.id}
                      className="mt-3 rounded-lg bg-slate-900 p-3"
                    >
                      <p className="text-sm font-medium text-blue-300">
                        {source.filename}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-slate-400">
                        {source.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#382448] bg-[#171020] p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-[#F5EDFF]">
              Your Documents
            </h3>

            <span className="rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-sm text-purple-300">
              {documents.length} documents
            </span>
          </div>

          {loading ? (
            <p className="animate-pulse text-purple-300">
              Loading your documents...
            </p>
          ) : documents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#58366F] bg-[#21152E]/40 px-6 py-10 text-center">
              <p className="text-lg font-semibold text-purple-200">
                Your workspace is waiting
              </p>
              <p className="mt-2 text-sm text-[#A99AB8]">
                Upload your first PDF to start exploring your documents with AI.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((document) => (
                <div
                  key={document.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#382448] bg-[#21152E]/50 p-4 transition hover:border-purple-500/40"
                >
                  <div>
                    <p className="font-medium">{document.filename}</p>

                    <p className="mt-1 text-xs text-slate-500">
                      {document.status} · {document.created_at}
                    </p>
                  </div>

                  <button
                    onClick={() => handleDelete(document.id)}
                    className="rounded-lg border border-rose-500/30 px-4 py-2 text-sm font-medium text-rose-400 transition hover:border-rose-500/60 hover:bg-rose-500/10"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
