import React, { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface BaseFieldProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

type InputProps = BaseFieldProps & React.InputHTMLAttributes<HTMLInputElement>;
type TextareaProps = BaseFieldProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>;
type SelectProps = BaseFieldProps & React.SelectHTMLAttributes<HTMLSelectElement>;

const BASE_INPUT_CLASS =
  'w-full min-h-[42px] rounded-[10px] border bg-white px-3.5 py-2.5 text-sm text-[#16261F] placeholder:text-[#5A6860]/75 transition-colors duration-150 focus:border-[#2D5241] focus:ring-2 focus:ring-[#2D5241]/20 focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F3F5F8] disabled:text-[#585E69]';

export function InputField({ label, error, hint, required, id, type, className = '', ...rest }: InputProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const isPassword = type === 'password';
  const [showPassword, setShowPassword] = useState(false);

  const describedBy = [error ? errId : null, hint && !error ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-[13px] font-bold text-[#16261F]">
        {label}
        {required && (
          <span className="ml-1 text-[#C03D31]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          type={isPassword ? (showPassword ? 'text' : 'password') : type}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`${BASE_INPUT_CLASS} ${isPassword ? 'pr-11' : ''} ${
            error ? 'border-[#C03D31] bg-[#FEF2F2]/30' : 'border-[#E1E7DF]'
          } ${className}`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Sembunyikan teks sandi' : 'Tampilkan teks sandi'}
            title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            aria-pressed={showPassword}
            className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#5A6860] transition-colors hover:bg-[#FAF7F2] hover:text-[#16261F]"
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={hintId} className="text-xs leading-relaxed text-[#5A6860]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="text-xs font-medium text-[#C03D31]">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextareaField({ label, error, hint, required, id, className = '', rows = 3, ...rest }: TextareaProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const describedBy = [error ? errId : null, hint && !error ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-[13px] font-bold text-[#16261F]">
        {label}
        {required && (
          <span className="ml-1 text-[#C03D31]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${BASE_INPUT_CLASS} min-h-[88px] ${
          error ? 'border-[#C03D31] bg-[#FEF2F2]/30' : 'border-[#E1E7DF]'
        } ${className}`}
        {...rest}
      />
      {hint && !error && (
        <p id={hintId} className="text-xs leading-relaxed text-[#5A6860]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="text-xs font-medium text-[#C03D31]">
          {error}
        </p>
      )}
    </div>
  );
}

export function SelectField({ label, error, hint, required, id, className = '', children, ...rest }: SelectProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const describedBy = [error ? errId : null, hint && !error ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-[13px] font-bold text-[#16261F]">
        {label}
        {required && (
          <span className="ml-1 text-[#C03D31]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <select
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${BASE_INPUT_CLASS} ${error ? 'border-[#C03D31] bg-[#FEF2F2]/30' : 'border-[#E1E7DF]'} ${className}`}
        {...rest}
      >
        {children}
      </select>
      {hint && !error && (
        <p id={hintId} className="text-xs leading-relaxed text-[#5A6860]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="text-xs font-medium text-[#C03D31]">
          {error}
        </p>
      )}
    </div>
  );
}

export function DatePickerField({ label, error, hint, required, id, className = '', ...rest }: InputProps) {
  return (
    <InputField
      type="date"
      label={label}
      error={error}
      hint={hint}
      required={required}
      id={id}
      className={className}
      {...rest}
    />
  );
}

interface CheckboxFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  description?: string;
}

export function CheckboxField({ label, description, id, className = '', ...rest }: CheckboxFieldProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <label
      htmlFor={fieldId}
      className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-xl px-1 py-1.5 text-xs font-semibold text-[#16261F] select-none ${className}`}
    >
      <input
        id={fieldId}
        type="checkbox"
        className="h-4 w-4 shrink-0 rounded border-[#E1E7DF] accent-[#183B2B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#183B2B]"
        {...rest}
      />
      <span>
        <span className="block">{label}</span>
        {description && <span className="block text-[11px] font-normal text-[#5A6860]">{description}</span>}
      </span>
    </label>
  );
}

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
}

export function RadioGroupField({
  legend,
  name,
  value,
  options,
  onChange,
  error,
}: {
  legend: string;
  name: string;
  value: string;
  options: RadioOption[];
  onChange: (nextValue: string) => void;
  error?: string;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-[13px] font-bold text-[#16261F]">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <label
              key={opt.value}
              className={`flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                active ? 'border-[#1F3A2E] bg-[#F2F6F1]' : 'border-[#E1E7DF] bg-white hover:bg-[#FAF7F2]'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={active}
                onChange={() => onChange(opt.value)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#1F3A2E]"
              />
              <span>
                <span className="block font-bold text-[#16261F]">{opt.label}</span>
                {opt.description && <span className="mt-0.5 block text-[#5A6860]">{opt.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-[#C03D31]">
          {error}
        </p>
      )}
    </fieldset>
  );
}
