// Tiny stand-ins for the Supabase client and the Anthropic client, so the importer
// logic can be tested without a network, keys, or a database.

/** Mimics just enough of supabase-js: from().select/insert/update/upsert + filters, and rpc(). */
export function fakeDb({ postings = [], rpc = {}, failOn = null } = {}) {
  const calls = [];
  const table = [...postings];

  function builder(name) {
    const call = { table: name, op: "select", filters: [], values: null, rows: null, options: null };
    const run = () => {
      calls.push(call);
      if (failOn === call.op) return { data: null, error: { message: `forced ${call.op} failure` } };
      if (call.op === "insert") return { data: null, error: null };
      if (call.op === "update") return { data: null, error: null };
      if (call.op === "upsert") {
        const taken = new Set(table.map((r) => `${r.source}|${r.external_id}`));
        const inserted = call.rows.filter((r) => !taken.has(`${r.source}|${r.external_id}`));
        inserted.forEach((r, i) => table.push({ id: `new-${table.length + i}`, ...r }));
        return { data: inserted.map((_, i) => ({ id: `new-${i}` })), error: null };
      }
      let data = table;
      for (const [kind, column, value] of call.filters) {
        data = data.filter((row) => (kind === "eq" ? row[column] === value : value.includes(row[column])));
      }
      return { data, error: null };
    };
    const api = {
      select: () => api,
      eq: (column, value) => (call.filters.push(["eq", column, value]), api),
      in: (column, value) => (call.filters.push(["in", column, value]), api),
      insert: (rows) => ((call.op = "insert"), (call.rows = Array.isArray(rows) ? rows : [rows]), api),
      update: (values) => ((call.op = "update"), (call.values = values), api),
      upsert: (rows, options) => ((call.op = "upsert"), (call.rows = rows), (call.options = options), api),
      then: (resolve, reject) => Promise.resolve(run()).then(resolve, reject),
    };
    return api;
  }

  return {
    calls,
    from: (name) => builder(name),
    rpc: async (name) => {
      calls.push({ op: "rpc", name });
      return rpc[name] ?? { data: [], error: null };
    },
  };
}

/** A fake Anthropic client that returns queued responses and records every request. */
export function fakeAnthropic({ create = [], parse = [] } = {}) {
  const requests = { create: [], parse: [] };
  return {
    requests,
    messages: {
      create: async (params) => {
        requests.create.push(structuredClone(params));
        const next = create.shift();
        if (!next) throw new Error("fake client: no more create() responses queued");
        if (next instanceof Error) throw next;
        return next;
      },
      parse: async (params) => {
        requests.parse.push(JSON.parse(JSON.stringify(params))); // drops the schema's parse function
        const next = parse.shift();
        if (!next) throw new Error("fake client: no more parse() responses queued");
        if (next instanceof Error) throw next;
        return next;
      },
    },
  };
}

export const textBlock = (text) => ({ type: "text", text });
export const searchBlocks = [
  { type: "server_tool_use", id: "srvtoolu_1", name: "web_search", input: { query: "teen jobs" } },
  { type: "web_search_tool_result", tool_use_id: "srvtoolu_1", content: [] },
];
