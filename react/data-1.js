/* Content helpers + Stages 01–02 */
window.CS = { stages: [] };
(function () {
  const H = window.CS.h = {
    P: s => ({ k: "p", s }),
    H: s => ({ k: "h", s }),
    L: (...a) => ({ k: "ul", a }),
    O: (...a) => ({ k: "ol", a }),
    C: (s, lang = "jsx") => ({ k: "code", s: s.replace(/^\n/, "").replace(/\s+$/, ""), lang }),
    TIP: s => ({ k: "tip", s }),
    WARN: s => ({ k: "warn", s }),
    TB: (h, ...rows) => ({ k: "table", h, rows }),
    RAW: s => ({ k: "raw", s }),
    card: (t, ...b) => ({ t, b }),
    stage: (meta, cards) => window.CS.stages.push({ ...meta, cards }),
  };
  const { P, L, O, C, TIP, WARN, TB, RAW, card, stage } = H;

  /* ================= 01 START HERE ================= */
  stage({ id: "start", title: "Start Here", sub: "What React is, what you need first, and the path ahead", color: "#61dafb", full: true, cols: 6, meta: "2–3 days" }, [
    card("Learning Roadmap",
      P("Follow the stages in order. Every card has a number — press **N** to walk them one by one."),
      O(
        "**01 Start Here** — JS refresh, setup with Vite",
        "**02 Fundamentals** — JSX, components, props, state, events, lists, forms → *build a Todo app*",
        "**03 Hooks** — effects, refs, context, reducer, memo, custom hooks → *build a Weather app*",
        "**04 Under the Hood** — rendering, batching, reconciliation, effects done right",
        "**05 Patterns** — composition, lifting state, compound components, error boundaries",
        "**06 Ecosystem** — router, TanStack Query, Zustand/Redux, forms, TypeScript → *build a Movie DB / shop*",
        "**07 Modern React 19** — actions, `use()`, Suspense, Server Components → *build a Next.js app*",
        "**08 Production** — performance, testing, a11y, security, deploy, interviews"
      ),
      TIP("Learn by building: after each stage, ship a tiny project using only what you learned.")
    ),
    card("What is React?",
      P("A JavaScript **library for building user interfaces** out of reusable **components**. You describe *what* the UI should look like for a given state; React figures out *how* to update the DOM."),
      RAW(`<div class="flow"><div class="node">State<small>data</small></div><span class="to">→</span><div class="node">Component<small>render()</small></div><span class="to">→</span><div class="node">UI<small>DOM</small></div><span class="to">→</span><div class="node alt">Event<small>click, type…</small></div><span class="to">↺ setState</span></div>`),
      P("**UI = f(state)** — the core mental model."),
      L(
        "**Declarative** — describe the result, not the steps",
        "**Component-based** — small, composable, reusable pieces",
        "**One-way data flow** — data goes down via props, events go up via callbacks",
        "**Learn once, write anywhere** — `react-dom` (web), React Native (mobile), frameworks like Next.js"
      ),
      C(`
// Imperative (vanilla JS): tell the DOM HOW
const btn = document.createElement("button");
btn.textContent = "0";
btn.onclick = () => { btn.textContent = String(Number(btn.textContent) + 1); };

// Declarative (React): describe WHAT for each state
function Counter() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}`)
    ),
    card("JavaScript You Need First",
      P("Most “React problems” are JavaScript problems. Be comfortable with:"),
      C(`
const { name, age = 18 } = user;           // object destructuring + default
const [first, ...rest] = list;             // array destructuring + rest
const copy = { ...user, age: 30 };         // spread → immutable update
const double = n => n * 2;                 // arrow function
const names = users.filter(u => u.active).map(u => u.name);
const total = cart.reduce((sum, i) => sum + i.price, 0);
const city = user?.address?.city ?? "Unknown"; // optional chaining + nullish
const label = isOn ? "On" : "Off";         // ternary (used a lot in JSX)
export default App;                        // ES modules
import App, { helper } from "./App";
const data = await fetch(url).then(r => r.json()); // promises / async-await`, "js"),
      L(
        "Closures (why stale values happen in effects)",
        "Reference vs value equality (`{} !== {}`)",
        "Non-mutating array methods: `map`, `filter`, `toSorted`, `with`",
        "Event loop basics, `setTimeout`, promises"
      )
    ),
    card("Project Setup (Vite)",
      C(`
npm create vite@latest my-app -- --template react-ts
cd my-app && npm install
npm run dev          # http://localhost:5173
npm run build        # production build → dist/`, "bash"),
      C(`
// src/main.tsx — the entry point
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);`),
      L(
        "**Create React App is deprecated** — use Vite, or a framework",
        "**Frameworks:** Next.js (full-stack, Server Components), React Router v7 (framework mode), Expo (native)",
        "**Install:** React DevTools browser extension, ESLint + `eslint-plugin-react-hooks`, Prettier, TypeScript"
      )
    ),
    card("Glossary",
      TB(["Term", "Meaning"],
        ["Component", "Function that returns JSX (UI piece)"],
        ["Element", "Plain object describing UI: `<h1/>` → `{type:'h1',props}`"],
        ["Props", "Inputs passed from parent (read-only)"],
        ["State", "Data a component remembers between renders"],
        ["Hook", "`use*` function to tap into React features"],
        ["Render", "React calling your component to get JSX"],
        ["Commit", "React applying changes to the real DOM"],
        ["Mount / Unmount", "Component added to / removed from the screen"],
        ["Side effect", "Anything outside rendering: fetch, timers, DOM, subscriptions"],
        ["Reconciliation", "Diffing old vs new tree to find minimal updates"],
        ["Fiber", "React's internal engine; enables interruptible rendering"],
        ["Hydration", "Attaching React to server-rendered HTML"],
        ["Suspense", "Show a fallback while something loads"],
        ["Transition", "A non-urgent, interruptible state update"],
        ["RSC", "React Server Components — render only on the server"]
      )
    ),
    card("Rendering Strategies at a Glance",
      TB(["Strategy", "HTML made…", "Good for"],
        ["**CSR** (SPA)", "in the browser by JS", "dashboards, apps behind login"],
        ["**SSR**", "on the server per request", "SEO + fresh, personalized data"],
        ["**SSG**", "at build time", "blogs, docs, marketing"],
        ["**ISR**", "at build, re-generated periodically", "big catalogs"],
        ["**RSC**", "server components stream UI, ship zero JS for them", "data-heavy pages (Next.js App Router)"]
      ),
      TIP("Plain Vite = CSR. Next.js / React Router framework mode give you SSR/SSG/RSC.")
    ),
  ]);

  /* ================= 02 FUNDAMENTALS ================= */
  stage({ id: "fundamentals", title: "Fundamentals", sub: "JSX, components, props, state, events, lists, forms", color: "#a78bfa", cols: 4, meta: "1–2 weeks" }, [
    card("JSX",
      P("HTML-like syntax inside JavaScript. It compiles to function calls that create **React elements**."),
      C(`
function Welcome() {
  const user = { name: "Ada", avatar: "/ada.png" };
  const isAdmin = true;
  return (
    <>                                    {/* Fragment = one root */}
      <h1 className="title">Hi, {user.name}!</h1>
      <img src={user.avatar} alt="" />    {/* close every tag */}
      <label htmlFor="q">Search</label>
      <input id="q" style={{ fontSize: 16, marginTop: 8 }} />
      {isAdmin && <button onClick={() => alert("hi")}>Admin</button>}
    </>
  );
}`),
      L(
        "Return **one root** element — wrap in `<>…</>` (Fragment)",
        "`class` → `className`, `for` → `htmlFor`, attributes are **camelCase** (`onClick`, `tabIndex`)",
        "`{ }` embeds any JS **expression** (not statements like `if`/`for`)",
        "`style` takes an **object**: `style={{ color: \"red\" }}`",
        "Comments: `{/* like this */}`",
        "`<h1 className=\"x\">Hi</h1>` → `jsx(\"h1\", { className: \"x\", children: \"Hi\" })`"
      )
    ),
    card("Components",
      P("A component is a **JavaScript function that returns JSX**. Names must start with a **Capital letter**."),
      C(`
// Button.jsx
export default function Button({ label, onClick }) {
  return <button className="btn" onClick={onClick}>{label}</button>;
}

// App.jsx
import Button from "./Button";

export function App() {
  return (
    <main>
      <Button label="Save" onClick={save} />
      <Button label="Cancel" onClick={cancel} />
    </main>
  );
}`),
      L(
        "Lowercase `<button>` = HTML tag · Capitalized `<Button>` = your component",
        "**Pure:** same props/state → same JSX; no side effects while rendering",
        "**Never define a component inside another** — it remounts (and loses state) every render",
        "Usually one component per file; named or default export",
        "Class components still work but are legacy — use functions + hooks"
      )
    ),
    card("Props",
      P("Props are a component's **inputs** — passed like HTML attributes, received as one object."),
      C(`
function Avatar({ person, size = 48, ...rest }) {   // destructure + default
  return <img src={person.url} width={size} height={size} alt={person.name} {...rest} />;
}

<Avatar person={{ name: "Lin", url: "/lin.jpg" }} size={64} className="round" />

// children = whatever is between the tags
function Card({ title, children }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

<Card title="Profile">
  <Avatar person={lin} />
</Card>`),
      L(
        "Props are **read-only** — never mutate them",
        "Anything can be a prop: strings, numbers, objects, arrays, **functions**, **JSX**",
        "Data flows **down**; pass callbacks (`onSave`) so children can talk **up**",
        "`key` is special — React uses it, it is not passed to your component"
      )
    ),
    card("State with useState",
      P("State is a component's **memory**. Updating it **re-renders** the component."),
      C(`
import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);   // [value, setter]
  return (
    <button onClick={() => setCount(c => c + 1)}>
      Clicked {count} times
    </button>
  );
}`),
      C(`
// objects & arrays: always create NEW ones (never mutate)
const [user, setUser] = useState({ name: "", age: 0 });
setUser({ ...user, name: "Ada" });                         // copy + override

const [todos, setTodos] = useState([]);
setTodos([...todos, newTodo]);                             // add
setTodos(todos.filter(t => t.id !== id));                  // remove
setTodos(todos.map(t => (t.id === id ? { ...t, done: !t.done } : t))); // update

const [rows] = useState(() => buildBigTable());            // lazy initial value`),
      L(
        "Use the **updater form** `setX(prev => …)` when the new value depends on the old one",
        "State is **local & private** to each component instance",
        "Regular variables reset every render; state persists"
      )
    ),
    card("Handling Events",
      C(`
function Toolbar({ id }) {
  function handleClick(e) {
    console.log("clicked", e.target);
  }
  return (
    <>
      <button onClick={handleClick}>OK</button>          {/* ✅ pass the function */}
      <button onClick={handleClick()}>Bad</button>       {/* ❌ runs during render */}
      <button onClick={() => remove(id)}>Delete</button> {/* ✅ with arguments */}
      <a href="/x" onClick={e => { e.preventDefault(); go(); }}>Go</a>
    </>
  );
}`),
      TB(["Event", "Fires when"],
        ["`onClick`", "element clicked / Enter on a button"],
        ["`onChange`", "**every keystroke** in inputs (unlike DOM)"],
        ["`onSubmit`", "form submitted — call `e.preventDefault()`"],
        ["`onKeyDown`", "key pressed (`e.key === \"Enter\"`)"],
        ["`onFocus` / `onBlur`", "focus gained / lost"],
        ["`onMouseEnter`", "pointer enters (doesn't bubble)"]
      ),
      L(
        "Events receive a **SyntheticEvent** (same API as the DOM's)",
        "They bubble — stop with `e.stopPropagation()`",
        "Name your own handler props `onSomething`, handlers `handleSomething`"
      )
    ),
    card("Conditional Rendering",
      C(`
function Page({ loading, isLoggedIn, error, items, user, status }) {
  if (loading) return <Spinner />;               // early return

  const icons = { success: <Check />, error: <Cross />, info: <Info /> };

  return (
    <div>
      {isLoggedIn ? <Dashboard /> : <Login />}   {/* if / else */}
      {error && <p className="err">{error}</p>}   {/* if */}
      {items.length > 0 && <List items={items} />}
      <span>{user?.name ?? "Guest"}</span>
      {icons[status]}                            {/* lookup map */}
    </div>
  );
}`),
      WARN("`{count && <p>…</p>}` renders **0** when count is 0. Use `count > 0 &&` or a ternary."),
      L("Return `null` to render nothing", "`null`, `undefined`, `true`, `false` render nothing — but `0` and `NaN` **do** render")
    ),
    card("Lists & Keys",
      C(`
const people = [{ id: 1, name: "Ada" }, { id: 2, name: "Lin" }];

<ul>
  {people
    .filter(p => p.name.startsWith("A"))
    .map(p => <li key={p.id}>{p.name}</li>)}
</ul>

// several elements per item → keyed Fragment
import { Fragment } from "react";
{terms.map(t => (
  <Fragment key={t.id}>
    <dt>{t.term}</dt>
    <dd>{t.desc}</dd>
  </Fragment>
))}`),
      L(
        "Keys must be **unique among siblings** and **stable** (DB id, slug)",
        "**Never** `key={Math.random()}` — remounts every render",
        "Index as key only for static lists that never reorder/filter",
        "Put the key on the **outermost** element returned from `map`"
      ),
      TIP("Keys tell React *which item is which* so state & DOM stay attached to the right item.")
    ),
    card("Forms (Controlled Inputs)",
      C(`
function Signup() {
  const [form, setForm] = useState({ email: "", plan: "free", agree: false });

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    api.signup(form);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="email" value={form.email} onChange={handleChange} />
      <select name="plan" value={form.plan} onChange={handleChange}>
        <option value="free">Free</option>
        <option value="pro">Pro</option>
      </select>
      <input type="checkbox" name="agree" checked={form.agree} onChange={handleChange} />
      <button disabled={!form.agree}>Sign up</button>
    </form>
  );
}`),
      P("**Uncontrolled** alternative — let the DOM hold the values, read them on submit:"),
      C(`
function Quick() {
  function handleSubmit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    console.log(data); // { email: "…" }
  }
  return (
    <form onSubmit={handleSubmit}>
      <input name="email" defaultValue="" />
      <button>Go</button>
    </form>
  );
}`),
      L("`value` + `onChange` = controlled · `defaultValue` = uncontrolled", "`<textarea value>` and `<select value>` work like inputs", "Checkbox uses `checked`, not `value`")
    ),
    card("Styling Basics",
      C(`
import "./global.css";                      // global stylesheet
import styles from "./Button.module.css";   // CSS Modules = scoped classes
import clsx from "clsx";                    // conditional classNames

function Button({ active, size, color, children }) {
  return (
    <button
      className={clsx(styles.btn, active && styles.active, size === "lg" && "big")}
      style={{ backgroundColor: color, padding: "8px 12px" }}   // inline object
    >
      {children}
    </button>
  );
}

// Tailwind CSS: utility classes directly in JSX
<div className="flex items-center gap-4 rounded-xl bg-slate-900 p-6 text-white" />`),
      L("Inline styles: camelCase keys, numbers = px", "Prefer classes over inline styles for anything reusable", "More options compared in **Ecosystem → Styling**")
    ),
  ]);
})();
