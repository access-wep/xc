'use client'

import Link from 'next/link'
import { ArrowRight, Check, ChevronLeft, ChevronUp, Grid2X2, Info, Moon, Plus, RotateCcw, Search, Sun } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { dateKey, useStoredState } from '@/lib/spiritualityStore'
import { chapters, sections, type Chapter, type Dhikr } from './adhkar-data'
import MyAdhkar from './my-adhkar'
import './adhkar.css'
import { useTr } from '@/contexts/LanguageContext'

type Counts = Record<string, Record<string, number>>
const digits = {
  format: (value: number) =>
    new Intl.NumberFormat(
      typeof document !== 'undefined' && document.documentElement.lang === 'en'
        ? 'en-US'
        : 'ar-EG-u-nu-arab'
    ).format(value),
}
const number = (n: number) => digits.format(n)
const ratio = (n: number, total: number) => `${number(n)} ${typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'of' : 'من'} ${number(total)}`
const groupIcons = [Sun, Moon, Grid2X2]
const searchKey = (s: string) => s.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').trim().toLowerCase()
const target = (item: Dhikr) => item.repeat ?? 1
const sourceUrl = (id: number) => `https://sunnah.com/hisn:${id}`

function Meter({ value, total, title, wide = false }: { value: number; total: number; title: string; wide?: boolean }) {
  const slots = Math.max(1, Math.min(total, wide ? 33 : 24))
  const filled = total > 0 ? Math.floor((value / total) * slots) : 0
  return <div className="ak-meter" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}>
    {Array.from({length: slots}, (_, i) => <i key={i} data-filled={i < filled} />)}
  </div>
}

export default function AdhkarPage() {
  const tr = useTr()
  const [counts, setCounts, ready] = useStoredState<Counts>('adhkar', {})
  const [day, setDay] = useState('')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<string[]>([])
  const [selection, setSelection] = useState<{chapterId: string; itemId: string; inline: boolean} | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const openItem = useRef<HTMLElement>(null)
  const lastCategory = useRef('')
  const focusCatalog = useRef(false)
  useEffect(() => {
    const syncDay = () => setDay(dateKey())
    syncDay()
    const timer = window.setInterval(syncDay, 30000)
    window.addEventListener('focus', syncDay)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', syncDay) }
  }, [])
  useEffect(() => {
    if (!selection) {
      if (focusCatalog.current) {
        focusCatalog.current = false
        const row = document.getElementById(`ak-category-${lastCategory.current}`)
        ;(row ?? title.current)?.focus()
      }
      return
    }
    if (selection.inline) {
      openItem.current?.scrollIntoView({block: 'nearest'})
      openItem.current?.focus({preventScroll: true})
    } else {
      window.scrollTo({top: 0})
      title.current?.focus({preventScroll:true})
    }
  }, [selection])
  const chapter = chapters.find((entry) => entry.id === selection?.chapterId)
  const idx = chapter && selection ? chapter.items.findIndex(item => item.id === selection.itemId) : -1
  const item = chapter?.items[idx]
  const next = chapter?.items[idx + 1]
  const bucket = (key: string, dayKey: string) => `${dayKey}-${key}`
  const amount = (entry: Chapter, dhikr: Dhikr) => Math.min(target(dhikr), Math.max(0, counts?.[bucket(entry.id, day)]?.[dhikr.id] || 0))
  const doneCount = (entry: Chapter) => entry.items.filter(dhikr => amount(entry, dhikr) >= target(dhikr)).length
  const current = chapter && item ? amount(chapter, item) : 0
  const finished = !!item && current >= target(item)
  const matched = useMemo(() => {
    const words = searchKey(query).split(/\s+/).filter(Boolean)
    if (!words.length) return null
    return new Set(chapters.filter(entry => {
      const value = searchKey([entry.title, sections.find(s => s.id === entry.section)?.name ?? '', ...entry.items.map(dhikr => dhikr.text)].join(' '))
      return words.every(word => value.includes(word))
    }).map(entry => entry.id))
  }, [query])
  function openChapter(entry: Chapter) {
    lastCategory.current = entry.id
    setSelection({chapterId: entry.id, itemId: (entry.items.find(dhikr => amount(entry, dhikr) < target(dhikr)) ?? entry.items[0]).id, inline: false})
  }
  function closeChapter() {
    focusCatalog.current = true
    setSelection(null)
  }
  function count() {
    if (!ready || !chapter || !item) return
    const date = dateKey()
    setDay(date)
    const key = bucket(chapter.id, date)
    setCounts(prev => {
      const old = prev?.[key] ?? {}
      const n = old[item.id] ?? 0
      return n >= target(item) ? prev : {...prev, [key]: {...old, [item.id]: n + 1}}
    })
  }
  function undoOne() {
    if (!chapter || !item || !ready) return
    const key = bucket(chapter.id, dateKey())
    setCounts(prev => {
      const old = prev?.[key] ?? {}
      return !old[item.id] ? prev : {...prev, [key]: {...old, [item.id]: old[item.id] - 1}}
    })
  }
  function advance() {
    if (!finished || !chapter) return
    if (next) setSelection({chapterId: chapter.id, itemId: next.id, inline: selection?.inline ?? false})
    else closeChapter()
  }
  function resetChapter() {
    if (!chapter || !ready || !window.confirm(`${tr('تصفّر تقدّم اليوم في')} ${chapter.title}?`)) return
    const key = bucket(chapter.id, dateKey())
    setCounts(prev => { const copy = {...prev}; delete copy[key]; return copy })
    setSelection({chapterId: chapter.id, itemId: chapter.items[0].id, inline: selection?.inline ?? false})
  }
  const heading = (text: string) => <h1 ref={title} tabIndex={-1}>{text}</h1>
  const art = <svg className="ak-art" width="136" height="124" viewBox="0 0 136 124" fill="none" aria-hidden="true"><circle cx="67" cy="61" r="50" stroke="#356282" strokeDasharray="2 5"/><circle cx="67" cy="61" r="36" stroke="#386897"/><circle cx="67" cy="61" r="25" stroke="#345779"/><path d="M67 19v84M25 61h84" stroke="#5b95bf" opacity=".4"/><path d="m67 39 8 14 14 8-14 8-8 14-8-14-14-8 14-8Z" fill="#163b67" stroke="#85dcff"/><circle cx="67" cy="61" r="4" fill="#a5f3fc"/><path d="M17 20v-7h7m87 0h7v7m0 82v7h-7m-87 0h-7v-7" stroke="#5ba7de"/><circle cx="99" cy="81" r="2" fill="#67e8f9"/><circle cx="35" cy="41" r="2" fill="#67e8f9"/></svg>

  if (!chapter || !item || !selection) return <div id="fekrto-adhkar" dir="rtl">
    <div className="ak-top"><Link href="/dashboard/spirituality" className="ak-back"><ArrowRight size={17} />{tr('الروحانيات')}</Link></div>
    <header className="ak-hero">{art}<div><span>{tr('دليل الأذكار')}</span>{heading(tr('الأذكار'))}<p>{tr('ابحث عن أذكارك وتابع تقدّمك')}</p></div></header>
    <label className="ak-search"><Search size={18} aria-hidden="true" /><input type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label={tr('ابحث عن ذكر أو دعاء')} placeholder={tr('ابحث عن ذكر أو دعاء')} /></label>
    {sections.map((section, i) => {
      const Icon = groupIcons[i]
      const entries = chapters.filter(entry => entry.section === section.id && (!matched || matched.has(entry.id)))
      if (!entries.length) return null
      const show = !!matched || expanded.includes(section.id)
      return <section className="ak-section" key={section.id} aria-labelledby={`ak-${section.id}`}>
        <header className="ak-sectionhead"><h2 id={`ak-${section.id}`}><span><Icon size={16}/></span>{section.name}</h2>
          {entries.length > 2 && !matched && <button type="button" className="ak-textbutton" aria-expanded={show} aria-controls={`ak-items-${section.id}`} onClick={() => setExpanded(old => show ? old.filter(id => id !== section.id) : [...old, section.id])}>{show ? tr('عرض أقل') : tr('عرض الكل')}{show ? <ChevronUp size={14} /> : <ChevronLeft size={14}/>}</button>}</header>
        <div id={`ak-items-${section.id}`}>{(show ? entries : entries.slice(0, 2)).map(entry => {
          const done = doneCount(entry)
          const showMeter = i === 0 || done > 0
          return <button type="button" className="ak-row" key={entry.id} id={`ak-category-${entry.id}`} onClick={() => openChapter(entry)}>
            <span className="ak-rowtop"><strong>{entry.title}</strong>{showMeter ? <span className="ak-pill" data-muted={!done}>{ratio(done, entry.items.length)}</span> : <ChevronLeft size={16} aria-hidden="true"/>}</span>
            {showMeter && <Meter value={done} total={entry.items.length} title={`${tr('تقدّم')} ${entry.title}`} />}
          </button>
        })}</div>
      </section>
    })}
    {matched?.size === 0 && <p className="ak-empty" role="status">{tr('مفيش أذكار مطابقة للبحث.')}</p>}
    <MyAdhkar />
  </div>

  const inline = selection.inline
  const textBlock = <article className="ak-reading" data-inline={inline} data-finished={finished} ref={openItem} tabIndex={-1}>
    <header className="ak-readinghead"><span>{inline ? tr('الذكر المفتوح') : `${tr('الذكر')} ${ratio(idx + 1, chapter.items.length)}`}</span><span className="ak-state">{finished ? <Check size={14} /> : <i />} {finished ? tr('تم الذكر') : tr('قيد القراءة')}</span></header>
    <div className="ak-phrase" data-long={item.text.length > 55}><p>{item.text}</p></div>
    {item.note && <p className="ak-note">{item.note}</p>}
    {item.repeat !== undefined ? <div className="ak-count"><div><span>{tr('التكرارات')}</span><span aria-live="polite" aria-atomic="true"><b>{number(current)}</b> {tr('من')} {number(item.repeat)}</span></div><Meter value={current} total={item.repeat} title={tr('تكرارات الذكر')} wide /></div> : null}
    <div className="ak-action">
      {finished ? <div className="ak-done" role="status"><Check size={20}/>{item.repeat === undefined ? tr('تم الذكر') : tr('تمّ العدّ')}</div> : <button type="button" className="ak-press" onClick={count} disabled={!ready}>{item.repeat === undefined ? <Check size={20}/> : <Plus size={22}/>} {item.repeat === undefined ? tr('تم الذكر') : tr('احسب مرّة')}</button>}
      <div className="ak-guide"><span>{finished ? (next ? tr('تقدر تكمّل للذكر اللي بعده') : tr('ده آخر ذكر في المجموعة')) : item.repeat === undefined ? tr('اضغط لما تخلص قراءة الذكر') : tr('اضغط بعد كل مرة تقول فيها الذكر')}</span>{current > 0 && <button type="button" className="ak-undo" onClick={undoOne} aria-label={item.repeat === undefined ? tr('إلغاء تم الذكر') : tr('تراجع عن آخر عدّة')} title={tr('تراجع')}><RotateCcw size={15}/></button>}</div>
    </div>
  </article>
  const done = doneCount(chapter)
  return <div id="fekrto-adhkar" className="ak-withdock" dir="rtl">
    <div className="ak-top"><button className="ak-back" onClick={closeChapter} type="button"><ArrowRight size={17}/>{chapter.title}</button><button type="button" onClick={() => setSelection({...selection, inline: !inline})} className="ak-tag" aria-label={inline ? tr('افتح عرض القراءة') : tr('افتح قائمة الأذكار')}><i />{inline ? tr('قراءة') : tr('القائمة')}</button></div>
    <header className={`ak-readhero ${inline ? 'ak-inlinehero' : ''}`}><span>{inline ? tr('مجموعة الأذكار') : chapter.title}</span>{heading(chapter.id === 'after-prayer' && item.source === 69 ? 'التسبيح بعد الصلاة' : chapter.title)}</header>
    <section className="ak-overall"><div><span>{tr('تقدّم المجموعة')}</span><strong aria-live="polite">{ratio(done, chapter.items.length)} {tr('أذكار')}</strong></div><Meter value={done} total={chapter.items.length} title={tr('تقدّم المجموعة')} /></section>
    {inline ? <div className="ak-readlist"><div className="ak-readlisttitle">{tr('الأذكار في المجموعة ')}<span>{number(chapter.items.length)} أذكار</span></div>{chapter.items.map((entry, j) => {
      if (entry.id === item.id) return <div key={entry.id}>{textBlock}</div>
      const n = amount(chapter, entry), complete = n >= target(entry)
      return <button type="button" className="ak-readrow" key={entry.id} onClick={() => setSelection({...selection, itemId: entry.id})}><span className="ak-index" data-done={complete}>{complete ? <Check size={18}/> : number(j + 1)}</span><span className="ak-readrowtext"><strong>{entry.text}</strong><small>{complete ? tr('تم الذكر') : n > 0 ? tr('قيد القراءة') : tr('لسه ما بدأش')}</small></span>{entry.repeat !== undefined && <span className="ak-rowcount">{ratio(n, entry.repeat)}</span>}<ChevronLeft size={15} /></button>
    })}</div> : textBlock}
    <div className="ak-sourcebar"><a className="ak-source" href={sourceUrl(item.source)} target="_blank" rel="noreferrer"><Info size={14} />{tr('المصدر')}: حصن المسلم، {number(item.source)}</a><button type="button" className="ak-reset" onClick={resetChapter} disabled={!ready}><RotateCcw size={14} />{tr('صفّر تقدّم اليوم')}</button></div>
    <footer className="ak-dock"><div><span>{inline && !finished ? 'قيد القراءة' : next ? 'الذكر التالي' : 'نهاية المجموعة'}</span><strong>{inline && !finished ? item.text : next?.text ?? chapter.title}</strong></div><button type="button" className="ak-next" data-ready={finished} disabled={!finished && !inline} onClick={() => { if (inline && !finished) { openItem.current?.scrollIntoView({block: 'center'}); openItem.current?.focus({preventScroll:true}) } else advance() }}>{inline && !finished ? <>{tr('اذهب للذكر ')}<ChevronUp size={16}/></> : <>{next ? 'التالي' : 'رجوع للقائمة'} <ChevronLeft size={17}/></>}</button></footer>
  </div>
}
