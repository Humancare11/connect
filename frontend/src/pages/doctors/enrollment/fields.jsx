import { useEffect, useRef, useState } from "react";
import api from "../../../api";
import { uploadFileDirectToS3 } from "../../../utils/directUpload";
import { ArrowRightIcon, CheckIcon, ClockIcon, CloseIcon, InfoIcon, PersonIcon } from "./icons";
import { LIST_MAX, listPlacement } from "./listPlacement";
import { WEEK_DAYS } from "./fieldRules";
import { TIME_OPTIONS, daysText, hoursSummary, hoursText, parseDays, parseHours, time12 } from "./availabilityText";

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
export function MultiSelect({ options, value, onChange, placeholder, chips = false, invalid = false }) {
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
      {chips ? (
        <div
          role="button"
          tabIndex={0}
          className={`de-control de-multi-trigger de-multi-chips${invalid ? " de-multi-invalid" : ""}`}
          aria-expanded={open}
          aria-invalid={invalid ? "true" : undefined}
          onClick={(e) => { if (!e.target.closest("button")) toggleOpen(); }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleOpen(); } }}
        >
          {value.length ? (
            <div className="de-multi-chipwrap">
              {value.map((item) => (
                <span className="de-chip" key={item}>
                  {item}
                  <button type="button" aria-label={`Remove ${item}`} onClick={(e) => { e.stopPropagation(); toggle(item); }}>×</button>
                </span>
              ))}
            </div>
          ) : (
            <span className="de-multi-placeholder">{placeholder}</span>
          )}
        </div>
      ) : (
        <button type="button" className="de-control de-multi-trigger" aria-expanded={open} onClick={toggleOpen}>
          {value.length ? value.join(", ") : placeholder}
        </button>
      )}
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

// A select with a search box at the top of its list, like the phone code list. `options`: [{ value, label }].
// A value that is not among the options (saved earlier) is still shown as it is.
export function SearchableSelect({ options, value, onChange, placeholder, name, invalid, searchPlaceholder = "Search" }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [place, setPlace] = useState({ up: false, maxHeight: LIST_MAX });
  const ref = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const triggerRef = useRef(null);

  const needle = query.trim().toLowerCase();
  const shown = needle ? options.filter((o) => o.label.toLowerCase().includes(needle)) : options;
  const current = options.find((o) => o.value === value);

  const close = (focusTrigger = false) => {
    setOpen(false);
    setQuery("");
    if (focusTrigger) triggerRef.current?.focus();
  };
  const toggleOpen = () => {
    if (open) return close();
    if (ref.current) setPlace(listPlacement(ref.current.getBoundingClientRect(), window.innerHeight));
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
    return undefined;
  };
  const choose = (option) => {
    close(true);
    if (option && option.value !== value) onChange(option.value);
  };

  useEffect(() => {
    if (!open) return undefined;
    searchRef.current?.focus();
    const onDown = (e) => { if (!ref.current?.contains(e.target)) { setOpen(false); setQuery(""); } };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // The highlighted row stays in view while the arrow keys move it.
  useEffect(() => {
    if (open) listRef.current?.querySelector(".de-active")?.scrollIntoView({ block: "nearest" });
  }, [open, active, query]);

  const onKey = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (shown.length) setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (shown.length) choose(shown[Math.min(active, shown.length - 1)]);
    }
  };

  return (
    <div className="de-multi" ref={ref}>
      <button
        type="button" ref={triggerRef} name={name} className="de-control de-multi-trigger" aria-haspopup="listbox"
        aria-expanded={open} aria-invalid={invalid || undefined} onClick={toggleOpen}
      >
        {current ? current.label : value || placeholder}
      </button>
      {open && (
        <div className={`de-multi-list de-sel-list${place.up ? " de-multi-up" : ""}`} style={{ maxHeight: place.maxHeight }} data-lenis-prevent>
          <input
            ref={searchRef} type="text" className="de-sel-search" value={query} placeholder={searchPlaceholder}
            aria-label={searchPlaceholder} autoComplete="off" onKeyDown={onKey}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          />
          <div className="de-sel-options" role="listbox" ref={listRef}>
            {shown.map((o, i) => (
              <button
                type="button" role="option" key={o.value} aria-selected={o.value === value}
                className={`de-sel-option${i === active ? " de-active" : ""}`}
                onMouseEnter={() => setActive(i)} onClick={() => choose(o)}
              >
                {o.label}
              </button>
            ))}
            {!shown.length && <div className="de-sel-empty">No match</div>}
          </div>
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
      const uploaded = await uploadFileDirectToS3(file, { purpose, authRole: "doctor" }); // the doctor wizard acts as the doctor, whatever else the browser holds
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

// The photo the doctor just picked, by its stored key. It outlives this card (leaving the step and coming back),
// so the picture stays on screen without asking for a signed link, which is short-lived.
const pickedPhotos = new Map();

export function PhotoUpload({ doctorId, value, onChange, onBusy, error }) {
  const input = useRef(null);
  const previewRef = useRef("");
  const keepAndChange = (key) => {
    if (key && previewRef.current) pickedPhotos.set(key, previewRef.current);
    onChange(key);
  };
  const upload = useUpload(keepAndChange, onBusy, "profilePhoto");
  const [preview, setPreview] = useState("");
  const [signed, setSigned] = useState({ key: "", url: "" });
  const [brokenSrc, setBrokenSrc] = useState("");
  // A signed link that fails (it lives five minutes) is asked for again once before the icon is shown.
  const [retry, setRetry] = useState({ key: "", count: 0 });

  // Stored values are private S3 keys: ask for a short-lived link.
  useEffect(() => {
    if (!value || preview || isDirectUrl(value)) return undefined;
    let active = true;
    api
      .get(`/api/doctor/enrollment/${doctorId}/documents/profilePhoto/access-url`)
      .then((res) => { if (active) setSigned({ key: value, url: res.data?.url || "" }); })
      .catch(() => {});
    return () => { active = false; };
  }, [value, preview, doctorId, retry.count]);

  const pick = (file) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      upload.fail("Only JPG, PNG and WebP images are allowed.");
    } else if (file.size > 5 * 1024 * 1024) {
      upload.fail("The photo must be 5 MB or smaller.");
    } else {
      const url = URL.createObjectURL(file);
      previewRef.current = url;
      setPreview(url);
      upload.upload(file);
    }
  };

  const stored = isDirectUrl(value) ? value : signed.key === value ? signed.url : "";
  const src = value || upload.busy ? preview || pickedPhotos.get(value) || stored : "";
  const title = upload.busy ? "Uploading…" : value ? "Photo uploaded" : "No photo selected";

  return (
    <>
      <div className={`de-photo${error ? " de-has-error" : ""}`}>
        <div className="de-avatar">{src && src !== brokenSrc ? <img src={src} alt="Profile preview" onError={() => {
          if (src === stored && retry.count < 1) { setSigned({ key: "", url: "" }); setRetry({ key: value, count: retry.count + 1 }); } else setBrokenSrc(src);
        }} /> : <PersonIcon />}</div>
        <div>
          <b>{title}</b>
          <p>A professional headshot helps patients identify you.<br />Accepted: JPG, PNG, WebP · Max 5 MB</p>
          <div className="de-photo-actions">
            <button type="button" className="de-button" disabled={upload.busy} onClick={() => input.current?.click()}>
              {value ? "Change Photo" : "Choose Photo"}
            </button>
            {value && !upload.busy && (
              <button type="button" className="de-button" onClick={() => { previewRef.current = ""; setPreview(""); upload.reset(); onChange(""); }}>
                Remove
              </button>
            )}
          </div>
          <input ref={input} type="file" hidden accept={PHOTO_TYPES.join(",")} onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
        </div>
      </div>
      {(upload.error || error) && <div className="de-error" role="alert">{upload.error || error}</div>}
    </>
  );
}

// Text saved by the old free-text box that the picker cannot show: kept until the doctor picks.
function SavedEarlier({ text, what }) {
  return <div className="de-hint" data-testid="saved-earlier">Saved earlier: “{text}”. {what} to replace it.</div>;
}

// Mon to Sun in a dropdown, the chosen days shown as chips that can be removed; the value is the text the
// server stores ("Mon, Tue, Wed").
export function DaysPicker({ value, onChange }) {
  const parsed = parseDays(value);
  const days = parsed || [];
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const ref = useRef(null);
  const toggleButton = useRef(null);
  const toggle = (day) => onChange(daysText(days.includes(day) ? days.filter((d) => d !== day) : [...days, day]));
  const openMenu = () => {
    // Seven short rows: opens upward only when the room below is smaller than the room above.
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom;
      setUp(below < 270 && rect.top > below);
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleButton.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <div className="de-chipsel" ref={ref}>
        <div className="de-chipbox" onClick={(e) => { if (!e.target.closest("button")) (open ? setOpen(false) : openMenu()); }}>
          {days.map((day) => (
            <span key={day} className="de-chip">
              {day}
              <button type="button" aria-label={`Remove ${day}`} onClick={() => toggle(day)}><CloseIcon /></button>
            </span>
          ))}
          <button
            type="button" className="de-chip-toggle" ref={toggleButton} aria-haspopup="listbox" aria-expanded={open}
            aria-label="Available days"
            onClick={() => (open ? setOpen(false) : openMenu())}
          >
            {days.length ? "" : "Select days"}
          </button>
        </div>
        {open && (
          <div className={`de-chipmenu${up ? " de-chipmenu-up" : ""}`} role="listbox" aria-multiselectable="true" aria-label="Available days">
            {WEEK_DAYS.map((day) => {
              const on = days.includes(day);
              return (
                <button key={day} type="button" role="option" aria-selected={on} className={`de-chipopt${on ? " de-chipopt-on" : ""}`} onClick={() => toggle(day)}>
                  <span className="de-chipopt-mark" aria-hidden="true">{on ? <CheckIcon /> : null}</span>{day}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {parsed === null && <SavedEarlier text={value} what="Pick days" />}
    </>
  );
}

// Start and end time selects. Only a complete pair (start before end) is passed on, as "09:00-17:00";
// clearing both clears it.
export function HoursPicker({ value, onChange }) {
  const parsed = parseHours(value);
  const [times, setTimes] = useState(() => parsed || { start: "", end: "" });
  const options = (current) => (current && !TIME_OPTIONS.includes(current) ? [...TIME_OPTIONS, current].sort() : TIME_OPTIONS);
  const choose = (key, time) => {
    const next = { ...times, [key]: time };
    setTimes(next);
    if (next.start && next.end && next.start < next.end) onChange(hoursText(next.start, next.end));
    else if (!next.start && !next.end) onChange("");
  };
  const { start, end } = times;
  const hint = start && !end ? "Choose an end time" : !start && end ? "Choose a start time"
    : start && end && start >= end ? "Choose an end time after the start time" : "";
  const summary = start && end && start < end ? hoursSummary(start, end) : "";
  const box = (key, label, current, extra) => (
    <label className={`de-timebox${current ? " de-timebox-set" : ""}`}>
      <ClockIcon />
      <span className="de-timebox-text">
        <span className="de-timebox-label">{label}</span>
        <span className="de-timebox-value">{current ? time12(current) : "Select time"}</span>
      </span>
      <span className="de-timebox-chevron" aria-hidden="true" />
      <select className="de-timebox-select" aria-label={label} value={current} onChange={(e) => choose(key, e.target.value)}>
        <option value="">Select time</option>
        {options(current).map((t) => <option key={t} value={t} disabled={extra(t)}>{time12(t)}</option>)}
      </select>
    </label>
  );
  return (
    <>
      <div className="de-hours">
        {box("start", "Start time", start, () => false)}
        <span className="de-hours-sep" aria-hidden="true"><ArrowRightIcon /></span>
        {box("end", "End time", end, (t) => Boolean(start) && t <= start)}
      </div>
      {summary && <div className="de-hours-summary" role="status">{summary}</div>}
      {hint && <div className="de-hint" role="status">{hint}</div>}
      {parsed === null && <SavedEarlier text={value} what="Choose times" />}
    </>
  );
}

// The save status of an uploaded file, under its name: nothing once it is stored.
function SaveNote({ state, onRetry }) {
  if (state === "saving") return <div className="de-upstatus" role="status">Saving…</div>;
  if (state === "failed" || state === "held") {
    return (
      <div className="de-upstatus de-upstatus-warn" role="status">
        Not saved yet{state === "failed" && onRetry && <> · <button type="button" className="de-link" onClick={onRetry}>Retry</button></>}
      </div>
    );
  }
  return null;
}

// kind "id": a government ID may be a PDF, JPG or PNG; every other document is a PDF.
// `state`: "saving" / "failed" / "held" while the step save has not stored the file yet (see uploadStatus.js).
export function DocumentUpload({ label, value, onChange, onBusy, error, kind = "pdf", state, onRetry }) {
  const isId = kind === "id";
  const upload = useUpload(onChange, onBusy, isId ? "idDocument" : "document");
  const input = useRef(null);
  const pick = (file) => {
    if (!file) return;
    if (!(isId ? /\.(pdf|jpe?g|png)$/i : /\.pdf$/i).test(file.name)) upload.fail(isId ? "Only PDF, JPG and PNG files are allowed." : "Only PDF files are allowed.");
    else upload.upload(file);
  };
  const plainLabel = String(label).replace(/\s*\*$/, "");
  return (
    <Field label={label} wide group error={upload.error || error} hint={isId ? "PDF, JPG or PNG, up to 10 MB" : "PDF only, up to 10 MB"}>
      <input ref={input} type="file" hidden accept={isId ? ".pdf,.jpg,.jpeg,.png" : ".pdf"} aria-label={plainLabel} disabled={upload.busy} onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
      <div className="de-control de-filebox" data-testid="file-box">
        {upload.busy ? (
          <span className="de-filename" title={upload.name}>Uploading {upload.name}…</span>
        ) : value ? (
          <>
            <CheckIcon />
            <span className="de-filename" title={upload.name || fileName(value)}>{upload.name || fileName(value)}</span>
            <button type="button" className="de-link" aria-label={`Remove ${plainLabel}`} onClick={() => { upload.reset(); onChange(""); }}>Remove</button>
          </>
        ) : (
          <button type="button" className="de-filepick" aria-label={`Choose file for ${plainLabel}`} onClick={() => input.current?.click()}>Choose file</button>
        )}
      </div>
      {value && !upload.busy && <SaveNote state={state} onRetry={onRetry} />}
    </Field>
  );
}

// One licence document: the place, Required / Uploaded, and a PDF upload box. Uploads use the same signed path as the
// registration certificate.
function LicenceRow({ kind, place, file, onChange, onBusy, error, state, onRetry }) {
  const upload = useUpload(onChange, onBusy, "document");
  const input = useRef(null);
  const pick = (chosen) => {
    if (!chosen) return;
    if (!/\.pdf$/i.test(chosen.name)) upload.fail("Only PDF files are allowed.");
    else upload.upload(chosen);
  };
  const done = Boolean(file) && !upload.busy;
  // Uploaded only once the record has the file; until then it says so (the chip and a Retry for a failed save).
  const waiting = done && state === "saving";
  const unsaved = done && (state === "failed" || state === "held");
  const shownError = upload.error || error;
  return (
    <div className={`de-lic${done ? " de-lic-done" : ""}${shownError ? " de-lic-err" : ""}`} data-testid={`licence-${kind}-${place.name}`}>
      <div className="de-lic-head">
        <span className="de-lic-name">{place.title || place.label}</span>
        <span className={`de-lic-chip ${waiting ? "de-lic-chip-wait" : unsaved ? "de-lic-chip-warn" : done ? "de-lic-chip-ok" : "de-lic-chip-req"}`}>{waiting ? "Uploaded · saving…" : unsaved ? "Not saved yet" : done ? "Uploaded" : "Required"}</span>
      </div>
      <input ref={input} type="file" hidden accept=".pdf" aria-label={`Licence document for ${place.label}`} disabled={upload.busy} onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
      <div className={`de-lic-box${done ? "" : " de-lic-box-empty"}`} data-testid="file-box">
        {upload.busy ? (
          <span className="de-filename" title={upload.name}>Uploading {upload.name}…</span>
        ) : done ? (
          <>
            <CheckIcon />
            <span className="de-filename" title={upload.name || fileName(file)}>{upload.name || fileName(file)}</span>
            <button type="button" className="de-link" aria-label={`Replace the document for ${place.label}`} onClick={() => input.current?.click()}>Replace</button>
            <button type="button" className="de-link" aria-label={`Remove the document for ${place.label}`} onClick={() => { upload.reset(); onChange(""); }}>Remove</button>
          </>
        ) : (
          <button type="button" className="de-filepick" aria-label={`Choose file for ${place.label}`} onClick={() => input.current?.click()}>Choose file</button>
        )}
      </div>
      <div className="de-hint">PDF · up to 10 MB</div>
      {done && <SaveNote state={state} onRetry={onRetry} />}
      {shownError && <div className="de-error" role="alert">{shownError}</div>}
    </div>
  );
}

// "Licence document for each one": a row for every listed state or country. `places` are the listed ones, `files`
// the saved entries of both kinds; `onChange` gets the new entry of one place.
export function LicenceFiles({ kind, places, files, onChange, onBusy, showErrors, stateOf, onRetry }) {
  if (!places.length) return null;
  const fileOf = (place) => (files.find((item) => item.kind === kind && item.name === place.name) || {}).file || "";
  return (
    <Field label="Licence document for each one *" wide group>
      <div className="de-lic-list" data-testid={`licences-${kind}`}>
        {places.map((place) => (
          <LicenceRow
            key={place.name} kind={kind} place={place} file={fileOf(place)} onBusy={onBusy}
            error={showErrors && !fileOf(place) ? `${place.label} is required` : ""}
            state={stateOf ? stateOf(kind, place, fileOf(place)) : undefined} onRetry={onRetry}
            onChange={(file) => onChange(place, file)}
          />
        ))}
      </div>
    </Field>
  );
}

// One row of "Your Service Fees": a checkbox, what the service is, and its fee and currency.
// Unticked, the fee and currency are disabled (and empty). `feeInput` and `currencyInput` are the controls.
export function ServiceFeeRow({ id, icon, title, description, badge, checked, onToggle, feeError, currencyError, feeInput, currencyInput }) {
  return (
    <div className={`de-svc de-svc-${id}${checked ? " de-svc-on" : ""}`} data-testid={`service-${id}`}>
      <div className="de-svc-main">
        <label className="de-svc-check">
          <input type="checkbox" checked={checked} onChange={onToggle} aria-label={`Offer ${title}`} />
        </label>
        <span className="de-svc-icon" aria-hidden="true">{icon}</span>
        <div className="de-svc-text">
          <div className="de-svc-title">{title}{badge && <span className="de-svc-badge">{badge}</span>}</div>
          <div className="de-svc-desc">{description}</div>
        </div>
      </div>
      <div className="de-svc-fields">
        <Field label="Your Fee" required={checked} error={feeError}>{feeInput}</Field>
        <Field label="Currency" required={checked} error={currencyError}>{currencyInput}</Field>
      </div>
    </div>
  );
}
