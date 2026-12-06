import Foundation

let persian = Calendar(identifier: .persian)
let locale = Locale(identifier: "fa_IR")
func number(_ n: Int) -> String { n.formatted(.number.locale(locale)) }

private let keyFormatter: DateFormatter = {
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.calendar = Calendar(identifier: .gregorian)
    formatter.dateFormat = "yyyy-MM-dd"
    return formatter
}()
func key(_ date: Date) -> String { keyFormatter.string(from: date) }
func dateOf(_ key: String) -> Date { keyFormatter.date(from: key) ?? Date() }
func label(_ date: Date, _ pattern: String = "EEEE، d MMMM yyyy", lunar: Bool = false) -> String {
    let formatter = DateFormatter()
    formatter.locale = locale
    formatter.calendar = lunar ? Calendar(identifier: .islamicCivil) : persian
    formatter.dateFormat = pattern
    return formatter.string(from: date)
}
func shift(_ date: Date, _ days: Int) -> Date {
    persian.date(byAdding: .day, value: days, to: date) ?? date
}
func weekStart(_ day: Date) -> Date { shift(day, -(persian.component(.weekday, from: day) % 7)) }
func monthDays(_ date: Date) -> [Date] {
    let start = persian.dateInterval(of: .month, for: date)!.start
    return persian.range(of: .day, in: .month, for: date)!.map { shift(start, $0 - 1) }
}
func clock(_ minutes: Int) -> String { String(format: "%02d:%02d", minutes / 60, minutes % 60) }
func minute(_ time: String) -> Int {
    (Int(time.prefix(2)) ?? 0) * 60 + (Int(time.suffix(2)) ?? 0)
}
func at(_ day: Date, _ time: String) -> Date {
    persian.date(bySettingHour: minute(time) / 60, minute: minute(time) % 60, second: 0, of: day) ?? day
}
func timeLabel(_ time: String) -> String { label(at(Date(), time), "HH:mm") }

struct Tab: Codable, Identifiable {
    var key: String
    var enabled = true
    var id: String { key }
    static let names = ["dashboard":"امروز", "planner":"برنامه هفتگی", "study":"برنامه درسی", "calendar":"تقویم سالانه", "habits":"عادت‌ها"]
    static let defaults = ["dashboard","study","planner","calendar","habits"].map { Tab(key: $0) }
}
struct Item: Codable, Identifiable {
    var id = UUID().uuidString
    var title = ""
    var date: String?
    var minutes: Int?
    var start: String?
    var done = false
}
struct Habit: Codable, Identifiable {
    var id = UUID().uuidString
    var title = ""
    var emoji = "🌱"
    var target = 20
    var start = key(Date())
}
struct Transaction: Codable, Identifiable {
    var id = UUID().uuidString
    var title = ""
    var date = key(Date())
    var amount = 0
    var type = "expense"
    var category = "خوراک"
    static let categories = ["خوراک","مسکن","رفت‌وآمد","سلامت","تفریح","خرید","سایر"]
}
struct Week: Codable { var focus = ""; var reward = ""; var quote = "" }
struct Session: Codable { var id: String; var date: String; var minutes: Int }
struct Countdown: Codable {
    var id = UUID().uuidString
    var minutes: Int
    var remaining: Int
    var end: Int?
    enum CodingKeys: String, CodingKey { case id, minutes, remaining, end }
    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(minutes, forKey: .minutes)
        try c.encode(remaining, forKey: .remaining)
        try c.encode(end, forKey: .end)
    }
}
struct Lesson: Codable, Identifiable {
    var id = UUID().uuidString
    var kind = "study"
    var mode = "fixed"
    var title = ""
    var date = key(Date())
    var until = ""
    var start = "16:00"
    var end = "17:00"
    var minutes = 45
    var course = ""
    var teacher = ""
    var location = ""
    var notes = ""
    var done: [String: Bool] = [:]
    var timing: String {
        mode == "fixed" ? "\(timeLabel(start)) تا \(timeLabel(end))" : "\(number(minutes)) دقیقه شناور"
    }
    func occurs(_ day: Date) -> Bool {
        let d = key(day)
        return date == d || (date < d && d <= until &&
            persian.component(.weekday, from: dateOf(date)) == persian.component(.weekday, from: day))
    }
}

struct Plan: Codable {
    var version = 1
    var theme = "system"
    var tabs: [Tab]? = Tab.defaults
    var study: [Lesson]? = []
    var tasks: [Item] = []
    var notes: [Item] = []
    var habits: [Habit] = []
    var checks: [String: [String: Bool]] = [:]
    var transactions: [Transaction] = []
    var weeks: [String: Week] = [:]
    var sessions: [Session] = []
    var timer: Countdown?
    var visible: [Tab] { (tabs ?? Tab.defaults).filter(\.enabled) }
    func lessons(_ day: Date) -> [Lesson] {
        (study ?? []).filter { $0.occurs(day) }.sorted {
            ($0.mode == "fixed" ? $0.start : "99") < ($1.mode == "fixed" ? $1.start : "99")
        }
    }
    func backup() throws -> Data {
        let raw = try JSONEncoder().encode(self)
        var json = try JSONSerialization.jsonObject(with: raw) as! [String: Any]
        if timer == nil { json["timer"] = NSNull() }
        return try JSONSerialization.data(withJSONObject: json)
    }
    static func read(_ raw: Data) throws -> Plan {
        var p = try JSONDecoder().decode(Plan.self, from: raw)
        if p.tabs?.contains(where:{$0.key == "finance"}) == true {
            p.tabs?.removeAll{$0.key == "finance"}
            if p.visible.isEmpty, let i = p.tabs?.firstIndex(where:{$0.key == "dashboard"}) { p.tabs?[i].enabled = true }
        }
        p.tabs = p.tabs ?? Tab.defaults
        p.study = p.study ?? []
        func valid(_ d: String) -> Bool { key(dateOf(d)) == d }
        func ids(_ values: [String]) -> Bool {
            Set(values).count == values.count && values.allSatisfy {
                $0.range(of: "^[a-zA-Z0-9_-]+$", options: .regularExpression) != nil
            }
        }
        guard p.version == 1, ["system","light","dark"].contains(p.theme),
              !p.visible.isEmpty, p.tabs!.count == Tab.names.count, Set(p.tabs!.map(\.key)) == Set(Tab.names.keys),
              ids(p.tasks.map(\.id)), ids(p.notes.map(\.id)), ids(p.habits.map(\.id)),
              ids(p.transactions.map(\.id)), ids(p.study!.map(\.id)), ids(p.sessions.map(\.id)),
              p.tasks.allSatisfy({ valid($0.date ?? "") && (1...1440).contains($0.minutes ?? 0) && !$0.title.isEmpty }),
              p.tasks.allSatisfy({ t in
                  guard let s = t.start, !s.isEmpty else { return true }
                  return minute(s) >= 0 && clock(minute(s)) == s && minute(s) + (t.minutes ?? 0) <= 1440
              }),
              p.notes.allSatisfy({ !$0.title.isEmpty }),
              p.habits.allSatisfy({ valid($0.start) && (1...31).contains($0.target) && !$0.title.isEmpty && !$0.emoji.isEmpty }),
              p.transactions.allSatisfy({ valid($0.date) && (1...1_000_000_000_000).contains($0.amount) && Transaction.categories.contains($0.category) && ["income","expense"].contains($0.type) && !$0.title.isEmpty }),
              p.sessions.allSatisfy({ valid($0.date) && (1...120).contains($0.minutes) }),
              p.study!.allSatisfy({ item in
                  func time(_ s: String) -> Bool { (0..<1440).contains(minute(s)) && clock(minute(s)) == s }
                  return !item.title.isEmpty && valid(item.date) && (item.until.isEmpty || (valid(item.until) && item.until >= item.date)) &&
                      ["study","class"].contains(item.kind) && (item.mode == "fixed" ?
                        time(item.start) && time(item.end) && item.start < item.end :
                        item.kind == "study" && item.mode == "floating" && (1...1440).contains(item.minutes))
              }) else { throw CocoaError(.fileReadCorruptFile) }
        if let timer = p.timer, !(1...120).contains(timer.minutes) || !(1...7200).contains(timer.remaining) || (timer.end ?? 1) <= 0 {
            throw CocoaError(.fileReadCorruptFile)
        }
        return p
    }
}

struct Snapshot: Codable {
    var tasks: [Item] = []
    var lessons: [Lesson] = []
    var habits: [Habit] = []
    var checks: [String:[String:Bool]] = [:]
    static var url: URL? {
        guard let group = Bundle.main.object(forInfoDictionaryKey: "RavalGroup") as? String else { return nil }
        return FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?.appendingPathComponent("today.json")
    }
}
