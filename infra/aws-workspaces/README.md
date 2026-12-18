# Apex Cloud — AWS WorkSpaces foundation

This folder prepares the AWS account-side permissions and operator setup. It does **not** deploy resources or create a WorkSpace. Nothing here can incur AWS charges until an AWS administrator deliberately creates resources and starts provisioning.

## Important: choose the low-risk pilot first

AWS currently advertises a WorkSpaces Personal free trial for eligible accounts: up to two Standard AutoStop WorkSpaces with 40 combined usage hours per month for up to three months. New AWS customers may also receive up to $200 in credits. Eligibility, account plan, region, and remaining credits vary. The free trial is limited and is not a permanent free tier. Usage beyond the included allowance is billed at standard rates. Check the live [WorkSpaces pricing page](https://aws.amazon.com/workspaces/desktop-as-a-service/pricing/) before creating anything.

Apex's owner entitlement bypasses Apex account quotas only. It does not bypass AWS charges, free-trial limits, service quotas, or capacity limits.

## 1. Secure the AWS account

1. Use an AWS account controlled by the project owner/business, not a school or shared account.
2. Enable MFA on the root user, add a separate administrator identity, and do not use root access keys.
3. Select a WorkSpaces-supported Region. The project decision record currently evaluates US East (Ohio), `us-east-2`; confirm that the chosen DCV bundle and the two required Availability Zones are available there before proceeding.
4. Open **Billing and Cost Management → Budgets** and create a monthly cost budget with email alerts (for example, alerts at 50%, 80%, and 100% of the limit you choose). A budget is an alert, **not** a hard spending cap; alerts can arrive after usage has occurred.
5. Do not create GPU desktops during the first test. Start with one low-cost Standard AutoStop desktop and verify actual billing before opening a user pilot.

## 2. Create the WorkSpaces directory and network

Use the [WorkSpaces Personal setup guide](https://docs.aws.amazon.com/workspaces/latest/adminguide/create-workspaces-personal.html) and [VPC requirements](https://docs.aws.amazon.com/workspaces/latest/adminguide/amazon-workspaces-vpc.html).

- WorkSpaces Personal needs a directory and two subnets in different Availability Zones.
- Choose a directory type supported by WorkSpaces Personal and the chosen bundle. Do not assume an arbitrary existing directory can be registered.
- For the pilot, use the AWS console's guided WorkSpaces setup and review every resource and price before confirming. The wizard can create network and directory resources on your behalf.
- Record the resulting Directory ID and select a DCV-based Windows bundle that supports Web Access.
- Enable Web Access for the directory and complete the required network and Windows logon policy settings. AWS requires a reboot after enabling Web Access.
- Create a real directory user for the test account and verify that the user can sign in to the AWS WorkSpaces Web Access page before connecting Apex.

AWS recommends DCV Web Access for new setups. PCoIP Web Access is no longer open to new customers. Chromebook and Android tablet browser support is documented for DCV-based WorkSpaces: [Web Access requirements](https://docs.aws.amazon.com/workspaces/latest/userguide/amazon-workspaces-web-access.html) and [administrator setup](https://docs.aws.amazon.com/workspaces/latest/adminguide/web-access.html).

## 3. Create the Apex workload role

The broker and the AWS queue worker call WorkSpaces APIs. Give them a workload role, not long-lived IAM user keys.

1. Choose **one** trust policy template:
   - ECS/Fargate deployment: `ecs-task-trust-policy.template.json`; attach the role as the ECS **task role**, not only the task execution role.
   - EC2-hosted Docker deployment: `ec2-trust-policy.template.json`; attach the role through an EC2 instance profile to the dedicated host.
2. In `iam-policy.template.json`, replace every `REPLACE_WITH_...` token with the real Region, 12-digit AWS account ID, Directory ID, and bundle ID.
3. Create a customer-managed IAM policy from the completed JSON and attach it to the workload role.
4. Keep the role limited to the selected directory and bundle. The policy allows create, describe, start, and stop operations; it intentionally does not grant termination, directory administration, or account administration.
5. Keep the AWS WorkSpaces service-linked/default service role separate from the Apex workload role. The WorkSpaces service itself needs its own service permissions to manage network interfaces.

The policy restricts start/stop to WorkSpaces carrying the `ApexCloudManaged=true` tag. The provider already applies that tag during creation.

## 4. Configure Apex privately

Only after the AWS directory, DCV bundle, Web Access, IAM role, and budget are ready, set these in the private deployment environment (never commit them):

```env
AWS_WORKSPACES_ENABLED=false
AWS_REGION=us-east-2
AWS_WORKSPACES_DIRECTORY_ID=YOUR_DIRECTORY_ID
AWS_WORKSPACES_BUNDLE_ID=YOUR_DCV_BUNDLE_ID
AWS_WORKSPACES_AUTOSTOP_MINUTES=60
AWS_WORKSPACES_WEB_ACCESS_URL=YOUR_ORGANIZATION_DCV_WEB_ACCESS_SIGN_IN_URL
APEX_MACHINE_PROVIDER=aws-workspaces
```

Keep `AWS_WORKSPACES_ENABLED=false` until the first manual desktop test, identity mapping, and cost controls have been verified. The broker and worker both need the workload role through the hosting platform's credential mechanism. Do not paste credentials into ChatGPT, GitHub issues, source files, or browser code.

The deployment overlay is `compose.aws-workspaces.yml`. It assumes the existing Apex database and broker are already deployed. It is not a complete AWS hosting stack for the Apex web app itself.

## 5. Link the test account

AWS WorkSpaces Personal requires a real directory user. The Apex worker intentionally refuses to guess a username or create a directory identity automatically.

After verifying the test user's Apex OIDC `sub` and creating the matching directory user, add the mapping through private database administration:

```sql
INSERT INTO apex_aws_identity_links (oidc_subject, directory_user_name)
VALUES ('EXACT_VERIFIED_OIDC_SUBJECT', 'EXISTING_DIRECTORY_USERNAME');
```

Do not expose this mapping table through a public API. The directory username must be unique.

## 6. First controlled test

1. Confirm the monthly budget alert is active and review the AWS pricing estimate for the selected bundle and Region.
2. Confirm that the directory has Web Access enabled and that the test user can sign in directly to AWS Web Access.
3. Confirm the Apex broker and worker receive the workload role.
4. Set `AWS_WORKSPACES_ENABLED=true` only for the controlled test window.
5. Provision one test desktop, confirm it reaches `AVAILABLE`, open the AWS Web Access page, and verify the owner can sign in.
6. Disconnect and verify the WorkSpace stops after Apex sessions are revoked/expired.
7. Check Cost Explorer and WorkSpaces billing before inviting anyone else. Disable provisioning again if any unexpected resource or charge appears.

## Current boundaries

- This setup does not create AWS resources, select a paid bundle, create directory users, or deploy Apex.
- The current Apex browser path opens AWS's own WorkSpaces Web Access in a new tab. It is not an embedded Apex stream.
- Xbox browser/client support is not established by AWS's published Web Access requirements.
- The free trial is temporary and limited. Do not promise an unlimited free cloud PC plan.
- A cost budget sends alerts; it does not automatically stop all billable services.
