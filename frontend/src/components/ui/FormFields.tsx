import React, { useId } from 'react';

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
  'w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-sm text-[#16261F] placeholder:text-[#5A6860]/70 transition-colors focus:border-[#2D5241] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F3F5F8] disabled:text-[#585E69]';

export function InputField({ label, error, hint, required, id, className = '', ...rest }: InputProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errId = `${fieldId}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-[13px] font-bold text-[#16261F]">
        {label}
        {required && <span className="ml-1 text-[#C03D31]" aria-hidden="true">*</span>}
      </label>
      <input
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        className={`${BASE_INPUT_CLASS} ${error ? 'border-[#C03D31]' : 'border-[#E1E7DF]'} ${className}`}
        {...rest}
      />
      {hint && !error && <p className="text-xs text-[#5A6860]">{hint}</p>}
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
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-[13px] font-bold text-[#16261F]">
        {label}
        {required && <span className="ml-1 text-[#C03D31]" aria-hidden="true">*</span>}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        className={`${BASE_INPUT_CLASS} ${error ? 'border-[#C03D31]' : 'border-[#E1E7DF]'} ${className}`}
        {...rest}
      />
      {hint && !error && <p className="text-xs text-[#5A6860]">{hint}</p>}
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
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-[13px] font-bold text-[#16261F]">
        {label}
        {required && <span className="ml-1 text-[#C03D31]" aria-hidden="true">*</span>}
      </label>
      <select
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        className={`${BASE_INPUT_CLASS} ${error ? 'border-[#C03D31]' : 'border-[#E1E7DF]'} ${className}`}
        {...rest}
      >
        {children}
      </select>
      {hint && !error && <p className="text-xs text-[#5A6860]">{hint}</p>}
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
