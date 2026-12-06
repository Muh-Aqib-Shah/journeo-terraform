# Journeo on AWS: a trip planner that scales itself

Journeo is a full-stack trip planner (Next.js 14 + MySQL) that we built and deployed on AWS as a horizontally scaling, private-by-default system. All the infrastructure is defined in Terraform. CloudFront serves the site over HTTPS and passes requests through a VPC origin to an internal load balancer. Behind it, an Auto Scaling group of two to four servers runs the app in Docker. CloudWatch alarms add a server when CPU is high and remove one when it falls.

**Live site:** https://d1qxoax1plg4vo.cloudfront.net (online only while the AWS stack is running)

**Authors:** Aqib Shah (29008) and Sohaib Sohail (28994)
**Course:** Parallel and Scalable Architecture

| 51,927 logins | 2 → 4 → 2 servers | 53 → 107 logins/s | 1.6 s → 0.7 s |
|:---:|:---:|:---:|:---:|
| in a 12-minute, 100-user load test, **0 errors** | added and removed automatically by CloudWatch alarms | throughput as the group grew, about 27 per server | median login time on two servers vs four |

<p align="center">
  <img src="docs/home.png" width="49%" alt="Journeo home page">
  <img src="docs/explore.png" width="49%" alt="Journeo explore page with public trips">
</p>

---

## Architecture

![AWS architecture](docs/architecture.png)

**How a request travels**

1. The browser connects to **CloudFront** over HTTPS. CloudFront's default `*.cloudfront.net` certificate covers it, which the app's `secure` login cookies need. Hashed build files under `/_next/static/*` are cached at the edge. Pages and API calls are never cached.
2. CloudFront enters the VPC through a **VPC origin** and reaches an **internal Application Load Balancer**. The load balancer sits in private subnets with no internet route and has no public address.
3. The ALB forwards to a healthy **EC2** server on port 3000. Health is checked on `/api/health` every 15 s.
4. Each server runs the same **Docker image from ECR**, pinned by its `sha256` digest. It reads its database login and JWT secrets from **Secrets Manager** at boot.
5. Only the app servers can reach **RDS MySQL**, which sits in its own private subnets. The connection uses TLS on port 3306.
6. **CloudWatch** watches the group's average CPU every minute. Its alarms tell the **Auto Scaling group** to add or remove a server.

### AWS services

| Service | What it does here | Terraform |
|---|---|---|
| **VPC** | `10.0.0.0/16` across two availability zones. Separate subnets for the load balancer, web servers and database | [`network.tf`](terraform/network.tf) |
| **CloudFront** | Public HTTPS entry point, HTTP/2 and 3, static-asset cache, VPC origin to the private ALB | [`cloudfront.tf`](terraform/cloudfront.tf) |
| **Elastic Load Balancing** | Internal ALB. Spreads requests over healthy targets; 60 s idle timeout (the app keeps connections open for 65 s) | [`load-balancer.tf`](terraform/load-balancer.tf) |
| **EC2 Auto Scaling** | 2–4 `t3.micro` servers (Amazon Linux 2023) from a launch template. Rolling instance refresh keeps at least 50% of servers healthy | [`autoscaling.tf`](terraform/autoscaling.tf) |
| **CloudWatch** | One-minute CPU metrics, the two scaling alarms, and the `journeo-live-scaling` dashboard | [`autoscaling.tf`](terraform/autoscaling.tf), [`monitoring.tf`](terraform/monitoring.tf) |
| **RDS for MySQL** | MySQL 8.4 on `db.t4g.micro`, encrypted gp3 storage, private, admin password managed by RDS | [`database.tf`](terraform/database.tf) |
| **ECR** | Private image registry; servers pull the image by digest | looked up in [`runtime.tf`](terraform/runtime.tf) |
| **Secrets Manager** | `journeo/runtime` holds the app's database login and JWT signing secrets | looked up in [`runtime.tf`](terraform/runtime.tf) |
| **IAM** | Server role that can pull one repository, read one secret and use Session Manager | [`runtime.tf`](terraform/runtime.tf) |
| **Systems Manager** | Session Manager shells and port-forwarding tunnels; no SSH keys or open ports | [`runtime.tf`](terraform/runtime.tf) |

Terraform manages 41 resources and 8 look-ups. The ECR repository and the runtime secret are created once, outside the stack, so they survive teardown and can be reused.

---

## How auto scaling works

| Rule | Setting |
|---|---|
| Add a server | Group average CPU **≥ 70%** for **two consecutive 2-minute periods** → +1 |
| Remove a server | Group average CPU **≤ 50%** for two consecutive 2-minute periods → −1 |
| Limits | Minimum **2**, maximum **4**, spread across two availability zones |
| Signal | EC2 detailed monitoring (1-minute data points); policy cooldown 60 s |
| New servers | Unlimited CPU credits so they are not throttled; a 900 s health-check grace period while they boot |

These choices are deliberate:

- **The app is stateless.** Sessions live in signed JWT cookies and data lives in MySQL, so any server can answer any request. This is what makes horizontal scaling possible.
- **Logins are the load.** Every sign-in checks a bcrypt password hash, which is CPU work by design. Native `bcrypt` hashes on a thread pool, so one server can use both of its vCPUs.
- **The 20-point gap stops flapping.** Four servers at 50% carry two servers' worth of work. Remove one and the other three run at about 67%, still under the 70% line, so the group settles. A scale-in line of 65% would make it oscillate.
- **Two periods, not one.** A short spike does not add a server; sustained load does.

The CloudWatch dashboard **`journeo-live-scaling`** puts the whole loop on one screen:

- CPU against both thresholds;
- servers wanted vs running vs healthy;
- requests per minute and response time (p50 and p95);
- per-server CPU, 5xx errors, the database and CloudFront.

---

## Load test results

We sent 100 simulated users to the public URL for 12 minutes. Each user logs in, waits 250 ms, and logs in again.

![The scaling cycle, minute by minute](docs/scaling-cycle.png)

| Minute | Event |
|---:|---|
| 0–1 | Ramp up to 100 users |
| 1.8 | Group CPU at 97% |
| 4.8 | Scale-out alarm fires; a third server is requested |
| 6.75 | Third server passes its health checks and takes traffic |
| 6.9 | CPU still above 70%; a fourth server is requested |
| 8.75 | Fourth server takes traffic; the group is at its maximum |
| 12.0 | Load stops |
| 16.3 | Scale-in alarm; one server removed |
| 18.4 | Another removed; back to the minimum of two |

![Capacity grows linearly with servers](docs/capacity.png)

- **Throughput grew linearly** with servers: 53, 80, then 107 logins per second. The web tier is stateless and the database was not the bottleneck.
- **There were zero errors:** no 502 or 504 responses in 51,927 logins.
- **The group did not flap.** It scaled in only after the load ended, one server at a time, and stopped at its minimum.

The raw logs are in [`journeo/scripts/results/`](journeo/scripts/results) (client side: logins/s and latency) and [`terraform/results/`](terraform/results) (server side: CPU, server counts and alarm states).

---

## Security

The security groups form a chain. Each tier accepts traffic only from the tier in front of it:

```text
CloudFront VPC origin ──:80──▶ ALB ──:3000──▶ App servers ──:3306──▶ RDS
```

- **Private by default.** The load balancer and the database have no public address. The app servers' security group accepts nothing from the internet. They use outbound HTTPS only, to pull the image, read the secret and call the travel APIs.
- **No NAT gateway.** Servers use public IPs for outbound traffic only. A NAT gateway would cost about as much as the rest of the stack combined.
- **Least privilege.** The server role can read one secret, pull from one repository and use Session Manager, and nothing else.
- **Secrets stay out of code.** Database and JWT secrets come from Secrets Manager at boot. RDS manages its own admin password.
- **Servers are hardened.**
  - IMDSv2 is required.
  - Access is through Session Manager only; there are no SSH keys and no inbound ports.
  - The container runs as a non-root user.
- **Deploys are immutable.** Servers run an image pinned by digest and are replaced, never patched. A new build shows up as a visible change in `terraform plan`.

---

## The application

| | |
|---|---|
| **Accounts** | Register and sign in with bcrypt-hashed passwords; JWT access and refresh tokens in HTTP-only cookies |
| **Plan a trip** | A two-step form: search for a destination (Open-Meteo geocoding), then build a day-by-day itinerary with activity search (Wikipedia) on a Leaflet / OpenStreetMap map |
| **Explore** | Browse other travellers' public trips; like them, comment on them, and get suggestions for similar trips |
| **My trips** | Your public and private trips, with delete |
| **Polish** | Light and dark themes, skeleton loading states, route progress bar, responsive layout |

**Stack**

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS and Radix UI.
- **Backend:** Next.js route handlers (18 API routes), `mysql2`, `bcrypt`, `jose` and `zod`.
- **Database:** MySQL 8.4 with 6 tables and 1 view. Much of the logic lives in the database itself:
  - 2 triggers compute a trip's length and reject overlapping trips;
  - 5 stored procedures handle creating a trip, likes, comments, itineraries and suggestions;
  - 3 functions return likes, days and budgets.

  `create_trip_with_data` writes a trip, its days and its activities in one transaction.
- **Container:** a multi-stage `node:22-bookworm-slim` build of the Next.js standalone output. The build fails if the native bcrypt binary cannot load.

---

## Repository layout

```text
.
├── journeo/                  Next.js app
│   ├── src/app/              pages and API routes (app router)
│   ├── src/components/       UI components
│   ├── database/             01-tables.sql, 02-routines.sql (schema, triggers, procedures)
│   ├── scripts/
│   │   ├── scaling-demo.mjs  load generator: N users logging in for M minutes
│   │   ├── smoke-local.mjs   end-to-end check: register, log in, create and read a trip
│   │   ├── seed-demo.mjs     fills the site with demo travellers, trips, likes and comments
│   │   └── test-local.ps1    throwaway local MySQL + app + smoke test
│   └── Dockerfile
├── terraform/                all AWS infrastructure
│   ├── network.tf            VPC, subnets, routing
│   ├── cloudfront.tf         distribution and VPC origin
│   ├── load-balancer.tf      internal ALB, target group, security groups
│   ├── autoscaling.tf        launch template, Auto Scaling group, CPU alarms
│   ├── database.tf           RDS MySQL
│   ├── runtime.tf            IAM, secret and image look-ups, outputs
│   ├── monitoring.tf         CloudWatch dashboard
│   ├── bootstrap.sh.tftpl    server boot script (Docker, ECR pull, secrets, run)
│   ├── push-image.ps1        push the image to ECR and set the digest for Terraform
│   ├── setup_runtime.py      create the runtime secret / load the schema into RDS
│   ├── watch-scaling.ps1     log CPU, servers and alarms during a load test
│   └── README.md             step-by-step runbook
└── docs/                     figures and screenshots used in this README
```

---

## Deploy it yourself

**You need:**

- an AWS account and the AWS CLI;
- Terraform 1.5 or later;
- Docker with a Linux engine;
- Python 3 with `boto3`;
- a MySQL 8 client;
- the Session Manager plugin;
- Node.js 20 or later.

The commands are PowerShell and use Sydney (`ap-southeast-2`). [`terraform/README.md`](terraform/README.md) has the full runbook.

**1. Create the image registry and runtime secret (once).**

```powershell
cd terraform
$env:AWS_DEFAULT_REGION = 'ap-southeast-2'
terraform init
aws ecr create-repository --repository-name journeo
python setup_runtime.py prepare
```

**2. Build and push the image.** The push script sets `TF_VAR_image_digest` for Terraform.

```powershell
docker build --platform linux/amd64 -t journeo:demo ../journeo
. .\push-image.ps1
```

**3. Create the stack.**

```powershell
$env:TF_VAR_minimum_servers = '2'
terraform plan -out deploy.tfplan
terraform apply deploy.tfplan
terraform output -raw public_url
```

**4. Load the schema into RDS (once).** This goes through a Session Manager tunnel. Keep the tunnel open, and in a second window run `python setup_runtime.py initialize`.

```powershell
$group = terraform output -raw autoscaling_group
$instance = aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names $group --query 'AutoScalingGroups[0].Instances[0].InstanceId' --output text
$db = terraform output -raw database_host
aws ssm start-session --target $instance --document-name AWS-StartPortForwardingSessionToRemoteHost --parameters "host=$db,portNumber=3306,localPortNumber=13306"
```

**5. Check it and fill it with demo data.**

```powershell
cd ../journeo
$url = terraform '-chdir=..\terraform' output -raw public_url
node scripts/smoke-local.mjs --url $url
node scripts/seed-demo.mjs --url $url
```

**6. Run the scaling demo.** Open the `journeo-live-scaling` dashboard in CloudWatch and set auto-refresh to 10 s.

```powershell
# window 1, in terraform/
.\watch-scaling.ps1
# window 2, in journeo/
node scripts/scaling-demo.mjs 100 12 --url (terraform '-chdir=..\terraform' output -raw public_url)
```

**7. Tear down.** Run this with the same `TF_VAR_image_digest` set. It deletes the database without a final snapshot. Remove the ECR repository and the `journeo/runtime` secret separately when you no longer need them.

```powershell
terraform plan -destroy
terraform destroy
```

---

## Run the app locally

[`journeo/scripts/test-local.ps1`](journeo/scripts/test-local.ps1) runs an end-to-end check in one step:

- starts a throwaway MySQL server (it needs `mysqld` on your PATH);
- loads the schema;
- runs the app;
- registers a user, logs in, and creates and reads back a trip;
- cleans everything up.

To develop against your own MySQL instead, set the variables below and run `yarn dev`:

| Variable | Purpose |
|---|---|
| `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_NAME` | Database location |
| `MYSQL_USER`, `MYSQL_PASS` | Database login (needs `SELECT, INSERT, UPDATE, DELETE, EXECUTE`) |
| `MYSQL_TLS` | Set to `rds` to require TLS with the RDS certificate bundle |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` | JWT signing secrets |

```powershell
cd journeo
yarn install
yarn dev
```

---

## Problems we solved on AWS

| Problem | Cause | Fix |
|---|---|---|
| First `terraform apply` stopped at the Auto Scaling group | AWS could not assume the Auto Scaling service-linked role | Once the role was in place, a fresh plan (not the stale one) completed the half-built stack |
| RDS rejected the stored routines | Binary logging blocks functions and triggers from non-superusers | A parameter group with `log_bin_trust_function_creators = 1` |
| New servers replaced while still booting | Health checks failed them before Docker had pulled and started the app | Health-check grace period raised from 300 to 900 s |
| Occasional HTTP 502 from the load balancer | The app closed idle connections (5 s) before the ALB stopped reusing them | App keep-alive set to 65 s, above the ALB's 60 s idle timeout |
| CPU stuck near 35%; the scale-out alarm never fired | `bcryptjs` hashes on Node's single JavaScript thread, so a 2-vCPU server could not pass about 50% | Native `bcrypt` on a thread pool; the Dockerfile tests the binary at build time |
| New servers would be throttled | T3 instances start with no CPU credits | Unlimited credit mode in the launch template |
| No public address, but secure cookies need HTTPS | The load balancer is internal | CloudFront with a VPC origin and its default certificate |
| `docker push` to ECR failed on Windows | The local Docker credential helper broke the ECR login | `push-image.ps1` pushes with a temporary config holding a fresh ECR token |

---

## Authors

- **Aqib Shah** (29008)
- **Sohaib Sohail** (28994)

Built for the *Parallel and Scalable Architecture* course.
