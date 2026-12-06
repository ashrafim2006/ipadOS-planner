import SwiftUI
import WidgetKit
import UniformTypeIdentifiers

@MainActor final class Store: ObservableObject {
    @Published var plan = Plan() { didSet { persist() } }
    @Published var error = ""
    private let url = URL.documentsDirectory.appendingPathComponent("raval.json")
    private var protected = false
    init() {
        if FileManager.default.fileExists(atPath: url.path) {
            do { plan = try Plan.read(Data(contentsOf: url)) }
            catch { protected = true; self.error = "خواندن اطلاعات ممکن نشد. یک پشتیبان معتبر بازیابی کنید." }
        }
        refresh()
    }
    func restore(_ imported: Plan) {
        protected = false
        plan = imported
        refresh()
    }
    func persist() {
        guard !protected else { return }
        do {
            try plan.backup().write(to: url, options: .atomic)
            if let shared = Snapshot.url {
                let day = key(Date())
                let snapshot = Snapshot(tasks: plan.tasks.filter { ($0.date ?? "") >= day },
                    lessons: (plan.study ?? []).filter { max($0.date, $0.until) >= day },
                    habits: plan.habits, checks: plan.checks.mapValues { $0.filter { $0.key >= day } })
                try JSONEncoder().encode(snapshot).write(to: shared, options: .atomic)
                WidgetCenter.shared.reloadAllTimelines()
            }
        } catch { self.error = "ذخیرهٔ اطلاعات یا به‌روزرسانی ویجت ممکن نشد." }
    }
    func refresh() {
        guard let t = plan.timer, let end = t.end, Date().timeIntervalSince1970 * 1000 >= Double(end) else { return }
        var next = plan
        if !next.sessions.contains(where: { $0.id == t.id }) {
            next.sessions.append(Session(id: t.id, date: key(Date(timeIntervalSince1970: Double(end)/1000)), minutes: t.minutes))
        }
        next.timer = nil
        plan = next
    }
}

struct Backup: FileDocument {
    static var readableContentTypes: [UTType] { [.json] }
    var data: Data
    init(data: Data) { self.data = data }
    init(configuration: ReadConfiguration) throws { data = configuration.file.regularFileContents ?? Data() }
    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper { FileWrapper(regularFileWithContents: data) }
}

@main struct RavalApp: App {
    @StateObject private var store = Store()
    var body: some Scene {
        WindowGroup {
            Root().environmentObject(store)
                .environment(\.calendar, persian).environment(\.locale, locale)
                .environment(\.layoutDirection, .rightToLeft)
                .preferredColorScheme(store.plan.theme == "system" ? nil : store.plan.theme == "dark" ? .dark : .light)
                .tint(.indigo)
        }
    }
}

struct Root: View {
    @EnvironmentObject var store: Store
    @Environment(\.scenePhase) var phase
    @State private var selected: String? = "dashboard"
    @State private var column = NavigationSplitViewColumn.detail
    @State private var day = Date()
    @State private var settings = false
    @State private var focus = false
    let icons = ["dashboard":"sun.max","planner":"checklist","study":"graduationcap","calendar":"calendar","habits":"target"]
    var body: some View {
        NavigationSplitView(preferredCompactColumn: $column) {
            List(store.plan.visible, selection: $selected) { tab in
                NavigationLink(value: tab.key) { Label(Tab.names[tab.key]!, systemImage: icons[tab.key]!) }
            }.navigationTitle("روال")
            .safeAreaInset(edge:.top) { Brand() }
        } detail: {
            NavigationStack {
                Group {
                    switch selected {
                    case "study": StudyScreen(day: $day)
                    case "calendar": YearScreen(day: $day)
                    case "planner": WeekScreen(day: $day)
                    case "habits": HabitsScreen(day: $day)
                    default: TodayScreen()
                    }
                }
                .navigationTitle(Tab.names[selected ?? ""] ?? "روال")
                .toolbar {
                    ToolbarItemGroup(placement: .topBarTrailing) {
                        Menu {
                            ForEach(store.plan.visible) { tab in
                                Button(Tab.names[tab.key]!) { selected = tab.key }
                            }
                        } label: { Label("بخش‌ها", systemImage: "square.grid.2x2") }
                        Button("تمرکز", systemImage: "timer") { focus = true }
                        Button("تنظیمات", systemImage: "gearshape") { settings = true }
                    }
                }
            }
        }
        .sheet(isPresented: $settings) { Preferences() }
        .sheet(isPresented: $focus) { FocusScreen().presentationDetents([.medium]) }
        .onChange(of: store.plan.visible.map(\.key), initial: true) { _, keys in
            if !keys.contains(selected ?? "") { selected = keys.first }
        }
        .onOpenURL { url in
            if let target = url.host, store.plan.visible.contains(where: { $0.key == target }) {
                day = Date(); selected = target; column = .detail
            }
        }
        .onChange(of: phase) { _, state in if state == .active { store.refresh() } }
        .task(id: store.plan.timer?.end) {
            guard let end = store.plan.timer?.end else { return }
            while !Task.isCancelled && store.plan.timer?.end == end {
                store.refresh()
                try? await Task.sleep(for: .seconds(1))
            }
        }
        .alert("روال", isPresented: Binding(get: { !store.error.isEmpty }, set: { if !$0 { store.error = "" } })) {
            Button("بستن") { store.error = "" }
        } message: { Text(store.error) }
    }
}

struct Preferences: View {
    @EnvironmentObject var store: Store
    @Environment(\.dismiss) var dismiss
    @State private var exporting = false
    @State private var importing = false
    @State private var document: Backup?
    @State private var pending: Plan?
    @State private var failure = ""
    var body: some View {
        NavigationStack {
            Form {
                Picker("ظاهر", selection: $store.plan.theme) {
                    Text("دستگاه").tag("system"); Text("روشن").tag("light"); Text("تیره").tag("dark")
                }
                Section("بخش‌ها") {
                    ForEach(store.plan.tabs ?? []) { tab in
                        Toggle(Tab.names[tab.key]!, isOn: Binding(get: { tab.enabled }, set: { value in
                            if let i = store.plan.tabs?.firstIndex(where: { $0.key == tab.key }) {
                                store.plan.tabs?[i].enabled = value
                            }
                        })).disabled(tab.enabled && store.plan.visible.count == 1)
                    }.onMove { store.plan.tabs?.move(fromOffsets: $0, toOffset: $1) }
                }
                Section("پشتیبان و انتقال از وب") {
                    Button("خروجی JSON") {
                        do { document = Backup(data: try store.plan.backup()); exporting = true }
                        catch { failure = "ساخت پشتیبان ممکن نشد." }
                    }
                    Button("ورود فایل JSON") { importing = true }
                    if !failure.isEmpty { Text(failure).foregroundStyle(.red) }
                }
            }.navigationTitle("تنظیمات")
            .toolbar { EditButton(); Button("بستن") { dismiss() } }
            .fileExporter(isPresented: $exporting, document: document, contentType: .json, defaultFilename: "raval") {
                if case .failure = $0 { failure = "ذخیره فایل ممکن نشد." }
            }
            .fileImporter(isPresented: $importing, allowedContentTypes: [.json]) { result in
                do {
                    let url = try result.get()
                    let scoped = url.startAccessingSecurityScopedResource()
                    defer { if scoped { url.stopAccessingSecurityScopedResource() } }
                    pending = try Plan.read(Data(contentsOf: url))
                } catch { failure = "پشتیبان معتبر نیست." }
            }
            .alert("تمام اطلاعات فعلی جایگزین شود؟", isPresented: Binding(get: { pending != nil }, set: { if !$0 { pending = nil } }), presenting: pending) { backup in
                Button("بازیابی", role: .destructive) { store.restore(backup); dismiss() }
                Button("لغو", role: .cancel) {}
            }
        }
    }
}

struct FocusScreen: View {
    @EnvironmentObject var store: Store
    @State private var minutes = 25
    var body: some View {
        VStack(spacing: 22) {
            Text("تمرکز").font(.title.bold())
            if let timer = store.plan.timer {
                if let end = timer.end {
                    Text(Date(timeIntervalSince1970: Double(end)/1000), style: .timer).font(.largeTitle.monospacedDigit())
                    Button("مکث") {
                        store.refresh()
                        guard var t = store.plan.timer else { return }
                        t.remaining = min(t.minutes * 60, max(1, Int(ceil(Double(end)/1000 - Date().timeIntervalSince1970))))
                        t.end = nil
                        store.plan.timer = t
                    }
                } else {
                    Text("\(number(timer.remaining)) ثانیه")
                    Button("ادامه") { start(timer) }
                }
                Button("بازنشانی") { store.plan.timer = nil }
            } else {
                Stepper("\(number(minutes)) دقیقه", value: $minutes, in: 1...120)
                Button("شروع") { start(Countdown(minutes: minutes, remaining: minutes * 60)) }
            }
        }.buttonStyle(.bordered).padding()
    }
    func start(_ timer: Countdown) {
        var t = timer
        t.end = Int(Date().timeIntervalSince1970 * 1000) + t.remaining * 1000
        store.plan.timer = t
    }
}

struct Brand: View {
    var body: some View {
        VStack(spacing: 5) {
            Image("Brand").resizable().frame(width:40,height:40).clipShape(RoundedRectangle(cornerRadius:12))
            Text("روال").font(.title2.bold())
            Text("مدیریت و برنامه ریزی شخصی").font(.subheadline).foregroundStyle(.secondary)
        }.multilineTextAlignment(.center).frame(maxWidth: .infinity).padding(.vertical, 8)
    }
}

struct CreatorCredit: View {
    var body: some View {
        Link("ساخته شده توسط محمد اشرفی", destination: URL(string: "https://github.com/ashrafim2006")!)
            .font(.footnote)
            .frame(maxWidth: .infinity, minHeight: 44)
    }
}
