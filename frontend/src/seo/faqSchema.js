// FAQPage JSON-LD built from the questions a page actually renders, so the structured data cannot drift from the
// visible content. Every rendered question is included, also the ones that start collapsed behind "View More".

// Plain text of a string, number or React element tree (answers are usually strings, sometimes JSX).
export function textOf(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object" && node.props) return textOf(node.props.children);
  return "";
}

const clean = (s) => s.replace(/\s+/g, " ").trim();

// items: [{ question, answer }]. Returns the FAQPage node, or null when there is no complete question.
export function faqPageNode(items) {
  const mainEntity = [];
  for (const item of items || []) {
    const name = clean(textOf(item?.question));
    const text = clean(textOf(item?.answer));
    if (!name || !text) continue;
    mainEntity.push({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } });
  }
  return mainEntity.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity } : null;
}

// Script body for <script type="application/ld+json">, with "<" escaped so an answer can never close the tag.
export function faqPageScript(items) {
  const node = faqPageNode(items);
  return node ? JSON.stringify(node).replace(/</g, "\\u003c") : null;
}
