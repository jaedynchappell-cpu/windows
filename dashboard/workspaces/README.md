# AWS WorkSpaces provider adapter

This is the first server-side AWS WorkSpaces Personal adapter for Apex Cloud. It is a provider module, not a deployed cloud service.

## Safety defaults

- Provisioning is **disabled** unless `AWS_WORKSPACES_ENABLED=true` is set by an operator.
- The module accepts a trusted, pre-existing directory username. It deliberately does not turn an OIDC subject or user-supplied name into an AWS directory identity.
- AWS credentials are obtained by the AWS SDK default credential provider chain. In production, use an IAM role attached to the broker/worker workload. Do not put access keys in browser code, source control, or chat.
- New desktops use `AUTO_STOP` with a configurable idle timeout (60–360 minutes).
- The adapter does not create or register an AWS Directory Service directory, synchronize identities, configure a VPC, open network access, or launch a browser stream.
- No AWS resources are created by tests or by installing this code.

## Required operator configuration

```env
AWS_WORKSPACES_ENABLED=false
AWS_REGION=us-east-1
AWS_WORKSPACES_DIRECTORY_ID=d-xxxxxxxxxx
AWS_WORKSPACES_BUNDLE_ID=wsb-xxxxxxxxx
AWS_WORKSPACES_AUTOSTOP_MINUTES=60
```

Keep provisioning disabled until all of these prerequisites are completed and reviewed:

1. An AWS account and approved budget/alerts exist.
2. A supported WorkSpaces Personal directory is created, registered, healthy, and reachable from the WorkSpaces service.
3. Every Apex account that may receive a desktop has a separately verified and operator-approved directory identity link. Directory users must exist before `CreateWorkspaces`.
4. A bundle is selected after checking CPU/RAM/GPU capability, region availability, Windows edition, licensing, and current hourly/monthly pricing.
5. The workload has a narrowly scoped IAM role for the required WorkSpaces API actions and approved directory/bundle. Do not use administrator credentials.
6. The user-facing stream/authentication flow is integrated and tested. WorkSpaces browser access is not Guacamole RDP; the existing KVM/Guacamole stream path does not automatically work with this provider.

## API

`createWorkSpacesProvider({ client, env })` returns:

- `createForLinkedIdentity({ oidcSubject, directoryUserName, requestId })`
- `describe(workspaceId)`
- `start(workspaceId)`
- `stop(workspaceId)`
- `terminate(workspaceId)`

The directory username must come from a trusted identity-link record, never from the request body. Store the resulting WorkSpace ID against the same verified OIDC subject in the broker database before exposing it to the account.

## Tests

From `dashboard/broker`:

```sh
npm install
npm run check
```

The tests use a fake AWS client. They do not contact AWS or incur charges.

## Not yet implemented

- AWS Directory Service lifecycle and identity-link administration.
- Persistent WorkSpaces provider records and queue/worker integration with the broker.
- Account ownership/plan checks around provider operations.
- Browser launch/stream integration and session revocation for WorkSpaces.
- Infrastructure deployment, IAM role creation, budget alarms, and production verification.

Until these are completed, the existing KVM/Guacamole path remains separate and Apex Cloud must not display an AWS desktop as ready.
