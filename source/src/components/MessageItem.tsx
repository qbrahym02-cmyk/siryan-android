import type { Message } from "@/lib/types";
import ArtifactCard from "./Artifacts";
import { Icon, Logo } from "./Icons";
import Markdown from "./Markdown";

interface MessageItemProps {
  msg: Message;
  isLast: boolean;
  streaming: boolean;
  onCopy: (text: string) => void;
  onRegenerate: () => void;
  onSuggestion: (text: string) => void;
}

/** رسالة واحدة: رسالة المستخدم كفقاعة هادئة، وردّ سيريان بتنسيق Markdown مع بطاقة مخرجات. */
export default function MessageItem({ msg, isLast, streaming, onCopy, onRegenerate, onSuggestion }: MessageItemProps) {
  if (msg.role === "user") {
    return (
      <div className="anim-fade-up flex justify-end">
        <div className="max-w-[88%] whitespace-pre-wrap rounded-[22px] rounded-ts-md bg-bubble px-4 py-2.5 text-[15px] leading-[1.85] text-ink sm:max-w-[74%]">
          {msg.content}
        </div>
      </div>
    );
  }

  const showActions = !streaming && msg.content.length > 0;

  return (
    <div className="anim-fade-up flex gap-3">
      <div className="mt-0.5 shrink-0">
        <Logo className="h-7 w-7" rounded="rounded-[9px]" />
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        {msg.content ? (
          <div className="md">
            <Markdown text={msg.content} />
            {streaming ? <span className="md-caret" /> : null}
          </div>
        ) : (
          <div className="flex h-7 items-center gap-1.5" aria-label="سيريان يكتب">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted"
                style={{ animationDelay: `${i * 180}ms` }}
              />
            ))}
          </div>
        )}

        {msg.artifact ? <ArtifactCard artifact={msg.artifact} /> : null}

        {showActions ? (
          <div className="mt-2 flex flex-wrap items-center gap-1" data-testid="msg-actions">
            <button
              type="button"
              className="icon-btn-sm"
              title="نسخ الرد"
              aria-label="نسخ الرد"
              onClick={() => onCopy(msg.content)}
            >
              <Icon name="copy" className="h-4 w-4" />
            </button>
            {isLast ? (
              <button
                type="button"
                className="link-btn"
                title="إعادة التوليد"
                aria-label="إعادة توليد الرد"
                onClick={onRegenerate}
              >
                <Icon name="refresh" className="h-3.5 w-3.5" />
                إعادة التوليد
              </button>
            ) : null}
          </div>
        ) : null}

        {isLast && showActions && msg.suggestions?.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {msg.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSuggestion(suggestion)}
                className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12px] text-ink/85 transition-colors hover:border-accent/50 hover:text-accent"
              >
                {suggestion}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
