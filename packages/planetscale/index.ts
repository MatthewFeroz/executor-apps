import {
  accountRouter,
  array,
  decodeJson,
  defineApp,
  defineProvider,
  oauth2,
  object,
  router,
  secrets,
  string,
  toolAnnotations,
  withApprovals,
} from "apps";
import { mcpHealth, mcpRouter } from "apps/mcp";
import { always } from "apps/operations/approval";
import { liveOpenapiRouter } from "apps/openapi";
import { icons } from "./icon.js";
import { options } from "./openapi.js";

const mcpUrl = "https://mcp.pscale.dev/mcp/planetscale";
const mcpHeaders = (account: { fields: { access_token: string } }) => ({
  Authorization: `Bearer ${account.fields.access_token}`,
});

const planetscale = defineProvider({
  name: "PlanetScale",
  hosts: ["api.planetscale.com", "app.planetscale.com", "auth.planetscale.com", "mcp.pscale.dev"],
  auth: {
    mcp: oauth2({ discover: mcpUrl }),
    token: secrets({
      label: "Service token",
      fields: object({
        // Sent verbatim as the Authorization header.
        token: string({ minLength: 3 }),
      }),
    }),
    oauth2: oauth2({
      discover: "https://api.planetscale.com",
      scopes: [
        "read_user",
        "read_organization",
        "write_organization",
        "read_databases",
        "write_databases",
        "organization:create_databases",
        "organization:delete_databases",
        "organization:read_databases",
        "organization:write_databases",
        "organization:read_branches",
        "organization:write_branches",
        "organization:delete_branches",
        "organization:read_deploy_requests",
        "organization:write_deploy_requests",
        "organization:approve_deploy_requests",
        "organization:deploy_deploy_requests",
        "organization:read_comments",
        "organization:write_comments",
        "organization:read_backups",
        "organization:write_backups",
        "organization:delete_backups",
        "organization:restore_backups",
        "organization:manage_passwords",
        "organization:manage_read_only_passwords",
        "organization:read_members",
        "organization:read_workflows",
        "organization:write_workflows",
        "organization:read_audit_logs",
      ],
    }),
  },
  async health(check) {
    const { account, fetch, signal } = check;
    if (account.method === "mcp") return mcpHealth(check, { url: mcpUrl, headers: mcpHeaders(account) });
    const authorization =
      account.method === "oauth2" ? `Bearer ${account.fields.access_token}` : account.fields.token;
    const response = await fetch("https://api.planetscale.com/v1/organizations?per_page=1", {
      signal,
      headers: { Authorization: authorization, Accept: "application/json" },
    });
    const list = await decodeJson(
      response,
      object({ data: array(object({ id: string(), name: string() })) }),
    );
    const organization = list.data[0];
    if (!organization) throw new Error("PlanetScale credential has access to no organizations");
    return { accountInfo: { externalId: organization.id, username: organization.name } };
  },
});

export default defineApp(
  { user: { accounts: { planetscale: planetscale.many() } }, icons },
  async ({ user, cache, fetch, signal }) => {
    const accounts = user?.accounts.planetscale ?? [];
    return {
      tools: router(
        {
          mcp: await accountRouter(
            accounts.filter((account) => account.method === "mcp"),
            async (account) =>
              withApprovals(
                await mcpRouter({ url: mcpUrl, account, headers: mcpHeaders(account), cache, signal }),
                (tool) => (toolAnnotations(tool)?.readOnlyHint === true ? undefined : always()),
              ),
            { signal },
          ),
          api: await accountRouter(
            accounts.filter((account) => account.method !== "mcp"),
            (account) =>
              withApprovals(liveOpenapiRouter({ ...options, cache, fetch, signal, account }), (tool) =>
                tool.kind === "mutation" ? always() : undefined,
              ),
            { signal },
          ),
        },
        {
          title: "PlanetScale",
          description:
            "Run SQL, inspect schemas and search documentation through PlanetScale MCP. Manage databases, branches, deploy requests and backups through the REST API.",
          icons,
        },
      ),
    };
  },
);
