# PlanetScale

Run SQL, inspect branch schemas, search documentation and investigate query performance through PlanetScale’s [hosted MCP server](https://mcp.pscale.dev/mcp/planetscale). Manage organizations, databases, branches, deploy requests, backups, passwords and workflows through the [REST API](https://planetscale.com/docs/openapi.yaml).

## Connect an account

- **Sign in with PlanetScale (mcp.pscale.dev)** opens PlanetScale’s consent screen. Executor registers the client automatically. Choose the organizations and permissions you want to grant.
- **Service token** enables REST tools. Create a token under Organization settings → Service tokens, grant the necessary permissions and enter `SERVICE_TOKEN_ID:SERVICE_TOKEN` as one value.
- **Sign in with PlanetScale (api.planetscale.com)** enables REST tools. If prompted for a client, create an OAuth application under Organization settings → OAuth applications and register the redirect URI Executor displays. The requested scopes cover databases, branches, deploy requests, backups and workflows. They exclude deleting the organization, SSO, invoices and payment methods.

Connect both an MCP account and an API account to use both tool groups.

If you update an existing installation, reconnect your account if prompted. REST tools now appear under `api`. For example, change `tools.planetscale.regions.listPublicRegions` to `tools.planetscale.api.regions.listPublicRegions` in saved calls.

## Permissions and limits

Executor asks for approval before every REST mutation. MCP tools require approval unless the server explicitly marks them read-only. PlanetScale controls query access. Insights Agent runs are billable and can open pull requests.

The MCP health check lists tools. The API health check lists organizations and requires access to at least one. The REST integration skips OAuth application and service token management operations that require the separate `service_token` security scheme.
