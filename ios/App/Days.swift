import SwiftUI
import Charts
import EventKitUI
import EventKit

struct DayPicker: View {
    @Binding var day: Date
    var body: some View {
        DatePicker("تاریخ", selection: $day, displayedComponents: .date)
        HStack {
            Button("قبل") { day = shift(day,-1) }
            Spacer()
            Button("امروز") { day = Date() }
            Spacer()
            Button("بعد") { day = shift(day,1) }
        }.buttonStyle(.borderless)
        Text(label(day,"d MMMM yyyy",lunar:true) + " قمری").foregroundStyle(.secondary)
    }
}

struct Items: View {
    @Binding var items: [Item]
    var date: String?
    @State private var title = ""
    @State private var minutes = 30
    @State private var editing: Item?
    @State private var timed = false
    @State private var start = Date()
    var offset:Int { persian.component(.hour,from:start)*60 + persian.component(.minute,from:start) }
    var body: some View {
        Section(date == nil ? "یادداشت‌ها" : "کارها") {
            ForEach($items) { $item in
                if item.date == date {
                    HStack {
                    Toggle((item.start?.isEmpty == false ? timeLabel(item.start ?? "")+" · " : "") + item.title + (item.minutes.map { " · \(number($0)) دقیقه" } ?? ""), isOn: $item.done)
                    if date != nil { Button("ویرایش",systemImage:"pencil"){ editing = item }.labelStyle(.iconOnly).buttonStyle(.borderless).frame(width:44,height:44) }
                    }.swipeActions { Button("حذف", role:.destructive) { let id = item.id; items.removeAll { $0.id == id } } }
                }
            }
            TextField("عنوان جدید",text:$title)
            if !title.trimmingCharacters(in:.whitespaces).isEmpty {
                if date != nil {
                    Toggle("ساعت مشخص",isOn:$timed)
                    if timed { DatePicker("شروع",selection:$start,displayedComponents:.hourAndMinute)
                        if minutes > 1440-offset { Text("پایان باید در همین روز باشد.") }
                    }
                    LabeledContent("دقیقه") { TextField("مدت",value:$minutes,format:.number).keyboardType(.numberPad) }
                }
                Button("افزودن") {
                    items.append(Item(title:title,date:date,minutes:date == nil ? nil : minutes,start:timed ? clock(offset) : nil))
                    title = ""
                }.disabled(!(1...1440).contains(minutes) || (timed && minutes > 1440-offset))
            }
        }.sheet(item:$editing) { entry in
            TaskEditor(item:entry) { updated in
                if let i = items.firstIndex(where:{$0.id == updated.id}) { items[i] = updated }
            }
        }
    }
}

struct TaskEditor:View {
    @Environment(\.dismiss) var dismiss
    @State var item:Item
    var save:(Item)->Void
    var body:some View {
        let timed = item.start?.isEmpty == false
        let limit = 1440-(timed ? minute(item.start ?? "") : 0)
        Form {
            TextField("عنوان",text:$item.title)
            LabeledContent("دقیقه") { TextField("مدت",value:Binding(get:{item.minutes ?? 30},set:{item.minutes = $0}),format:.number).keyboardType(.numberPad) }
            Toggle("ساعت مشخص",isOn:Binding(get:{timed},set:{item.start = $0 ? "09:00" : nil}))
            if timed {
                DatePicker("شروع",selection:Binding(get:{at(dateOf(item.date ?? ""),item.start ?? "09:00")},set:{
                    item.start = clock(persian.component(.hour,from:$0)*60 + persian.component(.minute,from:$0))
                }),displayedComponents:.hourAndMinute)
            }
            if (item.minutes ?? 0)>limit { Text("پایان باید در همین روز باشد.") }
            Button("ذخیره"){ save(item); dismiss() }.disabled(item.title.trimmingCharacters(in:.whitespaces).isEmpty || !(1...limit).contains(item.minutes ?? 0))
            Button("لغو"){ dismiss() }
        }
    }
}

struct WeekScreen: View {
    @EnvironmentObject var store: Store
    @Binding var day: Date
    func total(_ d: Date,_ done: Bool) -> Int {
        store.plan.tasks.filter { $0.date == key(d) && (!done || $0.done) }.reduce(0) { $0 + ($1.minutes ?? 0) }
    }
    var body: some View {
        let start = weekStart(day)
        let week = Binding(get:{ store.plan.weeks[key(start)] ?? Week() },set:{ store.plan.weeks[key(start)] = $0 })
        Form {
            DayPicker(day:$day)
            WeekStrip(day:$day)
            Axis(day:day)
            DisclosureGroup("هدف و گزارش هفته") {
                TextField("تمرکز",text:week.focus)
                TextField("پاداش",text:week.reward)
                TextField("جمله انگیزشی",text:week.quote)
                Chart(0..<7,id:\.self) { i in
                    let d = shift(start,i)
                    BarMark(x:.value("روز",label(d,"d")),y:.value("دقیقه",total(d,true))).foregroundStyle(.indigo)
                    BarMark(x:.value("روز",label(d,"d")),y:.value("دقیقه",total(d,false)-total(d,true))).foregroundStyle(.indigo.opacity(0.2))
                }.frame(height:135)
                ForEach(0..<7) { i in
                    let d = shift(start,i)
                    Button { day = d } label: {
                        LabeledContent(label(d,"EEEE d"),value:"\(number(total(d,true))) از \(number(total(d,false))) دقیقه")
                    }.fontWeight(key(d) == key(day) ? .bold : .regular)
                }
            }
            Items(items:$store.plan.tasks,date:key(day))
        }
    }
}

struct YearScreen: View {
    @Binding var day: Date
    @State private var future = false
    var body: some View {
        let first = persian.dateInterval(of:.year,for:Date())!.start
        Form {
            Toggle("سال آینده",isOn:$future)
            Section(label(day)) {
                Text(label(day,"d MMMM yyyy",lunar:true) + " قمری")
                NavigationLink("برنامه این روز") { StudyScreen(day:$day) }
            }
            ForEach(0..<12) { i in
                let start = persian.date(byAdding:.month,value:i + (future ? 12 : 0),to:first)!
                Section(label(start,"MMMM yyyy")) {
                    LazyVGrid(columns:Array(repeating:GridItem(.flexible(),spacing:1),count:7)) {
                        ForEach(["ش","ی","د","س","چ","پ","ج"],id:\.self) { Text($0).foregroundStyle(.secondary) }
                        ForEach(0..<(persian.component(.weekday,from:start)%7),id:\.self) { _ in Color.clear.frame(height:1) }
                        ForEach(monthDays(start),id:\.self) { d in
                            Button(label(d,"d")) { day = d }
                                .frame(maxWidth:.infinity,minHeight:44)
                                .background(key(day)==key(d) ? Color.indigo.opacity(0.2) : .clear,in:Circle())
                                .accessibilityLabel(label(d))
                        }
                    }.buttonStyle(.borderless)
                    if persian.isDate(day,equalTo:start,toGranularity:.month) {
                        Text(label(day,"d MMMM",lunar:true)+" قمری")
                        NavigationLink(label(day)) { StudyScreen(day:$day) }
                    }
                }
            }
        }
    }
}

struct Lessons: View {
    @EnvironmentObject var store: Store
    var day: Date
    @State private var draft: Lesson?
    @State private var event: Lesson?
    @State private var deleting: Lesson?
    var body: some View {
        Section("مطالعه و کلاس") {
            ForEach(store.plan.lessons(day)) { lesson in
                HStack {
                    Button {
                        if let i = store.plan.study?.firstIndex(where:{$0.id == lesson.id}) {
                            store.plan.study?[i].done[key(day)] = lesson.done[key(day)] == true ? nil : true
                        }
                    } label: {
                        Image(systemName:lesson.done[key(day)] == true ? "checkmark.circle.fill":"circle").font(.title2)
                    }.accessibilityLabel("تغییر وضعیت")
                    VStack(alignment:.leading,spacing:5) {
                        Text(lesson.timing).font(.caption.bold()).foregroundStyle(.indigo)
                        Text(lesson.title).font(.headline)
                        Text([lesson.course,lesson.teacher,lesson.location,lesson.notes].filter{ !$0.isEmpty }.joined(separator:" · ")).font(.caption)
                    }
                    Spacer()
                    Menu {
                        Button("ویرایش مجموعه") { draft = lesson }
                        if lesson.mode == "fixed" { Button("افزودن این جلسه به تقویم دستگاه") { event = lesson } }
                        Button("حذف مجموعه",role:.destructive) { deleting = lesson }
                    } label: { Image(systemName:"ellipsis.circle") }
                }.buttonStyle(.borderless)
            }
            Button("افزودن جلسه",systemImage:"plus") { draft = Lesson(date:key(day)) }
        }
        .sheet(item:$draft) { LessonEditor(item:$0) }
        .sheet(item:$event) { CalendarEditor(item:$0,day:day) }
        .alert("این جلسه و همه تکرارهای آن حذف شوند؟",isPresented:Binding(get:{ deleting != nil },set:{if !$0 { deleting = nil }}),presenting:deleting) { item in
            Button("حذف",role:.destructive) { store.plan.study?.removeAll { $0.id == item.id } }
            Button("لغو",role:.cancel) {}
        }
    }
}
struct StudyScreen: View {
    @Binding var day: Date
    @EnvironmentObject var store: Store
    var summary: String {
        ([label(day)] + store.plan.lessons(day).map { [$0.timing,$0.title,$0.course,$0.teacher,$0.location,$0.notes].filter{ !$0.isEmpty }.joined(separator:" · ") }).joined(separator:"\n")
    }
    var body: some View {
        Form {
            DayPicker(day:$day)
            WeekStrip(day:$day)
            Axis(day:day)
            ShareLink("اشتراک برنامه درسی روز",item:summary)
            Lessons(day:day)
            Items(items:$store.plan.tasks,date:key(day))
        }
    }
}
struct LessonEditor: View {
    @EnvironmentObject var store: Store
    @Environment(\.dismiss) var dismiss
    @State var item: Lesson
    func time(_ field: WritableKeyPath<Lesson,String>) -> Binding<Date> {
        Binding(get:{ at(dateOf(item.date),item[keyPath:field]) }, set:{
            item[keyPath:field] = clock(persian.component(.hour,from:$0)*60 + persian.component(.minute,from:$0))
        })
    }
    var body: some View {
        NavigationStack {
            Form {
                TextField("عنوان",text:$item.title)
                Picker("نوع",selection:$item.kind) {
                    Text("کلاس").tag("class"); Text("مطالعه").tag("study")
                }.onChange(of:item.kind) { _,kind in if kind == "class" { item.mode = "fixed" } }
                DatePicker("اولین جلسه",selection:Binding(get:{dateOf(item.date)},set:{item.date = key($0)}),displayedComponents:.date)
                Toggle("تکرار هفتگی",isOn:Binding(get:{!item.until.isEmpty},set:{item.until = $0 ? key(shift(dateOf(item.date),28)) : ""}))
                if !item.until.isEmpty {
                    DatePicker("تا تاریخ",selection:Binding(get:{dateOf(item.until)},set:{item.until = key($0)}),displayedComponents:.date)
                }
                if item.kind == "study" {
                    Picker("زمان",selection:$item.mode) { Text("ثابت").tag("fixed"); Text("شناور").tag("floating") }
                }
                if item.mode == "fixed" {
                    DatePicker("شروع",selection:time(\.start),displayedComponents:.hourAndMinute)
                    DatePicker("پایان",selection:time(\.end),displayedComponents:.hourAndMinute)
                    if item.end <= item.start { Text("پایان باید بعد از شروع باشد.").foregroundStyle(.red) }
                } else {
                    LabeledContent("دقیقه") { TextField("مدت",value:$item.minutes,format:.number).keyboardType(.numberPad) }
                }
                TextField("درس",text:$item.course).onChange(of:item.mode) { _, mode in
                    if mode == "fixed" && item.start.isEmpty { item.start = "16:00"; item.end = "17:00" }
                    if item.minutes == 0 { item.minutes = 45 }
                }
                TextField("مدرس",text:$item.teacher)
                TextField("مکان یا لینک",text:$item.location)
                TextField("توضیح",text:$item.notes,axis:.vertical)
            }.navigationTitle("جلسه")
            .toolbar {
                Button("لغو") { dismiss() }
                Button("ذخیره") {
                    if item.mode == "fixed" { item.minutes = minute(item.end)-minute(item.start) }
                    store.plan.study = (store.plan.study ?? []).filter{$0.id != item.id} + [item]
                    dismiss()
                }.disabled(item.title.trimmingCharacters(in:.whitespaces).isEmpty || (!item.until.isEmpty && item.until < item.date) || (item.mode == "fixed" ? item.end <= item.start : !(1...1440).contains(item.minutes)))
            }
        }
    }
}

struct CalendarEditor: UIViewControllerRepresentable {
    var item: Lesson
    var day: Date
    @Environment(\.dismiss) var dismiss
    class Delegate: NSObject, EKEventEditViewDelegate {
        var close: () -> Void = {}
        func eventEditViewController(_ controller: EKEventEditViewController,didCompleteWith action: EKEventEditViewAction) { close() }
    }
    func makeCoordinator() -> Delegate { let d = Delegate(); d.close = { dismiss() }; return d }
    func makeUIViewController(context:Context) -> EKEventEditViewController {
        let c = EKEventEditViewController()
        c.eventStore = EKEventStore()
        let e = EKEvent(eventStore:c.eventStore)
        e.title = item.title; e.location = item.location
        e.notes = [item.course,item.teacher,item.notes].joined(separator:"\n")
        e.startDate = at(day,item.start); e.endDate = at(day,item.end)
        c.event = e; c.editViewDelegate = context.coordinator
        return c
    }
    func updateUIViewController(_ c:EKEventEditViewController,context:Context) {}
}
