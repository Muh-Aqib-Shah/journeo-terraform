"""Prepare the demo's external runtime secret or initialize its fresh RDS schema."""
import argparse
import json
import os
from pathlib import Path
import secrets
import subprocess

import boto3


def prepare(client):
    try:
        client.describe_secret(SecretId="journeo/runtime")
    except client.exceptions.ResourceNotFoundException:
        client.create_secret(
            Name="journeo/runtime",
            SecretString=json.dumps({
                "MYSQL_USER": "journeo_app",
                **{key: secrets.token_hex(32) for key in
                   ("MYSQL_PASS", "ACCESS_TOKEN_SECRET", "REFRESH_TOKEN_SECRET")},
            }),
        )
        print("Created journeo/runtime.")
        return
    print("Using the existing journeo/runtime secret.")


def initialize(client, port):
    db_dir = Path(__file__).resolve().parents[1] / "journeo" / "database"
    admin_arn = subprocess.check_output(
        ["terraform", "output", "-raw", "administrator_secret_arn"],
        cwd=Path(__file__).resolve().parent, text=True,
    )
    admin = json.loads(client.get_secret_value(SecretId=admin_arn)["SecretString"])
    app = json.loads(client.get_secret_value(SecretId="journeo/runtime")["SecretString"])
    # The credentials generated above are safe in the two quoted SQL literals below.
    if app["MYSQL_USER"] != "journeo_app" or len(app["MYSQL_PASS"]) != 64 or any(
        ch not in "0123456789abcdef" for ch in app["MYSQL_PASS"]
    ):
        raise ValueError("Initialize with the application credentials made by prepare.")
    cmd = ["mysql", "--no-defaults", "--protocol=TCP", "--host=127.0.0.1",
           f"--port={port}", "--ssl-mode=REQUIRED", "--user=" + admin["username"],
           "--database=journeo", "--batch", "--skip-column-names"]
    env = {**os.environ, "MYSQL_PWD": admin["password"]}
    count = subprocess.check_output(cmd, input=(
        "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE();"
    ), env=env, text=True)
    if int(count.strip()):
        raise SystemExit("Database already contains objects. Inspect the schema before importing.")
    sql = "\n".join((db_dir / f).read_text(encoding="utf-8-sig") for f in
                    ("01-tables.sql", "02-routines.sql"))
    sql += ("\nCREATE USER 'journeo_app'@'%' IDENTIFIED BY '" + app["MYSQL_PASS"] + "';"
            "\nGRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON journeo.* TO 'journeo_app'@'%';")
    subprocess.run(cmd, input=sql, env=env, text=True, check=True)
    print("Loaded the Journeo tables, view and routines and created the application login.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["prepare", "initialize"])
    parser.add_argument("--region", default="ap-southeast-2")
    parser.add_argument("--port", type=int, default=13306)
    args = parser.parse_args()
    client = boto3.client("secretsmanager", region_name=args.region)
    if args.action == "prepare":
        prepare(client)
    else:
        initialize(client, args.port)
