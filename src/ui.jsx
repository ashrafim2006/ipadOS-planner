import { useEffect, useRef, useState } from 'react'
import { ArrowDownLeft, CalendarDays, Check, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { fa, percent } from './data'

export function PageHeader({ title, description, children }) {
  return <header className="page-header">
    <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {children && <div className="header-actions">{children}</div>}
  </header>
}

export function CardHeading({ title, detail, icon: Icon, action }) {
  return <div className="card-heading">
    <div className="heading-label">
      {Icon && <span className="heading-icon"><Icon size={19} /></span>}
      <div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>
    </div>
    {action}
  </div>
}

export function Period({ label, previous, next }) {
  return <div className="period">
    <button className="icon-btn" type="button" aria-label="بازه قبل" onClick={previous}><ChevronRight size={18} /></button>
    <span><CalendarDays size={16} />{label}</span>
    <button className="icon-btn" type="button" aria-label="بازه بعد" onClick={next}><ChevronLeft size={18} /></button>
  </div>
}

export function Empty({ children }) {
  return <p className="empty">{children}</p>
}

export function CheckButton({ checked, onClick, label }) {
  return <button type="button" className={'check-button' + (checked ? ' is-checked' : '')} onClick={onClick} aria-label={label} aria-pressed={checked}><Check size={15} strokeWidth={2.8} /></button>
}

export function AddLine({ placeholder, onAdd }) {
  const [title, setTitle] = useState('')
  return <form className="add-line" onSubmit={(event) => {
    event.preventDefault()
    if (!title.trim()) return
    onAdd(title.trim())
    setTitle('')
  }}>
    <input required aria-label={placeholder} placeholder={placeholder} maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} />
    <button className="icon-btn" type="submit" aria-label={placeholder}><Plus size={19} /></button>
  </form>
}

export function Metric({ title, value, unit, detail, icon: Icon, tone }) {
  return <article className="card metric">
    <div className="metric-top">
      <span className={'metric-icon ' + tone}><Icon size={21} strokeWidth={1.85} /></span>
      <span className="metric-title">{title}</span>
    </div>
    <div className="metric-data"><strong>{value}</strong>{unit && <span>{unit}</span>}</div>
    <p>{detail}</p>
  </article>
}

export function Ring({ value, color = '#8b74e8', track = 'var(--track)', size = 76, thickness = 7, children, className = '' }) {
  const safe = Math.min(100, Math.max(value, 0))
  const data = [{ value: safe, fill: color }, { value: 100 - safe, fill: track }]
  return <div className={'progress-ring ' + className} style={{ '--ring-size': size + 'px' }} role="img" aria-label={percent(value)}>
    <PieChart width={size} height={size} accessibilityLayer={false}>
      <Pie data={data} dataKey="value" cx="50%" cy="50%" startAngle={90} endAngle={-270}
        innerRadius={size / 2 - thickness - 1} outerRadius={size / 2 - 1} cornerRadius={thickness / 2} stroke="none"
        isAnimationActive={false}>
        {data.map((slice, index) => <Cell key={index} fill={slice.fill} />)}
      </Pie>
    </PieChart>
    <div className="ring-center" aria-hidden="true">{children ?? <strong>{percent(value)}</strong>}</div>
  </div>
}

export function ExpenseRing({ data, total, active, onActive }) {
  return <div className="expense-ring">
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data.length ? data : [{ name: 'هزینه‌ها', value: 1, fill: 'var(--track)' }]}
          dataKey="value" nameKey="name" innerRadius="69%" outerRadius="92%" paddingAngle={data.length > 1 ? 3 : 0}
          stroke="none" cornerRadius={4} isAnimationActive={false}
          onClick={(_, index) => data.length && onActive(active === index ? null : index)}>
          {data.map(({ fill, name }, index) => <Cell key={name} fill={fill} opacity={active === null || active === index ? 1 : .35} />)}
        </Pie>
        {data.length > 0 && <Tooltip formatter={(value) => fa(value) + ' تومان'} contentStyle={tooltipStyle} />}
      </PieChart>
    </ResponsiveContainer>
    <div className="ring-center expense-center"><span>{data[active]?.name ?? 'کل هزینه‌ها'}</span><strong>{fa(data[active]?.value ?? total)}</strong><small>تومان</small></div>
  </div>
}

export const tooltipStyle = { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--ink)' }
export const axisStyle = { fill: 'var(--muted)', fontSize: 12 }

export function TextLink({ children, onClick }) {
  return <button type="button" onClick={onClick} className="text-link">{children}<ArrowDownLeft size={15} /></button>
}

export function Modal({ title, onClose, children }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => { if (element.open) element.close() }
  }, [])
  return <dialog ref={dialog} className="modal card" aria-label={title} onCancel={(event) => {
    event.preventDefault()
    onClose()
  }} onClick={(event) => {
    if (event.target === event.currentTarget) {
      const bounds = event.currentTarget.getBoundingClientRect()
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose()
    }
  }}>
    <div className="modal-head"><h2>{title}</h2><button className="icon-btn" type="button" aria-label="بستن" onClick={onClose}><X size={21} /></button></div>
    {children}
  </dialog>
}
