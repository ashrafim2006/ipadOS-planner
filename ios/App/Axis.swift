import SwiftUI

struct WeekStrip: View {
    @Binding var day:Date
    var body:some View {
        VStack {
            HStack {
                Button("هفته قبل"){day = shift(day,-7)}
                Spacer()
                Button("هفته بعد"){day = shift(day,7)}
            }
            HStack(spacing:3) {
                ForEach(0..<7){ i in
                    let d = shift(weekStart(day),i)
                    Button {day = d} label:{
                        VStack {
                            Text(["ش","ی","د","س","چ","پ","ج"][i])
                            Text(label(d,"d")).bold()
                        }.frame(maxWidth:.infinity,minHeight:52)
                            .background(Color.mint.opacity(key(d)==key(day) ? 0.35:0.06),in:RoundedRectangle(cornerRadius:12))
                    }.accessibilityLabel(label(d))
                }
            }
        }.buttonStyle(.borderless)
    }
}
private struct Slot:Identifiable {
    var id:String
    var title:String
    var start:String
    var duration:Int
    var color:Color
    var lane = 0
}
struct Axis:View {
    @EnvironmentObject var store:Store
    var day:Date
    private var slots:[Slot] {
        let p = store.plan
        var rows:[Slot] = []
        if p.visible.contains(where:{$0.key=="planner"}) {
            for t in p.tasks where t.date == key(day) {
                rows.append(Slot(id:"t"+t.id,title:(t.done ? "✓ ":"")+t.title,start:t.start ?? "",duration:t.minutes ?? 0,color:.mint))
            }
        }
        if p.visible.contains(where:{$0.key=="study"}) {
            for t in p.lessons(day) {
                let fixed = t.mode=="fixed"
                rows.append(Slot(id:"s"+t.id,title:(t.done[key(day)] == true ? "✓ ":"")+t.title,start:fixed ? t.start:"",duration:fixed ? minute(t.end)-minute(t.start):t.minutes,color:.indigo))
            }
        }
        rows.sort{$0.start<$1.start}
        var ends:[Int] = []
        for i in rows.indices where !rows[i].start.isEmpty {
            let x = minute(rows[i].start)
            let lane = ends.firstIndex(where:{$0 <= x}) ?? ends.count
            if lane == ends.count { ends.append(0) }
            ends[lane] = x + max(74,rows[i].duration) + 3
            rows[i].lane = lane
        }
        return rows
    }
    var body:some View {
        let rows = slots
        let timed = rows.filter{!$0.start.isEmpty}
        let height = CGFloat(32 + 72*((timed.map(\.lane).max() ?? 0)+1))
        Section("ساعت‌های روز") {
            ScrollViewReader { proxy in
                ScrollView(.horizontal) {
                    HStack(spacing:0) {
                        ForEach(0..<25) { h in
                            Text(number(h)+":۰۰").font(.caption)
                                .frame(width:120,height:height,alignment:.topLeading)
                                .overlay(alignment:.leading){Divider()}.id(h)
                        }
                    }.padding(.trailing,40).overlay(alignment:.topLeading) {
                        ForEach(timed){ t in
                            VStack(alignment:.leading,spacing:4) {
                                Text(t.title).bold().lineLimit(1)
                                Text(timeLabel(t.start)+" · "+number(t.duration)+" دقیقه")
                                Capsule().fill(t.color).frame(width:CGFloat(t.duration*2),height:4)
                            }.font(.caption).frame(width:CGFloat(max(148,t.duration*2)),height:66,alignment:.leading)
                                .background(t.color.opacity(0.12),in:RoundedRectangle(cornerRadius:10))
                                .offset(x:CGFloat(minute(t.start)*2),y:CGFloat(28+t.lane*72))
                        }
                    }
                }.onChange(of:key(day)+(timed.first?.start ?? ""),initial:true){ _,_ in
                    proxy.scrollTo(minute(timed.first?.start ?? "08:00")/60,anchor:.leading)
                }
            }.environment(\.layoutDirection,.leftToRight)
            if rows.contains(where:{$0.start.isEmpty}) {
                DisclosureGroup("بدون ساعت") {
                    ForEach(rows.filter{$0.start.isEmpty}){ t in Text(t.title+" · "+number(t.duration)+" دقیقه") }
                }
            }
        }
    }
}
