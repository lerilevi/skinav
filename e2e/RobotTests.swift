import XCTest

// The robot: uses the real app like a person would, in the iOS Simulator only
// (it presses "Call 112").
// Run it with `npm run robot`. Every test makes its own throwaway account.
class Robot: XCTestCase {
  let app = XCUIApplication(
    bundleIdentifier: ProcessInfo.processInfo.environment["APP_ID"] ?? "com.snowego.app")
  let password = "robot-" + UUID().uuidString.prefix(8)
  var email = ""

  override func setUp() {
    continueAfterFailure = false
    email = "robot-\(UUID().uuidString.prefix(8).lowercased())@example.com"
    app.launch()
  }

  // MARK: Helpers

  func find(_ label: String) -> XCUIElement { match("label == %@", label) }
  func starting(_ label: String) -> XCUIElement { match("label BEGINSWITH %@", label) }
  func containing(_ label: String) -> XCUIElement { match("label CONTAINS %@", label) }
  func match(_ format: String, _ label: String) -> XCUIElement { query(format, label).firstMatch }
  func query(_ format: String, _ label: String) -> XCUIElementQuery {
    app.descendants(matching: .any).matching(NSPredicate(format: format, label))
  }
  func input(_ placeholder: String) -> XCUIElement {
    let p = NSPredicate(format: "placeholderValue == %@", placeholder)
    let plain = app.textFields.matching(p).firstMatch
    return plain.exists ? plain : app.secureTextFields.matching(p).firstMatch
  }

  @discardableResult
  func see(_ e: XCUIElement, _ what: String, wait: TimeInterval = 8,
           file: StaticString = #filePath, line: UInt = #line) -> XCUIElement {
    XCTAssertTrue(e.waitForExistence(timeout: wait), "Not on screen: \(what)", file: file, line: line)
    return e
  }
  func tap(_ label: String, file: StaticString = #filePath, line: UInt = #line) {
    press(query("label == %@", label), label, file: file, line: line)
  }
  /// Taps like a finger: only something on the page in front, never on a page behind it.
  func press(_ q: XCUIElementQuery, _ what: String, file: StaticString = #filePath, line: UInt = #line) {
    see(q.firstMatch, what, file: file, line: line)
    for _ in 0..<20 {
      if let front = q.allElementsBoundByIndex.last(where: { $0.isHittable }) { return front.tap() }
      closeSavePassword()
      usleep(250_000)
    }
    XCTFail("Could not be tapped: \(what)", file: file, line: line)
  }
  /// iOS asks "Save Password?" some seconds after signing up, on top of the app.
  /// Waiting for it is the only safe way: it can swallow a tap while it appears.
  func closeSavePassword(wait: TimeInterval = 0) {
    let owners = [app, XCUIApplication(bundleIdentifier: "com.apple.springboard")]
    let end = Date().addingTimeInterval(wait)
    repeat {
      for owner in owners {
        let no = owner.buttons["Not Now"].firstMatch
        guard no.exists else { continue }
        no.tap()
        _ = no.waitForNonExistence(timeout: 3) // it fades out
        return
      }
      usleep(200_000)
    } while Date() < end
  }
  func type(_ text: String, into placeholder: String, file: StaticString = #filePath, line: UInt = #line) {
    let e = see(input(placeholder), placeholder, file: file, line: line)
    e.tap()
    e.typeText(text + "\n")
    XCTAssertTrue(app.keyboards.firstMatch.waitForNonExistence(timeout: 5), "Keyboard stayed open",
                  file: file, line: line)
  }
  func tab(_ name: String) { press(query("label BEGINSWITH %@", "\(name), tab"), "\(name) tab") }
  func picture(_ name: String) {
    let a = XCTAttachment(screenshot: app.screenshot())
    a.name = name
    a.lifetime = .keepAlways
    add(a)
  }

  /// Ends on the Welcome page, whatever the previous test left behind.
  func startSignedOut() {
    let welcome = find("✉ Sign up with Email")
    if welcome.waitForExistence(timeout: 4) { return }
    if find("Your Profile").exists { chooseResort() }
    tab("Profile")
    logOut()
  }
  func logOut() {
    for _ in 0..<5 where !find("Log Out").isHittable { app.swipeUp() }
    tap("Log Out")
    see(find("✉ Sign up with Email"), "Welcome page after logging out")
  }
  func signUp() {
    startSignedOut()
    tap("✉ Sign up with Email")
    type("Robot Skier", into: "John Smith")
    type(email, into: "you@example.com")
    type(password, into: "At least 8 characters")
    see(containing("I agree to the Terms"), "terms").coordinate(withNormalizedOffset: .init(dx: 0.03, dy: 0.5)).tap()
    tap("Continue →")
    see(find("Your Profile"), "profile step")
    closeSavePassword(wait: 12)
  }
  func openMap() {
    signUp()
    chooseResort()
  }
  func chooseResort() {
    tap("Continue →")
    see(find("Select Resort"), "resort list")
    press(query("label BEGINSWITH %@", "Les 3 Vallées, "), "Les 3 Vallées")
    tap("Open Resort Map →")
    see(starting("Data from OpenSkiData"), "map data credit")
  }

  /// Counts map pixels close to each official run colour.
  func runPixels() -> [String: Int] {
    let image = app.screenshot().image.cgImage!
    let w = image.width, h = image.height
    var px = [UInt8](repeating: 0, count: w * h * 4)
    let ctx = CGContext(data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                        space: CGColorSpace(name: CGColorSpace.sRGB)!,
                        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
    let colours = ["green": (0, 200, 83), "blue": (59, 158, 255), "red": (255, 59, 92)]
    var found = ["green": 0, "blue": 0, "red": 0]
    for y in stride(from: h * 15 / 100, to: h * 88 / 100, by: 2) {
      for x in stride(from: 0, to: w, by: 2) {
        let i = (y * w + x) * 4
        for (name, c) in colours
        where abs(Int(px[i]) - c.0) + abs(Int(px[i + 1]) - c.1) + abs(Int(px[i + 2]) - c.2) < 50 {
          found[name]! += 1
        }
      }
    }
    return found
  }
}

// The groups run at the same time, each on its own simulator.
final class AccountTests: Robot {
  func test01_signUpChecksWhatYouType() {
    startSignedOut()
    tap("Continue with Google")
    see(containing("coming soon"), "honest message that Google sign-in is not ready")
    tap("Not now")
    tap("✉ Sign up with Email")
    XCTAssertFalse(see(find("Continue →"), "Continue").isEnabled, "Continue must wait for the details")
    type("Robot Skier", into: "John Smith")
    type("not-an-email", into: "you@example.com")
    type("short", into: "At least 8 characters")
    XCTAssertFalse(find("Continue →").isEnabled, "Bad email and short password must be refused")
  }

  func test07_profileIsSaved() {
    openMap()
    tab("Profile")
    see(containing("Snowboarder"), "Snowboarder").tap()
    for _ in 0..<5 where !app.switches["Voice turn-by-turn"].isHittable { app.swipeUp(velocity: .slow) }
    let voice = app.switches["Voice turn-by-turn"]
    let before = voice.value as? String
    voice.tap()
    XCTAssertNotEqual(voice.value as? String, before, "The switch did not move")
    let changed = voice.value as? String
    sleep(1)
    app.terminate()
    app.launch()
    tab("Profile")
    for _ in 0..<5 where !app.switches["Voice turn-by-turn"].isHittable { app.swipeUp(velocity: .slow) }
    XCTAssertEqual(app.switches["Voice turn-by-turn"].value as? String, changed, "The setting was lost")
  }

  func test09_passwordSignOutAndSignIn() {
    openMap()
    tab("Profile")
    let change = find("CHANGE")
    for _ in 0..<5 where !change.isHittable { app.swipeUp(velocity: .slow) }
    change.tap()
    type("wrong-password", into: "Enter current password")
    type("new-" + password, into: "At least 8 characters")
    type("new-" + password, into: "Retype new password")
    tap("Update Password")
    see(containing("Current password is incorrect"), "error for a wrong password")
    tap("Cancel")
    change.tap()
    type(String(password), into: "Enter current password")
    type("new-" + password, into: "At least 8 characters")
    type("new-" + password, into: "Retype new password")
    tap("Update Password")
    see(find("Password updated"), "password updated")
    XCTAssertTrue(find("Password updated").waitForNonExistence(timeout: 5))
    logOut()
    tap("Sign in")
    type(email, into: "you@example.com")
    type(String(password), into: "Your password")
    tap("Sign in →")
    see(containing("Incorrect password"), "the old password must be refused")
  }

  func test10_deleteAccount() {
    openMap()
    tab("Profile")
    for _ in 0..<5 where !find("Delete account").isHittable { app.swipeUp() }
    tap("Delete account")
    picture("delete account")
    XCTAssertFalse(see(find("Delete Forever"), "delete button").isEnabled, "Deleting must wait for the word DELETE")
    type("DELETE", into: "DELETE")
    tap("Delete Forever")
    see(find("✉ Sign up with Email"), "Welcome page after deleting")
    tap("Sign in")
    type(email, into: "you@example.com")
    type(String(password), into: "Your password")
    tap("Sign in →")
    see(starting("⚠"), "a deleted account must not be able to sign in")
  }
}

final class MapTests: Robot {
  func test02_newUserReachesTheMapAndStaysSignedIn() {
    openMap()
    see(find("Some runs or lifts may be closed"), "closed-runs warning")
    picture("map")
    app.terminate()
    app.launch()
    see(starting("Data from OpenSkiData"), "map after reopening the app", wait: 15)
    XCTAssertTrue(find("Les 3 Vallées").exists, "The chosen resort must be remembered")
  }

  func test03_mapDrawsRunsAndSurvivesGestures() {
    openMap()
    sleep(4)
    let n = runPixels()
    for colour in ["green", "blue", "red"] {
      XCTAssertGreaterThan(n[colour]!, 150, "Too few \(colour) runs drawn: \(n)")
    }
    let map = app.windows.firstMatch
    for _ in 0..<3 { map.pinch(withScale: 2.5, velocity: 3) }
    sleep(2)
    picture("map zoomed in")
    map.swipeLeft(); map.swipeUp(); map.swipeRight(); map.swipeDown()
    map.rotate(0.8, withVelocity: 1)
    for _ in 0..<4 { map.pinch(withScale: 0.35, velocity: -3) }
    sleep(3)
    XCTAssertEqual(app.state, .runningForeground, "The map crashed the app")
    picture("map zoomed out")
    let after = runPixels()
    XCTAssertGreaterThan(after.values.reduce(0, +), 300, "No runs after zooming back out: \(after)")
  }

  func test08_changeResort() {
    openMap()
    tab("Profile")
    let row = starting("⛰️")
    for _ in 0..<5 where !row.isHittable { app.swipeUp(velocity: .slow) }
    row.tap()
    see(find("Change Resort"), "resort list")
    type("zer", into: "Search resorts...")
    XCTAssertFalse(starting("Les 3 Vallées, 🇫🇷").exists, "Search must filter the list")
    see(starting("Zermatt, "), "Zermatt").tap()
    tap("Save Resort")
    tab("Map")
    see(find("No map here yet"), "honest message for a resort without a map")
  }

  /// Taps around at random. The seed is printed, so a crash can be repeated.
  func test12_randomTapping() {
    openMap()
    let seed = UInt64(ProcessInfo.processInfo.environment["SEED"] ?? "") ?? UInt64.random(in: 1...999_999)
    print("ROBOT seed \(seed)")
    var s = seed
    func next(_ n: Int) -> Int { s = s &* 6364136223846793005 &+ 1442695040888963407; return Int((s >> 33) % UInt64(n)) }
    let avoid = ["112", "Help Message", "Log Out", "Delete", "OpenStreetMap"]
    let size = app.windows.firstMatch.frame.size
    var log: [String] = []
    for _ in 0..<60 {
      let p = CGPoint(x: 10 + next(Int(size.width) - 20), y: 60 + next(Int(size.height) - 75))
      let hit = avoid.contains { word in
        app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", word))
          .allElementsBoundByIndex.contains { $0.frame.height < 120 && $0.frame.insetBy(dx: -6, dy: -6).contains(p) }
      }
      if hit { continue }
      log.append("\(Int(p.x)),\(Int(p.y))")
      app.coordinate(withNormalizedOffset: .zero).withOffset(.init(dx: p.x, dy: p.y)).tap()
      XCTAssertEqual(app.state, .runningForeground, "Crashed or left the app. Seed \(seed), taps \(log)")
    }
  }
}

final class ScreenTests: Robot {
  func test04_alerts() {
    openMap()
    see(starting("🔔"), "alerts bell").tap()
    see(find("Alerts & Updates"), "alerts page")
    for name in ["Lifts", "Pistes", "Weather", "Community", "All"] { see(containing(name), name).tap() }
    picture("alerts")
    tap("MARK READ")
    tap("←")
    see(starting("Data from OpenSkiData"), "map again")
    XCTAssertEqual(see(starting("🔔"), "bell").label, "🔔", "The unread badge must be gone")
  }

  func test05_emergency() {
    openMap()
    tap("🆘 SOS")
    see(containing("112"), "112 button")
    see(find("SnoWeGo can’t show your location yet"), "honest location message")
    picture("emergency")
    tap("📞 Call Emergency — 112")
    // A simulator has no phone app, so the app must say that it can't call.
    // Never run this test on a real iPhone: see robot-test.sh.
    see(containing("Can’t place the call"), "message when calling is impossible")
    tap("OK")
    tap("📤 Send Help Message to Contact")
    sleep(3)
    XCTAssertTrue(app.state == .runningForeground, "The share sheet closed the app")
  }

  func test06_report() {
    openMap()
    tab("Report")
    see(find("Select an issue type"), "disabled report button")
    see(containing("Closed Area"), "Closed Area").tap()
    tap("Try Report ⚠️")
    see(find("Report Not Sent"), "honest message that nothing was sent")
    tap("Back to Map")
    see(starting("Data from OpenSkiData"), "map again")
  }

  func test11_friends() {
    openMap()
    tab("Profile")
    let row = starting("👥")
    for _ in 0..<5 where !row.isHittable { app.swipeUp(velocity: .slow) }
    row.tap()
    see(find("Friends"), "friends page")
    picture("friends")
    type("zzz", into: "Search friends")
    see(find("No friends found"), "empty search result")
    tap("←")
    see(find("Account & preferences"), "profile again")
  }
}
