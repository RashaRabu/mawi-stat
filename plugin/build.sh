#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p lib
fetch() {
  local file="lib/${1##*/}"
  if [[ ! -f "$file" ]]; then curl -fsSL --retry 2 "$1" -o "$file"; fi
}
fetch https://repo.papermc.io/repository/maven-public/io/papermc/paper/paper-api/1.20.4-R0.1-SNAPSHOT/paper-api-1.20.4-R0.1-20241030.192207-176.jar
central=https://repo.maven.apache.org/maven2
fetch "$central/net/luckperms/api/5.4/api-5.4.jar"
fetch "$central/com/zaxxer/HikariCP/5.1.0/HikariCP-5.1.0.jar"
fetch "$central/net/kyori/adventure-api/4.16.0/adventure-api-4.16.0.jar"
fetch "$central/net/kyori/adventure-key/4.16.0/adventure-key-4.16.0.jar"
fetch "$central/net/kyori/examination-api/1.3.0/examination-api-1.3.0.jar"
fetch "$central/com/google/code/gson/gson/2.10.1/gson-2.10.1.jar"
fetch "$central/org/eclipse/jdt/ecj/3.39.0/ecj-3.39.0.jar"
sha256sum -c dependencies.sha256
out=$(mktemp -d)
java -jar lib/ecj-3.39.0.jar -17 -proc:none -cp "$(echo lib/*.jar | tr ' ' ':')" -d "$out" *.java
target="$PWD/../MawiStat.jar"
zip -q "$out/MawiStat.jar" plugin.yml config.yml
(cd "$out" && zip -qr MawiStat.jar id)
cp "$out/MawiStat.jar" "$target"
unzip -t "$target"
