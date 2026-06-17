// وحدات القياس — دوال مساعدة مشتركة

export const UNIT_OPTIONS = [
  { value: 'piece',  label: 'قطعة',  short: 'ق', desc: 'ستائر، بكرات، إكسسوارات', step: '1',   decimal: false },
  { value: 'meter',  label: 'متر',   short: 'م', desc: 'أقمشة، مواسير، قضبان',    step: '0.1', decimal: true  },
  { value: 'kg',     label: 'كيلو',  short: 'ك', desc: 'بضائع تُوزن بالكيلو',      step: '0.1', decimal: true  },
  { value: 'custom', label: 'مخصص', short: '—', desc: 'علبة، كرتون، رول...',      step: '1',   decimal: false },
]

export function getUnitLabel(product) {
  if (!product) return 'قطعة'
  if (product.unit_type === 'meter')  return 'متر'
  if (product.unit_type === 'kg')     return 'كيلو'
  if (product.unit_type === 'custom') return product.unit_label || 'وحدة'
  return 'قطعة'
}

export function getUnitShort(product) {
  if (!product) return 'ق'
  if (product.unit_type === 'meter')  return 'م'
  if (product.unit_type === 'kg')     return 'ك'
  if (product.unit_type === 'custom') return (product.unit_label || 'و').slice(0, 2)
  return 'ق'
}

export function isContinuousUnit(product) {
  return product?.unit_type === 'meter' || product?.unit_type === 'kg'
}

export function formatQty(qty, product) {
  const n = Number(qty ?? 0)
  return isContinuousUnit(product) ? n.toFixed(2) : n.toFixed(0)
}

export function getUnitStep(product) {
  return isContinuousUnit(product) ? '0.1' : '1'
}
