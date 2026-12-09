import { useEffect, useRef, useState } from "react";
import api from "../../../api";
import { uploadFileDirectToS3 } from "../../../utils/directUpload";
import { CheckIcon, InfoIcon, PersonIcon } from "./icons";
import { LIST_MAX, listPlacement } from "./listPlacement";

export function Req() {
  return <span className="de-req">*</span>;
}

export function Info({ title }) {
  return <button type="button" className="de-info" title={title} aria-label={title}><InfoIcon /></button>;
}

// One labelled control. `group` is for controls that cannot sit inside a <label>.
export function Field({ label, required, info, error, hint, wide, group, children }) {
  const Tag = group ? "div" : "label";
  return (
    <div className={`de-field${wide ? " de-wide" : ""}${error ? " de-has-error" : ""}`}>
      <Tag className="de-label-wrap">
        <span className="de-label">
          {label} {required && <Req />} {info && <Info title={info} />}
        </span>
        {children}
      </Tag>
      {hint && <div className="de-hint">{hint}</div>}
      {error && <div className="de-error" role="alert">{error}</div>}
    </div>
  );
}

// Multi-select that looks like the design's select.
export function MultiSelect({ options, value, onChange, placeholder }) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ up: false, maxHeight: LIST_MAX });
  const ref = useRef(null);
  const toggleOpen = () => {
    if (!open && ref.current) setPlace(listPlacement(ref.current.getBoundingClientRect(), window.innerHeight));
    setOpen((v) => !v);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const all = [...new Set([...options, ...value])];
  const toggle = (item) => onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item]);

  return (
    <div className="de-multi" ref={ref}>
      <button type="button" className="de-control de-multi-trigger" aria-expanded={open} onClick={toggleOpen}>
        {value.length ? value.join(", ") : placeholder}
      </button>
      {open && (
        <div className={`de-multi-list${place.up ? " de-multi-up" : ""}`} style={{ maxHeight: place.maxHeight }} data-lenis-prevent>
          {all.map((item) => (
            <label key={item} className="de-multi-option">
              <input type="checkbox" checked={value.includes(item)} onChange={() => toggle(item)} />
              {item}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

const fileName = (stored) => {
  const last = String(stored || "").split("?")[0].split("/").pop() || "document";
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
};

function useUpload(onChange, onBusy, purpose) {
  const [state, setState] = useState({ busy: false, error: "", name: "" });
  const upload = async (file) => {
    setState({ busy: true, error: "", name: file.name });
    onBusy(true);
    try {
      const uploaded = await uploadFileDirectToS3(file, { purpose });
      onChange(uploaded.key || uploaded.url);
      setState({ busy: false, error: "", name: uploaded.name || file.name });
    } catch (err) {
      setState({ busy: false, error: err.response?.data?.message || err.response?.data?.msg || err.message || "Upload failed — please try again.", name: "" });
    } finally {
      onBusy(false);
    }
  };
  const fail = (error) => setState({ busy: false, error, name: "" });
  const reset = () => setState({ busy: false, error: "", name: "" });
  return { ...state, upload, fail, reset };
}

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const isDirectUrl = (value) => /^(https?|blob):/.test(value);

export function PhotoUpload({ doctorId, value, onChange, onBusy, error }) {
  const input = useRef(null);
  const upload = useUpload(onChange, onBusy, "profilePhoto");
  const [preview, setPreview] = useState("");
  const [signed, setSigned] = useState({ key: "", url: "" });

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // Stored values are private S3 keys: ask for a short-lived link.
  useEffect(() => {
    if (!value || preview || isDirectUrl(value)) return undefined;
    let active = true;
    api
      .get(`/api/doctor/enrollment/${doctorId}/documents/profilePhoto/access-url`)
      .then((res) => { if (active) setSigned({ key: value, url: res.data?.url || "" }); })
      .catch(() => {});
    return () => { active = false; };
  }, [value, preview, doctorId]);

  const pick = (file) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      upload.fail("Only JPG, PNG and WebP images are allowed.");
    } else if (file.size > 5 * 1024 * 1024) {
      upload.fail("The photo must be 5 MB or smaller.");
    } else {
      setPreview(URL.createObjectURL(file));
      upload.upload(file);
    }
  };

  const stored = isDirectUrl(value) ? value : signed.key === value ? signed.url : "";
  const src = value || upload.busy ? preview || stored : "";
  const title = upload.busy ? "Uploading…" : value ? "Photo uploaded" : "No photo selected";

  return (
    <>
      <div className={`de-photo${error ? " de-has-error" : ""}`}>
        <div className="de-avatar">{src ? <img src={src} alt="Profile preview" /> : <PersonIcon />}</div>
        <div>
          <b>{title}</b>
          <p>A professional headshot helps patients identify you.<br />Accepted: JPG, PNG, WebP · Max 5 MB</p>
          <button type="button" className="de-button" disabled={upload.busy} onClick={() => input.current?.click()}>
            {value ? "Change Photo" : "Choose Photo"}
          </button>
          {value && !upload.busy && (
            <button type="button" className="de-button de-gap-left" onClick={() => { setPreview(""); upload.reset(); onChange(""); }}>
              Remove
            </button>
          )}
          <input ref={input} type="file" hidden accept={PHOTO_TYPES.join(",")} onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
        </div>
      </div>
      {(upload.error || error) && <div className="de-error" role="alert">{upload.error || error}</div>}
    </>
  );
}

export function DocumentUpload({ label, value, onChange, onBusy, error }) {
  const upload = useUpload(onChange, onBusy, "document");
  const input = useRef(null);
  const pick = (file) => {
    if (!file) return;
    if (!/\.pdf$/i.test(file.name)) upload.fail("Only PDF files are allowed.");
    else upload.upload(file);
  };
  const plainLabel = String(label).replace(/\s*\*$/, "");
  return (
    <Field label={label} wide group error={upload.error || error} hint="PDF only, up to 10 MB">
      <input ref={input} type="file" hidden accept=".pdf" aria-label={plainLabel} disabled={upload.busy} onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
      <div className="de-control de-filebox" data-testid="file-box">
        {upload.busy ? (
          <span className="de-filename">Uploading {upload.name}…</span>
        ) : value ? (
          <>
            <CheckIcon />
            <span className="de-filename">{upload.name || fileName(value)}</span>
            <button type="button" className="de-link" aria-label={`Remove ${plainLabel}`} onClick={() => { upload.reset(); onChange(""); }}>Remove</button>
          </>
        ) : (
          <button type="button" className="de-filepick" aria-label={`Choose file for ${plainLabel}`} onClick={() => input.current?.click()}>Choose file</button>
        )}
      </div>
    </Field>
  );
}
