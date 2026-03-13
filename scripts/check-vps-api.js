#!/usr/bin/env node
// check-vps-api.js — Verifies Hostinger API connectivity and VPS status
// Usage: HOSTINGER_API_TOKEN=<token> node check-vps-api.js [vps-id]

const TOKEN = process.env.HOSTINGER_API_TOKEN;
const VPS_ID = process.argv[2] || process.env.VPS_ID;
const BASE = "https://developers.hostinger.com";

if (!TOKEN) {
  console.error("Set HOSTINGER_API_TOKEN environment variable");
  process.exit(1);
}

async function api(method, path) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${await res.text()}`);
  if (res.status === 204) return null;
  return res.json();
}

async function main() {
  console.log("Checking Hostinger API connectivity...\n");

  // List VMs
  const vms = await api("GET", "/api/vps/v1/virtual-machines");
  console.log(`Found ${Array.isArray(vms) ? vms.length : "?"} virtual machine(s):`);

  if (Array.isArray(vms)) {
    for (const vm of vms) {
      console.log(`  - ID: ${vm.id} | Hostname: ${vm.hostname || "N/A"} | State: ${vm.state || "N/A"} | IP: ${vm.ip || "N/A"}`);
    }
  }

  if (!VPS_ID) {
    console.log("\nPass a VPS ID as argument or set VPS_ID env var for detailed info.");
    return;
  }

  console.log(`\n--- VPS ${VPS_ID} Details ---`);
  const vm = await api("GET", `/api/vps/v1/virtual-machines/${VPS_ID}`);
  console.log(JSON.stringify(vm, null, 2));

  console.log(`\n--- Metrics ---`);
  const metrics = await api("GET", `/api/vps/v1/virtual-machines/${VPS_ID}/metrics`);
  console.log(JSON.stringify(metrics, null, 2));

  console.log(`\n--- Snapshot ---`);
  try {
    const snap = await api("GET", `/api/vps/v1/virtual-machines/${VPS_ID}/snapshot`);
    console.log(JSON.stringify(snap, null, 2));
  } catch {
    console.log("No snapshot found.");
  }

  console.log(`\n--- Public Keys ---`);
  const keys = await api("GET", `/api/vps/v1/virtual-machines/${VPS_ID}/public-keys`);
  console.log(JSON.stringify(keys, null, 2));
}

main().catch((e) => {
  console.error("Error:", e.message);
  process.exit(1);
});
