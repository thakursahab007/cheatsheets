/* Stages 05–06 */
(function () {
  const { P, H, L, O, C, TIP, WARN, TB, RAW, card, stage } = window.CS.h;

  /* ================= 05 PATTERNS ================= */
  stage({ id: "patterns", title: "Patterns & Architecture", sub: "Composition, data flow, reusable component APIs, resilience", color: "#f472b6", cols: 4, meta: "1 week" }, [
    card("Composition & children",
      P("Build big components from small ones. Pass **JSX as props** to create “slots”."),
      C(`
function Layout({ header, sidebar, children }) {
  return (
    <div className="layout">
      <header>{header}</header>
      <aside>{sidebar}</aside>
      <main>{children}</main>
    </div>
  );
}

<Layout header={<Nav />} sidebar={<Filters />}>
  <ProductGrid />
</Layout>`),
      TIP("React favors **composition over inheritance** — you never need `class Button extends MyButton`.")
    ),
    card("Lifting State Up",
      RAW(`<div class="flow" style="justify-content:center">
        <div class="node">Parent<small>owns state</small></div>
      </div>
      <div class="flow" style="justify-content:center"><span class="to">↙ props down</span><span class="to" style="margin-left:40px">events up ↗</span></div>
      <div class="flow" style="justify-content:center">
        <div class="node alt">Panel A<small>isActive</small></div><div class="node alt">Panel B<small>onShow()</small></div>
      </div>`),
      C(`
function Accordion() {
  const [active, setActive] = useState(0);   // single source of truth
  return (
    <>
      <Panel title="About" isActive={active === 0} onShow={() => setActive(0)} />
      <Panel title="Pricing" isActive={active === 1} onShow={() => setActive(1)} />
    </>
  );
}

function Panel({ title, isActive, onShow, children }) {
  return (
    <section>
      <h3>{title}</h3>
      {isActive ? <p>{children}</p> : <button onClick={onShow}>Show</button>}
    </section>
  );
}`),
      L("When two components need the same data, move it to their **closest common parent**", "**Props down, events up** — one-way data flow")
    ),
    card("Where Should State Live?",
      TB(["Situation", "Put it in"],
        ["Used by one component", "`useState` locally"],
        ["Shared by siblings", "lift to common parent"],
        ["Deep tree, rarely changes (theme, auth, locale)", "Context"],
        ["Data from the server", "TanStack Query / SWR / RSC"],
        ["Shareable / bookmarkable (filters, page, tab)", "URL search params"],
        ["Complex, global client state", "Zustand / Redux Toolkit"],
        ["Form fields & validation", "form actions / React Hook Form"],
        ["Can be computed from other state", "**nowhere** — derive it"]
      ),
      TIP("Prop drilling 3+ levels? Try composition (`children`) first, then Context, then a store.")
    ),
    card("Compound Components",
      P("Components that work together and share implicit state via Context — flexible, readable APIs."),
      C(`
const TabsCtx = createContext(null);

function Tabs({ defaultValue, children }) {
  const [value, setValue] = useState(defaultValue);
  return <TabsCtx value={{ value, setValue }}>{children}</TabsCtx>;
}

Tabs.Trigger = function Trigger({ value, children }) {
  const ctx = useContext(TabsCtx);
  return (
    <button aria-selected={ctx.value === value} onClick={() => ctx.setValue(value)}>
      {children}
    </button>
  );
};

Tabs.Panel = function Panel({ value, children }) {
  const ctx = useContext(TabsCtx);
  return ctx.value === value ? <div>{children}</div> : null;
};

<Tabs defaultValue="account">
  <Tabs.Trigger value="account">Account</Tabs.Trigger>
  <Tabs.Trigger value="billing">Billing</Tabs.Trigger>
  <Tabs.Panel value="account">…</Tabs.Panel>
  <Tabs.Panel value="billing">…</Tabs.Panel>
</Tabs>`),
      P("Used by Radix UI, shadcn/ui, Headless UI, Reach.")
    ),
    card("Render Props & HOCs",
      C(`
// Render prop: component supplies data, caller decides UI
<MouseTracker render={({ x, y }) => <p>{x}, {y}</p>} />

// Higher-Order Component: function that wraps a component
function withAuth(Component) {
  return function Guarded(props) {
    const { user } = useAuth();
    return user ? <Component {...props} user={user} /> : <Navigate to="/login" />;
  };
}
export default withAuth(Dashboard);

// ✅ Modern: a custom hook replaces most of both
const { x, y } = useMousePosition();`),
      L("You'll still meet them in older code & libraries", "Prefer **custom hooks** for sharing logic")
    ),
    card("Controlled vs Uncontrolled",
      TB(["", "Controlled", "Uncontrolled"],
        ["Source of truth", "React state", "the DOM"],
        ["Props", "`value` + `onChange`", "`defaultValue`"],
        ["Read value", "state variable", "`ref` / `FormData`"],
        ["Live validation / formatting", "easy", "harder"],
        ["Re-renders", "every keystroke", "none"],
        ["Best for", "dynamic & dependent fields", "simple forms, `<input type=\"file\">`"]
      ),
      P("Same idea applies to your components: a `<Toggle>` can accept `checked`+`onChange` (controlled) or `defaultChecked` (uncontrolled)."),
      WARN("Don't switch an input between controlled and uncontrolled — e.g. `value={undefined}` then `value=\"x\"`. Default to `\"\"`.")
    ),
    card("Error Boundaries",
      C(`
class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };                       // render fallback next
  }
  componentDidCatch(error, info) {
    logToService(error, info.componentStack);
  }
  render() {
    if (this.state.error) return this.props.fallback;
    return this.props.children;
  }
}

<ErrorBoundary fallback={<p>Something went wrong.</p>}>
  <Profile />
</ErrorBoundary>`),
      H("Catches"),
      P("Errors thrown while **rendering**, in lifecycle methods and constructors of the tree below."),
      H("Does NOT catch"),
      L("Event handlers → use `try/catch`", "Async code (timeouts, promises) unless re-thrown in render", "Server-side rendering", "Errors in the boundary itself"),
      TIP("Use the `react-error-boundary` package: `<ErrorBoundary FallbackComponent={…} onReset={…}>`.")
    ),
    card("Portals · Fragments · Refs",
      C(`
import { createPortal } from "react-dom";

function Modal({ open, onClose, children }) {
  if (!open) return null;
  return createPortal(
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>{children}</div>
    </div>,
    document.body                           // rendered outside the parent DOM
  );
}`),
      P("Portals escape `overflow:hidden`/`z-index` traps, but events still bubble through the **React** tree."),
      C(`
// React 19: ref is a normal prop on function components
function TextInput({ ref, ...props }) {
  return <input ref={ref} {...props} />;
}
// React 18 and below: const TextInput = forwardRef((props, ref) => …)

// expose a custom, limited API to the parent
function Player({ ref }) {
  const video = useRef(null);
  useImperativeHandle(ref, () => ({ play: () => video.current.play() }));
  return <video ref={video} src="/clip.mp4" />;
}`)
    ),
    card("Folder Structure",
      RAW(`<div class="tree">src/
├─ app/            <span style="color:var(--dim)"># shell, providers, router</span>
├─ features/
│  ├─ auth/
│  │  ├─ components/LoginForm.tsx
│  │  ├─ hooks/useAuth.ts
│  │  ├─ api.ts
│  │  └─ index.ts   <span style="color:var(--dim)"># public exports</span>
│  └─ cart/ …
├─ components/ui/  <span style="color:var(--dim)"># Button, Modal, Input</span>
├─ hooks/          <span style="color:var(--dim)"># shared hooks</span>
├─ lib/            <span style="color:var(--dim)"># api client, utils</span>
├─ routes/ or pages/
├─ styles/
└─ main.tsx</div>`),
      L("Group by **feature**, not by file type, once the app grows", "Co-locate tests, styles and stories next to components", "Keep components small; extract hooks for logic", "Use absolute imports (`@/components/...`)")
    ),
  ]);

  /* ================= 06 ECOSYSTEM ================= */
  stage({ id: "ecosystem", title: "Ecosystem", sub: "Routing, data fetching, state libraries, forms, TypeScript, styling", color: "#60a5fa", cols: 4, meta: "2–3 weeks" }, [
    card("Routing — React Router",
      C(`
// npm i react-router
import { BrowserRouter, Routes, Route, Link, NavLink, Outlet,
         Navigate, useParams, useNavigate, useSearchParams } from "react-router";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="users/:id" element={<User />} />
          <Route path="admin" element={<RequireAuth><Admin /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function Layout() {
  return (
    <>
      <nav><NavLink to="/">Home</NavLink> <Link to="/users/7">User 7</Link></nav>
      <Outlet />                                 {/* child route renders here */}
    </>
  );
}

function User() {
  const { id } = useParams();                    // /users/:id
  const [params, setParams] = useSearchParams(); // ?tab=posts
  const navigate = useNavigate();
  return <button onClick={() => navigate("/")}>Back from {id}</button>;
}

function RequireAuth({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}`),
      L("**Data mode:** `createBrowserRouter` + `RouterProvider` with `loader`/`action` per route", "**Framework mode (v7):** full-stack SSR, file routes (formerly Remix)", "Alternative: **TanStack Router** (fully type-safe)")
    ),
    card("Data Fetching — TanStack Query",
      C(`
// npm i @tanstack/react-query
const queryClient = new QueryClient();
<QueryClientProvider client={queryClient}><App /></QueryClientProvider>

function Todos() {
  const { data, isPending, error } = useQuery({
    queryKey: ["todos"],
    queryFn: () => fetch("/api/todos").then(r => r.json()),
    staleTime: 60000,
  });

  const qc = useQueryClient();
  const addTodo = useMutation({
    mutationFn: todo => fetch("/api/todos", { method: "POST", body: JSON.stringify(todo) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["todos"] }),
  });

  if (isPending) return <Spinner />;
  if (error) return <p>{error.message}</p>;
  return (
    <>
      {data.map(t => <p key={t.id}>{t.title}</p>)}
      <button onClick={() => addTodo.mutate({ title: "New" })}>Add</button>
    </>
  );
}`),
      L("Caching, dedupe, background refetch, retries, pagination, infinite scroll, devtools", "**Server state ≠ client state** — don't copy API data into Redux", "Alternatives: SWR, RTK Query, framework loaders, RSC")
    ),
    card("Global State — Redux Toolkit",
      C(`
// npm i @reduxjs/toolkit react-redux
const counterSlice = createSlice({
  name: "counter",
  initialState: { value: 0 },
  reducers: {
    increment: state => { state.value += 1; },     // Immer: safe "mutation"
    addBy: (state, action) => { state.value += action.payload; },
  },
});
export const { increment, addBy } = counterSlice.actions;

export const store = configureStore({
  reducer: { counter: counterSlice.reducer },
});

<Provider store={store}><App /></Provider>

function Counter() {
  const value = useSelector(state => state.counter.value);
  const dispatch = useDispatch();
  return <button onClick={() => dispatch(addBy(5))}>{value}</button>;
}`),
      L("Async: `createAsyncThunk` or **RTK Query** (`createApi`)", "Great DevTools (time-travel), strict patterns for big teams")
    ),
    card("Global State — Zustand",
      C(`
// npm i zustand
import { create } from "zustand";

const useCart = create((set, get) => ({
  items: [],
  add: item => set(s => ({ items: [...s.items, item] })),
  remove: id => set(s => ({ items: s.items.filter(i => i.id !== id) })),
  total: () => get().items.reduce((sum, i) => sum + i.price, 0),
}));

function CartBadge() {
  const count = useCart(s => s.items.length);   // select a slice → fewer re-renders
  return <span>{count}</span>;
}`),
      L("No Provider, tiny API, works outside React too", "Middleware: `persist`, `devtools`, `immer`")
    ),
    card("State Tools Compared",
      TB(["Tool", "Best for", "Boilerplate"],
        ["`useState` / `useReducer`", "local UI state", "none"],
        ["Context", "low-frequency globals", "low"],
        ["Zustand", "simple global client state", "very low"],
        ["Redux Toolkit", "large apps, strict flow, devtools", "medium"],
        ["Jotai", "fine-grained atoms", "low"],
        ["TanStack Query / SWR", "**server** state & caching", "low"],
        ["URL params", "filters, pagination, tabs", "none"]
      )
    ),
    card("Forms — React Hook Form + Zod",
      C(`
// npm i react-hook-form zod @hookform/resolvers
const schema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Min 8 characters"),
});

function Login() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm({ resolver: zodResolver(schema) });

  return (
    <form onSubmit={handleSubmit(async data => await login(data))}>
      <input {...register("email")} />
      {errors.email && <p>{errors.email.message}</p>}

      <input type="password" {...register("password")} />
      {errors.password && <p>{errors.password.message}</p>}

      <button disabled={isSubmitting}>Log in</button>
    </form>
  );
}`),
      L("Uncontrolled under the hood → very few re-renders", "Same Zod schema can validate on the server", "Simple forms? React 19 form **actions** may be enough")
    ),
    card("TypeScript with React",
      C(`
type ButtonProps = {
  variant?: "primary" | "ghost";             // optional + union
  icon?: React.ReactNode;                    // anything renderable
} & React.ComponentProps<"button">;         // + all native button props

function Button({ variant = "primary", icon, children, ...rest }: ButtonProps) {
  return <button className={variant} {...rest}>{icon}{children}</button>;
}

const [user, setUser] = useState<User | null>(null);
const inputRef = useRef<HTMLInputElement>(null);

function onChange(e: React.ChangeEvent<HTMLInputElement>) { setQ(e.target.value); }
function onSubmit(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); }

// generic component
function List<T>({ items, render }: { items: T[]; render: (item: T) => React.ReactNode }) {
  return <ul>{items.map(render)}</ul>;
}

// typed context
const ThemeCtx = createContext<"light" | "dark">("light");`, "tsx"),
      L("Use `type` or `interface` for props — both fine", "Prefer `React.ReactNode` for children", "Avoid `React.FC` — plain functions are clearer")
    ),
    card("Styling Options",
      TB(["Approach", "Pros", "Cons"],
        ["Global CSS", "simple", "name clashes"],
        ["CSS Modules", "scoped, zero runtime, built-in", "separate files"],
        ["Tailwind CSS", "fast, consistent tokens", "long class strings"],
        ["styled-components / Emotion", "dynamic styles via props", "runtime cost, RSC friction"],
        ["vanilla-extract / Panda", "typed, zero runtime", "build setup"],
        ["UI kits: MUI, Mantine, Chakra", "ready-made components", "bundle & design lock-in"],
        ["shadcn/ui", "copy-in components (Radix + Tailwind)", "you maintain the code"]
      ),
      P("**Headless libraries** (Radix UI, React Aria, Headless UI) give behavior + accessibility; you bring the styles.")
    ),
  ]);
})();
