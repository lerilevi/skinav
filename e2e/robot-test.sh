#!/bin/bash
# Builds the app and lets the robot use it in the iOS Simulator.
#   npm run robot                       everything
#   npm run robot -- test03 test12      only some tests
#   SKIP_BUILD=1 npm run robot          reuse the last build
#   SEED=123 npm run robot -- test12    repeat one random run
# Simulator only: the emergency test presses "Call 112".
set -euo pipefail
cd "$(dirname "$0")/.."
export LANG=en_US.UTF-8 PATH="$(ruby -e 'puts Gem.user_dir')/bin:$PATH"
OUT="$PWD/.cache/robot"; DEVICE="${DEVICE:-iPhone 17}" # the model to imitate
APP_ID=$(node -p "require('./app.json').expo.ios.bundleIdentifier")
APP=$(node -p "require('./app.json').expo.name")
mkdir -p "$OUT"
if [ -z "${SKIP_BUILD:-}" ]; then
  [ -d ios ] || { npx expo prebuild -p ios --no-install && (cd ios && pod install); }
  echo "Building the app..."
  xcodebuild -workspace "ios/$APP.xcworkspace" -scheme "$APP" \
    -configuration Release -destination 'generic/platform=iOS Simulator' ARCHS=arm64 \
    -derivedDataPath "$OUT/app" COMPILER_INDEX_STORE_ENABLE=NO > "$OUT/build.log" 2>&1 \
    || { grep -E "error:" "$OUT/build.log"; exit 1; }
fi
ruby e2e/make-project.rb "$OUT" "$PWD/e2e/RobotTests.swift"
ONLY=(); for t in "$@"; do
  name=$(awk -v t="$t" '/^final class/ {sub(":","",$3); c=$3} $0 ~ "func " t {sub(/\(.*/,"",$2); print c "/" $2}' e2e/RobotTests.swift)
  [ -n "$name" ] || { echo "No such test: $t"; exit 1; }
  ONLY+=("-only-testing:Robot/$name"); done
# One simulator per group of tests, so they run at the same time.
TO=(); [ -n "${ONLY[*]-}" ] && N=1 || N=4
for i in $(seq 1 $N); do
  SIM=$(xcrun simctl list devices -j | node -p "const n='SnoWeGo robot $i';Object.values(JSON.parse(require('fs').readFileSync(0)).devices).flat().find(d=>d.name===n&&d.isAvailable)?.udid??''")
  [ -n "$SIM" ] || SIM=$(xcrun simctl create "SnoWeGo robot $i" "$DEVICE")
  xcrun simctl boot "$SIM" 2>/dev/null || true
  xcrun simctl bootstatus "$SIM" > /dev/null
  xcrun simctl uninstall "$SIM" "$APP_ID" || true
  xcrun simctl install "$SIM" "$OUT/app/Build/Products/Release-iphonesimulator/$APP.app"
  TO+=("$SIM")
done
xcodebuild build-for-testing -project "$OUT/Robot.xcodeproj" -scheme Robot -destination "id=${TO[0]}" \
  -derivedDataPath "$OUT/tests" > "$OUT/robot-build.log" 2>&1 || { grep "error:" "$OUT/robot-build.log"; exit 1; }
RUN=$(ls "$OUT"/tests/Build/Products/*.xctestrun)
export TEST_RUNNER_APP_ID="$APP_ID" TEST_RUNNER_SEED="${SEED:-}"
TEST_RUNNER_TRIP=$(node --no-warnings e2e/make-trip.mjs); export TEST_RUNNER_TRIP
GROUPS_=(AccountTests MapTests "ScreenTests PlanningTests" NavigationTests); PIDS=()
for i in "${!TO[@]}"; do
  if [ -n "${ONLY[*]-}" ]; then PICK=("${ONLY[@]}"); else
    PICK=(); for g in ${GROUPS_[$i]}; do PICK+=("-only-testing:Robot/$g"); done; fi
  rm -rf "$OUT/result$i.xcresult"
  xcodebuild test-without-building -xctestrun "$RUN" -destination "id=${TO[$i]}" \
    -resultBundlePath "$OUT/result$i.xcresult" "${PICK[@]}" > "$OUT/test$i.log" 2>&1 & PIDS+=($!)
done
R=0; for p in "${PIDS[@]}"; do wait "$p" || R=1; done
for i in "${!TO[@]}"; do
  grep -E "Test Case.*(passed|failed)|error: |ROBOT seed" "$OUT/test$i.log" | sed 's/.*\/e2e\///' | sort -u
  xcrun simctl shutdown "${TO[$i]}" || true
done
[ $R = 0 ] && echo "The robot found no problems." || echo "The robot found problems (see above; pictures in $OUT/result*.xcresult)."
exit $R
