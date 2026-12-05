import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, CircleDollarSign, List, PieChart, Plus, Trash2, Wallet } from 'lucide-react'
import { CardHeading, Empty, ExpenseRing, Metric, PageHeader, Period } from './ui'
import { categories, dateKey, fa, finances, fromKey, fullDate, id, monthInfo, parseInteger, parsePersianDate, persianDateInput, shiftMonth } from './data'

function TransactionForm({ add, initialDate }) {
  const [type, setType] = useState('expense')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(categories[0])
  const [date, setDate] = useState(initialDate)
  const [error, setError] = useState('')
  return <form className="form-grid transaction-form" onSubmit={(event) => {
    event.preventDefault()
    const value = parseInteger(amount, 1, 1e12)
    const parsedDate = parsePersianDate(date)
    if (!title.trim() || value === null || !parsedDate) {
      setError('عنوان، تاریخ شمسی معتبر و مبلغ صحیح بین ۱ تا ۱٬۰۰۰٬۰۰۰٬۰۰۰٬۰۰۰ تومان را وارد کن.')
      return
    }
    add({ title: title.trim(), amount: value, type, category: type === 'income' ? 'سایر' : category, date: dateKey(parsedDate), id: id() })
    setTitle('')
    setAmount('')
    setError('')
  }}>
    <div className="segmented" aria-label="نوع تراکنش">
      {[['expense', 'هزینه'], ['income', 'درآمد']].map(([value, name]) =>
        <button type="button" key={value} aria-pressed={type === value} onClick={() => setType(value)}>{name}</button>)}
    </div>
    <label>عنوان<input required maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="مثل خرید روزانه" /></label>
    <label>مبلغ به تومان<input required inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="۱۵۰۰۰۰" /></label>
    <div className="form-split">
      {type === 'expense' && <label>دسته‌بندی<select value={category} onChange={(event) => setCategory(event.target.value)}>
        {categories.map((name) => <option key={name}>{name}</option>)}
      </select></label>}
      <label>تاریخ شمسی<input required dir="ltr" className="persian-date-input" maxLength={14} placeholder="۱۴۰۵/۰۱/۰۱" value={date} onChange={(event) => setDate(event.target.value)} /></label>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="primary" type="submit"><Plus size={19} /> ثبت تراکنش</button>
  </form>
}

export default function Finance({ data, today, update }) {
  const [selected, setSelected] = useState(today)
  const [category, setCategory] = useState(null)
  const month = monthInfo(selected)
  const { transactions, income, expense, savings, breakdown } = finances(data, month)
  const index = breakdown.findIndex(({ name }) => name === category)
  const visible = transactions.filter((item) => index < 0 || (item.type === 'expense' && item.category === category))
    .sort((a, b) => b.date.localeCompare(a.date))
  function changeMonth(direction) {
    setSelected(shiftMonth(selected, direction))
    setCategory(null)
  }
  return <>
    <PageHeader title="مدیریت مالی" description="درآمد، هزینه‌ها و پس‌انداز ماهانه‌ات را دنبال کن.">
      <Period label={month.label} previous={() => changeMonth(-1)} next={() => changeMonth(1)} />
    </PageHeader>
    <div className="metrics finance-metrics">
      <Metric title="درآمد" value={fa(income)} unit="تومان" detail={month.label} icon={ArrowDownLeft} tone="mint" />
      <Metric title="هزینه‌ها" value={fa(expense)} unit="تومان" detail={month.label} icon={ArrowUpRight} tone="peach" />
      <Metric title="پس‌انداز خالص" value={fa(savings)} unit="تومان" detail={month.label} icon={Wallet} tone="lilac" />
    </div>

    <div className="dashboard-grid finance-grid">
      <section className="card section-card">
        <CardHeading title="ترکیب هزینه‌ها" detail="برای دیدن تراکنش‌ها یک دسته را انتخاب کن." icon={PieChart} />
        <div className="expense-layout">
          <ExpenseRing data={breakdown} total={expense} active={index < 0 ? null : index}
            onActive={(next) => setCategory(breakdown[next]?.name ?? null)} />
          {breakdown.length ? <div className="expense-legend">
            {breakdown.map(({ name, value, fill }) => <button type="button" key={name} aria-pressed={category === name}
              onClick={() => setCategory(category === name ? null : name)}><i style={{ background: fill }} /><span>{name}</span><strong>{fa(value)}</strong></button>)}
          </div> : <Empty>این ماه هزینه‌ای ثبت نشده است.</Empty>}
        </div>
      </section>
      <section className="card section-card">
        <CardHeading title="ثبت تراکنش" icon={CircleDollarSign} />
        <TransactionForm key={month.label} initialDate={persianDateInput(month.label === monthInfo(today).label ? today : month.start)}
          add={(item) => {
            update((state) => ({ ...state, transactions: [...state.transactions, item] }))
            setSelected(fromKey(item.date))
            setCategory(null)
          }} />
      </section>
    </div>
    <section className="card section-card transaction-list">
      <CardHeading title={index < 0 ? 'تراکنش‌های ماه' : 'هزینه‌های ' + category} icon={List}
        action={index >= 0 && <button className="text-link" type="button" onClick={() => setCategory(null)}>همه تراکنش‌ها</button>} />
      {visible.length === 0 && <Empty>تراکنشی در این فهرست وجود ندارد.</Empty>}
      {visible.map((item) => <div className="transaction-row" key={item.id}>
        <span className={'metric-icon ' + (item.type === 'income' ? 'mint' : 'peach')}>
          {item.type === 'income' ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}
        </span>
        <div><strong>{item.title}</strong><small>{fullDate(fromKey(item.date))} · {item.type === 'income' ? 'درآمد' : item.category}</small></div>
        <strong className={'amount ' + item.type}>{item.type === 'income' ? '+' : '−'}{fa(item.amount)} <small>تومان</small></strong>
        <button className="icon-btn subtle" type="button" aria-label={'حذف ' + item.title} onClick={() => update((state) => ({
          ...state, transactions: state.transactions.filter((transaction) => transaction.id !== item.id),
        }))}><Trash2 size={17} /></button>
      </div>)}
    </section>
  </>
}
