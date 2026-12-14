import { reactive, ref, type Ref } from 'vue'

export interface FieldRule<T = unknown> {
  required?: boolean | undefined
  validate?: ((value: T) => string | undefined) | undefined
}

export interface UseFormOptions<F extends Record<string, unknown>> {
  initial: F
  rules?: Partial<Record<keyof F, FieldRule>> | undefined
  onSubmit?: ((values: F) => Promise<void> | void) | undefined
}

export interface UseFormResult<F extends Record<string, unknown>> {
  values: F
  errors: Record<string, string | undefined>
  submitting: Ref<boolean>
  validateField: (key: keyof F) => boolean
  validateAll: () => boolean
  handleSubmit: () => Promise<boolean>
  reset: () => void
}

/** 校验规则的单一来源：校验与 UI 状态同源，消除「校验与页面不同步」。 */
export function useForm<F extends Record<string, unknown>>(
  options: UseFormOptions<F>,
): UseFormResult<F> {
  const values = reactive({ ...options.initial }) as F
  const errors = reactive<Record<string, string | undefined>>({})
  const submitting = ref(false)

  function validateField(key: keyof F): boolean {
    const name = String(key)
    const value: unknown = values[key]
    const rule = options.rules?.[key]

    if (rule === undefined) {
      errors[name] = undefined
      return true
    }
    if (rule.required === true && (value === '' || value === undefined || value === null)) {
      errors[name] = '此项为必填'
      return false
    }
    const message = rule.validate?.(value)
    errors[name] = message
    return message === undefined
  }

  function validateAll(): boolean {
    return (Object.keys(options.initial) as (keyof F)[]).map(validateField).every(Boolean)
  }

  async function handleSubmit(): Promise<boolean> {
    if (!validateAll()) {
      return false
    }
    submitting.value = true
    try {
      await options.onSubmit?.(values)
      return true
    } finally {
      submitting.value = false
    }
  }

  function reset(): void {
    Object.assign(values, options.initial)
    for (const key of Object.keys(errors)) {
      errors[key] = undefined
    }
  }

  return { values, errors, submitting, validateField, validateAll, handleSubmit, reset }
}
