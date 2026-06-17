import Modal from './Modal'

export default function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'حذف', danger = true }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-gray-600 text-sm mb-6 text-right">{message}</p>
      <div className="flex justify-start gap-3">
        <button onClick={() => { onConfirm(); onClose() }} className={danger ? 'btn-danger' : 'btn-primary'}>
          {confirmLabel}
        </button>
        <button onClick={onClose} className="btn-secondary">إلغاء</button>
      </div>
    </Modal>
  )
}
