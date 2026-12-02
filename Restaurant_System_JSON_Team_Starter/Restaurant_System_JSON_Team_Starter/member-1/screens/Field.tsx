export default function Field({ label, name, type = 'text', value, required = true, min, max, minLength, maxLength, pattern }: {
  label: string; name: string; type?: string; value?: string | number; required?: boolean; min?: number; max?: number; minLength?: number; maxLength?: number; pattern?: string;
}) {
  return <label>{label}<input className="field" name={name} type={type} defaultValue={value} required={required} min={min} max={max} minLength={minLength} maxLength={maxLength} pattern={pattern} /></label>;
}
