export default function Toasts({ toasts }) {
  return (
    <div className="toast-stack" id="toastStack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div className={`toast${t.leaving ? ' leaving' : ''}`} key={t.id}>
          <span className="toast-icon"><svg className="ic"><use href="#i-check" /></svg></span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
