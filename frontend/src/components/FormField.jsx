/**
 * Campo de formulario reutilizable: etiqueta + input + mensaje de error.
 *
 * Accesibilidad:
 * - <label htmlFor> asocia la etiqueta con el input (al hacer clic en la
 *   etiqueta se enfoca el campo, y los lectores de pantalla la leen).
 * - aria-invalid y aria-describedby indican que el campo tiene un error
 *   y cuál es el texto que lo describe.
 */
function FormField({ id, label, error, hint, ...inputProps }) {
  const idError = `${id}-error`;
  const idAyuda = `${id}-ayuda`;
  const describedBy = [error && idError, hint && idAyuda].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`campo${error ? ' campo--error' : ''}`}>
      <label htmlFor={id} className="campo__etiqueta">
        {label}
      </label>
      <input
        id={id}
        className="campo__input"
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {hint && !error && (
        <span id={idAyuda} className="campo__ayuda">
          {hint}
        </span>
      )}
      {error && (
        <span id={idError} className="campo__mensaje-error">
          {error}
        </span>
      )}
    </div>
  );
}

export default FormField;
