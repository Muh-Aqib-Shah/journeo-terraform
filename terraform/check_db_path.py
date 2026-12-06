"""Check the current Journeo instance's path to RDS without database credentials."""
import json
import shlex
import subprocess
import sys
import time
from pathlib import Path

import boto3

directory = Path(__file__).resolve().parent
outputs = json.loads(subprocess.check_output(["terraform", "output", "-json"], cwd=directory))
host = outputs["database_host"]["value"]
group = outputs["autoscaling_group"]["value"]
session = boto3.Session(region_name="ap-southeast-2")
asg = session.client("autoscaling").describe_auto_scaling_groups(AutoScalingGroupNames=[group])
instances = asg["AutoScalingGroups"][0]["Instances"]
for instance in instances:
    print(instance["InstanceId"], instance["LifecycleState"], instance["HealthStatus"], flush=True)
target = next((i["InstanceId"] for i in instances if i["LifecycleState"] == "InService"), None)
if not target:
    sys.exit("No InService instance. Check the Auto Scaling group's Activity history.")
ssm = session.client("ssm")
probe = """import socket, sys
host = sys.argv[1]
print("DNS:", socket.gethostbyname(host), flush=True)
with socket.create_connection((host, 3306), timeout=8) as sock:
    print("TCP connected", flush=True)
    header = sock.makefile("rb").read(5)
    if len(header) != 5 or header[4] != 10:
        sys.exit("No MySQL greeting")
    print("MySQL greeting received")
"""
command = "python3 -c " + shlex.quote(probe) + " " + shlex.quote(host)
request = ssm.send_command(InstanceIds=[target], DocumentName="AWS-RunShellScript",
                           Parameters={"commands": [command], "executionTimeout": ["30"]},
                           TimeoutSeconds=30)
for attempt in range(30):
    time.sleep(2)
    try:
        result = ssm.get_command_invocation(CommandId=request["Command"]["CommandId"], InstanceId=target)
    except ssm.exceptions.InvocationDoesNotExist:
        continue
    if result["Status"] in ("Pending", "InProgress", "Delayed"):
        continue
    print(result["Status"], result["StandardOutputContent"], result["StandardErrorContent"], sep="\n")
    break
else:
    sys.exit("No result from the instance within 60 seconds.")
