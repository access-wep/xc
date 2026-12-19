'use client'

import { Check, Pencil, Plus, RotateCcw, Sparkles, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTr } from '@/contexts/LanguageContext'
import { dateKey } from '@/lib/spiritualityStore'
import { MAX_REPEAT, clampRepeat, makeMyDhikr, myDhikrToday, useMyAdhkar, type MyDhikr } from '@/lib/myAdhkarStore'

const digits = {
  format: (value: number) =>
    new Intl.NumberFormat(
      typeof document !== 'undefined' && document.documentElement.lang === 'en'
        ? 'en-US'
        : 'ar-EG-u-nu-arab'
    ).format(value),
}
const number = (n: number) => digits.format(n)
const short = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text)

type Draft = { id?: string; text: string; repeat: number; note: string; custom: boolean }

function Meter({ value, total, title }: { value: number; total: number; title: string }) {
  const slots = Math.max(1, Math.min(total, 24))
  const filled = total > 0 ? Math.floor((value / total) * slots) : 0
  return <div className="ak-meter" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}>
    {Array.from({ length: slots }, (_, i) => <i key={i} data-filled={i < filled} />)}
  </div>
}

export default function MyAdhkar() {
  const tr = useTr()
  const { state, ready, synced, upsert, remove, count, undo } = useMyAdhkar()
  const [openId, setOpenId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const today = dateKey()

  useEffect(() => {
    if (!draft) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setDraft(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [draft])

  const openForm = (item?: MyDhikr) => setDraft(item
    ? { id: item.id, text: item.text, repeat: item.repeat, note: item.note ?? '', custom: ![1, 33, 100].includes(item.repeat) }
    : { text: '', repeat: 100, note: '', custom: false })

  function save(event: React.FormEvent) {
    event.preventDefault()
    if (!draft) return
    const text = draft.text.trim()
    if (!text) return
    const previous = draft.id ? state.items.find((entry) => entry.id === draft.id) : undefined
    const item = makeMyDhikr({ id: previous?.id, text, repeat: clampRepeat(draft.repeat), note: draft.note, log: previous?.log })
    upsert(item)
    setDraft(null)
    setOpenId(item.id)
  }

  function askDelete(item: MyDhikr) {
    if (!window.confirm(tr('تحذف الذكر ده؟'))) return
    remove(item.id)
    if (openId === item.id) setOpenId(null)
    setDraft(null)
  }

  return <>
    <section className="ak-mine" aria-labelledby="ak-mine-title">
      <header className="ak-minehead">
        <div className="ak-minetitle">
          <span className="ak-mineicon"><Sparkles size={17} aria-hidden="true" /></span>
          <div><h2 id="ak-mine-title">{tr('أذكاري')}</h2><p>{synced ? tr('أذكارك الخاصة · محفوظة في حسابك') : tr('أذكارك الخاصة بيك')}</p></div>
        </div>
        <button type="button" className="ak-mineadd" onClick={() => openForm()}><Plus size={14} aria-hidden="true" />{tr('ذكر جديد')}</button>
      </header>
      {!ready ? <div className="ak-mineskeleton" aria-hidden="true" /> : state.items.length === 0 ? (
        <div className="ak-mineempty">
          <span className="ak-mineemptyicon"><Sparkles size={22} aria-hidden="true" /></span>
          <strong>{tr('لسه مفيش أذكار خاصة بيك')}</strong>
          <p>{tr('ضيف ذكرك الأول وحدد عدد المرات، وهتلاقيه هنا تحت أذكار حصن المسلم.')}</p>
          <button type="button" className="ak-mineadd wide" onClick={() => openForm()}><Plus size={14} aria-hidden="true" />{tr('ضيف ذكرك الأول')}</button>
        </div>
      ) : <ul className="ak-minelist">
        {state.items.map((item) => {
          const done = myDhikrToday(item, today)
          const finished = done >= item.repeat
          const open = openId === item.id
          return <li key={item.id} className="ak-mineitem">
            <div className="ak-minerow">
              <div className="ak-minebody">
                <button type="button" className="ak-minetext" onClick={() => setOpenId(open ? null : item.id)} aria-expanded={open}>{item.text}</button>
                {item.note ? <p className="ak-minenote">{item.note}</p> : null}
                <div className="ak-minemeta">
                  <span>{number(item.repeat)} {tr('مرة')}</span><i aria-hidden="true" />
                  <span data-state={finished ? 'done' : done ? 'on' : 'wait'}>{finished ? <><Check size={11} aria-hidden="true" />{tr('تم النهارده')}</> : done ? `${number(done)} ${tr('النهارده')}` : tr('لسه ما بدأتش')}</span>
                </div>
                <Meter value={done} total={item.repeat} title={`${tr('تقدّم')} ${short(item.text)}`} />
              </div>
              <div className="ak-mineacts">
                <button type="button" className="ak-mineact" onClick={() => askDelete(item)} aria-label={`${tr('حذف')} ${short(item.text)}`}><Trash2 size={15} aria-hidden="true" /></button>
                <button type="button" className="ak-mineact" onClick={() => openForm(item)} aria-label={`${tr('تعديل')} ${short(item.text)}`}><Pencil size={15} aria-hidden="true" /></button>
                <button type="button" className="ak-mineact ak-minecount" onClick={() => count(item.id)} disabled={finished} aria-label={`${tr('عدّ')} ${short(item.text)}`}><Plus size={18} aria-hidden="true" /></button>
              </div>
            </div>
            {open ? <article className="ak-minecard">
              <header><span>{tr('الذكر المفتوح')}</span><span className="ak-minestate"><i aria-hidden="true" />{finished ? tr('تم الذكر') : tr('قيد القراءة')}</span></header>
              <div className="ak-minephrase"><p>{item.text}</p></div>
              {item.note ? <p className="ak-minenotecard">{item.note}</p> : null}
              <div className="ak-minecountline">
                <div><span>{tr('التكرارات')}</span><span aria-live="polite"><b>{number(done)}</b> {tr('من')} {number(item.repeat)}</span></div>
                <Meter value={done} total={item.repeat} title={tr('تكرارات الذكر')} />
              </div>
              {finished
                ? <div className="ak-minedone" role="status"><Check size={18} aria-hidden="true" />{tr('تمّ العدّ')}</div>
                : <button type="button" className="ak-minepress" onClick={() => count(item.id)}><Plus size={20} aria-hidden="true" />{tr('احسب مرّة')}</button>}
              <div className="ak-mineguide">
                <span>{tr('اضغط بعد كل مرة تقول فيها الذكر')}</span>
                {done > 0 ? <button type="button" className="ak-mineundo" onClick={() => undo(item.id)} aria-label={tr('تراجع عن آخر عدّة')}><RotateCcw size={14} aria-hidden="true" /></button> : null}
              </div>
              <div className="ak-minefoot">
                <button type="button" onClick={() => openForm(item)}><Pencil size={13} aria-hidden="true" />{tr('تعديل الذكر')}</button>
                <button type="button" className="del" onClick={() => askDelete(item)}><Trash2 size={13} aria-hidden="true" />{tr('حذف')}</button>
              </div>
            </article> : null}
          </li>
        })}
      </ul>}
    </section>
    {draft ? <div className="ak-sheetwrap" role="dialog" aria-modal="true" aria-labelledby="ak-sheet-title" onClick={() => setDraft(null)}>
      <form className="ak-sheet" onSubmit={save} onClick={(event) => event.stopPropagation()}>
        <span className="ak-grab" aria-hidden="true" />
        <header>
          <h2 id="ak-sheet-title">{draft.id ? tr('تعديل الذكر') : tr('ذكر جديد')}</h2>
          <button type="button" className="ak-sheetclose" onClick={() => setDraft(null)} aria-label={tr('إغلاق')}><X size={16} aria-hidden="true" /></button>
        </header>
        <label className="ak-field"><span>{tr('الذكر')}</span>
          <textarea rows={3} maxLength={1000} value={draft.text} onChange={(event) => setDraft({ ...draft, text: event.target.value })} placeholder={tr('اكتب الذكر هنا…')} required autoFocus />
        </label>
        <div className="ak-field"><span>{tr('عدد المرات')}</span>
          <div className="ak-chips">
            {[1, 33, 100].map((n) => <button key={n} type="button" data-on={!draft.custom && draft.repeat === n} onClick={() => setDraft({ ...draft, repeat: n, custom: false })}>{number(n)}</button>)}
            <button type="button" data-on={draft.custom} onClick={() => setDraft({ ...draft, custom: true })}>{tr('عدد تاني')}</button>
          </div>
          {draft.custom ? <input className="ak-number" type="number" min={1} max={MAX_REPEAT} inputMode="numeric" value={draft.repeat} onChange={(event) => setDraft({ ...draft, repeat: Number(event.target.value) })} aria-label={tr('عدد المرات')} /> : null}
        </div>
        <label className="ak-field"><span>{tr('ملاحظة')} <small>{tr('(اختياري)')}</small></span>
          <input value={draft.note} maxLength={120} onChange={(event) => setDraft({ ...draft, note: event.target.value })} placeholder={tr('وقت أو سبب بتقوله فيه')} />
        </label>
        <button type="submit" className="ak-save" disabled={!draft.text.trim()}><Check size={18} aria-hidden="true" />{tr('حفظ الذكر')}</button>
        <button type="button" className="ak-cancel" onClick={() => setDraft(null)}>{tr('إلغاء')}</button>
        {draft.id ? <button type="button" className="ak-danger" onClick={() => { const item = state.items.find((entry) => entry.id === draft.id); if (item) askDelete(item) }}><Trash2 size={14} aria-hidden="true" />{tr('حذف الذكر')}</button> : null}
      </form>
    </div> : null}
  </>
}
