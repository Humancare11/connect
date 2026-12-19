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
// Props: initialHtml (read once), onChange(html), onReady(editor | null), label (aria-label), className, autoFocus.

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

export default function RichEditor({ initialHtml = "", onChange, onReady, label = "Message", className = "", autoFocus = false }) {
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
        <Btn label="Bold" active={editor.isActive("bold")} onClick={run((c) => c.toggleBold())}><b>B</b></Btn>
        <Btn label="Italic" active={editor.isActive("italic")} onClick={run((c) => c.toggleItalic())}><i>I</i></Btn>
        <Btn label="Underline" active={editor.isActive("underline")} onClick={run((c) => c.toggleUnderline())}><u>U</u></Btn>
        <span className="rte-sep" />
        <Btn label="Add or edit link" active={editor.isActive("link")} onClick={openLink}>Link</Btn>
        <Btn label="Remove link" disabled={!editor.isActive("link")} onClick={removeLink}>Unlink</Btn>
        <span className="rte-sep" />
        <Btn label="Bulleted list" active={editor.isActive("bulletList")} onClick={run((c) => c.toggleBulletList())}>• List</Btn>
        <Btn label="Numbered list" active={editor.isActive("orderedList")} onClick={run((c) => c.toggleOrderedList())}>1. List</Btn>
        <span className="rte-sep" />
        <Btn label="Clear formatting" onClick={clearFormatting}>Clear</Btn>
        <Btn label="Undo" disabled={!editor.can().undo()} onClick={run((c) => c.undo())}>↶</Btn>
        <Btn label="Redo" disabled={!editor.can().redo()} onClick={run((c) => c.redo())}>↷</Btn>
      </div>
      {linkBox && (
        <div className="rte-link" role="group" aria-label="Link">
          <label>
            Link address
            <input
              ref={urlRef}
              type="text"
              value={linkBox.url}
              placeholder="https://example.com or name@example.com"
              onChange={(e) => setLinkBox({ ...linkBox, url: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); applyLink(); }
                else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setLinkBox(null); editor.commands.focus(); }
              }}
            />
          </label>
          <button type="button" className="rte-act primary" onClick={applyLink}>{linkBox.hadLink ? "Update" : "Add link"}</button>
          {linkBox.hadLink && <button type="button" className="rte-act" onClick={removeLink}>Remove link</button>}
          <button type="button" className="rte-act" onClick={() => { setLinkBox(null); setHint(""); editor.commands.focus(); }}>Cancel</button>
        </div>
      )}
      {hint && <div className="rte-hint" role="status">{hint}</div>}
      <EditorContent editor={editor} className="rte-surface" />
    </div>
  );
}
