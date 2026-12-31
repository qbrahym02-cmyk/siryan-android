import { modeMeta } from "@/lib/modes";
import type { Mode } from "@/lib/types";
import { Icon, Logo, type IconName } from "./Icons";

interface WelcomeProps {
  name?: string;
  onPrompt: (prompt: string, mode: Mode) => void;
}

const SUGGESTIONS: { id: string; icon: IconName; title: string; sub: string; prompt: string; mode: Mode }[] = [
  {
    id: "agent-code",
    icon: "code",
    title: "اكتب كودًا جاهزًا",
    sub: "شاشة تسجيل دخول بـ React",
    prompt: "اكتب لي كود شاشة تسجيل دخول عصرية بـ React مع تنسيق Tailwind.",
    mode: "agent",
  },
  {
    id: "plan-project",
    icon: "clipboard",
    title: "خطّط لمشروع جديد",
    sub: "إطلاق تطبيق توصيل خلال 30 يومًا",
    prompt: "خطّط لإطلاق تطبيق توصيل طلبات خلال 30 يومًا.",
    mode: "plan",
  },
  {
    id: "phone-camera",
    icon: "phone",
    title: "تحكّم بهاتفك",
    sub: "افتح الكاميرا والتقط صورة",
    prompt: "افتح الكاميرا والتقط صورة شخصية.",
    mode: "phone",
  },
  {
    id: "agent-write",
    icon: "edit",
    title: "صِغ بريدًا مهنيًا",
    sub: "دعوة فريق العمل إلى اجتماع",
    prompt: "أعد صياغة بريد إلكتروني مهني لدعوة فريق العمل إلى اجتماع قصير.",
    mode: "agent",
  },
];

/** شاشة البداية: ترحيب هادئ + اقتراحات جاهزة تُرسل بالأوضاع المناسبة. */
export default function Welcome({ name, onPrompt }: WelcomeProps) {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";

  return (
    <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col items-center justify-center px-4 py-8 text-center sm:px-6">
      <div className="relative mb-5">
        <span className="absolute -inset-7 rounded-full bg-accent-soft blur-2xl opacity-80" aria-hidden="true" />
        <Logo className="relative h-16 w-16" rounded="rounded-[22px]" />
      </div>
      <h1 className="text-[25px] font-semibold leading-tight tracking-tight sm:text-[31px]">
        كيف أساعدك اليوم{first ? `، ${first}` : ""}؟
      </h1>
      <p className="mt-2.5 max-w-[54ch] text-[13.5px] leading-relaxed text-muted sm:text-[14.5px]">
        اكتب طلبك مباشرة، أو اختر وضعًا من زر{" "}
        <span className="mx-0.5 inline-grid h-5 w-5 translate-y-1 place-items-center rounded-full border border-line bg-surface align-baseline text-ink">
          <Icon name="plus" className="h-3 w-3" />
        </span>{" "}
        بجانب صندوق المحادثة: تخطيط، وكيل، أو هاتف.
      </p>

      <div className="mt-7 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2" data-testid="welcome-suggestions">
        {SUGGESTIONS.map((item) => {
          const meta = modeMeta(item.mode);
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`suggestion-${item.id}`}
              onClick={() => onPrompt(item.prompt, item.mode)}
              className="group flex w-full items-center gap-3 rounded-2xl border border-line bg-surface/70 p-3.5 text-start transition hover:border-accent/40 hover:bg-surface hover:shadow-[0_18px_40px_-30px_rgba(0,0,0,0.55)]"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent transition-colors group-hover:bg-accent group-hover:text-accent-fg">
                <Icon name={item.icon} className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium">{item.title}</span>
                <span className="mt-0.5 block truncate text-[11.5px] text-muted">{item.sub}</span>
              </span>
              <span className="chip hidden shrink-0 sm:inline-flex">
                <Icon name={meta.icon} className="h-3 w-3" />
                {meta.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
