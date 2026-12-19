import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import emailApi, { apiMessage } from "../../../api/emailApi";
import { AttachmentList, Icon, SecureLinksToggle, SignatureBlock, SignatureMenu } from "./EmailParts";
import { isRichEmpty } from "../../../components/RichEditor/richEditorUtils";
import { useSignatureChoice } from "./useSignatureChoice";
import { ACCEPT_ATTR, EMAIL_RE, addFiles, internalCaveat, newRequestId } from "./emailUtils";
import { useConfirm } from "../../../components/ui/ConfirmDialog";

// The editor (Tiptap) is a big chunk: it loads when the compose window opens, not with the mail pages.
const RichEditor = lazy(() => import("../../../components/RichEditor/RichEditor"));

// Gmail-style compose window: docked bottom-right, with a full-view toggle.
// Mounted by EmailLayout so a half-written mail survives moving between folders.
// "Sent by <admin>" is shown for information only — the server always records
// the logged-in admin, never anything sent from here.
export default function EmailComposer({ mailboxes, tracking, defaultMailboxId, adminName, onClose, onSent }) {
  const confirm = useConfirm();
  const [from, setFrom] = useState(defaultMailboxId || mailboxes[0]?.id || "");
  const [secure, setSecure] = useState(false);
  const [to, setTo] = useState("");
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const editorRef = useRef(null);
  const setEditor = useCallback((ed) => { editorRef.current = ed; }, []);
  // My signature image is added by the server when the box under the message is ticked.
  const signature = useSignatureChoice();
  const [files, setFiles] = useState([]);
  const [full, setFull] = useState(false);
  const [error, setError] = useState("");
  // One idempotency key per compose window: a double-click or retry never sends twice.
  const requestId = useRef(newRequestId());
  const toRef = useRef(null);

  useEffect(() => {
    toRef.current?.focus();
  }, []);

  const dirty = Boolean(to || cc || subject || !isRichEmpty(bodyHtml) || files.length);

  const askDiscard = () =>
    confirm({
      title: "Discard message",
      message: "Discard this message?",
      confirmText: "Discard",
      tone: "danger",
    });

  const close = async () => {
    if (dirty && !(await askDiscard())) return;
    onClose();
  };

  // Escape leaves full view first, then closes.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (full) setFull(false);
      else if (!dirty) onClose();
      else askDiscard().then((ok) => ok && onClose());
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full, dirty, onClose]);

  const send = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("from", from);
      fd.append("to", to.trim());
      fd.append("cc", cc.trim());
      fd.append("subject", subject.trim());
      // The server cleans bodyHtml and builds the plain-text twin itself; "body" is only a fallback for an older server.
      fd.append("bodyHtml", bodyHtml);
      fd.append("body", (editorRef.current?.getText({ blockSeparator: "\n\n" }) || "").trim());
      // Only "add mine": the server finds my image from the session, never from the request.
      if (signature.use) fd.append("signature", "1");
      fd.append("clientRequestId", requestId.current);
      if (tracking?.secureLinks && secure && files.length) fd.append("secureLinks", "1");
      files.forEach((f) => fd.append("files", f));
      return emailApi.send(fd);
    },
    onSuccess: (res) => onSent(res.message),
    onError: (err) => setError(apiMessage(err)),
  });

  const submit = (e) => {
    e.preventDefault();
    if (send.isPending) return;
    const recipients = to.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    if (!recipients.length || !recipients.every((r) => EMAIL_RE.test(r))) return setError("Enter a valid email address.");
    if (cc.trim() && !cc.split(/[,;]/).map((s) => s.trim()).filter(Boolean).every((r) => EMAIL_RE.test(r))) {
      return setError("One of the Cc addresses is not valid.");
    }
    if (!subject.trim() || isRichEmpty(bodyHtml)) return setError("Subject and message are both required.");
    setError("");
    send.mutate();
  };

  const onFiles = (e) => {
    const result = addFiles(files, Array.from(e.target.files));
    setFiles(result.files);
    setError(result.error);
    e.target.value = "";
  };

  return (
    <>
      {full && <div className="em-c-scrim" onClick={() => setFull(false)} />}
      <div className={`em-compose${full ? " full" : ""}`} role="dialog" aria-labelledby="em-c-title" data-lenis-prevent>
        <div className="em-c-head">
          <span id="em-c-title">New Message</span>
          <span className="em-c-btns">
            <button type="button" onClick={() => setFull(!full)} aria-label={full ? "Exit full view" : "Full view"} title={full ? "Exit full view" : "Full view"}>
              <Icon name="expand" size={16} />
            </button>
            <button type="button" onClick={close} aria-label="Close" title="Close">
              ×
            </button>
          </span>
        </div>
        <form onSubmit={submit} noValidate>
          <div className="em-c-row">
            <label htmlFor="em-c-from">From</label>
            <select id="em-c-from" value={from} onChange={(e) => setFrom(e.target.value)}>
              {mailboxes.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName} — {m.address}
                </option>
              ))}
            </select>
          </div>
          <div className="em-c-row">
            <label htmlFor="em-c-to">To</label>
            <input id="em-c-to" ref={toRef} type="text" inputMode="email" placeholder="client@example.com" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="em-c-row">
            <label htmlFor="em-c-cc">Cc</label>
            <input id="em-c-cc" type="text" inputMode="email" value={cc} onChange={(e) => setCc(e.target.value)} />
          </div>
          <div className="em-c-row">
            <input type="text" placeholder="Subject" aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <Suspense fallback={<div className="em-rte-loading" aria-busy="true">Loading editor…</div>}>
            <RichEditor className="em-rte" label="Message" placeholder="Write your message…" initialHtml={bodyHtml} onChange={setBodyHtml} onReady={setEditor}>
              <SignatureBlock field={signature} />
            </RichEditor>
          </Suspense>
          <div className="em-c-foot">
            <AttachmentList items={files} onRemove={(i) => setFiles(files.filter((_, idx) => idx !== i))} />
            <button type="submit" className="em-btn em-btn-primary" disabled={send.isPending || !mailboxes.length}>
              {send.isPending ? "Sending…" : "Send"}
            </button>
            <label className="em-attach-lbl" title="Attach files">
              <input type="file" multiple accept={ACCEPT_ATTR} onChange={onFiles} aria-label="Attach files" />
              <Icon name="clip" />
            </label>
            <SignatureMenu field={signature} />
            <span className="em-hint">
              Sent by <b>{adminName}</b>
            </span>
            <span style={{ flex: 1 }} />
            <button type="button" className="em-iconbtn" onClick={close} aria-label="Discard message" title="Discard message">
              <Icon name="trash" size={20} />
            </button>
            {tracking?.available && internalCaveat(`${to},${cc}`.split(/[,;\s]+/), tracking) ? (
              <small className="em-trkwarn">{internalCaveat(`${to},${cc}`.split(/[,;\s]+/), tracking)}</small>
            ) : null}
            {tracking?.secureLinks && files.length > 0 && <SecureLinksToggle checked={secure} onChange={setSecure} days={tracking.secureLinkDays} />}
            {error && <div className="em-errtext" role="alert">{error}</div>}
          </div>
        </form>
      </div>
    </>
  );
}
