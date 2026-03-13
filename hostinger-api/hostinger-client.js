const BASE_URL = "https://developers.hostinger.com";

export class HostingerVPS {
  #token;

  constructor(token) {
    if (!token) throw new Error("API token is required");
    this.#token = token;
  }

  async #request(method, path, body = null) {
    const url = `${BASE_URL}${path}`;
    const options = {
      method,
      headers: {
        Authorization: `Bearer ${this.#token}`,
        "Content-Type": "application/json",
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Hostinger API error ${response.status}: ${text}`);
    }

    if (response.status === 204) return null;
    return response.json();
  }

  // ── Virtual Machines ──────────────────────────────────────────────

  async listVirtualMachines() {
    return this.#request("GET", "/api/vps/v1/virtual-machines");
  }

  async getVirtualMachine(vmId) {
    return this.#request("GET", `/api/vps/v1/virtual-machines/${vmId}`);
  }

  async startVirtualMachine(vmId) {
    return this.#request("POST", `/api/vps/v1/virtual-machines/${vmId}/start`);
  }

  async stopVirtualMachine(vmId) {
    return this.#request("POST", `/api/vps/v1/virtual-machines/${vmId}/stop`);
  }

  async restartVirtualMachine(vmId) {
    return this.#request("POST", `/api/vps/v1/virtual-machines/${vmId}/restart`);
  }

  async setRootPassword(vmId, password) {
    return this.#request("PUT", `/api/vps/v1/virtual-machines/${vmId}/root-password`, { password });
  }

  async recreateVirtualMachine(vmId, payload) {
    return this.#request("POST", `/api/vps/v1/virtual-machines/${vmId}/recreate`, payload);
  }

  // ── Metrics ───────────────────────────────────────────────────────

  async getMetrics(vmId) {
    return this.#request("GET", `/api/vps/v1/virtual-machines/${vmId}/metrics`);
  }

  // ── SSH / Public Keys ─────────────────────────────────────────────

  async getPublicKeys(vmId) {
    return this.#request("GET", `/api/vps/v1/virtual-machines/${vmId}/public-keys`);
  }

  async attachPublicKey(vmId, publicKeyId) {
    return this.#request("POST", `/api/vps/v1/virtual-machines/${vmId}/public-keys`, {
      public_key_id: publicKeyId,
    });
  }

  // ── Snapshots ─────────────────────────────────────────────────────

  async createSnapshot(vmId) {
    return this.#request("POST", `/api/vps/v1/virtual-machines/${vmId}/snapshot`);
  }

  async getSnapshot(vmId) {
    return this.#request("GET", `/api/vps/v1/virtual-machines/${vmId}/snapshot`);
  }

  async deleteSnapshot(vmId) {
    return this.#request("DELETE", `/api/vps/v1/virtual-machines/${vmId}/snapshot`);
  }

  async restoreSnapshot(vmId) {
    return this.#request("POST", `/api/vps/v1/virtual-machines/${vmId}/snapshot/restore`);
  }

  // ── Firewall ──────────────────────────────────────────────────────

  async activateFirewall(vmId, firewallId) {
    return this.#request("POST", `/api/vps/v1/virtual-machines/${vmId}/firewall`, {
      firewall_id: firewallId,
    });
  }

  async deactivateFirewall(vmId) {
    return this.#request("DELETE", `/api/vps/v1/virtual-machines/${vmId}/firewall`);
  }

  // ── Recovery Mode ─────────────────────────────────────────────────

  async exitRecoveryMode(vmId) {
    return this.#request("DELETE", `/api/vps/v1/virtual-machines/${vmId}/recovery`);
  }

  // ── Monarx (Malware Scanner) ──────────────────────────────────────

  async getMonarxStatus(vmId) {
    return this.#request("GET", `/api/vps/v1/virtual-machines/${vmId}/monarx`);
  }
}
