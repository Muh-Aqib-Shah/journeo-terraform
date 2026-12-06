# Journeo AWS class demo

Run these commands in PowerShell from the `terraform` directory. The examples use Sydney. Set the same region for the shell, the Python helper and Terraform if you change it.

## Prepare the workstation

Use a signed-in AWS CLI profile, the AWS Session Manager plugin, Terraform 1.5 or later, Python with boto3, a MySQL 8 client and a running Linux Docker engine. Check the selected AWS account before creating resources.

```powershell
$env:AWS_DEFAULT_REGION = 'ap-southeast-2'
aws sts get-caller-identity
terraform version
docker info --format '{{.OSType}}'
python -m pip install boto3
terraform init
terraform validate
```

## Publish the application image

The ECR repository and runtime secret are managed outside the demo stack so they can be reused between rehearsals. Create the repository once. If it already exists, use its existing URI.

```powershell
aws ecr create-repository --repository-name journeo
$repo = aws ecr describe-repositories --repository-names journeo --query 'repositories[0].repositoryUri' --output text
$registry = $repo.Split('/')[0]
aws ecr get-login-password | docker login --username AWS --password-stdin $registry
docker buildx build --platform linux/amd64 --provenance=false --push --tag "${repo}:demo" ../journeo
$env:TF_VAR_image_digest = aws ecr describe-images --repository-name journeo --image-ids imageTag=demo --query 'imageDetails[0].imageDigest' --output text
python setup_runtime.py prepare
```

## Prove one application server

The plan creates a single-AZ RDS instance, an internal application load balancer and one EC2 instance. Inspect the planned resources and confirm the account supports the chosen instance classes in Sydney before applying. The database will be deleted during teardown.

```powershell
terraform plan '-out=demo.tfplan'
terraform apply demo.tfplan
$group = terraform output -raw autoscaling_group
$instance = aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names $group --query 'AutoScalingGroups[0].Instances[0].InstanceId' --output text
$db = terraform output -raw database_host
aws ssm start-session --target $instance --document-name AWS-StartPortForwardingSessionToRemoteHost --parameters "host=$db,portNumber=3306,localPortNumber=13306"
```

Keep the tunnel open. In a second PowerShell window, select the same AWS profile and region, enter the Terraform directory and run `python setup_runtime.py initialize`. It imports the SQL into the empty database and grants the app user access. It refuses to overwrite an existing schema. Stop the database tunnel with Ctrl+C.

```powershell
$alb = terraform output -raw load_balancer_dns
aws ssm start-session --target $instance --document-name AWS-StartPortForwardingSessionToRemoteHost --parameters "host=$alb,portNumber=80,localPortNumber=3000"
```

Open `http://localhost:3000` on the laptop. Requests pass through the SSM tunnel and the load balancer. From the Journeo directory run `node scripts/smoke-local.mjs` to exercise registration, login and a database-backed trip. The test writes a disposable user and trip. Sessions require an instance registered as online in Systems Manager. If the target remains unhealthy, inspect `/var/log/cloud-init-output.log` and `docker logs journeo` on the instance.

## Public URL

`cloudfront.tf` puts a CloudFront distribution in front of the internal load balancer through a VPC origin. The load balancer sits in two private subnets with no internet route and admits only CloudFront's managed security group and the app servers. The site is served at:

```powershell
terraform output -raw public_url
```

HTTPS comes from CloudFront's default certificate, which the app's `secure` login cookies need. The SSM tunnel to `localhost:3000` still works for debugging.

## Demonstrate scaling and tear down

Set `$env:TF_VAR_minimum_servers = '2'` and run `terraform plan` followed by `terraform apply` in the original shell. Check that two targets pass the load balancer health check before beginning the class demo. The group can now grow to four instances. Two consecutive two-minute periods of average CPU at or above 70% add a server, and two at or below 50% remove one. Password hashing uses the native `bcrypt` library, which runs on a thread pool, so a busy server uses both vCPUs and can reach the 70% threshold. The launch template uses unlimited CPU credits so servers added during the demo are not throttled.

Use two PowerShell windows. In the first, from this folder, start the watcher; it prints group CPU, desired and in-service servers, healthy targets and alarm states every 30 s and saves them to `results/scaling-*.csv`:

```powershell
.\watch-scaling.ps1
```

In the second, from the Journeo folder, start 100 simulated users for 12 minutes against the public URL. They ramp up over the first minute; every 15 s the script prints logins per second and p50/p95 latency and saves them to `scripts/results/load-*.csv`. Ctrl+C stops it early.

```powershell
node scripts/scaling-demo.mjs 100 12 --url (terraform '-chdir=..\terraform' output -raw public_url)
```

Expect the scale-up alarm about 4 to 6 minutes in, a third server serving about 5 minutes later, and a fourth shortly after. After the load stops, the scale-down alarm removes one server per minute or so until two remain. `node scripts/smoke-local.mjs --url <public url>` checks registration, login, destination and activity search, trip creation and readback.

After the demo, run `terraform plan -destroy`, review the resources, then run `terraform destroy` with the same image digest and region. Disabling and deleting the CloudFront distribution takes about 15 minutes. This removes the database and its demo data without a final snapshot. If the project is finished, remove its separately created ECR images, ECR repository and runtime secret using the AWS console after confirming ownership.
