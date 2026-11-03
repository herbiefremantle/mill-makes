import { useStore } from '../lib/store.jsx'
import { Icon } from './ui.jsx'

const SIDE = 10 // minimum gap each side of the fridge
const ABOVE = 50 // minimum clear space above it
const FIELDS = [
  ['w', 'Width'],
  ['h', 'Height'],
  ['d', 'Depth'],
]

/**
 * Lets the builder enter their real fridge size and checks it against the bay.
 * Saved on this device with the rest of their progress.
 */
export default function FridgeCheck({ project, dims, dark = false }) {
  const { state, setFridge, setDims } = useStore()
  const f = (state.fridge || {})[project.id] || {}
  const info = project.fridgeInfo(dims)
  const set = (k, v) => setFridge(project.id, { ...f, [k]: v === '' ? '' : Math.max(0, Math.round(Number(v)) || 0) })
  const filled = FIELDS.every(([k]) => f[k] > 0)

  const needBay = f.w + 2 * SIDE
  const needClear = f.h + ABOVE
  const issues = []
  if (filled) {
    if (info.bay < needBay) issues.push(`The bay is ${info.bay}mm wide but needs at least ${needBay}mm (fridge ${f.w}mm + ${SIDE}mm each side).`)
    if (info.clearH < needClear) issues.push(`There’s ${info.clearH}mm under the top rails but the fridge needs ${needClear}mm (fridge ${f.h}mm + ${ABOVE}mm above).`)
    if (f.d > info.frameDepth) issues.push(`At ${f.d}mm deep the fridge sticks out ${f.d - info.frameDepth}mm past the front legs. Make the bar deeper, or pull it out from the wall and keep the back open.`)
  }

  // Suggested sizes that clear this fridge, kept within the project's limits
  const [bMin, bMax] = project.limits.fridgeBay
  const [hMin, hMax] = project.limits.fridgeHeight
  const fixBay = Math.min(bMax, Math.max(bMin, Math.ceil(needBay / 10) * 10))
  const fixH = Math.min(hMax, Math.max(hMin, Math.ceil(f.h / 10) * 10))
  const fixable = filled && issues.length > 0 && fixBay >= needBay && fixH >= f.h
  const tooBig = filled && (needBay > bMax || f.h > hMax)

  const card = dark ? 'bg-white/8 border-white/15 text-[#f6efe4]' : 'bg-paper border-line'
  const input = dark ? 'bg-white/10 border-white/20 text-white' : 'bg-card border-line'
  return (
    <div className={`mt-4 rounded-xl border p-4 ${card}`}>
      <p className="text-[0.68rem] uppercase tracking-[0.14em] font-semibold text-rust">Your fridge (mm)</p>
      <div className="grid grid-cols-3 gap-2 mt-2">
        {FIELDS.map(([k, label]) => (
          <label key={k} className="text-xs font-semibold">
            {label}
            <input
              inputMode="numeric"
              value={f[k] ?? ''}
              placeholder={k === 'w' ? '590' : k === 'h' ? '850' : '560'}
              onChange={(e) => set(k, e.target.value)}
              className={`mt-1 w-full rounded-lg border px-2 py-2 text-base tabular-nums ${input}`}
            />
          </label>
        ))}
      </div>
      <p className="text-xs mt-3 opacity-75">
        Bay now: {info.bay}mm wide, {info.clearH}mm clear under the rails, {info.frameDepth}mm deep to the front of the legs.
      </p>
      {!filled && <p className="text-sm mt-3">Enter all three measurements to check the fit.</p>}
      {filled && issues.length === 0 && (
        <p className="text-sm mt-3 font-semibold text-moss flex items-center gap-2">
          <Icon name="check" className="w-4 h-4" strokeWidth={2.5} /> It fits, with the gaps it needs. Still check the fridge manual for its own ventilation gaps.
        </p>
      )}
      {issues.length > 0 && (
        <div className="mt-3 rounded-lg bg-[#fbeee4] border border-[#eccab3] text-[#7a3516] p-3 text-sm space-y-1.5">
          {issues.map((t) => (
            <p key={t} className="flex gap-2"><Icon name="warn" className="w-4 h-4 flex-none mt-0.5" /> {t}</p>
          ))}
          {fixable && (
            <button
              onClick={() => setDims(project.id, { ...dims, fridgeBay: Math.max(dims.fridgeBay, fixBay), fridgeHeight: Math.max(dims.fridgeHeight, fixH) })}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-ink text-paper px-3.5 py-2 text-xs font-semibold"
            >
              Resize the bar to fit this fridge
            </button>
          )}
          {tooBig && <p className="font-semibold">This fridge is bigger than the bar is designed for. Choose a smaller undercounter fridge.</p>}
        </div>
      )}
    </div>
  )
}
