// Adapton/adapton-ts 5511e9fcf2c8098f36e7fef0982f4f64f61eacc2, src/index.ts
// Types stripped with Node 24 stripTypeScriptTypes (transform). See adapton-LICENSE.txt.
const id = (x, m)=>[
        x,
        "Now",
        m
    ];
const top = id("Here", 0);
export const call = (scope, name)=>scope ? scope + "(" + name + ")" : name;
export function structuralEqual(a, b) {
    if (Object.is(a, b)) return true;
    if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
    const proto = Object.getPrototypeOf(a);
    if (proto !== Object.getPrototypeOf(b)) return false;
    if (Array.isArray(a)) {
        if (!Array.isArray(b) || a.length !== b.length) return false;
        for(let i = 0; i < Math.min(a.length, 32); i++){
            const present = Object.hasOwn(a, i);
            if (present !== Object.hasOwn(b, i)) return false;
            if (!present) break;
            const x = a[i], y = b[i];
            if (Object.is(x, y)) continue;
            if (!x || !y || typeof x !== "object" || typeof y !== "object") return false;
            break;
        }
    } else if (proto !== Object.prototype && proto !== null) return false;
    const keys = Reflect.ownKeys(a);
    return keys.length === Reflect.ownKeys(b).length && keys.every((k)=>Object.hasOwn(b, k) && structuralEqual(Reflect.get(a, k), Reflect.get(b, k)));
}
export class Engine {
    nodes = new Map();
    incoming = new Map();
    frames = [];
    log = {
        events: [],
        nodes: [],
        edges: []
    };
    counting;
    logging;
    equal;
    show;
    repairStats = [
        0,
        0,
        0,
        0
    ];
    countsV8() {
        return [
            ...this.totals,
            ...this.repairStats
        ];
    }
    resetStats() {
        this.totals.fill(0);
        this.repairStats.fill(0);
    }
    totals = [
        0,
        0,
        0,
        0,
        0,
        0
    ];
    scope = "";
    time = 0;
    serial = 1000;
    constructor(options = {}){
        this.logging = options.history ?? false;
        this.counting = this.logging || (options.counts ?? true);
        this.equal = options.equal ?? structuralEqual;
        this.show = options.show ?? ((x)=>JSON.stringify(x, (_, v)=>typeof v === "bigint" ? String(v) + "n" : v) ?? String(x));
    }
    history() {
        return JSON.parse(JSON.stringify(this.log));
    }
    counts() {
        return [
            ...this.totals
        ];
    }
    within(name, run) {
        const old = this.scope;
        this.scope = call(old, name);
        try {
            return run();
        } finally{
            this.scope = old;
        }
    }
    timed(span, run) {
        const start = this.counts();
        this.event("timeBegin", {
            span
        });
        const result = run();
        this.event("timeEnd", {
            span,
            counts: this.totals.map((x, i)=>x - start[i])
        });
        return result;
    }
    cellAt(name) {
        return {
            kind: "cell",
            name
        };
    }
    cell(name, value) {
        const c = this.cellAt(call(this.scope, name));
        this.put(c, value);
        return c;
    }
    put(c, value) {
        this.allocate(c.name, value);
    }
    poke(c, value) {
        this.allocate(c.name, value, undefined, true);
    }
    peek(c) {
        const n = this.lookup(c.name);
        if (n.body) throw new TypeError("Expected cell " + c.name);
        return n.key;
    }
    get(c) {
        return this.getAt(c, (x)=>x);
    }
    getAt(c, project, label) {
        const t = ++this.time;
        const value = project(this.peek(c));
        if (this.tracking()) {
            const edge = this.link(id(c.name, t), "get", value, project, label);
            this.event("addEdge", {
                edgeId: edge.id
            });
        }
        if (this.counting) this.totals[1]++;
        return value;
    }
    thunk(name, key, body) {
        const x = call(this.scope, name);
        this.allocate(x, key, body);
        return {
            kind: "thunk",
            name: x
        };
    }
    memo(name, key, body) {
        return this.force(this.thunk(name, key, body));
    }
    force(t) {
        const result = this.demand(this.lookup(t.name));
        if (this.counting) this.totals[2]++;
        if (this.logging && !this.frames.length) this.pending = t.name;
        return result;
    }
    lookup(x) {
        const n = this.nodes.get(x);
        if (!n) throw new Error("Unknown graph name " + x);
        return n;
    }
    tracking() {
        return this.logging || this.frames.length > 0;
    }
    event(type, fields) {
        if (this.logging) this.log.events.push({
            metaTime: this.time,
            type,
            ...fields
        });
    }
    logNode(n) {
        if (!this.logging) return;
        const node = n.body ? {
            type: "thunk",
            body: this.show(n.key),
            space: n.scope || "Here",
            trace: n.trace.map((e)=>e.id),
            result: n.result ? [
                n.result.time,
                this.show(n.result.value)
            ] : null
        } : {
            type: "nonThunk",
            value: this.show(n.key)
        };
        this.log.nodes.push({
            metaTime: this.time,
            nodeId: n.id,
            node
        });
    }
    logEdge(e) {
        if (!this.logging) return;
        const action = {
            type: e.kind
        };
        if (e.kind.startsWith("force")) action.thunk = e.target[0];
        if (e.kind !== "forceBegin") action.value = this.show(e.seen);
        if (e.label) action.projection = e.label;
        this.log.edges.push({
            metaTime: this.time,
            edgeId: e.id,
            edge: {
                source: e.source,
                target: e.target,
                action,
                status: e.dirty ? "signaled" : "aligned",
                metaTimes: e.start === e.end ? e.start : [
                    e.start,
                    e.end
                ]
            }
        });
    }
    link(target, kind, seen, project, label) {
        const f = this.frames.at(-1);
        const e = {
            id: ++this.serial,
            source: f?.id ?? top,
            target,
            kind,
            seen,
            project,
            label,
            start: this.time,
            end: this.time,
            dirty: false
        };
        if (this.tracking()) {
            f?.trace.push(e);
            let readers = this.incoming.get(target[0]);
            if (!readers) this.incoming.set(target[0], readers = new Set());
            readers.add(e);
            this.logEdge(e);
        }
        return e;
    }
    unlink(n) {
        for (const e of n.trace){
            this.incoming.get(e.target[0])?.delete(e);
            this.event("removeEdge", {
                edgeId: e.id
            });
        }
        n.trace = [];
    }
    mark(e, dirty) {
        if (this.counting && e.source !== top) {
            const i = dirty ? 0 : 1;
            this.repairStats[i] = this.repairStats[i] + 1;
        }
        e.dirty = dirty;
        this.event(dirty ? "edgeSignaled" : "edgeAligned", {
            edgeId: e.id
        });
        this.logEdge(e);
    }
    holds(e, n) {
        if (e.kind === "put") return this.equal(e.seen, n.key);
        return e.kind === "get" && !n.body && this.equal(e.seen, e.project(n.key));
    }
    signal(n) {
        const work = [];
        let started = false;
        const visit = (name, direct)=>{
            for (const e of this.incoming.get(name) ?? []){
                if (e.kind === "put" && e.source === top) continue;
                if (!started) {
                    this.event("signalingBegin", {
                        nodeId: n.id
                    });
                    started = true;
                }
                if (e.dirty || (direct ? this.holds(e, n) : !e.kind.startsWith("force"))) continue;
                this.mark(e, true);
                if (e.source !== top) work.push(e.source[0]);
            }
        };
        visit(n.id[0], true);
        while(work.length)visit(work.pop(), false);
        if (started) this.event("signalingEnd", {
            nodeId: n.id
        });
    }
    allocate(x, key, body, poke = false) {
        const t = ++this.time;
        const old = this.nodes.get(x);
        if (old && !!old.body !== !!body) throw new TypeError("Conflicting node kinds for " + x);
        const changed = !old || !this.equal(key, old.key);
        const n = changed ? {
            id: id(x, t),
            key,
            scope: this.scope,
            body,
            trace: []
        } : old;
        if (changed) {
            if (old) {
                if (this.frames.includes(old)) throw new Error("Cannot replace active thunk " + x);
                for (const e of this.incoming.get(x) ?? []){
                    if (e.kind === "put" && this.frames.some((f)=>f.id === e.source) && !this.holds(e, n)) throw new Error("Conflicting allocation of " + x);
                }
                if (!this.logging) this.unlink(old);
            }
            this.nodes.set(x, n);
            this.logNode(n);
            this.event(poke ? "pokeNode" : "addNode", {
                nodeId: n.id
            });
        }
        if (!poke) {
            if (this.tracking()) this.event("addEdge", {
                edgeId: this.link(n.id, "put", key).id
            });
            if (this.counting) this.totals[0]++;
        }
        if (changed && old) this.signal(n);
    }
    stale(n) {
        return n.trace.some((e)=>e.dirty);
    }
    repair(n) {
        do {
            for (const e of n.trace){
                if (!e.dirty) continue;
                if (this.counting) this.repairStats[3] = this.repairStats[3] + 1;
                const target = this.lookup(e.target[0]);
                const seen = e.seen;
                const ok = e.kind === "force" ? this.equal(seen, this.demand(target, e)) && !this.stale(target) : this.holds(e, target);
                if (!ok) return false;
                this.mark(e, false);
            }
        }while (this.stale(n))
        return true;
    }
    demand(n, reuse) {
        const body = n.body;
        const nodeId = n.id;
        const x = nodeId[0];
        if (!body) throw new TypeError("Expected thunk " + x);
        const t = ++this.time;
        const cached = n.result;
        const e = reuse ?? this.link(id(x, t), cached ? "force" : "forceBegin", cached?.value);
        const edgeId = e.id;
        if (!cached && !reuse) this.event("addEdge", {
            edgeId
        });
        this.event("forceBegin", cached ? {
            edgeId,
            cacheHit: cached.time
        } : {
            edgeId,
            cacheMiss: true
        });
        if (cached) {
            const stale = this.stale(n);
            if (stale) this.event("repairBegin", {
                nodeId
            });
            if (!stale || this.repair(n)) {
                if (this.counting && stale) this.repairStats[2] = this.repairStats[2] + 1;
                if (stale) this.event("repairEnd", {
                    nodeId,
                    outcome: "aligned"
                });
                this.event("forceEnd", {
                    edgeId
                });
                if (this.counting) this.totals[5]++;
                return cached.value;
            }
            this.unlink(n);
            n.id = id(x, ++this.time);
            n.result = undefined;
            this.logNode(n);
            this.event("addNode", {
                nodeId: n.id
            });
            this.event("repairEnd", {
                nodeId,
                outcome: "reevaluated"
            });
            if (this.counting) this.totals[4]++;
        } else if (this.counting) this.totals[3]++;
        if (this.frames.includes(n)) throw new Error("Cyclic demand for " + x);
        const start = this.time, outer = this.scope;
        this.frames.push(n);
        this.scope = n.scope;
        let value;
        try {
            value = body();
        } catch (error) {
            this.unlink(n);
            throw error;
        } finally{
            this.frames.pop();
            this.scope = outer;
        }
        n.result = {
            time: ++this.time,
            value
        };
        this.logNode(n);
        this.event("forceEnd", {
            edgeId
        });
        e.kind = "force";
        e.seen = value;
        e.start = start;
        e.end = this.time;
        e.dirty = false;
        if (this.stale(n)) this.mark(e, true);
        this.event("updateEdge", {
            edgeId
        });
        this.logEdge(e);
        return value;
    }
    pending;
    baselines = new Map();
    checkpoint(root) {
        if (!this.logging) return;
        if (this.frames.length || this.pending !== root.name) throw new Error("expected last completed outer force");
        this.pending = undefined;
        const prior = this.baselines.get(root.name);
        const sites = new Map();
        const comparisons = [];
        for (const [name, n] of this.nodes){
            const old = prior?.sites.get(name);
            const ready = !n.body || !!n.result;
            const value = n.body ? n.result?.value : n.key;
            sites.set(name, {
                id: n.id,
                ready,
                value
            });
            const relation = !ready ? "unevaluated" : !old ? "new" : !old.ready ? "unknown" : this.equal(old.value, value) ? "same" : "changed";
            comparisons.push({
                before: old?.id ?? null,
                after: n.id,
                kind: n.body ? "result" : "cell",
                relation
            });
        }
        const eventCount = this.log.events.length;
        const cp = {
            eventCount,
            previousEventCount: prior?.end ?? null,
            root: this.lookup(root.name).id,
            comparisons
        };
        this.baselines.set(root.name, {
            end: eventCount,
            sites
        });
        (this.log.checkpoints ??= []).push(cp);
        return JSON.parse(JSON.stringify(cp));
    }
    standingGroup() {
        const live = new Set();
        const engine = this;
        function observe(root) {
            const read = ()=>engine.force(root);
            read();
            live.add(read);
            return {
                release () {
                    live.delete(read);
                },
                value () {
                    if (!live.has(read)) throw new Error("released observer");
                    return read();
                }
            };
        }
        return {
            observe,
            stabilize () {
                for (const read of live)read();
            }
        };
    }
}
