import SwiftUI
import WidgetKit

struct Day: TimelineEntry {
    var date: Date
    var snapshot: Snapshot?
}
struct Provider: TimelineProvider {
    func placeholder(in context:Context) -> Day { Day(date:Date(),snapshot:Snapshot()) }
    func read() -> Snapshot? {
        guard let url = Snapshot.url else { return nil }
        return try? JSONDecoder().decode(Snapshot.self,from:Data(contentsOf:url))
    }
    func getSnapshot(in context:Context,completion:@escaping(Day)->Void) {
        completion(Day(date:Date(),snapshot:read()))
    }
    func getTimeline(in context:Context,completion:@escaping(Timeline<Day>)->Void) {
        let data = read()
        let start = persian.startOfDay(for:Date())
        let days = (0..<7).map { Day(date:shift(start,$0),snapshot:data) }
        completion(Timeline(entries:days,policy:.after(shift(start,1))))
    }
}
struct Tile: View {
    @Environment(\.widgetFamily) var size
    var entry: Day
    var agenda: Bool
    var body: some View {
        let d = key(entry.date)
        VStack(alignment:.leading,spacing:6) {
            Text(label(entry.date,"EEEE d MMMM")).font(.subheadline.bold()).foregroundStyle(.indigo)
            if let s = entry.snapshot {
                if agenda {
                    let list = s.lessons.filter{ $0.occurs(entry.date) && $0.done[d] != true }
                        .sorted{ ($0.mode == "fixed" ? $0.start:"99") < ($1.mode == "fixed" ? $1.start:"99") }
                    if list.isEmpty { Text("جلسه‌ای باقی نمانده").font(.caption) }
                    ForEach(list.prefix(size == .systemSmall ? 1:2)) { lesson in
                        Text(lesson.title).font(.subheadline.bold()).lineLimit(1).privacySensitive()
                        Text(lesson.timing).font(.caption)
                    }
                } else {
                    let tasks = s.tasks.filter{$0.date == d}
                    let habits = s.habits.filter{$0.start <= d}
                    meter("کارها",tasks.filter(\.done).count,tasks.count,.indigo)
                    meter("عادت‌ها",habits.filter{s.checks[$0.id]?[d] == true}.count,habits.count,.mint)
                }
            } else { Text("ابتدا روال را باز و برنامه‌ات را ثبت کن.").font(.caption) }
        }
        .frame(maxWidth:.infinity,alignment:.leading)
        .environment(\.layoutDirection,.rightToLeft)
        .widgetURL(URL(string:agenda ? "raval://study":"raval://dashboard"))
        .containerBackground(for:.widget) { Color.indigo.opacity(0.06) }
    }
    func meter(_ title:String,_ n:Int,_ all:Int,_ color:Color) -> some View {
        ProgressView(title+" · "+number(n)+" از "+number(all),value:Double(n),total:Double(max(1,all))).font(.caption).tint(color)
    }
}
struct Daily: Widget {
    let agenda = true
    var body: some WidgetConfiguration {
        StaticConfiguration(kind:agenda ? "study":"today",provider:Provider()) { Tile(entry:$0,agenda:agenda) }
            .configurationDisplayName(agenda ? "کلاس و مطالعه":"پیشرفت امروز")
            .description(agenda ? "جلسه‌های باقی‌مانده امروز":"وضعیت کارها و عادت‌های امروز")
            .supportedFamilies([.systemSmall,.systemMedium])
    }
}
struct ProgressTile: Widget {
    let agenda = false
    var body: some WidgetConfiguration {
        StaticConfiguration(kind:agenda ? "study":"today",provider:Provider()) { Tile(entry:$0,agenda:agenda) }
            .configurationDisplayName(agenda ? "کلاس و مطالعه":"پیشرفت امروز")
            .description(agenda ? "جلسه‌های باقی‌مانده امروز":"وضعیت کارها و عادت‌های امروز")
            .supportedFamilies([.systemSmall,.systemMedium])
    }
}
@main struct RavalWidgets: WidgetBundle {
    var body: some Widget { Daily(); ProgressTile() }
}
