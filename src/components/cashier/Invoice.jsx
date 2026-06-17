import { useRef, useState, useEffect } from 'react'
import { format } from 'date-fns'
import { Printer, X, Share2, Loader } from 'lucide-react'
import { getUnitShort } from '../../lib/units'
import QRCode from 'qrcode'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`

export default function Invoice({ sale, items, onClose }) {
  const invoiceRef = useRef(null)
  const [sharing, setSharing] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState('')

  useEffect(() => {
    if (!sale?.id) return
    const text = `فاتورة: ${sale.id.slice(0, 8).toUpperCase()} | ${sale.customer_name || 'زبون عابر'} | ${Number(sale.total_price).toFixed(2)} ج.م`
    QRCode.toDataURL(text, { width: 96, margin: 1, color: { dark: '#1e293b', light: '#ffffff' } })
      .then(setQrDataUrl)
      .catch(() => {})
  }, [sale])

  if (!sale) return null

  const handlePrint = () => window.print()

  async function handleShare() {
    if (!invoiceRef.current) return
    setSharing(true)
    try {
      const html2canvas = (await import('html2canvas')).default
      const canvas = await html2canvas(invoiceRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      })
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png', 1.0))
      const fileName = `فاتورة-${sale.id.slice(0, 8).toUpperCase()}.png`
      const file = new File([blob], fileName, { type: 'image/png' })

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `فاتورة — ${sale.customer_name || 'زبون عابر'}` })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = fileName
        document.body.appendChild(a); a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
        setTimeout(() => window.open('https://web.whatsapp.com', '_blank'), 500)
      }
    } catch (err) {
      if (err.name !== 'AbortError') window.print()
    } finally {
      setSharing(false)
    }
  }

  const invoiceDate = sale.created_at
    ? format(new Date(sale.created_at), 'yyyy/MM/dd HH:mm')
    : format(new Date(), 'yyyy/MM/dd HH:mm')

  const totalPrice    = Number(sale.total_price ?? 0)
  const prevBalance   = Number(sale.previous_balance ?? 0)
  const amountPaid    = Number(sale.amount_paid ?? 0)
  const totalDue      = totalPrice + prevBalance
  const remaining     = totalDue - amountPaid
  const hasCustomer   = sale.customer_name && sale.customer_name !== 'زبون عابر'
  const showBalance   = hasCustomer && (prevBalance !== 0 || amountPaid !== 0)

  const S = {
    // Inline styles for printable area
    root:   { fontFamily: "'Cairo', system-ui, sans-serif", background: '#fff', padding: '20px', maxWidth: '320px', margin: '0 auto', direction: 'rtl' },
    title:  { textAlign: 'center', marginBottom: '16px' },
    h1:     { fontSize: '20px', fontWeight: '800', color: '#1e293b', margin: 0 },
    sub:    { fontSize: '12px', color: '#64748b', margin: '2px 0 0' },
    divider: { borderTop: '2px dashed #e2e8f0', margin: '12px 0' },
    thinDivider: { borderTop: '1px dashed #e2e8f0', margin: '8px 0' },
    infoRow: { display: 'flex', justifyContent: 'space-between', fontSize: '12px', margin: '4px 0' },
    label:  { color: '#94a3b8' },
    value:  { fontWeight: '700', color: '#1e293b' },
    th:     { textAlign: 'right', paddingBottom: '6px', fontWeight: '700', color: '#64748b', fontSize: '11px' },
    td:     { padding: '5px 0', fontSize: '11px', verticalAlign: 'top' },
    totalRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0' },
    footer: { textAlign: 'center', marginTop: '16px', paddingTop: '12px', borderTop: '2px dashed #e2e8f0', color: '#94a3b8', fontSize: '11px' },
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm max-h-[95vh] flex flex-col">

        {/* رأس المودال */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 print:hidden">
          <button onClick={onClose} className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100 transition-colors">
            <X size={18} />
          </button>
          <h2 className="text-base font-bold text-gray-900">الفاتورة</h2>
        </div>

        {/* محتوى الفاتورة */}
        <div className="overflow-y-auto flex-1 p-2">
          <div id="invoice-print" ref={invoiceRef} style={S.root}>

            {/* رأس الفاتورة */}
            <div style={S.title}>
              <div style={S.h1}>🏪 محل الستائر</div>
              <div style={S.sub}>فاتورة مبيعات</div>
              <div style={{ ...S.divider, marginTop: '10px' }} />
              <div style={{ fontFamily: 'monospace', fontSize: '11px', color: '#94a3b8' }}>
                #{sale.id?.slice(0, 8).toUpperCase()}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{invoiceDate}</div>
            </div>

            {/* بيانات العميل والبائع */}
            <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '10px', marginBottom: '12px' }}>
              <div style={S.infoRow}>
                <span style={S.value}>{sale.customer_name || 'زبون عابر'}</span>
                <span style={S.label}>العميل</span>
              </div>
              <div style={S.infoRow}>
                <span style={S.value}>{sale.created_by}</span>
                <span style={S.label}>البائع</span>
              </div>
            </div>

            {/* بنود الفاتورة */}
            <div style={{ borderTop: '1px dashed #e2e8f0', paddingTop: '10px', marginBottom: '10px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ ...S.th, textAlign: 'right' }}>الصنف</th>
                    <th style={{ ...S.th, textAlign: 'center' }}>الكمية</th>
                    <th style={{ ...S.th, textAlign: 'left' }}>السعر</th>
                    <th style={{ ...S.th, textAlign: 'left' }}>الإجمالي</th>
                  </tr>
                </thead>
                <tbody>
                  {(items ?? []).map((item, i) => {
                    const unitShort = getUnitShort(item.products ?? item)
                    const qty = Number(item.quantity)
                    const lineTotal = Number(item.price) * qty
                    const isCont = item.products?.unit_type === 'meter' || item.products?.unit_type === 'kg'
                    return (
                      <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ ...S.td, textAlign: 'right', fontWeight: '600', color: '#1e293b', maxWidth: '100px' }}>
                          {item.products?.name ?? item.name}
                        </td>
                        <td style={{ ...S.td, textAlign: 'center', color: '#475569' }}>
                          {isCont ? qty.toFixed(2) : qty} {unitShort}
                        </td>
                        <td style={{ ...S.td, textAlign: 'left', color: '#475569' }}>{fmt(item.price)}</td>
                        <td style={{ ...S.td, textAlign: 'left', fontWeight: '700', color: '#1e293b' }}>{fmt(lineTotal)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* ملخص المبالغ */}
            <div style={{ borderTop: '2px solid #1e293b', paddingTop: '10px' }}>
              {showBalance ? (
                <>
                  <div style={S.totalRow}>
                    <span style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>{fmt(totalPrice)}</span>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>إجمالي الفاتورة</span>
                  </div>
                  {prevBalance !== 0 && (
                    <div style={S.totalRow}>
                      <span style={{ fontSize: '13px', fontWeight: '700', color: '#dc2626' }}>+ {fmt(prevBalance)}</span>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>رصيد سابق</span>
                    </div>
                  )}
                  {amountPaid > 0 && (
                    <div style={S.totalRow}>
                      <span style={{ fontSize: '13px', fontWeight: '700', color: '#16a34a' }}>- {fmt(amountPaid)}</span>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>مدفوع الآن</span>
                    </div>
                  )}
                  <div style={{ borderTop: '1px dashed #e2e8f0', marginTop: '6px', paddingTop: '8px' }}>
                    <div style={S.totalRow}>
                      <span style={{ fontSize: '20px', fontWeight: '800', color: remaining > 0 ? '#dc2626' : '#16a34a' }}>
                        {fmt(Math.abs(remaining))}
                      </span>
                      <span style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b' }}>
                        {remaining > 0 ? 'المتبقي' : 'رصيد دائن'}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div style={S.totalRow}>
                  <span style={{ fontSize: '22px', fontWeight: '800', color: '#4f46e5' }}>{fmt(totalPrice)}</span>
                  <span style={{ fontSize: '16px', fontWeight: '800', color: '#1e293b' }}>الإجمالي</span>
                </div>
              )}
            </div>

            {/* QR Code */}
            {qrDataUrl && (
              <div style={{ textAlign: 'center', marginTop: '14px' }}>
                <img src={qrDataUrl} alt="QR" style={{ width: '80px', height: '80px', margin: '0 auto', display: 'block' }} />
                <div style={{ fontSize: '9px', color: '#cbd5e1', marginTop: '2px' }}>امسح للتحقق</div>
              </div>
            )}

            {/* ذيل الفاتورة */}
            <div style={S.footer}>
              <div style={{ fontSize: '15px', marginBottom: '3px' }}>شكراً لتسوقكم معنا 🙏</div>
              <div>يرجى الاحتفاظ بهذه الفاتورة</div>
            </div>
          </div>
        </div>

        {/* أزرار الإجراءات */}
        <div className="p-4 border-t border-gray-100 grid grid-cols-3 gap-2 print:hidden">
          <button onClick={onClose} className="btn-secondary text-sm py-2.5">إغلاق</button>
          <button onClick={handlePrint} className="btn-secondary text-sm py-2.5 flex items-center justify-center gap-1.5">
            <Printer size={14} /> طباعة
          </button>
          <button onClick={handleShare} disabled={sharing}
            className="btn-success text-sm py-2.5 flex items-center justify-center gap-1.5 font-bold">
            {sharing
              ? <Loader size={14} className="animate-spin" />
              : <><Share2 size={14} /> واتساب</>}
          </button>
        </div>
      </div>
    </div>
  )
}
