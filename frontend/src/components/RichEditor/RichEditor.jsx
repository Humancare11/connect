import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { normalizeLinkUrl } from "./richEditorUtils";
import "./RichEditor.css";

// Shared rich-text editor (Tiptap). Load it with React.lazy: it is a big chunk.
// It can only produce what the server's allowlist keeps: bold, italic, underline, links (http, https, mailto)
// and bullet / numbered lists. Fonts, colours, classes and everything else in pasted content are dropped by
// the schema. The server cleans the HTML again on every send, so nothing here is trusted.
//
// Props: initialHtml (read once), onChange(html), onReady(editor | null), label (aria-label), placeholder, className, autoFocus.
// `children` render inside the scrolling body area, below the text (the compose boxes put the signature there).

const EXTENSIONS = [
  StarterKit.configure({
    heading: false,
    code: false,
    codeBlock: false,
    blockquote: false,
    horizontalRule: false,
    strike: false,
    link: {
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      isAllowedUri: (url) => /^(https?:\/\/|mailto:)\S/i.test(String(url || "").trim()),
      HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
    },
  }),
];


// 18px line icons (stroke currentColor).
const ICONS = {
  bold: <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />,
  italic: <path d="M10 5h8M6 19h8M14.5 5 9.5 19" />,
  underline: <path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14" />,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  bullets: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" fill="currentColor" /><circle cx="4.5" cy="12" r="1" fill="currentColor" /><circle cx="4.5" cy="18" r="1" fill="currentColor" /></>,
  numbers: <><path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v4M3.5 14.5c.5-1 2.5-1 2.5.3 0 1-2.5 2-2.5 3.2H6" /></>,
  clear: <><path d="M5 5h13M11.5 5 8 19M4 20l16-16" /></>,
  undo: <path d="M9 14 4 9l5-5M4 9h9a6 6 0 0 1 0 12h-3" />,
  redo: <path d="m15 14 5-5-5-5M20 9h-9a6 6 0 0 0 0 12h3" />,
};
function RteIcon({ name }) {
  return (
    <svg className="rte-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

function Btn({ label, active, disabled, onClick, children }) {
  return (
    <button
      type="button"
      className={`rte-btn${active ? " on" : ""}`}
      aria-label={label}
      title={label}
      aria-pressed={active === undefined ? undefined : Boolean(active)}
      disabled={disabled}
      // mousedown would move the focus (and the selection) out of the editor before the click runs
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export default function RichEditor({ initialHtml = "", onChange, onReady, label = "Message", placeholder = "", className = "", autoFocus = false, children = null }) {
  const [linkBox, setLinkBox] = useState(null); // null | { url, hadLink }
  const [hint, setHint] = useState("");
  const urlRef = useRef(null);

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: initialHtml,
    autofocus: autoFocus ? "end" : false,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: { class: "rte-doc", role: "textbox", "aria-multiline": "true", "aria-label": label, spellcheck: "true" },
    },
    onUpdate: ({ editor: ed }) => onChange?.(ed.getHTML()),
  });

  useEffect(() => {
    if (editor) onReady?.(editor);
    return () => onReady?.(null);
  }, [editor, onReady]);
  useEffect(() => {
    if (linkBox) urlRef.current?.focus();
  }, [linkBox]);

  if (!editor) return <div className={`rte ${className}`}><div className="rte-doc" aria-busy="true" /></div>;

  const run = (fn) => () => fn(editor.chain().focus()).run();
  const openLink = () => {
    const current = editor.getAttributes("link").href || "";
    if (!current && editor.state.selection.empty) return setHint("Select the text you want to turn into a link first.");
    setHint("");
    setLinkBox({ url: current, hadLink: Boolean(current) });
  };
  const applyLink = () => {
    const href = normalizeLinkUrl(linkBox.url);
    if (!href) return setHint("Enter a web address (https://…) or an email address.");
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    setHint("");
    setLinkBox(null);
  };
  const removeLink = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setHint("");
    setLinkBox(null);
  };
  const clearFormatting = () => editor.chain().focus().clearNodes().unsetAllMarks().run();

  return (
    <div className={`rte ${className}`}>
      <div className="rte-bar" role="toolbar" aria-label="Formatting">
        <Btn label="Bold" active={editor.isActive("bold")} onClick={run((c) => c.toggleBold())}><RteIcon name="bold" /></Btn>
        <Btn label="Italic" active={editor.isActive("italic")} onClick={run((c) => c.toggleItalic())}><RteIcon name="italic" /></Btn>
        <Btn label="Underline" active={editor.isActive("underline")} onClick={run((c) => c.toggleUnderline())}><RteIcon name="underline" /></Btn>
        <span className="rte-sep" />
        <Btn label="Link" active={editor.isActive("link") || Boolean(linkBox)} onClick={openLink}><RteIcon name="link" /></Btn>
        <span className="rte-sep" />
        <Btn label="Bulleted list" active={editor.isActive("bulletList")} onClick={run((c) => c.toggleBulletList())}><RteIcon name="bullets" /></Btn>
        <Btn label="Numbered list" active={editor.isActive("orderedList")} onClick={run((c) => c.toggleOrderedList())}><RteIcon name="numbers" /></Btn>
        <span className="rte-sep" />
        <Btn label="Clear formatting" onClick={clearFormatting}><RteIcon name="clear" /></Btn>
        <span className="rte-spacer" />
        <Btn label="Undo" disabled={!editor.can().undo()} onClick={run((c) => c.undo())}><RteIcon name="undo" /></Btn>
        <Btn label="Redo" disabled={!editor.can().redo()} onClick={run((c) => c.redo())}><RteIcon name="redo" /></Btn>
      </div>
      {linkBox && (
        <div className="rte-link" role="group" aria-label="Link">
          <label htmlFor="rte-link-url">Link</label>
          <input
            id="rte-link-url"
            ref={urlRef}
            type="text"
            value={linkBox.url}
            placeholder="https://example.com or name@example.com"
            onChange={(e) => setLinkBox({ ...linkBox, url: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); applyLink(); }
              else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setLinkBox(null); setHint(""); editor.commands.focus(); }
            }}
          />
          <button type="button" className="rte-act primary" onClick={applyLink}>Apply</button>
          <button type="button" className="rte-act" onClick={removeLink}>Remove</button>
        </div>
      )}
      {hint && <div className="rte-hint" role="status">{hint}</div>}
      <div className={`rte-scroll${editor.isEmpty ? " is-empty" : ""}`} data-lenis-prevent>
        <EditorContent editor={editor} className="rte-surface" data-placeholder={placeholder} />
        {children}
      </div>
    </div>
  );
}
