"use client";

import {
  salesAgentApi,
  type KnowledgeDoc,
  type KnowledgeSearchHit,
} from "@/lib/salesAgent";
import { Globe, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";

type Props = {
  docs: KnowledgeDoc[];
  onRefresh: () => Promise<void>;
  onFeedback: (fb: { kind: "ok" | "err"; text: string }) => void;
};

export function KnowledgeBaseTab({ docs, onRefresh, onFeedback }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(docs[0]?.id ?? null);
  const [creatingNew, setCreatingNew] = useState(false);

  const selectedDoc = creatingNew
    ? null
    : docs.find((d) => d.id === selectedId) || docs[0] || null;

  const [title, setTitle] = useState(selectedDoc?.title ?? "");
  const [category, setCategory] = useState(selectedDoc?.category ?? "faq");
  const [markdown, setMarkdown] = useState(selectedDoc?.content_markdown ?? "");

  const [importUrl, setImportUrl] = useState("");
  const [importTitle, setImportTitle] = useState("");
  const [importCategory, setImportCategory] = useState("website");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchHits, setSearchHits] = useState<KnowledgeSearchHit[] | null>(null);
  const [busy, setBusy] = useState(false);

  const selectDoc = (doc: KnowledgeDoc) => {
    setCreatingNew(false);
    setSelectedId(doc.id);
    setTitle(doc.title);
    setCategory(doc.category);
    setMarkdown(doc.content_markdown);
  };

  const startNewDoc = () => {
    setCreatingNew(true);
    setSelectedId(null);
    setTitle("");
    setCategory("faq");
    setMarkdown("# Topic Title\n\nWrite clear facts, FAQs, or policies here...");
  };

  const handleSave = async () => {
    if (!title.trim() || markdown.trim().length < 10) return;
    setBusy(true);
    try {
      if (selectedDoc) {
        await salesAgentApi.updateKnowledge(selectedDoc.id, {
          title: title.trim(),
          category,
          content_markdown: markdown,
        });
        onFeedback({ kind: "ok", text: `Updated & re-indexed "${title.trim()}".` });
      } else {
        const created = await salesAgentApi.createKnowledge({
          title: title.trim(),
          category,
          content_markdown: markdown,
        });
        setCreatingNew(false);
        setSelectedId(created.id);
        onFeedback({
          kind: "ok",
          text: `Added "${created.title}" (${created.chunk_count} searchable chunks).`,
        });
      }
      await onRefresh();
    } catch (err) {
      onFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to save knowledge doc.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (doc: KnowledgeDoc) => {
    setBusy(true);
    try {
      await salesAgentApi.deleteKnowledge(doc.id);
      if (selectedId === doc.id) {
        setSelectedId(null);
        setCreatingNew(false);
      }
      await onRefresh();
      onFeedback({ kind: "ok", text: `Deleted "${doc.title}".` });
    } catch (err) {
      onFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Delete failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleImportUrl = async () => {
    if (!importUrl.trim()) return;
    setBusy(true);
    try {
      const created = await salesAgentApi.importKnowledgeUrl({
        url: importUrl.trim(),
        title: importTitle.trim() || undefined,
        category: importCategory,
      });
      setImportUrl("");
      setImportTitle("");
      setCreatingNew(false);
      setSelectedId(created.id);
      setTitle(created.title);
      setCategory(created.category);
      setMarkdown(created.content_markdown);
      await onRefresh();
      onFeedback({
        kind: "ok",
        text: `Imported "${created.title}" (${created.chunk_count} chunks indexed).`,
      });
    } catch (err) {
      onFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "URL import failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setBusy(true);
    try {
      const hits = await salesAgentApi.searchKnowledge({
        query: searchQuery.trim(),
        limit: 5,
      });
      setSearchHits(hits);
    } catch (err) {
      onFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Knowledge search failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* URL Importer + Retrieval Tester */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-700">
            <Globe className="h-4 w-4 text-cyan-600" />
            Import Website Page into Knowledge Base
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
              placeholder="https://swimbuddz.com/academy"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
            />
            <select
              value={importCategory}
              onChange={(e) => setImportCategory(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
            >
              <option value="website">website</option>
              <option value="programs">programs</option>
              <option value="faq">faq</option>
              <option value="locations">locations</option>
              <option value="policies">policies</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input
              value={importTitle}
              onChange={(e) => setImportTitle(e.target.value)}
              placeholder="Optional custom title (auto-detected from page)"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              disabled={busy || !importUrl.trim()}
              onClick={() => void handleImportUrl()}
              className="rounded-lg bg-cyan-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
            >
              Crawl &amp; Index
            </button>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-700">
            <Search className="h-4 w-4 text-cyan-600" />
            Test Agent Knowledge Retrieval (`search_knowledge_base`)
          </div>
          <div className="flex gap-2">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleSearch();
              }}
              placeholder='e.g. "I am afraid of deep water, what should I bring?"'
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="button"
              disabled={busy || !searchQuery.trim()}
              onClick={() => void handleSearch()}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Search
            </button>
          </div>
          {searchHits !== null && (
            <div className="max-h-36 space-y-1.5 overflow-y-auto pt-1">
              {searchHits.length === 0 ? (
                <p className="text-xs text-slate-500">No matching chunks found.</p>
              ) : (
                searchHits.map((h, i) => (
                  <div key={`${h.doc_id}-${i}`} className="rounded-md bg-slate-50 p-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800">
                        {h.title} {h.heading ? `· ${h.heading}` : ""}
                      </span>
                      <span className="rounded bg-cyan-50 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-700">
                        score {h.score}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-slate-600">{h.excerpt}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Document Library + Editor */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Knowledge Docs ({docs.length})
            </h2>
            <button
              type="button"
              onClick={startNewDoc}
              className="inline-flex items-center gap-1 rounded-lg bg-cyan-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700"
            >
              <Plus className="h-3.5 w-3.5" />
              New Doc
            </button>
          </div>
          {docs.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No knowledge docs yet. Add FAQs, product guides, or crawl your website above.
            </p>
          ) : (
            docs.map((doc) => {
              const active = !creatingNew && selectedDoc?.id === doc.id;
              return (
                <div
                  key={doc.id}
                  onClick={() => selectDoc(doc)}
                  className={`cursor-pointer rounded-lg border p-3 transition ${
                    active ? "border-cyan-500 bg-cyan-50/50" : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{doc.title}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDelete(doc);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete doc"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                      {doc.category}
                    </span>
                    <span>{doc.source_type}</span>
                    <span>· {doc.chunk_count} chunk(s)</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {selectedDoc ? `Edit: ${selectedDoc.title}` : "Create New Knowledge Document"}
            </h3>
            {selectedDoc?.source_url && (
              <a
                href={selectedDoc.source_url}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-cyan-700 underline"
              >
                Source URL
              </a>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document Title (e.g. Beginner Swim FAQs)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="programs">programs</option>
              <option value="locations">locations</option>
              <option value="faq">faq</option>
              <option value="policies">policies</option>
              <option value="pricing">pricing</option>
              <option value="website">website</option>
              <option value="general">general</option>
            </select>
          </div>
          <textarea
            rows={14}
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            placeholder="Use # Headings and bullet points — the harness chunks by section automatically."
            className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs focus:border-cyan-500 focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy || !title.trim() || markdown.trim().length < 10}
              onClick={() => void handleSave()}
              className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
            >
              {busy ? "Indexing..." : selectedDoc ? "Save & Re-Index" : "Create & Index"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
