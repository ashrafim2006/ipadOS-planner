import { useRef, useState } from 'react'
import { Download, HardDrive, Moon, Smartphone, Sun, Upload } from 'lucide-react'
import { dateKey } from './data'
import { validate } from './storage'
import { Modal } from './ui'

export default function Settings({ data, today, update, replace, close }) {
  const fileInput = useRef(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const [pending, setPending] = useState(null)

  function exportFile() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'raval-' + dateKey(today) + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function importFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setPending(null)
    setMessage('')
    try {
      const data = JSON.parse(await file.text())
      if (!validate(data)) throw new Error('invalid backup')
      setPending(data)
      setError(false)
    } catch {
      setError(true)
      setMessage('فایل پشتیبان معتبر نیست یا خوانده نشد.')
    }
  }

  return <Modal title="تنظیمات" onClose={close}>
    <div className="settings-group">
      <h3>ظاهر برنامه</h3>
      <div className="segmented">{[['system', 'دستگاه', Smartphone], ['light', 'روشن', Sun], ['dark', 'تیره', Moon]].map(([theme, title, Icon]) =>
        <button key={theme} type="button" aria-pressed={data.theme === theme} onClick={() => update((state) => ({ ...state, theme }))}><Icon size={17} />{title}</button>)}</div>
    </div>
    <div className="settings-group">
      <h3><HardDrive size={19} /> پشتیبان‌گیری</h3>
      <p>اطلاعات در مرورگر همین دستگاه ذخیره می‌شود. برای انتقال یا نگهداری اطلاعات، فایل پشتیبان بگیر.</p>
      <div className="form-actions">
        <button type="button" className="primary" onClick={exportFile}><Download size={18} /> خروجی فایل</button>
        <button type="button" className="secondary" onClick={() => fileInput.current.click()}><Upload size={18} /> ورود فایل</button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={importFile} />
      </div>
      {pending && <div className="import-confirm">
        <p>نسخه پشتیبان جایگزین همه اطلاعات فعلی این دستگاه می‌شود.</p>
        <div className="form-actions">
          <button type="button" className="primary" onClick={() => {
            replace(pending)
            setPending(null)
            setMessage('فایل پشتیبان بازیابی شد.')
          }}>تأیید بازیابی</button>
          <button type="button" className="secondary" onClick={() => setPending(null)}>لغو</button>
        </div>
      </div>}
      {message && <p role={error ? 'alert' : 'status'} className={error ? 'error' : 'success'}>{message}</p>}
    </div>
  </Modal>
}