import { useEffect, useRef, useState } from "react";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  RemoveFormatting,
} from "lucide-react";
import { classifyLink, resolveLinkRel, type LinkPolicy, type LinkKind } from "@/lib/content/editorial-links";
import { cn } from "@/lib/utils";

export function RichEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState<{ index: number; href: string; label: string; kind: LinkKind; policy: LinkPolicy; rel: string }[]>([]);

  function updateLinkList() {
    const anchors = Array.from(ref.current?.querySelectorAll("a[href]") ?? []);
    setLinks(anchors.map((a, index) => {
      const href = a.getAttribute("href") || "";
      const label = a.textContent?.trim() || href;
      const kind = classifyLink(href, label);
      const selected = a.getAttribute("data-link-policy");
      const policy: LinkPolicy = selected === "brand" || selected === "reference" ? selected : "auto";
      const rel = resolveLinkRel(href, label, a.getAttribute("rel") || "", policy);
      return { index, href, label, kind, policy, rel };
    }).filter(a => a.kind !== "internal"));
  }

  function setLinkPolicy(index: number, policy: LinkPolicy) {
    const a = ref.current?.querySelectorAll("a[href]")[index];
    if (!a || !ref.current) return;
    if (policy === "auto") a.removeAttribute("data-link-policy");
    else a.setAttribute("data-link-policy", policy);
    const oldTokens = (a.getAttribute("rel") || "").split(/\s+/);
    const oldRel = oldTokens.some(t => /^(sponsored|ugc)$/i.test(t)) ? oldTokens.join(" ") : oldTokens.filter(t => t.toLowerCase() !== "nofollow").join(" ");
    const rel = resolveLinkRel(a.getAttribute("href") || "", a.textContent || "", oldRel, policy);
    if (rel) a.setAttribute("rel", rel);
    else a.removeAttribute("rel");
    onChange(ref.current.innerHTML);
    updateLinkList();
  }

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.innerHTML !== value) el.innerHTML = value || "";
    updateLinkList();
  }, [value]);

  function run(command: string, commandValue?: string) {
    const el = ref.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, commandValue);
    onChange(el.innerHTML);
    updateLinkList();
  }

  const nofollow = links.filter(link => link.rel.split(/\s+/).includes("nofollow")).length;
  const review = links.filter(link => link.kind === "review" && link.policy === "auto").length;
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-cream">
      <section id="outbound-link-seo" className="scroll-mt-24 border-b border-line bg-paper px-4 py-3 space-y-2" aria-label="Outbound link SEO">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h3 className="text-sm font-semibold">Outbound link SEO</h3><p className="text-xs text-muted mt-1">All commercial and unverified external links are nofollow by default. Verified authorities and internal links stay follow.</p></div>
          <span className="rounded-md bg-green-50 border border-green-200 px-2 py-1 text-xs font-semibold text-green-800">Automatic · On</span>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-live="polite"><span><b>{links.length}</b> external</span><span><b>{nofollow}</b> nofollow</span><span><b>{links.length - nofollow}</b> follow</span>{review > 0 && <span className="text-amber-700"><b>{review}</b> to review</span>}</div>
        {links.length === 0 ? <p className="text-xs text-muted">No outbound links yet. Highlight text and use the Link toolbar button, or import an article. Link settings will appear here.</p> :
          <div className="max-h-64 overflow-y-auto space-y-2">
            {links.map(link => (
              <div key={link.index} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{link.label}</div>
                  <div className="text-xs text-muted truncate" title={link.href}>{link.href}</div>
                  <div className="text-xs text-muted">{link.kind === "review" && link.policy === "auto" ? "Review · Nofollow" : link.rel.split(/\s+/).includes("nofollow") ? "Nofollow" : link.kind === "authority" ? "Authority · Follow" : "Follow"}</div>
                </div>
                {link.kind !== "authority" && (
                  <select aria-label={`Link policy for ${link.label}`} className="rounded border border-line bg-paper px-2 py-1 text-xs" value={link.policy} onChange={e => setLinkPolicy(link.index, e.target.value as LinkPolicy)}>
                    <option value="auto">Automatic</option>
                    <option value="brand">Brand (nofollow)</option>
                    <option value="reference">Reference (follow)</option>
                  </select>
                )}
              </div>
            ))}
          </div>
        }
      </section>
      <div className="flex flex-wrap gap-1 border-b border-line px-2 py-2">
        <Tool icon={Bold} label="Bold" onClick={() => run("bold")} />
        <Tool icon={Italic} label="Italic" onClick={() => run("italic")} />
        <Tool icon={Heading2} label="Heading" onClick={() => run("formatBlock", "h2")} />
        <Tool icon={Heading3} label="Subhead" onClick={() => run("formatBlock", "h3")} />
        <Tool icon={List} label="Bullets" onClick={() => run("insertUnorderedList")} />
        <Tool icon={ListOrdered} label="Numbers" onClick={() => run("insertOrderedList")} />
        <Tool icon={Quote} label="Quote" onClick={() => run("formatBlock", "blockquote")} />
        <Tool
          icon={LinkIcon}
          label="Link"
          onClick={() => {
            const url = window.prompt("Link URL");
            if (url) run("createLink", url);
          }}
        />
        <Tool icon={RemoveFormatting} label="Paragraph" onClick={() => run("formatBlock", "p")} />
      </div>
      <div
        ref={ref}
        className={cn("article-html min-h-[22rem] px-5 py-4 outline-none")}
        contentEditable
        data-placeholder={placeholder ?? "Write the article. Highlight text to bold, italicize, or turn into a list."}
        suppressContentEditableWarning
        onInput={() => { onChange(ref.current?.innerHTML ?? ""); updateLinkList(); }}
      />

    </div>
  );
}

function Tool({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Bold;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
      className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-sand hover:text-ink"
    >
      <Icon className="size-4" />
    </button>
  );
}

