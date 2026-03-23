import { useToastStore } from '../store/toastStore'

export default function Toast() {
  const { toast, dismiss } = useToastStore()

  if (!toast) return null

  return (
    <div className="fixed bottom-20 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
      <div className="bg-zinc-800 dark:bg-zinc-700 text-white rounded-2xl px-4 py-3 flex items-center gap-3 shadow-lg pointer-events-auto max-w-sm w-full">
        <span className="flex-1 text-sm font-medium">{toast.message}</span>
        {toast.onUndo && (
          <button
            onClick={() => { toast.onUndo!(); dismiss() }}
            className="text-primary font-semibold text-sm shrink-0"
          >
            Undo
          </button>
        )}
      </div>
    </div>
  )
}
