import SwiftUI
import Charts

struct TodayScreen: View {
    @EnvironmentObject var store: Store
    var body: some View {
        TimelineView(.everyMinute) { context in
            let day = context.date
            let days = monthDays(day)
            let habits = store.plan.habits.filter { $0.start <= key(day) }
            let target = habits.reduce(0) { $0 + goal($1,days) }
            let done = habits.reduce(0) { $0 + min(goal($1,days),count(store.plan,$1,days)) }
            let focus = store.plan.sessions.filter { $0.date >= key(weekStart(day)) && $0.date <= key(day) }.reduce(0){ $0 + $1.minutes }
            Form {
                Section { Brand() }
                Section {
                    HStack(spacing:20) {
                        Gauge(value:Double(done)/Double(max(1,target))) {
                            Text("عادت")
                        } currentValueLabel: { Text(number(done*100/max(1,target))+"٪") }
                            .gaugeStyle(.accessoryCircular).tint(.mint)
                        VStack(alignment:.leading,spacing:8) {
                            Text(label(day)).font(.headline)
                            Text(label(day,"d MMMM",lunar:true)+" قمری")
                            Text("تمرکز هفته · \(number(focus)) دقیقه")
                            Text("هدف ماه · \(number(done)) از \(number(target))")
                        }
                    }.padding(.vertical)
                }
                if store.plan.visible.contains(where:{$0.key == "study"}) { Lessons(day:day) }
                Items(items:$store.plan.tasks,date:key(day))
                Section("عادت‌های امروز") { NavigationLink("مدیریت و افزودن عادت") { HabitHome() }; ForEach(habits) { HabitCheck(habit:$0,day:day) } }
                Items(items:$store.plan.notes)
                Section { CreatorCredit() }
            }
        }
    }
}
func goal(_ h:Habit,_ days:[Date]) -> Int { min(h.target,days.filter{key($0) >= h.start}.count) }
func count(_ p:Plan,_ h:Habit,_ days:[Date]) -> Int {
    days.filter { key($0) >= h.start && p.checks[h.id]?[key($0)] == true }.count
}
struct HabitCheck: View {
    @EnvironmentObject var store: Store
    var habit: Habit
    var day: Date
    var body: some View {
        Toggle(habit.emoji+" "+habit.title,isOn:Binding(get:{store.plan.checks[habit.id]?[key(day)] == true},set:{
            store.plan.checks[habit.id,default:[:]][key(day)] = $0 ? true : nil
        })).disabled(key(day)<habit.start || key(day)>key(Date()))
    }
}
struct HabitsScreen: View {
    @EnvironmentObject var store: Store
    @Binding var day: Date
    @State private var editing: Habit?
    var body: some View {
        let days = monthDays(day)
        Form {
            Button("افزودن عادت",systemImage:"plus.circle.fill") { day = Date(); editing = Habit() }
            DayPicker(day:$day)
            WeekStrip(day:$day)
            Section("تعداد عادت‌های انجام‌شده") {
                Chart(days.filter{key($0)<=key(Date())},id:\.self) { d in
                    AreaMark(x:.value("روز",persian.component(.day,from:d)),y:.value("تعداد",store.plan.habits.reduce(0){$0 + count(store.plan,$1,[d])}))
                        .interpolationMethod(.monotone).foregroundStyle(Color.purple.gradient)
                }.frame(height:150)
            }
            ForEach(store.plan.habits) { h in
                let n = count(store.plan,h,days)
                let g = goal(h,days)
                Section {
                    HabitCheck(habit:h,day:day)
                    ProgressView("\(number(n)) از \(number(g)) روز",value:Double(min(n,g)),total:Double(max(1,g)))
                    ScrollView(.horizontal) {
                        HStack {
                            ForEach((0..<7).map { shift(weekStart(day),$0) },id:\.self) { d in
                                Button(count(store.plan,h,[d]) == 1 ? "✓" : label(d,"d")) {
                                    store.plan.checks[h.id,default:[:]][key(d)] = count(store.plan,h,[d]) == 0 ? true : nil
                                }
                                .frame(width:44,height:44)
                                .background(count(store.plan,h,[d]) == 1 ? Color.mint.opacity(0.4) : Color.gray.opacity(0.1),in:Circle())
                                .disabled(key(d)<h.start || key(d)>key(Date())).accessibilityLabel(label(d))
                            }
                        }.buttonStyle(.borderless)
                    }
                    Button("ویرایش") { editing = h }
                }
            }
        }.sheet(item:$editing) { HabitEditor(item:$0) }
    }
}
struct HabitEditor: View {
    @EnvironmentObject var store: Store
    @Environment(\.dismiss) var dismiss
    @State var item: Habit
    @State private var deleting = false
    var body: some View {
        Form {
            TextField("عنوان",text:$item.title)
            TextField("نماد",text:$item.emoji)
            Stepper("هدف ماهانه · \(number(item.target)) روز",value:$item.target,in:1...31)
            Button("ذخیره") {
                store.plan.habits = [item] + store.plan.habits.filter{$0.id != item.id}
                dismiss()
            }.disabled(item.title.trimmingCharacters(in:.whitespaces).isEmpty || item.emoji.trimmingCharacters(in:.whitespaces).isEmpty)
            if store.plan.habits.contains(where:{$0.id == item.id}) {
                Button("حذف",role:.destructive) { deleting = true }
            }
            Button("لغو") { dismiss() }
        }.alert("عادت و سابقه آن حذف شوند؟",isPresented:$deleting) {
            Button("حذف",role:.destructive) {
                store.plan.habits.removeAll{$0.id == item.id}
                store.plan.checks[item.id] = nil
                dismiss()
            }
            Button("لغو",role:.cancel) {}
        }
    }
}

struct HabitHome: View {
    @State private var day = Date()
    var body: some View { HabitsScreen(day:$day) }
}
