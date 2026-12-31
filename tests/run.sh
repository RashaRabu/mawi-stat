#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
out=$(mktemp -d)
cp="MawiStat.jar:plugin/lib/gson-2.10.1.jar"
java -jar plugin/lib/ecj-3.39.0.jar -17 -proc:none -cp "$cp" -d "$out" tests/QueueTest.java tests/ScanTest.java tests/SkinTest.java tests/ShardTest.java
java -ea -cp "$out:$cp" id.mawi.QueueTest
java -ea -cp "$out:$cp" id.mawi.ScanTest
java -ea -cp "$out:$cp" id.mawi.SkinTest
java -ea -cp "$out:$cp" id.mawi.ShardTest
