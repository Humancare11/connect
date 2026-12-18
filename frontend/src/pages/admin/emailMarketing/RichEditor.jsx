import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent, Extension } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { normalizeLinkUrl } from "./marketingUtils";

// The "Write email" editor (Tiptap). Loaded on demand by ContentStep. It only produces what the server's allowlist keeps:
// bold, italic, underline, links (http, https, mailto), bullet and numbered lists, H2/H3 and left / center / right alignment.
// The server cleans the HTML again on every save, so nothing here is trusted.

const ALIGNS = ["left", "center", "right"];

// text-align on paragraphs and headings (left | center | right only).
const TextAlign = Extension.create({
  name: "textAlign",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (el) => (ALIGNS.includes(el.style.textAlign) ? el.style.textAlign : null),
            renderHTML: (attrs) => (ALIGNS.includes(attrs.textAlign) ? { style: `text-align:${attrs.textAlign}` } : {}),
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setTextAlign:
        (value) =>
        ({ commands }) =>
          ALIGNS.includes(value) && ["paragraph", "heading"].map((t) => commands.updateAttributes(t, { textAlign: value === "left" ? null : value })).some(Boolean),
    };
  },
});

// Link addresses may hold {{name}} / {{company}}: they are kept exactly as typed (the server fills them per recipient).
const isAllowedUri = (url) => /^(https?:\/\/|mailto:)\S/i.test(String(url || "").trim());

const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    blockquote: false,
    horizontalRule: false,
    strike: false,
    link: { openOnClick: false, autolink: true, linkOnPaste: true, isAllowedUri, HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } },
  }),
  TextAlign,
];

function Btn({ label, active, disabled, onClick, children }) {
  return (
    <button
      type="button"
      className={`mk-rte-btn${active ? " on" : ""}`}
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

export default function RichEditor({ initialHtml, onChange, onReady }) {
  const [linkBox, setLinkBox] = useState(null); // null | { url, hadLink }
  const [hint, setHint] = useState("");
  const urlRef = useRef(null);

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: initialHtml || "",
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: "mk-rte-doc", role: "textbox", "aria-multiline": "true", "aria-label": "Email text", spellcheck: "true" } },
    onUpdate: ({ editor: ed }) => onChange(ed.getHTML()),
  });

  useEffect(() => {
    if (editor) onReady?.(editor);
    return () => onReady?.(null);
  }, [editor, onReady]);
  useEffect(() => {
    if (linkBox) urlRef.current?.focus();
  }, [linkBox]);

  if (!editor) return <div className="mk-rte"><div className="mk-rte-doc" aria-busy="true" /></div>;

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
  const clearFormatting = () => editor.chain().focus().clearNodes().unsetAllMarks().updateAttributes("paragraph", { textAlign: null }).run();
  const aligned = (a) => (a === "left" ? !ALIGNS.slice(1).some((x) => editor.isActive({ textAlign: x })) : editor.isActive({ textAlign: a }));

  return (
    <div className="mk-rte">
      <div className="mk-rte-bar" role="toolbar" aria-label="Formatting">
        <Btn label="Bold" active={editor.isActive("bold")} onClick={run((c) => c.toggleBold())}><b>B</b></Btn>
        <Btn label="Italic" active={editor.isActive("italic")} onClick={run((c) => c.toggleItalic())}><i>I</i></Btn>
        <Btn label="Underline" active={editor.isActive("underline")} onClick={run((c) => c.toggleUnderline())}><u>U</u></Btn>
        <span className="mk-rte-sep" />
        <Btn label="Heading" active={editor.isActive("heading", { level: 2 })} onClick={run((c) => c.toggleHeading({ level: 2 }))}>H2</Btn>
        <Btn label="Subheading" active={editor.isActive("heading", { level: 3 })} onClick={run((c) => c.toggleHeading({ level: 3 }))}>H3</Btn>
        <span className="mk-rte-sep" />
        <Btn label="Bulleted list" active={editor.isActive("bulletList")} onClick={run((c) => c.toggleBulletList())}>• List</Btn>
        <Btn label="Numbered list" active={editor.isActive("orderedList")} onClick={run((c) => c.toggleOrderedList())}>1. List</Btn>
        <span className="mk-rte-sep" />
        <Btn label="Add or edit link" active={editor.isActive("link")} onClick={openLink}>Link</Btn>
        <Btn label="Remove link" disabled={!editor.isActive("link")} onClick={removeLink}>Unlink</Btn>
        <span className="mk-rte-sep" />
        <Btn label="Align left" active={aligned("left")} onClick={run((c) => c.setTextAlign("left"))}>⇤</Btn>
        <Btn label="Align center" active={aligned("center")} onClick={run((c) => c.setTextAlign("center"))}>↔</Btn>
        <Btn label="Align right" active={aligned("right")} onClick={run((c) => c.setTextAlign("right"))}>⇥</Btn>
        <span className="mk-rte-sep" />
        <Btn label="Clear formatting" onClick={clearFormatting}>Clear</Btn>
        <Btn label="Undo" disabled={!editor.can().undo()} onClick={run((c) => c.undo())}>↶</Btn>
        <Btn label="Redo" disabled={!editor.can().redo()} onClick={run((c) => c.redo())}>↷</Btn>
      </div>
      {linkBox && (
        <form className="mk-rte-link" onSubmit={(e) => { e.preventDefault(); applyLink(); }}>
          <label htmlFor="mk-rte-url">Link address</label>
          <input
            id="mk-rte-url" ref={urlRef} className="mk-inp" value={linkBox.url} placeholder="https://example.com or name@example.com"
            onChange={(e) => setLinkBox({ ...linkBox, url: e.target.value })}
            onKeyDown={(e) => e.key === "Escape" && (setLinkBox(null), editor.commands.focus())}
          />
          <button type="submit" className="mk-btn mk-btn-p mk-btn-s">{linkBox.hadLink ? "Update" : "Add link"}</button>
          {linkBox.hadLink && <button type="button" className="mk-btn mk-btn-g mk-btn-s" onClick={removeLink}>Remove link</button>}
          <button type="button" className="mk-btn mk-btn-g mk-btn-s" onClick={() => { setLinkBox(null); setHint(""); editor.commands.focus(); }}>Cancel</button>
        </form>
      )}
      {hint && <div className="mk-rte-hint" role="status">{hint}</div>}
      <EditorContent editor={editor} className="mk-rte-surface" />
    </div>
  );
}
