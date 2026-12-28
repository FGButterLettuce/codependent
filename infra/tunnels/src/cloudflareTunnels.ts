export interface ProvisionedTunnel {
  readonly tunnelId: string;
  readonly dnsRecordId: string;
  readonly connectorToken: string;
}

export interface Tunnels {
  readonly create: (input: {
    readonly name: string;
    readonly hostname: string;
    readonly originPort: number;
  }) => Promise<ProvisionedTunnel>;
  readonly route: (input: {
    readonly tunnelId: string;
    readonly hostname: string;
    readonly originPort: number;
  }) => Promise<void>;
  readonly remove: (input: {
    readonly tunnelId: string | null;
    readonly dnsRecordId: string | null;
  }) => Promise<void>;
}

export class CloudflareError extends Error {
  readonly status: number;
  constructor(action: string, status: number) {
    super(`Cloudflare could not ${action} (${status}).`);
    this.status = status;
  }
}

export function cloudflareTunnels(config: {
  readonly accountId: string;
  readonly zoneId: string;
  readonly apiToken: string;
  readonly fetch?: typeof fetch;
}): Tunnels {
  const send = config.fetch ?? fetch.bind(globalThis);
  const call = async <Result>(
    action: string,
    method: "POST" | "PUT" | "DELETE",
    path: string,
    body?: unknown,
  ): Promise<Result> => {
    const response = await send(`https://api.cloudflare.com/client/v4${path}`, {
      method,
      headers: {
        authorization: `Bearer ${config.apiToken}`,
        "content-type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new CloudflareError(action, response.status);
    const { result } = (await response.json()) as { readonly result: Result };
    return result;
  };
  const tunnelsPath = `/accounts/${config.accountId}/cfd_tunnel`;
  const dnsPath = `/zones/${config.zoneId}/dns_records`;

  const gone = async (deletion: Promise<unknown>) => {
    try {
      await deletion;
    } catch (cause) {
      if (!(cause instanceof CloudflareError && cause.status === 404)) throw cause;
    }
  };
  const route: Tunnels["route"] = ({ tunnelId, hostname, originPort }) =>
    call("route the tunnel", "PUT", `${tunnelsPath}/${tunnelId}/configurations`, {
      config: {
        ingress: [
          // The server's own loopback only: a tunnel can never reach another device on the network.
          { hostname, service: `http://127.0.0.1:${originPort}` },
          { service: "http_status:404" },
        ],
      },
    });
  const remove: Tunnels["remove"] = async ({ tunnelId, dnsRecordId }) => {
    // DNS first, so no name is left pointing at a tunnel that is gone.
    if (dnsRecordId !== null) {
      await gone(call("remove the address", "DELETE", `${dnsPath}/${dnsRecordId}`));
    }
    if (tunnelId !== null) {
      await gone(call("remove the tunnel", "DELETE", `${tunnelsPath}/${tunnelId}?cascade=true`));
    }
  };

  return {
    route,
    remove,
    create: async ({ name, hostname, originPort }) => {
      const tunnel = await call<{ readonly id: string; readonly token: string }>(
        "create the tunnel",
        "POST",
        tunnelsPath,
        { name, config_src: "cloudflare" },
      );
      try {
        await route({ tunnelId: tunnel.id, hostname, originPort });
        const record = await call<{ readonly id: string }>("create the address", "POST", dnsPath, {
          type: "CNAME",
          name: hostname,
          content: `${tunnel.id}.cfargotunnel.com`,
          proxied: true,
        });
        return { tunnelId: tunnel.id, dnsRecordId: record.id, connectorToken: tunnel.token };
      } catch (cause) {
        await remove({ tunnelId: tunnel.id, dnsRecordId: null }).catch(() => undefined);
        throw cause;
      }
    },
  };
}
