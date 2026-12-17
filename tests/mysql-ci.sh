#!/bin/bash
set -eu
test "${GITHUB_ACTIONS:-}" = true
sudo systemctl start mysql
mysql -uroot -proot -e 'CREATE DATABASE mawi_ci'
out=$(mktemp -d)
central=https://repo.maven.apache.org/maven2
curl -fsSL --retry 2 "$central/com/mysql/mysql-connector-j/8.4.0/mysql-connector-j-8.4.0.jar" -o "$out/mysql.jar"
curl -fsSL --retry 2 "$central/org/slf4j/slf4j-api/2.0.13/slf4j-api-2.0.13.jar" -o "$out/slf4j.jar"
cp="MawiStat.jar:plugin/lib/*:$out/*"
javac -proc:none -cp "$cp" -d "$out" tests/MySqlTest.java
java -ea -cp "$out:$cp" id.mawi.MySqlTest
