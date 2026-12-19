import { Fragment } from 'react';

// Minimal, safe renderer for the AI assistant's markdown (headings, bullet/numbered lists, **bold**).
// It builds React elements instead of injecting HTML, so model output can never run scripts.
function renderInline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-semibold text-navy-900">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part.replace(/(^|\s)\*([^*]+)\*(?=\s|$)/g, '$1$2')}</Fragment>
    )
  );
}

export default function MarkdownText({ text }) {
  const lines = String(text || '').split('\n');
  const blocks = [];
  let list = null;

  const flush = () => {
    if (list) blocks.push(list);
    list = null;
  };

  lines.forEach((raw) => {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
    const heading = line.match(/^#{1,4}\s+(.*)$/);

    if (bullet || numbered) {
      const type = bullet ? 'ul' : 'ol';
      if (!list || list.type !== type) {
        flush();
        list = { type, items: [] };
      }
      list.items.push(bullet ? bullet[1] : numbered[2]);
      return;
    }
    flush();
    if (heading) blocks.push({ type: 'h', text: heading[1] });
    else if (line.trim()) blocks.push({ type: 'p', text: line });
  });
  flush();

  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {blocks.map((b, i) => {
        if (b.type === 'h') {
          return (
            <p key={i} className="pt-1 font-semibold text-navy-900">
              {renderInline(b.text)}
            </p>
          );
        }
        if (b.type === 'ul' || b.type === 'ol') {
          const Tag = b.type;
          return (
            <Tag key={i} className={`space-y-1 pl-5 ${b.type === 'ul' ? 'list-disc' : 'list-decimal'} marker:text-brand-600`}>
              {b.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </Tag>
          );
        }
        return <p key={i}>{renderInline(b.text)}</p>;
      })}
    </div>
  );
}
