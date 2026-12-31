import { memo, useState, type ReactNode } from "react";
import { copyText, openExternal } from "../lib/platform";
import { IconCheck, IconCopy } from "./Icons";

/* ─────────── بطاقة الكود ─────────── */
function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="code-block">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-white/[0.03] px-3.5 py-2">
        <span className="text-[10.5px] font-medium tracking-wide text-white/45">{lang}</span>
        <button
          type="button"
          onClick={async () => {
            const ok = await copyText(code);
            setCopied(ok);
            setTimeout(() => setCopied(false), 1600);
          }}
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10.5px] font-medium text-white/55 transition hover:bg-white/10 hover:text-white"
          aria-label="نسخ الكود"
        >
          {copied ? <IconCheck className="h-3.5 w-3.5 text-[#63dfa6]" /> : <IconCopy className="h-3.5 w-3.5" />}
          {copied ? "نُسخ" : "نسخ"}
        </button>
      </div>
      <pre dir="ltr">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/* ─────────── تنسيق داخل السطر ─────────── */
function inline(src: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re =
    /(`[^`]+`)|(\*\*(?:(?!\*\*)[^\n])+\*\*)|(~~[^~\n]+~~)|(\*[^*\n]+\*)|(\[[^\]]+\]\([^)\s]+\))|((?:https?:\/\/)[^\s<>()]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(src))) {
    if (m.index > last) out.push(src.slice(last, m.index));
    const tok = m[0];
    const key = `${keyBase}-${i++}`;
    if (tok.startsWith("`")) {
      out.push(
        <code key={key} dir="ltr">
          {tok.slice(1, -1)}
        </code>,
      );
    } else if (tok.startsWith("**")) {
      out.push(<strong key={key}>{inline(tok.slice(2, -2), key)}</strong>);
    } else if (tok.startsWith("~~")) {
      out.push(<del key={key}>{tok.slice(2, -2)}</del>);
    } else if (tok.startsWith("[")) {
      const mm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      const label = mm?.[1] || tok;
      const href = mm?.[2] || "#";
      out.push(
        <a
          key={key}
          href={href}
          onClick={(e) => {
            e.preventDefault();
            openExternal(href);
          }}
        >
          {label}
        </a>,
      );
    } else if (tok.startsWith("http")) {
      out.push(
        <a
          key={key}
          href={tok}
          dir="ltr"
          onClick={(e) => {
            e.preventDefault();
            openExternal(tok);
          }}
        >
          {tok}
        </a>,
      );
    } else {
      out.push(<em key={key}>{tok.slice(1, -1)}</em>);
    }
    last = re.lastIndex;
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
}

const FENCE = /^\s*```/;
const HEADING = /^\s*#{2,4}\s+/;
const UL = /^\s*[-*•]\s+/;
const OL = /^\s*\d+[.)]\s+/;
const BQ = /^\s*>\s?/;
const HR = /^\s*(?:---|\*\*\*|___)\s*$/;
const SPECIAL = /^\s*(?:```|#{2,4}\s|[-*•]\s|\d+[.)]\s|>|---|\*\*\*|___)/;

/* ─────────── الماركداون ─────────── */
export const Markdown = memo(function Markdown({ text, streaming }: { text: string; streaming?: boolean }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (FENCE.test(line)) {
      const lang = line.trim().slice(3).trim() || "code";
      const buf: string[] = [];
      i++;
      while (i < lines.length && !FENCE.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(<CodeBlock key={`c${key++}`} lang={lang} code={buf.join("\n")} />);
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    const h = line.match(/^\s*(#{2,4})\s+(.*)$/);
    if (h) {
      const content = inline(h[2], `h${key}`);
      blocks.push(h[1].length <= 2 ? <h2 key={`h${key++}`}>{content}</h2> : <h3 key={`h${key++}`}>{content}</h3>);
      i++;
      continue;
    }

    if (HR.test(line)) {
      blocks.push(<hr key={`hr${key++}`} />);
      i++;
      continue;
    }

    if (BQ.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && BQ.test(lines[i])) {
        buf.push(lines[i].replace(BQ, ""));
        i++;
      }
      blocks.push(
        <blockquote key={`bq${key++}`}>
          {buf.map((b, j) => (
            <p key={j}>{inline(b, `bq${key}-${j}`)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }

    if (UL.test(line)) {
      const items: string[] = [];
      while (i < lines.length && UL.test(lines[i])) {
        items.push(lines[i].replace(UL, ""));
        i++;
      }
      blocks.push(
        <ul key={`ul${key++}`}>
          {items.map((it, j) => (
            <li key={j}>{inline(it, `ul${key}-${j}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (OL.test(line)) {
      const items: string[] = [];
      while (i < lines.length && OL.test(lines[i])) {
        items.push(lines[i].replace(OL, ""));
        i++;
      }
      blocks.push(
        <ol key={`ol${key++}`}>
          {items.map((it, j) => (
            <li key={j}>{inline(it, `ol${key}-${j}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // فقرة: نستهلك سطرًا واحدًا على الأقل، ثم نكمل الأسطر العادية
    const buf: string[] = [lines[i]];
    i++;
    while (i < lines.length && lines[i].trim() && !SPECIAL.test(lines[i])) {
      buf.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={`p${key++}`}>
        {buf.map((l, j) => (
          <span key={j}>
            {j > 0 && <br />}
            {inline(l, `p${key}-${j}`)}
          </span>
        ))}
      </p>,
    );
  }

  return (
    <div className="prose-siryan">
      {blocks}
      {streaming && (
        <span
          aria-hidden="true"
          className="ms-1 inline-block h-[1.05em] w-[2px] translate-y-[0.18em] animate-pulse rounded-full bg-accent align-middle"
        />
      )}
    </div>
  );
});

export { HEADING };
