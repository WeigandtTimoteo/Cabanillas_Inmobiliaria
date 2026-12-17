import { Reorder, useDragControls } from "motion/react";
import { label, btn, btnPrimary, btnDanger } from "./styles";

export function Field({ label: text, error, children }) {
  return (
    <div className="flex flex-col gap-2">
      <label style={label} className="uppercase">{text}</label>
      {children}
      {error && <p className="text-red-400 text-xs">{error}</p>}
    </div>
  );
}

// Fila ordenable. Solo arrastra desde el asa (⋮⋮): así el celular puede seguir haciendo scroll.
export function ReorderRow({ value, onDragEnd, className, children }) {
  const controls = useDragControls();
  const startDrag = (e) => controls.start(e);
  return (
    <Reorder.Item value={value} dragListener={false} dragControls={controls} onDragEnd={onDragEnd} className={className}>
      {children(startDrag)}
    </Reorder.Item>
  );
}

export function Handle({ startDrag, label: text }) {
  return (
    <button
      type="button"
      aria-label={`Arrastrar ${text}`}
      onPointerDown={startDrag}
      style={{ touchAction: "none" }}
      className="w-10 h-10 flex items-center justify-center border border-white/20 text-neutral-400 cursor-grab active:cursor-grabbing select-none"
    >
      ⋮⋮
    </button>
  );
}

export function MoveButtons({ onUp, onDown, disableUp, disableDown, label: text }) {
  const b =
    "w-10 h-10 flex items-center justify-center border border-white/20 hover:bg-white hover:text-black transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white";
  return (
    <div className="flex flex-col gap-1">
      <button type="button" aria-label={`Subir ${text}`} onClick={onUp} disabled={disableUp} className={b}>▲</button>
      <button type="button" aria-label={`Bajar ${text}`} onClick={onDown} disabled={disableDown} className={b}>▼</button>
    </div>
  );
}

export function Badge({ on, onText, offText, warn, text }) {
  const content = text || (on ? onText : offText || onText);
  const style = warn ? "border-amber-400/60 text-amber-300" : on ? "border-white/60 text-white" : "border-white/20 text-neutral-400";
  return <span className={`text-[0.7rem] uppercase tracking-widest border px-2 py-0.5 ${style}`}>{content}</span>;
}

// Diálogo de confirmación propio (funciona bien en celular, a diferencia de window.confirm).
export function ConfirmDialog({ title, message, confirmLabel = "Confirmar", cancelLabel = "Cancelar", danger, onConfirm, onCancel }) {
  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <div className="w-full max-w-md bg-neutral-950 border border-white/15 p-6 sm:p-8">
        <h2 id="confirm-title" style={{ fontFamily: "Lora, serif", fontSize: "1.5rem" }}>{title}</h2>
        {message && <p className="text-neutral-300 text-sm mt-3 leading-relaxed">{message}</p>}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-8">
          <button type="button" autoFocus onClick={onCancel} className={btn}>{cancelLabel}</button>
          <button type="button" onClick={onConfirm} className={danger ? btnDanger : btnPrimary}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
