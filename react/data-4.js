/* Stages 07–08 */
(function () {
  const { P, H, L, O, C, TIP, WARN, TB, RAW, card, stage } = window.CS.h;

  /* ================= 07 MODERN REACT 19 ================= */
  stage({ id: "modern", title: "Modern React 19+", sub: "Actions, use(), Suspense, Server Components, React Compiler", color: "#fb923c", cols: 4, meta: "1 week" }, [
    card("What's New in React 19",
      L(
        "**Actions** — async functions in transitions handle pending, errors, optimistic updates",
        "`<form action={fn}>` + `useActionState`, `useFormStatus`, `useOptimistic`",
        "`use(promise | context)` — read resources in render",
        "**`ref` as a prop** (no more `forwardRef`), ref callbacks can return cleanup",
        "`<Context value>` works as the provider",
        "**Document metadata**: `<title>`, `<meta>`, `<link>` anywhere → hoisted to `<head>`",
        "Stylesheet precedence, async scripts, `preload` / `preinit` resource APIs",
        "**Server Components & Server Functions** stable",
        "Better hydration error messages; custom elements support",
        "**19.2:** `<Activity>`, `useEffectEvent`, `cacheSignal`, Performance tracks"
      ),
      C(`
function BlogPost({ post }) {
  return (
    <article>
      <title>{post.title}</title>                         {/* goes to <head> */}
      <meta name="description" content={post.excerpt} />
      <h1>{post.title}</h1>
    </article>
  );
}`),
      C(`npm install react@latest react-dom@latest`, "bash")
    ),
    card("Actions · useActionState · useFormStatus",
      C(`
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

async function updateName(prevState, formData) {
  const name = formData.get("name");
  const error = await api.updateName(name);
  return error ? { error } : { error: null, name };
}

function NameForm() {
  const [state, formAction, isPending] = useActionState(updateName, { error: null });
  return (
    <form action={formAction}>
      <input name="name" disabled={isPending} />
      <SubmitButton />
      {state.error && <p className="err">{state.error}</p>}
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();     // status of the PARENT <form>
  return <button disabled={pending}>{pending ? "Saving…" : "Save"}</button>;
}`),
      L("`action` receives `FormData` — no `onSubmit`/`preventDefault` needed", "Uncontrolled fields reset automatically after a successful action", "With Server Functions, forms work **before JS loads** (progressive enhancement)")
    ),
    card("useOptimistic",
      P("Show the expected result **immediately**, then reconcile with the server's answer."),
      C(`
function Thread({ messages, sendMessage }) {
  const [optimistic, addOptimistic] = useOptimistic(
    messages,
    (current, text) => [...current, { text, sending: true }]
  );

  async function formAction(formData) {
    const text = formData.get("message");
    addOptimistic(text);            // UI updates instantly
    await sendMessage(text);        // when done, real state replaces optimistic
  }

  return (
    <>
      {optimistic.map((m, i) => (
        <p key={i}>{m.text}{m.sending && " (sending…)"}</p>
      ))}
      <form action={formAction}>
        <input name="message" />
      </form>
    </>
  );
}`),
      TIP("Ideal for likes, chat messages, toggles, reordering — anything that almost always succeeds.")
    ),
    card("The use() API",
      C(`
import { use, Suspense } from "react";

function Comments({ commentsPromise }) {
  const comments = use(commentsPromise);       // suspends until resolved
  return comments.map(c => <p key={c.id}>{c.text}</p>);
}

function Page({ commentsPromise }) {           // promise created by server / cache
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Comments commentsPromise={commentsPromise} />
    </Suspense>
  );
}

// unlike hooks, use() can be called conditionally
function Heading({ show }) {
  if (!show) return null;
  const theme = use(ThemeContext);
  return <h1 className={theme}>Hi</h1>;
}`),
      WARN("Don't create a new promise on every client render (`use(fetch(…))`) — it re-suspends forever. Create it in a Server Component or cache it."),
      P("Rejections go to the nearest **Error Boundary**.")
    ),
    card("Suspense & Code Splitting",
      C(`
import { lazy, Suspense } from "react";

const Settings = lazy(() => import("./Settings"));   // separate JS chunk

<Suspense fallback={<Spinner />}>
  <Settings />
</Suspense>

// nested boundaries = progressive reveal
<Suspense fallback={<PageSkeleton />}>
  <Header />
  <Suspense fallback={<FeedSkeleton />}>
    <Feed />
  </Suspense>
</Suspense>`),
      L(
        "Suspends on: `lazy` code, `use(promise)`, Suspense-enabled libs (`useSuspenseQuery`, RSC)",
        "Splitting **routes** is the biggest bundle win",
        "Inside a transition, already-visible content stays instead of flashing a fallback",
        "**Streaming SSR** sends HTML per boundary as it's ready"
      )
    ),
    card("Server Components & Server Functions",
      RAW(`<div class="split" style="--alt:#61dafb">
        <div class="box"><h5>Server Component (default in RSC frameworks)</h5>async/await data · DB & secrets · zero JS shipped · no state/effects/events</div>
        <div class="box b2"><h5>Client Component — "use client"</h5>useState, useEffect · event handlers · browser APIs · ships JS</div>
      </div>`),
      C(`
// app/posts/page.tsx — Server Component
import db from "@/lib/db";
import LikeButton from "./LikeButton";

export default async function Posts() {
  const posts = await db.post.findMany();      // runs only on the server
  return posts.map(p => (
    <article key={p.id}>
      <h2>{p.title}</h2>
      <LikeButton postId={p.id} />             {/* interactive island */}
    </article>
  ));
}`, "tsx"),
      C(`
// LikeButton.tsx
"use client";
import { useState } from "react";
import { likePost } from "./actions";

export default function LikeButton({ postId }) {
  const [liked, setLiked] = useState(false);
  return (
    <button onClick={async () => { setLiked(true); await likePost(postId); }}>
      {liked ? "♥" : "♡"}
    </button>
  );
}

// actions.ts
"use server";
export async function likePost(id) {
  await db.like.create({ data: { postId: id } });
}`, "tsx"),
      WARN("`\"use client\"` marks a **boundary**: everything it imports becomes client code. Props crossing it must be **serializable** (no functions, except Server Functions).")
    ),
    card("React Compiler · Activity · useEffectEvent",
      H("React Compiler (v1.0)"),
      L("Build-time plugin that **auto-memoizes** components and hooks", "Less manual `useMemo` / `useCallback` / `memo`", "Requires following the Rules of React (pure render, no mutation)", "Setup: `babel-plugin-react-compiler` (Vite / Next.js options)"),
      H("<Activity> (19.2)"),
      C(`
// hide a tab but keep its state & DOM; its effects are paused
<Activity mode={tab === "inbox" ? "visible" : "hidden"}>
  <Inbox />
</Activity>`),
      H("useEffectEvent (19.2)"),
      C(`
function ChatRoom({ roomId, theme }) {
  const onConnected = useEffectEvent(() => {
    showToast("Connected!", theme);           // always sees the latest theme
  });

  useEffect(() => {
    const conn = connect(roomId);
    conn.on("connected", onConnected);
    return () => conn.disconnect();
  }, [roomId]);                               // theme change won't reconnect
}`)
    ),
  ]);

  /* ================= 08 PRODUCTION ================= */
  stage({ id: "production", title: "Production", sub: "Performance, testing, accessibility, frameworks, security, interviews", color: "#f87171", full: true, cols: 8, meta: "ongoing" }, [
    card("Performance Checklist",
      O(
        "**Measure first:** React DevTools Profiler, “Highlight updates”, Lighthouse, Web Vitals (LCP, INP, CLS)",
        "Keep state **as local as possible**; lift content up as `children`",
        "Stable `key`s; never index keys on dynamic lists",
        "`memo` + `useCallback`/`useMemo` for expensive subtrees — or enable **React Compiler**",
        "Split contexts; select small slices from stores",
        "**Virtualize** long lists (TanStack Virtual, react-window)",
        "**Code-split** routes with `lazy` + `Suspense`",
        "`useTransition` / `useDeferredValue` for heavy updates",
        "Debounce input-driven work (search, resize)",
        "Optimize images: proper sizes, `loading=\"lazy\"`, AVIF/WebP",
        "Analyze bundles (`rollup-plugin-visualizer`), drop heavy deps"
      ),
      C(`
<Profiler id="Feed" onRender={(id, phase, duration) => console.log(id, phase, duration)}>
  <Feed />
</Profiler>`)
    ),
    card("Testing — Vitest + Testing Library",
      C(`
// npm i -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Counter from "./Counter";

test("increments on click", async () => {
  const user = userEvent.setup();
  render(<Counter />);
  await user.click(screen.getByRole("button", { name: /clicked 0/i }));
  expect(screen.getByRole("button")).toHaveTextContent("Clicked 1 times");
});

test("loads users", async () => {
  render(<Users />);
  expect(await screen.findByText("Ada")).toBeInTheDocument();  // findBy = async
});`),
      TB(["Query", "If not found"],
        ["`getBy…`", "throws — element must exist"],
        ["`queryBy…`", "returns `null` — assert absence"],
        ["`findBy…`", "async; waits & retries"]
      ),
      L("Priority: `ByRole` › `ByLabelText` › `ByPlaceholderText` › `ByText` › `ByTestId`", "Test **behavior**, not implementation details", "Mock network with **MSW**; hooks with `renderHook`", "E2E: **Playwright** or Cypress")
    ),
    card("Accessibility (a11y)",
      L(
        "Semantic HTML first: `<button>` for actions, `<a href>` for navigation — not `<div onClick>`",
        "Every input has a `<label>` (generate ids with `useId`)",
        "`alt` on every image (`alt=\"\"` if decorative)",
        "Everything works with the **keyboard**; visible focus styles",
        "Manage focus: modals trap focus and restore it on close",
        "Use `aria-*` only when HTML can't express it; `aria-live` for async messages",
        "Contrast ≥ 4.5:1 for text",
        "Tools: `eslint-plugin-jsx-a11y`, axe DevTools, a real screen reader"
      ),
      C(`
function EmailField() {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>Email</label>
      <input id={id} type="email" aria-describedby={id + "-hint"} />
      <p id={id + "-hint"}>We never share it.</p>
      <button aria-label="Close dialog" onClick={close}>✕</button>
    </>
  );
}`)
    ),
    card("Next.js App Router Essentials",
      TB(["File", "Purpose"],
        ["`app/page.tsx`", "route UI for `/`"],
        ["`app/layout.tsx`", "shared shell, persists across navigation"],
        ["`app/blog/[slug]/page.tsx`", "dynamic route `/blog/:slug`"],
        ["`loading.tsx`", "Suspense fallback for the segment"],
        ["`error.tsx`", "error boundary (`\"use client\"`)"],
        ["`not-found.tsx`", "404 UI"],
        ["`app/api/x/route.ts`", "API endpoint (`GET`, `POST`…)"],
        ["`(group)/`", "route group, no URL segment"]
      ),
      C(`
// app/blog/[slug]/page.tsx
export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  return <article><h1>{post.title}</h1></article>;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { title: (await getPost(slug)).title };
}`, "tsx"),
      L("Server Components by default; add `\"use client\"` for interactivity", "Mutations via Server Actions + `revalidatePath` / `revalidateTag`", "Use `next/link`, `next/image`, `next/font`")
    ),
    card("Security & Deployment",
      L(
        "JSX **escapes** values automatically → safe from XSS by default",
        "`dangerouslySetInnerHTML` only with sanitized HTML (DOMPurify)",
        "Sanitize user-provided URLs — avoid `javascript:` links",
        "`VITE_*` / `NEXT_PUBLIC_*` env vars are **public** — never put secrets in client code",
        "Validate & authorize on the **server**; client validation is just UX",
        "Keep deps updated (`npm audit`, Dependabot)"
      ),
      C(`
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />

// .env  →  VITE_API_URL=https://api.example.com
const api = import.meta.env.VITE_API_URL;`),
      C(`
npm run build      # Vite → dist/ (static files)
npm run preview    # test the production build locally`, "bash"),
      P("**Hosts:** Vercel, Netlify, Cloudflare Pages, GitHub Pages. SPAs need a fallback rewrite to `index.html` so client routes work on refresh.")
    ),
    card("Common Mistakes → Fixes",
      TB(["Mistake", "Fix"],
        ["`arr.push(x); setArr(arr)`", "`setArr([...arr, x])`"],
        ["`onClick={fn()}`", "`onClick={fn}` / `{() => fn(x)}`"],
        ["Missing / index keys", "stable unique `key={item.id}`"],
        ["Stale count in `setInterval`", "updater `setN(n => n + 1)`"],
        ["Object/function in deps → infinite loop", "move inside effect, memoize, or use primitives"],
        ["`setState` in render body", "move to a handler / effect"],
        ["Storing derived data in state", "compute it during render"],
        ["Component defined inside component", "move it to top level"],
        ["`{count && …}` shows 0", "`{count > 0 && …}`"],
        ["Reading state right after setting it", "use the new value you computed"],
        ["Fetch without cleanup → race", "AbortController / TanStack Query"],
        ["Giant components", "extract components & custom hooks"]
      )
    ),
    card("Interview Quick-Fire",
      L(
        "**Virtual DOM?** JS tree of elements; React diffs it to apply minimal DOM updates.",
        "**Why keys?** Identify list items across renders → correct state & efficient moves.",
        "**Props vs state?** Props: inputs from parent, read-only. State: internal memory, triggers re-render.",
        "**What causes a re-render?** State change, parent re-render, consumed context change.",
        "**useEffect vs useLayoutEffect?** After paint vs before paint (synchronous, blocks).",
        "**useMemo vs useCallback?** Memoized value vs memoized function.",
        "**Why is setState “async”?** Updates are batched; current render sees a snapshot.",
        "**Rules of hooks — why?** React stores hooks by call order.",
        "**Context vs Redux?** Context = dependency injection; Redux = state management with tooling.",
        "**Controlled vs uncontrolled?** React state vs DOM owns the value.",
        "**What is hydration?** Attaching event handlers & state to server-rendered HTML.",
        "**CSR / SSR / SSG / RSC?** Where & when HTML is produced (see Start Here).",
        "**Error boundary limits?** Not events, async, SSR, or itself.",
        "**Fiber?** Re-implementation of reconciliation enabling interruptible, prioritized work.",
        "**StrictMode?** Dev-only double render/effects to surface bugs."
      )
    ),
    card("Practice Projects",
      H("Beginner"),
      L("Counter & tip calculator", "Todo list (CRUD + localStorage)", "Random quote / joke fetcher"),
      H("Intermediate"),
      L("Weather app (API, debounce search, custom hooks)", "Movie search (React Router, detail pages, TanStack Query)", "Kanban board (useReducer, drag & drop)", "Expense tracker with charts"),
      H("Advanced"),
      L("E-commerce: cart (Zustand), checkout (RHF + Zod), payments", "Real-time chat: WebSockets + `useOptimistic`", "Next.js SaaS dashboard: RSC, Server Actions, auth, tests"),
      TIP("Mark cards as learned with the ✓ box — progress is saved in your browser.")
    ),
  ]);
})();
