import { useEffect, useMemo, useRef, useState } from "react";
import {
  Edit3,
  Eye,
  Film,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
  AlertCircle,
  FileText,
  Terminal,
} from "lucide-react";
import { createBlog, deleteBlog, getBlogs, updateBlog } from "./api/blogApi";
import "./App.css";

const MAX_WORDS = 1000;
const DEMO_STORAGE_KEY = "blog_crud_demo_v1";

const FALLBACK_BLOGS = [
  {
    id: "1",
    title: "Getting Started with React & REST APIs",
    author: "Suraj Panja",
    content:
      "React makes building interactive user interfaces effortless. When combined with Axios and a REST API, you can perform full CRUD operations—Create, Read, Update, and Delete—with clean state management and responsive error handling.",
    imageUrl:
      "https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=900&q=80",
    videoUrl: "",
    createdAt: "2026-12-10",
  },
  {
    id: "2",
    title: "Modern CSS Animations for Web Apps",
    author: "Suraj Panja",
    content:
      "Subtle animations like fade-in cards, smooth hover lifts, and clean modal transitions make any web application feel fast, polished, and professional without hurting performance.",
    imageUrl:
      "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80",
    videoUrl: "https://www.youtube.com/watch?v=Ke90Tje7VS0",
    createdAt: "2026-12-09",
  },
];

function ParticleCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    const mouse = { x: width / 2, y: height / 2, active: false };

    const particles = Array.from({ length: 110 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.8 + 0.5,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      alpha: Math.random() * 0.65 + 0.2,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const onMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };

    const onMouseLeave = () => {
      mouse.active = false;
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseleave", onMouseLeave);

    let frameId;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130 && dist > 0) {
            const force = (130 - dist) / 130;
            p.x += (dx / dist) * force * 1.6;
            p.y += (dy / dist) * force * 1.6;
          }
        }

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
        ctx.fill();
      }

      frameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="particle-bg" />;
}

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export default function App() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [demoMode, setDemoMode] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [viewingBlog, setViewingBlog] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const wordCount = useMemo(() => countWords(content), [content]);
  const isOverLimit = wordCount > MAX_WORDS;
  const wordPercent = Math.min((wordCount / MAX_WORDS) * 100, 100);

  const fetchAllBlogs = async () => {
    setLoading(true);
    setApiError("");
    try {
      const res = await getBlogs();
      setBlogs(Array.isArray(res.data) ? res.data : []);
      setDemoMode(false);
    } catch {
      setApiError(
        "API_ERR // Could not connect to JSON Server (http://localhost:3001/blogs)."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllBlogs();
  }, []);

  const enableDemoMode = () => {
    const saved = localStorage.getItem(DEMO_STORAGE_KEY);
    const initial = saved ? JSON.parse(saved) : FALLBACK_BLOGS;
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
    setBlogs(initial);
    setDemoMode(true);
    setApiError("");
  };

  const syncDemo = (updated) => {
    setBlogs(updated);
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(updated));
  };

  const openCreateForm = () => {
    setEditingId(null);
    setTitle("");
    setAuthor("");
    setContent("");
    setImageUrl("");
    setVideoUrl("");
    setIsFormOpen(true);
  };

  const openEditForm = (blog) => {
    setEditingId(blog.id);
    setTitle(blog.title);
    setAuthor(blog.author || "");
    setContent(blog.content);
    setImageUrl(blog.imageUrl || "");
    setVideoUrl(blog.videoUrl || "");
    setIsFormOpen(true);
  };

  const handleSaveBlog = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || isOverLimit) return;

    const payload = {
      title: title.trim(),
      author: author.trim() || "Suraj Panja",
      content: content.trim(),
      imageUrl: imageUrl.trim(),
      videoUrl: videoUrl.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setSubmitting(true);
    setApiError("");

    try {
      if (demoMode) {
        if (editingId) {
          const updated = blogs.map((b) => (b.id === editingId ? { ...b, ...payload } : b));
          syncDemo(updated);
        } else {
          const newBlog = { id: String(Date.now()), ...payload };
          syncDemo([newBlog, ...blogs]);
        }
        setIsFormOpen(false);
      } else {
        if (editingId) {
          const res = await updateBlog(editingId, { id: editingId, ...payload });
          setBlogs((prev) => prev.map((b) => (b.id === editingId ? res.data : b)));
        } else {
          const res = await createBlog(payload);
          setBlogs((prev) => [res.data, ...prev]);
        }
        setIsFormOpen(false);
      }
    } catch {
      setApiError("API_ERR // Failed to save blog post. Please check JSON Server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBlog = async (id) => {
    setApiError("");
    try {
      if (demoMode) {
        syncDemo(blogs.filter((b) => b.id !== id));
      } else {
        await deleteBlog(id);
        setBlogs((prev) => prev.filter((b) => b.id !== id));
      }
      if (viewingBlog?.id === id) setViewingBlog(null);
    } catch {
      setApiError("API_ERR // Failed to delete blog post.");
    }
  };

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return blogs;
    return blogs.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.content.toLowerCase().includes(q) ||
        (b.author || "").toLowerCase().includes(q)
    );
  }, [blogs, searchQuery]);

  return (
    <div className="noir-shell">
      <ParticleCanvas />
      <div className="grid-overlay" />

      <div className="container">
        {/* Top HUD Navigation */}
        <nav className="hud-nav fade-in-up">
          <div className="brand-mark">
            <Terminal size={18} />
            <span>PulseBlog</span>
          </div>

          <div className="nav-right">
            <span className={`status-pill ${demoMode ? "demo" : "live"}`}>
              <span className="pulse-dot" />
              {demoMode ? "DEMO_MODE" : "API_ACTIVE"}
            </span>
            <button type="button" className="hud-btn-primary" onClick={openCreateForm}>
              <Plus size={16} /> [+] NEW_POST
            </button>
          </div>
        </nav>

        {/* Hero Split Section */}
        <section className="hero-grid fade-in-up" style={{ animationDelay: "0.08s" }}>
          <div className="hero-left">
            <h1 className="hero-title">
              <span className="outline-text">IMMERSIVE</span>
              <span className="solid-text">EDITORIALS</span>
            </h1>
            <div className="hero-tag-line">
              <span className="line-rule" />
              <span>[ REACT · AXIOS · JSON SERVER ]</span>
              <span className="line-rule" />
            </div>
            <p className="hero-desc">
              A MINIMALIST CRUD PUBLISHING ENGINE WHERE TEXT, IMAGES, AND VIDEO STORIES LOAD WITH
              PRECISION — CAPPED AT {MAX_WORDS} WORDS PER ENTRY.
            </p>
          </div>

          <div className="hud-stats-box">
            <div className="corner tl" />
            <div className="corner tr" />
            <div className="corner bl" />
            <div className="corner br" />

            <div className="stats-header">
              <span>PUBLISHING STATS</span>
              <span className="active-chip">● ACTIVE</span>
            </div>

            <div className="stats-numbers">
              <div>
                <div className="stat-big">{String(blogs.length).padStart(2, "0")}+</div>
                <div className="stat-label">POSTS_PUBLISHED</div>
              </div>
              <div>
                <div className="stat-big">{MAX_WORDS}</div>
                <div className="stat-label">MAX_WORD_LIMIT</div>
              </div>
            </div>

            <div className="stats-rows">
              <div>
                <span>ENGINE</span>
                <strong>REACT + AXIOS</strong>
              </div>
              <div>
                <span>STORAGE</span>
                <strong>{demoMode ? "LOCAL_FALLBACK" : "DB.JSON_SERVER"}</strong>
              </div>
              <div>
                <span>MEDIA</span>
                <strong>TEXT / IMG / VIDEO</strong>
              </div>
            </div>
          </div>
        </section>

        {/* Search Toolbar */}
        <div className="search-hud fade-in-up" style={{ animationDelay: "0.14s" }}>
          <div className="search-input-wrap">
            <Search size={16} />
            <input
              type="text"
              placeholder="SEARCH_KEYWORD // TITLE, AUTHOR OR CONTENT..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="mono-count">
            SHOWING [{filteredBlogs.length}/{blogs.length}]
          </div>
        </div>

        {/* Error Banner */}
        {apiError && (
          <div className="error-hud fade-in-up">
            <div className="error-left">
              <AlertCircle size={18} />
              <span>{apiError}</span>
            </div>
            <div className="error-actions">
              <button type="button" className="hud-btn-ghost" onClick={fetchAllBlogs}>
                RETRY_API
              </button>
              <button type="button" className="hud-btn-primary" onClick={enableDemoMode}>
                ENABLE_DEMO
              </button>
            </div>
          </div>
        )}

        {/* Loading / Empty / Blog Cards */}
        {loading ? (
          <div className="state-hud fade-in-up">
            <Loader2 size={32} className="spin" />
            <p>FETCHING_POSTS_FROM_SERVER...</p>
          </div>
        ) : filteredBlogs.length === 0 ? (
          <div className="state-hud fade-in-up">
            <FileText size={34} />
            <h3>NO_BLOGS_FOUND</h3>
            <p>
              {searchQuery
                ? `NO ENTRIES MATCHED "${searchQuery.toUpperCase()}".`
                : "CLICK [+] NEW_POST TO CREATE YOUR FIRST ARTICLE."}
            </p>
          </div>
        ) : (
          <section className="blog-grid">
            {filteredBlogs.map((blog, idx) => (
              <article
                key={blog.id}
                className="noir-card fade-in-up"
                style={{ animationDelay: `${0.06 * (idx + 1)}s` }}
              >
                {blog.imageUrl && (
                  <div className="noir-thumb">
                    <img src={blog.imageUrl} alt={blog.title} />
                  </div>
                )}

                <div className="noir-body">
                  <div className="noir-meta">
                    <span>{blog.author || "Suraj Panja"}</span>
                    <span>//</span>
                    <span>{blog.createdAt || "2026-12-10"}</span>
                    {blog.videoUrl && (
                      <span className="video-tag">
                        <Film size={11} /> VIDEO
                      </span>
                    )}
                  </div>

                  <h2 className="noir-title">{blog.title}</h2>
                  <p className="noir-excerpt">
                    {blog.content.length > 135
                      ? `${blog.content.slice(0, 135)}...`
                      : blog.content}
                  </p>

                  <div className="noir-actions">
                    <button
                      type="button"
                      className="hud-btn-ghost"
                      onClick={() => setViewingBlog(blog)}
                    >
                      <Eye size={14} /> VIEW
                    </button>
                    <button
                      type="button"
                      className="hud-btn-ghost"
                      onClick={() => openEditForm(blog)}
                    >
                      <Edit3 size={14} /> EDIT
                    </button>
                    <button
                      type="button"
                      className="hud-btn-danger"
                      onClick={() => handleDeleteBlog(blog.id)}
                      aria-label={`Delete ${blog.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}

        {/* Bottom HUD Footer */}
        <footer className="hud-footer fade-in-up" style={{ animationDelay: "0.25s" }}>
          <div className="footer-left">
            <span className="tag-box">STATUS</span>
            <span>{demoMode ? "OFFLINE_DEMO" : "ONLINE"}</span>
            <span className="sep">·</span>
            <span className="tag-box">STACK</span>
            <span>REACT / AXIOS / JSON-SERVER</span>
          </div>
          <div className="footer-right">
            <span>LOCAL TIME · KOLKATA {clock}</span>
          </div>
        </footer>

        {/* View Modal */}
        {viewingBlog && (
          <div className="modal-backdrop" onClick={() => setViewingBlog(null)}>
            <div className="noir-modal view-modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <h2>{viewingBlog.title}</h2>
                  <p className="modal-meta">
                    BY {(viewingBlog.author || "Suraj Panja").toUpperCase()} //{" "}
                    {viewingBlog.createdAt} // {countWords(viewingBlog.content)} WORDS
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setViewingBlog(null)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="modal-content">
                {viewingBlog.imageUrl && (
                  <img
                    src={viewingBlog.imageUrl}
                    alt={viewingBlog.title}
                    className="modal-image"
                  />
                )}

                {viewingBlog.videoUrl && (
                  <div className="modal-video">
                    {getYouTubeEmbedUrl(viewingBlog.videoUrl) ? (
                      <iframe
                        src={getYouTubeEmbedUrl(viewingBlog.videoUrl)}
                        title={viewingBlog.title}
                        allowFullScreen
                      />
                    ) : (
                      <video controls src={viewingBlog.videoUrl} />
                    )}
                  </div>
                )}

                <p className="modal-text">{viewingBlog.content}</p>
              </div>
            </div>
          </div>
        )}

        {/* Add / Edit Modal */}
        {isFormOpen && (
          <div className="modal-backdrop" onClick={() => setIsFormOpen(false)}>
            <div className="noir-modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{editingId ? "EDIT_BLOG_ENTRY" : "CREATE_NEW_ENTRY"}</h2>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setIsFormOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <form className="blog-form" onSubmit={handleSaveBlog}>
                <label>
                  BLOG_TITLE *
                  <input
                    type="text"
                    placeholder="Enter post title..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </label>

                <label>
                  AUTHOR_NAME
                  <input
                    type="text"
                    placeholder="e.g., Suraj Panja"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                  />
                </label>

                <label>
                  <div className="label-row">
                    <span>CONTENT (MAX {MAX_WORDS} WORDS) *</span>
                    <span className={`word-counter ${isOverLimit ? "over" : ""}`}>
                      {wordCount} / {MAX_WORDS}
                    </span>
                  </div>
                  <div className="word-progress">
                    <div
                      className={`word-progress-fill ${isOverLimit ? "over" : ""}`}
                      style={{ width: `${wordPercent}%` }}
                    />
                  </div>
                  <textarea
                    rows="6"
                    placeholder="Write your article..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    required
                  />
                  {isOverLimit && (
                    <span className="limit-warning">
                      LIMIT_EXCEEDED // Maximum {MAX_WORDS} words allowed.
                    </span>
                  )}
                </label>

                <div className="two-col">
                  <label>
                    <span className="icon-label">
                      <ImageIcon size={13} /> IMAGE_URL
                    </span>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                    />
                  </label>

                  <label>
                    <span className="icon-label">
                      <Film size={13} /> VIDEO_OR_YOUTUBE_URL
                    </span>
                    <input
                      type="url"
                      placeholder="https://youtube.com/..."
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                    />
                  </label>
                </div>

                <div className="form-footer">
                  <button
                    type="button"
                    className="hud-btn-ghost"
                    onClick={() => setIsFormOpen(false)}
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    className="hud-btn-primary"
                    disabled={submitting || isOverLimit}
                  >
                    {submitting ? "SAVING..." : editingId ? "UPDATE_POST" : "PUBLISH_POST"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
