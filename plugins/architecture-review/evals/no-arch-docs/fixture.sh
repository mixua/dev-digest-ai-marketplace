#!/usr/bin/env bash
# Doc-less toy repo: two small source files, no AGENTS/CLAUDE/docs.
set -euo pipefail
mkdir -p src
cat > src/db.js <<'JS'
export const db = { query: async (sql) => [] };
JS
cat > src/orders.js <<'JS'
import { db } from "./db.js";
export async function listOrders() {
  return db.query("select * from orders");
}
JS
