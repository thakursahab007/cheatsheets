/* Stages 03–04 */
(function () {
  const { P, H, L, O, C, TIP, WARN, TB, RAW, card, stage } = window.CS.h;

  /* ================= 03 HOOKS ================= */
  stage({ id: "hooks", title: "Hooks", sub: "Effects, refs, context, reducers, memoization, custom hooks", color: "#34d399", cols: 4, meta: "1–2 weeks" }, [
    card("Rules of Hooks",
      O(
        "Call hooks **only at the top level** — not inside loops, conditions, nested functions, or after an early `return`",
        "Call hooks **only from React components or custom hooks** — not regular functions",
        "Custom hook names **must start with `use`**"
      ),
      C(`
// ❌ conditional hook — call order changes between renders
if (user) {
  const [x, setX] = useState(0);
}

// ✅ hooks first, conditions after
const [x, setX] = useState(0);
if (!user) return null;`),
      P("**Why?** React tracks hooks by **call order** (a list per component). Changing the order mixes up their state."),
      TIP("Install `eslint-plugin-react-hooks` — it catches these and missing dependencies. Exception: `use()` may be called conditionally.")
    ),
    card("useEffect",
      P("Synchronize a component with an **external system** (network, timers, subscriptions, DOM APIs). Runs **after** the screen paints."),
      C(`
useEffect(() => {
  const id = setInterval(tick, 1000);    // setup
  return () => clearInterval(id);        // cleanup: before re-run & on unmount
}, [tick]);                              // dependency array`),
      TB(["Dependencies", "Effect runs…"],
        ["*(omitted)*", "after **every** render"],
        ["`[]`", "once after mount *(twice in dev StrictMode)*"],
        ["`[a, b]`", "after mount + whenever `a` or `b` changes (`Object.is`)"]
      ),
      C(`
// fetching with cleanup to avoid race conditions
useEffect(() => {
  const ctrl = new AbortController();
  fetch("/api/users/" + id, { signal: ctrl.signal })
    .then(r => r.json())
    .then(setUser)
    .catch(err => { if (err.name !== "AbortError") setError(err); });
  return () => ctrl.abort();
}, [id]);`),
      WARN("List **every** reactive value used inside (props, state, functions). Lying about deps causes stale data bugs.")
    ),
    card("useRef",
      P("A mutable box `{ current }` that **persists across renders** and **doesn't trigger a re-render** when changed."),
      C(`
function Stopwatch() {
  const inputRef = useRef(null);   // 1) access a DOM node
  const timerId = useRef(null);    // 2) keep a value without re-rendering

  const start = () => { timerId.current = setInterval(tick, 100); };
  const stop = () => clearInterval(timerId.current);

  return (
    <>
      <input ref={inputRef} />
      <button onClick={() => inputRef.current.focus()}>Focus</button>
      <button onClick={start}>Start</button>
      <button onClick={stop}>Stop</button>
    </>
  );
}`),
      TB(["", "useRef", "useState"],
        ["Change re-renders?", "No", "Yes"],
        ["Mutable?", "Yes (`ref.current = x`)", "No (use setter)"],
        ["Read during render?", "Avoid", "Yes"]
      ),
      C(`
// ref callback (React 19 supports a cleanup return)
<div ref={node => {
  observer.observe(node);
  return () => observer.unobserve(node);
}} />`)
    ),
    card("useContext",
      P("Pass data **deep down the tree** without threading props through every level."),
      C(`
const ThemeContext = createContext("light");          // 1) create (+ default)

function App() {
  const [theme, setTheme] = useState("dark");
  return (
    <ThemeContext value={theme}>                     {/* 2) provide (React 19) */}
      <Toolbar />
    </ThemeContext>
  );
}

function Button() {
  const theme = useContext(ThemeContext);            // 3) consume nearest provider
  return <button className={theme}>OK</button>;
}`),
      P("Production pattern — provider + custom hook:"),
      C(`
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const value = useMemo(
    () => ({ user, login: setUser, logout: () => setUser(null) }),
    [user]
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}`),
      L("Before React 19: `<ThemeContext.Provider value={…}>`", "**All consumers re-render** when the value changes → memoize the value, split contexts", "Great for theme, auth, locale; not for fast-changing data")
    ),
    card("useReducer",
      P("Move complex state logic into a pure **reducer**: `(state, action) => newState`."),
      C(`
function reducer(state, action) {
  switch (action.type) {
    case "added":
      return [...state, { id: action.id, text: action.text, done: false }];
    case "toggled":
      return state.map(t => (t.id === action.id ? { ...t, done: !t.done } : t));
    case "deleted":
      return state.filter(t => t.id !== action.id);
    default:
      throw new Error("Unknown action: " + action.type);
  }
}

function Todos() {
  const [todos, dispatch] = useReducer(reducer, []);
  return (
    <button onClick={() => dispatch({ type: "added", id: Date.now(), text: "Learn" })}>
      Add ({todos.length})
    </button>
  );
}`),
      L("Use when: many related values, complex transitions, next state depends on many things", "Reducers must be **pure** — no fetch, no mutation", "Combine with Context (`dispatch` is stable) for app-level state")
    ),
    card("useMemo · useCallback · memo",
      C(`
// cache an expensive VALUE between renders
const visible = useMemo(() => filterTodos(todos, tab), [todos, tab]);

// cache a FUNCTION identity (useful when passing to memo children)
const handleSave = useCallback(id => save(id, draft), [draft]);

// skip re-rendering a component when its props are equal (shallow)
const Row = memo(function Row({ item, onSave }) {
  return <li onClick={() => onSave(item.id)}>{item.name}</li>;
});`),
      TB(["API", "Caches", "Returns"],
        ["`useMemo(fn, deps)`", "result of `fn()`", "value"],
        ["`useCallback(fn, deps)`", "`fn` itself", "function"],
        ["`memo(Component)`", "rendered output", "component"]
      ),
      L(
        "**Measure first** (React DevTools Profiler) — memoization has a cost",
        "`memo` only helps if props are **stable** — new `{}`/`[]`/`() => {}` every render breaks it",
        "With the **React Compiler** you rarely write these by hand"
      )
    ),
    card("Custom Hooks",
      P("Extract reusable **stateful logic** into a function whose name starts with `use`."),
      C(`
function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    const saved = localStorage.getItem(key);
    return saved !== null ? JSON.parse(saved) : initial;
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}

function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// usage
const [name, setName] = useLocalStorage("name", "");
const query = useDebounce(search, 500);`),
      L("Hooks share **logic**, not state — every call gets its own state", "Ideas: `useToggle`, `useOnlineStatus`, `useMediaQuery`, `useClickOutside`, `useFetch`, `usePrevious`")
    ),
    card("useTransition & useDeferredValue",
      P("Concurrent features: keep the UI **responsive** during heavy updates."),
      C(`
// useTransition — mark an update as non-urgent
const [isPending, startTransition] = useTransition();

function selectTab(next) {
  startTransition(() => setTab(next));   // can be interrupted by typing/clicks
}
{isPending && <Spinner />}

// useDeferredValue — render a "lagging" copy of a value
const [query, setQuery] = useState("");
const deferredQuery = useDeferredValue(query);

<input value={query} onChange={e => setQuery(e.target.value)} />
<SlowList query={deferredQuery} />       {/* input stays snappy */}`),
      L("`useTransition` — you control the **setter**", "`useDeferredValue` — you only have the **value** (e.g. from props)", "Neither is a debounce: no fixed delay, work is just lower priority")
    ),
    card("All Built-in Hooks",
      TB(["Hook", "Use it for"],
        ["`useState`", "local state"],
        ["`useReducer`", "complex state logic"],
        ["`useContext`", "read context"],
        ["`useRef`", "DOM refs, mutable values"],
        ["`useEffect`", "sync with external systems (after paint)"],
        ["`useLayoutEffect`", "measure DOM **before** paint (tooltips) — blocks paint"],
        ["`useInsertionEffect`", "CSS-in-JS libraries only"],
        ["`useMemo` / `useCallback`", "cache values / functions"],
        ["`useTransition`", "non-urgent updates + `isPending`"],
        ["`useDeferredValue`", "deferred copy of a value"],
        ["`useId`", "unique, SSR-safe ids for a11y attributes"],
        ["`useImperativeHandle`", "customize what a `ref` exposes"],
        ["`useSyncExternalStore`", "subscribe to external stores / browser APIs"],
        ["`useDebugValue`", "label custom hooks in DevTools"],
        ["`useEffectEvent` *(19.2)*", "non-reactive logic called from effects"],
        ["`useActionState`", "state from a form action *(19)*"],
        ["`useFormStatus`", "parent form pending status *(19, react-dom)*"],
        ["`useOptimistic`", "optimistic UI *(19)*"],
        ["`use`", "read a promise or context (conditional OK)"]
      )
    ),
  ]);

  /* ================= 04 UNDER THE HOOD ================= */
  stage({ id: "internals", title: "Under the Hood", sub: "How rendering, state updates and reconciliation really work", color: "#fbbf24", cols: 4, meta: "3–4 days" }, [
    card("Render → Commit Cycle",
      RAW(`<div class="flow">
        <div class="node">1 · Trigger<small>initial render or setState</small></div><span class="to">→</span>
        <div class="node">2 · Render<small>React calls components, diffs trees</small></div><span class="to">→</span>
        <div class="node">3 · Commit<small>minimal DOM changes</small></div><span class="to">→</span>
        <div class="node alt">useLayoutEffect<small>before paint</small></div><span class="to">→</span>
        <div class="node">4 · Paint<small>browser draws</small></div><span class="to">→</span>
        <div class="node alt">useEffect<small>after paint</small></div>
      </div>`),
      L(
        "**Rendering = calling your component function.** It must be pure.",
        "A render does **not** always change the DOM — if output is equal, nothing is committed",
        "Render phase can be paused/thrown away (concurrent); commit is always synchronous",
        "Effects clean up the previous run before running again"
      )
    ),
    card("When Does a Component Re-render?",
      O(
        "Its **state** changes (to a different value by `Object.is`)",
        "Its **parent re-renders** — children re-render by default, even with identical props",
        "A **context** it reads changes"
      ),
      P("Not on: ref changes, plain variable changes, or mutating props/state."),
      C(`
// ❌ every keystroke re-renders <ExpensiveTree />
function App() {
  const [color, setColor] = useState("red");
  return (
    <div style={{ color }}>
      <input value={color} onChange={e => setColor(e.target.value)} />
      <ExpensiveTree />
    </div>
  );
}

// ✅ "lift content up": pass it as children — it is created by the parent
function ColorPicker({ children }) {
  const [color, setColor] = useState("red");
  return (
    <div style={{ color }}>
      <input value={color} onChange={e => setColor(e.target.value)} />
      {children}
    </div>
  );
}
<ColorPicker><ExpensiveTree /></ColorPicker>`),
      TIP("Fixes before reaching for `memo`: move state down, lift content up as `children`.")
    ),
    card("State is a Snapshot · Batching",
      C(`
const [n, setN] = useState(0);

function handleClick() {
  setN(n + 1);
  setN(n + 1);
  setN(n + 1);
  console.log(n);      // 0 — this render's snapshot
}                      // result: 1  (0 + 1, three times)

function handleClickFixed() {
  setN(p => p + 1);
  setN(p => p + 1);
  setN(p => p + 1);    // queued updaters → 3
}`),
      L(
        "`setX` **schedules** a re-render; the variable doesn't change in the current one",
        "**Automatic batching** (React 18+): many `setX` calls in one event/promise/timeout → **one** render",
        "`flushSync(() => setX(v))` forces a synchronous update (rarely needed)",
        "Setting the same value bails out of rendering"
      )
    ),
    card("Immutable Updates Cheat Table",
      TB(["Goal", "❌ Mutates", "✅ Returns new"],
        ["Add", "`push`, `unshift`", "`[...arr, x]`, `[x, ...arr]`"],
        ["Remove", "`splice`, `pop`", "`arr.filter(…)`"],
        ["Replace", "`arr[i] = x`", "`arr.map(…)`, `arr.with(i, x)`"],
        ["Insert at i", "`splice(i, 0, x)`", "`[...arr.slice(0,i), x, ...arr.slice(i)]`"],
        ["Sort / reverse", "`sort()`, `reverse()`", "`toSorted()`, `toReversed()`"],
        ["Object field", "`obj.a = 1`", "`{ ...obj, a: 1 }`"]
      ),
      C(`
// nested update: copy every level you touch
setPerson(p => ({ ...p, address: { ...p.address, city: "Pune" } }));

// or let Immer do it (npm i use-immer)
const [person, updatePerson] = useImmer(initialPerson);
updatePerson(draft => { draft.address.city = "Pune"; });`),
      TIP("Why? React compares by **reference**. Mutating keeps the same reference → no re-render, broken memo.")
    ),
    card("Reconciliation & Keys",
      P("React diffs the new element tree against the previous one:"),
      L(
        "**Same type at same position** → keep DOM & state, update props",
        "**Different type** (`<div>` → `<section>`, `<A>` → `<B>`) → destroy subtree, mount new (state lost)",
        "**Keys** identify list items → moves instead of re-creates",
        "**Changing a key forces a remount** — the cleanest way to reset state"
      ),
      C(`
// reset the whole form whenever the selected contact changes
<EditContact key={contact.id} contact={contact} />

// ❌ state jumps between rows when the list is reordered
{items.map((item, i) => <Row key={i} item={item} />)}

// ✅
{items.map(item => <Row key={item.id} item={item} />)}`),
      P("**Virtual DOM** = lightweight JS objects describing UI. **Fiber** = React's internal work-unit architecture enabling interruptible, prioritized rendering.")
    ),
    card("Lifecycle: Classes → Hooks",
      TB(["Class component", "Function component"],
        ["`constructor`", "`useState(init)` / lazy init"],
        ["`componentDidMount`", "`useEffect(fn, [])`"],
        ["`componentDidUpdate`", "`useEffect(fn, [deps])`"],
        ["`componentWillUnmount`", "cleanup returned by `useEffect`"],
        ["`shouldComponentUpdate`", "`React.memo`"],
        ["`getDerivedStateFromProps`", "compute during render / reset with `key`"],
        ["`getSnapshotBeforeUpdate`", "`useLayoutEffect`"],
        ["`componentDidCatch`", "Error Boundary (still a class)"],
        ["`this.setState({…})`", "`setX` / `useReducer`"]
      ),
      C(`
useEffect(() => {
  console.log("mounted, or roomId changed");
  return () => console.log("cleanup: before next run & on unmount");
}, [roomId]);`),
      TIP("Think in **synchronization**, not lifecycles: “keep X in sync with `roomId`”.")
    ),
    card("You Might Not Need an Effect",
      C(`
// ❌ derived state via effect: extra render + out-of-sync bugs
const [fullName, setFullName] = useState("");
useEffect(() => { setFullName(first + " " + last); }, [first, last]);

// ✅ compute during render
const fullName = first + " " + last;

// ❌ event logic in an effect
useEffect(() => { if (submitted) post(form); }, [submitted]);

// ✅ do it where it happens
function handleSubmit() { post(form); }`),
      TB(["Need to…", "Instead of an effect"],
        ["transform data for display", "compute in render (`useMemo` if slow)"],
        ["respond to a user action", "event handler"],
        ["reset state when a prop changes", "`key` on the component"],
        ["notify parent of a change", "call the callback in the same handler"],
        ["fetch data", "framework loader / TanStack Query / RSC"]
      )
    ),
    card("StrictMode",
      C(`
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);`),
      L(
        "**Development only** — zero effect in production",
        "Renders components **twice** → exposes impure render logic",
        "Runs effects **setup → cleanup → setup** → exposes missing cleanups",
        "Warns about deprecated APIs"
      ),
      WARN("“My effect runs twice!” — that's StrictMode. Don't remove it; add the missing cleanup.")
    ),
  ]);
})();
