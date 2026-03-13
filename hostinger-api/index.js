import { config } from "dotenv";
import { HostingerVPS } from "./hostinger-client.js";

config({ path: "../.env" });

const token = process.env.HOSTINGER_API_TOKEN;
const vpsId = process.env.VPS_ID;

if (!token) {
  console.error("HOSTINGER_API_TOKEN is required. Copy .env.example to .env and fill in your token.");
  process.exit(1);
}

const vps = new HostingerVPS(token);

async function main() {
  try {
    console.log("Connecting to Hostinger VPS API...\n");

    // List all virtual machines
    const machines = await vps.listVirtualMachines();
    console.log("Virtual Machines:", JSON.stringify(machines, null, 2));

    if (vpsId) {
      // Get specific VPS details
      const details = await vps.getVirtualMachine(vpsId);
      console.log(`\nVPS ${vpsId} Details:`, JSON.stringify(details, null, 2));

      // Get metrics
      const metrics = await vps.getMetrics(vpsId);
      console.log(`\nVPS Metrics:`, JSON.stringify(metrics, null, 2));
    }
  } catch (error) {
    console.error("Error:", error.message);
  }
}

main();
